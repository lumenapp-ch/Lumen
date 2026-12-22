package ch.lumenapp.lumen

import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.os.Environment
import android.os.Handler
import android.os.Looper
import android.provider.MediaStore
import android.webkit.MimeTypeMap
import android.widget.Toast
import androidx.core.content.FileProvider
import java.io.File
import kotlin.concurrent.thread

/** Dateien aus Lumen öffnen und geprüfte Downloads in den Ordner «Downloads» des Handys legen. */
object Dateien {
    private fun art(f: File) = MimeTypeMap.getSingleton().getMimeTypeFromExtension(f.extension.lowercase()) ?: "application/octet-stream"
    private fun eigene(ctx: Context, f: File) = f.isFile && listOf("Downloads", "Dokumente").any { f.canonicalPath.startsWith(File(ctx.filesDir, "lumen/$it").canonicalPath + File.separator) }

    fun oeffnen(a: MainActivity, pfad: String) {
        val f = File(pfad)
        if (!eigene(a, f)) return
        try {
            val uri = FileProvider.getUriForFile(a, a.packageName + ".dateien", f)
            a.startActivity(Intent.createChooser(Intent(Intent.ACTION_VIEW).setDataAndType(uri, art(f)).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION), null))
        } catch (e: Exception) { Toast.makeText(a, Texte.t(a, "keineApp"), Toast.LENGTH_SHORT).show() }
    }

    /** Kopien im Ordner «Downloads» des Handys (Pfad in Lumen → Adresse in Android), damit Löschen in Lumen beide trifft. */
    private val kopien = java.util.concurrent.ConcurrentHashMap<String, android.net.Uri>()

    fun ausDownloads(ctx: Context, pfad: String) {
        val uri = kopien.remove(pfad) ?: return
        thread { try { ctx.contentResolver.delete(uri, null, null) } catch (e: Exception) { android.util.Log.w("Lumen", "Kopie im Ordner Downloads nicht gelöscht", e) } }
    }

    fun inDownloads(ctx: Context, pfad: String) {
        val f = File(pfad)
        if (!eigene(ctx, f)) return
        thread {
            val cr = ctx.contentResolver
            val v = ContentValues().apply {
                put(MediaStore.MediaColumns.DISPLAY_NAME, f.name); put(MediaStore.MediaColumns.MIME_TYPE, art(f))
                put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS); put(MediaStore.MediaColumns.IS_PENDING, 1)
            }
            val uri = try { cr.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v) } catch (e: Exception) { null } ?: return@thread
            try {
                cr.openOutputStream(uri)!!.use { o -> f.inputStream().use { it.copyTo(o) } }
                cr.update(uri, ContentValues().apply { put(MediaStore.MediaColumns.IS_PENDING, 0) }, null, null)
                kopien[pfad] = uri
                Handler(Looper.getMainLooper()).post { Toast.makeText(ctx, Texte.t(ctx, "inDownloads", f.name), Toast.LENGTH_LONG).show() }
            } catch (e: Exception) { try { cr.delete(uri, null, null) } catch (e: Exception) { } }
        }
    }
}
