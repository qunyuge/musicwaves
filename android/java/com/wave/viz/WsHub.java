package com.wave.viz;

import android.util.Base64;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.List;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.CopyOnWriteArrayList;

/**
 * 极简 WebSocket 服务端（RFC6455 子集）：
 * 只做 server → client 的文本帧推送 + 握手 + 关闭检测。
 * 每个客户端一个独立的有界队列（只留 2 帧），跟不上的客户端丢帧而不是拖慢采集。
 * 协议与 server.py 完全一致：{"bands":[72],"wave":[220],"bass":x,"sr":48000}
 */
public final class WsHub {

    private static final String GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";

    private static final List<Client> clients = new CopyOnWriteArrayList<>();
    private static volatile boolean running = false;
    private static ServerSocket server;

    private WsHub() {
    }

    public static int clientCount() {
        return clients.size();
    }

    public static void start(final int preferredPort) {
        if (running) return;
        // 端口可能被别的应用占着，向后顺延几个，实际端口写回 State 供 /api/status 上报
        for (int port = preferredPort; port < preferredPort + 6; port++) {
            try {
                ServerSocket ss = new ServerSocket();
                ss.setReuseAddress(true);
                ss.bind(new InetSocketAddress("0.0.0.0", port));
                server = ss;
                State.WS_PORT = port;
                running = true;
                break;
            } catch (Exception e) {
                State.error = "WS 端口 " + port + " 绑定失败: " + e.getMessage();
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
                            // 握手必须丢到独立线程：以前直接在 accept 线程里读 HTTP 头，
                            // 遇到「连上但不发握手」的socket 会把整个 accept 循环卡死，
                            // 网页切模式后新建的 WS 永远连不上，空态提示就一直挂着。
                            new Thread(new Runnable() {
                                @Override
                                public void run() {
                                    try {
                                        new Client(s).start();
                                    } catch (Exception e) {
                                        closeQuietly(s);
                                    }
                                }
                            }, "ws-handshake").start();
                        } catch (Exception e) {
                            closeQuietly(s);
                        }
                    }
                } catch (Exception ignored) {
                }
            }
        }, "ws-accept");
        t.setDaemon(true);
        t.start();
    }

    public static void stop() {
        running = false;
        closeQuietly(server);
        for (Client c : clients) c.close();
        clients.clear();
    }

    public static void broadcast(byte[] utf8) {
        for (Client c : clients) c.offer(utf8);
    }

    private static void closeQuietly(java.io.Closeable c) {
        if (c == null) return;
        try {
            c.close();
        } catch (IOException ignored) {
        }
    }

    private static final class Client implements Runnable {

        private final Socket sock;
        private final OutputStream out;
        private final InputStream in;
        private final ArrayBlockingQueue<byte[]> queue = new ArrayBlockingQueue<>(2);
        private volatile boolean alive = true;

        Client(Socket s) throws IOException {
            this.sock = s;
            this.out = s.getOutputStream();
            this.in = s.getInputStream();
        }

        void start() throws Exception {
            if (!handshake()) {
                close();
                return;
            }
            sock.setSoTimeout(0);   // 握手结束，后续读帧恢复阻塞
            clients.add(this);
            Thread sender = new Thread(this, "ws-send");
            sender.setDaemon(true);
            sender.start();
            Thread reader = new Thread(new Runnable() {
                @Override
                public void run() {
                    readLoop();
                }
            }, "ws-read");
            reader.setDaemon(true);
            reader.start();
        }

        private boolean handshake() throws Exception {
            // 半开连接不要长期占着握手线程；读帧阶段再恢复阻塞
            sock.setSoTimeout(5000);
            ByteArrayOutputStream head = new ByteArrayOutputStream();
            int b, matched = 0;
            while ((b = in.read()) >= 0) {
                head.write(b);
                if (b == '\r' || b == '\n') {
                    matched++;
                    if (matched >= 4 && head.toString("ISO-8859-1").endsWith("\r\n\r\n")) break;
                } else {
                    matched = 0;
                }
                if (head.size() > 8192) return false;
            }
            String req = head.toString("ISO-8859-1");
            String key = null;
            for (String line : req.split("\r\n")) {
                int c = line.indexOf(':');
                if (c > 0 && line.substring(0, c).trim().equalsIgnoreCase("Sec-WebSocket-Key")) {
                    key = line.substring(c + 1).trim();
                }
            }
            if (key == null) return false;
            MessageDigest sha1 = MessageDigest.getInstance("SHA-1");
            byte[] digest = sha1.digest((key + GUID).getBytes(StandardCharsets.ISO_8859_1));
            String accept = Base64.encodeToString(digest, Base64.NO_WRAP);
            String resp = "HTTP/1.1 101 Switching Protocols\r\n"
                    + "Upgrade: websocket\r\n"
                    + "Connection: Upgrade\r\n"
                    + "Sec-WebSocket-Accept: " + accept + "\r\n\r\n";
            out.write(resp.getBytes(StandardCharsets.ISO_8859_1));
            out.flush();
            return true;
        }

        void offer(byte[] frame) {
            if (!alive) return;
            queue.offer(frame);   // 满则丢帧，绝不阻塞采集线程
        }

        @Override
        public void run() {
            try {
                while (alive) {
                    byte[] payload = queue.take();
                    writeFrame(payload);
                }
            } catch (Exception e) {
                close();
            }
        }

        private void writeFrame(byte[] payload) throws IOException {
            int len = payload.length;
            synchronized (out) {
                out.write(0x81);
                if (len < 126) {
                    out.write(len);
                } else if (len < 65536) {
                    out.write(126);
                    out.write((len >> 8) & 0xFF);
                    out.write(len & 0xFF);
                } else {
                    out.write(127);
                    for (int i = 7; i >= 0; i--) out.write((int) (((long) len >> (8 * i)) & 0xFF));
                }
                out.write(payload);
                out.flush();
            }
        }

        private void readLoop() {
            try {
                while (alive) {
                    int b0 = in.read();
                    if (b0 < 0) break;
                    int b1 = in.read();
                    if (b1 < 0) break;
                    int opcode = b0 & 0x0F;
                    boolean masked = (b1 & 0x80) != 0;
                    long len = b1 & 0x7F;
                    if (len == 126) {
                        len = ((long) in.read() << 8) | in.read();
                    } else if (len == 127) {
                        len = 0;
                        for (int i = 0; i < 8; i++) len = (len << 8) | in.read();
                    }
                    if (masked) {
                        for (int i = 0; i < 4; i++) in.read();
                    }
                    long left = len;
                    while (left > 0) {
                        long skipped = in.skip(left);
                        if (skipped <= 0) {
                            if (in.read() < 0) return;
                            skipped = 1;
                        }
                        left -= skipped;
                    }
                    if (opcode == 0x8) break;   // close
                }
            } catch (Exception ignored) {
            } finally {
                close();
            }
        }

        void close() {
            if (!alive) return;
            alive = false;
            clients.remove(this);
            closeQuietly(sock);
        }
    }
}
