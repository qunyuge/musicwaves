package com.wave.viz;

/**
 * 频谱分析：与 server.py 的 analyze() 逐步骤对齐，保证手机和电脑观感一致。
 *   1. 去直流分量
 *   2. 波形 220 点（截取 + 2.2 倍增益）
 *   3. Blackman 窗 + 除以 N
 *   4. 20log10 后逐 bin 映射到 0~1，再在频带内平均（顺序不能反，否则瞬态被稀释）
 *   5. 低频能量 = 前 10 个频带的均值
 */
final class Spectrum {

    static final int BANDS = 72;
    static final int WAVE = 220;
    static final int N = 2048;

    private static final float WAVE_GAIN = 2.2f;

    private final Fft fft = new Fft(N);
    private final float[] win = new float[N];
    private final float[] centered = new float[N];
    private final float[] windowed = new float[N];
    private final double[] mag = new double[N / 2 + 1];
    private final int[] binA = new int[BANDS];
    private final int[] binB = new int[BANDS];
    private final int[] waveIdx = new int[WAVE];
    private final float[] bands = new float[BANDS];
    private final float[] wave = new float[WAVE];

    Spectrum() {
        for (int i = 0; i < N; i++) {
            double t = 2.0 * Math.PI * i / (N - 1);
            win[i] = (float) (0.42 - 0.5 * Math.cos(t) + 0.08 * Math.cos(2.0 * t));
        }
        int bins = N / 2 + 1;
        int maxBin = Math.max(2, (int) (bins * 0.72));
        for (int i = 0; i < BANDS; i++) {
            int a = (int) (Math.pow((double) i / BANDS, 1.7) * maxBin);
            int b = Math.max(a + 1, (int) (Math.pow((double) (i + 1) / BANDS, 1.7) * maxBin));
            binA[i] = Math.min(a, bins - 1);
            binB[i] = Math.min(b, bins);
        }
        for (int i = 0; i < WAVE; i++) {
            waveIdx[i] = (int) ((double) i * (N - 1) / (WAVE - 1));
        }
    }

    float[] bands() {
        return bands;
    }

    float[] wave() {
        return wave;
    }

    float bass() {
        float s = 0f;
        for (int i = 0; i < 10; i++) s += bands[i];
        return s / 10f;
    }

    /** RMS 电平（dBFS），用于诊断"是不是抓到了静音" */
    static double levelDb(float[] x) {
        double sum = 0;
        for (float v : x) sum += v * v;
        double rms = StrictMath.sqrt(sum / Math.max(1, x.length));
        return 20.0 * StrictMath.log10(rms + 1e-7);
    }

    void analyze(float[] buf) {
        double sum = 0;
        for (int i = 0; i < N; i++) sum += buf[i];
        float mean = (float) (sum / N);

        for (int i = 0; i < N; i++) centered[i] = buf[i] - mean;

        for (int i = 0; i < WAVE; i++) {
            float v = centered[waveIdx[i]] * WAVE_GAIN;
            wave[i] = v > 1f ? 1f : (v < -1f ? -1f : v);
        }

        for (int i = 0; i < N; i++) windowed[i] = centered[i] * win[i];
        fft.magnitudes(windowed, mag);

        for (int i = 0; i < BANDS; i++) {
            int a = binA[i], b = binB[i];
            double acc = 0.0;
            for (int k = a; k < b; k++) {
                double db = 20.0 * StrictMath.log10(mag[k] + 1e-7);
                double byteVal = (db + 100.0) / 70.0;
                if (byteVal < 0) byteVal = 0;
                else if (byteVal > 1) byteVal = 1;
                acc += byteVal;
            }
            bands[i] = (float) (acc / Math.max(1, b - a));
        }
    }
}
