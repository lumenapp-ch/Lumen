package ch.lumenapp.lumen

import android.accessibilityservice.AccessibilityService
import android.content.res.Configuration
import android.os.Handler
import android.os.Looper
import android.util.Log
import android.view.accessibility.AccessibilityEvent
import java.util.Locale

/**
 * Google Play: Lumen lässt sich wie jede App abschalten und löschen, der Wächter greift nicht in die Android-Einstellungen ein.
 * Einzige Ausnahme ist das Handy eines Kindes, das die Eltern eingerichtet haben (dafür erlaubt es Google ausdrücklich).
 * Auch dann liest der Wächter keine Bildschirminhalte: Er kennt nur Art und Titel des Fensters, das sich öffnet.
 */
class Einstellungsschutz(private val w: Waechter) {
    private val main = Handler(Looper.getMainLooper())
    // Name des Wächters, wie er in den Android-Einstellungen steht (Sprache des Handys)
    private val namen by lazy {
        listOf("de", "en", "fr", "it").map { l ->
            w.createConfigurationContext(Configuration(w.resources.configuration).apply { setLocale(Locale(l)) }).getString(R.string.waechter_name).lowercase()
        }
    }

    fun ereignis(e: AccessibilityEvent, pkg: String, c: Schutz.Cfg) {
        if (!c.kind || !c.geschuetzt || e.eventType != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) return
        val titel = e.text.joinToString(" ").lowercase()
        val abwehren = when {
            pkg == Waechter.VPN_DIALOG -> Systemfilter.laeuft && titel.contains("lumen") // Dialog zum Trennen des Filters
            e.className?.contains("DeviceAdminAdd") == true -> Loeschschutz.an(w)        // Löschschutz ausschalten oder Lumen löschen
            else -> namen.any { titel.contains(it) }                                     // Seite des Wächters in den Bedienungshilfen
        }
        if (BuildConfig.DEBUG) Log.i("LumenWaechter", "Fenster $pkg ${e.className}: $titel")
        if (!abwehren) return
        Log.i("LumenWaechter", "abgewehrt: ${e.className}")
        w.performGlobalAction(AccessibilityService.GLOBAL_ACTION_BACK)
        main.postDelayed({ w.performGlobalAction(AccessibilityService.GLOBAL_ACTION_HOME) }, 150)
        w.zeigen(Texte.t(w, "geschuetztKind"))
    }
}
