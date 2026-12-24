package ch.lumenapp.lumen

import android.app.AppOpsManager
import android.app.role.RoleManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Canvas
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.Uri
import android.net.VpnService
import android.os.Build
import android.os.PowerManager
import android.os.SystemClock
import android.provider.Settings
import android.util.Base64
import android.util.Log
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.util.Calendar
import kotlin.concurrent.thread

/**
 * Schutz auf Android (wie der Wächter am Mac): App-Sperren, Zeitlimits, Sperrzeit, Systemfilter, Löschschutz.
 * Die Einstellungen kommen aus Lumen (Node) und liegen zusätzlich hier, damit der Wächter auch ohne
 * offenes Lumen arbeitet.
 */
object Schutz {
    data class Cfg(
        val enabled: Boolean, val blocked: Set<String>, val limits: Map<String, Int>, val quietFrom: String, val quietTo: String,
        val browserSperre: Boolean, val systemWide: Boolean, val geschuetzt: Boolean, val vpnSperren: Boolean, val ausnahmen: Set<String>, val roh: JSONObject, val entfernen: Boolean, val kind: Boolean, val bilder: Set<String>
    )

    @Volatile private var cache: Cfg? = null
    @Volatile private var cacheStand = -1L
    // Mac-Namen der gesperrten Browser: dann sind auf Android alle anderen Browser gesperrt
    private val MAC_BROWSER = setOf("safari", "google chrome", "firefox", "microsoft edge", "opera", "brave browser", "vivaldi", "arc", "tor browser", "duckduckgo", "chromium")

    fun prefs(ctx: Context) = ctx.getSharedPreferences("schutz", Context.MODE_PRIVATE)

    fun cfg(ctx: Context): Cfg {
        val p = prefs(ctx)
        val stand = p.getLong("stand", 0)
        // Das Entfernen ist bestätigt: Bis Android gefragt hat, wehrt der Wächter den Löschen-Dialog nicht ab, auch wenn Lumen inzwischen Einstellungen schickt
        val entfernen = System.currentTimeMillis() < p.getLong("entfernenBis", 0)
        cache?.let { if (stand == cacheStand && it.entfernen == entfernen) return it }
        val o = try { JSONObject(p.getString("s", "{}")!!) } catch (e: Exception) { JSONObject() }
        val blocked = HashSet<String>()
        o.optJSONArray("blockedApps")?.let { a -> for (i in 0 until a.length()) blocked.add(a.optString(i).lowercase()) }
        val ausnahmen = HashSet<String>()
        o.optJSONArray("ausnahmen")?.let { a -> for (i in 0 until a.length()) ausnahmen.add(a.optString(i).lowercase()) }
        val bilder = HashSet<String>() // Apps, in denen Lumen Bilder prüft (Bildwaechter.kt)
        if (o.optBoolean("bilderAn", false)) o.optJSONArray("bilderApps")?.let { a -> for (i in 0 until a.length()) bilder.add(a.optString(i)) }
        val limits = HashMap<String, Int>()
        o.optJSONArray("appLimits")?.let { a -> for (i in 0 until a.length()) a.optJSONObject(i)?.let { l -> limits[l.optString("app").lowercase()] = l.optInt("minutes") } }
        val c = Cfg(o.optBoolean("enabled", true), blocked, limits, o.optString("quietFrom"), o.optString("quietTo"),
            blocked.any { it in MAC_BROWSER } || o.optBoolean("fremdeBrowser", true), o.optBoolean("systemWide", true), o.optBoolean("geschuetzt", false) && !entfernen,
            o.optBoolean("vpnSperren", true), ausnahmen, o, entfernen, o.optBoolean("kind", false), bilder)
        cache = c; cacheStand = stand
        return c
    }

    /** Handy eines Kindes, oder die Eltern richten es gerade ein */
    fun kind(ctx: Context) = cfg(ctx).kind || System.currentTimeMillis() < prefs(ctx).getLong("kindBis", 0)

    fun inSperrzeit(c: Cfg): Boolean {
        fun m(x: String) = Regex("^(\\d{1,2}):(\\d{2})$").find(x)?.groupValues?.let { it[1].toInt() * 60 + it[2].toInt() }
        val f = m(c.quietFrom) ?: return false; val t = m(c.quietTo) ?: return false
        if (f == t) return false
        val k = Calendar.getInstance(); val n = k.get(Calendar.HOUR_OF_DAY) * 60 + k.get(Calendar.MINUTE)
        return if (f < t) n in f until t else n >= f || n < t
    }

    // ---------- von Node ----------
    fun vonNode(a: MainActivity, m: JSONObject) {
        when (m.optString("op")) {
            "einstellungen" -> {
                val s = m.optJSONObject("s") ?: return
                val p = prefs(a)
                if (p.getString("s", "") == s.toString()) return
                p.edit().putString("s", s.toString()).putLong("stand", System.currentTimeMillis()).apply()
                Systemfilter.einstellungenGeaendert(a)
            }
            "sprache" -> Texte.setzen(a, m.optString("sprache"))
            "ausGemeldet" -> prefs(a).let { it.edit().putInt("ausMinuten", maxOf(0, it.getInt("ausMinuten", 0) - m.optInt("minuten"))).apply() }
            "entfernen" -> entfernen(a)
            "kind" -> if (m.optString("was") == "ende") { prefs(a).edit().remove("kindBis").commit(); Loeschschutz.ausschalten(a) }
                else prefs(a).edit().putLong("kindBis", System.currentTimeMillis() + 60 * 60_000).commit()
            "dateiWeg" -> Dateien.ausDownloads(a, m.optString("path"))
            "ablegen" -> Dateien.inDownloads(a, m.optString("path"))
            "updateBereit" -> Aktualisieren.bereit(a, m.optString("datei"), m.optString("version"))
        }
    }

    /** Der Antrag ist bestätigt: Schutz ganz aufheben, dann fragt Android selbst, ob Lumen gelöscht werden soll. */
    private fun entfernen(a: MainActivity) {
        val p = prefs(a)
        val s = try { JSONObject(p.getString("s", "{}")!!) } catch (e: Exception) { JSONObject() }
        p.edit().putString("s", s.put("geschuetzt", false).toString()).putBoolean("filterGewollt", false).putLong("entfernenBis", System.currentTimeMillis() + 3 * 60_000).putLong("stand", System.currentTimeMillis()).commit()
        Systemfilter.ausschalten()
        Loeschschutz.aufheben(a)
    }

    fun anfrage(a: MainActivity, m: JSONObject, antwort: (Any?) -> Unit) {
        when (m.optString("op")) {
            "apps" -> thread { val l = appListe(a); a.runOnUiThread { antwort(l) } }
            // Womit sich die Vertrauensperson im Notfall erreichen lässt (helferCmd in main.js)
            "wege" -> antwort(JSONArray(listOf("tel:117", "sms:117", "whatsapp://send").filter { Intent(Intent.ACTION_VIEW, Uri.parse(it)).resolveActivity(a.packageManager) != null }.map { it.substringBefore(':') }))
            "wlan" -> antwort(wlan(a))
            "status" -> antwort(status(a))
            // «Eltern fragen»: Das Kind wählt selbst, womit es die Nachricht schickt
            "teilen" -> antwort(try {
                a.startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, m.optString("text")), null)); true
            } catch (e: Exception) { false })
            else -> antwort(null)
        }
    }

    /** Router und Namensserver des verbundenen WLANs (oder Netzwerkkabels) für «Zuhause schützen»; ohne WLAN leer. */
    private fun wlan(ctx: Context): JSONObject {
        val o = JSONObject()
        try {
            val cm = ctx.getSystemService(ConnectivityManager::class.java)
            @Suppress("DEPRECATION")
            for (n in cm.allNetworks) {
                val c = cm.getNetworkCapabilities(n) ?: continue
                if (c.hasTransport(NetworkCapabilities.TRANSPORT_VPN)) continue
                if (!c.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) && !c.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET)) continue
                val l = cm.getLinkProperties(n) ?: continue
                val gw = l.routes.firstOrNull { it.isDefaultRoute && it.gateway is java.net.Inet4Address }?.gateway?.hostAddress ?: continue
                o.put("gw", gw).put("dns", JSONArray(l.dnsServers.mapNotNull { it.hostAddress }))
                // Vom Router verteilt (gilt für alle Geräte) oder nur in diesem Handy eingetragen? Das verrät Android erst ab Version 11.
                o.put("dhcp", Build.VERSION.SDK_INT >= 30 && l.dhcpServerAddress != null)
                break
            }
        } catch (e: Exception) { Log.w("Lumen", "WLAN", e) }
        return o
    }

    /** Alle Apps mit Symbol (für die Liste «Apps sperren» in den Einstellungen). */
    fun appListe(ctx: Context): JSONArray {
        val pm = ctx.packageManager
        val i = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
        val l = pm.queryIntentActivities(i, 0).map { it.activityInfo.packageName }.distinct().filter { it != ctx.packageName }
        val out = l.mapNotNull { pkg ->
            try {
                val ai = pm.getApplicationInfo(pkg, 0)
                val name = pm.getApplicationLabel(ai).toString()
                JSONObject().put("pkg", pkg).put("label", name).put("icon", symbol(pm.getApplicationIcon(ai)))
                    .put("bilder", if (!Bildwaechter.geht || Bildwaechter.privat(ctx, pkg, name)) "nie" else if (Bildwaechter.vorschlag(pkg)) "vorschlag" else "ja")
            } catch (e: Exception) { null }
        }.sortedBy { it.optString("label").lowercase() }
        return JSONArray(out)
    }

    private fun symbol(d: android.graphics.drawable.Drawable): String = try {
        val b = Bitmap.createBitmap(64, 64, Bitmap.Config.ARGB_8888)
        d.setBounds(0, 0, 64, 64); d.draw(Canvas(b))
        val o = ByteArrayOutputStream(); b.compress(Bitmap.CompressFormat.PNG, 90, o)
        "data:image/png;base64," + Base64.encodeToString(o.toByteArray(), Base64.NO_WRAP)
    } catch (e: Exception) { "" }

    /** Alle Browser auf dem Gerät (ausser Lumen). */
    fun browser(ctx: Context): Set<String> {
        val i = Intent(Intent.ACTION_VIEW, Uri.parse("https://example.com"))
        return ctx.packageManager.queryIntentActivities(i, PackageManager.MATCH_ALL).map { it.activityInfo.packageName }.toSet() - ctx.packageName
    }

    /** Alle Apps, die ein VPN aufbauen können (ausser Lumen): sie würden den Systemfilter ersetzen. */
    fun vpnApps(ctx: Context): Set<String> = try {
        ctx.packageManager.queryIntentServices(Intent("android.net.VpnService"), PackageManager.MATCH_ALL).map { it.serviceInfo.packageName }.toSet() - ctx.packageName
    } catch (e: Exception) { emptySet() }

    // ---------- War der Wächter aus? ----------
    // Der Wächter schreibt jede Minute ein Lebenszeichen. Gezählt wird nur Zeit, in der das Handy wach war
    // (uptimeMillis steht im Tiefschlaf still); nach einem Neustart beginnt die Zählung neu.
    private fun start(ctx: Context) = try { Settings.Global.getInt(ctx.contentResolver, Settings.Global.BOOT_COUNT) } catch (e: Exception) { 0 }
    fun puls(ctx: Context) { prefs(ctx).edit().putLong("puls", SystemClock.uptimeMillis()).putInt("pulsStart", start(ctx)).apply() }
    fun luecke(ctx: Context): Int {
        val p = prefs(ctx)
        val puls = p.getLong("puls", 0)
        if (puls == 0L || p.getInt("pulsStart", -1) != start(ctx) || !cfg(ctx).geschuetzt) { puls(ctx); return p.getInt("ausMinuten", 0) }
        val min = ((SystemClock.uptimeMillis() - puls) / 60000).toInt()
        if (min < 2) return p.getInt("ausMinuten", 0)
        val summe = p.getInt("ausMinuten", 0) + min
        p.edit().putInt("ausMinuten", summe).putLong("puls", puls + min * 60000L).apply()
        return summe
    }

    /** Nutzungszeit von heute in Sekunden, je App. */
    private fun nutzung(ctx: Context): JSONObject {
        val p = prefs(ctx); val o = JSONObject()
        if (p.getString("tag", "") == heute()) for ((k, v) in p.all) if (k.startsWith("z:") && v is Long && k != "z:" + ctx.packageName) o.put(k.substring(2), v)
        return o
    }
    fun heute(): String = java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.ROOT).format(java.util.Date())

    // ---------- Status für die Seite «Schutz auf diesem Handy» ----------
    fun waechterAn(ctx: Context): Boolean {
        val l = Settings.Secure.getString(ctx.contentResolver, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES) ?: return false
        return l.split(':').any { it.startsWith(ctx.packageName + "/") }
    }
    fun akkuOk(ctx: Context) = (ctx.getSystemService(Context.POWER_SERVICE) as PowerManager).isIgnoringBatteryOptimizations(ctx.packageName)

    fun standardBrowser(ctx: Context) = try { ctx.getSystemService(RoleManager::class.java).isRoleHeld(RoleManager.ROLE_BROWSER) } catch (e: Exception) { false }
    /** Ab Android 13 sperrt Android die Bedienungshilfe für Apps, die nicht aus einem App-Laden kommen, bis man es in der App-Info erlaubt. */
    private fun eingeschraenkt(ctx: Context) = Build.VERSION.SDK_INT >= 33 && try {
        ctx.getSystemService(AppOpsManager::class.java).unsafeCheckOpNoThrow("android:access_restricted_settings", android.os.Process.myUid(), ctx.packageName) != AppOpsManager.MODE_ALLOWED
    } catch (e: Exception) { false }

    fun status(ctx: Context): JSONObject = JSONObject()
        .put("waechter", waechterAn(ctx)).put("play", BuildConfig.PLAY && !Loeschschutz.erlaubt(ctx)).put("kind", kind(ctx)).put("admin", Loeschschutz.an(ctx)).put("filter", Systemfilter.laeuft)
        .put("filterBereit", VpnService.prepare(ctx) == null).put("akku", akkuOk(ctx))
        .put("geschuetzt", cfg(ctx).geschuetzt).put("privatesDns", Systemfilter.privatesDnsFest(ctx))
        .put("standard", standardBrowser(ctx)).put("eingeschraenkt", !waechterAn(ctx) && eingeschraenkt(ctx))
        .put("bilderGeht", Bildwaechter.geht).put("bilder", JSONArray(cfg(ctx).bilder.filter { Bildwaechter.geht && installiert(ctx, it) }.map { name(ctx, it) }.sorted()))
        .put("nutzung", nutzung(ctx)).put("lumenSek", if (prefs(ctx).getString("tag", "") == heute()) prefs(ctx).getLong("z:" + ctx.packageName, 0) else 0)
        .put("ausMinuten", if (Waechter.verbunden) prefs(ctx).getInt("ausMinuten", 0) else luecke(ctx))

    private fun installiert(ctx: Context, pkg: String) = try { ctx.packageManager.getApplicationInfo(pkg, 0); true } catch (e: Exception) { false }
    private fun name(ctx: Context, pkg: String) = ctx.packageManager.getApplicationLabel(ctx.packageManager.getApplicationInfo(pkg, 0)).toString()

    /** Android-Liste der Bedienungshilfen; der Lumen-Wächter wird kurz hervorgehoben, wo der Hersteller das vorsieht. */
    fun waechterSeite(a: MainActivity) = Zustimmung.fragen(a, "waechter") { if (it) waechterOeffnen(a) }
    private fun waechterOeffnen(a: MainActivity) {
        val name = ComponentName(a, Waechter::class.java).flattenToString()
        a.startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).putExtra(":settings:fragment_args_key", name)
            .putExtra(":settings:show_fragment_args", android.os.Bundle().apply { putString(":settings:fragment_args_key", name) }))
    }

    // ---------- Befehle aus der Seite ----------
    fun vonSeite(a: MainActivity, wc: Wc, m: JSONObject, antwort: (Any?) -> Unit) {
        when (m.optString("a")) {
            "status" -> antwort(status(a))
            "waechter" -> { waechterSeite(a); antwort(true) }
            "bilderFragen" -> Zustimmung.fragen(a, "bilder") { ok -> antwort(ok) }
            "appInfo" -> { a.startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + a.packageName))); antwort(true) }
            "standard" -> a.standardFragen { ok -> antwort(ok) }
            "admin" -> { Loeschschutz.einschalten(a); antwort(true) }
            "filter" -> a.systemfilterStarten { ok -> antwort(ok) }
            "akku" -> {
                // Google Play erlaubt die direkte Frage nur wenigen Apps: dort die Android-Liste öffnen
                if (BuildConfig.PLAY) a.startActivity(Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS))
                else try { a.startActivity(Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + a.packageName))) }
                catch (e: Exception) { a.startActivity(Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)) }
                antwort(true)
            }
            "dnsEinstellungen" -> { a.startActivity(Intent(Settings.ACTION_WIRELESS_SETTINGS)); antwort(true) }
            else -> antwort(null)
        }
    }
}
