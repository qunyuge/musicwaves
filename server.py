# -*- coding: utf-8 -*-
"""Windows 系统音频输出监听 → 通过 WebSocket 推送频谱给 webapp/index.html。

用法：
    python server.py            # 监听默认扬声器的系统混音
    python server.py --demo     # 无音频设备时用模拟数据测试
    python server.py --list-devices
    python server.py --watch    # 联动开启守护：只轮询进程名单，不采集、不占端口

内置网页服务同时提供以下接口：
    GET  /api/status                      → 服务地址、模式、采集状态、性能档、客户端数
    POST /api/mode  {"mode":"local|server|receiver|off","perf":"ultra|balanced|smooth","legacy":false}
                                          → 切换模式 / 性能档 / 经典推送（字段都可单独传）
    GET  /api/media/state                 → 播放状态与当前曲目
    POST /api/media/prev|next|playpause|play|pause
    GET  /api/themes                      → Themes/ 与 Themes/customizes/ 里的主题文件
    POST /api/themes?file=名称             → 把请求体里的主题 JSON 写进 Themes/customizes/
    DELETE /api/themes?file=名称           → 删除 Themes/customizes/ 里的某个主题文件
    GET  /api/autolaunch                  → 联动配置 + 当前运行中的进程名 + 守护是否在线
    POST /api/autolaunch                  → 合并保存联动配置（本机限定；同步开机自启项）
    POST /api/autolaunch/test             → 立即按配置触发一次（界面「立即测试」）
"""
import argparse
import asyncio
import html
import importlib
import json
import math
import os
import re
import shutil
import socket
import subprocess
import sys
import tempfile
import threading
import time
import urllib.parse
import urllib.request
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

try:
    import winreg  # 仅 Windows 有；开机自启项用它写 HKCU\...\Run
except ImportError:
    winreg = None

BANDS = 72
WAVE_POINTS = 220
CHUNK = 256   # 每帧采样数，越小推送帧率越高（48kHz 下约 187fps 原始数据）
WINDOW = 2048  # 分析窗口，与浏览器 AnalyserNode 的 fftSize 保持一致

# 性能档：max_fps 是推送帧率上限（0 = 不限，每个采样块都推，48kHz 下约 187fps）。
# 前端还会按档位压低画布内部像素（见 webapp/index.js 的 PERF_BUDGET），
# 两者合起来才是「低端机也能跑」的完整含义。
PERF_TIERS = {
    "ultra":    {"label": "极致", "max_fps": 0},
    "balanced": {"label": "性能", "max_fps": 90},
    "smooth":   {"label": "流畅", "max_fps": 45},
}
DEFAULT_PERF = "balanced"
DEFAULT_PORT = 8765
WEBAPP_DIR = "webapp"                  # 前端目录（index.html / index.css / index.js）
PAGE_NAME = WEBAPP_DIR + "/index.html"  # 对外地址统一用根路径，由 / 重定向过来
# 打包成单文件 exe 后 __file__ 指向临时解包目录，前端资源也解包在那里（PyInstaller 的 _MEIPASS）
APP_DIR = Path(getattr(sys, "_MEIPASS", Path(__file__).parent))
APP_ID = "musicwaves"                  # /api/status 里的身份标记：挂件靠它确认 8080 上是不是本程序

# ---------- 主题目录（2026-11-27 起主题全部由文件提供，前端不再写死效果）----------
#   Themes/*.mwtheme|*.json            → 内置主题：只读，面板不给「卸载」
#   Themes/customizes/*.mwtheme|*.json → 导入主题：导入即写这里，卸载即删文件
# 目录和 MusicWaves/ 同级；打包后就是 exe 旁边。随时往里拖文件，下拉/主题管理重扫即可见。
THEME_EXTS = (".mwtheme", ".json")
THEME_SKIP = {"index.json"}          # 静态托管的清单文件，不是主题
THEME_NAME_RE = re.compile(r"^[\w\u4e00-\u9fff.\- ]+$")


def _app_base():
    """exe（或源码）所在目录。主题目录是它的子目录，不能用 _MEIPASS 那个临时解包目录。"""
    if getattr(sys, "frozen", False):
        return Path(sys.executable).resolve().parent
    return Path(__file__).resolve().parent


def themes_dir():
    base = _app_base()
    if getattr(sys, "frozen", False):
        # 发布布局：主题在 exe 同层 WaveData/Themes/；旧布局在 exe 同层 Themes/，两者兼容。
        root = base / "WaveData" / "Themes"
        if not root.is_dir() and (base / "Themes").is_dir():
            root = base / "Themes"
    else:
        # 源码模式：主题权威源直接读 src/WaveData/Themes/（根目录 Themes/ 已删除），
        # 不再读打包产物 desktop/WaveData/Themes/，改主题即时生效、无需重打包。
        root = base / "src" / "WaveData" / "Themes"
        if not root.is_dir():
            root = base / "WaveData" / "Themes"       # 兜底：旧布局 / 直接跑打包目录
            if not root.is_dir() and (base / "Themes").is_dir():
                root = base / "Themes"
    try:
        (root / "customizes").mkdir(parents=True, exist_ok=True)
    except OSError:
        pass
    return root


def _theme_stem(name):
    """文件名去掉 .mwtheme / .json 后的主体：同一主题的身份标识。"""
    low = str(name).lower()
    for ext in THEME_EXTS:
        if low.endswith(ext):
            return low[:-len(ext)]
    return low


def _theme_files(folder):
    out = []
    try:
        cands = [p for p in sorted(folder.iterdir(), key=lambda x: x.name.lower())
                 if p.is_file() and p.suffix.lower() in THEME_EXTS and p.name.lower() not in THEME_SKIP]
    except OSError:
        return out
    # 同一主文件名只列一份，优先 .mwtheme（与前端 resolveThemeFile 的复用规则一致）：
    # 否则手放的 xx.json 和保存出来的 xx.mwtheme 会在下拉里变成两个同名项
    best = {}
    for p in cands:
        stem = _theme_stem(p.name)
        cur = best.get(stem)
        if cur is None or (p.suffix.lower() == ".mwtheme" and cur.suffix.lower() != ".mwtheme"):
            best[stem] = p
    return sorted(best.values(), key=lambda x: x.name.lower())


def list_themes():
    """列主题。内容按原文返回（前端再 JSON.parse），坏文件单独记进 errors，不影响整份响应。"""
    root = themes_dir()
    items, errors = [], []
    for scope, folder in (("builtin", root), ("custom", root / "customizes")):
        for p in _theme_files(folder):
            try:
                text = p.read_text(encoding="utf-8")
                json.loads(text)
            except Exception:
                errors.append(p.name)
                continue
            items.append({"file": p.name, "scope": scope, "theme": text})
    return {"ok": True, "root": str(root), "items": items, "errors": errors}


def theme_target(name):
    """只允许写/删 customizes 下的单层文件名，挡住 ../ 与绝对路径。"""
    name = os.path.basename(str(name or "")).strip()
    if not name or name.lower() in THEME_SKIP or not THEME_NAME_RE.match(name):
        return None
    if Path(name).suffix.lower() not in THEME_EXTS:
        return None
    return themes_dir() / "customizes" / name


# 运行状态：网页通过 /api/mode 控制是否采集系统音频
RUNTIME = {
    "mode": "local",      # local（默认：本机采集+本页渲染）/ server（对外提供）/ receiver / off
    "capture": True,      # 是否采集系统音频
    "clients": 0,         # 当前 WebSocket 连接数
    "demo": False,
    "device": "",
    "perf": DEFAULT_PERF, # 性能档：ultra / balanced / smooth
    "legacy": False,      # True = 跳过推送节流，回到性能档改造之前的行为（开发选项）
    "ws_port": DEFAULT_PORT,
    "web_port": 8080,
    "lan": [],
    "local_only": False,
}

_perf_last = [0.0]        # 上一帧推送时刻（time.monotonic）
_push_seen = [0]          # 已读到的音频块计数
_push_rate = {"t": 0.0, "n": 0, "base": 0.0, "sent": 0, "fps": 0.0}

# ---------- 默认输出是否为蓝牙（网页端据此决定时移补偿的默认值） ----------
# 判据是 Core Audio 默认渲染设备的「设备枚举器」属性：BTHENUM/BTHLE/BTHHFENUM 即蓝牙
# （A2DP / BLE Audio / 免提）。pycaw + comtypes 是可选依赖，没装或查询失败一律当作非蓝牙，
# 绝不影响采集与推流。查询放在独立线程里做：COM 要求同线程初始化，且不能让 HTTP 线程等它。
_BT_ENUM = ("BTHENUM", "BTHLE", "BTHHFENUM")
_BT_STATE = {"ok": False, "bt": False}


def _probe_bt_output():
    """读默认输出设备的枚举器名；失败抛异常，由看护线程吞掉。"""
    import comtypes
    from pycaw.pycaw import AudioUtilities
    try:
        comtypes.CoInitialize()          # 每个线程各自初始化一次，重复调用无害
    except OSError:
        pass                             # 已初始化过会抛 RPC_E_CHANGED_MODE，忽略
    dev = AudioUtilities.GetSpeakers()
    props = getattr(dev, "properties", None) or {}
    for key, val in props.items():
        k = str(key).upper()
        # PKEY_Device_EnumeratorName = {A45C254E-DF1C-4EFD-8020-67D146A850E0}, 24
        if k.startswith("{A45C254E-DF1C-4EFD-8020-67D146A850E0}") and k.split("}")[-1].strip() == "24":
            return str(val).upper() in _BT_ENUM
    name = (getattr(dev, "FriendlyName", "") or "").lower()   # 兜底：按设备名猜
    return "bluetooth" in name or "蓝牙" in name


def _bt_watch():
    logged = False
    while True:
        try:
            _BT_STATE["bt"] = _probe_bt_output()
            _BT_STATE["ok"] = True
            if not logged:
                _log("蓝牙输出检测：%s" % ("当前是蓝牙（延迟自动补 200ms）" if _BT_STATE["bt"] else "当前不是蓝牙"))
                logged = True
        except Exception as e:
            if not logged:
                _log("蓝牙输出检测不可用（%s），延迟补偿按非蓝牙处理" % type(e).__name__)
                logged = True
            _BT_STATE["bt"] = False
        time.sleep(5)


def bluetooth_output():
    """默认输出是不是蓝牙。只读缓存，不阻塞请求线程；未知也算非蓝牙。"""
    return bool(_BT_STATE["bt"])


def perf_interval():
    """当前性能档允许的最小推送间隔（秒）；0 表示不限速。legacy 模式直接不限速。"""
    if RUNTIME.get("legacy"):
        return 0.0
    tier = PERF_TIERS.get(RUNTIME.get("perf") or DEFAULT_PERF) or PERF_TIERS[DEFAULT_PERF]
    fps = tier["max_fps"]
    return 0.0 if fps <= 0 else 1.0 / fps


def perf_gate():
    """按墙上时钟节流（只给演示模式用：它是匀速生成的）。True 表示这一帧该推。"""
    gap = perf_interval()
    if gap <= 0:
        return True
    now = time.monotonic()
    if now - _perf_last[0] < gap:
        return False
    _perf_last[0] = now
    return True


def perf_stride(rate):
    """真实采集：每 N 个采样块推 1 帧。

    不能用墙上时钟——一次 read() 往往带回好几块，for 循环里块与块之间只差 0ms，
    按时间判断会退化成「每批只放一帧」，帧率跟着批次走而不是跟着档位走。
    步长也不是固定的 187/目标：实测管道只能跑到约 97 块/秒（executor + 缓冲开销），
    所以按「实测块速率 / 目标帧率」算，两个平台上都能落在目标附近。
    """
    fps = (PERF_TIERS.get(RUNTIME.get("perf") or DEFAULT_PERF) or PERF_TIERS[DEFAULT_PERF])["max_fps"]
    if fps <= 0 or RUNTIME.get("legacy"):
        return 1        # 不限速 / 经典模式：每个采样块都出一帧（改造前的行为）
    base = _push_rate["base"] or (float(rate) / CHUNK)
    return max(1, int(round(base / fps)))


def perf_tick(sent):
    """统计实测块速率与推送帧率（1 秒窗口），供自适应步长与 /api/status 用。"""
    now = time.monotonic()
    st = _push_rate
    if not st["t"]:
        st["t"] = now
        return
    st["n"] += 1
    if sent:
        st["sent"] += 1
    dt = now - st["t"]
    if dt >= 1.0:
        st["base"] = st["n"] / dt
        st["fps"] = st["sent"] / dt
        st["n"] = 0
        st["sent"] = 0
        st["t"] = now


def capture_enabled():
    return bool(RUNTIME.get("capture", True))


def build_status():
    """给网页用的服务信息：本机与局域网可用的页面/数据地址。"""
    lan = list(RUNTIME.get("lan") or [])
    ws_port = RUNTIME.get("ws_port") or DEFAULT_PORT
    web_port = RUNTIME.get("web_port") or 8080
    local_only = bool(RUNTIME.get("local_only")) or not lan
    host = "127.0.0.1" if local_only else lan[0]
    return {
        "ok": True,
        "app": APP_ID,          # 身份标记：挂件/参数窗据此确认 8080 上是不是本程序
        "mode": RUNTIME.get("mode", "local"),
        "capture": capture_enabled(),
        "demo": bool(RUNTIME.get("demo")),
        "device": RUNTIME.get("device", ""),
        # 默认输出是蓝牙（A2DP/BLE/HFP）时，网页把「延迟」默认补到 200ms 对齐声画
        "btAudio": bluetooth_output(),
        "perf": RUNTIME.get("perf") or DEFAULT_PERF,
        # legacy=true 时完全不做推送节流，等于回到「性能档」改造之前的推送行为
        "legacy": bool(RUNTIME.get("legacy")),
        "perfPushFps": 0 if RUNTIME.get("legacy") else
                       PERF_TIERS.get(RUNTIME.get("perf") or DEFAULT_PERF, PERF_TIERS[DEFAULT_PERF])["max_fps"],
        "pushFps": round(_push_rate["fps"], 1),      # 实测推送帧率（1 秒窗口）
        # AGC 诊断：gain=当前音量补偿倍数，envDb=补偿前的输入电平，调系统音量时应看到 gain 反向变化
        "agcGain": round(_agc["gain"], 2),
        "agcEnvDb": round(20 * math.log10(_agc["env"] + 1e-7), 1),
        "agcTargetRms": AGC_TARGET_RMS,
        "clients": int(RUNTIME.get("clients") or 0),
        "wsPort": ws_port,
        "webPort": web_port,
        "page": "http://%s:%d/" % (host, web_port),
        "ws": "ws://%s:%d" % (host, ws_port),
        "localPage": "http://localhost:%d/" % web_port,
        "localWs": "ws://127.0.0.1:%d" % ws_port,
        "lan": lan,
        "localOnly": local_only,
    }


_LOG_FILE = None
_LOG_NAME = "service.log"   # 主服务每次启动覆盖，只留最后一次运行的记录
_LOG_MODE = "w"
_log_stdout = "unknown"     # 缓存「stdout 是不是真控制台」的判定结果


def _stdout_console():
    """判断 sys.stdout 到底是不是一个真控制台。

    坑（2026-12-01 实测）：窗口化打包（console=False）时 sys.stdout 一般是 None，但
    `_spawn_app()` 用 `stdout=DEVNULL` 拉起子进程时，子进程会继承 NUL 句柄——此时
    sys.stdout 非 None，**isatty() 还返回 True**（NUL 也是字符设备）。原实现据此 print，
    日志直接进了 NUL：守护的 watch.log 一直是 0 字节、被守护拉起的主程序 service.log 也停在
    上一次会话。所以 Windows 上再用 GetConsoleMode 确认一次（NUL 会让它失败）。
    """
    global _log_stdout
    if _log_stdout != "unknown":
        return _log_stdout
    out = sys.stdout
    _log_stdout = True
    try:
        if out is None or not hasattr(out, "isatty"):
            _log_stdout = False
        elif not out.isatty():
            # 管道 / 重定向到文件：照常输出，别抢走用户的 stdout
            _log_stdout = True
        elif os.name == "nt":
            import msvcrt
            from ctypes import byref, c_uint, windll

            handle = msvcrt.get_osfhandle(out.fileno())
            _log_stdout = bool(windll.kernel32.GetConsoleMode(handle, byref(c_uint())))
    except Exception:
        _log_stdout = True   # 判定失败就按原行为 print，别把日志吞掉
    return _log_stdout


def _log(msg):
    # exe 是窗口化打包（console=False），此时 sys.stdout 为 None，print 会炸；
    # 被 spawn 出来的进程则会把 print 写进 NUL，等于丢日志——两种情况都落盘。
    global _LOG_FILE
    if _stdout_console():
        out = sys.stdout
        try:
            out.reconfigure(encoding="utf-8")
        except Exception:
            pass
        try:
            print(msg, flush=True)
            return
        except Exception:
            pass
    try:
        if _LOG_FILE is None:
            folder = Path(os.environ.get("LOCALAPPDATA") or tempfile.gettempdir()) / "MusicWaves"
            folder.mkdir(parents=True, exist_ok=True)
            _LOG_FILE = open(folder / _LOG_NAME, _LOG_MODE, encoding="utf-8", buffering=1)
        _LOG_FILE.write(time.strftime("[%H:%M:%S] ") + str(msg) + "\n")
    except Exception:
        pass


def _base_dir():
    """exe 所在目录（打包后 __file__ 指向临时解包目录，不能用）。"""
    if getattr(sys, "frozen", False):
        return Path(sys.executable).resolve().parent
    return Path(__file__).resolve().parent


def _child_env():
    """给子进程用的干净环境：剥掉 PyInstaller onefile 注入的内部变量。

    2026-12-01 联动触发后弹 numpy 报错（numpy._core 找不到）的真正根因：
    守护 WaveGuard.exe（早期是 Launcher.exe --watch）本身是 onefile 的 Python 子进程，
    环境里残留 _PYI_APPLICATION_HOME_DIR / _MEIPASS2 等变量；_spawn_app() 再用 Popen 拉起
    完整 WaveLauncher.exe 时继承了这些值，新进程的 bootloader 误以为自己也是「子进程」，
    跳过解压直接复用守护的 _MEI 解包目录——而那个目录没解出 numpy 二进制，import 即失败。
    清掉这些变量后，新 exe 会正常自建解包目录并解出全部依赖。
    """
    env = os.environ.copy()
    for k in list(env):
        if k.startswith("_PYI_") or k == "_MEIPASS2":
            env.pop(k, None)
    return env


def launch_widget():
    """拉起发布包里的桌面悬浮窗（WPF + WebView2）。找不到就静默跳过，只跑服务。

    发布结构：desktop\\WaveLauncher.exe（本程序）与 desktop\\WaveData\\ 同层，
    悬浮窗是 WaveData\\WaveWidget\\WaveWidget.exe，守护 WaveGuard.exe、主题 Themes/、
    卸载程序 UnInstall.exe 都在同一个 WaveData\\ 里。
    """
    base = _base_dir()
    candidates = [
        # 发布布局：本程序与 WaveData/ 同层，浮窗在 WaveData/WaveWidget/（dll 平铺）
        base / DATA_SUBDIR / "WaveWidget" / "WaveWidget.exe",
        # 源码模式：从项目根目录跑 server.py 时，浮窗在 desktop/WaveData/WaveWidget/
        base / "desktop" / DATA_SUBDIR / "WaveWidget" / "WaveWidget.exe",
        # 更早的布局：浮窗在 MusicWaves/ 里
        base / "MusicWaves" / "WaveWidget.exe",
        base / "desktop" / "MusicWaves" / "WaveWidget.exe",
        base / "WaveWidget.exe",                             # 兼容把悬浮窗平铺在同目录的旧布局
    ]
    exe = next((p for p in candidates if p.is_file()), None)
    if exe is None:
        _log("未找到桌面悬浮窗 WaveData\\WaveWidget.exe，仅启动服务")
        return None
    flags = 0
    if os.name == "nt":
        flags = getattr(subprocess, "CREATE_NO_WINDOW", 0) | getattr(subprocess, "CREATE_NEW_PROCESS_GROUP", 0)
    try:
        # 显式给 std 句柄：窗口化进程的继承句柄可能无效，子进程会拿到空句柄
        proc = subprocess.Popen(
            [str(exe)],
            cwd=str(exe.parent),
            env=_child_env(),   # 剥掉 _PYI_*，挂件再拉起 WaveLauncher.exe 时不会继承坏环境
            stdin=subprocess.DEVNULL,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            creationflags=flags,
            close_fds=True,
        )
        _log("桌面挂件已启动")
        return proc
    except Exception as e:
        _log("桌面挂件启动失败：%s" % e)
        return None


# ---------- 联动开启：进程名单 → 自动打开本软件 ----------
# 守护进程是独立的 WaveGuard.exe（住在 MusicWaves\ 里）：不采集、不占 8080/8765、不拉浏览器/托盘。
# 配置由网页和服务端共用，改名单不用重启守护（每轮重新读文件）。
AUTOLAUNCH_RUN_KEY = "MusicWaves.AutoLaunch"
AUTOLAUNCH_BEAT_SEC = 20        # 守护心跳超过这么久没更新就算离线
GUARD_IDLE_EXIT_SEC = 12        # 联动关闭后守护再等这么久就自行退出（兜底用，正常会立刻被收掉）
AUTOLAUNCH_SELF_PROCS = {       # 永远忽略，避免自己触发自己
    "python", "pythonw", "launcher", "wavelauncher", "waveguard",
    "wavewidget", "musicwaves", "pyinstaller",
}
DEFAULT_PROCESSES = [
    {"name": "cloudmusic", "label": "网易云音乐", "enabled": True},
    {"name": "QQMusic", "label": "QQ音乐", "enabled": True},
    {"name": "KuGou", "label": "酷狗音乐", "enabled": True},
    {"name": "KwMusic", "label": "酷我音乐", "enabled": True},
    {"name": "Qishui", "label": "汽水音乐", "enabled": True},
    {"name": "foobar2000", "label": "foobar2000", "enabled": True},
    {"name": "Spotify", "label": "Spotify", "enabled": True},
    {"name": "iTunes", "label": "iTunes", "enabled": True},
    {"name": "AppleMusic", "label": "Apple Music", "enabled": True},
    {"name": "wmplayer", "label": "Windows Media Player", "enabled": True},
    {"name": "MusicUI", "label": "Groove 音乐", "enabled": True},
]
_autolaunch_lock = threading.RLock()


def _default_autolaunch():
    return {
        "enabled": False,
        "startWithWindows": True,
        "trigger": "show-widget",   # 触发后只显示浮窗，不弹控制面板
        "cooldownSec": 30,
        "processes": [dict(p) for p in DEFAULT_PROCESSES],
        "lastTriggered": "",
        "watcherBeat": 0,
        "watcherStartAt": 0,   # 最近一次拉起守护的时刻，用于失败后重试节流
    }


def autolaunch_file():
    base = Path(os.environ.get("LOCALAPPDATA") or tempfile.gettempdir()) / "WaveWidget"
    return base / "autolaunch.json"


def _norm_proc_name(name):
    n = str(name or "").strip()
    if n.lower().endswith(".exe"):
        n = n[:-4]
    return n.strip()


def normalize_processes(raw):
    procs, seen = [], set()
    for p in raw if isinstance(raw, list) else []:
        if not isinstance(p, dict):
            continue
        name = _norm_proc_name(p.get("name"))
        key = name.lower()
        if not name or key in seen or key in AUTOLAUNCH_SELF_PROCS:
            continue
        seen.add(key)
        procs.append({"name": name, "label": str(p.get("label") or name),
                      "enabled": bool(p.get("enabled", True))})
    return procs


def load_autolaunch():
    cfg = _default_autolaunch()
    try:
        path = autolaunch_file()
        if path.is_file():
            data = json.loads(path.read_text(encoding="utf-8"))
            if isinstance(data, dict):
                for k in ("enabled", "startWithWindows", "trigger", "cooldownSec",
                          "lastTriggered", "watcherBeat", "watcherStartAt"):
                    if k in data:
                        cfg[k] = data[k]
                if isinstance(data.get("processes"), list):
                    cfg["processes"] = normalize_processes(data["processes"])
    except Exception:
        pass
    cfg["enabled"] = bool(cfg["enabled"])
    cfg["startWithWindows"] = bool(cfg["startWithWindows"])
    cfg["trigger"] = "show-widget"
    try:
        cfg["cooldownSec"] = max(0, min(600, int(cfg["cooldownSec"])))
    except Exception:
        cfg["cooldownSec"] = 30
    try:
        cfg["watcherBeat"] = float(cfg["watcherBeat"] or 0)
    except Exception:
        cfg["watcherBeat"] = 0
    try:
        cfg["watcherStartAt"] = float(cfg["watcherStartAt"] or 0)
    except Exception:
        cfg["watcherStartAt"] = 0
    return cfg


def save_autolaunch(cfg):
    with _autolaunch_lock:
        path = autolaunch_file()
        path.parent.mkdir(parents=True, exist_ok=True)
        tmp = path.with_suffix(".json.tmp")
        tmp.write_text(json.dumps(cfg, ensure_ascii=False, indent=2), encoding="utf-8")
        os.replace(str(tmp), str(path))


def process_names():
    """只枚举进程名（不含路径 / 命令行 / 窗口标题），返回小写集合。"""
    if sys.platform != "win32":
        return set()
    try:
        import ctypes
        from ctypes import wintypes

        class PROCESSENTRY32W(ctypes.Structure):
            _fields_ = [
                ("dwSize", wintypes.DWORD),
                ("cntUsage", wintypes.DWORD),
                ("th32ProcessID", wintypes.DWORD),
                ("th32DefaultHeapID", ctypes.c_void_p),
                ("th32ModuleID", wintypes.DWORD),
                ("cntThreads", wintypes.DWORD),
                ("th32ParentProcessID", wintypes.DWORD),
                ("pcPriClassBase", ctypes.c_long),
                ("dwFlags", wintypes.DWORD),
                ("szExeFile", wintypes.WCHAR * 260),
            ]

        k32 = ctypes.windll.kernel32
        snap = k32.CreateToolhelp32Snapshot(0x00000002, 0)  # TH32CS_SNAPPROCESS
        if snap in (-1, 0, None):
            return set()
        try:
            entry = PROCESSENTRY32W()
            entry.dwSize = ctypes.sizeof(PROCESSENTRY32W)
            names = set()
            ok = k32.Process32FirstW(snap, ctypes.byref(entry))
            while ok:
                if entry.szExeFile:
                    n = str(entry.szExeFile).lower()
                    if n.endswith(".exe"):
                        n = n[:-4]
                    names.add(n)
                ok = k32.Process32NextW(snap, ctypes.byref(entry))
            return names
        finally:
            k32.CloseHandle(snap)
    except Exception:
        return set()


def port_open(port, timeout=0.25):
    s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    s.settimeout(timeout)
    try:
        s.connect(("127.0.0.1", int(port)))
        return True
    except OSError:
        return False
    finally:
        try: s.close()
        except Exception: pass


def probe_web_port(port, timeout=1.0):
    """8080 上现在是「本程序」「别的程序」还是「没人」。返回 ours / foreign / closed。

    只看端口通不通会误判：其它软件的 8080 一样能连上，挂件和参数窗随后打开就是一片 404。
    """
    if not port_open(port, 0.25):
        return "closed"
    try:
        with urllib.request.urlopen("http://127.0.0.1:%d/api/status" % int(port), timeout=timeout) as res:
            data = json.loads(res.read().decode("utf-8", "replace") or "{}")
        if not isinstance(data, dict):
            return "foreign"
        if data.get("app") == APP_ID:
            return "ours"
        # 兼容没有 app 字段的旧版本：status 里有 page/mode 就是本程序的
        return "ours" if ("page" in data and "mode" in data) else "foreign"
    except Exception:
        return "foreign"


LAUNCHER_EXE_NAME = "WaveLauncher.exe"   # 完整服务 + 托盘
GUARD_EXE_NAME = "WaveGuard.exe"         # 联动守护专用轻量 exe
GUARD_SUBDIR = "WaveData"                # 守护与浮窗、主题同放在这个数据子目录里
DATA_SUBDIR = "WaveData"                 # 新布局的数据目录


def _exe_home():
    """完整程序（WaveLauncher.exe）所在目录。

    守护 WaveGuard.exe 住在 WaveData\\ 子目录，它的 sys.executable 指向子目录本身；
    若直接拿它当「主程序目录」，会拼出 WaveData\\WaveLauncher.exe（不存在），
    联动触发时就起不来完整程序。所以先看本层，再往上一层找 WaveLauncher.exe。
    """
    if not getattr(sys, "frozen", False):
        return Path(__file__).resolve().parent
    here = Path(sys.executable).resolve().parent
    if (here / LAUNCHER_EXE_NAME).is_file():
        return here
    up = here.parent
    if (up / LAUNCHER_EXE_NAME).is_file():
        return up
    return here


def _guard_path():
    """守护 exe 的发布位置：优先 MusicWaves\\ 子目录，其次与主程序同层（兼容旧布局）。"""
    home = _exe_home()
    for cand in (home / GUARD_SUBDIR / GUARD_EXE_NAME, home / GUARD_EXE_NAME):
        if cand.is_file():
            return cand
    return None


def _app_command(extra=()):
    """源码模式：[python.exe, server.py, ...]；打包模式：[WaveLauncher.exe, ...]。
    extra 传字符串时视为单个参数（如 "--watch"），传列表/元组时按多项展开；
    直接 list("--watch") 会拆成 '-','-','w',...，开机自启命令就会失效。
    --watch 走独立的 WaveGuard.exe（旧发布包没有则回退到主程序 + --watch）。"""
    if isinstance(extra, str):
        tail = [extra]
    else:
        tail = list(extra or ())
    if getattr(sys, "frozen", False):
        home = _exe_home()
        if tail and tail[0] == "--watch":
            guard = _guard_path()
            if guard is not None:
                return [str(guard)]          # 守护 exe 没有参数就是守护，不必再带 --watch
            return [str(home / LAUNCHER_EXE_NAME), "--watch"]   # 兼容旧发布包
        return [str(home / LAUNCHER_EXE_NAME)] + tail
    return [sys.executable, str(Path(__file__).resolve())] + tail


def _stop_guard(reason=""):
    """联动关闭后守护没有存在意义：结束 WaveGuard.exe（顺带旧版 --watch），把心跳/节流清零。

    只结束守护映像，绝不碰完整主程序；守护自己调用会直接返回（自杀会丢日志，
    它自己走 watch_loop 的宽限期退出）。
    """
    if sys.platform != "win32":
        return False
    if Path(sys.executable).name.lower() == GUARD_EXE_NAME.lower():
        return False
    killed = False
    try:
        res = subprocess.run(["taskkill", "/IM", GUARD_EXE_NAME, "/F", "/T"],
                             stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                             stdin=subprocess.DEVNULL, check=False, timeout=10,
                             creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
        killed = res.returncode == 0
    except Exception:
        pass
    # 旧发布包的守护是「Launcher.exe --watch」，清理要起 PowerShell（1s 左右），
    # 放到后台线程，别拖慢「关闭联动」的接口响应。
    threading.Thread(target=_retire_legacy_watcher, name="retire-legacy-guard", daemon=True).start()
    try:
        cfg = load_autolaunch()
        cfg["watcherBeat"] = 0
        cfg["watcherStartAt"] = 0   # 重新开启时立刻允许拉起，别被 10 秒重试节流挡住
        save_autolaunch(cfg)
    except Exception:
        pass
    if killed:
        _log("守护进程已退出（%s）" % (reason or "联动关闭"))
    return killed


def _spawn_app(extra=()):
    flags = 0
    if os.name == "nt":
        flags = getattr(subprocess, "CREATE_NO_WINDOW", 0) | getattr(subprocess, "CREATE_NEW_PROCESS_GROUP", 0)
    try:
        subprocess.Popen(_app_command(extra), cwd=str(_exe_home()), env=_child_env(),
                         stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL,
                         stderr=subprocess.DEVNULL, creationflags=flags, close_fds=True)
        return True
    except Exception as e:
        _log("启动失败：%s" % e)
        return False


def trigger_autolaunch(cfg, reason=""):
    """命中名单后的统一动作：服务没跑就起完整应用；已在跑就叫出浮窗（单实例锁会转发 WM_APP_SHOW）。"""
    if port_open(RUNTIME.get("web_port") or 8080):
        launch_widget()
    else:
        _spawn_app()
    cfg["lastTriggered"] = time.strftime("%Y-%m-%d %H:%M:%S") + (("（%s）" % reason) if reason else "")
    save_autolaunch(cfg)
    _log("联动触发：%s" % (reason or "手动测试"))


def sync_autolaunch_run_key(cfg):
    """开机自启只在「联动开启 + 允许自启」同时成立时注册；否则删掉 Run 项。"""
    if winreg is None or sys.platform != "win32":
        return False, "当前系统不支持开机自启"
    want = bool(cfg.get("enabled")) and bool(cfg.get("startWithWindows"))
    cmd = " ".join(('"%s"' % p) if (i == 0 or " " in p) else p
                   for i, p in enumerate(_app_command("--watch")))
    try:
        key = winreg.OpenKey(winreg.HKEY_CURRENT_USER,
                             r"Software\Microsoft\Windows\CurrentVersion\Run",
                             0, winreg.KEY_WRITE)
        try:
            if want:
                winreg.SetValueEx(key, AUTOLAUNCH_RUN_KEY, 0, winreg.REG_SZ, cmd)
            else:
                try: winreg.DeleteValue(key, AUTOLAUNCH_RUN_KEY)
                except FileNotFoundError: pass
        finally:
            winreg.CloseKey(key)
        return True, ""
    except Exception as e:
        return False, str(e)


def _retire_legacy_watcher():
    """升级过渡：结束旧版「Launcher.exe --watch」守护，避免与新的 WaveGuard.exe 双跑重复触发。

    只按「映像名 Launcher.exe + 命令行含 --watch」精确匹配，不动任何完整主程序；
    新一代守护是 MusicWaves\\WaveGuard.exe，映像名不同，天然不受影响。
    """
    if sys.platform != "win32":
        return
    try:
        ps = (
            "Get-CimInstance Win32_Process -Filter \"Name='Launcher.exe'\" | "
            "Where-Object { $_.CommandLine -like '*--watch*' } | "
            "ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }"
        )
        subprocess.run(["powershell", "-NoProfile", "-NonInteractive", "-Command", ps],
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                       stdin=subprocess.DEVNULL, check=False, timeout=15,
                       # 守护是 windowed 进程，不隐藏的话每次启动会闪一个黑框
                       creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
    except Exception:
        pass


def _legacy_watcher_migrate():
    """升级过渡（后台，只在新包首次启动时真正干活）：旧守护 → WaveGuard.exe。

    旧的「Launcher.exe --watch」是复用主程序的守护，主程序改名后它仍会占着心跳，
    让主程序以为守护在线而不拉新的 WaveGuard.exe。这里先把它结束，再补拉新守护。
    条件全部命中才动：本包里有 WaveGuard.exe、系统里有 launcher 进程、结束后没看到 waveguard。
    """
    try:
        if _guard_path() is None:
            return
        if "launcher" not in process_names():
            return
        _retire_legacy_watcher()
        time.sleep(1.5)
        if "waveguard" in process_names():
            return
        if load_autolaunch().get("enabled"):
            _spawn_app("--watch")
    except Exception:
        pass


def watch_loop():
    """--watch 守护主循环：1.8 秒一轮，只在名单进程「新启动」时触发。"""
    global _LOG_FILE, _LOG_NAME, _LOG_MODE
    # 守护写自己的日志；即使这里打开失败，_log 的重试也只能落到 watch.log——
    # 不能退回 service.log，那会以 "w" 把主服务的日志截断。
    _LOG_NAME, _LOG_MODE = "watch.log", "a"
    try:
        folder = Path(os.environ.get("LOCALAPPDATA") or tempfile.gettempdir()) / "MusicWaves"
        folder.mkdir(parents=True, exist_ok=True)
        _LOG_FILE = open(folder / _LOG_NAME, _LOG_MODE, encoding="utf-8", buffering=1)
    except Exception:
        _LOG_FILE = None   # 交给下次 _log 以追加模式重试
    _log("联动守护已启动")
    _retire_legacy_watcher()   # 升级过渡：清掉旧版 Launcher.exe --watch，避免双守护
    seen = process_names()
    prev_enabled = False
    last_trigger = 0.0
    beat_at = 0.0
    off_since = 0.0     # 联动关闭的时刻：超过宽限期还没被重新开启就自行退出
    while True:
        try:
            cfg = load_autolaunch()
            now = time.time()
            if now - beat_at >= 9:
                cfg["watcherBeat"] = now
                save_autolaunch(cfg)
                beat_at = now
            enabled = bool(cfg.get("enabled"))
            if enabled:
                off_since = 0.0
            elif off_since <= 0:
                off_since = now
            elif now - off_since >= GUARD_IDLE_EXIT_SEC:
                # 联动关着，守护没事可做：别在任务管理器里留一个常驻进程。
                cfg["watcherBeat"] = 0
                save_autolaunch(cfg)
                _log("联动已关闭，守护退出")
                return
            if enabled != prev_enabled:
                # 启用瞬间把已在运行的进程全部记为基线，只响应之后的新启动。
                seen = process_names()
                prev_enabled = enabled
                _log("联动开启已%s" % ("启用" if enabled else "停用"))
            if enabled:
                names = process_names()
                fresh = names - seen
                cooldown = int(cfg.get("cooldownSec") or 0)
                for p in cfg.get("processes") or []:
                    if not p.get("enabled"):
                        continue
                    key = _norm_proc_name(p.get("name")).lower()
                    if key and key in fresh and now - last_trigger >= cooldown:
                        last_trigger = now
                        trigger_autolaunch(cfg, p.get("label") or key)
                seen = names
        except Exception as e:
            _log("联动守护异常：%s" % e)
        time.sleep(1.8)


def enable_high_res_timer():
    """Windows 默认定时器精度约 15.6ms，会卡住 asyncio.sleep 的帧率。
    调用 timeBeginPeriod(1) 提升到约 1ms；非 Windows 平台无操作。"""
    if sys.platform != "win32":
        return None
    try:
        import ctypes
        ctypes.windll.winmm.timeBeginPeriod(1)
        return ctypes.windll.winmm
    except Exception:
        return None


# ---------- 自动增益 AGC：对齐手机端（音量之前抓取）的幅度 ----------
# 电脑端 WASAPI Loopback 抓的是"音量之后"的扬声器输出，系统音量直接缩放 PCM 幅度；
# 手机端 AudioPlaybackCapture 抓的是"音量之前"的解码 PCM，幅度与音量无关。
# 为了让同一主题两端观感一致，这里在 FFT 之前对时域样本补偿增益：
#   - 用一段滑动 RMS 包络（约 0.4s）估计"当前整体电平"，增益 = 目标 / 包络；
#   - 只补偿秒级音量变化，不跟瞬时鼓点，保留音乐动态（否则柱子会一直顶满）；
#   - 音量极低时把增益钳住，避免把底噪放大成满屏柱子。
AGC_TARGET_RMS = 0.16       # 目标 RMS：手机端解码 PCM 的典型电平（约 -16 dBFS）
AGC_ENV_SEC = 0.4           # RMS 包络时间常数（秒）
AGC_MIN_RMS = 0.004         # 低于此包络视为接近静音，不再继续提升增益
AGC_MIN_GAIN = 0.25         # 增益下限（音量偏大时也能压回来，保证两端幅度一致）
AGC_MAX_GAIN = 20.0         # 增益上限（系统音量很小时防止暴增）
AGC_GAIN_SMOOTH = 0.08      # 增益平滑系数（每帧向目标靠近的比例）
_agc = {"env": 0.0, "gain": 1.0, "last_ms": 0.0}


def agc_gain(samples, samplerate):
    """按滑动 RMS 包络算补偿增益，返回 (增益, 当前包络dB, 是否静音)。"""
    import numpy as np

    now = time.monotonic() * 1000.0
    rms = float(np.sqrt(np.mean(np.asarray(samples, dtype=np.float32) ** 2)))
    last = _agc["last_ms"]
    dt = max(1.0, min(200.0, now - last)) if last else 16.0
    _agc["last_ms"] = now
    # 一阶低通包络：时间常数按真实经过时间算，不同帧率下收敛速度一致
    a = 1.0 - math.exp(-dt / (AGC_ENV_SEC * 1000.0))
    _agc["env"] += (rms - _agc["env"]) * a
    env = _agc["env"]
    silent = rms < AGC_MIN_RMS or env < AGC_MIN_RMS
    if silent:
        # 接近静音时把增益平滑收回 1，避免底噪被残余的高倍增益放大
        target = 1.0
    else:
        target = max(AGC_MIN_GAIN, min(AGC_MAX_GAIN, AGC_TARGET_RMS / env))
        # 信号骤降（歌曲淡出/停顿）时包络还没跟上，别在这几帧继续抬增益，
        # 否则包络掉到低点时会把残余噪声放大成一波尖峰
        if rms < env * 0.5:
            target = min(target, _agc["gain"])
    _agc["gain"] += (target - _agc["gain"]) * AGC_GAIN_SMOOTH
    return _agc["gain"], 20 * math.log10(env + 1e-7), silent


def analyze(samples, samplerate, agc=True):
    """把一段时域音频转换为频谱条 + 波形 + 低频能量。
    agc=True 时先补偿系统音量造成的幅度差（仅真实 Loopback 采集走这条）。"""
    import numpy as np

    x = np.asarray(samples, dtype=np.float32)
    x = x - x.mean()  # 去掉直流分量
    if agc:
        gain, _, _ = agc_gain(x, samplerate)
        x = x * gain

    idx = np.linspace(0, len(x) - 1, WAVE_POINTS).astype(int)
    wave = np.clip(x[idx] * 2.2, -1, 1)

    # 与浏览器 AnalyserNode 一致：Blackman 窗 + 除以 fftSize。
    # 原来用 Hanning/（N/2）会让频谱整体高约 6dB，默认灵敏度下大量频带饱和，
    # 柱子一直顶在最大值，节拍器就表现为"懒得动"。
    window = np.blackman(len(x))
    spec = np.abs(np.fft.rfft(x * window)) / (len(x) + 1e-9)
    db = 20 * np.log10(spec + 1e-7)

    max_bin = max(2, int(len(db) * 0.72))
    # 与浏览器 getByteFrequencyData 一致：先逐 bin 做 -100~-30dB 映射，再在频带内平均。
    # 若在 dB 域先平均，静音 bin 的 -140dB 底噪会把鼓点这类宽带瞬态稀释掉。
    byte = np.clip((db + 100) / 70, 0.0, 1.0)
    raw = np.empty(BANDS, dtype=np.float32)
    for i in range(BANDS):
        a = int((i / BANDS) ** 1.7 * max_bin)
        b = max(a + 1, int(((i + 1) / BANDS) ** 1.7 * max_bin))
        raw[i] = float(np.mean(byte[a:min(b, len(byte))]))

    # 时间平滑统一交给网页端处理，两条音源链路使用同一套参数
    bass = float(np.mean(raw[:10]))

    return {
        "bands": [round(float(v), 3) for v in raw],
        "wave": [round(float(v), 3) for v in wave],
        "bass": round(bass, 3),
        "sr": int(samplerate),
    }


async def broadcast(clients, payload):
    """给每个客户端投递一帧。客户端各自有独立发送队列：
    跟不上的客户端（手机、被系统节流的后台标签）只会丢帧，不会拖慢采集循环，
    也不会像直接 await send() 那样把整个服务卡死。"""
    if not clients:
        return
    text = json.dumps(payload, separators=(",", ":"))
    for queue in list(clients.values()):
        try:
            queue.put_nowait(text)
        except asyncio.QueueFull:
            pass


async def client_sender(ws, queue):
    """把队列里的帧写给浏览器；连接异常时退出，由连接关闭逻辑回收。"""
    try:
        while True:
            text = await queue.get()
            await asyncio.wait_for(ws.send(text), timeout=5)
    except Exception:
        pass


def lan_addresses():
    """列出本机可能的局域网 IPv4 地址（排除回环、虚拟网卡常见的 169.254）。"""
    found = []
    try:
        for info in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET):
            ip = info[4][0]
            if ip != "127.0.0.1" and not ip.startswith("169.254.") and ip not in found:
                found.append(ip)
    except Exception:
        pass
    # UDP connect 不会真正发包，只是让系统选出访问外网时用的那块网卡
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("223.5.5.5", 80))
        ip = s.getsockname()[0]
        s.close()
        if ip != "127.0.0.1" and ip not in found:
            found.insert(0, ip)
    except Exception:
        pass
    return found


# ---------------- 系统媒体控制 ----------------
# 优先使用 Windows 媒体会话（GSMTC，需要 winrt-Windows.Media.Control），
# 它能精确指定播放/暂停并读到当前曲目；没有该库或没有活动会话时，
# 退化成发送系统媒体键（对不注册 SMTC 的老播放器同样有效）。
MEDIA_KEYS = {
    "playpause": 0xB3,   # VK_MEDIA_PLAY_PAUSE
    "next": 0xB0,        # VK_MEDIA_NEXT_TRACK
    "prev": 0xB1,        # VK_MEDIA_PREV_TRACK
}


def _send_media_key(action):
    """用 SendInput 发送一次媒体键（按下+抬起），返回是否成功注入。"""
    if sys.platform != "win32":
        raise RuntimeError("媒体控制仅支持 Windows")
    vk = MEDIA_KEYS[action]
    import ctypes
    from ctypes import wintypes

    ulong_ptr = ctypes.c_ulonglong if ctypes.sizeof(ctypes.c_void_p) == 8 else ctypes.c_ulong

    # 联合体必须包含鼠标分支：Windows 按 sizeof(INPUT) 校验 cbSize，
    # 只声明键盘分支会得到 32 字节（应为 40），SendInput 会返回 ERROR_INVALID_PARAMETER(87)
    class MOUSEINPUT(ctypes.Structure):
        _fields_ = [("dx", wintypes.LONG), ("dy", wintypes.LONG),
                    ("mouseData", wintypes.DWORD), ("dwFlags", wintypes.DWORD),
                    ("time", wintypes.DWORD), ("dwExtraInfo", ulong_ptr)]

    class KEYBDINPUT(ctypes.Structure):
        _fields_ = [("wVk", wintypes.WORD), ("wScan", wintypes.WORD),
                    ("dwFlags", wintypes.DWORD), ("time", wintypes.DWORD),
                    ("dwExtraInfo", ulong_ptr)]

    class HARDWAREINPUT(ctypes.Structure):
        _fields_ = [("uMsg", wintypes.DWORD), ("wParamL", wintypes.WORD),
                    ("wParamH", wintypes.WORD)]

    class _INPUTUNION(ctypes.Union):
        _fields_ = [("mi", MOUSEINPUT), ("ki", KEYBDINPUT), ("hi", HARDWAREINPUT)]

    class INPUT(ctypes.Structure):
        _fields_ = [("type", wintypes.DWORD), ("u", _INPUTUNION)]

    KEYEVENTF_EXTENDEDKEY = 0x0001   # 媒体键属于扩展键，缺这个标志很多播放器收不到
    KEYEVENTF_KEYUP = 0x0002
    INPUT_KEYBOARD = 1

    def make(flags):
        inp = INPUT()
        inp.type = INPUT_KEYBOARD
        inp.u.ki.wVk = vk
        inp.u.ki.wScan = 0
        inp.u.ki.dwFlags = flags
        inp.u.ki.time = 0
        inp.u.ki.dwExtraInfo = 0
        return inp

    events = (INPUT * 2)(make(KEYEVENTF_EXTENDEDKEY),
                         make(KEYEVENTF_EXTENDEDKEY | KEYEVENTF_KEYUP))
    user32 = ctypes.WinDLL("user32", use_last_error=True)
    user32.SendInput.argtypes = (wintypes.UINT, ctypes.POINTER(INPUT), ctypes.c_int)
    user32.SendInput.restype = wintypes.UINT
    sent = user32.SendInput(2, events, ctypes.sizeof(INPUT))
    if sent != 2:
        _log("媒体键注入失败（错误码 %d）" % ctypes.get_last_error())
    return sent == 2


def _load_smtc_manager():
    """按新版/旧版两种包名尝试导入 GSMTC 会话管理器。"""
    for mod in ("winrt.windows.media.control", "winsdk.windows.media.control"):
        try:
            return getattr(importlib.import_module(mod),
                           "GlobalSystemMediaTransportControlsSessionManager")
        except Exception:
            continue
    return None


class MediaController:
    """系统媒体控制与状态查询，供网页底部按钮调用。"""

    def __init__(self):
        self._lock = threading.Lock()
        self._mgr_cls = _load_smtc_manager()

    # 每次请求新建事件循环：HTTP 处理运行在独立线程，与采集用的主循环互不干扰
    def _session_call(self, fn):
        if self._mgr_cls is None:
            return None

        async def runner():
            mgr = await self._mgr_cls.request_async()
            session = mgr.get_current_session()
            if session is None:
                return None
            return await fn(session)

        try:
            return asyncio.run(runner())
        except Exception as e:
            _log("媒体会话访问失败: %s" % e)
            return None

    def state(self):
        info = {"ok": True, "available": self._mgr_cls is not None, "playing": None,
                "title": "", "artist": "", "app": ""}
        if self._mgr_cls is None:
            return info

        async def read(session):
            pb = session.get_playback_info()
            status = int(pb.playback_status) if pb is not None else 0
            props = await session.try_get_media_properties_async()
            return {
                "playing": status == 4,   # PLAYING
                "title": getattr(props, "title", "") or "",
                "artist": getattr(props, "artist", "") or "",
                "app": session.source_app_user_model_id or "",
            }

        got = self._session_call(read)
        if got:
            info.update(got)
        return info

    def control(self, action):
        action = (action or "").strip().lower()
        if action not in ("playpause", "play", "pause", "next", "prev"):
            return {"ok": False, "error": "未知操作：%s" % action}
        with self._lock:
            if self._mgr_cls is not None:
                ok = self._session_call(lambda s: self._act(s, action))
                if ok:
                    return {"ok": True, "method": "smtc", "action": action}
            try:
                ok = _send_media_key("playpause" if action in ("play", "pause") else action)
            except Exception as e:
                _log("媒体控制失败（%s）: %s" % (action, e))
                return {"ok": False, "error": str(e), "action": action}
            if not ok:
                return {"ok": False, "action": action,
                        "error": "媒体键未能发送，可能被系统或安全软件拦截"}
            return {"ok": True, "method": "key", "action": action}

    @staticmethod
    async def _act(session, action):
        if action == "next":
            return await session.try_skip_next_async()
        if action == "prev":
            return await session.try_skip_previous_async()
        if action == "play":
            return await session.try_play_async()
        if action == "pause":
            return await session.try_pause_async()
        return await session.try_toggle_play_pause_async()


_ERR_TITLES = {
    403: ("无法访问", "请在运行本软件的设备上打开。"),
}
# 错误页只留一句人话：不出现状态码、路径、按钮，看起来像软件自己的提示，而不是一张网页。
_ERR_CSS = """
:root{color-scheme:dark light}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:32px;
  font:15px/1.9 "Segoe UI","Microsoft YaHei UI",system-ui,sans-serif;color:#dfe4f2;text-align:center;
  background:#0b0e1c;background-image:radial-gradient(120% 90% at 50% 0%,#1a2040 0%,#0b0e1c 62%,#07080f 100%);
  -webkit-user-select:none;user-select:none}
h1{margin:0 0 10px;font-size:20px;font-weight:600;letter-spacing:.02em}
p{margin:0;color:#9aa3bd}
@media (prefers-color-scheme:light){
  body{color:#1b2338;background:#eef2fa;
    background-image:radial-gradient(120% 90% at 50% 0%,#fbfdff 0%,#e9eff9 62%,#dfe7f5 100%)}
  p{color:#5a6684}
}
"""


def error_page_html(code, path=""):
    """自绘错误页（仅网页路径）：给人看的一句话提示，细节只进日志。"""
    title, desc = _ERR_TITLES.get(code, ("暂时打不开", "请关闭本软件后重新打开。"))
    return (
        "<!doctype html><html lang=\"zh-CN\"><head><meta charset=\"utf-8\">"
        "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">"
        "<title>律动</title><style>%s</style></head><body>"
        "<div><h1>%s</h1><p>%s</p></div>"
        "</body></html>"
    ) % (_ERR_CSS, title, desc)


_miss_log = {"start": 0.0, "count": 0}


def _log_miss(code, path, ua):
    """静态资源没命中写一行日志（每分钟最多 20 条），404 才有据可查。"""
    if path.endswith("favicon.ico"):
        return
    now = time.time()
    if now - _miss_log["start"] > 60:
        _miss_log["start"] = now
        _miss_log["count"] = 0
    _miss_log["count"] += 1
    if _miss_log["count"] > 20:
        return
    clean = path.split("?")[0]
    extra = ""
    if clean.startswith("/" + WEBAPP_DIR):
        # 网页路径 404 时把「目录还在不在」一起记下来：
        # 还在＝请求路径写错；不在＝解包目录被清理工具删了（只能重启或重新解压）
        folder = APP_DIR / WEBAPP_DIR
        extra = "（网页目录%s）" % ("存在" if folder.is_dir() else "已不存在")
    _log("网页未命中 %s：%s%s（%s）" % (code, clean, extra, (ua or "-")[:60]))


class _QuietHandler(SimpleHTTPRequestHandler):
    """提供 webapp/ 下的静态文件，并暴露媒体控制与模式接口；静音默认访问日志。"""
    media = None   # 由 start_web_server 注入

    def log_message(self, fmt, *args):
        pass

    def send_error(self, code, message=None, explain=None):
        """接口路径维持 JSON，网页路径一律换成本程序自绘的错误页。"""
        if str(self.path or "").startswith("/api/"):
            return super().send_error(code, message, explain)
        try:
            _log_miss(code, str(self.path or ""), self.headers.get("User-Agent"))
        except Exception:
            pass
        try:
            body = error_page_html(code, self.path).encode("utf-8")
        except Exception:
            return super().send_error(code, message, explain)
        try:
            self.send_response(code)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            if self.command != "HEAD":
                self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError, OSError):
            pass

    def end_headers(self):
        # 静态文件同样禁缓存：改完 index.css / index.js 刷新即生效
        if not self.path.startswith("/api/"):
            self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def _send_json(self, code, payload):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        # 允许直接用 file:// 打开页面时跨端口调用（局域网内的本地服务）
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        if self.path.startswith("/api/"):
            self.send_response(204)
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Content-Type")
            self.send_header("Content-Length", "0")
            self.end_headers()
            return
        self.send_error(404)

    def do_GET(self):
        path = self.path.split("?", 1)[0]
        if path == "/api/status":
            self._send_json(200, build_status())
            return
        if path == "/api/media/state":
            if self.media is None:
                self._send_json(503, {"ok": False, "error": "媒体控制未初始化"})
            else:
                self._send_json(200, self.media.state())
            return
        if path == "/api/themes":
            self._send_json(200, list_themes())
            return
        if path == "/api/autolaunch":
            cfg = load_autolaunch()
            cfg["watcherOnline"] = (time.time() - cfg["watcherBeat"] < AUTOLAUNCH_BEAT_SEC)
            self._send_json(200, {"ok": True, "config": cfg, "running": sorted(process_names())})
            return
        if path.startswith("/api/"):
            self._send_json(404, {"ok": False, "error": "unknown api"})
            return
        # 根路径 / 旧地址跳转到前端目录（用重定向而不是内部改写，
        # 这样页面里的 index.css / index.js 相对路径才能正确解析）
        if path in ("/", "/index.html", "/webui.html"):
            query = self.path[len(path):]      # 带上 ?mode= / ?port= 等参数，重定向不能丢
            self.send_response(302)
            self.send_header("Location", "/" + WEBAPP_DIR + "/" + query)
            self.send_header("Content-Length", "0")
            self.end_headers()
            return
        return super().do_GET()

    def do_POST(self):
        path = self.path.split("?", 1)[0]
        if path == "/api/quit":
            self._handle_quit()
            return
        if path == "/api/mode":
            self._handle_mode()
            return
        if path == "/api/themes":
            self._handle_theme_write()
            return
        if path == "/api/autolaunch":
            self._handle_autolaunch()
            return
        if path == "/api/autolaunch/test":
            self._handle_autolaunch_test()
            return
        if not path.startswith("/api/media/"):
            self._send_json(404, {"ok": False, "error": "unknown api"})
            return
        action = path[len("/api/media/"):]
        if self.media is None:
            self._send_json(503, {"ok": False, "error": "媒体控制未初始化"})
            return
        try:
            payload = self.media.control(action)
        except Exception as e:
            self._send_json(500, {"ok": False, "error": str(e)})
            return
        self._send_json(200 if payload.get("ok") else 400, payload)

    def do_DELETE(self):
        path = self.path.split("?", 1)[0]
        if path != "/api/themes":
            self._send_json(404, {"ok": False, "error": "unknown api"})
            return
        name = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query).get("file", [""])[0]
        target = theme_target(name)
        if target is None:
            self._send_json(400, {"ok": False, "error": "文件名不合法（只接受 .mwtheme / .json）"})
            return
        if not target.exists():
            self._send_json(404, {"ok": False, "error": "文件不存在：%s" % target.name})
            return
        try:
            target.unlink()
        except OSError as e:
            self._send_json(500, {"ok": False, "error": str(e)})
            return
        _log("卸载主题：%s" % target.name)
        self._send_json(200, {"ok": True, "file": target.name})

    def _handle_theme_write(self):
        """导入/另存主题：请求体就是主题 JSON 原文，文件名走 ?file=，一律落到 customizes/。"""
        name = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query).get("file", [""])[0]
        target = theme_target(name)
        if target is None:
            self._send_json(400, {"ok": False, "error": "文件名不合法（只接受 .mwtheme / .json）"})
            return
        try:
            length = int(self.headers.get("Content-Length") or 0)
            if length <= 0 or length > 4 * 1024 * 1024:
                raise ValueError("内容为空或超过 4MB")
            text = self.rfile.read(length).decode("utf-8")
            json.loads(text)          # 坏 JSON 不落盘，免得把主题库搞脏
        except Exception as e:
            self._send_json(400, {"ok": False, "error": "主题文件不合法：%s" % e})
            return
        try:
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(text, encoding="utf-8")
        except OSError as e:
            self._send_json(500, {"ok": False, "error": str(e)})
            return
        _log("写入主题：%s" % target.name)
        self._send_json(200, {"ok": True, "file": target.name})

    def _handle_autolaunch(self):
        """网页保存联动配置：只接受本机请求，避免局域网改到开机自启项。"""
        host = (self.client_address or ("",))[0]
        if host not in ("127.0.0.1", "::1", "::ffff:127.0.0.1"):
            self._send_json(403, {"ok": False, "error": "仅允许本机修改"})
            return
        try:
            length = int(self.headers.get("Content-Length") or 0)
            patch = json.loads(self.rfile.read(length).decode("utf-8")) if length > 0 else {}
            if not isinstance(patch, dict):
                raise ValueError("请求体必须是 JSON 对象")
        except Exception as e:
            self._send_json(400, {"ok": False, "error": "配置不合法：%s" % e})
            return
        old = load_autolaunch()
        cfg = load_autolaunch()
        for k in ("enabled", "startWithWindows"):
            if k in patch:
                cfg[k] = bool(patch[k])
        if "cooldownSec" in patch:
            try:
                cfg["cooldownSec"] = max(0, min(600, int(patch["cooldownSec"])))
            except Exception:
                pass
        if "processes" in patch:
            cfg["processes"] = normalize_processes(patch["processes"])
        cfg["trigger"] = "show-widget"   # 只显示浮窗，不打扰用户
        save_autolaunch(cfg)
        run_ok, run_err = sync_autolaunch_run_key(cfg)
        # 守护不在线就补拉一次：不能只看「首次开启」，否则守护启动失败后
        # 用户再保存任何配置都永远不会重试（old.enabled 已经是 true）。
        now = time.time()
        if not cfg["enabled"]:
            # 关闭联动 = 不需要守护常驻，立刻收掉（不等宽限期），退出程序后不留后台进程。
            _stop_guard("关闭联动")
            cfg = load_autolaunch()
            now = time.time()
        elif (now - cfg["watcherBeat"] >= AUTOLAUNCH_BEAT_SEC
                and now - cfg["watcherStartAt"] >= 10):
            cfg["watcherStartAt"] = now
            save_autolaunch(cfg)      # 先把节流标记落盘，再拉起，避免并发重复
            _spawn_app("--watch")
        cfg["watcherOnline"] = (time.time() - cfg["watcherBeat"] < AUTOLAUNCH_BEAT_SEC)
        self._send_json(200, {"ok": True, "config": cfg, "runKey": run_ok, "runKeyError": run_err})

    def _handle_autolaunch_test(self):
        """「立即测试一次」：只接受本机请求，按现有配置触发（不改 enabled）。"""
        host = (self.client_address or ("",))[0]
        if host not in ("127.0.0.1", "::1", "::ffff:127.0.0.1"):
            self._send_json(403, {"ok": False, "error": "仅允许本机测试"})
            return
        cfg = load_autolaunch()
        trigger_autolaunch(cfg, "手动测试")
        cfg["watcherOnline"] = (time.time() - cfg["watcherBeat"] < AUTOLAUNCH_BEAT_SEC)
        self._send_json(200, {"ok": True, "config": cfg})

    def _handle_quit(self):
        """托盘「退出」用：只接受本机请求，置标志后由 pump 正常收尾退出。"""
        host = (self.client_address or ("",))[0]
        if host not in ("127.0.0.1", "::1"):
            self._send_json(403, {"ok": False, "error": "仅允许本机退出"})
            return
        RUNTIME["quit"] = True
        _log("收到退出请求，正在关闭服务")
        self._send_json(200, {"ok": True})

    def _handle_mode(self):
        """切换模式。capture 缺省时由模式推导：默认/服务需要采集，接收/关闭不需要。"""
        try:
            length = int(self.headers.get("Content-Length") or 0)
            raw = self.rfile.read(length) if length > 0 else b"{}"
            data = json.loads(raw.decode("utf-8") or "{}")
            if not isinstance(data, dict):
                data = {}
        except Exception:
            data = {}
        mode = str(data.get("mode") or "").strip().lower()
        perf = str(data.get("perf") or "").strip().lower()
        if perf and perf not in PERF_TIERS:
            self._send_json(400, {"ok": False, "error": "未知性能档：%s" % perf})
            return
        legacy = data.get("legacy")
        if isinstance(legacy, bool) and legacy != bool(RUNTIME.get("legacy")):
            # 经典模式：跳过全部推送节流，等价于「性能档」改造之前
            RUNTIME["legacy"] = legacy
            _perf_last[0] = 0.0
            _push_seen[0] = 0
            _log("经典推送模式：%s" % ("开（不限速）" if legacy else "关"))
        if perf:
            changed_perf = RUNTIME.get("perf") != perf
            RUNTIME["perf"] = perf
            _perf_last[0] = 0.0            # 重置节流时间戳，切档立即生效
            if changed_perf:
                _log("性能档：%s（推送上限 %s）" % (
                    PERF_TIERS[perf]["label"],
                    "%d fps" % PERF_TIERS[perf]["max_fps"] if PERF_TIERS[perf]["max_fps"] else "不限"))
        # 允许单独改性能档 / 经典开关（不带 mode）：前端只想改这两个字段
        if not mode and (perf or isinstance(legacy, bool)):
            self._send_json(200, build_status())
            return
        if mode not in ("local", "server", "receiver", "off"):
            self._send_json(400, {"ok": False, "error": "未知模式：%s" % (mode or "(空)")})
            return
        capture = data.get("capture")
        if not isinstance(capture, bool):
            capture = mode in ("local", "server")
        changed = (RUNTIME.get("mode") != mode) or (capture_enabled() != capture)
        RUNTIME["mode"] = mode
        RUNTIME["capture"] = capture
        if changed:
            _log("模式切换：%s（采集%s）" % (mode, "开启" if capture else "已停止"))
        self._send_json(200, build_status())


def start_web_server(directory, port, host="0.0.0.0", media=None):
    """在后台线程启动网页 + 媒体控制服务，返回 http.server 实例（供 main 持有）。"""
    _QuietHandler.media = media
    handler = lambda *a, **kw: _QuietHandler(*a, directory=str(directory), **kw)
    server = ThreadingHTTPServer((host, port), handler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server


def list_devices():
    try:
        import pyaudiowpatch as pa
    except ImportError:
        _log("缺少 pyaudiowpatch，请先运行：pip install -r requirements.txt")
        return
    with pa.PyAudio() as p:
        found = False
        for d in p.get_loopback_device_info_generator():
            found = True
            _log("[%s] %s | %s ch | %s Hz" % (
                d["index"], d["name"], d["maxInputChannels"], d["defaultSampleRate"]))
        if not found:
            _log("没有找到 WASAPI Loopback 设备，请检查声卡驱动。")


def open_capture(device_index=None):
    """打开指定（或默认）扬声器的 loopback 录制流。"""
    import pyaudiowpatch as pa

    p = pa.PyAudio()
    try:
        if device_index is not None:
            dev = p.get_device_info_by_index(device_index)
            if not dev.get("isLoopbackDevice"):
                raise RuntimeError("设备 %s 不是 Loopback 设备，请用 --list-devices 查看" % device_index)
        else:
            dev = p.get_default_wasapi_loopback()
        if not dev:
            for d in p.get_loopback_device_info_generator():
                dev = d
                break
        if not dev:
            raise RuntimeError("没有找到系统音频 Loopback 设备")

        channels = int(dev["maxInputChannels"])
        rate = int(dev["defaultSampleRate"])
        index = int(dev["index"])
        last_error = None
        for fmt in (pa.paFloat32, pa.paInt16):
            try:
                stream = p.open(
                    format=fmt,
                    channels=channels,
                    rate=rate,
                    input=True,
                    input_device_index=index,
                    frames_per_buffer=CHUNK,
                )
                _log("正在监听: %s (%d Hz, %d 声道)" % (dev["name"], rate, channels))
                return p, stream, fmt, pa, channels, rate
            except Exception as e:
                last_error = e
        raise last_error
    except Exception:
        p.terminate()
        raise


async def pump(clients, demo, device_index=None):
    import numpy as np

    loop = asyncio.get_running_loop()
    window_buf = np.zeros(WINDOW, dtype=np.float32)

    if demo:
        _log("演示模式：使用模拟音频数据（未监听真实系统声音）")
        RUNTIME["device"] = "演示数据"
        t0 = time.time()
        while True:
            if RUNTIME.get("quit"):
                return
            if not capture_enabled():
                await asyncio.sleep(0.08)
                continue
            t = time.time() - t0
            n = WINDOW
            tt = np.linspace(t, t + 0.05, n, endpoint=False)
            sig = (0.34 * np.sin(2 * np.pi * 110 * tt)
                   + 0.22 * np.sin(2 * np.pi * 330 * tt) * (0.5 + 0.5 * np.sin(2 * np.pi * 2 * tt))
                   + 0.10 * np.sin(2 * np.pi * 1500 * tt))
            sig *= 0.6 + 0.4 * np.sin(2 * np.pi * 2 * tt) ** 8
            gate = perf_gate()
            perf_tick(gate)
            if gate:
                # 演示信号幅度固定，不做 AGC，否则会把模拟波形也拉到目标电平
                await broadcast(clients, analyze(sig.astype(np.float32), 48000, agc=False))
            await asyncio.sleep(0.002)
        return

    p = stream = None
    fmt = pa = None
    channels, rate = 1, 48000
    while True:
        if RUNTIME.get("quit"):
            break
        # 网页切到「关闭」或「接收远程」时停止采集：显式关闭流，真正放开设备与 CPU
        if not capture_enabled():
            if stream is not None:
                try:
                    stream.stop_stream()
                    stream.close()
                except Exception:
                    pass
                stream = None
            if p is not None:
                try:
                    p.terminate()
                except Exception:
                    pass
                p = None
                RUNTIME["device"] = ""
                _log("已停止监听系统音频（再次切到默认模式会自动恢复）")
            await asyncio.sleep(0.15)
            continue

        if stream is None:
            try:
                p, stream, fmt, pa, channels, rate = open_capture(device_index)
                RUNTIME["device"] = "loopback %d Hz / %d ch" % (rate, channels)
            except Exception as e:
                _log("音频采集失败: %s" % e)
                _log("可尝试: python server.py --list-devices 查看设备；或 --demo 先测试页面。")
                await asyncio.sleep(3)
                continue

        # 部分声卡在没有播放声音时不会填充 loopback 缓冲区，
        # 直接 read() 会一直阻塞；先查询可用帧数，没有数据就跳过。
        try:
            available = stream.get_read_available()
        except Exception:
            available = CHUNK
        if available < CHUNK:
            # 没有新数据时不要往窗口填静音：那会让分析窗口与真实音频错开，
            # 把瞬态"稀释"到静音里，表现为节拍漏拍。直接跳过即可。
            await asyncio.sleep(0.002)
            continue

        try:
            # 一次取走当前所有可用数据（上限 8 块，避免首帧积压卡住），
            # 保证分析窗口始终跟随真实音频时间，不会因为循环太快而丢块。
            read_n = min(available, CHUNK * 8)
            raw = await loop.run_in_executor(
                None, lambda: stream.read(read_n, exception_on_overflow=False))
            if fmt == pa.paFloat32:
                data = np.frombuffer(raw, dtype=np.float32)
            else:
                data = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
            if channels > 1:
                data = data.reshape(-1, channels).mean(axis=1)
            stride = perf_stride(rate)
            for off in range(0, len(data) - CHUNK + 1, CHUNK):
                window_buf[:-CHUNK] = window_buf[CHUNK:]
                window_buf[-CHUNK:] = data[off:off + CHUNK]
                seen = _push_seen[0]
                _push_seen[0] = seen + 1
                send = stride <= 1 or seen % stride == 0
                perf_tick(send)
                if not send:
                    continue        # 性能档限速：窗口照常前移，只是这帧不分析不推
                await broadcast(clients, analyze(window_buf, rate))
            await asyncio.sleep(0.002)
        except Exception as e:
            # 设备被切走/拔出时 read 会抛错：关掉流，下轮重新打开，不让整个服务退出
            _log("音频读取失败: %s（1 秒后重试）" % e)
            try:
                stream.stop_stream()
                stream.close()
            except Exception:
                pass
            stream = None
            await asyncio.sleep(1)


def _other_instances_running():
    """除自己之外还有没有本程序的进程在跑（启动器 / 守护）。查不出来就当作有，宁可不清理。"""
    if sys.platform != "win32":
        return False
    try:
        res = subprocess.run(["tasklist", "/FO", "CSV", "/NH"],
                             capture_output=True, timeout=10,
                             creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
        out = (res.stdout or b"").decode("mbcs", "replace")
    except Exception:
        return True
    me = str(os.getpid())
    names = {LAUNCHER_EXE_NAME.lower(), GUARD_EXE_NAME.lower(), "launcher.exe"}
    for line in out.splitlines():
        parts = line.split('","')
        if len(parts) < 2:
            continue
        name = parts[0].strip().strip('"').lower()
        pid = parts[1].strip().strip('"')
        if name in names and pid != me:
            return True
    return False


def cleanup_stale_runtime(max_age=300):
    """清理历史遗留的 PyInstaller 解包目录（%TEMP%\\_MEIxxxxxx）。

    onefile 版每次启动都要把 ~48MB 依赖解到 TEMP；正常退出 bootloader 会回收，
    但被强杀（挂件退出、任务管理器结束进程）就永远留在那儿，几十次之后就是几个 GB。
    这里在启动后台线程里清掉“不属于任何运行中实例”的旧目录。

    2026-12-01 修复联动触发后 import numpy 失败（numpy._core 找不到）：
    原判活方式「目录能 rename 就算没人用」在**另一个实例正在解压**时不可靠——
    解压的文件句柄是断续开关的，rename 可能在间隙成功，紧接着 rmtree 就把正在解压的
    numpy 二进制删掉，子进程 import numpy 即报 ModuleNotFoundError / FileNotFoundError。
    现在：① 守护完全不参与清理（旧包靠 --watch 识别，WaveGuard.exe 按映像名识别），
    它是常驻进程，启动瞬间最容易撞上联动拉起的实例解压；② 阈值从 90s 提到 300s，
    给慢盘解压 + 启动留足余量；③ rename 后延迟观察，若目录 mtime 仍在更新（说明还有进程在写）
    就放回去，绝不删正在使用的解包目录。
    """
    if not getattr(sys, "frozen", False):
        return
    # 守护常驻，不清理；否则会误删联动拉起的实例正在解压的 _MEI 目录。
    # 旧包守护靠 --watch 识别，独立的 WaveGuard.exe 则不带参数，按映像名判断。
    if "--watch" in sys.argv[1:]:
        return
    if Path(sys.executable).name.lower() == GUARD_EXE_NAME.lower():
        return
    # 还有别的本程序进程（启动器 / 守护）在跑时一律不清理：万一判活失效，
    # 删掉的会是活实例的网页目录——它当场变成「接口正常、页面全 404」，只能重启。
    if _other_instances_running():
        return
    own = os.path.abspath(getattr(sys, "_MEIPASS", "") or "")
    tmp = tempfile.gettempdir()
    now = time.time()
    moved = []   # [(probe, path)]
    for name in os.listdir(tmp):
        if not name.startswith("_MEI"):
            continue
        path = os.path.join(tmp, name)
        if not os.path.isdir(path) or os.path.abspath(path) == own:
            continue
        # 只清本程序的解包目录（带 webapp/index.html 签名），别人的 _MEI 一概不碰
        if not os.path.isfile(os.path.join(path, WEBAPP_DIR, "index.html")):
            continue
        try:
            if now - os.path.getmtime(path) < max_age:
                continue
            probe = path + ".stale"
            os.rename(path, probe)      # 被占用会抛 OSError，说明还有实例在用它
        except OSError:
            continue
        except Exception:
            continue
        moved.append((probe, path))
    if not moved:
        return
    # 延迟观察：解压中的目录在 rename 后仍可能被父进程继续写入（句柄指向同一 inode）。
    # 目录 mtime 若在这段时间有更新，说明还有进程在写，放回去，绝不删。
    time.sleep(1.5)
    freed = 0
    for probe, path in moved:
        try:
            active = os.path.getmtime(probe) > now + 1
        except OSError:
            active = True
        if active:
            try:
                if not os.path.exists(path):
                    os.rename(probe, path)
            except OSError:
                pass
            continue
        try:
            size = sum(f.stat().st_size for f in Path(probe).rglob("*") if f.is_file())
        except Exception:
            size = 0
        shutil.rmtree(probe, ignore_errors=True)
        freed += size
    if freed > 64 * 1024 * 1024:
        _log("已清理 %.1f GB 历史临时解包目录" % (freed / 1024.0 ** 3))


async def main():
    timer = enable_high_res_timer()
    parser = argparse.ArgumentParser(description="系统音频可视化数据服务")
    parser.add_argument("--demo", action="store_true", help="使用模拟数据，不采集真实系统音频")
    parser.add_argument("--port", type=int, default=DEFAULT_PORT, help="WebSocket 端口，默认 8765")
    parser.add_argument("--web-port", type=int, default=8080, help="网页 HTTP 端口，默认 8080")
    parser.add_argument("--local", action="store_true", help="仅允许本机访问（默认允许局域网）")
    parser.add_argument("--no-web", action="store_true", help="不启动内置网页服务（仅 WebSocket）")
    parser.add_argument("--list-devices", action="store_true", help="列出可用的 Loopback 设备")
    parser.add_argument("--device", type=int, default=None, help="指定 Loopback 设备序号（用 --list-devices 查看）")
    parser.add_argument("--no-open", action="store_true", help="已废弃：现在默认就不打开浏览器")
    parser.add_argument("--open", action="store_true", help="启动后自动打开浏览器（默认不打开）")
    parser.add_argument("--no-widget", action="store_true", help="不自动启动桌面挂件（挂件拉起服务时用）")
    parser.add_argument("--watch", action="store_true", help="联动开启守护：只轮询进程名单，不采集、不占端口")
    args = parser.parse_args()

    # 守护不依赖 websockets / numpy，也不占端口，必须在依赖检查之前返回
    if args.watch:
        watch_loop()
        return

    if args.list_devices:
        list_devices()
        return

    try:
        import websockets  # noqa: F401
        import numpy  # noqa: F401
    except ImportError:
        _log("缺少依赖，请先运行: pip install -r requirements.txt")
        return

    clients = {}
    bind_host = "127.0.0.1" if args.local else "0.0.0.0"
    lan = [] if args.local else lan_addresses()
    RUNTIME.update({
        "demo": bool(args.demo),
        "ws_port": args.port,
        "web_port": args.web_port,
        "lan": lan,
        "local_only": bool(args.local),
    })
    # 联动守护自愈：旧版本曾把 --watch 拆成字符写坏开机自启项，且守护拉起失败后不会重试。
    # 每次主程序启动时校正一次 Run 项；开启联动且守护不在线时补拉，关闭联动则收掉残留守护。
    try:
        _al = load_autolaunch()
        sync_autolaunch_run_key(_al)
        _now = time.time()
        if not _al["enabled"]:
            _stop_guard("联动未开启")
        elif (_now - _al["watcherBeat"] >= AUTOLAUNCH_BEAT_SEC
                and _now - _al["watcherStartAt"] >= 10):
            _al["watcherStartAt"] = _now
            save_autolaunch(_al)
            _spawn_app("--watch")
    except Exception:
        pass
    threading.Thread(target=_legacy_watcher_migrate, name="guard-migrate", daemon=True).start()
    threading.Thread(target=_bt_watch, name="bt-watch", daemon=True).start()

    async def handler(ws):
        queue = asyncio.Queue(maxsize=2)   # 只留最新两帧，慢客户端自然丢帧
        clients[ws] = queue
        RUNTIME["clients"] = len(clients)
        _log("浏览器已连接（当前 %d 个）" % len(clients))
        sender = asyncio.create_task(client_sender(ws, queue))
        try:
            async for _ in ws:
                pass
        except Exception:
            pass
        finally:
            clients.pop(ws, None)
            sender.cancel()
            RUNTIME["clients"] = len(clients)

    # 启动自检：网页文件在不在。缺了就是一片 404，日志里得留证据。
    page_file = APP_DIR / WEBAPP_DIR / "index.html"
    if not page_file.is_file():
        _log("警告：网页目录缺失（%s）——参数窗会显示错误页，重新打包或重装可恢复" % page_file)
    else:
        _log("网页目录：%s" % page_file.parent)

    web_server = None
    media_ctl = None
    if not args.no_web:
        # 8080 上已经有应答者时绝不重复 bind：Windows 的 SO_REUSEADDR 允许两个进程抢同一个端口，
        # 连接会随机落到其中一个，表现就是「有时正常、有时 404」。
        who = probe_web_port(args.web_port)
        if who != "closed":
            if who == "ours":
                _log("网页端口 %d 已有本程序的实例在运行，直接连它" % args.web_port)
            else:
                _log("网页端口 %d 被其他程序占用（无 /api/status），参数窗会显示错误页" % args.web_port)
            # 窗口化打包后没有控制台，用户看不到这条错误；把挂件叫起来连已有服务。
            if not args.no_widget:
                launch_widget()
            return
        try:
            media_ctl = MediaController()
            web_server = start_web_server(APP_DIR, args.web_port, bind_host, media_ctl)
        except OSError as e:
            _log("网页服务启动失败（端口 %d 被占用？）: %s" % (args.web_port, e))
            _log("可换端口: python server.py --web-port 8081")
            if not args.no_widget:
                launch_widget()
            return

    try:
        ws_server = await websockets.serve(handler, bind_host, args.port)
    except OSError as e:
        # 数据端口被占用：同样说明本机已有实例。窗口化打包没有控制台，
        # 不能让进程就这么静默崩掉 —— 记一笔日志，然后把挂件叫起来连已有服务。
        _log("数据端口 %d 被占用：%s" % (args.port, e))
        if web_server is not None:
            web_server.shutdown()
            web_server.server_close()
        if not args.no_widget:
            launch_widget()
        return

    try:
        async with ws_server:
            _log("服务已启动（数据端口 %d，网页端口 %d）" % (args.port, args.web_port))
            if web_server:
                _log("------------------------------------------------------------")
                _log("本机访问:   http://localhost:%d/" % args.web_port)
                if not args.local:
                    for ip in lan:
                        _log("局域网访问: http://%s:%d/" % (ip, args.web_port))
                    _log("提示: 其他设备需与本机在同一网络；若打不开请允许 Python 通过防火墙。")
                _log("------------------------------------------------------------")
            else:
                _log("数据服务: ws://%s:%d" % (bind_host, args.port))
            _log("页面顶部可选：默认模式 / 服务模式 / 接收模式 / 已关闭；托盘菜单可退出。")
            if media_ctl is not None:
                _log("媒体控制: %s" % (
                    "系统媒体会话（可显示当前曲目）" if media_ctl._mgr_cls is not None
                    else "媒体键（安装 winrt-Windows.Media.Control 可显示曲目）"))
            if args.open:
                try:
                    import webbrowser
                    webbrowser.open("http://localhost:%d/" % args.web_port)
                except Exception:
                    pass
            # 端口都监听好之后再拉挂件：挂件启动时会先探 8080，
            # 服务没起来它会自己再拉一个服务，形成两个实例。
            if not args.no_widget:
                launch_widget()
            try:
                await pump(clients, args.demo, args.device)
            except KeyboardInterrupt:
                pass
    finally:
        if web_server is not None:
            web_server.shutdown()
            web_server.server_close()
        if timer is not None:
            try: timer.timeEndPeriod(1)
            except Exception: pass
        # 退出时联动是关的：守护没必要驻留（开着则保留，等待下次被音乐软件唤起）。
        try:
            if not load_autolaunch().get("enabled"):
                _stop_guard("退出程序")
        except Exception:
            pass


if __name__ == "__main__":
    if getattr(sys, "frozen", False):
        try:
            import ctypes
            ctypes.windll.kernel32.SetConsoleTitleW("Music Waves - 系统音频可视化")
        except Exception:
            pass
        # 后台清理历史 _MEI 解包目录，别拖慢启动、也别影响采集
        threading.Thread(target=cleanup_stale_runtime, daemon=True).start()
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        pass
    finally:
        # 打包成 exe 双击运行时控制台窗口会随进程一起消失，出错（端口被占用等）就什么都看不到。
        # 只在真控制台里拦一下，管道/脚本调用（stdin 不是 tty）不受影响。
        if getattr(sys, "frozen", False) and sys.stdin and sys.stdin.isatty():
            try:
                input("\n服务已退出，按回车关闭窗口…")
            except Exception:
                pass
