package ch.lumenapp.lumen

import android.accessibilityservice.AccessibilityService
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.VpnService
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.provider.Settings
import android.telecom.TelecomManager
import android.view.accessibility.AccessibilityEvent
import android.widget.Toast

/**
 * Der Lumen-Wächter auf Android (Bedienungshilfe): merkt, welche App vorne ist,
 * sperrt gesperrte Apps, andere Browser und VPN-Apps, setzt Zeitlimits und Sperrzeit durch
 * und schützt die Seiten, auf denen man Lumen abschalten oder löschen könnte (Einstellungsschutz.kt; aus dem Play Store nur beim Handy eines Kindes).
 */
class Waechter : AccessibilityService() {
    companion object {
        /** Läuft der Dienst gerade? (Seiten, Meldungen) */
        @Volatile var verbunden = false
        internal const val VPN_DIALOG = "com.android.vpndialogs"
    }

    private val main = Handler(Looper.getMainLooper())
    private val einstellungen = Einstellungsschutz(this) // in der Play-Fassung nur auf dem Handy eines Kindes (src/play)
    private val bilder = Bildwaechter(this) // Bilder in gewählten Apps (nur Fassung von der Website, src/apk)
    private var vorne = ""
    private var seit = 0L
    private var browser: Set<String> = emptySet()
    private var vpn: Set<String> = emptySet()
    private var nie: Set<String> = emptySet() // Startbildschirm, Telefon (Notruf), Tastatur
    private var listenStand = 0L
    private var letzteSperre = 0L
    private var filterGemeldet = 0L

    private val SYSTEM = setOf("com.android.systemui", "android")
    internal val EINSTELLUNGEN = setOf("com.android.settings", "com.samsung.android.settings", "com.miui.securitycenter", "com.coloros.safecenter", "com.oplus.safecenter",
        "com.google.android.packageinstaller", "com.android.packageinstaller", "com.samsung.android.packageinstaller", "com.miui.packageinstaller",
        "com.google.android.permissioncontroller", "com.android.permissioncontroller", "com.samsung.accessibility", "com.samsung.android.lool", "com.huawei.systemmanager", VPN_DIALOG)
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
        bilder.ende()
        Schutz.puls(this)
        return super.onUnbind(intent)
    }

    override fun onAccessibilityEvent(e: AccessibilityEvent) {
        val pkg = e.packageName?.toString() ?: return
        val c = Schutz.cfg(this)
        val gewechselt = e.eventType == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED
        if (gewechselt) wechsel(pkg)
        if (pkg in EINSTELLUNGEN) { einstellungen.ereignis(e, pkg, c); return }
        bilder.wecken(pkg, c)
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
        bilder.wecken(vorne, c)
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

    internal fun label(pkg: String): String = try { packageManager.getApplicationLabel(packageManager.getApplicationInfo(pkg, 0)).toString() } catch (e: Exception) { pkg }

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

    internal fun zeigen(text: String): Boolean {
        val jetzt = System.currentTimeMillis()
        val neu = jetzt - letzteSperre > 3000
        if (neu) Toast.makeText(this, text, Toast.LENGTH_LONG).show()
        letzteSperre = jetzt
        return neu
    }

    override fun onInterrupt() {}
}
