package ch.lumenapp.lumen

import android.content.Context

/** Google Play erlaubt keinen Löschschutz: Diese Fassung hat keinen Geräteadministrator und verlangt auch keinen. */
@Suppress("UNUSED_PARAMETER")
object Loeschschutz {
    fun an(ctx: Context) = false
    fun einschalten(a: MainActivity) {}
    fun aufheben(a: MainActivity) {}
}
