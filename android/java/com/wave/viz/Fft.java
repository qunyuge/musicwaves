package com.wave.viz;

/**
 * 定长 radix-2 复数 FFT（实数输入），复杂度 O(N log N)。
 * 只为 2048 点频谱分析服务，缓冲区全部复用，避免每帧分配。
 */
final class Fft {

    private final int n;
    private final int[] rev;
    private final double[] cosT, sinT;
    private final double[] re, im;

    Fft(int n) {
        this.n = n;
        this.re = new double[n];
        this.im = new double[n];
        this.rev = new int[n];
        this.cosT = new double[n / 2];
        this.sinT = new double[n / 2];

        int bits = Integer.numberOfTrailingZeros(n);
        for (int i = 0; i < n; i++) rev[i] = Integer.reverse(i) >>> (32 - bits);
        for (int k = 0; k < n / 2; k++) {
            double ang = -2.0 * Math.PI * k / n;
            cosT[k] = Math.cos(ang);
            sinT[k] = Math.sin(ang);
        }
    }

    /**
     * @param x   实数序列，长度 n（调用方已加窗）
     * @param mag 输出幅度谱，长度 n/2+1，已按 numpy 版的方式除以 n
     */
    void magnitudes(float[] x, double[] mag) {
        final int half = n / 2;
        for (int i = 0; i < n; i++) {
            int j = rev[i];
            re[j] = x[i];
            im[j] = 0.0;
        }
        for (int len = 2; len <= n; len <<= 1) {
            int h = len >> 1;
            int step = n / len;
            for (int i = 0; i < n; i += len) {
                for (int j = 0, k = 0; j < h; j++, k += step) {
                    double wr = cosT[k], wi = sinT[k];
                    int u = i + j, v = u + h;
                    double vr = re[v] * wr - im[v] * wi;
                    double vi = re[v] * wi + im[v] * wr;
                    re[v] = re[u] - vr;
                    im[v] = im[u] - vi;
                    re[u] += vr;
                    im[u] += vi;
                }
            }
        }
        double inv = 1.0 / n;
        for (int k = 0; k <= half; k++) {
            double rr = re[k], ii = im[k];
            mag[k] = Math.sqrt(rr * rr + ii * ii) * inv;
        }
    }
}
