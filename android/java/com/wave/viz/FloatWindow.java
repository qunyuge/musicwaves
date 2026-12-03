package com.wave.viz;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.provider.Settings;
import android.util.DisplayMetrics;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

/**
 * 系统级透明悬浮窗（第二阶段）。
 *
 * 渲染完全交给 LocalServer 上的 widget 页面，这里只管窗口容器：
 * - 应用在前台时不显示浮窗（避免与应用内画面重影），退到后台才挂上；
 * - 未锁定时顶部出现拖动手柄，可拖动 / 缩放 / 锁定；
 * - 锁定后 FLAG_NOT_TOUCHABLE，点击穿透到底层应用，与桌面歌词一致；
 * - 位置、尺寸、锁定状态全部按 dp 存 SharedPreferences，重启 / 横竖屏后恢复。
 */
public final class FloatWindow {

    private static final String PREFS = "wave-float";
    private static final String KEY_WANTED = "enabled";
    private static final String KEY_LOCKED = "locked";
    private static final String KEY_X = "x_dp";
    private static final String KEY_Y = "y_dp";
    private static final String KEY_W = "w_dp";
    private static final String KEY_H = "h_dp";
    private static final String KEY_FILTER_MODE = "filter_mode";   // 0=全局 1=指定应用
    private static final String KEY_FILTER_APPS = "filter_apps";   // 逗号分隔包名
    private static final String KEY_ALPHA = "alpha_pct";           // 浮窗不透明度 20–100

    public static final int MODE_GLOBAL = 0;
    public static final int MODE_WHITELIST = 1;

    private static final int DEF_W = 340, DEF_H = 140, DEF_X = 24, DEF_Y = 120;
    private static final int MIN_W = 160, MIN_H = 80;
    /**
     * 松手吸附的触发距离（dp）。要做到「离得很近才吸」：4dp 约 1.3mm，
     * 基本只有真的怼到边上才会被吸过去。
     */
    private static final int SNAP_DP = 4;
    /** 手柄高度：34dp 让每个图标的可点区域足够大，太薄手指很难连续点中 */
    private static final int HANDLE_H_DP = 34;
    /** 透明度下限：再低就看不见画面，也点不到手柄 */
    public static final int MIN_ALPHA = 20;
    private static final long POLL_MS = 1200;

    private static volatile boolean wanted = false;
    private static volatile boolean locked = true;
    private static volatile boolean showing = false;
    private static volatile boolean appForeground = false;
    private static volatile String lastError = "";
    private static volatile int filterMode = MODE_GLOBAL;
    private static volatile java.util.Set<String> filterApps = new java.util.HashSet<>();
    /** 「调节浮窗」临时豁免白名单：让用户在任何界面都能调，锁定或回应用内时自动撤销 */
    private static volatile boolean forceVisible = false;
    /** 浮窗不透明度（百分比）。锁定态按它生效，解锁调整态临时拉满，免得手柄太淡看不清 */
    private static volatile int alphaPct = 100;

    /** 前台应用轮询：全局模式下用不上，指定应用模式每 POLL_MS 判一次当前前台包名 */
    private static final android.os.Handler pollHandler =
            new android.os.Handler(android.os.Looper.getMainLooper());
    private static volatile boolean polling = false;
    private static final Runnable POLL_TASK = new Runnable() {
        @Override public void run() {
            if (!wanted) { polling = false; return; }
            refreshVisibility();
            pollHandler.postDelayed(this, POLL_MS);
        }
    };

    private static Context appCtx;
    private static WindowManager wm;
    private static WindowManager.LayoutParams lp;
    private static FrameLayout container;
    private static WebView web;
    private static View handle;
    private static View resizeKnob;
    private static ImageView lockBtn;
    /** 透明度档位提示（浮窗中央闪现 1 秒），与手柄同生命周期 */
    private static TextView alphaTip;
    private static final android.os.Handler uiHandler =
            new android.os.Handler(android.os.Looper.getMainLooper());
    private static int xDp = DEF_X, yDp = DEF_Y, wDp = DEF_W, hDp = DEF_H;

    private FloatWindow() { }

    public static boolean supported() { return true; }
    public static boolean isWanted() { return wanted; }
    public static boolean isShowing() { return showing; }
    public static boolean isLocked() { return locked; }
    public static int alphaPct() { return alphaPct; }
    public static String lastError() { return lastError; }

    /**
     * 透明度分两种施加方式，总效果一致、切换不跳变：
     * - 锁定态：整窗 {@code lp.alpha}，由 SurfaceFlinger 直接合成，最省电；
     * - 解锁调整态：只调 WebView 自身 alpha，手柄 / 边框保持不透明，边拖边看效果。
     */
    /** 返回本次是否真的重排过窗口，供 setLocked() 决定是否还要为 flags 再重排一次 */
    private static boolean applyAlpha() {
        float a = clamp(alphaPct, MIN_ALPHA, 100) / 100f;
        if (web != null) web.setAlpha(locked ? 1f : a);
        if (showing && wm != null && lp != null && container != null) {
            float target = locked ? a : 1f;
            // 关键：只有整窗 alpha 真的变了才 updateViewLayout。
            // 解锁调整态 lp.alpha 恒为 1，若每次点按钮都重排一次窗口，部分 ROM 会重建
            // 输入通道并取消进行中的触摸序列，表现为「点一次之后再也点不动」。
            if (Math.abs(lp.alpha - target) > 0.001f) {
                lp.alpha = target;
                updateWindow();
                return true;
            }
        }
        return false;
    }

    private static void updateWindow() {
        if (!showing || wm == null || lp == null || container == null) return;
        try { wm.updateViewLayout(container, lp); } catch (Throwable ignored) { }
    }

    /** 设置浮窗不透明度（20–100%） */
    public static void setAlphaPct(int pct) {
        alphaPct = clamp(pct, MIN_ALPHA, 100);
        savePrefs();
        applyAlpha();
    }

    /** 手柄上的透明度按钮：在几档常用值之间循环，边调边看。档位拉成等差，每一下都看得出区别 */
    private static final int[] ALPHA_STEPS = {100, 80, 60, 40, 20};

    public static void cycleAlpha(Context ctx) {
        int next = ALPHA_STEPS[0];
        for (int v : ALPHA_STEPS) {
            if (alphaPct > v) { next = v; break; }
        }
        setAlphaPct(next);
        showAlphaTip(ctx);
    }

    /** 点击后在浮窗中央闪一下当前档位：比底部 toast 更贴手，能立刻确认「点到了」 */
    private static void showAlphaTip(Context ctx) {
        if (alphaTip == null) {
            toast(ctx, "透明度 " + alphaPct + "%");
            return;
        }
        TextView tip = alphaTip;
        tip.setText("透明度 " + alphaPct + "%");
        tip.setVisibility(View.VISIBLE);
        tip.setAlpha(1f);
        uiHandler.removeCallbacksAndMessages(null);
        uiHandler.postDelayed(new Runnable() {
            @Override public void run() {
                TextView t = alphaTip;
                if (t == null) return;
                t.animate().cancel();
                t.animate().alpha(0f).setDuration(220).start();
                uiHandler.postDelayed(new Runnable() {
                    @Override public void run() {
                        TextView t2 = alphaTip;
                        if (t2 != null && t2.getAlpha() < 0.1f) t2.setVisibility(View.GONE);
                    }
                }, 260);
            }
        }, 850);
    }

    /** 按钮按下闪一下，给出「已响应」的即时反馈 */
    private static void pressFlash(final View v) {
        if (v == null) return;
        v.animate().cancel();
        v.setAlpha(0.4f);
        v.animate().alpha(1f).setDuration(150).start();
    }

    /** 进程被回收后广播仍可能到达，静态字段要先从 SharedPreferences 恢复 */
    public static void ensureLoaded(Context ctx) {
        if (appCtx == null) load(ctx);
    }

    public static void load(Context ctx) {
        appCtx = ctx.getApplicationContext();
        try {
            SharedPreferences p = appCtx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            wanted = p.getBoolean(KEY_WANTED, false);
            locked = p.getBoolean(KEY_LOCKED, true);
            xDp = p.getInt(KEY_X, DEF_X);
            yDp = p.getInt(KEY_Y, DEF_Y);
            wDp = p.getInt(KEY_W, DEF_W);
            hDp = p.getInt(KEY_H, DEF_H);
            filterMode = p.getInt(KEY_FILTER_MODE, MODE_GLOBAL);
            filterApps = parseApps(p.getString(KEY_FILTER_APPS, ""));
            alphaPct = clamp(p.getInt(KEY_ALPHA, 100), MIN_ALPHA, 100);
        } catch (Throwable ignored) {
            wanted = false; locked = true;
            xDp = DEF_X; yDp = DEF_Y; wDp = DEF_W; hDp = DEF_H;
        }
        wDp = clamp(wDp, MIN_W, maxWidthDp());
        hDp = clamp(hDp, MIN_H, maxHeightDp());
    }

    private static void savePrefs() {
        if (appCtx == null) return;
        try {
            appCtx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
                    .putBoolean(KEY_WANTED, wanted)
                    .putBoolean(KEY_LOCKED, locked)
                    .putInt(KEY_X, xDp).putInt(KEY_Y, yDp)
                    .putInt(KEY_W, wDp).putInt(KEY_H, hDp)
                    .putInt(KEY_FILTER_MODE, filterMode)
                    .putString(KEY_FILTER_APPS, joinApps(filterApps))
                    .putInt(KEY_ALPHA, alphaPct)
                    .apply();
        } catch (Throwable ignored) { }
    }

    public static void setWanted(Context ctx, boolean v) {
        if (appCtx == null) appCtx = ctx.getApplicationContext();
        wanted = v;
        if (!v) {
            stopPolling();
            forceVisible = false;
            SharedPreferences p = appCtx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            try { p.edit().putBoolean(KEY_WANTED, false).apply(); } catch (Throwable ignored) { }
        } else {
            savePrefs();
        }
    }

    public static boolean canDraw(Context ctx) {
        try {
            return Settings.canDrawOverlays(ctx);
        } catch (Throwable ignored) {
            return false;
        }
    }

    public static void openSettings(Activity a) {
        openSettings((Context) a);
    }

    public static void openSettings(Context ctx) {
        try {
            Intent it = new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                    Uri.parse("package:" + ctx.getPackageName()));
            it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(it);
        } catch (Throwable t) {
            try {
                ctx.startActivity(new Intent(Settings.ACTION_MANAGE_APPLICATIONS_SETTINGS)
                        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            } catch (Throwable ignored) { }
        }
    }

    /** 应用回到前台：立刻收起浮窗；退到后台：若用户开着且有权限就补挂 */
    public static void setAppForeground(boolean foreground) {
        appForeground = foreground;
        if (foreground) {
            hide();
            stopPolling();   // 应用在前台无需轮询，退到后台再启
        } else if (wanted) {
            refreshVisibility();
            startPolling();
        }
    }

    public static int filterMode() { return filterMode; }

    public static java.util.Set<String> filterApps() { return new java.util.HashSet<>(filterApps); }

    /** 网页侧设置过滤模式与白名单；白名单为空时等价于全局（避免什么应用都不显示） */
    public static void setFilter(Context ctx, int mode, java.util.Collection<String> apps) {
        if (ctx != null && appCtx == null) appCtx = ctx.getApplicationContext();
        filterMode = (mode == MODE_WHITELIST) ? MODE_WHITELIST : MODE_GLOBAL;
        filterApps = apps == null ? new java.util.HashSet<String>() : new java.util.HashSet<>(apps);
        savePrefs();
        if (!wanted || appForeground) return;
        refreshVisibility();
        startPolling();
    }

    /** 白名单模式：只有当前前台包名在名单里才允许显示；全局模式恒允许 */
    private static boolean allowedNow() {
        if (forceVisible) return true;
        if (filterMode != MODE_WHITELIST || filterApps.isEmpty()) return true;
        if (appCtx == null) return false;
        String fg = AppFilter.currentForeground(appCtx);
        return fg != null && filterApps.contains(fg);
    }

    /** 按当前模式决定显隐：应用内恒隐藏；后台时全局直接显示、白名单看前台包名 */
    public static void refreshVisibility() {
        if (!wanted || appForeground) {
            if (showing) hide();
            return;
        }
        if (allowedNow()) {
            ensureShown(appCtx);
        } else if (showing) {
            hide();
        }
    }

    private static void startPolling() {
        // 只有白名单模式才需要盯前台包名；全局模式由 onPause/onResume 驱动即可
        if (filterMode != MODE_WHITELIST || filterApps.isEmpty()) { stopPolling(); return; }
        if (polling) return;
        polling = true;
        pollHandler.removeCallbacks(POLL_TASK);
        pollHandler.postDelayed(POLL_TASK, POLL_MS);
    }

    private static void stopPolling() {
        polling = false;
        pollHandler.removeCallbacks(POLL_TASK);
    }

    private static java.util.Set<String> parseApps(String s) {
        java.util.Set<String> out = new java.util.HashSet<>();
        if (s == null || s.length() == 0) return out;
        for (String p : s.split(",")) {
            String t = p.trim();
            if (t.length() > 0) out.add(t);
        }
        return out;
    }

    private static String joinApps(java.util.Set<String> set) {
        StringBuilder sb = new StringBuilder();
        for (String p : set) {
            if (sb.length() > 0) sb.append(',');
            sb.append(p);
        }
        return sb.toString();
    }

    public static boolean ensureShown(Context ctx) {
        if (ctx != null && appCtx == null) appCtx = ctx.getApplicationContext();
        if (!wanted || appForeground) return false;
        if (!canDraw(appCtx)) {
            lastError = "未获得「显示在其他应用上层」权限";
            return false;
        }
        if (showing) return true;
        return show(appCtx);
    }

    public static boolean show(Context ctx) {
        if (showing) return true;
        Context app = ctx.getApplicationContext();
        appCtx = app;
        if (wm == null) wm = (WindowManager) app.getSystemService(Context.WINDOW_SERVICE);
        if (wm == null) {
            lastError = "系统窗口服务不可用";
            return false;
        }
        if (!canDraw(app)) {
            lastError = "未获得「显示在其他应用上层」权限";
            return false;
        }

        FrameLayout box = new FrameLayout(app);
        WebView v = new WebView(app);
        v.setBackgroundColor(Color.TRANSPARENT);
        // 解锁调整态只让画面透明、手柄保持清晰，所以透明度挂在 WebView 上；
        // 初始值必须和 applyAlpha() 一致，否则解锁态下第一次点透明度会出现「跳一下」
        v.setAlpha(clamp(alphaPct, MIN_ALPHA, 100) / 100f);
        WebSettings s = v.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setTextZoom(100);
        s.setAllowFileAccess(false);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        // 半透明手柄会透出 WebView 的滚动条，右缘出现深色竖条；页面本来就 overflow:hidden
        v.setVerticalScrollBarEnabled(false);
        v.setHorizontalScrollBarEnabled(false);
        v.setWebChromeClient(new WebChromeClient());
        v.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                injectCss(view);
            }
        });
        box.addView(v, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        View bar = buildHandle(app);
        box.addView(bar, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(app, HANDLE_H_DP)));
        View knob = buildResizeKnob(app);
        FrameLayout.LayoutParams kp = new FrameLayout.LayoutParams(
                dp(app, 30), dp(app, 30));
        kp.gravity = Gravity.BOTTOM | Gravity.END;
        box.addView(knob, kp);

        TextView tip = buildAlphaTip(app);
        FrameLayout.LayoutParams tp = new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        tp.gravity = Gravity.CENTER;
        box.addView(tip, tp);

        // 存档是 dp，跨设备/跨分辨率恢复时可能超出当前屏幕，先夹一次尺寸
        int wpx = Math.min(dp(app, wDp), maxWidthPx());
        int hpx = Math.min(dp(app, hDp), maxHeightPx());
        WindowManager.LayoutParams params = new WindowManager.LayoutParams(
                wpx, hpx,
                WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
                flags(), PixelFormat.TRANSLUCENT);
        params.gravity = Gravity.TOP | Gravity.START;
        params.x = dp(app, xDp);
        params.y = dp(app, yDp);
        params.alpha = locked ? clamp(alphaPct, MIN_ALPHA, 100) / 100f : 1f;
        clampPosition(params);

        try {
            wm.addView(box, params);
        } catch (Throwable t) {
            lastError = "悬浮窗创建失败：" + t.getClass().getSimpleName();
            try { v.destroy(); } catch (Throwable ignored) { }
            return false;
        }
        container = box;
        web = v;
        handle = bar;
        resizeKnob = knob;
        alphaTip = tip;
        box.setBackgroundResource(locked ? 0 : R.drawable.float_border);
        lp = params;
        showing = true;
        lastError = "";
        bar.setVisibility(locked ? View.GONE : View.VISIBLE);
        knob.setVisibility(locked ? View.GONE : View.VISIBLE);
        v.loadUrl("http://127.0.0.1:" + State.WEB_PORT
                + "/?widget=1&embed=1&passive=1&mode=local");
        return true;
    }

    public static void hide() {
        View box = container;
        WebView v = web;
        container = null;
        web = null;
        handle = null;
        resizeKnob = null;
        lockBtn = null;
        alphaTip = null;
        uiHandler.removeCallbacksAndMessages(null);
        lp = null;
        showing = false;
        if (box == null || wm == null) return;
        try { wm.removeView(box); } catch (Throwable ignored) { }
        if (v != null) {
            try { v.destroy(); } catch (Throwable ignored) { }
        }
    }

    /** 通知栏「显示/隐藏」：不启动 Activity，避免把 App 拉回前台反而藏掉浮窗 */
    public static void toggleShow(Context ctx) {
        if (appCtx == null) appCtx = ctx.getApplicationContext();
        if (wanted) {
            setWanted(ctx, false);
            hide();
            toast(ctx, "悬浮窗已隐藏");
            return;
        }
        setWanted(ctx, true);
        if (!canDraw(ctx)) {
            toast(ctx, "请为「律动」打开「显示在其他应用上层」");
            openSettings(ctx);
            return;
        }
        refreshVisibility();
        startPolling();
        if (showing) toast(ctx, "悬浮窗已显示，拖动顶部手柄可调整");
        else if (filterMode == MODE_WHITELIST && !filterApps.isEmpty())
            toast(ctx, "切换到指定应用后显示");
        else toast(ctx, "返回桌面后自动显示");
    }

    /** 通知栏「锁定/解锁」：锁定 = 点击穿透，解锁 = 出现顶部拖动手柄 */
    public static void toggleLock(Context ctx) {
        setLocked(!locked);
        toast(ctx, locked ? "悬浮窗已锁定，点击穿透" : "悬浮窗已解锁，可拖动和缩放");
    }

    /** 通知栏「调节浮窗」：无论当前锁定与否，都强制进入调节态（解锁并显示手柄） */
    public static void enterAdjust(Context ctx) {
        if (appCtx == null) appCtx = ctx.getApplicationContext();
        if (!wanted) {
            setWanted(ctx, true);
            if (!canDraw(ctx)) {
                toast(ctx, "请为「律动」打开「显示在其他应用上层」");
                openSettings(ctx);
                return;
            }
        }
        forceVisible = true;   // 白名单模式下也让用户能调
        setLocked(false);
        refreshVisibility();
        startPolling();
        toast(ctx, "已进入调节：拖动手柄移动，右下角改尺寸，点锁恢复穿透");
    }

    public static void setLocked(boolean value) {
        locked = value;
        if (value) forceVisible = false;   // 锁定即结束调节，撤销白名单临时豁免
        savePrefs();
        if (!showing || wm == null || lp == null || container == null) {
            if (value) refreshVisibility();
            return;
        }
        int oldFlags = lp.flags;
        lp.flags = flags();
        // 之前只改了 lp.flags 却没重排窗口：FLAG_NOT_TOUCHABLE 要等 updateViewLayout
        // 才生效，于是「锁定后仍挡触摸 / 解锁后手柄点不动」，必须开关一次浮窗才恢复。
        // applyAlpha() 可能已经为 alpha 变化重排过（flags 也会一并提交），避免重复重排。
        boolean alphaUpdated = applyAlpha();
        if (lp.flags != oldFlags && !alphaUpdated) updateWindow();
        if (handle != null) handle.setVisibility(locked ? View.GONE : View.VISIBLE);
        if (resizeKnob != null) resizeKnob.setVisibility(locked ? View.GONE : View.VISIBLE);
        container.setBackgroundResource(locked ? 0 : R.drawable.float_border);
        if (lockBtn != null) {
            lockBtn.setImageResource(locked ? R.drawable.ic_float_lock : R.drawable.ic_float_unlock);
            lockBtn.setContentDescription(locked ? "锁定穿透" : "解锁调整");
        }
    }

    /** 横竖屏切换后重新夹尺寸和位置，别让窗口跑到屏幕外 */
    public static void relayout() {
        if (!showing || wm == null || lp == null || container == null) return;
        // 横屏转竖屏时旧宽度可能大于新屏宽，只夹位置会留着右侧溢出，所以尺寸也要夹
        lp.width = Math.min(lp.width, maxWidthPx());
        lp.height = Math.min(lp.height, maxHeightPx());
        clampPosition(lp);
        saveDimensions();
        try { wm.updateViewLayout(container, lp); } catch (Throwable ignored) { }
    }

    private static int flags() {
        int f = WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
                | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL;
        if (locked) f |= WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE;
        return f;
    }

    private static View buildHandle(Context app) {
        LinearLayout bar = new LinearLayout(app);
        bar.setOrientation(LinearLayout.HORIZONTAL);
        bar.setBackgroundResource(R.drawable.float_handle);
        bar.setGravity(Gravity.CENTER_VERTICAL);
        int pad = dp(app, 4);
        bar.setPadding(pad, 0, pad, 0);

        // 抓手固定贴左（右侧要放 4 个操作图标，最小宽度下必须省出空间），锁图标固定贴右
        ImageView grip = icon(app, R.drawable.ic_float_drag, "拖动浮窗");
        grip.setLayoutParams(new LinearLayout.LayoutParams(dp(app, 24),
                ViewGroup.LayoutParams.MATCH_PARENT));
        bar.addView(grip);

        View spacer = new View(app);
        spacer.setLayoutParams(new LinearLayout.LayoutParams(0,
                ViewGroup.LayoutParams.MATCH_PARENT, 1));
        bar.addView(spacer);

        // 锁图标左侧并排放「最小 / 最大」一键缩放，二者都贴右、紧邻锁
        ImageView minBtn = icon(app, R.drawable.ic_float_min_size, "最小尺寸");
        minBtn.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) { pressFlash(v); presetSize(false); }
        });
        bar.addView(minBtn);

        ImageView maxBtn = icon(app, R.drawable.ic_float_max_size, "最大尺寸");
        maxBtn.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) { pressFlash(v); presetSize(true); }
        });
        bar.addView(maxBtn);

        // 透明度：点击在 100/80/60/40/20% 之间循环，调整态下只让画面变淡、手柄保持清晰
        ImageView alphaBtn = icon(app, R.drawable.ic_float_alpha, "透明度");
        alphaBtn.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) {
                pressFlash(v);
                cycleAlpha(appCtx);
            }
        });
        // 长按直接回到 100%，省得一路点回去
        alphaBtn.setOnLongClickListener(new View.OnLongClickListener() {
            @Override public boolean onLongClick(View v) {
                pressFlash(v);
                setAlphaPct(100);
                showAlphaTip(appCtx);
                return true;
            }
        });
        bar.addView(alphaBtn);

        lockBtn = icon(app,
                locked ? R.drawable.ic_float_lock : R.drawable.ic_float_unlock,
                locked ? "锁定穿透" : "解锁调整");
        lockBtn.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) {
                pressFlash(v);
                setLocked(true);
                toast(appCtx, "已锁定，点击穿透");
            }
        });
        bar.addView(lockBtn);

        bar.setOnTouchListener(new View.OnTouchListener() {
            private float rawX, rawY;
            private int baseX, baseY;
            @Override
            public boolean onTouch(View v, MotionEvent e) {
                if (lp == null || wm == null || container == null) return false;
                switch (e.getAction()) {
                    case MotionEvent.ACTION_DOWN:
                        rawX = e.getRawX(); rawY = e.getRawY();
                        baseX = lp.x; baseY = lp.y;
                        return true;
                    case MotionEvent.ACTION_MOVE:
                        lp.x = baseX + (int) (e.getRawX() - rawX);
                        lp.y = baseY + (int) (e.getRawY() - rawY);
                        clampOnly(lp);
                        try { wm.updateViewLayout(container, lp); } catch (Throwable ignored) { }
                        return true;
                    case MotionEvent.ACTION_UP:
                    case MotionEvent.ACTION_CANCEL:
                        snapEdge();
                        return true;
                    default:
                        return false;
                }
            }
        });
        return bar;
    }

    private static ImageView icon(Context app, int res, String desc) {
        ImageView b = new ImageView(app);
        b.setImageResource(res);
        b.setContentDescription(desc);
        b.setScaleType(ImageView.ScaleType.CENTER_INSIDE);
        b.setPadding(dp(app, 4), dp(app, 4), dp(app, 4), dp(app, 4));
        int side = dp(app, 30);
        b.setLayoutParams(new LinearLayout.LayoutParams(side,
                ViewGroup.LayoutParams.MATCH_PARENT));
        b.setBackgroundColor(Color.TRANSPARENT);
        return b;
    }

    /** 浮窗中央的档位提示：不拦截触摸，只在闪一下的时候占位 */
    private static TextView buildAlphaTip(Context app) {
        TextView t = new TextView(app);
        t.setTextSize(12);
        t.setTextColor(Color.WHITE);
        t.setGravity(Gravity.CENTER);
        t.setPadding(dp(app, 12), dp(app, 6), dp(app, 12), dp(app, 6));
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(0xB3000000);
        bg.setCornerRadius(dp(app, 11));
        t.setBackground(bg);
        t.setClickable(false);
        t.setFocusable(false);
        t.setVisibility(View.GONE);
        return t;
    }

    /** 右下角抓手：宽高各自独立拖动，不再做等比联动 */
    private static View buildResizeKnob(Context app) {
        ImageView knob = icon(app, R.drawable.ic_float_resize, "自由调整尺寸");
        knob.setOnTouchListener(new View.OnTouchListener() {
            private float rawX, rawY;
            private int baseW, baseH;
            @Override
            public boolean onTouch(View v, MotionEvent e) {
                if (lp == null || wm == null || container == null) return false;
                switch (e.getAction()) {
                    case MotionEvent.ACTION_DOWN:
                        rawX = e.getRawX(); rawY = e.getRawY();
                        baseW = lp.width; baseH = lp.height;
                        return true;
                    case MotionEvent.ACTION_MOVE:
                        DisplayMetrics dm = appCtx.getResources().getDisplayMetrics();
                        int minW = dp(appCtx, MIN_W), minH = dp(appCtx, MIN_H);
                        // 左上角固定不动：宽高最多长到「右/下屏幕边」。
                        // 以前是先改尺寸再 clampPosition，尺寸一超界就把整窗向左/上顶到屏幕边，
                        // 看起来像「拉大小就自动贴边」。现在只夹尺寸、不动位置。
                        int availW = Math.max(minW, Math.min(maxWidthPx(),
                                dm.widthPixels - lp.x));
                        int availH = Math.max(minH, Math.min(maxHeightPx(),
                                dm.heightPixels - lp.y));
                        lp.width = clamp(baseW + (int) (e.getRawX() - rawX), minW, availW);
                        lp.height = clamp(baseH + (int) (e.getRawY() - rawY), minH, availH);
                        try { wm.updateViewLayout(container, lp); } catch (Throwable ignored) { }
                        return true;
                    case MotionEvent.ACTION_UP:
                    case MotionEvent.ACTION_CANCEL:
                        saveDimensions();
                        return true;
                    default:
                        return false;
                }
            }
        });
        return knob;
    }

    private static void saveDimensions() {
        if (lp == null || appCtx == null) return;
        float d = appCtx.getResources().getDisplayMetrics().density;
        if (d <= 0) d = 1f;
        wDp = Math.round(lp.width / d);
        hDp = Math.round(lp.height / d);
        savePrefs();
    }

    /*
     * 尺寸基准全部用 DisplayMetrics：它给的是「内容区」像素——已经扣掉状态栏和导航栏，
     * 所以 widthPixels 就是可用全宽、heightPixels 就是可用全高，
     * y=0 天然落在状态栏下沿、y=heightPixels-h 天然贴住导航栏上沿。
     * overlay 盖不住状态栏/导航栏（系统层级 + insets 决定），这已经是能铺到的最大范围。
     */

    /** 宽度上限：整块可用宽度，左右都能完全贴死 */
    private static int maxWidthPx() {
        DisplayMetrics m = appCtx.getResources().getDisplayMetrics();
        return Math.max(dp(appCtx, MIN_W), m.widthPixels);
    }

    /** 高度上限：整块可用高度，上下都能完全贴死 */
    private static int maxHeightPx() {
        DisplayMetrics m = appCtx.getResources().getDisplayMetrics();
        return Math.max(dp(appCtx, MIN_H), m.heightPixels);
    }

    /** 拖动松手：离边 4dp 以内才吸附，吸附后 0 间隙完全贴边（四边都吸） */
    private static void snapEdge() {
        if (!showing || lp == null || wm == null || container == null) return;
        DisplayMetrics m = appCtx.getResources().getDisplayMetrics();
        int snap = dp(appCtx, SNAP_DP);
        int maxX = Math.max(0, m.widthPixels - lp.width);
        int maxY = Math.max(0, m.heightPixels - lp.height);
        if (lp.x <= snap) lp.x = 0;
        else if (lp.x >= maxX - snap) lp.x = maxX;
        if (lp.y <= snap) lp.y = 0;
        else if (lp.y >= maxY - snap) lp.y = maxY;
        try { wm.updateViewLayout(container, lp); } catch (Throwable ignored) { }
        storePosition();
    }

    /** 夹进可见区域：四边都可以贴满，不留任何强制空隙 */
    private static void clampPosition(WindowManager.LayoutParams p) {
        clampOnly(p);
        storePosition();
    }

    /** 只夹边界不落盘：拖动时每帧都会调用，写 SharedPreferences 会拖慢跟手度 */
    private static void clampOnly(WindowManager.LayoutParams p) {
        DisplayMetrics m = appCtx.getResources().getDisplayMetrics();
        int maxX = Math.max(0, m.widthPixels - p.width);
        int maxY = Math.max(0, m.heightPixels - p.height);
        p.x = clamp(p.x, 0, maxX);
        p.y = clamp(p.y, 0, maxY);
    }

    private static void storePosition() {
        if (lp == null || appCtx == null) return;
        DisplayMetrics m = appCtx.getResources().getDisplayMetrics();
        float d = m.density <= 0 ? 1f : m.density;
        xDp = Math.round(lp.x / d);
        yDp = Math.round(lp.y / d);
        savePrefs();
    }

    private static int maxWidthDp() {
        if (appCtx == null) return 1000;
        DisplayMetrics m = appCtx.getResources().getDisplayMetrics();
        float d = m.density <= 0 ? 1f : m.density;
        return Math.max(MIN_W, Math.round(m.widthPixels / d));
    }

    /** 高度上限：可用全高，底部贴满 */
    private static int maxHeightDp() {
        if (appCtx == null) return 1000;
        DisplayMetrics m = appCtx.getResources().getDisplayMetrics();
        float d = m.density <= 0 ? 1f : m.density;
        return Math.max(MIN_H, Math.round(m.heightPixels / d));
    }

    /** 一键缩到最小 / 放到系统允许的最大：宽高各自独立，存盘后立刻应用 */
    private static void presetSize(boolean max) {
        if (appCtx == null) return;
        wDp = max ? maxWidthDp() : MIN_W;
        hDp = max ? maxHeightDp() : MIN_H;
        savePrefs();
        if (!showing || wm == null || lp == null || container == null) return;
        // dp 换算会四舍五入，可能比屏幕大 1px；夹一下，免得窗口宽度超出屏宽
        lp.width = Math.min(dp(appCtx, wDp), maxWidthPx());
        lp.height = Math.min(dp(appCtx, hDp), maxHeightPx());
        if (max) {
            // 「最大」= 铺满整个内容区：贴左上角
            lp.x = 0;
            lp.y = 0;
        }
        clampPosition(lp);
        try { wm.updateViewLayout(container, lp); } catch (Throwable ignored) { }
    }

    private static int clamp(int v, int lo, int hi) {
        return v < lo ? lo : (v > hi ? hi : v);
    }

    private static int dp(Context ctx, int v) {
        return Math.round(v * ctx.getResources().getDisplayMetrics().density);
    }

    private static void toast(Context ctx, String msg) {
        try { Toast.makeText(ctx, msg, Toast.LENGTH_SHORT).show(); } catch (Throwable ignored) { }
    }

    /**
     * 浮窗是纯渲染层：除了画布，应用内背景光晕、网格、空状态、控制条一律不显示。
     * 注意 JS 的 applyTheme() 会给 #glow 写 inline background，display:none!important 才能压住。
     */
    private static void injectCss(WebView view) {
        String js = "(function(){var s=document.createElement('style');"
                + "s.textContent='html,body,#stage{background:transparent!important}"
                + ".stage::after{display:none!important}"
                + ".glow,#glow{display:none!important}"
                + ".stage-top,.view-hud{display:none!important}"
                + "#sysbar,#fullscreen,#mediaBar,.round-tools,.panel-mask,.panel,#empty{display:none!important}';"
                + "if(document.head)document.head.appendChild(s);})();";
        try {
            view.evaluateJavascript(js, null);
        } catch (Throwable ignored) { }
    }
}
