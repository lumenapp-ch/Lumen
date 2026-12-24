#!/bin/bash
# Vorübergehend: startet die Variante und schaut, ob der Emulator selbst überlebt
set -x
adb wait-for-device; adb shell getprop ro.build.version.sdk; adb install -r variante.apk || exit 3
adb shell pm grant ch.lumenapp.lumen android.permission.POST_NOTIFICATIONS
adb shell am start -n ch.lumenapp.lumen/.MainActivity
for i in $(seq 40); do
  sleep 3
  if ! pgrep -f qemu-system >/dev/null; then echo "ERGEBNIS: Emulator nach $((i*3)) s abgestürzt"; free -m; sudo dmesg | tail -15; exit 1; fi
done
timeout 20 adb exec-out screencap -p > bild.png; adb shell pidof ch.lumenapp.lumen; ls -la bild.png
echo "ERGEBNIS: Emulator lebt nach 120 s"
