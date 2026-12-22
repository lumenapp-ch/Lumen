package ch.lumenapp.lumen

import android.app.admin.DeviceAdminReceiver
import android.content.Context
import android.content.Intent

/** Geräteadministrator: solange aktiv, lässt sich Lumen nicht einfach deinstallieren. */
class Admin : DeviceAdminReceiver() {
    override fun onDisableRequested(context: Context, intent: Intent): CharSequence = Texte.t(context, "adminAus")

    override fun onDisabled(context: Context, intent: Intent) {
        Schutz.prefs(context).edit().putLong("adminAus", System.currentTimeMillis()).apply()
    }
}
