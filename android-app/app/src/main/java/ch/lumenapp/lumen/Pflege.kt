package ch.lumenapp.lumen

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Handler
import android.os.Looper
import android.util.Log

/**
 * Sorgt dafür, dass der Lumen-Wächter nach einem Update oder Absturz wieder läuft. Manchmal lässt Android eine
 * Bedienungshilfe eingeschaltet, verbindet sie aber nicht mehr. Dann meldet Lumen den Dienst einmal neu an;
 * hilft das nicht oder ist der Wächter ausgeschaltet, erinnert eine Mitteilung daran.
 */
object Pflege {
    private val main = Handler(Looper.getMainLooper())
    private var laeuft = false
    private var angemeldet = 0L

    fun nachsehen(ctx: Context) {
        if (laeuft) return
        laeuft = true
        val c = ctx.applicationContext
        main.postDelayed({ if (fehlt(c)) main.postDelayed({ if (fehlt(c)) beheben(c) else gut(c) }, 2500) else gut(c) }, 6000)
    }

    private fun fehlt(ctx: Context) = !Waechter.verbunden && Schutz.cfg(ctx).geschuetzt

    private fun gut(ctx: Context) { laeuft = false; ctx.getSystemService(NotificationManager::class.java).cancel(9) }

    private fun beheben(ctx: Context) {
        val jetzt = System.currentTimeMillis()
        if (Schutz.waechterAn(ctx) && jetzt - angemeldet > 10 * 60_000) {
            angemeldet = jetzt
            Log.i("Lumen", "Wächter eingeschaltet, aber nicht verbunden: neu anmelden")
            val name = ComponentName(ctx, Waechter::class.java)
            val pm = ctx.packageManager
            try { pm.setComponentEnabledSetting(name, PackageManager.COMPONENT_ENABLED_STATE_DISABLED, PackageManager.DONT_KILL_APP) } catch (e: Exception) { Log.w("Lumen", "Pflege", e) }
            main.postDelayed({
                try { pm.setComponentEnabledSetting(name, PackageManager.COMPONENT_ENABLED_STATE_DEFAULT, PackageManager.DONT_KILL_APP) } catch (e: Exception) { Log.w("Lumen", "Pflege", e) }
                main.postDelayed({ if (fehlt(ctx)) melden(ctx) else gut(ctx); laeuft = false }, 12000)
            }, 1500)
        } else { melden(ctx); laeuft = false }
    }

    private fun melden(ctx: Context) {
        val nm = ctx.getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(NotificationChannel("schutz", "Lumen", NotificationManager.IMPORTANCE_DEFAULT))
        val pi = PendingIntent.getActivity(ctx, 9, Intent(ctx, MainActivity::class.java).putExtra("waechterFragen", true)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP), PendingIntent.FLAG_IMMUTABLE)
        nm.notify(9, Notification.Builder(ctx, "schutz").setSmallIcon(R.drawable.ic_mitteilung).setAutoCancel(true)
            .setContentTitle(Texte.t(ctx, "waechterAus")).setContentText(Texte.t(ctx, "waechterAusText")).setContentIntent(pi).build())
    }
}
