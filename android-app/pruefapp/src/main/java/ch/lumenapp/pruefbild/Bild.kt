package ch.lumenapp.pruefbild

import android.app.Activity
import android.content.Intent
import android.graphics.BitmapFactory
import android.graphics.Color
import android.os.Bundle
import android.view.View
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ScrollView
import java.io.File

/**
 * Seiten untereinander wie in einem sozialen Netzwerk: --es seiten "magenta,bild1.jpg". «magenta» steht für ein unpassendes Bild,
 * die Test-Fassung von Lumen behandelt diese Farbe so (Bildwaechter.kt). Bilder liegen im Ordner files dieser App.
 */
class Bild : Activity() {
    override fun onCreate(b: Bundle?) { super.onCreate(b); zeigen(intent) }
    override fun onNewIntent(i: Intent) { super.onNewIntent(i); zeigen(i) }

    private fun zeigen(i: Intent) {
        val hoehe = resources.displayMetrics.heightPixels
        val reihe = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        for (s in (i.getStringExtra("seiten") ?: "weiss").split(",")) {
            val v = if (s == "magenta" || s == "weiss") View(this).apply { setBackgroundColor(if (s == "magenta") Color.MAGENTA else Color.WHITE) }
                else ImageView(this).apply { scaleType = ImageView.ScaleType.CENTER_CROP; setImageBitmap(BitmapFactory.decodeFile(File(filesDir, s).path)) }
            reihe.addView(v, LinearLayout.LayoutParams(-1, hoehe))
        }
        setContentView(ScrollView(this).apply { addView(reihe) })
    }
}
