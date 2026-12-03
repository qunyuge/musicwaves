#!/usr/bin/env bash
# 一键构建 APK：javac + d8 + aapt2 + apksigner，不需要 Gradle / Android Studio
#
#   bash build.sh          → dist/wave.apk      （包名 com.wave.viz，覆盖安装原版）
#   bash build.sh cmp      → dist/wave-cmp.apk  （包名 com.wave.viz.cmp，可与原版共存）
#
# 共存版只改应用 ID 与应用名，Java 代码与资源完全一致：
# aapt2 link --rename-manifest-package 只重写 manifest 的 package 属性，
# 组件名（com.wave.viz.MainActivity 等）保持绝对路径照旧指向真实类，R 也仍在 com.wave.viz。
set -e

cd "$(dirname "$0")"

VARIANT="${1:-main}"
case "$VARIANT" in
  main|"")
    PKG_RENAME=""
    OUT_NAME="wave.apk"
    APK_LABEL=""
    ;;
  cmp)
    PKG_RENAME="com.wave.viz.cmp"
    OUT_NAME="wave-cmp.apk"
    APK_LABEL="律动·新版"
    ;;
  *)
    echo "用法: bash build.sh [main|cmp]"
    exit 1
    ;;
esac

# SDK 定位：优先环境变量 ANDROID_SDK_ROOT，其次逐个探测常见路径。
# 项目会从别的电脑迁移过来，不要写死某个用户名。
if [ -n "$ANDROID_SDK_ROOT" ] && [ -d "$ANDROID_SDK_ROOT" ]; then
  SDK="$ANDROID_SDK_ROOT"
else
  SDK=""
  for cand in \
    "D:/idea/Android" \
    "$LOCALAPPDATA/Android/Sdk" \
    "$USERPROFILE/AppData/Local/Android/Sdk" \
    "C:/Users/LIUYANG/Android/Sdk"; do
    if [ -n "$cand" ] && [ -d "$cand/platforms/android-34" ]; then SDK="$cand"; break; fi
  done
  if [ -z "$SDK" ]; then
    echo "未找到 Android SDK（含 android-34）。请设置 ANDROID_SDK_ROOT 指向 SDK 根目录。"
    exit 1
  fi
fi
BT="$SDK/build-tools/34.0.0"
PLATFORM="$SDK/platforms/android-34/android.jar"
KS="debug.keystore"
echo "  SDK: $SDK"

for f in "$PLATFORM" "$BT/aapt2.exe" "$BT/d8.bat" "$BT/zipalign.exe" "$BT/apksigner.bat"; do
  [ -e "$f" ] || { echo "缺少构建组件: $f"; exit 1; }
done

rm -rf build
mkdir -p build/gen build/classes build/dex build/assets dist

echo "[1/6] 复制前端 webapp/ 与内置主题 src/WaveData/Themes/"
cp -r ../webapp build/assets/webapp
# 内置主题随 APK 打进 assets/themes/（只读）；导入的写外部私有目录 Themes/customizes/
mkdir -p build/assets/themes build/assets/themes/customizes
# aapt2（Windows 版）打不开非 ASCII 路径，中文名主题会报
#   "build\assets\themes\Ԥ������-...mwtheme: error: failed to open file."
# 所以 assets 里一律用主题文件自己的 id 当文件名（ASCII）；显示名仍取文件内的 name，
# 前端本来就用 theme.name 渲染候选项，因此用户看到的中文不受影响。
if [ -d ../src/WaveData/Themes ]; then
  python - <<'PY'
import json, os, shutil
src = os.path.abspath(os.path.join("..", "src", "WaveData", "Themes"))
dst = os.path.abspath(os.path.join("build", "assets", "themes"))
used, made, n = set(), [], 0
for fn in sorted(os.listdir(src)):
    if fn == "index.json" or not fn.lower().endswith((".mwtheme", ".json")):
        continue
    path = os.path.join(src, fn)
    if not os.path.isfile(path):
        continue
    try:
        with open(path, encoding="utf-8") as fh:
            theme = json.load(fh)
    except Exception as exc:
        print("  跳过（无法解析）", fn, exc)
        continue
    slug = "".join(c for c in str(theme.get("id") or "") if (c.isascii() and c.isalnum()) or c in "-_")[:40]
    if not slug:
        slug = "theme-%02d" % n
    base, k = slug, 2
    while slug in used:
        slug = "%s-%d" % (base, k); k += 1
    used.add(slug)
    shutil.copy2(path, os.path.join(dst, slug + ".mwtheme"))
    made.append(slug + ".mwtheme")
    print("  %s -> %s.mwtheme" % (fn, slug))
    n += 1
if not n:
    print("  （没有找到内置主题）")
# 静态清单：LocalServer 优先按它枚举内置主题（不依赖 AssetManager.list，部分 ROM 对压缩 assets 返回空），
# 前端 loadStaticThemes() 在 /api/themes 挂掉时也有一条兜底路径。
with open(os.path.join(dst, "index.json"), "w", encoding="utf-8") as fh:
    json.dump({"format": "musicwave-theme-index/v1", "files": made}, fh, ensure_ascii=False, indent=2)
    fh.write("\n")

# customizes/ 也随 APK 预置；同样按主题 id 转 ASCII 文件名，避免 aapt2 打不开中文路径。
src_custom = os.path.join(src, "customizes")
dst_custom = os.path.join(dst, "customizes")
if os.path.isdir(src_custom):
    os.makedirs(dst_custom, exist_ok=True)
    used_c, made_c, k = set(), [], 0
    for fn in sorted(os.listdir(src_custom)):
        path = os.path.join(src_custom, fn)
        if fn == "index.json" or not os.path.isfile(path) or not fn.lower().endswith((".mwtheme", ".json")):
            continue
        try:
            with open(path, encoding="utf-8") as fh:
                theme = json.load(fh)
        except Exception as exc:
            print("  跳过（无法解析）customizes/" + fn, exc)
            continue
        slug = "".join(c for c in str(theme.get("id") or "") if (c.isascii() and c.isalnum()) or c in "-_")[:40]
        if not slug:
            slug = "custom-%02d" % k
        base, n2 = slug, 2
        while slug in used_c:
            slug = "%s-%d" % (base, n2); n2 += 1
        used_c.add(slug)
        shutil.copy2(path, os.path.join(dst_custom, slug + ".mwtheme"))
        made_c.append(slug + ".mwtheme")
        print("  customizes/%s -> customizes/%s.mwtheme" % (fn, slug))
        k += 1
    with open(os.path.join(dst_custom, "index.json"), "w", encoding="utf-8") as fh:
        json.dump({"format": "musicwave-theme-index/v1", "files": made_c}, fh, ensure_ascii=False, indent=2)
        fh.write("\n")
PY
fi
echo "  内置主题: $(find build/assets/themes -type f | wc -l) 个"

# 共存版：改应用名，桌面上的图标才分得清哪个是哪个
RES_DIR="res"
if [ -n "$APK_LABEL" ]; then
  cp -r res build/res
  python - "$APK_LABEL" <<'PY'
import os, sys
label = sys.argv[1]
p = os.path.join("build", "res", "values", "strings.xml")
s = open(p, encoding="utf-8").read()
s = s.replace(">律动<", ">" + label + "<")
open(p, "w", encoding="utf-8").write(s)
print("  应用名 ->", label)
PY
  RES_DIR="build/res"
fi

echo "[2/6] aapt2 编译资源"
"$BT/aapt2" compile --dir "$RES_DIR" -o build/res.zip
RENAME_ARGS=()
[ -n "$PKG_RENAME" ] && RENAME_ARGS=(--rename-manifest-package "$PKG_RENAME")
"$BT/aapt2" link \
  -o build/base.apk \
  -I "$PLATFORM" \
  --manifest AndroidManifest.xml \
  -R build/res.zip \
  --java build/gen \
  --min-sdk-version 29 --target-sdk-version 34 \
  "${RENAME_ARGS[@]}" \
  -A build/assets \
  --auto-add-overlay

echo "[3/6] javac 编译 Java"
find java build/gen -name "*.java" > build/sources.txt
# 注意：javac 17 不允许 --boot-class-path 配 target 11，所以用 Java 8 目标（d8 同样接受）
if ! javac -encoding UTF-8 -source 8 -target 8 -nowarn \
  -bootclasspath "$PLATFORM" \
  -d build/classes \
  @build/sources.txt; then
  echo "javac 编译失败"
  exit 1
fi

echo "[4/6] d8 转 dex"
CLASSES=$(find build/classes -name "*.class" | tr '\n' ' ')
# shellcheck disable=SC2086
"$BT/d8.bat" --lib "$PLATFORM" --min-api 29 --output build/dex $CLASSES

echo "[5/6] 打包 dex 进 APK"
python - <<'PY'
import os, zipfile
# 不用 bash 的 $(pwd)：MSYS 下它会给出 /c/... 形式，Windows 版 python 解析不了。
# python 进程继承的是真实 Windows 工作目录，用 getcwd() 最稳。
root = os.getcwd()
src = os.path.join(root, "build", "base.apk")
dst = os.path.join(root, "build", "app-unsigned.apk")
dex = os.path.join(root, "build", "dex", "classes.dex")
# 重新打包而不是追加：保持每个条目的压缩方式（resources.arsc 必须 store），
# 避免 "header mismatch" —— 追加方式写出的条目本地头和中央目录不一致。
with zipfile.ZipFile(src) as zin, zipfile.ZipFile(dst, "w") as zout:
    for item in zin.infolist():
        zout.writestr(item, zin.read(item.filename))
    zout.write(dex, "classes.dex", compress_type=zipfile.ZIP_DEFLATED)
print("  classes.dex 已加入")
PY

echo "[6/6] 对齐 + 签名"
"$BT/zipalign" -f -p 4 build/app-unsigned.apk build/app-aligned.apk
if [ ! -f "$KS" ]; then
  keytool -genkeypair -keystore "$KS" -storepass android -keypass android \
    -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 10000 \
    -dname "CN=Android Debug,O=Android,C=US" >/dev/null 2>&1
  echo "  已生成 debug.keystore"
fi
"$BT/apksigner.bat" sign \
  --ks "$KS" --ks-pass pass:android --key-pass pass:android \
  --out "dist/$OUT_NAME" build/app-aligned.apk
"$BT/apksigner.bat" verify --print-certs "dist/$OUT_NAME" | head -4

PKG=$("$BT/aapt2" dump packagename "dist/$OUT_NAME")
SIZE=$(du -h "dist/$OUT_NAME" | cut -f1)
echo
echo "OK  ->  android/dist/$OUT_NAME  ($SIZE, 包名 $PKG)"
if [ "$VARIANT" = "cmp" ]; then
  echo "与原版共存安装: adb install android/dist/$OUT_NAME"
else
  echo "覆盖安装: adb install -r android/dist/$OUT_NAME"
fi
