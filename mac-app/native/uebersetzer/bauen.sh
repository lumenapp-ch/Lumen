#!/usr/bin/env bash
# Baut «Lumen Uebersetzer Helper.app» (Apple Silicon + Intel in einer Datei). Braucht einen Mac mit Xcode.
# Aufruf: bauen.sh <Zielordner>   → <Zielordner>/Lumen Uebersetzer Helper.app
set -euo pipefail
HIER="$(cd "$(dirname "$0")" && pwd)"
ZIEL="${1:?Zielordner fehlt}"
APP="$ZIEL/Lumen Uebersetzer Helper.app"
rm -rf "$APP"; mkdir -p "$APP/Contents/MacOS"
cp "$HIER/Info.plist" "$APP/Contents/Info.plist"
T="$(mktemp -d)"
for A in arm64 x86_64; do
  # Translation erst ab macOS 15: schwach verlinkt, damit ältere Macs eine klare Meldung bekommen statt eines Absturzes
  xcrun swiftc -O -target "$A-apple-macos12.0" -Xlinker -weak_framework -Xlinker Translation \
    -o "$T/helfer-$A" "$HIER/main.swift"
done
lipo -create -output "$APP/Contents/MacOS/Lumen Uebersetzer Helper" "$T/helfer-arm64" "$T/helfer-x86_64"
rm -rf "$T"
echo "Gebaut: $APP"
