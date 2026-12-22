package ch.lumenapp.lumen

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.net.VpnService
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent

/** Nach dem Neustart des Handys oder einem Update: Systemfilter wieder einschalten und nach dem Wächter sehen. */
class Start : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == Intent.ACTION_MY_PACKAGE_REPLACED && !BuildConfig.PLAY) aktualisiert(context)
        val c = Schutz.cfg(context)
        if (c.enabled && c.systemWide && VpnService.prepare(context) == null && Schutz.prefs(context).getBoolean("filterGewollt", false))
            try { Systemfilter.starten(context) } catch (e: Exception) { }
        // Lief der Wächter nicht wieder an? Der Prozess soll so lange leben, bis nachgesehen ist
        if (c.geschuetzt) { val r = goAsync(); Pflege.nachsehen(context); android.os.Handler(android.os.Looper.getMainLooper()).postDelayed({ r.finish() }, 9500) }
    }

    /** Android schliesst Lumen beim Update und öffnet es nicht wieder: eine Mitteilung führt zurück. */
    private fun aktualisiert(ctx: Context) {
        val nm = ctx.getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(NotificationChannel("schutz", "Lumen", NotificationManager.IMPORTANCE_DEFAULT))
        nm.notify(10, Notification.Builder(ctx, "schutz").setSmallIcon(R.drawable.ic_mitteilung).setAutoCancel(true)
            .setContentTitle(Texte.t(ctx, "updateFertig")).setContentText(Texte.t(ctx, "updateFertigText"))
            .setContentIntent(PendingIntent.getActivity(ctx, 10, Intent(ctx, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE)).build())
    }
}
