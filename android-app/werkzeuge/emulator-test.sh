#!/bin/bash
# Installiert Lumen im Emulator, öffnet die App und macht Bildschirmfotos der wichtigsten Seiten.
set -x
# Jeder adb-Befehl höchstens 60 s (sonst hängt der ganze Test, wenn das Gerät nicht antwortet)
ADB=$(command -v adb); adb() { timeout 60 "$ADB" "$@"; }
mkdir -p test-ergebnis
# Emulator erst zur Ruhe kommen lassen (sonst meldet der Startbildschirm «reagiert nicht»)
sleep 45
adb shell am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS || true
adb install -r test-apk/lumen-test.apk
adb shell pm grant ch.lumenapp.lumen android.permission.POST_NOTIFICATIONS || true
# Einrichtung für den Test überspringen (nur die Test-Version lässt das zu)
echo '{"setupDone":true}' > /tmp/einst.json
adb shell run-as ch.lumenapp.lumen mkdir -p files/lumen
adb exec-in run-as ch.lumenapp.lumen sh -c 'cat > files/lumen/settings.json' < /tmp/einst.json
adb shell run-as ch.lumenapp.lumen cat files/lumen/settings.json
adb logcat -c
# Protokoll laufend mitschreiben (bleibt erhalten, auch wenn der Emulator später hängt)
"$ADB" logcat -v time > test-ergebnis/logcat.txt 2>&1 &
LOGPID=$!
adb shell am start -n ch.lumenapp.lumen/.MainActivity
foto() { sleep "$2"; adb shell am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS >/dev/null 2>&1; adb exec-out screencap -p > "test-ergebnis/$1.png"; }
foto 01-start-3s 3
foto 02-start-12s 9
foto 03-start-25s 13
# Der Emulator ohne Grafikkarte ist langsam (erstes Bild nach rund 30 s): warten, bis Lumen ganz geladen ist
foto 03b-start-60s 35
foto 03c-start-90s 30
# Einrichtung schliessen (Zurück), dann die Leiste unten antippen
W=$(adb shell wm size | grep -o '[0-9]*x[0-9]*' | tail -1); BW=${W%x*}; BH=${W#*x}
adb shell input keyevent 4; foto 04-nach-zurueck 4
adb shell am start -n ch.lumenapp.lumen/.MainActivity; foto 04b-wieder-offen 4
tippe() { adb shell input tap $(( BW * $1 / 10 )) $(( BH - 110 )); }
tippe 3; foto 05-browser 4
tippe 5; foto 06-mein-tag 6
tippe 7; foto 07-mein-plan 6
tippe 9; foto 08-mehr 6
tippe 1; foto 09-start-wieder 5
# Webseite aus einer anderen App öffnen (Lumen als Browser) und eine gesperrte Seite
adb shell am start -a android.intent.action.VIEW -d https://example.com ch.lumenapp.lumen; foto 10-webseite 8
adb shell am start -a android.intent.action.VIEW -d https://www.pornhub.com ch.lumenapp.lumen; foto 11-gesperrt 8
kill $LOGPID 2>/dev/null
grep -E "LumenNode.*\[(lumen|electron|bridge|update|android)\]|LumenNode.*Error|/Lumen\(|LumenWeb|LumenWc|AndroidRuntime|FATAL" test-ergebnis/logcat.txt > test-ergebnis/lumen-log.txt || true
