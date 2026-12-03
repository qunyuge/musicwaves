package com.wave.viz;

import android.Manifest;
import android.app.Activity;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.Drawable;
import android.media.AudioDeviceInfo;
import android.media.AudioManager;
import android.media.MediaMetadata;
import android.media.session.MediaController;
import android.media.session.MediaSessionManager;
import android.media.session.PlaybackState;
import android.media.projection.MediaProjectionManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.provider.Settings;
import android.util.Base64;
import android.util.Log;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Locale;

import org.json.JSONArray;
import org.json.JSONObject;

/**
 * 壳：本地 HTTP/WS + WebView 加载 webapp + 原生授权浮层。
 * 渲染逻辑全在 webapp/index.js，这里不碰画面。
 */
public class MainActivity extends Activity implements State.ModeListener {

    private static final int REQ_PROJECTION = 1001;
    private static final int REQ_AUDIO = 1002;
    private static final int REQ_NOTIFY = 1003;
    private static final int REQ_PROFILE_EXPORT = 1004;
    private static final int REQ_PROFILE_IMPORT = 1005;
    /** 网页点导出时暂存待写文本，CREATE_DOCUMENT 回来后再落到用户选的 URI */
    private String pendingProfileText = "";

    private WebView web;
    /** 应用列表缓存：页内名单浮层每次打开都会问一次，PackageManager 查询不必重复跑 */
    private List<String[]> appListCache = null;
    private long appListCacheAt = 0;
    /** 应用图标 base64 缓存（键 = 包名，值 = data URL，取不到时存空串） */
    private final java.util.Map<String, String> appIconCache = new java.util.HashMap<>();
    /** 页面加载完成前不要往 JS 里发提示（evaluateJavascript 会静默丢掉），此时退回系统 Toast */
    private volatile boolean pageReady = false;
    private FrameLayout root;
    private LinearLayout overlay;
    private TextView ovTitle, ovSub, ovDiag;
    private Button ovBtn;

    private boolean autoAsked = false;
    private boolean notifyAsked = false;
    /** 网页声明弹窗是否已显示；未显示前系统权限链必须等待，保证「先声明、后授权」 */
    private volatile boolean disclaimerShown = false;
    /** 用户已在网页点「我已了解」放行权限链 */
    private volatile boolean disclaimerAcked = false;
    /** 网页在声明之前就 setMode 会触发 onModeChanged；此时先把「准备监听」浮层压住，别盖住声明 */
    private volatile boolean preparePending = false;
    /** 长按麦克风入口时权限还没给：授权回来后继续走麦克风，而不是回到系统内录 */
    private boolean pendingMicFallback = false;
    /** 当前采集来源，供系统参数面板的「采集」下拉回显 */
    private volatile String captureSource = "system";
    private long lastBack = 0;

    private final Handler ui = new Handler(Looper.getMainLooper());
    private final Runnable diagTick = new Runnable() {
        @Override
        public void run() {
            if (overlay.getVisibility() == View.VISIBLE) {
                String dev = State.device.isEmpty() ? "未开始" : State.device;
                String d = String.format(Locale.US, "采集 %s · 电平 %ddB · %dfps · 客户端 %d",
                        dev, (int) State.levelDb, State.fps, WsHub.clientCount());
                if (!State.error.isEmpty()) d = d + "\n" + State.error;
                ovDiag.setText(d);
            }
            ui.postDelayed(this, 1000);
        }
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        State.listener = this;

        WsHub.start(State.WS_PORT);
        LocalServer.start(this, State.WEB_PORT);
        FloatWindow.load(this);

        buildUi();          // 必须先有 decor view，applyImmersive 才能拿到 InsetsController
        applyImmersive();
        hideOverlay();
        web.loadUrl("http://127.0.0.1:" + State.WEB_PORT + "/");

        askOnce();                      // 首次启动直接把授权链走完
        ui.postDelayed(diagTick, 1000);
    }

    /**
     * 首次启动的授权链：通知 → 录音 → 投屏。
     * 系统同一时刻只允许一个权限弹窗，两个 requestPermissions 并发会丢掉后一个
     * （回调给空 grantResults），所以必须串起来一个个走。
     */
    private void startPermissionChain() {
        if (!notifyAsked
                && Build.VERSION.SDK_INT >= 33
                && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            notifyAsked = true;
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, REQ_NOTIFY);
            return;
        }
        ui.postDelayed(new Runnable() {
            @Override
            public void run() {
                if (!isFinishing() && !CaptureService.runningFlag) ensurePermissionThenProjection();
            }
        }, 300);
    }

    // ---------------- 界面 ----------------

    private int dp(int v) {
        return (int) TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, getResources().getDisplayMetrics());
    }

    private TextView textView(String text, float sp, int color, boolean bold) {
        TextView t = new TextView(this);
        t.setText(text);
        t.setTextSize(sp);
        t.setTextColor(color);
        if (bold) t.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
        return t;
    }

    /** 原生侧的提示统一走网页里的玻璃 toast：系统 Toast 是灰黑实底，与全局玻璃风格不搭。
     *  页面还没加载完（或没有 WebView）时退回系统 Toast，保证提示不会丢。 */
    private void toast(String msg) {
        if (web != null && pageReady) {
            try {
                web.evaluateJavascript("try{window.__waveToast&&window.__waveToast("
                        + JSONObject.quote(msg) + ")}catch(e){}", null);
                return;
            } catch (Throwable ignored) { }
        }
        Toast.makeText(this, msg, Toast.LENGTH_SHORT).show();
    }

    private void buildUi() {
        root = new FrameLayout(this);
        root.setBackgroundColor(0xFF0B0E17);

        web = new WebView(this);
        web.setBackgroundColor(Color.BLACK);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        // 系统「字体/显示大小」不要把整页放大，保持与设计稿一致
        s.setTextZoom(100);
        s.setAllowFileAccess(false);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                pageReady = true;
                applyPageTweaks();
                notifyCaptureSource();
                pushFloatState();
            }
        });
        web.setWebChromeClient(new WebChromeClient());
        // 只读状态桥：网页用它判断是不是安卓、蓝牙耳机在不在（页面据此定默认延迟）
        web.addJavascriptInterface(new NativeBridge(), "WaveNative");
        root.addView(web, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        overlay = new LinearLayout(this);
        overlay.setOrientation(LinearLayout.VERTICAL);
        overlay.setGravity(Gravity.CENTER);
        overlay.setBackgroundColor(0xF70B0E17);
        overlay.setPadding(dp(30), dp(30), dp(30), dp(30));

        ovTitle = textView("准备监听系统音频", 20, 0xFFFFFFFF, true);
        ovTitle.setGravity(Gravity.CENTER);
        ovSub = textView("授权时请选「整个屏幕」。默认的「单个应用」只会录到那一个应用的声音。", 13, 0xFF9BA3B4, false);
        ovSub.setGravity(Gravity.CENTER);
        ovSub.setLineSpacing(dp(3), 1f);

        ovBtn = new Button(this);
        ovBtn.setText("开始监听");
        ovBtn.setAllCaps(false);
        ovBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                if (State.capture) {
                    ensurePermissionThenProjection();
                } else {
                    toast("先在顶部切回「默认模式」");
                }
            }
        });

        ovDiag = textView("", 11, 0xFF6B7280, false);
        ovDiag.setTypeface(Typeface.MONOSPACE);
        ovDiag.setGravity(Gravity.CENTER);
        ovDiag.setPadding(0, dp(18), 0, 0);
        ovDiag.setOnLongClickListener(new View.OnLongClickListener() {
            @Override
            public boolean onLongClick(View v) {
                startMicFallback();
                return true;
            }
        });

        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        lp.topMargin = dp(10);
        overlay.addView(ovTitle);
        LinearLayout.LayoutParams sp2 = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        sp2.topMargin = dp(10);
        overlay.addView(ovSub, sp2);
        LinearLayout.LayoutParams bp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        bp.topMargin = dp(24);
        overlay.addView(ovBtn, bp);
        overlay.addView(ovDiag);

        root.addView(overlay, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        setContentView(root);

        // [DEBUG] adb shell am start -n com.wave.viz/.MainActivity --ez debugNotify true
        // 直接发一条与采集时同款的通知，用来离线调通知样式（不启动服务、不需要录屏授权）
        if (getIntent() != null && getIntent().getBooleanExtra("debugNotify", false)) {
            try {
                android.app.NotificationManager nm =
                        (android.app.NotificationManager) getSystemService(NOTIFICATION_SERVICE);
                if (nm != null) nm.notify(9999, CaptureService.buildNotification(this));
            } catch (Throwable t) {
                android.util.Log.w("WaveDbg", "debug notify failed", t);
            }
        }
    }

    /** 暴露给网页的原生能力：只读状态 + 方案文件的系统选择器读写（不碰配置内容本身） */
    public class NativeBridge {
        @JavascriptInterface
        public boolean btAudioConnected() {
            return MainActivity.this.btAudioConnected();
        }

        /** 网页声明弹窗已显示出来：权限链从这一刻起才允许启动（尚未放行，等用户确认） */
        @JavascriptInterface
        public void disclaimerReady() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    disclaimerShown = true;
                }
            });
        }

        /** 网页声明弹窗已确认：放行系统权限链（通知 → 录音 → 投屏） */
        @JavascriptInterface
        public void disclaimerAck() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    if (disclaimerAcked) return;   // 页面重建后已确认会再次回告，别重复弹权限
                    disclaimerAcked = true;
                    boolean needPrepare = preparePending;
                    preparePending = false;
                    // 声明确认后放行系统权限链；接收模式不采集本机音频，无需弹采集权限
                    if (!isFinishing() && !CaptureService.runningFlag && !"receiver".equals(State.mode)) {
                        // 权限弹窗接棒；「准备监听」浮层留到授权失败时由回调显示，避免盖住声明/系统弹窗
                        startPermissionChain();
                    } else if (needPrepare) {
                        showPrepare();
                    }
                }
            });
        }

        /** 网页读取当前采集来源，用来回显「采集」下拉 */
        @JavascriptInterface
        public String captureSource() {
            return captureSource;
        }

        /** 网页切换采集来源：system=系统内录，mic=麦克风 */
        @JavascriptInterface
        public void switchCapture(final String source) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    if ("mic".equals(source)) startMicFallback();
                    else startSystemCapture();
                }
            });
        }

        /** 网页读取悬浮窗开关状态（用户意图；授权尚未回来时也保持开，避免下拉自己弹回去） */
        @JavascriptInterface
        public boolean floatWindowEnabled() {
            return FloatWindow.isWanted();
        }

        /** 网页「系统参数 → 悬浮窗」切换；无 SYSTEM_ALERT_WINDOW 时跳设置页，回来由 onResume 补挂 */
        @JavascriptInterface
        public void setFloatWindow(final boolean enabled) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    MainActivity.this.setFloatWindow(enabled);
                }
            });
        }

        /** 网页读取当前过滤模式：0=全局，1=指定应用 */
        @JavascriptInterface
        public int floatFilterMode() {
            return FloatWindow.filterMode();
        }

        /** 网页读取白名单已选应用数 */
        @JavascriptInterface
        public int floatFilterAppCount() {
            return FloatWindow.filterApps().size();
        }

        /** 网页读取浮窗不透明度（20–100） */
        @JavascriptInterface
        public int floatAlpha() {
            return FloatWindow.alphaPct();
        }

        /** 网页「透明度」滑块：实时写系统窗口 alpha */
        @JavascriptInterface
        public void setFloatAlpha(final int pct) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() { FloatWindow.setAlphaPct(pct); }
            });
        }

        /** 网页设置过滤模式（0=全局，1=指定应用）。
         *  名单由网页下拉里的「完成」统一落地；这里只切模式，不反向唤起网页，
         *  否则网页 applyFloatMode → 原生 openFloatAppPicker → 网页 __waveOpenFloatApps 无限递归，
         *  弹层会被反复关闭重开（表现为闪烁错乱）。 */
        @JavascriptInterface
        public void setFloatFilterMode(final int mode) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    final boolean apps = (mode == FloatWindow.MODE_WHITELIST);
                    // 切到全局只改模式，不清空名单：用户点「关闭/开启」再切回「指定」时
                    // 原勾选要自动恢复。只有「完成」时的空选（applyPickedApps）才真正清空。
                    FloatWindow.setFilter(MainActivity.this,
                            apps ? FloatWindow.MODE_WHITELIST : FloatWindow.MODE_GLOBAL,
                            FloatWindow.filterApps());
                    pushFloatFilter();
                    if (!apps) toast("已设为全局开启");
                }
            });
        }

        /** 网页点「应用名单…」：打开页内浮层（原生 Dialog 是独立窗口，跟不上深浅色也做不出页内模糊） */
        @JavascriptInterface
        public void pickFloatAppsJs() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() { openFloatAppPicker(); }
            });
        }

        /** 页内名单浮层的数据源：可启动应用（名称 + 包名）JSON，按名称排序 */
        @JavascriptInterface
        public String listApps() {
            JSONArray arr = new JSONArray();
            try {
                for (String[] a : appList()) {
                    JSONObject o = new JSONObject();
                    o.put("n", a[0]);
                    o.put("p", a[1]);
                    arr.put(o);
                }
            } catch (Throwable ignored) { }
            return arr.toString();
        }

        /** 白名单已选包名 JSON（浮层打开时恢复勾选；取消则不改动） */
        @JavascriptInterface
        public String floatFilterPackages() {
            JSONArray arr = new JSONArray();
            try {
                for (String p : FloatWindow.filterApps()) arr.put(p);
            } catch (Throwable ignored) { }
            return arr.toString();
        }

        /** 页内浮层点确定：写白名单，空数组按全局处理 */
        @JavascriptInterface
        public void applyFloatApps(final String json) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    java.util.List<String> picked = new java.util.ArrayList<>();
                    try {
                        JSONArray arr = new JSONArray(json == null ? "[]" : json);
                        for (int i = 0; i < arr.length(); i++) {
                            String p = arr.optString(i, "");
                            if (p != null && p.length() > 0) picked.add(p);
                        }
                    } catch (Throwable ignored) { }
                    applyPickedApps(picked);
                }
            });
        }

        /** 单个应用图标 → data:image/png;base64，浮层列表进入视口时才要（带缓存） */
        @JavascriptInterface
        public String appIcon(String pkg) {
            if (pkg == null || pkg.length() == 0) return "";
            synchronized (appIconCache) {
                String hit = appIconCache.get(pkg);
                if (hit != null) return hit;
            }
            String out = "";
            try {
                Drawable d = getPackageManager().getApplicationIcon(pkg);
                // 30dp 显示尺寸，按 density 换算后限制在 48–96px：够清晰又不至于让 base64 太大
                float density = getResources().getDisplayMetrics().density;
                int side = (int) Math.max(48, Math.min(96, 30 * density));
                Bitmap bm = Bitmap.createBitmap(side, side, Bitmap.Config.ARGB_8888);
                android.graphics.Canvas c = new android.graphics.Canvas(bm);
                d.setBounds(0, 0, side, side);
                d.draw(c);
                ByteArrayOutputStream bos = new ByteArrayOutputStream();
                bm.compress(Bitmap.CompressFormat.PNG, 88, bos);
                out = "data:image/png;base64," + Base64.encodeToString(bos.toByteArray(), Base64.NO_WRAP);
            } catch (Throwable ignored) { }
            synchronized (appIconCache) { appIconCache.put(pkg, out); }
            return out;
        }

        /** 网页「正在播放」条：读取媒体会话信息（需用户在系统设置里开启通知访问） */
        @JavascriptInterface
        public String mediaInfo() {
            JSONObject o = new JSONObject();
            try {
                boolean granted = mediaAccessGranted();
                o.put("enabled", granted);
                if (!granted) {
                    mediaArtKey = null;
                    o.put("art", "");
                    return o.toString();
                }
                MediaController c = activeMediaController();
                o.put("sessions", mediaSessionCount);
                if (c == null) {
                    mediaArtKey = null;
                    o.put("state", "none");
                    o.put("art", "");
                    return o.toString();
                }
                MediaMetadata md = c.getMetadata();
                String mTitle = mediaText(md, MediaMetadata.METADATA_KEY_TITLE);
                String mArtist = mediaText(md, MediaMetadata.METADATA_KEY_ARTIST);
                String mAlbum = mediaText(md, MediaMetadata.METADATA_KEY_ALBUM);
                long mDuration = md == null ? 0 : md.getLong(MediaMetadata.METADATA_KEY_DURATION);
                String pkg = c.getPackageName() == null ? "" : c.getPackageName();
                // 曲目没变就不重传封面：data URL 很长，1s 轮询重复塞会拖慢桥接。
                // 但部分播放器的封面是异步填进 MediaMetadata 的：首轮取到空图时不能锁 key，
                // 否则这一曲的封面就算后来就绪也永远不会再读（切歌再切回来才会显示）。
                String artKey = mTitle + "\u0000" + mArtist + "\u0000" + mAlbum + "\u0000" + mDuration + "\u0000" + pkg;
                if (!artKey.equals(mediaArtKey)) {
                    String art = encodeMediaArt(c);
                    if (art != null && !art.isEmpty()) {
                        mediaArtKey = artKey;
                        o.put("art", art);
                    } else {
                        o.put("art", "");   // 不锁 key，下一轮重试；前端据此清掉旧封面
                    }
                }
                o.put("title", mTitle);
                o.put("artist", mArtist);
                o.put("album", mAlbum);
                o.put("duration", mDuration);
                o.put("package", pkg);
                PlaybackState st = c.getPlaybackState();
                int state = st == null ? PlaybackState.STATE_NONE : st.getState();
                o.put("state", state == PlaybackState.STATE_PLAYING ? "playing"
                        : state == PlaybackState.STATE_PAUSED ? "paused" : "stopped");
                o.put("position", st == null ? 0 : st.getPosition());
                long a = st == null ? 0 : st.getActions();
                o.put("canPlay", (a & (PlaybackState.ACTION_PLAY | PlaybackState.ACTION_PLAY_PAUSE)) != 0);
                o.put("canPause", (a & (PlaybackState.ACTION_PAUSE | PlaybackState.ACTION_PLAY_PAUSE)) != 0);
                o.put("canNext", (a & PlaybackState.ACTION_SKIP_TO_NEXT) != 0);
                o.put("canPrev", (a & PlaybackState.ACTION_SKIP_TO_PREVIOUS) != 0);
            } catch (Throwable t) {
                String msg = t.getClass().getSimpleName() + ": " + t.getMessage();
                Log.i("wave", "mediaInfo failed: " + msg);
                try { o.put("error", msg); } catch (Throwable ignored) {}
            }
            return o.toString();
        }

        /** 打开「通知访问」总列表：媒体会话读取的唯一授权入口，没有运行时弹窗。
            详情设置页在部分 ROM 上会打开即退，所以统一走总列表并 toast 指明要打开的应用。 */
        @JavascriptInterface
        public void requestMediaAccess() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    try {
                        Intent it = new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS);
                        it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        startActivity(it);
                        toast("请在「通知访问」里打开「律动」");
                    } catch (Throwable t) {
                        toast("打不开通知访问设置，请到系统设置里手动搜索「通知访问」");
                    }
                }
            });
        }

        /** 播放 / 暂停 / 上一首 / 下一首；TransportControls 失败时退回媒体键事件 */
        @JavascriptInterface
        public void mediaControl(final String action) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    MediaController c = activeMediaController();
                    if (c == null) return;
                    try {
                        MediaController.TransportControls ctl = c.getTransportControls();
                        if ("play".equals(action)) ctl.play();
                        else if ("pause".equals(action)) ctl.pause();
                        else if ("next".equals(action)) ctl.skipToNext();
                        else if ("prev".equals(action)) ctl.skipToPrevious();
                        else {
                            PlaybackState st = c.getPlaybackState();
                            if (st != null && st.getState() == PlaybackState.STATE_PLAYING) ctl.pause();
                            else ctl.play();
                        }
                    } catch (Throwable t) {
                        int code = "next".equals(action) ? KeyEvent.KEYCODE_MEDIA_NEXT
                                : "prev".equals(action) ? KeyEvent.KEYCODE_MEDIA_PREVIOUS
                                : "pause".equals(action) ? KeyEvent.KEYCODE_MEDIA_PAUSE
                                : KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE;
                        try {
                            c.dispatchMediaButtonEvent(new KeyEvent(KeyEvent.ACTION_DOWN, code));
                            c.dispatchMediaButtonEvent(new KeyEvent(KeyEvent.ACTION_UP, code));
                        } catch (Throwable ignored) {}
                    }
                }
            });
        }

        /** 导出方案：把网页序列化好的 JSON 文本交给系统，让用户选保存位置 */
        @JavascriptInterface
        public void exportProfile(final String json, final String fileName) {
            if (json == null) return;
            pendingProfileText = json;
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    try {
                        Intent it = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                        it.addCategory(Intent.CATEGORY_OPENABLE);
                        it.setType("application/json");
                        it.putExtra(Intent.EXTRA_TITLE, fileName == null ? "profile.json" : fileName);
                        startActivityForResult(it, REQ_PROFILE_EXPORT);
                    } catch (Throwable t) {
                        web.evaluateJavascript("window.__waveProfileError && window.__waveProfileError('导出已取消或不可用')", null);
                    }
                }
            });
        }

        /** 导入方案：打开系统文件选择器，读到的文本回传网页走同一套校验 */
        @JavascriptInterface
        public void importProfile() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    try {
                        Intent it = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                        it.addCategory(Intent.CATEGORY_OPENABLE);
                        it.setType("*/*");
                        startActivityForResult(it, REQ_PROFILE_IMPORT);
                    } catch (Throwable t) {
                        web.evaluateJavascript("window.__waveProfileError && window.__waveProfileError('导入已取消或不可用')", null);
                    }
                }
            });
        }
    }

    /**
     * 蓝牙耳机/音箱是否接着。
     * 用 AudioManager 的输出设备列表判断，不需要 BLUETOOTH_CONNECT 权限（Android 12+ 才会要）；
     * 耳机连着但系统把声音路由到扬声器时这里仍返回 true —— 与「是否连接」的字面语义一致。
     */
    private boolean btAudioConnected() {
        try {
            AudioManager am = (AudioManager) getSystemService(AUDIO_SERVICE);
            if (am == null) return false;
            for (AudioDeviceInfo d : am.getDevices(AudioManager.GET_DEVICES_OUTPUTS)) {
                switch (d.getType()) {
                    case AudioDeviceInfo.TYPE_BLUETOOTH_A2DP:
                    case AudioDeviceInfo.TYPE_BLUETOOTH_SCO:
                    case AudioDeviceInfo.TYPE_BLE_HEADSET:
                    case AudioDeviceInfo.TYPE_BLE_SPEAKER:
                    case AudioDeviceInfo.TYPE_BLE_BROADCAST:
                        return true;
                    default:
                        break;
                }
            }
        } catch (Throwable ignored) {
        }
        return false;
    }

    // ---------- 媒体会话：只读曲目信息 + 播放控制（通知访问授权） ----------
    /** getActiveSessions() 只认用户已在「通知访问」里打开的通知监听组件 */
    private ComponentName mediaListenerComponent() {
        return new ComponentName(getPackageName(), MediaListenerService.class.getName());
    }

    /** 最近一次读到的媒体会话数，仅用于网页上诊断「授权了但没读到」 */
    private volatile int mediaSessionCount = 0;
    /** 封面按曲目变化才传输：同一首歌的 1s 轮询不重复塞 base64 */
    private String mediaArtKey = null;

    private boolean mediaAccessGranted() {
        try {
            String flat = Settings.Secure.getString(getContentResolver(), "enabled_notification_listeners");
            if (flat == null || flat.isEmpty()) return false;
            String target = mediaListenerComponent().flattenToString();
            for (String part : flat.split(":")) if (target.equals(part.trim())) return true;
            // 部分 ROM 写的是「包名/短类名」，这里放宽一次；本 App 只有一个通知监听服务。
            if (flat.contains(getPackageName() + "/" + MediaListenerService.class.getSimpleName())) return true;
            return flat.contains(getPackageName());
        } catch (Throwable ignored) {
        }
        return false;
    }

    /** 优先取正在播放的会话，否则取第一个活跃会话 */
    private MediaController activeMediaController() {
        if (!mediaAccessGranted()) { mediaSessionCount = 0; return null; }
        try {
            MediaSessionManager msm = (MediaSessionManager) getSystemService(Context.MEDIA_SESSION_SERVICE);
            if (msm == null) return null;
            List<MediaController> sessions = msm.getActiveSessions(mediaListenerComponent());
            mediaSessionCount = sessions == null ? 0 : sessions.size();
            if (sessions == null || sessions.isEmpty()) return null;
            for (MediaController c : sessions) {
                PlaybackState st = c.getPlaybackState();
                if (st != null && st.getState() == PlaybackState.STATE_PLAYING) return c;
            }
            return sessions.get(0);
        } catch (Throwable ignored) {
            mediaSessionCount = 0;
            return null;
        }
    }

    /** 取专辑封面（或单曲封面），缩到 192px 后转 data:image/jpeg;base64，避免每帧传大图 */
    private static String encodeMediaArt(MediaController c) {
        try {
            MediaMetadata md = c.getMetadata();
            if (md == null) return "";
            Bitmap b = md.getBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART);
            if (b == null) b = md.getBitmap(MediaMetadata.METADATA_KEY_ART);
            if (b == null || b.getWidth() <= 0 || b.getHeight() <= 0) return "";
            float scale = Math.min(1f, 192f / Math.max(b.getWidth(), b.getHeight()));
            int w = Math.max(1, Math.round(b.getWidth() * scale));
            int h = Math.max(1, Math.round(b.getHeight() * scale));
            Bitmap small = Bitmap.createScaledBitmap(b, w, h, true);
            ByteArrayOutputStream bos = new ByteArrayOutputStream();
            small.compress(Bitmap.CompressFormat.JPEG, 76, bos);
            small.recycle();
            String data = Base64.encodeToString(bos.toByteArray(), Base64.NO_WRAP);
            bos.close();
            return "data:image/jpeg;base64," + data;
        } catch (Throwable ignored) {
            return "";
        }
    }

    private static String mediaText(MediaMetadata md, String key) {
        try {
            CharSequence v = md == null ? null : md.getText(key);
            return v == null ? "" : v.toString();
        } catch (Throwable ignored) {
            return "";
        }
    }

    /** 手机上没有"系统媒体条"和"全屏按钮"（本身已沉浸全屏），注入 CSS 去掉；
     *  空态上方的旋转音符也去掉，只留文案；文案换成手机的说法 */
    private void applyPageTweaks() {
        String js = "(function(){"
                + "var st=document.createElement('style');"
                + "st.textContent='#sysbar,#fullscreen,#empty .ring{display:none!important}';"
                + "document.head.appendChild(st);"
                + "var t=document.getElementById('emptyTitle');"
                + "if(t && t.textContent.indexOf('系统音频')>=0) t.textContent='正在准备音频采集…';"
                + "var u=document.getElementById('emptySub');"
                + "if(u) u.textContent='首次使用需要允许「录制或投放」';"
                + "})();";
        web.evaluateJavascript(js, null);
    }

    /** 把当前采集来源同步给网页「系统参数」首行的「采集」下拉 */
    private void notifyCaptureSource() {
        if (web == null || !pageReady) return;
        final String src = captureSource;
        web.evaluateJavascript("try{window.__waveCaptureSource&&window.__waveCaptureSource("
                + JSONObject.quote(src) + ")}catch(e){}", null);
    }

    /** 应用内只记开关意图，不挂浮窗；真正显示等回到桌面由 onPause 触发 */
    private void setFloatWindow(boolean enabled) {
        if (!enabled) {
            FloatWindow.setWanted(this, false);
            FloatWindow.hide();
            pushFloatState();
            toast("已关闭显示");
            return;
        }
        FloatWindow.setWanted(this, true);
        if (!FloatWindow.canDraw(this)) {
            toast("请为「律动」打开「显示在其他应用上层」，返回后可生效");
            FloatWindow.openSettings(this);
        } else if (FloatWindow.filterMode() == FloatWindow.MODE_WHITELIST) {
            // 刚切到「指定应用」档：即使名单还没勾，反馈也按用户选的档位走
            toast("切换到指定应用后显示，点通知可解锁调整");
        } else {
            toast("返回桌面后自动显示，点通知可解锁调整");
        }
        pushFloatState();
    }

    /** 回到前台只做权限复核：应用在前台一律不显示浮窗 */
    private void syncFloatWindow() {
        if (FloatWindow.isWanted() && !FloatWindow.canDraw(this)) {
            FloatWindow.hide();
            FloatWindow.setWanted(this, false);
            toast("悬浮窗权限已关闭，开关已复位");
        }
        pushFloatState();
    }

    private void pushFloatState() {
        if (web == null || !pageReady) return;
        web.evaluateJavascript("try{window.__waveFloatState&&window.__waveFloatState("
                + (FloatWindow.isWanted() ? "true" : "false") + ")}catch(e){}", null);
        pushFloatFilter();
    }

    /** 把过滤模式与已选数量回推网页，下拉/按钮据此显示 */
    private void pushFloatFilter() {
        if (web == null || !pageReady) return;
        web.evaluateJavascript("try{window.__waveFloatFilter&&window.__waveFloatFilter("
                + FloatWindow.filterMode() + "," + FloatWindow.filterApps().size() + ")}catch(e){}", null);
    }

    /** 可启动应用列表：缓存 5 分钟，页内名单浮层每次打开都会问一次 */
    private List<String[]> appList() {
        long now = SystemClock.elapsedRealtime();
        if (appListCache != null && now - appListCacheAt < 5 * 60 * 1000L) return appListCache;
        appListCache = AppFilter.launchable(this);
        appListCacheAt = now;
        return appListCache;
    }

    /** 打开页内应用名单浮层（名单渲染在 WebView 里，才能跟网页同一套玻璃与深浅色） */
    private void openFloatAppPicker() {
        if (web == null || !pageReady) {
            toast("页面还在加载，稍后再试");
            return;
        }
        web.evaluateJavascript(
                "try{window.__waveOpenFloatApps&&window.__waveOpenFloatApps()}catch(e){}", null);
    }

    /** 名单确认后统一落地：空选按全局，否则写白名单并检查悬浮窗 / 使用情况两项权限 */
    private void applyPickedApps(java.util.List<String> picked) {
        if (picked.isEmpty()) {
            // 一个都不选等于全局，避免「开了浮窗却哪都不显示」的困惑
            FloatWindow.setFilter(this, FloatWindow.MODE_GLOBAL, null);
            FloatWindow.setWanted(this, true);
            toast("未选应用，已按全局显示");
        } else {
            FloatWindow.setFilter(this, FloatWindow.MODE_WHITELIST, picked);
            FloatWindow.setWanted(this, true);
            if (!FloatWindow.canDraw(this)) {
                FloatWindow.openSettings(this);
            } else if (!AppFilter.hasUsageAccess(this)) {
                toast("还需开启「使用情况访问」，才能按前台应用显示");
                AppFilter.openUsageAccessSettings(this);
            } else {
                toast("已选 " + picked.size() + " 个应用，切到这些应用时显示浮窗");
            }
        }
        pushFloatState();
    }

    private void showOverlay(String title, String sub) {
        ovTitle.setText(title);
        ovSub.setText(sub);
        overlay.setVisibility(View.VISIBLE);
    }

    /** 需要用户点一下去授权的浮层 */
    private void showAuth(String title, String sub) {
        ovBtn.setText("开始监听");
        showOverlay(title, sub);
    }

    private void hideOverlay() {
        overlay.setVisibility(View.GONE);
    }

    // ---------------- 授权与采集 ----------------

    private void ensurePermissionThenProjection() {
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, REQ_AUDIO);
            return;
        }
        requestProjection();
    }

    private void requestProjection() {
        MediaProjectionManager mpm = (MediaProjectionManager) getSystemService(MEDIA_PROJECTION_SERVICE);
        try {
            startActivityForResult(mpm.createScreenCaptureIntent(), REQ_PROJECTION);
        } catch (Exception e) {
            State.error = "无法调起授权: " + e.getMessage();
        }
    }

    private void startCaptureIntent(int resultCode, Intent data) {
        captureSource = "system";   // 走投影授权进来的都是系统内录
        notifyCaptureSource();
        Intent i = new Intent(this, CaptureService.class)
                .setAction(CaptureService.ACTION_START)
                .putExtra(CaptureService.EXTRA_RESULT_CODE, resultCode)
                .putExtra(CaptureService.EXTRA_RESULT_DATA, data);
        startForegroundService(i);
    }

    /** 长按提示条：切到麦克风采集，用来验证"是抓不到声音还是渲染坏了" */
    private void startMicFallback() {
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            pendingMicFallback = true;
            requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, REQ_AUDIO);
            return;
        }
        pendingMicFallback = false;
        hideOverlay();
        // 系统内录正在跑：必须先把旧服务完整停掉（释放 AudioRecord、停 MediaProjection、
        // 注销它的 onStop 回调），否则旧 worker / 回调会把刚起来的麦克风采集又关掉，
        // 表现就是「toast 说切了，但画面完全没反应」。
        if (CaptureService.runningFlag) {
            stopService(new Intent(this, CaptureService.class));
            ui.postDelayed(new Runnable() {
                @Override
                public void run() { startMicCapture(); }
            }, 500);
        } else {
            startMicCapture();
        }
    }

    /** 真正拉起麦克风采集：等 800ms 回读状态，toast 说人话，不再无条件报成功 */
    private void startMicCapture() {
        State.error = "";
        captureSource = "mic";
        notifyCaptureSource();
        Intent i = new Intent(this, CaptureService.class)
                .setAction(CaptureService.ACTION_START)
                .putExtra(CaptureService.EXTRA_SOURCE, "mic");
        startForegroundService(i);
        ui.postDelayed(new Runnable() {
            @Override
            public void run() {
                if (CaptureService.runningFlag && State.device.startsWith("麦克风")) {
                    toast("已切换到麦克风采集");
                } else {
                    toast("麦克风未启动：" + (State.error.isEmpty() ? "请查看 logcat(wave)" : State.error));
                }
            }
        }, 800);
    }

    /** 从网页「采集」下拉切回系统音频：先停干净麦克风服务，再走投影授权 */
    private void startSystemCapture() {
        captureSource = "system";
        notifyCaptureSource();
        if (CaptureService.runningFlag) {
            stopService(new Intent(this, CaptureService.class));
            ui.postDelayed(new Runnable() {
                @Override
                public void run() { ensurePermissionThenProjection(); }
            }, 500);
        } else {
            ensurePermissionThenProjection();
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_PROFILE_EXPORT) {
            if (resultCode == RESULT_OK && data != null && data.getData() != null) {
                OutputStream os = null;
                try {
                    os = getContentResolver().openOutputStream(data.getData());
                    if (os != null) {
                        os.write(pendingProfileText.getBytes(StandardCharsets.UTF_8));
                        os.flush();
                        toast("方案已保存");
                    }
                } catch (Throwable t) {
                    toast("保存失败：" + t.getMessage());
                } finally {
                    if (os != null) try { os.close(); } catch (Throwable ignored) {}
                    pendingProfileText = "";
                }
            }
            return;
        }
        if (requestCode == REQ_PROFILE_IMPORT) {
            if (resultCode == RESULT_OK && data != null && data.getData() != null) {
                InputStream is = null;
                try {
                    is = getContentResolver().openInputStream(data.getData());
                    if (is != null) {
                        ByteArrayOutputStream bos = new ByteArrayOutputStream();
                        byte[] buf = new byte[4096];
                        int n;
                        while ((n = is.read(buf)) > 0) bos.write(buf, 0, n);
                        String text = new String(bos.toByteArray(), StandardCharsets.UTF_8);
                        web.evaluateJavascript("window.__waveProfileImported && window.__waveProfileImported(" + JSONObject.quote(text) + ")", null);
                    }
                } catch (Throwable t) {
                    web.evaluateJavascript("window.__waveProfileError && window.__waveProfileError('读取文件失败')", null);
                } finally {
                    if (is != null) try { is.close(); } catch (Throwable ignored) {}
                }
            }
            return;
        }
        if (requestCode != REQ_PROJECTION) return;
        if (resultCode == RESULT_OK && data != null) {
            hideOverlay();
            startCaptureIntent(resultCode, data);
        } else {
            showAuth("未拿到授权", "没有「录制或投放」权限就无法采集其他应用的声音。\n点下面按钮再试一次，记得选「整个屏幕」。");
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQ_NOTIFY) {
            // 通知授权落定后再问录音，两个弹窗不能并发
            if (!isFinishing() && !CaptureService.runningFlag) startPermissionChain();
            return;
        }
        if (requestCode != REQ_AUDIO) return;
        if (grantResults.length == 0) {
            // 请求没真正送达（窗口未就绪等），别谎报"被拒绝"，留着卡片让用户再点一次
            showPrepare();
            return;
        }
        boolean ok = grantResults[0] == PackageManager.PERMISSION_GRANTED;
        if (ok) {
            if (pendingMicFallback) {
                pendingMicFallback = false;
                startMicFallback();   // 授权是从长按麦克风入口弹的，继续切麦克风
            } else {
                requestProjection();
            }
        } else {
            pendingMicFallback = false;
            showAuth("需要录音权限", "采集系统声音需要「录音」权限（系统要求，用来读取内录音频）。\n请到系统设置里允许后重试。");
        }
    }

    @Override
    public void onModeChanged(String mode, boolean capture) {
        if (!capture || "off".equals(mode)) {
            stopService(new Intent(this, CaptureService.class));
            hideOverlay();   // 页面自己有「监听已关闭」提示，不用再盖一层
            // 采集停了就没有数据可画，先收掉浮窗，避免桌面上留一块静止的旧画面
            FloatWindow.setWanted(this, false);
            FloatWindow.hide();
            pushFloatState();
            return;
        }
        if (CaptureService.runningFlag) {
            hideOverlay();
            return;
        }
        // 网页在 firstRunDisclaimer() 之前就 setMode()，首次流程里声明还没弹出/确认：
        // 此时若直接盖「准备监听」浮层，声明会被挡住且点不到「我已了解」。先压住，等确认后再接权限链。
        if (!disclaimerAcked) {
            preparePending = true;
            hideOverlay();
        } else {
            showPrepare();
        }
        askOnce();
    }

    /** 每次进程只发起一次请求；真正启动权限链要等网页声明弹窗确认（先声明、后授权） */
    private void askOnce() {
        if (autoAsked) return;
        autoAsked = true;
        // onCreate 阶段窗口还没 attach，这时 requestPermissions 会立刻回空 grantResults。
        // 权限链必须晚于网页声明弹窗：声明显示后等用户点「我已了解」由 disclaimerAck() 放行；
        // 这里最多轮询 10 秒等网页就绪，仍没就绪（页面加载失败/JS 异常）才兜底启动，
        // 避免声明永远不出现时把采集卡死。
        ui.postDelayed(new Runnable() {
            int waited = 0;
            @Override
            public void run() {
                if (isFinishing() || CaptureService.runningFlag || disclaimerAcked) return;
                if ("receiver".equals(State.mode)) return;   // 接收模式不采集，无需权限
                if (disclaimerShown) return;   // 声明弹窗已显示，交给用户确认
                waited += 300;
                if (waited >= 10000) {
                    startPermissionChain();    // 网页没加载出来，兜底
                } else {
                    ui.postDelayed(this, 300);
                }
            }
        }, 600);
    }

    /** 「准备监听」卡片：引导用户点按钮并选「整个屏幕」 */
    private void showPrepare() {
        showAuth("准备监听系统音频",
                "点「开始监听」后，系统会让你选范围：请选「整个屏幕」，\n默认的「单个应用」只能录到选中的那一个应用。");
    }

    // ---------------- 生命周期 ----------------

    @Override
    protected void onResume() {
        super.onResume();
        // 回到前台时重判一次蓝牙：中途连上/断开耳机，延迟要跟着变（页面没加载完时调用是空操作）
        if (web != null) {
            web.evaluateJavascript("try{window.__waveRefreshDelay&&window.__waveRefreshDelay()}catch(e){}", null);
            // 从「通知访问」设置页返回时立刻刷新媒体条，不用等下一轮 1s 轮询
            web.evaluateJavascript("try{window.__waveMediaRefresh&&window.__waveMediaRefresh()}catch(e){}", null);
            // 从桌面回应用：后台 WS 常被断开，主动补连 + 重设渲染计时，避免画面停在空态
            web.evaluateJavascript("try{window.__waveWake&&window.__waveWake()}catch(e){}", null);
        }
        // 应用在前台时不显示浮窗（只留应用内画面）；从授权页返回时也在这里复核权限
        FloatWindow.setAppForeground(true);
        syncFloatWindow();
    }

    @Override
    protected void onPause() {
        super.onPause();
        // 退到后台才允许挂浮窗；用户在应用内开关后也是这一刻生效
        FloatWindow.setAppForeground(false);
    }

    @Override
    public void onConfigurationChanged(android.content.res.Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        FloatWindow.relayout();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) applyImmersive();
    }

    /** 真·全面屏：内容铺到状态栏/导航栏下面，否则顶部会留一条黑边 */
    private void applyImmersive() {
        Window w = getWindow();
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams lp = w.getAttributes();
            lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            w.setAttributes(lp);
        }
        if (Build.VERSION.SDK_INT >= 30) {
            w.setDecorFitsSystemWindows(false);
            w.setStatusBarColor(Color.TRANSPARENT);
            w.setNavigationBarColor(Color.TRANSPARENT);
            // 注意：Window.getInsetsController() 在 decor 还没 install 时会 NPE，
            // 先 getDecorView() 强制创建，再从 decor 上取控制器并做空判。
            View decor = w.getDecorView();
            WindowInsetsController c = decor.getWindowInsetsController();
            if (c == null) c = w.getInsetsController();
            if (c != null) {
                c.hide(WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars());
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            View d = w.getDecorView();
            d.setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
        }
    }

    @Override
    public void onBackPressed() {
        long now = SystemClock.elapsedRealtime();
        if (now - lastBack < 2000) {
            super.onBackPressed();
        } else {
            lastBack = now;
            toast("再按一次退出");
        }
    }

    @Override
    protected void onDestroy() {
        State.listener = null;
        ui.removeCallbacksAndMessages(null);
        if (isFinishing()) {
            try {
                stopService(new Intent(this, CaptureService.class));
            } catch (Exception ignored) {
            }
            // 采集已停，别在桌面上留一块没有数据的浮窗；wanted 保留，下次进 App 会自动恢复
            FloatWindow.hide();
        }
        if (web != null) {
            root.removeView(web);
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}
