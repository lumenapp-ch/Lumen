package ch.lumenapp.lumen

import android.net.VpnService
import androidx.appcompat.app.AlertDialog

/**
 * Hinweis mit Zustimmung, bevor Android nach der Bedienungshilfe oder nach dem VPN fragt. Google Play verlangt ihn
 * bei jedem Einschalten; für die Prüfung von Bildern in anderen Apps gibt es ihn in jeder Fassung: was Lumen sieht, wofür, und dass nichts weggeht. «Nicht jetzt» und Zurück lassen alles, wie es ist.
 */
object Zustimmung {
    fun fragen(a: MainActivity, was: String, weiter: (Boolean) -> Unit) {
        if ((!BuildConfig.PLAY && was != "bilder") || (was == "filter" && VpnService.prepare(a) == null)) { weiter(true); return }
        if (a.isFinishing || a.isDestroyed) { weiter(false); return }
        AlertDialog.Builder(a)
            .setTitle(Texte.t(a, was + "Titel")).setMessage(Texte.t(a, was + (if (was == "waechter" && Schutz.kind(a)) "HinweisKind" else "Hinweis")))
            .setPositiveButton(Texte.t(a, "zustimmen")) { _, _ -> weiter(true) }
            .setNegativeButton(Texte.t(a, "nichtJetzt")) { _, _ -> weiter(false) }
            .setOnCancelListener { weiter(false) }
            .show()
    }
}
