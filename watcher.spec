# -*- mode: python ; coding: utf-8 -*-
# 联动守护专用轻量 exe：只跑 watcher.py → server.watch_loop()。
# 守护路径只依赖标准库，显式排除所有重依赖，产物约几 MB、解包快，
# 也不再与 WaveLauncher.exe 共用 _MEI 解包目录，彻底避开 numpy 被误删的问题。
# 产物发布到 desktop/WaveData/（与 WaveWidget/ 同层），zip 里是 MusicWaves/WaveData/WaveGuard.exe。
a = Analysis(
    ['watcher.py'],
    pathex=[],
    binaries=[],
    datas=[],
    hiddenimports=[],
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=['numpy', 'websockets', 'comtypes', 'pycaw', 'soundcard',
              'matplotlib', 'PIL', 'tkinter', 'winrt'],
    noarchive=False,
    optimize=0,
)
pyz = PYZ(a.pure)

exe = EXE(
    pyz,
    a.scripts,
    a.binaries,
    a.datas,
    [],
    name='WaveGuard',
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=True,
    upx_exclude=[],
    runtime_tmpdir=None,
    console=False,
    disable_windowed_traceback=False,
    argv_emulation=False,
    target_arch=None,
    codesign_identity=None,
    entitlements_file=None,
    icon=['assets/app.ico'],
)
