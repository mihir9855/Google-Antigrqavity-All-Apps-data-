#!/usr/bin/env bash
set -euo pipefail

APP_DIR="$(cd "$(dirname "$0")" && pwd)"
WEB_DIR="$(cd "$APP_DIR/.." && pwd)"
OUT_APK="${1:-$APP_DIR/Dayflow.apk}"
VERSION_CODE="${DAYFLOW_VERSION_CODE:-1}"
VERSION_NAME="${DAYFLOW_VERSION_NAME:-2.0.1}"

ANDROID_SDK="${ANDROID_HOME:-/opt/android-sdk}"
BUILD_TOOLS="${ANDROID_SDK}/build-tools/35.0.0"
PLATFORM_JAR="${ANDROID_SDK}/platforms/android-35/android.jar"

if [[ ! -f "$PLATFORM_JAR" ]]; then
  PLATFORM_JAR="$(ls -1 "${ANDROID_SDK}"/platforms/android-*/android.jar | tail -n 1)"
fi
if [[ ! -x "$BUILD_TOOLS/aapt2" ]]; then
  BUILD_TOOLS="$(ls -1d "${ANDROID_SDK}"/build-tools/* | tail -n 1)"
fi

echo "Using ANDROID_SDK=$ANDROID_SDK"
echo "Using BUILD_TOOLS=$BUILD_TOOLS"
echo "Using PLATFORM_JAR=$PLATFORM_JAR"
echo "Building Dayflow v${VERSION_NAME} (code ${VERSION_CODE})"

BUILD_DIR="$APP_DIR/build"
rm -rf "$BUILD_DIR"
mkdir -p "$BUILD_DIR/compiled_res" "$BUILD_DIR/gen" "$BUILD_DIR/classes" "$BUILD_DIR/dex" "$BUILD_DIR/assets/www"

# Copy web assets (strip external manifest/sw links so offline file:// works cleanly)
cp "$WEB_DIR/index.html" "$WEB_DIR/styles.css" "$WEB_DIR/app.js" "$WEB_DIR/icon.svg" "$BUILD_DIR/assets/www/"
sed -i '/rel="manifest"/d' "$BUILD_DIR/assets/www/index.html"

# Patch manifest version for this build
sed -e "s/android:versionCode=\"[0-9]*\"/android:versionCode=\"${VERSION_CODE}\"/" \
    -e "s/android:versionName=\"[^\"]*\"/android:versionName=\"${VERSION_NAME}\"/" \
    "$APP_DIR/AndroidManifest.xml" > "$BUILD_DIR/AndroidManifest.xml"

# 1. Compile resources with aapt2
"$BUILD_TOOLS/aapt2" compile --dir "$APP_DIR/res" -o "$BUILD_DIR/compiled_res/res.zip"

# 2. Link resources + generate R.java + base APK with assets
"$BUILD_TOOLS/aapt2" link \
  -o "$BUILD_DIR/base.apk" \
  -I "$PLATFORM_JAR" \
  --manifest "$BUILD_DIR/AndroidManifest.xml" \
  --java "$BUILD_DIR/gen" \
  -A "$BUILD_DIR/assets" \
  --auto-add-overlay \
  "$BUILD_DIR/compiled_res/res.zip"

# 3. Compile Java sources
javac --release 11 \
  -classpath "$PLATFORM_JAR" \
  -d "$BUILD_DIR/classes" \
  "$BUILD_DIR/gen/com/mihir/dayflow/R.java" \
  "$APP_DIR/src/com/mihir/dayflow/ApkFileProvider.java" \
  "$APP_DIR/src/com/mihir/dayflow/DayflowWidgetProvider.java" \
  "$APP_DIR/src/com/mihir/dayflow/ReminderReceiver.java" \
  "$APP_DIR/src/com/mihir/dayflow/MainActivity.java"

# 4. Dex bytecode with d8
CLASS_FILES=()
while IFS= read -r -d '' f; do CLASS_FILES+=("$f"); done < <(find "$BUILD_DIR/classes" -name '*.class' -print0)
"$BUILD_TOOLS/d8" --lib "$PLATFORM_JAR" --min-api 24 --output "$BUILD_DIR/dex" "${CLASS_FILES[@]}"

# 5. Add classes.dex to base.apk
(cd "$BUILD_DIR/dex" && zip -q "$BUILD_DIR/base.apk" classes.dex)

# 6. Align APK
"$BUILD_TOOLS/zipalign" -f 4 "$BUILD_DIR/base.apk" "$BUILD_DIR/aligned.apk"

# 7. Ensure persistent signing keystore exists (so future updates upgrade cleanly!)
KEYSTORE="$APP_DIR/dayflow-debug.keystore"
if [[ ! -f "$KEYSTORE" ]]; then
  keytool -genkeypair -v \
    -keystore "$KEYSTORE" \
    -storetype PKCS12 \
    -storepass dayflow123 \
    -keypass dayflow123 \
    -alias dayflow \
    -keyalg RSA \
    -keysize 2048 \
    -validity 10000 \
    -dname "CN=Dayflow, OU=Personal, O=Mihir, L=India, C=IN"
fi

# 8. Sign APK (v1 + v2 + v3 schemes)
"$BUILD_TOOLS/apksigner" sign \
  --ks "$KEYSTORE" \
  --ks-pass pass:dayflow123 \
  --ks-key-alias dayflow \
  --key-pass pass:dayflow123 \
  --out "$OUT_APK" \
  "$BUILD_DIR/aligned.apk"

"$BUILD_TOOLS/apksigner" verify --print-certs "$OUT_APK"
ls -lh "$OUT_APK"
echo "DONE: $OUT_APK"
