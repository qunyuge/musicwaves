# -*- mode: python ; coding: utf-8 -*-
# 卸载程序专用轻量 exe：只跑 UnInstall.py，全是标准库，排除所有重依赖。
# 产物发布到 desktop/WaveData/UnInstall.exe。
a = Analysis(
    ['UnInstall.py'],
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
    name='UnInstall',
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
