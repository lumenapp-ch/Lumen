#!/usr/bin/env bash
# Was geschieht mit einem bestehenden Lumen, wenn die Mac-App neu mit Apples Zertifikat statt mit dem eigenen signiert ist?
# Läuft nur auf einem Wegwerf-Mac (GitHub): installiert nach /Applications und legt einen root-Dienst an.
# Aufruf: signatur-wechsel.sh <Lumen.app, wie veröffentlicht>
#
# Das echte Zertifikat gibt es erst mit dem Entwicklerkonto. Hier steht eine Ad-hoc-Signatur dafür: für macOS ebenso ein fremder
# Absender, dazu dieselbe Hardened Runtime und dieselben Rechte wie später (entitlements-mac.plist).
set -euo pipefail
[ "${GITHUB_ACTIONS:-}" = "true" ] || { echo "Nur auf einem Wegwerf-Mac von GitHub"; exit 1; }
ALT="$1"; HIER="$(cd "$(dirname "$0")" && pwd)"
ENT="$HIER/../../build/entitlements-mac.plist"
APP=/Applications/Lumen.app; EXE="$APP/Contents/MacOS/Lumen"; LIB="$APP/Contents/Resources/app"
UD="$HOME/Library/Application Support/Lumen"; T=$(mktemp -d)
gut() { echo "ok: $1"; }
schlecht() { echo "::error::$1"; exit 1; }
als_node() { ELECTRON_RUN_AS_NODE=1 "$EXE" "$@"; }
summe() { (cd "$UD" && find . -maxdepth 1 -name '.tresor*' -type f -exec shasum -a 256 {} \; | sort); }
starten() { # Lumen 30 Sekunden mit Fenster laufen lassen: Es darf nicht abstürzen
  "$EXE" > "$T/$1.log" 2>&1 & local p=$!
  sleep 30
  kill -0 $p 2>/dev/null || { tail -30 "$T/$1.log"; schlecht "Lumen ($1) läuft nach 30 Sekunden nicht mehr"; }
  kill $p; wait $p 2>/dev/null || true; sleep 2
  gut "Lumen startet und läuft ($1)"
}
cat > "$T/tresor.js" <<'J'
const [, , lib, ud, was, datei] = process.argv, fs = require('fs');
const t = require(lib + '/lib/tresor').create(ud, { name: 'Lumen' });
if (was === 'schreiben') fs.writeFileSync(datei, t.encryptString('Tagebuch äöü 🙂'));
else if (t.decryptString(fs.readFileSync(datei)) !== 'Tagebuch äöü 🙂') process.exit(1);
J

echo "== Heute: eigenes Zertifikat =="
sudo rm -rf "$APP"; sudo ditto "$ALT" "$APP"; sudo chown -R root:wheel "$APP"
codesign -dvv "$APP" 2>&1 | grep -E '^(Identifier|CodeDirectory|Authority)' || true
starten heute
[ -d "$UD" ] || schlecht "Lumen hat keinen Datenordner angelegt"
als_node "$T/tresor.js" "$LIB" "$UD" schreiben "$T/geheim"
echo '{"probe":true}' > "$UD/signatur-probe.json"
VORHER=$(summe); [ -n "$VORHER" ] || schlecht "Kein Schlüssel im Datenordner"

echo "== Wechsel wie beim Update: neue Signatur, Hardened Runtime =="
ditto "$ALT" "$T/neu/Lumen.app"
codesign --force --deep --options runtime --entitlements "$ENT" -s - "$T/neu/Lumen.app"
chmod -R go=rX "$T/neu/Lumen.app"   # wie am Schluss von mac-signieren.sh
sudo mv "$APP" "$T/alt.app"; sudo ditto "$T/neu/Lumen.app" "$APP"; sudo chown -R root:wheel "$APP"; sudo chmod -R go-w "$APP"
codesign --verify --deep --strict "$APP"
codesign -dvv "$APP" 2>&1 | grep -E '^CodeDirectory' | grep -q runtime || schlecht "Hardened Runtime fehlt"
codesign --verify -R="$(codesign -dr - "$T/alt.app" 2>&1 | sed -n 's/^.*designated => //p')" "$APP" 2>/dev/null \
  && schlecht "Die neue App gilt für macOS noch als die alte: der Test prüft nichts" || gut "Für macOS ist es ein anderer Absender"

als_node "$T/tresor.js" "$LIB" "$UD" lesen "$T/geheim" && gut "Alte verschlüsselte Daten lesbar (vor dem ersten Start)"
starten neu
[ "$(summe)" = "$VORHER" ] || schlecht "Der Schlüssel im Datenordner hat sich geändert"
[ -f "$UD/signatur-probe.json" ] || schlecht "Dateien im Datenordner sind weg"
als_node "$T/tresor.js" "$LIB" "$UD" lesen "$T/geheim" && gut "Datenordner und Schlüssel unverändert, alte Daten lesbar"

echo "== Wächter: als root über launchd, als Node =="
P=/Library/LaunchDaemons/ch.lumen.signaturtest.plist
cat > "$T/d.js" <<'J'
require('fs').writeFileSync('/var/tmp/lumen-signaturtest', String(process.getuid()));
J
sudo mkdir -p /usr/local/lumen-signaturtest; sudo cp "$T/d.js" /usr/local/lumen-signaturtest/
sudo tee "$P" > /dev/null <<X
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict><key>Label</key><string>ch.lumen.signaturtest</string>
<key>AssociatedBundleIdentifiers</key><array><string>ch.lumen.app</string></array>
<key>ProgramArguments</key><array><string>$EXE</string><string>/usr/local/lumen-signaturtest/d.js</string></array>
<key>EnvironmentVariables</key><dict><key>ELECTRON_RUN_AS_NODE</key><string>1</string></dict>
<key>RunAtLoad</key><true/></dict></plist>
X
sudo launchctl bootstrap system "$P"
for _ in $(seq 20); do [ -f /var/tmp/lumen-signaturtest ] && break; sleep 1; done
[ "$(cat /var/tmp/lumen-signaturtest 2>/dev/null)" = "0" ] && gut "Wächter-Prozess läuft als root" || schlecht "Der Wächter-Prozess startet mit Hardened Runtime nicht"

echo "== Mitgelieferte Module und Hilfsprogramme =="
N=0
while IFS= read -r f; do
  als_node -e 'process.dlopen({ exports: {} }, process.argv[1])' "$f" 2> "$T/dl" || { cat "$T/dl"; schlecht "Modul lädt nicht: ${f#"$LIB"/}"; }
  N=$((N + 1))
done < <(find "$LIB" -name '*.node' -type f | while IFS= read -r f; do lipo -archs "$f" 2>/dev/null | grep -q "$(uname -m)" && echo "$f"; done)
gut "$N Module laden"
[ "$(als_node -e 'process.stdout.write(require("child_process").execFileSync("/usr/bin/osascript", ["-l", "JavaScript", "-e", "6*7"]).toString().trim())')" = "42" ] && gut "Skripte für Kalender und Kontakte laufen" || schlecht "osascript läuft nicht"
echo "Signaturwechsel: bestanden"
