package ch.lumenapp.lumen

import android.accessibilityservice.AccessibilityService
import android.content.res.Configuration
import android.os.Handler
import android.os.Looper
import android.util.Log
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import java.util.Locale

/**
 * Schützt die Android-Seiten, auf denen man Lumen abschalten oder löschen könnte. Fassung von der Website;
 * für Google Play steht unter src/play eine schmale, die nur auf dem Handy eines Kindes wirkt.
 */
class Einstellungsschutz(private val w: Waechter) {
    private val main = Handler(Looper.getMainLooper())
    private var fenster = "" // Klasse des letzten Fensters in den Einstellungen
    private var letztePruefung = 0L
    // Wörter auf Seiten, mit denen man Lumen abschalten könnte (Deutsch, Französisch, Italienisch, Englisch)
    private val GEFAHR = listOf("deinstall", "stopp erzwingen", "beenden erzwingen", "deaktivieren", "geräteadministrator", "geräte-admin", "vpn", "daten löschen", "speicher leeren", "speicherinhalt löschen", "cache leeren",
        "désinstaller", "forcer l'arrêt", "forcer l’arrêt", "désactiver", "administrateur", "effacer",
        "disinstalla", "arresto forzato", "termina forzatamente", "forza interruzione", "disattiva", "amministratore", "cancella dati", "svuota",
        "uninstall", "force stop", "deactivate", "device admin", "clear data", "clear storage", "clear cache")
    private val TRENNEN = listOf("trennen", "disconnect", "déconnecter", "disconnetti")
    private val PRIVATES_DNS = listOf("privates dns", "private dns", "dns privé", "dns privato")
    private val HOSTNAME = listOf("hostname", "host name", "nom d'hôte", "nom d’hôte", "nome host")
    // Name und Beschreibung des Wächters, wie sie in den Android-Einstellungen stehen (Sprache des Handys)
    private val NAMEN by lazy { inSprachen(R.string.waechter_name) }
    private val BESCHREIBUNGEN by lazy { inSprachen(R.string.waechter_beschreibung).map { it.take(40) } }
    private fun inSprachen(id: Int) = listOf("de", "en", "fr", "it").map { l ->
        w.createConfigurationContext(Configuration(w.resources.configuration).apply { setLocale(Locale(l)) }).getString(id).lowercase()
    }

    // Neuere Android-Einstellungen zeigen ihre Texte erst nach dem Öffnen: Sobald es ruhig ist, nochmals hinschauen
    private val nachpruefung = Runnable {
        val c = Schutz.cfg(w)
        if (c.geschuetzt) gefahr(w.rootInActiveWindow?.packageName?.toString() ?: "", c)?.let { abwehren(Texte.t(w, it)) }
    }

    fun ereignis(e: AccessibilityEvent, pkg: String, c: Schutz.Cfg) {
        val gewechselt = e.eventType == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED
        if (gewechselt) fenster = e.className?.toString() ?: ""
        if (!c.geschuetzt) return
        main.removeCallbacks(nachpruefung); main.postDelayed(nachpruefung, 350)
        val jetzt = System.currentTimeMillis()
        if (!gewechselt && jetzt - letztePruefung < 400) return
        letztePruefung = jetzt
        gefahr(pkg, c)?.let { abwehren(Texte.t(w, it)) }
    }

    private fun abwehren(text: String) {
        Log.i("LumenWaechter", "abgewehrt: $fenster")
        w.performGlobalAction(AccessibilityService.GLOBAL_ACTION_BACK)
        main.postDelayed({ w.performGlobalAction(AccessibilityService.GLOBAL_ACTION_HOME) }, 150)
        if (w.zeigen(text)) Schutz.prefs(w).let { it.edit().putLong("versuche", it.getLong("versuche", 0) + 1).apply() }
    }

    /** Zeigt die Seite etwas, womit sich der Schutz abschalten liesse? Dann der Grund (Schlüssel in Texte.kt). */
    private fun gefahr(pkg: String, c: Schutz.Cfg): String? {
        val wurzel = w.rootInActiveWindow ?: return null
        if (wurzel.packageName?.toString() !in w.EINSTELLUNGEN) return null
        val texte = ArrayList<String>()
        sammeln(wurzel, texte, 0)
        val alles = texte.joinToString("\n").lowercase()
        val lumen = alles.contains("lumen")
        if (pkg == Waechter.VPN_DIALOG) return when {
            lumen -> if (Systemfilter.laeuft && TRENNEN.any { alles.contains(it) }) "geschuetzt" else null // Lumen einschalten ist erlaubt
            c.vpnSperren && alles.contains("vpn") -> "vpn"
            else -> null
        }
        // «Privates DNS» von Hand setzen ginge am Systemfilter vorbei
        if (c.systemWide && !Systemfilter.privatesDnsFest(w) && PRIVATES_DNS.any { alles.contains(it) } && HOSTNAME.any { alles.contains(it) }) return "dnsFest"
        if (!lumen) return null
        // Seite des Lumen-Wächters in den Bedienungshilfen (dort liesse er sich ausschalten). Die Liste davor bleibt offen,
        // damit andere Bedienungshilfen wie Vorlesen oder grosse Schrift erreichbar sind.
        val waechter = NAMEN.any { n -> val i = alles.indexOf(n); i >= 0 && (alles.indexOf(n, i + n.length) >= 0 || GEFAHR.any { alles.contains(it) }) }
        if (waechter || BESCHREIBUNGEN.any { alles.contains(it) }) return "geschuetzt"
        // Löschschutz von Lumen: ausschalten nicht, wieder einschalten schon. Die Seite zählt an ihrem Namen, denn ab Android 14
        // sieht eine Bedienungshilfe den Knopf «Deaktivieren» dort nicht mehr.
        if (fenster.contains("DeviceAdminAdd")) return if (Loeschschutz.an(w)) "geschuetzt" else null
        // Seiten über Lumen selbst (App-Info, Löschen-Dialog, Geräteadministrator, VPN): «Lumen» steht ganz oben
        val oben = texte.take(8).joinToString("\n").lowercase()
        val loeschen = fenster.contains("Uninstall", true)
        if (!loeschen && !oben.contains("lumen")) return null
        return if (loeschen || GEFAHR.any { alles.contains(it) }) "geschuetzt" else null
    }

    private fun sammeln(n: AccessibilityNodeInfo?, l: ArrayList<String>, tiefe: Int) {
        if (n == null || tiefe > 30 || l.size > 400) return
        n.text?.let { l.add(it.toString()) }
        n.contentDescription?.let { l.add(it.toString()) }
        for (i in 0 until n.childCount) sammeln(n.getChild(i), l, tiefe + 1)
    }
}
