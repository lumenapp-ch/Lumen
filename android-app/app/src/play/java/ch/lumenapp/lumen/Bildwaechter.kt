package ch.lumenapp.lumen

import android.content.Context

/** Bilder in anderen Apps prüfen gibt es nur in der Fassung von der Website (src/apk): Diese hier macht keine Bildschirmbilder. */
class Bildwaechter(@Suppress("UNUSED_PARAMETER") w: Waechter) {
    companion object {
        const val geht = false
        fun privat(@Suppress("UNUSED_PARAMETER") ctx: Context, @Suppress("UNUSED_PARAMETER") pkg: String, @Suppress("UNUSED_PARAMETER") label: String) = true
        fun vorschlag(@Suppress("UNUSED_PARAMETER") pkg: String) = false
    }
    fun wecken(@Suppress("UNUSED_PARAMETER") pkg: String, @Suppress("UNUSED_PARAMETER") c: Schutz.Cfg) {}
    fun ende() {}
}
