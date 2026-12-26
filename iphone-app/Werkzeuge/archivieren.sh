#!/usr/bin/env bash
# Baut das iPhone-Archiv für den App Store. Genutzt von testflight.yml (danach Signatur und Versand) und iphone-archiv-pruefen.yml (ohne Konto).
# Aufruf: archivieren.sh <Ziel .xcarchive> [weitere Build-Einstellungen für xcodebuild …]
# Umgebung: LUMEN_ALTERSABFRAGE (ja/nein), LUMEN_WIDGETS_EIGENE (ja/nein), LUMEN_FAMILY_CONTROLS (ja), LUMEN_STANDARDBROWSER (pruefung/ja),
#           LUMEN_IPAD (ja = fürs iPhone und iPad, sonst nur iPhone; nach der Veröffentlichung nimmt Apple kein Archiv ohne iPad mehr an)
#
# Xcode baut ohne Signatur, danach wird das Archiv hier ad hoc signiert, damit die Berechtigungen darin stehen und der Export sie
# übernehmen kann. Mit automatischer Signatur verlangt Apple schon beim Archivieren ein angemeldetes Test-iPhone und legt auf jedem
# frischen GitHub-Rechner ein neues Entwicklungszertifikat an, bis die erlaubte Zahl voll ist. Ad hoc direkt in Xcode geht auch nicht:
# Es verlangt für iPhone-Apps immer ein Bereitstellungsprofil. Das Zertifikat für den App Store kommt erst beim Export dazu.
set -euo pipefail
ZIEL="$1"; shift
HIER="$(cd "$(dirname "$0")" && pwd)"
T="${RUNNER_TEMP:-$(mktemp -d)}"
RECHTE="$T/Lumen.entitlements"; RECHTE_W="$T/LumenWidgets.entitlements"; rm -f "$RECHTE" "$RECHTE_W"

if [ "${LUMEN_ALTERSABFRAGE:-}" = "ja" ]; then
  SDK=$(xcrun --sdk iphoneos --show-sdk-version)
  if [ "$(printf '26.4\n%s\n' "$SDK" | sort -V | head -1)" != "26.4" ]; then
    echo "::error::Die Altersabfrage braucht das iOS-SDK ab 26.4, dieser Rechner hat $SDK. Runner macos-26-intel nehmen."; exit 1
  fi
fi
BED=$(python3 "$HIER/berechtigungen.py" "$RECHTE" --alter "${LUMEN_ALTERSABFRAGE:-}" --widgets "${LUMEN_WIDGETS_EIGENE:-}" --widgets-ziel "$RECHTE_W" --family "${LUMEN_FAMILY_CONTROLS:-}" --browser "${LUMEN_STANDARDBROWSER:-}")
echo "Eingeschaltet: ${BED:-nichts}"
# LUMEN_BEDINGUNGEN statt SWIFT_ACTIVE_COMPILATION_CONDITIONS: Das ersetzte auch die Bedingung LUMEN_WIDGET der Widgets, und ihr Bau schlüge fehl
if [ "${LUMEN_IPAD:-nein}" = "ja" ]; then GERAETE="1,2"; else GERAETE="1"; fi
EINST=("LUMEN_BEDINGUNGEN=$BED" "LUMEN_GERAETE=$GERAETE")

LOG="$T/archiv.log"
if ! xcodebuild -project "$HIER/../Lumen.xcodeproj" -scheme Lumen -configuration Release -destination 'generic/platform=iOS' \
    -archivePath "$ZIEL" CODE_SIGNING_ALLOWED=NO "${EINST[@]}" "$@" archive > "$LOG" 2>&1; then
  grep -E "error:|warning: .*(sign|profile|entitlement)" "$LOG" | sort -u | head -60 || true
  tail -30 "$LOG"; exit 1
fi
tail -3 "$LOG"

# Steht im Archiv genau das, was eingeschaltet ist? (Regel 2.5.19: nichts Ruhendes im Paket)
APP="$ZIEL/Products/Applications/Lumen.app"
fehler() { echo "::error::$1"; exit 1; }
[ -d "$APP" ] || fehler "Lumen.app fehlt im Archiv"
for e in LumenWidgets Sperrliste; do ls "$APP/PlugIns" | grep -qi "$e" || fehler "Erweiterung $e fehlt im Archiv: $(ls "$APP/PlugIns")"; done

# Von innen nach aussen signieren: Bibliotheken, Erweiterungen, zuletzt die App
signiere() { # <Pfad> [Berechtigungsdatei]
  if [ -f "${2:-}" ]; then codesign -f -s - --entitlements "$2" "$1"; else codesign -f -s - "$1"; fi
}
for f in "$APP"/Frameworks/*.framework "$APP"/Frameworks/*.dylib; do [ ! -e "$f" ] || signiere "$f"; done
for f in "$APP"/PlugIns/*.appex; do case "$f" in */LumenWidgets.appex) signiere "$f" "$RECHTE_W";; *) signiere "$f";; esac; done
signiere "$APP" "$RECHTE"
codesign --verify --deep --strict "$APP" || fehler "Die Signatur des Archivs stimmt nicht"

codesign -d --entitlements - --xml "$APP" > "$T/archiv-rechte.plist" 2>/dev/null || true
hat() { grep -q "<key>$1</key>" "$T/archiv-rechte.plist"; }
nutzt() { otool -L "$APP/Lumen" | grep -q "/$1.framework/"; }
pruefe() { # <eingeschaltet ja/nein> <Berechtigung oder -> <Framework oder -> <Name>
  local r=$2 f=$3
  if [ "$1" = "ja" ]; then
    [ "$r" = "-" ] || hat "$r" || fehler "$4 eingeschaltet, aber die Berechtigung $r fehlt im Archiv"
    [ "$f" = "-" ] || nutzt "$f" || fehler "$4 eingeschaltet, aber $f ist nicht eingebunden"
  else
    [ "$r" = "-" ] || ! hat "$r" || fehler "$4 ausgeschaltet, aber die Berechtigung $r steht im Archiv"
    [ "$f" = "-" ] || ! nutzt "$f" || fehler "$4 ausgeschaltet, aber $f ist eingebunden"
  fi
}
pruefe "${LUMEN_ALTERSABFRAGE:-nein}" com.apple.developer.declared-age-range DeclaredAgeRange "Altersabfrage"
pruefe "${LUMEN_WIDGETS_EIGENE:-nein}" com.apple.security.application-groups - "Eigene Widgets"
if codesign -d --entitlements - --xml "$APP/PlugIns/LumenWidgets.appex" 2>/dev/null | grep -q "group.ch.lumenapp.lumen"; then G=ja; else G=nein; fi
[ "$G" = "${LUMEN_WIDGETS_EIGENE:-nein}" ] || fehler "Gemeinsamer Speicher der Widgets: im Archiv $G, erwartet ${LUMEN_WIDGETS_EIGENE:-nein}"
pruefe "${LUMEN_FAMILY_CONTROLS:-nein}" com.apple.developer.family-controls FamilyControls "App-Sperren"
pruefe "${LUMEN_STANDARDBROWSER:-nein}" com.apple.developer.web-browser - "Standardbrowser"
if plutil -extract CFBundleURLTypes json -o - "$APP/Info.plist" | grep -q '"https"'; then W=ja; else W=nein; fi
case "${LUMEN_STANDARDBROWSER:-nein}" in ja|pruefung) S=ja;; *) S=nein;; esac
[ "$W" = "$S" ] || fehler "Weblinks aus anderen Apps: im Archiv $W, erwartet $S"
for f in "$APP" "$APP"/PlugIns/*.appex; do
  F=$(plutil -extract UIDeviceFamily json -o - "$f/Info.plist" | tr -d '[] \n')
  [ "$F" = "$GERAETE" ] || fehler "Geräte (1 = iPhone, 2 = iPad) in $(basename "$f"): $F, erwartet $GERAETE"
done
# Fehlt hier etwas, zeigt das iPhone die Widgets nicht in der Auswahl, ohne dass Apple beim Hochladen etwas meldet
W="$APP/PlugIns/LumenWidgets.appex"
wert() { plutil -extract "$2" raw -o - "$1/Info.plist" 2>/dev/null || true; }
[ "$(wert "$W" NSExtension.NSExtensionPointIdentifier)" = "com.apple.widgetkit-extension" ] || fehler "LumenWidgets ist nicht als Widget-Erweiterung angemeldet"
[ "$(wert "$W" CFBundleIdentifier)" = "$(wert "$APP" CFBundleIdentifier).Widgets" ] || fehler "Kennung der Widgets passt nicht zur App: $(wert "$W" CFBundleIdentifier)"
for k in CFBundleShortVersionString CFBundleVersion MinimumOSVersion; do
  [ -n "$(wert "$W" $k)" ] && [ "$(wert "$W" $k)" = "$(wert "$APP" $k)" ] || fehler "$k: Widgets «$(wert "$W" $k)», App «$(wert "$APP" $k)»"
done
[ -x "$W/$(wert "$W" CFBundleExecutable)" ] || fehler "Das Programm der Widgets fehlt"
[ -d "$W/Metadata.appintents" ] || fehler "Die Beschreibung der einstellbaren Widgets (Metadata.appintents) fehlt"
for s in de en fr it; do [ -s "$W/Texte-$s.json" ] || fehler "Texte-$s.json fehlt in den Widgets"; done
echo "Widgets in Ordnung: $(wert "$W" CFBundleIdentifier), $(wert "$W" CFBundleShortVersionString) ($(wert "$W" CFBundleVersion)), ab iOS $(wert "$W" MinimumOSVersion)"
if [ "$GERAETE" = "1,2" ]; then
  # Ohne alle vier Richtungen weist Apple eine iPad-App mit Fensterbetrieb beim Hochladen ab (ITMS-90474)
  R=$(plutil -extract 'UISupportedInterfaceOrientations~ipad' json -o - "$APP/Info.plist" | grep -o 'UIInterfaceOrientation[A-Za-z]*' | sort -u | wc -l | tr -d ' ')
  [ "$R" = "4" ] || fehler "iPad: nur $R von 4 Richtungen im Archiv"
fi
echo "Archiv in Ordnung: $(/usr/libexec/PlistBuddy -c 'Print CFBundleShortVersionString' "$APP/Info.plist"), $(du -sh "$APP" | cut -f1), Geräte $GERAETE, Berechtigungen: $(grep -o '<key>[^<]*' "$T/archiv-rechte.plist" | sed 's/<key>//' | tr '\n' ' ')"
