#!/usr/bin/env bash
# Signiert Lumen.app (und beglaubigt sie bei Apple, wenn das Developer-ID-Zertifikat da ist). Läuft unter Linux mit rcodesign.
# Aufruf: mac-signieren.sh <rcodesign> <Lumen.app> [<Lumen.app> …]
#
# Drei Stufen, je nachdem welche Secrets gesetzt sind:
#  1. LUMEN_DEVID_P12 (+ LUMEN_DEVID_P12_PASS) und APPSTORE_KEY_ID/APPSTORE_ISSUER_ID/APPSTORE_KEY_P8:
#     Apple-Zertifikat «Developer ID Application», Hardened Runtime, Rechte aus entitlements-mac.plist,
#     Zeitstempel von Apple, dann bei Apple prüfen lassen (notary-submit) und die Bestätigung anheften (staple).
#     Kein «Dennoch öffnen» mehr. Die Designated Requirement setzt rcodesign wie Apples codesign
#     (anchor apple generic + Team-ID); sie bleibt über alle Updates und auch bei einem neuen Zertifikat desselben Teams gleich.
#  2. Nur LUMEN_CODESIGN_KEY: eigenes Zertifikat «Lumen» mit fester Designated Requirement (wie bisher).
#  3. Nichts: ad hoc.
set -euo pipefail
RC="$1"; shift
HIER="$(cd "$(dirname "$0")" && pwd)"
T="${RUNNER_TEMP:-$(mktemp -d)}"
aufraeumen() { rm -f "$T/devid.p12" "$T/devid.pass" "$T/devid.pem" "$T/cs-key.pem" "$T/api-key.json" "$T/api.p8"; }
trap aufraeumen EXIT
umask 077

if [ -n "${LUMEN_DEVID_P12:-}" ]; then
  echo "Signiere mit Developer ID (Hardened Runtime) …"
  printf '%s' "$LUMEN_DEVID_P12" | base64 -d > "$T/devid.p12"
  printf '%s' "${LUMEN_DEVID_P12_PASS:-}" > "$T/devid.pass"
  # Neuere macOS-Versionen exportieren .p12 mit AES, das rcodesign nicht lesen kann: darum zuerst mit OpenSSL in PEM umwandeln
  openssl pkcs12 -in "$T/devid.p12" -passin "file:$T/devid.pass" -nodes -clcerts -out "$T/devid.pem" 2>/dev/null \
    || openssl pkcs12 -legacy -in "$T/devid.p12" -passin "file:$T/devid.pass" -nodes -clcerts -out "$T/devid.pem" 2>/dev/null \
    || { echo "Zertifikat LUMEN_DEVID_P12 lässt sich nicht öffnen (Passwort LUMEN_DEVID_P12_PASS prüfen)"; exit 1; }
  # Der Name aus dem Zertifikat gehört nicht in die öffentlichen Protokolle: GitHub ersetzt ihn durch ***
  NAME=$(openssl x509 -in "$T/devid.pem" -noout -subject -nameopt sep_multiline,utf8 | sed -nE 's/^ *(O|CN)=(Developer ID Application: )?([^(]*[^( ]).*/\3/p' | sort -u)
  [ -z "${GITHUB_ACTIONS:-}" ] || while IFS= read -r n; do [ -z "$n" ] || echo "::add-mask::$n"; done <<< "$NAME"
  ENT="$HIER/entitlements-mac.plist"
  for APP in "$@"; do
    # Rechte für die App selbst und für jeden Electron-Helfer (GPU, Renderer, Plugin)
    # Hardened Runtime ausdrücklich für alles in Contents/Frameworks (--for-notarization tut es auch, doppelt hält besser)
    SCOPE=(--entitlements-xml-file "$ENT" --code-signature-flags runtime)
    while IFS= read -r h; do SCOPE+=(--entitlements-xml-file "Contents/Frameworks/$h:$ENT"); done \
      < <(cd "$APP/Contents/Frameworks" && ls -d *Helper*.app 2>/dev/null || true)
    while IFS= read -r h; do SCOPE+=(--code-signature-flags "Contents/Frameworks/$h:runtime"); done \
      < <(cd "$APP/Contents/Frameworks" && ls -d *.app 2>/dev/null || true)
    # auch einzelne Programme in Frameworks und Modulen (z. B. chrome_crashpad_handler, ShipIt)
    while IFS= read -r f; do SCOPE+=(--code-signature-flags "${f#./}:runtime"); done \
      < <(cd "$APP" && find . -type f -perm -u+x ! -path './Contents/MacOS/*' ! -path '*Helper*.app/Contents/MacOS/*' -exec sh -c 'file -b "$1" | grep -q "Mach-O.*executable"' _ {} \; -print)
    "$RC" sign --pem-file "$T/devid.pem" --for-notarization "${SCOPE[@]}" "$APP"
  done
  if [ -n "${APPSTORE_KEY_ID:-}" ] && [ -n "${APPSTORE_ISSUER_ID:-}" ] && [ -n "${APPSTORE_KEY_P8:-}" ]; then
    printf '%s\n' "$APPSTORE_KEY_P8" > "$T/api.p8"
    "$RC" encode-app-store-connect-api-key -o "$T/api-key.json" "$APPSTORE_ISSUER_ID" "$APPSTORE_KEY_ID" "$T/api.p8"
    for APP in "$@"; do
      echo "Apple prüft $(basename "$(dirname "$APP")") …"
      if ! "$RC" notary-submit --api-key-file "$T/api-key.json" --max-wait-seconds 5400 --staple "$APP"; then
        # Im Release nicht blockieren: Updates kommen trotzdem an (der Wächter installiert ohne Gatekeeper-Prüfung),
        # nur neue Downloads brauchen dann wieder «Dennoch öffnen». Der Test-Ablauf setzt LUMEN_BEGLAUBIGUNG_STRENG=ja.
        if [ "${LUMEN_BEGLAUBIGUNG_STRENG:-}" = "ja" ]; then echo "Beglaubigung abgelehnt"; exit 1; fi
        echo "::error::Apple hat $(basename "$(dirname "$APP")") nicht beglaubigt (Protokoll oben). Update geht signiert, aber unbeglaubigt hinaus."
        continue
      fi
    done
  else
    echo "::warning::Mit Developer ID signiert, aber nicht beglaubigt: Secrets APPSTORE_KEY_ID/APPSTORE_ISSUER_ID/APPSTORE_KEY_P8 fehlen"
  fi
elif [ -n "${LUMEN_CODESIGN_KEY:-}" ]; then
  # Mit festem Zertifikat signieren, damit macOS Lumen nach Updates wiedererkennt
  printf '%s\n' "$LUMEN_CODESIGN_KEY" > "$T/cs-key.pem"
  node "$HIER/codesign-dr.mjs" "$HIER/codesign-cert.pem" "$T/dr.bin"
  for APP in "$@"; do
    "$RC" sign --pem-file "$HIER/codesign-cert.pem" --pem-file "$T/cs-key.pem" --timestamp-url none --code-requirements-file "$T/dr.bin" "$APP"
  done
else
  echo "Kein Zertifikat: ad hoc signiert"
  for APP in "$@"; do "$RC" sign "$APP"; done
fi

# umask 077 schützt oben die Schlüssel, gilt aber auch für die Dateien der Signatur (_CodeSignature, angeheftete Beglaubigung).
# In /Applications gehören sie root: Ohne Leserecht für alle hielte macOS die Signatur beim gewöhnlichen Benutzer für beschädigt.
chmod -R go=rX "$@"
