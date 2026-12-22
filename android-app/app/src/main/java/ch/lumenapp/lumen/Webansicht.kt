package ch.lumenapp.lumen

import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.net.Uri
import android.view.Gravity
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.webkit.WebView
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView

/**
 * Lumen zeigt seine Seiten mit der «Android System WebView» des Handys. Der Play Store hält sie aktuell.
 * Ist sie sehr alt (Handy lange ohne Updates), blieben die Seiten leer: Dann erklärt Lumen, was zu tun ist.
 */
object Webansicht {
    /** Älteste Version, mit der Lumen vollständig geprüft ist (android.yml, Emulator). */
    private const val MINDESTENS = 109
    private const val UEBLICH = "com.google.android.webview"
    private var paket = UEBLICH

    fun aktuell(a: MainActivity): Boolean {
        val v = try {
            WebView.getCurrentWebViewPackage()?.let { paket = it.packageName }
            // Frisch nachsehen: Die Angabe der WebView selbst bleibt stehen, solange Lumen läuft
            a.packageManager.getPackageInfo(paket, 0).versionName
        } catch (e: Exception) { null }
        return (v?.substringBefore('.')?.toIntOrNull() ?: 0) >= MINDESTENS
    }

    fun hinweis(a: MainActivity): ScrollView {
        val dp = a.resources.displayMetrics.density
        fun px(n: Int) = (n * dp).toInt()
        val spalte = LinearLayout(a).apply { orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER_HORIZONTAL; setPadding(px(28), px(48), px(28), px(32)) }
        fun platz(oben: Int) = LinearLayout.LayoutParams(WRAP_CONTENT, WRAP_CONTENT).apply { topMargin = px(oben) }
        spalte.addView(TextView(a).apply {
            text = Texte.t(a, "webAlt"); textSize = 24f; setTypeface(Typeface.SERIF, Typeface.BOLD); setTextColor(Color.parseColor("#26304f")); gravity = Gravity.CENTER
        }, platz(0))
        spalte.addView(TextView(a).apply {
            text = Texte.t(a, "webAltText"); textSize = 17f; setLineSpacing(0f, 1.25f); setTextColor(Color.parseColor("#4a4f63")); gravity = Gravity.CENTER
        }, platz(16))
        spalte.addView(Button(a).apply {
            text = Texte.t(a, "webAltKnopf"); isAllCaps = false; textSize = 17f; setTextColor(Color.WHITE); setPadding(px(24), px(12), px(24), px(12))
            background = android.graphics.drawable.GradientDrawable().apply { setColor(Color.parseColor("#26304f")); cornerRadius = 14 * dp }
            setOnClickListener { storeOeffnen(a) }
        }, platz(28))
        return ScrollView(a).apply { isFillViewport = true; addView(spalte) }
    }

    private fun storeOeffnen(a: MainActivity) {
        for (u in listOf("market://details?id=$paket", "https://play.google.com/store/apps/details?id=$paket"))
            try { a.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(u))); return } catch (e: Exception) { }
        android.widget.Toast.makeText(a, Texte.t(a, "keineApp"), android.widget.Toast.LENGTH_LONG).show()
    }
}
