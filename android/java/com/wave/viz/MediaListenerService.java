package com.wave.viz;

import android.service.notification.NotificationListenerService;

/**
 * 只作为「通知访问」授权的载体：MediaSessionManager.getActiveSessions()
 * 要求传入一个用户已在系统设置里打开的通知监听组件。
 * 本服务不读通知内容、不做常驻逻辑，媒体信息与控制都在 MainActivity 里完成。
 */
public class MediaListenerService extends NotificationListenerService {
}
