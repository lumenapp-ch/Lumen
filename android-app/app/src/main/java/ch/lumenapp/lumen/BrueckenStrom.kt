package ch.lumenapp.lumen

import org.json.JSONObject
import java.io.IOException
import java.io.InputStream

/**
 * Eine Datei oder ein Video aus Lumen (Node), stückweise über die Brücke geholt (lumen://app/__dl/… und __vp/…).
 * Die WebView überspringt den Anfang eines Bereichs («Range») selbst mit skip(): geladen wird erst beim Lesen,
 * darum kostet das Überspringen nichts, und auch grosse Videos passen in den Speicher.
 */
class BrueckenStrom(private val holen: (Long) -> Stueck?, anfang: Stueck) : InputStream() {
    class Stueck(val von: Long, val daten: ByteArray, val gesamt: Long, val typ: String)

    private var stueck = anfang
    private val gesamt = anfang.gesamt
    private var pos = 0L
    private var zu = false

    override fun available(): Int = if (zu) 0 else (gesamt - pos).coerceIn(0, Int.MAX_VALUE.toLong()).toInt()

    override fun skip(n: Long): Long {
        val s = n.coerceIn(0, gesamt - pos)
        pos += s
        return s
    }

    override fun read(): Int { val b = ByteArray(1); return if (read(b, 0, 1) < 1) -1 else b[0].toInt() and 0xff }

    override fun read(b: ByteArray, off: Int, len: Int): Int {
        if (len == 0) return 0
        if (zu || pos >= gesamt) return -1
        if (pos < stueck.von || pos >= stueck.von + stueck.daten.size) {
            val neu = holen(pos) ?: throw IOException("Lumen antwortet nicht")
            if (pos < neu.von || pos >= neu.von + neu.daten.size) throw IOException("Bereich fehlt")
            stueck = neu
        }
        val i = (pos - stueck.von).toInt()
        val n = minOf(len, stueck.daten.size - i)
        System.arraycopy(stueck.daten, i, b, off, n)
        pos += n
        return n
    }

    override fun close() { zu = true }

    companion object {
        private const val GROESSE = 1024 * 1024

        /** Ein Stück ab [von] bei Lumen holen; null, wenn es die Datei nicht gibt. */
        fun stueck(bridge: Bridge, wc: Int, url: String, von: Long): Stueck? {
            val r = bridge.request(JSONObject().put("t", "protocol").put("wc", wc).put("url", url).put("max", GROESSE)
                .put("headers", JSONObject().put("range", "bytes=$von-${von + GROESSE - 1}")), 25000) as? JSONObject ?: return null
            val status = r.optInt("status")
            if (status != 200 && status != 206) return null
            val daten = android.util.Base64.decode(r.optString("body", ""), android.util.Base64.DEFAULT)
            val h = r.optJSONObject("headers") ?: JSONObject()
            val typ = h.optString("content-type", "application/octet-stream").split(";")[0].trim()
            val m = Regex("bytes (\\d+)-(\\d+)/(\\d+)").find(h.optString("content-range"))
            // ohne Bereiche antwortet der Server mit der ganzen Datei
            return if (status == 206 && m != null) Stueck(m.groupValues[1].toLong(), daten, m.groupValues[3].toLong(), typ) else Stueck(0, daten, daten.size.toLong(), typ)
        }
    }
}
