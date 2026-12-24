package ch.lumenapp.lumen

import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageInstaller
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.util.Log
import android.widget.Toast
import androidx.appcompat.app.AlertDialog
import java.io.File
import kotlin.concurrent.thread

/**
 * Updates auf Android: Lumen (Node) lädt die neue Version, prüft Signatur und Prüfsumme und meldet sie hier.
 * Android lässt Apps ausserhalb des Play Store nicht still aktualisieren: die Person tippt einmal auf «Installieren».
 * Beim ersten Mal fragt Android, ob Lumen Apps installieren darf. Android nimmt nur eine Version mit demselben Schlüssel an.
 */
object Aktualisieren {
    private var offen: AlertDialog? = null
    @Volatile private var laeuft = false

    fun bereit(a: MainActivity, datei: String, version: String) {
        val f = File(datei)
        if (!f.exists() || !f.canonicalPath.startsWith(File(a.cacheDir, "update").canonicalPath + File.separator)) return
        if (a.isFinishing || a.isDestroyed) return
        offen?.dismiss()
        offen = AlertDialog.Builder(a)
            .setTitle(Texte.t(a, "updateDa", version))
            .setMessage(Texte.t(a, "updateText"))
            .setPositiveButton(Texte.t(a, "installieren")) { _, _ -> installieren(a, f) }
            .setNegativeButton(Texte.t(a, "spaeter"), null)
            .show()
    }

    private fun installieren(a: MainActivity, f: File) {
        if (!a.packageManager.canRequestPackageInstalls()) {
            AlertDialog.Builder(a).setMessage(Texte.t(a, "updateErlauben"))
                .setPositiveButton(Texte.t(a, "weiter")) { _, _ ->
                    // merken auf dem Gerät: Android beendet Lumen, sobald die Erlaubnis gegeben ist
                    Schutz.prefs(a).edit().putString("updateWartet", f.path).putLong("updateWartetSeit", System.currentTimeMillis()).commit()
                    a.startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + a.packageName)))
                }.setNegativeButton(Texte.t(a, "spaeter"), null).show()
            return
        }
        if (laeuft) return
        laeuft = true
        thread {
            try { uebergeben(a.applicationContext, f) } catch (e: Exception) { Log.w("Lumen", "Update", e); fertig(a.applicationContext, false) }
        }
    }

    /**
     * Über eine Installations-Sitzung, nicht als Datei öffnen: Bei einer geöffneten Datei stuft Android 13 und neuer Lumen
     * wieder als «eingeschränkt» ein und schaltet dabei den Lumen-Wächter aus. Android fragt in beiden Fällen selbst nach.
     */
    private fun uebergeben(ctx: Context, f: File) {
        val pi = ctx.packageManager.packageInstaller
        for (alt in pi.mySessions) try { pi.abandonSession(alt.sessionId) } catch (e: Exception) { }
        val p = PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL)
        p.setAppPackageName(ctx.packageName); p.setSize(f.length())
        val nr = pi.createSession(p)
        pi.openSession(nr).use { s ->
            s.openWrite("lumen.apk", 0, f.length()).use { aus -> f.inputStream().use { it.copyTo(aus, 1 shl 16) }; s.fsync(aus) }
            val antwort = PendingIntent.getBroadcast(ctx, nr, Intent(ctx, InstallAntwort::class.java).setPackage(ctx.packageName),
                PendingIntent.FLAG_UPDATE_CURRENT or if (Build.VERSION.SDK_INT >= 31) PendingIntent.FLAG_MUTABLE else 0) // Android trägt das Ergebnis ein
            s.commit(antwort.intentSender)
        }
    }

    fun fertig(ctx: Context, ok: Boolean) {
        laeuft = false
        if (!ok) Handler(Looper.getMainLooper()).post { Toast.makeText(ctx, Texte.t(ctx, "updateFehler"), Toast.LENGTH_LONG).show() }
    }

    /** Zurück aus den Android-Einstellungen: ist die Erlaubnis jetzt da, geht es gleich weiter. */
    fun weiter(a: MainActivity) {
        val p = Schutz.prefs(a)
        val f = File(p.getString("updateWartet", null) ?: return)
        val frisch = System.currentTimeMillis() - p.getLong("updateWartetSeit", 0) < 15 * 60_000
        p.edit().remove("updateWartet").remove("updateWartetSeit").apply()
        if (frisch && f.exists() && a.packageManager.canRequestPackageInstalls()) installieren(a, f)
    }
}

/** Antwort von Android auf die Installation: Nachfrage zeigen oder melden, dass es nicht geklappt hat. */
class InstallAntwort : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        when (val stand = intent.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE)) {
            PackageInstaller.STATUS_PENDING_USER_ACTION -> {
                @Suppress("DEPRECATION") val frage = intent.getParcelableExtra<Intent>(Intent.EXTRA_INTENT) ?: return Aktualisieren.fertig(context, false)
                Aktualisieren.fertig(context, true)
                try { context.startActivity(frage.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } catch (e: Exception) { Aktualisieren.fertig(context, false) }
            }
            PackageInstaller.STATUS_SUCCESS, PackageInstaller.STATUS_FAILURE_ABORTED -> Aktualisieren.fertig(context, true) // abgebrochen hat die Person selbst
            else -> { Log.w("Lumen", "Update: $stand " + intent.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE)); Aktualisieren.fertig(context, false) }
        }
    }
}
