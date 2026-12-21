package ch.lumenapp.lumen

import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.appcompat.app.AlertDialog
import androidx.core.content.FileProvider
import java.io.File

/**
 * Updates auf Android: Lumen (Node) lädt die neue Version von GitHub, prüft Signatur und Prüfsumme
 * und meldet sie hier. Android lässt Apps ausserhalb des Play Store nicht still aktualisieren:
 * die Person tippt einmal auf «Installieren». Beim ersten Mal fragt Android, ob Lumen Apps installieren darf.
 */
object Aktualisieren {
    private var offen: AlertDialog? = null

    fun bereit(a: MainActivity, datei: String, version: String) {
        val f = File(datei)
        if (!f.exists() || !f.canonicalPath.startsWith(File(a.cacheDir, "update").canonicalPath)) return
        offen?.dismiss()
        offen = AlertDialog.Builder(a)
            .setTitle("Lumen $version ist bereit")
            .setMessage("Die neue Version ist geladen und geprüft. Jetzt installieren? Lumen schliesst sich kurz und startet neu.")
            .setPositiveButton("Installieren") { _, _ -> installieren(a, f) }
            .setNegativeButton("Später", null)
            .show()
    }

    fun installieren(a: MainActivity, f: File) {
        if (Build.VERSION.SDK_INT >= 26 && !a.packageManager.canRequestPackageInstalls()) {
            // Einmal erlauben: Einstellungen › Apps › Lumen › Unbekannte Apps installieren
            a.startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + a.packageName)))
            return
        }
        val uri = FileProvider.getUriForFile(a, a.packageName + ".dateien", f)
        a.startActivity(Intent(Intent.ACTION_VIEW).setDataAndType(uri, "application/vnd.android.package-archive")
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK))
    }
}
