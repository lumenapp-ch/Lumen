#!/usr/bin/env bash
# Meldet das iPhone die Widgets von Lumen an? Baut Lumen wie für den App Store (Release, gleiche Schalter), installiert es im Simulator und
# liest, was «chronod» (der Dienst hinter der Widget-Auswahl) dazu sagt. Ein Fehler hier heisst: Lumen fehlt in der Widget-Auswahl.
# Aufruf: widgets-pruefen.sh   (von iphone-widgets-pruefen.yml)
set -euo pipefail
HIER="$(cd "$(dirname "$0")" && pwd)"
T="${RUNNER_TEMP:-$(mktemp -d)}"
RECHTE="$T/w-app.entitlements"; RECHTE_W="$T/w-widgets.entitlements"
BED=$(python3 "$HIER/berechtigungen.py" "$RECHTE" --alter ja --widgets ja --widgets-ziel "$RECHTE_W" --family ja)
echo "Eingeschaltet: $BED"
if ! xcodebuild -project "$HIER/../Lumen.xcodeproj" -scheme Lumen -configuration Release -destination 'generic/platform=iOS Simulator' \
    -derivedDataPath "$T/dd" CODE_SIGN_IDENTITY=- "LUMEN_RECHTE=$RECHTE" "LUMEN_RECHTE_WIDGETS=$RECHTE_W" ARCHS="$(uname -m)" MARKETING_VERSION=1.0 CURRENT_PROJECT_VERSION=1 \
    "LUMEN_BEDINGUNGEN=$BED" "LUMEN_GERAETE=1,2" build > "$T/w-build.log" 2>&1; then
  grep -E "error:" "$T/w-build.log" | sort -u | head -40 || true; tail -20 "$T/w-build.log"; exit 1
fi
APP="$T/dd/Build/Products/Release-iphonesimulator/Lumen.app"
W="$APP/PlugIns/LumenWidgets.appex"
plutil -p "$W/Info.plist"; ls "$W" | head -40
# Von Xcode signiert, nicht von Hand: Mit Apples geschützten Berechtigungen in einer eigenen Signatur startet der Simulator die App nicht
codesign -d --entitlements - "$W" 2>&1 | tail -5 || true

xcrun simctl list runtimes
DEV=$(xcrun simctl list devices available -j | python3 -c "
import json,sys
d=json.load(sys.stdin)['devices']
l=[x for k in sorted(d) if 'iOS' in k for x in d[k] if x['name'].startswith('iPhone') and 'Pro' in x['name'] and 'Max' not in x['name']]
print(l[-1]['udid'])")
xcrun simctl boot "$DEV"; xcrun simctl bootstatus "$DEV" -b > /dev/null
sleep 30
xcrun simctl spawn "$DEV" log config --mode "level:debug,persist:debug" --subsystem com.apple.chrono || true
ANFANG=$(date '+%Y-%m-%d %H:%M:%S')
xcrun simctl install "$DEV" "$APP"
sleep 20
xcrun simctl launch "$DEV" ch.lumenapp.lumen || { sleep 30; xcrun simctl launch "$DEV" ch.lumenapp.lumen; } || echo "::warning::Lumen startete im Simulator nicht"
sleep 60
LOG="$T/w-chronod.log"
xcrun simctl spawn "$DEV" log show --start "$ANFANG" --info --debug --style compact \
  --predicate 'process == "chronod" OR process == "LumenWidgets" OR eventMessage CONTAINS "ch.lumenapp.lumen.Widgets"' > "$LOG" 2>&1 || true
echo "=== chronod: $(wc -l < "$LOG") Zeilen, davon zu Lumen:"
grep -i "lumen" "$LOG" | cut -c1-420 | head -150 || true
echo "=== chronod allgemein (descriptor)"
grep -i "descriptor" "$LOG" | cut -c1-300 | head -40 || true
echo "=== Was chronod zu Lumen abgelegt hat"
D="$HOME/Library/Developer/CoreSimulator/Devices/$DEV/data"
grep -rlI "ch.lumenapp.lumen.Widgets" "$D" --include='*' 2>/dev/null | grep -v "/Bundle/" | sed "s|$D||" | head -20 || true
grep -rl "ch.lumenapp.lumen.Widgets" "$D" 2>/dev/null | grep -i chrono | sed "s|$D||" | head -20 || true
echo "=== Abstürze"
N=0
for f in "$HOME"/Library/Logs/DiagnosticReports/LumenWidgets*.ips; do [ -e "$f" ] || continue; N=$((N+1)); [ $N -gt 1 ] || head -c 9000 "$f"; done
echo; echo "Abstürze der Widget-Erweiterung: $N"
[ "$N" = 0 ] || { echo "::error::Die Widget-Erweiterung stürzt ab, Lumen fehlt in der Widget-Auswahl"; exit 1; }
