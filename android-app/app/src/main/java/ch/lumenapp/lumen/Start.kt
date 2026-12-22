package ch.lumenapp.lumen

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.net.VpnService

/** Nach dem Neustart des Handys oder einem Update: Systemfilter wieder einschalten und nach dem Wächter sehen. */
class Start : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val c = Schutz.cfg(context)
        if (c.enabled && c.systemWide && VpnService.prepare(context) == null && Schutz.prefs(context).getBoolean("filterGewollt", false))
            try { Systemfilter.starten(context) } catch (e: Exception) { }
        // Lief der Wächter nicht wieder an? Der Prozess soll so lange leben, bis nachgesehen ist
        if (c.geschuetzt) { val r = goAsync(); Pflege.nachsehen(context); android.os.Handler(android.os.Looper.getMainLooper()).postDelayed({ r.finish() }, 9500) }
    }
}
