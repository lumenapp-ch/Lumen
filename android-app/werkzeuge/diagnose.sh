#!/bin/bash
# Vorübergehend: startet die Variante und schaut, ob der Emulator selbst überlebt
set -x
adb wait-for-device; adb shell getprop ro.build.version.sdk; adb shell dumpsys webviewupdate | grep -i current; adb install -r variante.apk || exit 3
adb shell pm grant ch.lumenapp.lumen android.permission.POST_NOTIFICATIONS
sudo apt-get install -y -qq gdb >/dev/null 2>&1; PID=$(pgrep -f qemu-system | head -1); ps -o pid,args -p "$PID" | cut -c1-200
sudo gdb -p "$PID" -batch -ex 'set pagination off' -ex 'handle SIGUSR1 SIGUSR2 SIGPIPE SIGALRM SIG32 SIG33 SIG34 SIG35 SIG36 nostop noprint pass' -ex 'catch syscall exit_group' -ex continue -ex 'printf "=== HALT\n"' -ex 'bt 40' -ex 'info registers rip' -ex 'x/3i $pc' > gdb.txt 2>&1 &
sleep 20
adb shell am start -n ch.lumenapp.lumen/.MainActivity
for i in $(seq 40); do
  sleep 3
  if grep -q "=== HALT" gdb.txt || ! pgrep -f qemu-system >/dev/null; then sleep 5; grep -v "^\[New\|^\[Thread\|warning" gdb.txt | cut -c1-300 | tail -60; echo "ERGEBNIS: Emulator nach $((i*3)) s abgestürzt"; find /tmp/android-runner -size +0 | head -20; exit 1; fi
done
timeout 20 adb exec-out screencap -p > bild.png; adb shell pidof ch.lumenapp.lumen; ls -la bild.png
echo "ERGEBNIS: Emulator lebt nach 120 s"
