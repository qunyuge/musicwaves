package com.wave.viz;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/**
 * 通知栏上的浮窗控制：用广播而不是启动 Activity，
 * 否则点一下就会把应用拉回前台，反而把浮窗藏掉（阶段二要求应用内不显示）。
 */
public class FloatControlReceiver extends BroadcastReceiver {

    public static final String ACTION_TOGGLE_SHOW = "com.wave.viz.action.FLOAT_SHOW";
    public static final String ACTION_ADJUST = "com.wave.viz.action.FLOAT_ADJUST";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();
        FloatWindow.ensureLoaded(context);
        if (ACTION_TOGGLE_SHOW.equals(action)) {
            FloatWindow.toggleShow(context);
        } else if (ACTION_ADJUST.equals(action)) {
            FloatWindow.enterAdjust(context);
        }
        // 文案随状态变化，操作后立刻重建通知，避免按钮文案停留在旧状态
        CaptureService.refreshNotification(context);
    }
}
