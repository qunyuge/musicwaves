#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""UnInstall.exe：卸载桌面端 MusicWaves。

双击后先弹确认框，点「是」才真正卸载；点「否」直接退出，什么都不动。
（命令行加 --yes / /S 可跳过确认，供自动化测试使用。）

删除内容：
  1. 主程序 WaveLauncher.exe（与本 exe 同层的上一级）
  2. 整个 WaveData 文件夹（本 exe 所在目录，含浮窗/守护/主题/本 exe）
  3. %LOCALAPPDATA%\\WaveWidget 与 %LOCALAPPDATA%\\MusicWaves（配置、首次启动标志、日志、WebView2 数据）
  4. 注册表开机自启项 HKCU\\...\\Run\\MusicWaves.AutoLaunch

自删处理：本 exe 运行在 WaveData 内，Windows 不允许删除正在执行的 exe，
          所以生成一个临时 bat，本进程退出后由 bat 延迟删除 exe 与文件夹。
"""

from __future__ import annotations

import os
import subprocess
import sys
import tempfile
from pathlib import Path


def app_dir() -> Path:
    if getattr(sys, "frozen", False):
        return Path(sys.executable).resolve().parent
    return Path(__file__).resolve().parent


def localappdata() -> Path:
    return Path(os.environ.get("LOCALAPPDATA") or tempfile.gettempdir())


def remove_tree(path: Path) -> None:
    import shutil
    if not path.exists():
        return
    try:
        shutil.rmtree(str(path), ignore_errors=True)
    except Exception:
        pass


def remove_run_key() -> None:
    """删开机自启注册表项；非 Windows 或失败都静默。"""
    if os.name != "nt":
        return
    try:
        subprocess.run(
            ["reg", "delete", r"HKCU\Software\Microsoft\Windows\CurrentVersion\Run",
             "/v", "MusicWaves.AutoLaunch", "/f"],
            capture_output=True, check=False,
        )
    except OSError:
        pass


def stop_processes() -> None:
    """结束还在跑的服务/守护/浮窗，否则文件被占用删不掉。"""
    if os.name != "nt":
        return
    for name in ("WaveLauncher.exe", "WaveGuard.exe", "WaveWidget.exe"):
        try:
            subprocess.run(["taskkill", "/IM", name, "/F", "/T"],
                           capture_output=True, check=False)
        except OSError:
            pass


def write_and_run_cleanup(data_dir: Path, launcher: Path) -> None:
    """生成延迟清理 bat：等本进程退出后删 exe 与 WaveData，再自删。

    关键：UnInstall.exe 通常是从 WaveData 里双击启动的，bat 会继承这个 cwd。
    Windows 不允许 rmdir 掉 cmd 自己的当前目录 —— 文件会被删光、目录却留下。
    所以 bat 一开头就 cd 到 %TEMP%（Popen 的 cwd 也显式设为 TEMP），
    等 exe 退出、句柄释放后重试删除目录本身。
    """
    tmp = Path(tempfile.gettempdir())
    bat = tmp / "wz_uninstall_cleanup.bat"
    data_arg, launcher_arg = str(data_dir), str(launcher)
    lines = [
        "@echo off",
        "chcp 65001 >nul",
        'cd /d "%TEMP%"',
        "ping -n 3 127.0.0.1 >nul",
        f'del /f /q "{launcher_arg}" >nul 2>&1',
        # 重试删整棵树：首次常因 cwd / 句柄占用只删掉内容、留个空壳；
        # 循环里每次先 rmdir，删不掉就等 2 秒再来，直到目录真的不存在。
        "for /L %%i in (1,1,6) do (",
        f'  if exist "{data_arg}" rmdir /s /q "{data_arg}" >nul 2>&1',
        f'  if exist "{data_arg}" ping -n 2 127.0.0.1 >nul',
        ")",
        'del /f /q "%~f0" >nul 2>&1',
    ]
    bat.write_text("\r\n".join(lines), encoding="utf-8")
    try:
        subprocess.Popen(
            ["cmd", "/c", str(bat)],
            cwd=str(tmp),
            stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
        )
    except OSError:
        pass


DIALOG_TITLE = "卸载"
DIALOG_TEXT = (
    "确定删除 MusicWaves 吗？"
)


def confirm_uninstall() -> bool:
    """弹系统确认框，只有点「是」才继续。

    用 Win32 MessageBox 而不是 tkinter：卸载 exe 要尽量小，spec 里也排除了 tkinter。
    默认焦点在「否」上，误按回车不会卸载。
    """
    if os.name != "nt":
        return True
    if any(a.lower() in ("--yes", "-y", "/s", "/yes") for a in sys.argv[1:]):
        return True
    MB_YESNO, MB_ICONWARNING, MB_DEFBUTTON2, MB_TOPMOST = 0x4, 0x30, 0x100, 0x40000
    IDYES = 6
    try:
        import ctypes
        user32 = ctypes.windll.user32
        user32.MessageBoxW.argtypes = [ctypes.c_void_p, ctypes.c_wchar_p,
                                       ctypes.c_wchar_p, ctypes.c_uint]
        user32.MessageBoxW.restype = ctypes.c_int
        ret = user32.MessageBoxW(
            None, DIALOG_TEXT, DIALOG_TITLE,
            MB_YESNO | MB_ICONWARNING | MB_DEFBUTTON2 | MB_TOPMOST,
        )
    except Exception:
        return False        # 弹不出确认框就什么都不删，避免静默卸载
    return ret == IDYES


def main() -> int:
    if not confirm_uninstall():
        return 0                               # 用户取消：不做任何改动
    data_dir = app_dir()                       # WaveData/
    launcher = data_dir.parent / "WaveLauncher.exe"
    base = localappdata()

    stop_processes()
    remove_run_key()
    remove_tree(base / "WaveWidget")           # settings.json（首次启动标志）、autolaunch.json、WebView2 数据
    remove_tree(base / "MusicWaves")           # service.log / watch.log

    # exe 与自身目录延迟删除
    if launcher.is_file() or data_dir.is_dir():
        write_and_run_cleanup(data_dir, launcher)

    return 0


if __name__ == "__main__":
    sys.exit(main())
