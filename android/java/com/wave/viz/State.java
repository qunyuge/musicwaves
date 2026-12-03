package com.wave.viz;

import android.os.Handler;
import android.os.Looper;

/**
 * 全局运行状态：HTTP / WS / 采集三边共享。
 * 字段都是 volatile，读写不需要锁；只在主线程之外更新数值类的诊断信息。
 */
public final class State {

    /** 端口优先用这两个，被占用时向后顺延（见 WsHub/LocalServer 的 start） */
    public static volatile int WS_PORT = 8765;
    public static volatile int WEB_PORT = 8080;

    /** local / server / receiver / off，与网页端下拉一致 */
    public static volatile String mode = "local";
    /** 是否应该采集（关闭模式为 false） */
    public static volatile boolean capture = true;

    /**
     * 性能档：ultra（不限速，≈187fps）/ balanced（90fps，默认）/ smooth（45fps）。
     * 与 server.py 的 PERF_TIERS 保持一字不差；推送节流见 CaptureService.sendGapNs()。
     */
    public static volatile String perf = "balanced";
    /**
     * 经典推送（开发选项）：跳过全部推送节流，回到性能档改造之前的行为。
     * 前端「开发 → 经典」勾选后通过 /api/mode 下发，见 CaptureService.pushStride()。
     */
    public static volatile boolean legacy = false;

    public static volatile int samplerate = 48000;
    public static volatile int channels = 2;
    /** RMS 电平（dBFS），诊断面板用；-120 表示静音 */
    public static volatile double levelDb = -120.0;
    public static volatile int fps = 0;
    public static volatile String device = "";
    public static volatile String error = "";
    /** MediaProjection 是否已经拿到过授权 */
    public static volatile boolean authorized = false;
    /** 开始出声的时间点（elapsedRealtime），用来判断"抓了 4 秒还是静音" */
    public static volatile long captureStartedAt = 0;

    /** 模式被网页改动时通知界面（主线程回调） */
    public interface ModeListener {
        void onModeChanged(String mode, boolean capture);
    }

    public static volatile ModeListener listener = null;

    private static final Handler MAIN = new Handler(Looper.getMainLooper());

    public static void notifyMode() {
        final ModeListener l = listener;
        if (l == null) return;
        final String m = mode;
        final boolean c = capture;
        MAIN.post(new Runnable() {
            @Override
            public void run() {
                l.onModeChanged(m, c);
            }
        });
    }
}
