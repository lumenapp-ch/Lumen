package ch.lumenapp.lumen

import android.content.Context
import android.content.Intent

/**
 * Google Play nimmt Apps mit VpnService nur von Organisationen an. Darum gibt es den Filter für das ganze Handy
 * nur in der Fassung von der Website (src/apk). Im Lumen-Browser selbst wird genau gleich geprüft und gesperrt.
 */
object Systemfilter {
    const val GEHT = false
    const val laeuft = false
    fun bereit(ctx: Context) = false
    fun frage(ctx: Context): Intent? = null
    fun einstellungenGeaendert(ctx: Context) {}
    fun starten(ctx: Context) {}
    fun ausschalten() {}
    fun privatesDnsFest(ctx: Context) = false
}
