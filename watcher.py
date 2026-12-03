# -*- coding: utf-8 -*-
"""联动守护专用轻量入口（打包为 WaveGuard.exe）。

只跑进程名单轮询：不采集、不占 8080/8765、不拉 WebView/托盘，也不 import
numpy / websockets / comtypes 等重依赖。主程序仍是 server.py → WaveLauncher.exe；
本 exe 发布时放在 MusicWaves/ 子目录里，与悬浮窗同层。

源码模式调试：python watcher.py
"""
import server

if __name__ == "__main__":
    server.watch_loop()
