package ch.lumenapp.lumen

import android.accessibilityservice.AccessibilityService
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.res.Configuration
import android.net.VpnService
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.provider.Settings
import android.telecom.TelecomManager
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import android.widget.Toast
import java.util.Locale

/**
 * Der Lumen-Wächter auf Android (Bedienungshilfe): merkt, welche App vorne ist,
 * sperrt gesperrte Apps, andere Browser und VPN-Apps, setzt Zeitlimits und Sperrzeit durch
 * und schützt die Seiten, auf denen man Lumen abschalten oder löschen könnte.
 */
class Waechter : AccessibilityService() {
    companion object {
        /** Läuft der Dienst gerade? (Seiten, Meldungen) */
        @Volatile var verbunden = false
        private const val VPN_DIALOG = "com.android.vpndialogs"
    }

    private val main = Handler(Looper.getMainLooper())
    private var vorne = ""
    private var seit = 0L
    private var fenster = "" // Klasse des letzten Fensters in den Einstellungen
    private var browser: Set<String> = emptySet()
    private var vpn: Set<String> = emptySet()
    private var nie: Set<String> = emptySet() // Startbildschirm, Telefon (Notruf), Tastatur
    private var listenStand = 0L
    private var letzteSperre = 0L
    private var letztePruefung = 0L
    private var filterGemeldet = 0L

    private val SYSTEM = setOf("com.android.systemui", "android")
    private val EINSTELLUNGEN = setOf("com.android.settings", "com.samsung.android.settings", "com.miui.securitycenter", "com.coloros.safecenter", "com.oplus.safecenter",
        "com.google.android.packageinstaller", "com.android.packageinstaller", "com.samsung.android.packageinstaller", "com.miui.packageinstaller",
        "com.google.android.permissioncontroller", "com.android.permissioncontroller", "com.samsung.accessibility", "com.samsung.android.lool", "com.huawei.systemmanager", VPN_DIALOG)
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
        createConfigurationContext(Configuration(resources.configuration).apply { setLocale(Locale(l)) }).getString(id).lowercase()
    }

    private val takt = object : Runnable { override fun run() { tick(); main.postDelayed(this, 15000) } }

    override fun onServiceConnected() {
        super.onServiceConnected()
        Schutz.luecke(this) // war der Wächter aus, während das Handy lief?
        Schutz.puls(this)
        verbunden = true
        Pflege.gut(this)
        main.removeCallbacks(takt); main.postDelayed(takt, 15000)
    }

    override fun onUnbind(intent: Intent?): Boolean {
        verbunden = false
        main.removeCallbacks(takt)
        Schutz.puls(this)
        return super.onUnbind(intent)
    }

    // Neuere Android-Einstellungen zeigen ihre Texte erst nach dem Öffnen: Sobald es ruhig ist, nochmals hinschauen
    private val nachpruefung = Runnable {
        val c = Schutz.cfg(this)
        if (c.geschuetzt) gefahr(rootInActiveWindow?.packageName?.toString() ?: "", c)?.let { abwehren(Texte.t(this, it)) }
    }

    override fun onAccessibilityEvent(e: AccessibilityEvent) {
        val pkg = e.packageName?.toString() ?: return
        val c = Schutz.cfg(this)
        val gewechselt = e.eventType == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED
        if (gewechselt) { wechsel(pkg); if (pkg in EINSTELLUNGEN) fenster = e.className?.toString() ?: "" }
        if (pkg in EINSTELLUNGEN) {
            if (!c.geschuetzt) return
            main.removeCallbacks(nachpruefung); main.postDelayed(nachpruefung, 350)
            val jetzt = System.currentTimeMillis()
            if (!gewechselt && jetzt - letztePruefung < 400) return
            letztePruefung = jetzt
            gefahr(pkg, c)?.let { abwehren(Texte.t(this, it)) }
            return
        }
        if (gewechselt && c.enabled) pruefen(pkg, c)
    }

    /** Zeit der App zählen, die bisher vorne war. */
    private fun wechsel(pkg: String) {
        listen()
        if (pkg in SYSTEM || pkg == vorne || pkg in tastatur()) return
        val jetzt = System.currentTimeMillis()
        if (vorne.isNotEmpty() && seit > 0) zaehlen(vorne, (jetzt - seit) / 1000)
        vorne = pkg; seit = jetzt
    }
    private fun tastatur(): Set<String> = setOf(Settings.Secure.getString(contentResolver, Settings.Secure.DEFAULT_INPUT_METHOD)?.substringBefore('/') ?: "")

    private fun tick() {
        Schutz.puls(this)
        val c = Schutz.cfg(this)
        filterHalten(c)
        if (vorne.isEmpty()) return
        val jetzt = System.currentTimeMillis()
        if (getSystemService(PowerManager::class.java)?.isInteractive == false) { seit = jetzt; return } // Bildschirm aus: zählt nicht
        zaehlen(vorne, (jetzt - seit) / 1000); seit = jetzt
        if (c.enabled) pruefen(vorne, c)
    }

    /** Hat Android den Systemfilter beendet, startet ihn der Wächter wieder; fehlt die Erlaubnis, erinnert er daran. */
    private fun filterHalten(c: Schutz.Cfg) {
        if (!c.enabled || !c.systemWide || Systemfilter.laeuft || !Schutz.prefs(this).getBoolean("filterGewollt", false)) return
        if (VpnService.prepare(this) == null) { try { Systemfilter.starten(this) } catch (e: Exception) { }; return }
        val jetzt = System.currentTimeMillis()
        if (!c.geschuetzt || jetzt - filterGemeldet < 3600_000) return
        filterGemeldet = jetzt
        val nm = getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(NotificationChannel("schutz", "Lumen", NotificationManager.IMPORTANCE_DEFAULT))
        nm.notify(8, Notification.Builder(this, "schutz").setSmallIcon(R.drawable.ic_mitteilung).setAutoCancel(true)
            .setContentTitle(Texte.t(this, "filterAus")).setContentText(Texte.t(this, "filterAusText"))
            .setContentIntent(PendingIntent.getActivity(this, 8, Intent(this, MainActivity::class.java).putExtra("filterFragen", true).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP), PendingIntent.FLAG_IMMUTABLE)).build())
    }

    private fun zaehlen(pkg: String, sek: Long) {
        if (sek <= 0 || sek > 3600) return
        val p = Schutz.prefs(this)
        val e = p.edit()
        val neu = p.getString("tag", "") != Schutz.heute()
        if (neu) { for (k in p.all.keys) if (k.startsWith("z:")) e.remove(k); e.putString("tag", Schutz.heute()) }
        e.putLong("z:$pkg", (if (neu) 0 else p.getLong("z:$pkg", 0)) + sek).apply()
    }

    private fun label(pkg: String): String = try { packageManager.getApplicationLabel(packageManager.getApplicationInfo(pkg, 0)).toString() } catch (e: Exception) { pkg }

    private fun listen() {
        val jetzt = System.currentTimeMillis()
        if (jetzt - listenStand < 60000) return
        listenStand = jetzt
        browser = Schutz.browser(this); vpn = Schutz.vpnApps(this)
        val start = packageManager.resolveActivity(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME), 0)?.activityInfo?.packageName
        val telefon = try { (getSystemService(Context.TELECOM_SERVICE) as TelecomManager).defaultDialerPackage } catch (e: Exception) { null }
        nie = setOfNotNull(start, telefon, "com.android.phone", "com.android.server.telecom", "com.android.emergency", packageName)
    }

    private fun pruefen(pkg: String, c: Schutz.Cfg) {
        listen()
        if (pkg in nie || pkg in SYSTEM || pkg in EINSTELLUNGEN) return
        val name = label(pkg)
        val n = name.lowercase()
        val k = pkg.lowercase()
        val erlaubt = k in c.ausnahmen || n in c.ausnahmen
        when {
            k in c.blocked || n in c.blocked -> sperren(Texte.t(this, "app", name))
            c.browserSperre && pkg in browser && !erlaubt -> sperren(Texte.t(this, "browser"))
            c.vpnSperren && pkg in vpn && !erlaubt -> sperren(Texte.t(this, "vpn"))
            c.limits.containsKey(k) || c.limits.containsKey(n) -> {
                val min = c.limits[k] ?: c.limits[n] ?: 0
                val p = Schutz.prefs(this)
                val genutzt = if (p.getString("tag", "") == Schutz.heute()) p.getLong("z:$pkg", 0) else 0
                if (Schutz.inSperrzeit(c)) sperren(Texte.t(this, "sperrzeit", name))
                else if (genutzt >= min * 60L) sperren(Texte.t(this, "limit", name))
            }
        }
    }

    private fun sperren(text: String) {
        performGlobalAction(GLOBAL_ACTION_HOME)
        zeigen(text)
    }

    private fun abwehren(text: String) {
        android.util.Log.i("LumenWaechter", "abgewehrt") // der Emulator-Test verlangt diesen Beleg
        performGlobalAction(GLOBAL_ACTION_BACK)
        main.postDelayed({ performGlobalAction(GLOBAL_ACTION_HOME) }, 150)
        if (zeigen(text)) Schutz.prefs(this).let { it.edit().putLong("versuche", it.getLong("versuche", 0) + 1).apply() }
    }

    private fun zeigen(text: String): Boolean {
        val jetzt = System.currentTimeMillis()
        val neu = jetzt - letzteSperre > 3000
        if (neu) Toast.makeText(this, text, Toast.LENGTH_LONG).show()
        letzteSperre = jetzt
        return neu
    }

    /** Zeigt die Seite etwas, womit sich der Schutz abschalten liesse? Dann der Grund (Schlüssel in Texte.kt). */
    private fun gefahr(pkg: String, c: Schutz.Cfg): String? {
        val wurzel = rootInActiveWindow ?: return null
        if (wurzel.packageName?.toString() !in EINSTELLUNGEN) return null
        val texte = ArrayList<String>()
        sammeln(wurzel, texte, 0)
        val alles = texte.joinToString("\n").lowercase()
        val lumen = alles.contains("lumen")
        if (pkg == VPN_DIALOG) return when {
            lumen -> if (Systemfilter.laeuft && TRENNEN.any { alles.contains(it) }) "geschuetzt" else null // Lumen einschalten ist erlaubt
            c.vpnSperren && alles.contains("vpn") -> "vpn"
            else -> null
        }
        // «Privates DNS» von Hand setzen ginge am Systemfilter vorbei
        if (c.systemWide && !Systemfilter.privatesDnsFest(this) && PRIVATES_DNS.any { alles.contains(it) } && HOSTNAME.any { alles.contains(it) }) return "dnsFest"
        if (!lumen) return null
        // Seite des Lumen-Wächters in den Bedienungshilfen (dort liesse er sich ausschalten). Die Liste davor bleibt offen,
        // damit andere Bedienungshilfen wie Vorlesen oder grosse Schrift erreichbar sind.
        val waechter = NAMEN.any { n -> val i = alles.indexOf(n); i >= 0 && (alles.indexOf(n, i + n.length) >= 0 || GEFAHR.any { alles.contains(it) }) }
        if (waechter || BESCHREIBUNGEN.any { alles.contains(it) }) return "geschuetzt"
        // Löschschutz von Lumen: ausschalten nicht, wieder einschalten schon. Die Seite zählt an ihrem Namen, denn ab Android 14
        // sieht eine Bedienungshilfe den Knopf «Deaktivieren» dort nicht mehr.
        if (fenster.contains("DeviceAdminAdd")) return if (Schutz.adminAn(this)) "geschuetzt" else null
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

    override fun onInterrupt() {}
}
