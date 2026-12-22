package ch.lumenapp.lumen

import android.app.admin.DeviceAdminReceiver
import android.app.admin.DevicePolicyManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Handler
import android.os.Looper

/** Geräteadministrator: solange aktiv, lässt sich Lumen nicht einfach deinstallieren. */
class Admin : DeviceAdminReceiver() {
    override fun onDisableRequested(context: Context, intent: Intent): CharSequence = Texte.t(context, "adminAus")

    override fun onDisabled(context: Context, intent: Intent) {
        Schutz.prefs(context).edit().putLong("adminAus", System.currentTimeMillis()).apply()
    }
}

/** Löschschutz: einschalten, nachsehen und nach dem bestätigten Antrag ganz aufheben. Nicht im Play Store (src/play). */
object Loeschschutz {
    private fun dpm(ctx: Context) = ctx.getSystemService(Context.DEVICE_POLICY_SERVICE) as DevicePolicyManager

    fun an(ctx: Context) = dpm(ctx).isAdminActive(ComponentName(ctx, Admin::class.java))

    fun einschalten(a: MainActivity) {
        a.startActivity(Intent(DevicePolicyManager.ACTION_ADD_DEVICE_ADMIN)
            .putExtra(DevicePolicyManager.EXTRA_DEVICE_ADMIN, ComponentName(a, Admin::class.java))
            .putExtra(DevicePolicyManager.EXTRA_ADD_EXPLANATION, Texte.t(a, "adminWarum")))
    }

    /** Danach fragt Android selbst, ob Lumen gelöscht werden soll. */
    fun aufheben(a: MainActivity) {
        try { dpm(a).removeActiveAdmin(ComponentName(a, Admin::class.java)) } catch (e: Exception) { }
        Handler(Looper.getMainLooper()).postDelayed({
            try { a.startActivity(Intent(Intent.ACTION_DELETE, Uri.parse("package:" + a.packageName))) } catch (e: Exception) { }
        }, 1200)
    }
}
