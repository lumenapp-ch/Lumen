package ch.lumenapp.lumen

import android.graphics.Bitmap
import android.graphics.Rect
import android.os.Handler
import android.os.Looper
import android.util.Base64
import android.view.PixelCopy
import android.view.View
import android.view.Window
import android.webkit.WebView
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.nio.ByteBuffer
import kotlin.concurrent.thread

/**
 * Bild der sichtbaren Seite für die Bildschirmprüfung (wie capturePage am Mac): das Ganze und die vier Viertel,
 * verkleinert für die Bilderkennung. Es bleibt im Speicher des Handys und wird nirgends abgelegt.
 */
object Aufnahme {
    private const val BREITE = 448 // Viertel davon = 224 Punkte, so gross sieht die Bilderkennung

    fun machen(fenster: Window, web: WebView, antwort: (JSONObject?) -> Unit) {
        val haupt = Handler(Looper.getMainLooper())
        if (!web.isShown || web.width < 50 || web.height < 50 || web.windowVisibility != View.VISIBLE) return antwort(null)
        val ort = IntArray(2); web.getLocationInWindow(ort)
        val rect = Rect(ort[0], ort[1], ort[0] + web.width, ort[1] + web.height)
        if (!rect.intersect(0, 0, fenster.decorView.width, fenster.decorView.height)) return antwort(null)
        try {
            val b = Bitmap.createBitmap(BREITE, (BREITE.toLong() * rect.height() / rect.width()).toInt().coerceIn(100, 2000), Bitmap.Config.ARGB_8888)
            PixelCopy.request(fenster, rect, b, { status ->
                if (status != PixelCopy.SUCCESS) antwort(null)
                else thread { val r = try { teilen(b) } catch (e: Exception) { null }; haupt.post { antwort(r) } }
            }, haupt)
        } catch (e: Exception) { antwort(null) } // das Fenster wird gerade nicht gezeichnet
    }

    private fun teilen(b: Bitmap): JSONObject {
        val w = b.width; val h = b.height; val hw = w / 2; val hh = h / 2
        val teile = listOf(Rect(0, 0, w, h), Rect(0, 0, hw, hh), Rect(hw, 0, w, hh), Rect(0, hh, hw, h), Rect(hw, hh, w, h))
        val l = JSONArray()
        for (r in teile) {
            val t = Bitmap.createBitmap(b, r.left, r.top, r.width(), r.height())
            val klein = Bitmap.createScaledBitmap(t, 48, (48 * t.height / t.width).coerceAtLeast(1), true)
            val punkte = ByteBuffer.allocate(klein.byteCount); klein.copyPixelsToBuffer(punkte)
            val jpg = ByteArrayOutputStream(); Bitmap.createScaledBitmap(t, 224, 224, true).compress(Bitmap.CompressFormat.JPEG, 80, jpg)
            l.put(JSONObject().put("klein", b64(punkte.array())).put("jpg", b64(jpg.toByteArray())))
        }
        return JSONObject().put("w", w).put("h", h).put("teile", l)
    }
    private fun b64(b: ByteArray) = Base64.encodeToString(b, Base64.NO_WRAP)
}
