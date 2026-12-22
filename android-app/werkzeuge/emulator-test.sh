#!/bin/bash
# Bereitet den Emulator vor (Sprache, Ruhe, Protokoll) und lässt emulator-pruefung.js laufen. Aufruf: emulator-test.sh de-CH
set -x
SPRACHE=${1:-de-CH}
ADB=$(command -v adb); adb() { timeout 60 "$ADB" "$@"; }
mkdir -p test-ergebnis
# Sprache des Handys setzen und Android neu starten: So sind auch die Android-Seiten in dieser Sprache
adb root; sleep 3; adb wait-for-device
adb shell "setprop persist.sys.locale $SPRACHE; setprop persist.sys.timezone Europe/Zurich; setprop sys.boot_completed 0; stop; sleep 2; start"
for i in $(seq 60); do [ "$(adb shell getprop sys.boot_completed | tr -d '\r')" = 1 ] && break; sleep 3; done
sleep 40
adb unroot; sleep 3; adb wait-for-device
adb shell "input keyevent 82; settings put global window_animation_scale 0; settings put system screen_off_timeout 1800000; svc power stayon true"
adb install -r test-apk/lumen-test.apk
adb shell pm grant ch.lumenapp.lumen android.permission.POST_NOTIFICATIONS || true
adb logcat -c
(while true; do "$ADB" logcat -v time; sleep 5; done) > test-ergebnis/logcat.txt 2>&1 &
LOGPID=$!
node android-app/werkzeuge/emulator-pruefung.js "$SPRACHE" test-ergebnis; ENDE=$?
kill $LOGPID 2>/dev/null
grep -aE "LumenNode|LumenWaechter|LumenBilder|/Lumen|LumenWeb|LumenWc|E/AndroidRuntime|FATAL|Fatal signal|F/DEBUG|(Process|Start proc|Displayed).*ch.lumenapp.lumen" test-ergebnis/logcat.txt | grep -v "electron. fehlt" > "test-ergebnis/${SPRACHE%-*}-lumen-log.txt" || true
gzip -9 test-ergebnis/logcat.txt; mv test-ergebnis/logcat.txt.gz "test-ergebnis/${SPRACHE%-*}-logcat.gz"
exit $ENDE
