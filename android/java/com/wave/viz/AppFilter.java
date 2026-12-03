package com.wave.viz;

import android.app.AppOpsManager;
import android.app.usage.UsageEvents;
import android.app.usage.UsageStatsManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.os.Process;
import android.provider.Settings;

import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/**
 * 应用白名单支持：列可启动应用 + 判定当前前台包名。
 *
 * 前台判定用 UsageStatsManager.queryEvents，需要用户在系统「使用情况访问」里手动授予
 * PACKAGE_USAGE_STATS（无需无障碍、无需 root）。没有权限时只能走「全局显示」。
 */
public final class AppFilter {

    private AppFilter() { }

    /** 可启动应用（带桌面入口），按名称排序；用于原生多选对话框 */
    public static List<String[]> launchable(Context ctx) {
        List<String[]> out = new ArrayList<>();
        try {
            PackageManager pm = ctx.getPackageManager();
            Intent main = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER);
            // API 33 起旧重载被标记 deprecated，个别 ROM 上会返回空表；优先走新重载。
            List<ResolveInfo> ris;
            if (android.os.Build.VERSION.SDK_INT >= 33) {
                ris = pm.queryIntentActivities(main, PackageManager.ResolveInfoFlags.of(0));
            } else {
                ris = pm.queryIntentActivities(main, 0);
            }
            Set<String> seen = new LinkedHashSet<>();
            for (ResolveInfo ri : ris) {
                if (ri.activityInfo == null || ri.activityInfo.packageName == null) continue;
                String pkg = ri.activityInfo.packageName;
                if (pkg.equals(ctx.getPackageName())) continue;   // 自己不参与（应用内本就不显示）
                String label;
                try {
                    label = String.valueOf(ri.loadLabel(pm));
                } catch (Throwable t) {
                    label = pkg;
                }
                if (seen.add(pkg)) out.add(new String[]{label, pkg});
            }
        } catch (Throwable ignored) { }
        Collections.sort(out, new Comparator<String[]>() {
            @Override public int compare(String[] a, String[] b) {
                return a[0].compareToIgnoreCase(b[0]);
            }
        });
        return out;
    }

    /** 是否已授予「使用情况访问」权限 */
    public static boolean hasUsageAccess(Context ctx) {
        try {
            AppOpsManager aom = (AppOpsManager) ctx.getSystemService(Context.APP_OPS_SERVICE);
            if (aom == null) return false;
            int mode = aom.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS,
                    Process.myUid(), ctx.getPackageName());
            return mode == AppOpsManager.MODE_ALLOWED;
        } catch (Throwable t) {
            return false;
        }
    }

    public static void openUsageAccessSettings(Context ctx) {
        try {
            ctx.startActivity(new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS)
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        } catch (Throwable ignored) { }
    }

    /** 最近 10 分钟内最后一个进入前台的包名；查不到时回退到上次缓存 */
    private static String cached = null;
    private static long cachedAt = 0;

    public static String currentForeground(Context ctx) {
        try {
            UsageStatsManager usm = (UsageStatsManager) ctx.getSystemService(Context.USAGE_STATS_SERVICE);
            if (usm == null) return cached;
            long now = System.currentTimeMillis();
            UsageEvents ev = usm.queryEvents(now - 10 * 60 * 1000L, now);
            if (ev == null) return cached;
            UsageEvents.Event e = new UsageEvents.Event();
            String last = null;
            long lastTs = 0;
            while (ev.hasNextEvent()) {
                ev.getNextEvent(e);
                int type = e.getEventType();
                if (type == UsageEvents.Event.MOVE_TO_FOREGROUND
                        || type == UsageEvents.Event.ACTIVITY_RESUMED) {
                    if (e.getTimeStamp() >= lastTs) {
                        lastTs = e.getTimeStamp();
                        last = e.getPackageName();
                    }
                }
            }
            if (last != null) {
                cached = last;
                cachedAt = now;
                return last;
            }
            // 刚查过就在沿用缓存；太久没更新就当作未知
            if (cached != null && now - cachedAt < 60 * 1000L) return cached;
            return cached;
        } catch (Throwable t) {
            return cached;
        }
    }
}
