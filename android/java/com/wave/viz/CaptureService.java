package com.wave.viz;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.content.res.Configuration;
import android.media.AudioAttributes;
import android.media.AudioFormat;
import android.media.AudioPlaybackCaptureConfiguration;
import android.media.AudioRecord;
import android.media.MediaRecorder;
import android.media.projection.MediaProjection;
import android.media.projection.MediaProjectionManager;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.SystemClock;
import android.util.Log;
import android.view.View;
import android.widget.RemoteViews;

import java.nio.charset.StandardCharsets;

/**
 * 采集服务：MediaProjection 内录（或麦克风兜底）→ FFT → 推给本机 WS。
 * 顺序是硬性的：先 startForeground(type=mediaProjection)，再 getMediaProjection()。
 */
public class CaptureService extends Service {

    public static final String ACTION_START = "com.wave.viz.action.START";
    public static final String ACTION_STOP = "com.wave.viz.action.STOP";
    public static final String EXTRA_RESULT_CODE = "resultCode";
    public static final String EXTRA_RESULT_DATA = "resultData";
    public static final String EXTRA_SOURCE = "source";     // capture | mic

    private static final String CHANNEL = "wave_capture";
    private static final int NOTIFY_ID = 101;
    private static final int READ_FRAMES = 256;
    /**
     * 推送节流：每 N 个音频块推一帧（48kHz 下每块 256 帧 ≈ 5.33ms，原始约 187 块/秒）。
     * 不能用「距上一帧的毫秒数」来限速：AudioRecord 是成批交付的（实测约每 21ms 一次送来
     * 4 个块，块与块之间只差 0ms），按时间判会变成「每批只放一帧」，三档全部塌到 ~47fps。
     * 按块计数则与批次无关，帧率正好是 187 / N。
     */
    private static int pushStride() {
        if (State.legacy) return 1;          // 经典模式：不节流，每块都推（改造前的行为）
        String p = State.perf;
        if ("ultra".equals(p)) return 1;     // ≈187fps
        if ("smooth".equals(p)) return 4;    // ≈47fps
        return 2;                            // balanced ≈94fps
    }

    public static volatile boolean runningFlag = false;

    private MediaProjection projection;
    private AudioRecord record;
    private Thread worker;
    private volatile boolean running;
    private final StringBuilder jsonBuf = new StringBuilder(4096);

    @Override
    public void onCreate() {
        super.onCreate();
        createChannel();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null) {
            stopSelf();
            return START_NOT_STICKY;
        }
        if (ACTION_STOP.equals(intent.getAction())) {
            stopCapture();
            stopSelf();
            return START_NOT_STICKY;
        }
        boolean mic = "mic".equals(intent.getStringExtra(EXTRA_SOURCE));
        startAsForeground(mic);
        if (mic) {
            State.device = "麦克风";
            startWorker(true);
        } else {
            int code = intent.getIntExtra(EXTRA_RESULT_CODE, 0);
            Intent data = intent.getParcelableExtra(EXTRA_RESULT_DATA);
            if (!startProjection(code, data)) {
                stopSelf();
            }
        }
        return START_NOT_STICKY;
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public void onDestroy() {
        stopCapture();
        super.onDestroy();
    }

    private void startAsForeground(boolean mic) {
        Notification n = buildNotification(getApplicationContext());
        int type = mic ? ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE
                : ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(NOTIFY_ID, n, type);
        } else {
            startForeground(NOTIFY_ID, n);
        }
    }

    /** 浮窗状态变化后由广播触发，重建通知让「开启/关闭浮窗」文案跟上当前状态 */
    public static void refreshNotification(Context ctx) {
        if (!runningFlag || ctx == null) return;
        try {
            NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) nm.notify(NOTIFY_ID, buildNotification(ctx.getApplicationContext()));
        } catch (Throwable ignored) { }
    }

    private boolean startProjection(int resultCode, Intent data) {
        if (data == null) {
            State.error = "缺少屏幕录制授权数据";
            return false;
        }
        try {
            MediaProjectionManager mpm = (MediaProjectionManager) getSystemService(Context.MEDIA_PROJECTION_SERVICE);
            projection = mpm.getMediaProjection(resultCode, data);
            if (projection == null) {
                State.error = "获取 MediaProjection 失败";
                return false;
            }
            // Android 14+ 要求先注册回调再使用投屏令牌，否则抛异常。
            // 旧投影的回调可能迟到：切到麦克风后它若还去改全局 State，会把新采集关掉。
            final MediaProjection owned = projection;
            projection.registerCallback(new MediaProjection.Callback() {
                @Override
                public void onStop() {
                    if (projection != owned) return;   // 已经换了采集源/旧实例已停，别碰全局状态
                    State.authorized = false;
                    State.error = "授权已被系统或用户收回";
                    stopCapture();
                    stopSelf();
                }
            }, new Handler(Looper.getMainLooper()));
            State.authorized = true;
            State.error = "";
            startWorker(false);
            return true;
        } catch (Exception e) {
            State.error = "启动采集失败: " + e.getMessage();
            return false;
        }
    }

    private void startWorker(final boolean mic) {
        stopWorkerOnly();
        running = true;
        runningFlag = true;
        worker = new Thread(new Runnable() {
            @Override
            public void run() {
                runCapture(mic);
            }
        }, "audio-capture");
        worker.start();
    }

    private void runCapture(boolean mic) {
        AudioPlaybackCaptureConfiguration cfg = null;
        if (!mic) {
            try {
                cfg = new AudioPlaybackCaptureConfiguration.Builder(projection)
                        .addMatchingUsage(AudioAttributes.USAGE_MEDIA)
                        .addMatchingUsage(AudioAttributes.USAGE_GAME)
                        .addMatchingUsage(AudioAttributes.USAGE_UNKNOWN)
                        .build();
            } catch (Exception e) {
                State.error = "内录配置失败: " + e.getMessage();
                stopCapture();
                return;
            }
        }

        int[] rates = new int[]{48000, 44100};
        // 麦克风基本都是单声道；先试 mono，避免部分机型 VOICE_RECOGNITION + stereo
        // 能初始化却一直吐静音。系统内录仍优先 stereo。
        int[] chans = mic
                ? new int[]{AudioFormat.CHANNEL_IN_MONO, AudioFormat.CHANNEL_IN_STEREO}
                : new int[]{AudioFormat.CHANNEL_IN_STEREO, AudioFormat.CHANNEL_IN_MONO};
        boolean ready = false;
        for (int chMask : chans) {
            for (int rate : rates) {
                AudioRecord r = buildRecord(mic, cfg, rate, chMask);
                if (r == null) continue;
                if (r.getState() == AudioRecord.STATE_INITIALIZED) {
                    record = r;
                    State.samplerate = rate;
                    State.channels = chMask == AudioFormat.CHANNEL_IN_STEREO ? 2 : 1;
                    ready = true;
                    break;
                }
                try {
                    r.release();
                } catch (Exception ignored) {
                }
            }
            if (ready) break;
        }
        if (!ready) {
            State.error = "无法建立音频采集（可能被系统占用）";
            State.device = "";
            stopCapture();
            return;
        }

        final int ch = State.channels;
        final Spectrum spectrum = new Spectrum();
        final float[] window = new float[Spectrum.N];
        final short[] buf = new short[READ_FRAMES * ch];
        final float[] mono = new float[READ_FRAMES];

        State.device = (mic ? "麦克风" : "系统内录") + " " + (State.samplerate / 1000) + "kHz/" + ch + "ch";
        Log.i("wave", "capture start src=" + (mic ? "mic" : "playback") + " rate=" + State.samplerate + " ch=" + ch);
        State.error = "";

        try {
            record.startRecording();
            State.captureStartedAt = SystemClock.elapsedRealtime();
        } catch (Exception e) {
            State.error = "开始录音失败: " + e.getMessage();
            stopCapture();
            return;
        }

        long chunkSeen = 0;              // 读到的音频块计数，用来按 N 块推一帧
        long fpsT0 = SystemClock.elapsedRealtime();
        int sent = 0;
        int dead = 0;

        while (running) {
            int n;
            try {
                n = record.read(buf, 0, buf.length);
            } catch (Exception e) {
                State.error = "读取音频异常: " + e.getMessage();
                break;
            }
            if (n <= 0) {
                if (++dead > 200) {
                    State.error = "读取不到音频数据（" + n + "）";
                    break;
                }
                SystemClock.sleep(5);
                continue;
            }
            dead = 0;

            int got = Math.min(n / ch, READ_FRAMES);
            if (got <= 0) continue;

            for (int i = 0; i < got; i++) {
                int acc = 0;
                for (int c = 0; c < ch; c++) acc += buf[i * ch + c];
                mono[i] = (acc / (float) ch) / 32768f;
            }
            State.levelDb = Spectrum.levelDb(mono);

            // 2048 点滑动窗口：切掉最老的 got 帧，补进最新的
            System.arraycopy(window, got, window, 0, Spectrum.N - got);
            System.arraycopy(mono, 0, window, Spectrum.N - got, got);

            // 按块计数限速：每一块都要先记账，跳过的块也要算，否则切档后节拍会乱
            if (chunkSeen++ % pushStride() != 0) continue;

            spectrum.analyze(window);
            WsHub.broadcast(toJson(spectrum).getBytes(StandardCharsets.UTF_8));

            sent++;
            if (SystemClock.elapsedRealtime() - fpsT0 >= 1000) {
                Log.i("wave", "level=" + (int) State.levelDb + "dB fps=" + sent + " clients=" + WsHub.clientCount());
                State.fps = sent;
                sent = 0;
                fpsT0 = SystemClock.elapsedRealtime();
            }
        }

        stopCapture();
        stopSelf();
    }

    private AudioRecord buildRecord(boolean mic, AudioPlaybackCaptureConfiguration cfg, int rate, int chMask) {
        try {
            int minBuf = AudioRecord.getMinBufferSize(rate, chMask, AudioFormat.ENCODING_PCM_16BIT);
            if (minBuf <= 0) return null;
            AudioFormat fmt = new AudioFormat.Builder()
                    .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                    .setSampleRate(rate)
                    .setChannelMask(chMask)
                    .build();
            AudioRecord.Builder b = new AudioRecord.Builder()
                    .setAudioFormat(fmt)
                    .setBufferSizeInBytes(Math.max(minBuf * 2, 16384));
            if (mic) {
                b.setAudioSource(MediaRecorder.AudioSource.VOICE_RECOGNITION);
            } else {
                b.setAudioPlaybackCaptureConfig(cfg);
            }
            return b.build();
        } catch (Exception e) {
            return null;
        }
    }

    private String toJson(Spectrum sp) {
        StringBuilder sb = jsonBuf;
        sb.setLength(0);
        sb.append("{\"bands\":[");
        float[] bands = sp.bands();
        for (int i = 0; i < bands.length; i++) {
            if (i > 0) sb.append(',');
            num(sb, bands[i]);
        }
        sb.append("],\"wave\":[");
        float[] wave = sp.wave();
        for (int i = 0; i < wave.length; i++) {
            if (i > 0) sb.append(',');
            num(sb, wave[i]);
        }
        sb.append("],\"bass\":");
        num(sb, sp.bass());
        sb.append(",\"sr\":").append(State.samplerate).append('}');
        return sb.toString();
    }

    /** 固定三位小数，避免 String.format 每帧分配 */
    private static void num(StringBuilder sb, float v) {
        int t = Math.round(v * 1000f);
        if (t < 0) {
            sb.append('-');
            t = -t;
        }
        sb.append(t / 1000).append('.');
        int frac = t % 1000;
        if (frac < 10) sb.append("00");
        else if (frac < 100) sb.append('0');
        sb.append(frac);
    }

    private void stopWorkerOnly() {
        running = false;
        AudioRecord r = record;
        record = null;
        if (r != null) {
            try {
                r.stop();
            } catch (Exception ignored) {
            }
            try {
                r.release();
            } catch (Exception ignored) {
            }
        }
        Thread w = worker;
        worker = null;
        if (w != null && w != Thread.currentThread()) {
            try {
                w.join(300);
            } catch (InterruptedException ignored) {
            }
        }
    }

    private void stopCapture() {
        running = false;
        runningFlag = false;
        stopWorkerOnly();
        MediaProjection p = projection;
        projection = null;
        if (p != null) {
            try {
                p.stop();
            } catch (Exception ignored) {
            }
        }
        State.fps = 0;
        State.levelDb = -120.0;
        State.device = "";
        State.captureStartedAt = 0;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            stopForeground(STOP_FOREGROUND_REMOVE);
        }
    }

    private void createChannel() {
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (nm.getNotificationChannel(CHANNEL) != null) return;
        NotificationChannel ch = new NotificationChannel(CHANNEL, "音频采集", NotificationManager.IMPORTANCE_LOW);
        ch.setShowBadge(false);
        nm.createNotificationChannel(ch);
    }

    static Notification buildNotification(Context ctx) {
        Intent open = new Intent(ctx, MainActivity.class);
        PendingIntent pi = PendingIntent.getActivity(ctx, 1, open, PendingIntent.FLAG_IMMUTABLE);
        Intent stop = new Intent(ctx, CaptureService.class).setAction(ACTION_STOP);
        PendingIntent stopPi = PendingIntent.getService(ctx, 2, stop, PendingIntent.FLAG_IMMUTABLE);
        Intent showIt = new Intent(ctx, FloatControlReceiver.class)
                .setAction(FloatControlReceiver.ACTION_TOGGLE_SHOW);
        PendingIntent showPi = PendingIntent.getBroadcast(ctx, 3, showIt,
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Intent adjustIt = new Intent(ctx, FloatControlReceiver.class)
                .setAction(FloatControlReceiver.ACTION_ADJUST);
        PendingIntent adjustPi = PendingIntent.getBroadcast(ctx, 4, adjustIt,
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        boolean wanted = FloatWindow.isWanted();
        // 自绘内容区：MediaStyle 收起态只有 2 个自定义动作槽位，第 3 个位置被系统的
        // 「关闭」按钮占着且尺寸是 48dp，塞进去的 action 会被按槽位拉伸成撑满通知的巨大 ✕。
        // 改用 DecoratedCustomViewStyle 后，图标位置/尺寸完全由 R.layout.notify_wave 决定，
        // 收起态能稳定摆三个 24dp 按钮，且卡片背景、圆角、应用名头部仍由系统绘制。
        RemoteViews collapsed = notifyViews(ctx, wanted, true, pi, showPi, adjustPi, stopPi);
        RemoteViews expanded = notifyViews(ctx, wanted, false, pi, showPi, adjustPi, stopPi);
        Notification.Builder b = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                ? new Notification.Builder(ctx, CHANNEL)
                : new Notification.Builder(ctx);
        b.setContentTitle(wanted ? "浮窗显示中" : "画面在应用内")
                .setContentText(wanted ? "左切换 / 中调节 / 右停止" : "左开启浮窗 / 中调节 / 右停止")
                .setSmallIcon(R.drawable.ic_stat_wave)
                .setContentIntent(pi)
                .setOngoing(true)
                .setStyle(new Notification.DecoratedCustomViewStyle())
                .setCustomContentView(collapsed)
                .setCustomBigContentView(expanded);
        return b.build();
    }

    /**
     * 自绘通知内容区：收起态一行文字 + 三个 24dp 图标，展开态多一行按钮说明。
     * 颜色不在这里设 —— 布局里用 `?android:attr/textColorPrimary` / `android:tint` 取
     * SystemUI 自己的主题色（实测 MagicOS 通知中心是深色玻璃，但系统 uiMode 仍报浅色，
     * 按 uiMode 猜会得到深色字放在深色卡片上，几乎看不见）。
     */
    private static RemoteViews notifyViews(Context ctx, boolean wanted, boolean compact,
                                           PendingIntent openPi, PendingIntent showPi,
                                           PendingIntent adjustPi, PendingIntent stopPi) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.notify_wave);
        v.setTextViewText(R.id.notify_title, wanted ? "浮窗显示中" : "画面在应用内");
        v.setTextViewText(R.id.notify_sub, wanted
                ? "左切换浮窗 / 中调节 / 右停止"
                : "左开启浮窗 / 中调节 / 右停止");
        v.setViewVisibility(R.id.notify_sub, compact ? View.GONE : View.VISIBLE);
        // 第一个图标随开关状态切换（空框=未开 / 实心内框=已开），颜色靠布局里的 tint
        v.setImageViewResource(R.id.notify_btn_float,
                wanted ? R.drawable.ic_notify_float_on : R.drawable.ic_notify_float_off);
        v.setOnClickPendingIntent(R.id.notify_root, openPi);
        v.setOnClickPendingIntent(R.id.notify_btn_float, showPi);
        v.setOnClickPendingIntent(R.id.notify_btn_adjust, adjustPi);
        v.setOnClickPendingIntent(R.id.notify_btn_stop, stopPi);
        return v;
    }
}
