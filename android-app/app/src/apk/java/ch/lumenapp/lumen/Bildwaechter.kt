package ch.lumenapp.lumen

import android.accessibilityservice.AccessibilityService
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.PixelFormat
import android.graphics.Rect
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.HandlerThread
import android.os.Looper
import android.os.PowerManager
import android.telecom.TelecomManager
import android.util.Log
import android.view.Display
import android.view.Gravity
import android.view.View
import android.view.WindowInsets
import android.view.WindowManager
import android.view.accessibility.AccessibilityNodeInfo
import android.view.accessibility.AccessibilityWindowInfo
import android.widget.Button
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import androidx.annotation.RequiresApi
import org.tensorflow.lite.Interpreter
import java.nio.ByteBuffer
import java.nio.ByteOrder

/**
 * Bilder in anderen Apps prüfen (nur in der Fassung von der Website). Lumen schaut nur hin, solange eine der gewählten Apps
 * zu sehen ist, und zeigt dabei immer ein kleines Zeichen. Jedes Bild wird auf dem Handy geprüft und gleich verworfen:
 * nichts wird gespeichert oder verschickt. Banken, Mail und private Chats lassen sich nicht wählen (privat).
 * Ab Android 14 sieht Lumen das einzelne Fenster, auch unter der eigenen Abdeckung, und deckt es zu. Auf Android 11 bis 13
 * gibt es nur ein Bild vom ganzen Schirm: dort schliesst Lumen die App.
 */
class Bildwaechter(private val w: Waechter) {
    companion object {
        @Volatile private var kaputt = false // dieses Handy kann die Bilderkennung nicht laden: dann bietet Lumen sie auch nicht an
        val geht get() = Build.VERSION.SDK_INT >= 30 && !kaputt
        private const val TAG = "LumenBilder"
        private const val G = 224
        /** Vorschlag beim ersten Einschalten: soziale Netzwerke und Video-Apps */
        private val VORSCHLAG = setOf("com.instagram.android", "com.instagram.barcelona", "com.instagram.lite", "com.facebook.katana", "com.facebook.lite", "com.zhiliaoapp.musically", "com.ss.android.ugc.trill",
            "com.google.android.youtube", "com.twitter.android", "com.reddit.frontpage", "com.pinterest", "com.snapchat.android", "com.tumblr", "xyz.blueskyweb.app", "org.joinmastodon.android",
            "com.dailymotion.dailymotion", "com.vimeo.android.videoapp", "tv.twitch.android.app", "com.ninegag.android.app", "com.imgur.mobile", "com.bd.nproject", "sg.bigo.live", "com.vkontakte.android")
        private val PRIVAT = Regex("(^|[^a-z])(dialer|contacts|stk|whatsapp|signal|securesms|threema|telegram|messenger|messages|messaging|messaggi|nachrichten|orca|viber|wire|element|skype|teams|slack|" +
            "(e-?)?mail|gmail|outlook|gm|protonmail|bitwarden|1password|keepass\\w*|lastpass|dashlane|authenticator\\d*|passw\\w*|health|gesundheit|santé|salute|" +
            "wallet|walletnfcrel|twint|paypal|revolut|wise|neon|yuh|klarna|n26|postfinance|raiffeisen|ubs|zkb|bcv|bcge|ing|commerzbank|sparkasse|volksbank|postbank)([^a-z]|$)|bank|banca|banque")

        /** Diese Apps prüft Lumen nie, auch wenn sie jemand einträgt: Telefon, Nachrichten, Mail, Banken, Passwörter, Gesundheit. */
        fun privat(ctx: Context, pkg: String, label: String): Boolean {
            if (pkg in VORSCHLAG) return false
            if (pkg in schreibApps(ctx) || pkg == telefon(ctx)) return true
            return PRIVAT.containsMatchIn(pkg.lowercase()) || PRIVAT.containsMatchIn(label.lowercase())
        }
        private fun telefon(ctx: Context) = try { ctx.getSystemService(TelecomManager::class.java).defaultDialerPackage } catch (e: Exception) { null }
        fun vorschlag(pkg: String) = pkg in VORSCHLAG

        private var schreib: Set<String> = emptySet()
        private var schreibStand = 0L
        /** Apps, die Mails oder SMS schreiben können: Android kennt sie selbst */
        @Synchronized private fun schreibApps(ctx: Context): Set<String> {
            val jetzt = System.currentTimeMillis()
            if (jetzt - schreibStand > 60000) {
                schreibStand = jetzt
                schreib = listOf("mailto:a@example.com", "smsto:0").flatMap { u -> try { ctx.packageManager.queryIntentActivities(Intent(Intent.ACTION_SENDTO, Uri.parse(u)), 0) } catch (e: Exception) { emptyList() } }
                    .map { it.activityInfo.packageName }.toSet()
            }
            return schreib
        }
    }

    private class Ziel(val id: Int, val pkg: String, val rahmen: Rect, val fenster: AccessibilityWindowInfo)

    private val main = Handler(Looper.getMainLooper())
    private val wm by lazy { w.getSystemService(WindowManager::class.java) } // erst, wenn der Dienst läuft
    private var faden: HandlerThread? = null
    private var hinten: Handler? = null
    private var netz: Interpreter? = null
    @Volatile private var laeuft = false
    private var namen = HashMap<String, Boolean>() // App → privat?
    private var namenStand = 0L

    // ---------- Wann geprüft wird ----------
    /** Bei jedem Ereignis und im Takt des Wächters: Ist eine gewählte App zu sehen, beginnt die Prüfung. */
    fun wecken(pkg: String, c: Schutz.Cfg) {
        if (!geht || laeuft || !c.enabled || pkg !in c.bilder) return
        if (faden == null) { faden = HandlerThread("lumen-bilder").also { it.start() }; hinten = Handler(faden!!.looper) }
        laeuft = true
        hinten!!.post { sauber.clear(); runde() }
    }

    fun ende() {
        laeuft = false
        main.post { abdeckungWeg(); zeichenWeg() }
        hinten?.post { try { netz?.close() } catch (e: Exception) { }; netz = null }
        faden?.quitSafely(); faden = null; hinten = null
    }

    private fun erlaubt(pkg: String, c: Schutz.Cfg): Boolean {
        if (pkg !in c.bilder || pkg == w.packageName || pkg in w.EINSTELLUNGEN) return false
        val jetzt = System.currentTimeMillis()
        if (jetzt - namenStand > 60000) { namen.clear(); namenStand = jetzt }
        return !namen.getOrPut(pkg) { privat(w, pkg, w.label(pkg)) }
    }

    /**
     * Das Fenster, das jetzt drankommt. Sind mehrere zu sehen (geteilter Schirm, Fenster über der App), wechseln sie sich ab;
     * nach einem Treffer bleibt es beim selben. Verdeckt gerade etwas anderes die App (Android 11 bis 13), gibt es nichts zu prüfen.
     */
    private fun ziel(c: Schutz.Cfg): Ziel? {
        val alle = try { w.windows } catch (e: Exception) { return null }
        val l = alle.filter { it.type == AccessibilityWindowInfo.TYPE_APPLICATION }.sortedByDescending { it.layer }.mapNotNull { f ->
            val pkg = f.root?.packageName?.toString()
            if (pkg == null || !erlaubt(pkg, c)) return@mapNotNull null
            val r = Rect().also { f.getBoundsInScreen(it) }
            if (Build.VERSION.SDK_INT < 34) for (o in alle) {
                if (o.layer <= f.layer || o.type == AccessibilityWindowInfo.TYPE_ACCESSIBILITY_OVERLAY) continue
                val x = Rect().also { o.getBoundsInScreen(it) }
                if (!x.intersect(r)) continue
                if (o.type == AccessibilityWindowInfo.TYPE_INPUT_METHOD) r.bottom = minOf(r.bottom, x.top)
                else if (x.width().toLong() * x.height() * 4 > r.width().toLong() * r.height()) return@mapNotNull null
            }
            if (r.width() < dp(80) || r.height() < dp(80)) null else Ziel(f.id, pkg, r, f)
        }
        if (l.isEmpty()) return null
        if (treffer > 0 || abdeckung != null) l.firstOrNull { it.id == zuletzt }?.let { return it }
        return l[reihe++ % l.size].also { zuletzt = it.id }
    }
    private var reihe = 0
    private var zuletzt = -1

    private var treffer = 0
    private var ruhig = 0
    private fun runde() {
        if (!laeuft) return
        val c = Schutz.cfg(w)
        val z = if (c.enabled && w.getSystemService(PowerManager::class.java)?.isInteractive != false) ziel(c) else null
        if (z == null || !netzDa()) { laeuft = false; treffer = 0; main.post { abdeckungWeg(); zeichenWeg() }; return }
        main.post { if (laeuft) { zeichen(z.rahmen); if (abdeckung != null) abdecken(z) } }
        aufnehmen(z) { b ->
            if (b == null) { weiter(3000); return@aufnehmen } // geschützter Inhalt oder Android war beschäftigt
            val zu = abdeckung != null
            val start = System.currentTimeMillis()
            val geprueft = pruefen(z.id, b, zu || treffer > 0)
            b.recycle()
            if (geprueft < 0) { ruhig++; treffer = 0; if (zu && ++frei >= 2) { frei = 0; main.post { abdeckungWeg() } } }
            else { ruhig = 0; frei = 0; treffer++ }
            if (BuildConfig.DEBUG && letzteTeile > 0) Log.i(TAG, "${z.pkg}: $letzteTeile Teile in ${System.currentTimeMillis() - start} ms, " + if (geprueft < 0) "ok" else "Treffer Teil $geprueft")
            when {
                zu -> weiter(700)
                // Bestätigen mit einem frischen Bild (vermeidet Fehlalarme durch Zwischenzustände)
                treffer == 1 -> weiter(400)
                treffer >= 2 -> { treffer = 0; melden(z); weiter(700) }
                else -> weiter(if (letzteTeile > 0) 1000 else 1800)
            }
        }
    }
    private var frei = 0
    private fun weiter(ms: Long) { hinten?.postDelayed({ runde() }, ms) }

    private fun melden(z: Ziel) {
        Log.i(TAG, "Treffer in ${z.pkg}")
        main.post {
            if (Build.VERSION.SDK_INT >= 34) abdecken(z)
            else { w.performGlobalAction(AccessibilityService.GLOBAL_ACTION_HOME); w.zeigen(Texte.t(w, "bildGeschlossen", w.label(z.pkg))) }
        }
    }

    // ---------- Bild holen und prüfen ----------
    private fun aufnehmen(z: Ziel, fertig: (Bitmap?) -> Unit) {
        if (Build.VERSION.SDK_INT < 30) return fertig(null)
        val h = hinten ?: return
        try {
            val r = Antwort(if (Build.VERSION.SDK_INT >= 34) null else z.rahmen, fertig)
            if (Build.VERSION.SDK_INT >= 34) w.takeScreenshotOfWindow(z.id, { h.post(it) }, r)
            else w.takeScreenshot(Display.DEFAULT_DISPLAY, { h.post(it) }, r)
        } catch (e: Exception) { Log.w(TAG, "Aufnahme", e); fertig(null) }
    }
    @RequiresApi(30)
    private inner class Antwort(private val ausschnitt: Rect?, private val fertig: (Bitmap?) -> Unit) : AccessibilityService.TakeScreenshotCallback {
        override fun onSuccess(s: AccessibilityService.ScreenshotResult) {
            val b = try {
                val hart = Bitmap.wrapHardwareBuffer(s.hardwareBuffer, s.colorSpace)
                val ganz = hart?.copy(Bitmap.Config.ARGB_8888, false); hart?.recycle()
                ganz?.let { g -> klein(g, ausschnitt).also { g.recycle() } }
            } catch (e: Exception) { Log.w(TAG, "Bild", e); null } finally { s.hardwareBuffer.close() }
            fertig(b)
        }
        override fun onFailure(errorCode: Int) { if (BuildConfig.DEBUG) Log.i(TAG, "kein Bild: $errorCode"); fertig(null) }
    }

    private val glatt = Paint(Paint.FILTER_BITMAP_FLAG)
    /** In zwei Schritten verkleinern, damit nichts ausfranst: hochkant 448 × 896, quer 896 × 448 */
    private fun klein(b: Bitmap, aus: Rect?): Bitmap {
        val r = Rect(0, 0, b.width, b.height); if (aus != null && !r.intersect(aus)) return Bitmap.createBitmap(2 * G, 2 * G, Bitmap.Config.ARGB_8888)
        val hoch = r.height() >= r.width()
        val bw = if (hoch) 2 * G else 4 * G; val bh = if (hoch) 4 * G else 2 * G
        val mitte = Bitmap.createBitmap(bw * 2, bh * 2, Bitmap.Config.ARGB_8888)
        Canvas(mitte).apply { drawColor(Color.WHITE); drawBitmap(b, r, Rect(0, 0, bw * 2, bh * 2), glatt) }
        return Bitmap.createScaledBitmap(mitte, bw, bh, true).also { if (it !== mitte) mitte.recycle() }
    }

    private val sauber = HashMap<Int, Int>() // Fenster und Teil → Fingerabdruck, der zuletzt unauffällig war
    private var letzteTeile = 0
    private val teil = Bitmap.createBitmap(G, G, Bitmap.Config.ARGB_8888)
    private val punkte = IntArray(G * G)
    private val ein: ByteBuffer = ByteBuffer.allocateDirect(G * G * 3 * 4).order(ByteOrder.nativeOrder())
    private val werte = FloatArray(G * G * 3)
    private val aus = Array(1) { FloatArray(5) }

    /** Das ganze Bild, drei Hälften und vier Viertel; nur was sich geändert hat. Gibt den auffälligen Teil zurück oder -1. */
    private fun pruefen(fenster: Int, b: Bitmap, alles: Boolean): Int {
        if (sauber.size > 200) sauber.clear()
        val hoch = b.height >= b.width
        fun q(x: Int, y: Int, l: Int, k: Int) = if (hoch) Rect(x * G, y * G, (x + l) * G, (y + k) * G) else Rect(y * G, x * G, (y + k) * G, (x + l) * G)
        val teile = if (b.width == b.height) listOf(Rect(0, 0, b.width, b.height)) else
            listOf(q(0, 0, 2, 4), q(0, 0, 2, 2), q(0, 1, 2, 2), q(0, 2, 2, 2), q(0, 0, 1, 2), q(1, 0, 1, 2), q(0, 2, 1, 2), q(1, 2, 1, 2))
        letzteTeile = 0
        for ((i, r) in teile.withIndex()) {
            Canvas(teil).drawBitmap(b, r, Rect(0, 0, G, G), glatt)
            teil.getPixels(punkte, 0, G, 0, 0, G, G)
            var f = b.width; var n = 0
            while (n < punkte.size) { f = f * 31 + (punkte[n] and 0xF0F0F0); n += 37 }
            if (!alles && sauber[fenster * 8 + i] == f) continue
            sauber.remove(fenster * 8 + i); letzteTeile++
            if (auffaellig(b, r, i >= 4)) return i
            sauber[fenster * 8 + i] = f
        }
        return -1
    }

    /**
     * Beim ersten Verdacht schaut Lumen denselben Teil dreimal anders an: gespiegelt, näher und verschoben. Nur wenn das Urteil dabei
     * bleibt und Hauttöne zu sehen sind, zählt es. Das Netz hält sonst zu oft Blüten, Schnee oder Sterne für etwas Anstössiges:
     * Von 639 harmlosen Bildern im Vollbild fielen vorher 47 auf, so sind es noch rund 20.
     */
    private fun auffaellig(b: Bitmap, r: Rect, viertel: Boolean): Boolean {
        if (BuildConfig.DEBUG && punkte.count { (it and 0xFFFFFF) == 0xFF00FF } > punkte.size / 2) return true // Prüfbild für den Emulator
        val grenze = if (viertel) 0.9f else 0.8f
        val erst = urteil()
        if (erst < grenze) return false
        val (haut, farbig) = hautton()
        if (farbig && haut < 0.1f) return false
        val w = r.width(); val h = r.height(); var summe = erst; var kleinstes = erst
        for ((a, spiegel) in listOf(Rect(r) to true, Rect(r.left + w / 10, r.top + h / 10, r.right - w / 10, r.bottom - h / 10) to false, Rect(r.left + w / 16, r.top + h / 8, r.right, r.bottom) to true)) {
            Canvas(teil).apply { if (spiegel) scale(-1f, 1f, G / 2f, 0f); drawBitmap(b, a, Rect(0, 0, G, G), glatt) }
            teil.getPixels(punkte, 0, G, 0, 0, G, G)
            val u = urteil(); summe += u; kleinstes = minOf(kleinstes, u)
        }
        return kleinstes >= 0.6f && summe / 4 >= if (farbig) grenze else 0.95f
    }

    /** Wie sicher das Netz etwas Anstössiges sieht (0 bis 1), für die Punkte im Speicher */
    private fun urteil(): Float {
        val n = netz ?: return 0f
        for (i in punkte.indices) { val p = punkte[i]; werte[i * 3] = (p shr 16 and 255) / 255f; werte[i * 3 + 1] = (p shr 8 and 255) / 255f; werte[i * 3 + 2] = (p and 255) / 255f }
        ein.rewind(); ein.asFloatBuffer().put(werte)
        n.run(ein, aus)
        val (_, hentai, _, porn, sexy) = aus[0]
        return maxOf(porn + hentai, sexy, porn + hentai + sexy - 0.1f)
    }

    /** Anteil der Hauttöne (hell bis dunkel, über Farbwerte ohne Helligkeit) und ob das Bild überhaupt farbig ist */
    private fun hautton(): Pair<Float, Boolean> {
        var haut = 0; var n = 0; var satt = 0L; var i = 0
        while (i < punkte.size) {
            val p = punkte[i]; val r = p shr 16 and 255; val g = p shr 8 and 255; val b = p and 255
            val cb = 128 - 0.169f * r - 0.331f * g + 0.5f * b; val cr = 128 + 0.5f * r - 0.419f * g - 0.081f * b
            if (cb > 77 && cb <= 127 && cr >= 133 && cr <= 177 && r * 0.299f + g * 0.587f + b * 0.114f > 40) haut++
            val hoch = maxOf(r, g, b); if (hoch > 0) satt += (hoch - minOf(r, g, b)) * 255 / hoch
            n++; i += 17
        }
        return haut / n.toFloat() to (satt / n >= 15)
    }

    private fun netzDa(): Boolean {
        if (netz != null) return true
        return try {
            val d = w.assets.open("bilder.tflite").use { it.readBytes() }
            netz = Interpreter(ByteBuffer.allocateDirect(d.size).order(ByteOrder.nativeOrder()).apply { put(d); rewind() }, Interpreter.Options().setNumThreads(2)); true
        } catch (e: Throwable) { Log.w(TAG, "Bilderkennung", e); kaputt = true; false } // Handy kann sie nicht laden: Lumen läuft ohne weiter
    }

    // ---------- Was man sieht ----------
    private var symbol: View? = null
    @Volatile private var abdeckung: View? = null
    private var knopfWeiter: Button? = null
    private fun dp(x: Int) = (x * w.resources.displayMetrics.density).toInt()
    private fun platz(b: Int, h: Int, x: Int, y: Int, mehr: Int) = WindowManager.LayoutParams(b, h, x, y, WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
        WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS or mehr, PixelFormat.TRANSLUCENT).apply {
        gravity = Gravity.TOP or Gravity.START
        if (Build.VERSION.SDK_INT >= 30) layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
    }
    private fun rund(farbe: Int, radius: Int) = GradientDrawable().apply { setColor(farbe); cornerRadius = dp(radius).toFloat() }

    /** Kleines Lumen-Zeichen am rechten Rand, solange geprüft wird */
    private fun zeichen(r: Rect) {
        val g = dp(22); val p = platz(g, g, r.right - g - dp(3), r.top + r.height() / 5, WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE)
        try {
            symbol?.let { wm.updateViewLayout(it, p); return }
            val v = ImageView(w).apply { setImageResource(R.drawable.ic_mitteilung); setColorFilter(0xFFFBF4E8.toInt()); background = rund(0xCCA8781F.toInt(), 11); setPadding(dp(4), dp(4), dp(4), dp(4)); contentDescription = Texte.t(w, "bilderZeichen") }
            wm.addView(v, p.apply { title = "LumenZeichen" }); symbol = v
        } catch (e: Exception) { Log.w(TAG, "Zeichen", e) }
    }
    private fun zeichenWeg() { symbol?.let { try { wm.removeView(it) } catch (e: Exception) { } }; symbol = null }

    /** Deckt das Fenster der App zu. Darunter prüft Lumen weiter: Ist das Bild weg, verschwindet die Abdeckung von selbst. */
    private fun abdecken(z: Ziel) {
        val r = Rect(z.rahmen)
        if (Build.VERSION.SDK_INT >= 30) wm.maximumWindowMetrics.let { m -> r.bottom = minOf(r.bottom, m.bounds.bottom - m.windowInsets.getInsets(WindowInsets.Type.navigationBars()).bottom) } // die Tasten von Android bleiben frei
        val p = platz(r.width(), r.height(), r.left, r.top, 0)
        try {
            abdeckung?.let { wm.updateViewLayout(it, p); return }
            val dunkel = 0xFF26304F.toInt()
            val v = LinearLayout(w).apply { orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER; setBackgroundColor(0xFFFBF4E8.toInt()); setPadding(dp(26), dp(26), dp(26), dp(26)); isClickable = true }
            v.addView(ImageView(w).apply { setImageResource(R.mipmap.ic_launcher) }, LinearLayout.LayoutParams(dp(64), dp(64)).apply { bottomMargin = dp(16) })
            v.addView(TextView(w).apply { text = Texte.t(w, "bildTitel"); textSize = 20f; setTextColor(dunkel); gravity = Gravity.CENTER; typeface = android.graphics.Typeface.DEFAULT_BOLD })
            v.addView(TextView(w).apply { text = Texte.t(w, "bildText", w.label(z.pkg)); textSize = 15f; setTextColor(dunkel); gravity = Gravity.CENTER; setPadding(0, dp(8), 0, dp(20)) }, LinearLayout.LayoutParams(-1, -2))
            fun knopf(k: String, haupt: Boolean, tun: () -> Unit) = Button(w).apply {
                text = Texte.t(w, k); isAllCaps = false; textSize = 16f; stateListAnimator = null; setTextColor(if (haupt) Color.WHITE else dunkel); background = rund(if (haupt) 0xFFA8781F.toInt() else 0xFFEFE3CC.toInt(), 14)
                setOnClickListener { tun() }
                v.addView(this, LinearLayout.LayoutParams(minOf(dp(300), r.width() - dp(52)), dp(50)).apply { bottomMargin = dp(10) })
            }
            knopfWeiter = knopf("bildWeiter", true) { hinten?.post { val s = rollbar(z); if (s == null || !s.performAction(AccessibilityNodeInfo.ACTION_SCROLL_FORWARD)) main.post { knopfWeiter?.visibility = View.GONE } } }
            knopf("bildZurueck", false) { w.performGlobalAction(AccessibilityService.GLOBAL_ACTION_BACK) }
            knopf("bildZu", false) { w.performGlobalAction(AccessibilityService.GLOBAL_ACTION_HOME) }
            wm.addView(v, p.apply { title = "LumenAbdeckung" }); abdeckung = v; frei = 0
            if (BuildConfig.DEBUG) v.postDelayed({ val o = IntArray(2); knopfWeiter?.let { it.getLocationOnScreen(o); Log.i(TAG, "Knopf ${o[0] + it.width / 2} ${o[1] + it.height / 2}") } }, 500) // für den Emulator
        } catch (e: Exception) { Log.w(TAG, "Abdeckung", e) }
    }
    private fun abdeckungWeg() { abdeckung?.let { try { wm.removeView(it) } catch (e: Exception) { } }; abdeckung = null; knopfWeiter = null }

    /** Die grösste Fläche, die sich weiterblättern lässt */
    private fun rollbar(z: Ziel): AccessibilityNodeInfo? {
        val offen = ArrayDeque<AccessibilityNodeInfo>(); offen.add(z.fenster.root ?: return null)
        var best: AccessibilityNodeInfo? = null; var flaeche = 0L; var n = 0
        while (offen.isNotEmpty() && n++ < 600) {
            val k = offen.removeFirst()
            if (k.isScrollable && k.actionList.any { it.id == AccessibilityNodeInfo.ACTION_SCROLL_FORWARD }) {
                val r = Rect().also { k.getBoundsInScreen(it) }; val f = r.width().toLong() * r.height()
                if (f > flaeche) { best = k; flaeche = f }
            }
            for (i in 0 until k.childCount) k.getChild(i)?.let { offen.add(it) }
        }
        return best
    }
}
