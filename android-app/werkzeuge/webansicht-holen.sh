#!/bin/bash
# Holt die WebView samt ihrer Bibliothek aus einem laufenden Emulator (Android 13) nach webview/, für den Test mit Android 10 bis 12
set -x
mkdir -p webview
adb root; sleep 3; adb wait-for-device
adb shell dumpsys package com.google.android.webview | grep -E "versionName|codePath|usesStaticLib|usesLibraryFiles|trichrome" | head -20
W=$(adb shell pm path com.google.android.webview | head -1 | tr -d '\r' | sed 's/^package://')
adb pull "$W" webview/2-webview.apk
B=$(adb shell dumpsys package com.google.android.webview | tr -d '\r' | grep -oE "/[^ ,]*[Tt]richrome[^ ,]*\.apk" | grep -iv webview | sort -u | head -1)
[ -n "$B" ] || B=$(adb shell "find /data/app /product/app /system/app -iname '*.apk' -path '*richrome*ibrary*'" | tr -d '\r' | head -1)
[ -n "$B" ] && adb pull "$B" webview/1-bibliothek.apk
ls -la webview
