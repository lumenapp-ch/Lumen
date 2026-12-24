package ch.lumenapp.lumen

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Handler
import android.os.Looper

/**
 * Sieht nach dem Start, einem Update oder Absturz nach, ob der Lumen-Wächter läuft, und erinnert sonst mit einer Mitteilung
 * daran. Manchmal bleibt eine Bedienungshilfe eingeschaltet, ist aber (noch) nicht verbunden: dann zuerst etwas warten.
 * Den Dienst nie über den PackageManager aus- und wieder einschalten: Android nimmt ihn dabei aus der Liste der
 * eingeschalteten Bedienungshilfen, und der Wächter ist danach ganz aus (Emulator, Android 16, 24.12.).
 */
object Pflege {
    private val main = Handler(Looper.getMainLooper())
    private var laeuft = false

    fun nachsehen(ctx: Context) {
        if (laeuft) return
        laeuft = true
        val c = ctx.applicationContext
        main.postDelayed({ pruefen(c, 6000) }, 6000)
    }

    private fun fehlt(ctx: Context) = !Waechter.verbunden && Schutz.cfg(ctx).geschuetzt

    private fun pruefen(ctx: Context, seit: Long) {
        // Eingeschaltet, nur noch nicht verbunden: bis 26 Sekunden Zeit lassen, solange der Systemfilter Lumen am Leben hält
        val geduld = if (Schutz.waechterAn(ctx) && Systemfilter.laeuft) 26000L else 8500L
        when {
            !fehlt(ctx) -> { laeuft = false; gut(ctx) }
            seit >= geduld -> { laeuft = false; melden(ctx) }
            else -> main.postDelayed({ pruefen(ctx, seit + 2500) }, 2500)
        }
    }

    /** Der Wächter läuft (wieder): Die Erinnerung verschwindet. */
    fun gut(ctx: Context) { ctx.getSystemService(NotificationManager::class.java).cancel(9) }

    private fun melden(ctx: Context) {
        val nm = ctx.getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(NotificationChannel("schutz", "Lumen", NotificationManager.IMPORTANCE_DEFAULT))
        val pi = PendingIntent.getActivity(ctx, 9, Intent(ctx, MainActivity::class.java).putExtra("waechterFragen", true)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP), PendingIntent.FLAG_IMMUTABLE)
        nm.notify(9, Notification.Builder(ctx, "schutz").setSmallIcon(R.drawable.ic_mitteilung).setAutoCancel(true)
            .setContentTitle(Texte.t(ctx, "waechterAus")).setContentText(Texte.t(ctx, "waechterAusText")).setContentIntent(pi).build())
    }
}
