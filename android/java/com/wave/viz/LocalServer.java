package com.wave.viz;

import android.content.Context;
import android.content.SharedPreferences;
import android.content.res.AssetManager;

import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/**
 * 本机 HTTP 服务：托管 webapp/ 静态页面 + 复刻 server.py 的三个接口。
 * 页面必须通过 http://127.0.0.1:8080 打开（而不是 file://），
 * 这样相对路径、fetch、全屏与屏幕常亮 API 才都正常。
 */
public final class LocalServer {

    private static Context ctx;
    private static ServerSocket server;
    private static volatile boolean running = false;

    private LocalServer() {
    }

    public static void start(Context c, final int preferredPort) {
        if (running) return;
        ctx = c.getApplicationContext();
        // 把 APK 内置的 customizes 首次落地为外置主题，之后可像导入主题一样卸载
        seedBundledCustomThemes();
        // 端口被占用时顺延：8080 常被其他调试工具占着
        for (int port = preferredPort; port < preferredPort + 6; port++) {
            try {
                ServerSocket ss = new ServerSocket();
                ss.setReuseAddress(true);
                ss.bind(new InetSocketAddress("0.0.0.0", port));
                server = ss;
                State.WEB_PORT = port;
                running = true;
                break;
            } catch (Exception e) {
                State.error = "网页端口 " + port + " 绑定失败: " + e.getMessage();
            }
        }
        if (!running) return;
        Thread t = new Thread(new Runnable() {
            @Override
            public void run() {
                try {
                    while (running) {
                        final Socket s = server.accept();
                        try {
                            s.setTcpNoDelay(true);
                        } catch (Exception ignored) {
                        }
                        // 每个连接一个线程：WebView 会并发拉取 html/css/js，
                        // 串行处理会让首屏多等几百毫秒
                        Thread h = new Thread(new Runnable() {
                            @Override
                            public void run() {
                                try {
                                    handle(s);
                                } catch (Exception e) {
                                    closeQuietly(s);
                                }
                            }
                        }, "http-conn");
                        h.setDaemon(true);
                        h.start();
                    }
                } catch (Exception ignored) {
                }
            }
        }, "http-accept");
        t.setDaemon(true);
        t.start();
    }

    public static void stop() {
        running = false;
        closeQuietly(server);
    }

    public static String lanIp() {
        try {
            for (NetworkInterface ni : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!ni.isUp() || ni.isLoopback()) continue;
                for (InetAddress a : Collections.list(ni.getInetAddresses())) {
                    if (a instanceof Inet4Address && a.isSiteLocalAddress()) {
                        return a.getHostAddress();
                    }
                }
            }
        } catch (Exception ignored) {
        }
        return null;
    }

    // ---------------- HTTP ----------------

    private static void handle(Socket s) throws IOException {
        InputStream in = new BufferedInputStream(s.getInputStream());
        OutputStream out = s.getOutputStream();
        try {
            String requestLine = readLine(in);
            if (requestLine == null) return;
            Map<String, String> headers = new HashMap<>();
            String line;
            while ((line = readLine(in)) != null && !line.isEmpty()) {
                int c = line.indexOf(':');
                if (c > 0) headers.put(line.substring(0, c).trim().toLowerCase(Locale.US), line.substring(c + 1).trim());
            }
            String[] parts = requestLine.split(" ");
            if (parts.length < 2) return;
            String method = parts[0];
            String rawPath = parts[1];
            String path = rawPath;
            int q = path.indexOf('?');
            if (q >= 0) path = path.substring(0, q);

            String body = "";
            String cl = headers.get("content-length");
            if (cl != null) {
                int n;
                try {
                    n = Integer.parseInt(cl);
                } catch (NumberFormatException e) {
                    n = 0;
                }
                if (n > 0 && n < 1 << 20) {
                    byte[] buf = new byte[n];
                    int read = 0;
                    while (read < n) {
                        int r = in.read(buf, read, n - read);
                        if (r < 0) break;
                        read += r;
                    }
                    body = new String(buf, 0, read, StandardCharsets.UTF_8);
                }
            }

            if ("OPTIONS".equals(method)) {
                writeHead(out, 204, null, 0, true);
                return;
            }

            if (path.equals("/") || path.equals("/index.html") || path.equals("/webui.html")) {
                writeRedirect(out, "/webapp/", 302);
                return;
            }
            if (path.equals("/webapp")) {
                writeRedirect(out, "/webapp/", 301);
                return;
            }
            if (path.equals("/api/themes")) {
                if ("POST".equals(method)) writeJson(out, 200, themeSave(rawPath, body));
                else if ("DELETE".equals(method)) writeJson(out, 200, themeDelete(rawPath));
                else writeJson(out, 200, themesJson());
                return;
            }
            if (path.equals("/api/status")) {
                writeJson(out, 200, statusJson());
                return;
            }
            if (path.equals("/api/mode") && "POST".equals(method)) {
                applyMode(body);
                writeJson(out, 200, statusJson());
                return;
            }
            if (path.equals("/api/media/state")) {
                writeJson(out, 200, "{\"ok\":true,\"available\":false,\"playing\":false,\"title\":\"\",\"artist\":\"\"}");
                return;
            }
            if (path.startsWith("/api/media/")) {
                writeJson(out, 200, "{\"ok\":false,\"error\":\"手机端不支持遥控播放\"}");
                return;
            }
            if (path.startsWith("/api/")) {
                writeJson(out, 404, "{\"ok\":false,\"error\":\"unknown api\"}");
                return;
            }
            serveAsset(out, path);
        } finally {
            try {
                out.flush();
            } catch (IOException ignored) {
            }
            closeQuietly(s);
        }
    }

    /** 性能档 → 推送帧率上限（0 表示不限速），与 server.py 的 PERF_TIERS 一致 */
    private static int pushFps(String perf) {
        if ("ultra".equals(perf)) return 0;
        if ("smooth".equals(perf)) return 45;
        return 90;
    }

    private static void applyMode(String body) {
        String mode = jsonString(body, "mode");
        Boolean capture = jsonBool(body, "capture");
        String perf = jsonString(body, "perf");
        Boolean legacy = jsonBool(body, "legacy");
        if (perf != null && (perf.equals("ultra") || perf.equals("balanced") || perf.equals("smooth"))) {
            // 采集线程每帧读一次 State.perf，改完立即生效，不用通知界面
            State.perf = perf;
        }
        // 经典模式：采集线程同样每块读一次，置位后下一块就恢复不节流
        if (legacy != null) State.legacy = legacy;
        // 允许只改性能档 / 经典开关：前端切档时不带 mode，别把模式一起清掉
        if (mode == null) return;
        State.mode = mode;
        State.capture = capture != null ? capture : !"off".equals(mode);
        State.notifyMode();
    }

    private static void serveAsset(OutputStream out, String path) throws IOException {
        String name = path.startsWith("/") ? path.substring(1) : path;
        if (name.isEmpty() || name.endsWith("/")) name = name + "index.html";
        AssetManager am = ctx.getAssets();
        InputStream is = null;
        try {
            is = am.open(name);
        } catch (IOException e) {
            writeJson(out, 404, "{\"ok\":false,\"error\":\"not found\"}");
            return;
        }
        ByteArrayOutputStream bos = new ByteArrayOutputStream();
        byte[] buf = new byte[8192];
        int r;
        while ((r = is.read(buf)) > 0) bos.write(buf, 0, r);
        is.close();
        byte[] data = bos.toByteArray();
        writeHead(out, 200, mimeOf(name), data.length, false);
        out.write(data);
    }

    private static String mimeOf(String name) {
        String n = name.toLowerCase(Locale.US);
        if (n.endsWith(".html") || n.endsWith(".htm")) return "text/html; charset=utf-8";
        if (n.endsWith(".css")) return "text/css; charset=utf-8";
        if (n.endsWith(".js")) return "application/javascript; charset=utf-8";
        if (n.endsWith(".json")) return "application/json; charset=utf-8";
        if (n.endsWith(".svg")) return "image/svg+xml";
        if (n.endsWith(".png")) return "image/png";
        if (n.endsWith(".jpg") || n.endsWith(".jpeg")) return "image/jpeg";
        if (n.endsWith(".webp")) return "image/webp";
        if (n.endsWith(".ico")) return "image/x-icon";
        return "application/octet-stream";
    }

    private static void writeHead(OutputStream out, int code, String type, int len, boolean cors) throws IOException {
        StringBuilder sb = new StringBuilder(160);
        sb.append("HTTP/1.1 ").append(code).append(' ').append(reason(code)).append("\r\n");
        if (type != null) sb.append("Content-Type: ").append(type).append("\r\n");
        sb.append("Content-Length: ").append(len).append("\r\n");
        sb.append("Cache-Control: no-store\r\n");
        sb.append("Access-Control-Allow-Origin: *\r\n");
        sb.append("Access-Control-Allow-Methods: GET, POST, DELETE, OPTIONS\r\n");
        sb.append("Access-Control-Allow-Headers: Content-Type\r\n");
        sb.append("Connection: close\r\n\r\n");
        out.write(sb.toString().getBytes(StandardCharsets.ISO_8859_1));
    }

    private static void writeJson(OutputStream out, int code, String json) throws IOException {
        byte[] data = json.getBytes(StandardCharsets.UTF_8);
        writeHead(out, code, "application/json; charset=utf-8", data.length, true);
        out.write(data);
    }

    private static void writeRedirect(OutputStream out, String location, int code) throws IOException {
        String head = "HTTP/1.1 " + code + " " + reason(code) + "\r\n"
                + "Location: " + location + "\r\n"
                + "Content-Length: 0\r\n"
                + "Cache-Control: no-store\r\n"
                + "Connection: close\r\n\r\n";
        out.write(head.getBytes(StandardCharsets.ISO_8859_1));
    }

    private static String reason(int code) {
        switch (code) {
            case 200: return "OK";
            case 204: return "No Content";
            case 301: return "Moved Permanently";
            case 302: return "Found";
            case 404: return "Not Found";
            default: return "OK";
        }
    }

    private static String statusJson() {
        String lan = lanIp();
        boolean localOnly = lan == null;
        String host = localOnly ? "127.0.0.1" : lan;
        StringBuilder sb = new StringBuilder(400);
        sb.append("{\"ok\":true,\"mode\":\"").append(State.mode).append("\"")
                .append(",\"capture\":").append(State.capture)
                .append(",\"demo\":false")
                .append(",\"device\":\"").append(esc(State.device)).append("\"")
                .append(",\"perf\":\"").append(State.perf).append("\"")
                .append(",\"legacy\":").append(State.legacy)
                .append(",\"perfPushFps\":").append(State.legacy ? 0 : pushFps(State.perf))
                .append(",\"clients\":").append(WsHub.clientCount())
                .append(",\"wsPort\":").append(State.WS_PORT)
                .append(",\"webPort\":").append(State.WEB_PORT)
                .append(",\"page\":\"http://").append(host).append(':').append(State.WEB_PORT).append("/\"")
                .append(",\"ws\":\"ws://").append(host).append(':').append(State.WS_PORT).append("\"")
                .append(",\"localPage\":\"http://localhost:").append(State.WEB_PORT).append("/\"")
                .append(",\"localWs\":\"ws://127.0.0.1:").append(State.WS_PORT).append("\"")
                .append(",\"lan\":[").append(localOnly ? "" : "\"" + host + "\"").append("]")
                .append(",\"localOnly\":").append(localOnly)
                .append("}");
        return sb.toString();
    }

    // ---------------- 主题目录 ----------------
    // 内置：APK 的 assets/themes/（只读，面板不给卸载）
    // 种子：assets/themes/customizes/ 启动时复制到外部 Themes/customizes/，之后算导入主题（可卸载）
    // 导入：外部私有目录 Themes/customizes/（写盘、可删），同级 Themes/ 也当内置扫描，
    //       方便用文件管理器直接丢文件进去，刷新下拉即可见。

    private static File themesBaseDir() {
        File base = ctx.getExternalFilesDir(null);
        if (base == null) base = ctx.getFilesDir();
        return new File(base, "Themes");
    }

    private static File themeCustomDir() {
        File dir = new File(themesBaseDir(), "customizes");
        if (!dir.exists()) dir.mkdirs();
        return dir;
    }

    private static boolean isThemeName(String name) {
        if (name == null) return false;
        String n = name.toLowerCase(Locale.US);
        if (n.equals("index.json")) return false;
        return n.endsWith(".mwtheme") || n.endsWith(".json");
    }

    private static File[] sortedThemeFiles(File dir) {
        File[] files = dir.listFiles();
        if (files == null) return new File[0];
        List<File> list = new ArrayList<File>();
        for (File f : files) {
            if (f.isFile() && isThemeName(f.getName())) list.add(f);
        }
        Collections.sort(list, new Comparator<File>() {
            @Override
            public int compare(File a, File b) {
                return a.getName().toLowerCase(Locale.US).compareTo(b.getName().toLowerCase(Locale.US));
            }
        });
        return list.toArray(new File[0]);
    }

    private static String readAll(InputStream is) throws IOException {
        ByteArrayOutputStream bos = new ByteArrayOutputStream();
        byte[] buf = new byte[8192];
        int r;
        while ((r = is.read(buf)) > 0) bos.write(buf, 0, r);
        is.close();
        return new String(bos.toByteArray(), StandardCharsets.UTF_8);
    }

    private static String readThemeFile(File f) {
        try {
            return readAll(new BufferedInputStream(new java.io.FileInputStream(f)));
        } catch (Exception e) {
            return null;
        }
    }

    /**
     * 读打包时生成的主题清单。优先 index.json（顺序稳定、不依赖 AssetManager.list），
     * 某些 ROM 对压缩过的 assets 调 list() 会返回空数组，这时再退回 list()。
     */
    private static List<String> readAssetThemeIndex(String path, String prefix) {
        List<String> out = new ArrayList<String>();
        try {
            String idx = readAll(ctx.getAssets().open(path));
            int k = idx.indexOf("\"files\"");
            int a = k < 0 ? -1 : idx.indexOf('[', k);
            int b = a < 0 ? -1 : idx.indexOf(']', a);
            if (a >= 0 && b > a) {
                String arr = idx.substring(a + 1, b);
                int p = 0;
                while ((p = arr.indexOf('"', p)) >= 0) {
                    int q = arr.indexOf('"', p + 1);
                    if (q < 0) break;
                    String n = arr.substring(p + 1, q);
                    if (isThemeName(n) && !out.contains(prefix + n)) out.add(prefix + n);
                    p = q + 1;
                }
            }
        } catch (IOException ignored) {
        }
        return out;
    }

    /** APK 顶层内置主题（只读、不可卸载）。customizes/ 会在启动时落地成外置主题。 */
    private static String[] builtinAssetNames() {
        List<String> out = readAssetThemeIndex("themes/index.json", "");
        if (!out.isEmpty()) return out.toArray(new String[0]);
        try {
            String[] names = ctx.getAssets().list("themes");
            if (names != null) {
                Arrays.sort(names);
                for (String n : names) if (isThemeName(n)) out.add(n);
                return out.toArray(new String[0]);
            }
        } catch (IOException ignored) {
        }
        return new String[0];
    }

    /** assets/themes/customizes/ 里的种子主题文件名（ASCII slug）。 */
    private static String[] assetCustomizeNames() {
        List<String> out = readAssetThemeIndex("themes/customizes/index.json", "");
        if (!out.isEmpty()) return out.toArray(new String[0]);
        try {
            String[] names = ctx.getAssets().list("themes/customizes");
            if (names != null) {
                Arrays.sort(names);
                for (String n : names) if (isThemeName(n)) out.add(n);
            }
        } catch (IOException ignored) {
        }
        return out.toArray(new String[0]);
    }

    /**
     * 首次启动把 APK 内置的 customizes 复制到外部私有 Themes/customizes/，
     * 之后按 SharedPreferences 记录跳过：用户卸载过的不复活，新增的会首次落地。
     */
    private static void seedBundledCustomThemes() {
        if (ctx == null) return;
        final String prefName = "wave-theme-seed";
        final String key = "bundled-customizes";
        SharedPreferences prefs = ctx.getSharedPreferences(prefName, Context.MODE_PRIVATE);
        Set<String> seeded = new HashSet<String>(prefs.getStringSet(key, new HashSet<String>()));
        File dir = themeCustomDir();
        boolean changed = false;
        for (String name : assetCustomizeNames()) {
            if (seeded.contains(name)) continue;
            File out = new File(dir, name);
            if (out.exists()) {
                seeded.add(name);
                changed = true;
                continue;
            }
            try {
                String text = readAll(ctx.getAssets().open("themes/customizes/" + name));
                if (text == null || !text.trim().startsWith("{")) continue;
                FileOutputStream fos = new FileOutputStream(out);
                try {
                    fos.write(text.getBytes(StandardCharsets.UTF_8));
                    fos.flush();
                } finally {
                    fos.close();
                }
                seeded.add(name);
                changed = true;
            } catch (Exception ignored) {
            }
        }
        if (changed) prefs.edit().putStringSet(key, seeded).apply();
    }

    private static String themesJson() {
        File root = themesBaseDir();
        File custom = themeCustomDir();
        StringBuilder sb = new StringBuilder(16384);
        StringBuilder errs = new StringBuilder();
        sb.append("{\"ok\":true,\"root\":\"").append(esc(root.getAbsolutePath())).append("\",\"items\":[");
        boolean first = true;

        // APK 内置
        for (String n : builtinAssetNames()) {
            if (!isThemeName(n)) continue;
            String text = null;
            try {
                text = readAll(ctx.getAssets().open("themes/" + n));
            } catch (IOException ignored) {
            }
            if (text == null) { errs.append(errs.length() == 0 ? "" : ",").append('"').append(esc(n)).append('"'); continue; }
            first = appendTheme(sb, first, n, "builtin", text);
        }
        // 用户放进 Themes/ 根目录的（同样算内置，不可卸载）
        for (File f : sortedThemeFiles(root)) {
            String text = readThemeFile(f);
            if (text == null) { errs.append(errs.length() == 0 ? "" : ",").append('"').append(esc(f.getName())).append('"'); continue; }
            first = appendTheme(sb, first, f.getName(), "builtin", text);
        }
        // 导入的（可卸载）
        for (File f : sortedThemeFiles(custom)) {
            String text = readThemeFile(f);
            if (text == null) { errs.append(errs.length() == 0 ? "" : ",").append('"').append(esc(f.getName())).append('"'); continue; }
            appendTheme(sb, first, f.getName(), "custom", text);
            first = false;
        }
        sb.append("],\"errors\":[").append(errs).append("]}");
        return sb.toString();
    }

    private static boolean appendTheme(StringBuilder sb, boolean first, String file, String scope, String text) {
        if (!first) sb.append(',');
        sb.append("{\"file\":\"").append(esc(file)).append("\",\"scope\":\"").append(scope)
                .append("\",\"theme\":\"").append(esc(text)).append("\"}");
        return false;
    }

    private static String themeSave(String rawPath, String body) {
        String name = safeThemeName(queryParam(rawPath, "file"));
        if (name == null) return "{\"ok\":false,\"error\":\"文件名不合法（只接受 .mwtheme / .json）\"}";
        String t = body == null ? "" : body.trim();
        if (t.length() < 2 || !t.startsWith("{")) return "{\"ok\":false,\"error\":\"主题内容不是 JSON 对象\"}";
        File out = new File(themeCustomDir(), name);
        FileOutputStream fos = null;
        try {
            fos = new FileOutputStream(out);
            fos.write(body.getBytes(StandardCharsets.UTF_8));
            fos.flush();
            return "{\"ok\":true,\"file\":\"" + esc(name) + "\"}";
        } catch (IOException e) {
            return "{\"ok\":false,\"error\":\"" + esc(e.getMessage()) + "\"}";
        } finally {
            closeQuietly(fos);
        }
    }

    private static String themeDelete(String rawPath) {
        String name = safeThemeName(queryParam(rawPath, "file"));
        if (name == null) return "{\"ok\":false,\"error\":\"文件名不合法（只接受 .mwtheme / .json）\"}";
        File f = new File(themeCustomDir(), name);
        if (!f.exists()) return "{\"ok\":false,\"error\":\"文件不存在：" + esc(name) + "\"}";
        return f.delete()
                ? "{\"ok\":true,\"file\":\"" + esc(name) + "\"}"
                : "{\"ok\":false,\"error\":\"删除失败，请检查文件是否被占用\"}";
    }

    private static String safeThemeName(String name) {
        if (name == null) return null;
        name = new File(name).getName().trim();
        if (name.length() == 0 || name.equalsIgnoreCase("index.json")) return null;
        String lower = name.toLowerCase(Locale.US);
        if (!lower.endsWith(".mwtheme") && !lower.endsWith(".json")) return null;
        if (!name.matches("[\\w\\u4e00-\\u9fff.\\- ]+")) return null;
        return name;
    }

    private static String queryParam(String rawPath, String key) {
        int q = rawPath.indexOf('?');
        if (q < 0) return "";
        String[] pairs = rawPath.substring(q + 1).split("&");
        for (String p : pairs) {
            int e = p.indexOf('=');
            String k = e < 0 ? p : p.substring(0, e);
            if (!k.equals(key)) continue;
            String v = e < 0 ? "" : p.substring(e + 1);
            try {
                return URLDecoder.decode(v, "UTF-8");
            } catch (Exception ex) {
                return v;
            }
        }
        return "";
    }

    // ---------------- 小工具 ----------------

    /**
     * JSON 字符串转义。主题文件是缩进排版的多行文本，里面带真实的 \r \n —— 只转 " 和 \
     * 会让 /api/themes 返回非法 JSON，前端 r.json() 直接抛错，表现就是「一个主题都没有」。
     * 所有控制字符都必须转成 JSON 的转义序列。
     */
    private static String esc(String s) {
        if (s == null) return "";
        StringBuilder b = new StringBuilder(s.length() + 16);
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            switch (c) {
                case '"':  b.append("\\\""); break;
                case '\\': b.append("\\\\"); break;
                case '\b': b.append("\\b");  break;
                case '\f': b.append("\\f");  break;
                case '\n': b.append("\\n");  break;
                case '\r': b.append("\\r");  break;
                case '\t': b.append("\\t");  break;
                default:
                    if (c < 0x20) {
                        b.append("\\u");
                        String h = Integer.toHexString(c);
                        for (int z = h.length(); z < 4; z++) b.append('0');
                        b.append(h);
                    } else {
                        b.append(c);
                    }
            }
        }
        return b.toString();
    }

    private static String readLine(InputStream in) throws IOException {
        ByteArrayOutputStream bos = new ByteArrayOutputStream();
        int b;
        while ((b = in.read()) >= 0) {
            if (b == '\n') break;
            if (b != '\r') bos.write(b);
            if (bos.size() > 8192) break;
        }
        if (b < 0 && bos.size() == 0) return null;
        return new String(bos.toByteArray(), StandardCharsets.ISO_8859_1);
    }

    private static String jsonString(String json, String key) {
        if (json == null) return null;
        int k = json.indexOf("\"" + key + "\"");
        if (k < 0) return null;
        int colon = json.indexOf(':', k);
        if (colon < 0) return null;
        int q1 = json.indexOf('"', colon);
        if (q1 < 0) return null;
        int q2 = json.indexOf('"', q1 + 1);
        if (q2 < 0) return null;
        return json.substring(q1 + 1, q2);
    }

    private static Boolean jsonBool(String json, String key) {
        if (json == null) return null;
        int k = json.indexOf("\"" + key + "\"");
        if (k < 0) return null;
        int colon = json.indexOf(':', k);
        if (colon < 0) return null;
        String rest = json.substring(colon + 1).trim();
        if (rest.startsWith("true")) return Boolean.TRUE;
        if (rest.startsWith("false")) return Boolean.FALSE;
        return null;
    }

    private static void closeQuietly(java.io.Closeable c) {
        if (c == null) return;
        try {
            c.close();
        } catch (IOException ignored) {
        }
    }
}
