package ch.lumenapp.lumen

import android.content.Intent
import android.net.Uri
import android.provider.Settings
import androidx.appcompat.app.AlertDialog
import androidx.core.content.FileProvider
import java.io.File

/**
 * Updates auf Android: Lumen (Node) lädt die neue Version, prüft Signatur und Prüfsumme und meldet sie hier.
 * Android lässt Apps ausserhalb des Play Store nicht still aktualisieren: die Person tippt einmal auf «Installieren».
 * Beim ersten Mal fragt Android, ob Lumen Apps installieren darf. Android nimmt nur eine Version mit demselben Schlüssel an.
 */
object Aktualisieren {
    private var offen: AlertDialog? = null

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
        val uri = FileProvider.getUriForFile(a, a.packageName + ".dateien", f)
        a.startActivity(Intent(Intent.ACTION_VIEW).setDataAndType(uri, "application/vnd.android.package-archive")
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK))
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
