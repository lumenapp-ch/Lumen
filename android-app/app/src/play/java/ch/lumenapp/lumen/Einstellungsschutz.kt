package ch.lumenapp.lumen

import android.view.accessibility.AccessibilityEvent

/** Google Play: Lumen lässt sich hier wie jede App abschalten und löschen, der Wächter greift nicht in die Android-Einstellungen ein. */
class Einstellungsschutz(@Suppress("UNUSED_PARAMETER") w: Waechter) {
    @Suppress("UNUSED_PARAMETER")
    fun ereignis(e: AccessibilityEvent, pkg: String, c: Schutz.Cfg) {}
}
