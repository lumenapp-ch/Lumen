package ch.lumenapp.lumen

import android.annotation.SuppressLint
import android.graphics.Bitmap
import android.graphics.Color
import android.net.Uri
import android.os.Message
import android.util.Log
import android.view.View
import android.webkit.*
import androidx.webkit.JavaScriptReplyProxy
import androidx.webkit.WebMessageCompat
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayInputStream
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.CompletableFuture
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicInteger

/** Eine Electron-«webContents» als Android-WebView. */
@SuppressLint("SetJavaScriptEnabled")
class Wc(val id: Int, val kind: String, val preload: String, val partition: String, private val f: Fenster) {
    val web = WebView(f.activity)
    @Volatile var url: String = ""
    var titel = ""
    var attached = false
    var visible = true
    var shown = kind == "window"
    var bounds = JSONObject()
    var order = 0
    private var seiteGestartet: String? = null
    private val execWarten = ConcurrentHashMap<Int, (JSONObject) -> Unit>()
    private val execIds = AtomicInteger(1)

    init {
        web.setBackgroundColor(if (kind == "window") Color.parseColor("#fbf4e8") else Color.TRANSPARENT)
        val s = web.settings
        s.javaScriptEnabled = true
        s.domStorageEnabled = true
        s.databaseEnabled = true
        s.mediaPlaybackRequiresUserGesture = preload.isNotEmpty() && kind != "window" && preload == "content-preload.js"
        s.allowFileAccess = false
        s.allowContentAccess = false
        s.mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
        s.setSupportMultipleWindows(true)
        s.javaScriptCanOpenWindowsAutomatically = false
        s.loadWithOverviewMode = true
        s.useWideViewPort = true
        s.builtInZoomControls = true
        s.displayZoomControls = false
        s.setGeolocationEnabled(true)
        s.userAgentString = s.userAgentString.replace("; wv", "").replace(Regex(" Version/\\S+"), "")
        if (preload == "content-preload.js") CookieManager.getInstance().setAcceptThirdPartyCookies(web, true)

        // Nachrichten aus der Seite (Electron-ipcRenderer) kommen über diesen Kanal; die Herkunft prüft Android selbst
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            WebViewCompat.addWebMessageListener(web, "__lumenPort", setOf("*")) { _: WebView, msg: WebMessageCompat, origin: Uri, haupt: Boolean, reply: JavaScriptReplyProxy ->
                nachricht(msg.data ?: "", origin, haupt, reply)
            }
        }
        web.addJavascriptInterface(SyncKanal(), "__lumenSync")
        if (preload.isNotEmpty() && WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
            val regeln = if (preload == "content-preload.js") setOf("*") else setOf(Lumen.ORIGIN)
            WebViewCompat.addDocumentStartJavaScript(web, f.preloadSkript(preload), regeln)
        } else if (WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
            WebViewCompat.addDocumentStartJavaScript(web, f.preloadSkript(""), setOf(Lumen.ORIGIN))
        }

        web.webViewClient = Client()
        web.webChromeClient = Chrome()
        web.setDownloadListener { dlUrl, ua, cd, mime, len -> f.download(this, dlUrl, ua, cd, mime, len) }
        web.setOnLongClickListener { kontextmenue() }
        web.setFindListener { aktiv, anzahl, fertig -> if (fertig) ereignis("found-in-page", JSONObject().put("matches", anzahl).put("activeMatchOrdinal", if (anzahl > 0) aktiv + 1 else 0).put("finalUpdate", true)) }
        if (kind == "hidden") web.alpha = 0.01f
    }

    // Android-Fehlercodes in die von Chromium/Electron übersetzen (main.js zeigt danach die passende Fehlerseite)
    private fun chromiumCode(code: Int, text: String): Int {
        val m = Regex("net::(ERR_[A-Z_]+)").find(text)?.groupValues?.get(1)
        val nachName = mapOf("ERR_ABORTED" to -3, "ERR_BLOCKED_BY_CLIENT" to -20, "ERR_BLOCKED_BY_RESPONSE" to -27, "ERR_INTERNET_DISCONNECTED" to -106,
            "ERR_NAME_NOT_RESOLVED" to -105, "ERR_NAME_RESOLUTION_FAILED" to -137, "ERR_CONNECTION_REFUSED" to -102, "ERR_CONNECTION_RESET" to -101,
            "ERR_CONNECTION_CLOSED" to -100, "ERR_CONNECTION_TIMED_OUT" to -118, "ERR_TIMED_OUT" to -7, "ERR_ADDRESS_UNREACHABLE" to -109,
            "ERR_NETWORK_CHANGED" to -21, "ERR_EMPTY_RESPONSE" to -324, "ERR_INVALID_URL" to -300)
        if (m != null) nachName[m]?.let { return it }
        return when (code) {
            WebViewClient.ERROR_HOST_LOOKUP -> -105
            WebViewClient.ERROR_CONNECT -> -102
            WebViewClient.ERROR_TIMEOUT -> -118
            WebViewClient.ERROR_IO -> -100
            WebViewClient.ERROR_FAILED_SSL_HANDSHAKE -> -200
            WebViewClient.ERROR_BAD_URL -> -300
            else -> -2
        }
    }

    // ---------- an Node melden ----------
    private fun zustand(): JSONObject = JSONObject()
        .put("url", Lumen.toNode(url)).put("title", titel).put("canBack", web.canGoBack()).put("canFwd", web.canGoForward())
        .also { o -> val l = web.copyBackForwardList(); o.put("index", maxOf(0, l.currentIndex)).put("verlauf", JSONArray((0 until l.size).map { Lumen.toNode(l.getItemAtIndex(it).url) })) }
    private fun ereignis(name: String, vararg args: Any?, laden: Boolean? = null) {
        val st = zustand(); if (laden != null) st.put("loading", laden)
        val a = JSONArray(); for (x in args) a.put(x ?: JSONObject.NULL)
        f.bridge.send(JSONObject().put("t", "wcEvent").put("wc", id).put("name", name).put("args", a).put("st", st))
        if (name == "did-finish-load" || name == "did-fail-load") android.util.Log.i("LumenWc", "$name $id $kind ${Lumen.toNode(url)}")
    }

    // ---------- Befehle von Node ----------
    fun loadURL(u: String) {
        val w = Lumen.toWeb(u)
        url = w
        f.bridge.send(JSONObject().put("t", "wcState").put("wc", id).put("st", JSONObject().put("url", Lumen.toNode(w)).put("loading", true)))
        web.loadUrl(w)
    }
    fun send(ch: String, args: JSONArray) {
        web.evaluateJavascript("window.__lumenIpc&&window.__lumenIpc.emit(${JSONObject.quote(ch)},${args})", null)
    }
    fun exec(code: String, antwort: (Any?) -> Unit) {
        val i = execIds.getAndIncrement()
        execWarten[i] = { r -> antwort(r) }
        // Ohne eval: Lumen-Seiten und viele Webseiten verbieten es (Content-Security-Policy). Zuerst als Ausdruck, dessen Ergebnis
        // (auch ein Promise) zurückkommt; ist es kein Ausdruck, meldet Android einen leeren Wert und das Skript läuft wörtlich.
        val ausdruck = code.trim().trimEnd(';', ' ', '\n')
        val js = "(async()=>{let r;try{const v=await (\n$ausdruck\n);r={k:'exec',id:$i,value:v===undefined?null:v}}catch(e){r={k:'exec',id:$i,error:String(e&&e.message||e)}}" +
            "try{window.__lumenPort.postMessage(JSON.stringify(r))}catch(e){r.value=null;window.__lumenPort.postMessage(JSON.stringify(r))}})(),1"
        web.evaluateJavascript(js) { ok ->
            if (ok != "1") web.evaluateJavascript(code) { v ->
                val wert = try { JSONArray("[$v]").opt(0) } catch (e: Exception) { null }
                execWarten.remove(i)?.invoke(JSONObject().put("value", wert ?: JSONObject.NULL))
            }
        }
        web.postDelayed({ execWarten.remove(i)?.invoke(JSONObject().put("error", "timeout")) }, 30000)
    }
    fun insertCSS(css: String) {
        web.evaluateJavascript("window.__lumenStil&&window.__lumenStil(${JSONObject.quote(css)})", null)
    }

    // ---------- Seite → Node ----------
    private fun nachricht(data: String, origin: Uri, haupt: Boolean, reply: JavaScriptReplyProxy) {
        val m = try { JSONObject(data) } catch (e: Exception) { return }
        val vonLumen = origin.scheme == "https" && origin.host == Lumen.HOST
        when (m.optString("k")) {
            "invoke", "send" -> {
                val ch = m.optString("ch")
                val inv = m.optString("k") == "invoke"
                if (!vonLumen && ch !in f.webKanaele) {
                    if (inv) reply.postMessage(JSONObject().put("k", "r").put("id", m.optInt("id")).put("error", "nicht erlaubt").toString())
                    return
                }
                val o = JSONObject().put("t", m.optString("k")).put("wc", id).put("ch", ch).put("args", m.optJSONArray("args") ?: JSONArray())
                    .put("rahmen", if (haupt) "" else "$origin/") // eingebettete Rahmen: Herkunft von Android, nicht von der Seite
                f.bridge.requestAsync(o) { v ->
                    if (!inv) return@requestAsync
                    val r = JSONObject().put("k", "r").put("id", m.optInt("id"))
                    if (v is JSONObject && v.has("error")) r.put("error", v.optString("error")) else r.put("value", (v as? JSONObject)?.opt("value") ?: JSONObject.NULL)
                    try { reply.postMessage(r.toString()) } catch (e: Exception) { }
                }
            }
            "exec" -> execWarten.remove(m.optInt("id"))?.invoke(m)
            "js" -> web.evaluateJavascript(m.optString("code"), null) // läuft nur in der Seite, die es schickt
            "insets" -> if (vonLumen && kind == "window") f.insets(m.optDouble("top", 0.0), m.optDouble("bottom", 0.0))
            "android" -> if (vonLumen) f.androidBefehl(this, m) { v ->
                if (m.has("id")) try { reply.postMessage(JSONObject().put("k", "ar").put("id", m.optInt("id")).put("value", v ?: JSONObject.NULL).toString()) } catch (e: Exception) { }
            }
        }
    }

    inner class SyncKanal {
        @JavascriptInterface
        fun sendSync(ch: String, args: String): String {
            val vonLumen = url.startsWith(Lumen.BASE)
            if (!vonLumen && ch !in f.syncKanaele) return "null"
            val a = try { JSONArray(args) } catch (e: Exception) { JSONArray() }
            val v = f.bridge.request(JSONObject().put("t", "send").put("wc", id).put("ch", ch).put("args", a), 3000)
            return ((v as? JSONObject)?.opt("value") ?: JSONObject.NULL).let { if (it == JSONObject.NULL) "null" else JSONArray().put(it).toString().let { s -> s.substring(1, s.length - 1) } }
        }
    }

    // ---------- Langes Drücken: Kontextmenü wie am Mac ----------
    private fun kontextmenue(): Boolean {
        if (preload != "content-preload.js") return false
        val h = web.hitTestResult
        val p = JSONObject().put("x", 0).put("y", 0).put("linkURL", "").put("srcURL", "").put("mediaType", "none").put("selectionText", "")
            .put("isEditable", h.type == WebView.HitTestResult.EDIT_TEXT_TYPE).put("editFlags", JSONObject()).put("pageURL", Lumen.toNode(url))
        when (h.type) {
            WebView.HitTestResult.SRC_ANCHOR_TYPE -> p.put("linkURL", h.extra ?: "")
            WebView.HitTestResult.IMAGE_TYPE -> p.put("srcURL", h.extra ?: "").put("mediaType", "image")
            WebView.HitTestResult.SRC_IMAGE_ANCHOR_TYPE -> p.put("srcURL", h.extra ?: "").put("mediaType", "image")
            else -> return false
        }
        if (h.type == WebView.HitTestResult.SRC_IMAGE_ANCHOR_TYPE) {
            val msg = web.handler.obtainMessage()
            web.requestFocusNodeHref(msg)
            msg.data.getString("url")?.let { p.put("linkURL", it) }
        }
        ereignis("context-menu", p)
        return true
    }

    // ---------- Laden, Filter, Navigation ----------
    inner class Client : WebViewClient() {
        override fun shouldInterceptRequest(view: WebView, req: WebResourceRequest): WebResourceResponse? {
            val u = req.url.toString()
            if (req.url.host == Lumen.HOST && req.url.scheme == "https") return f.lumenDatei(this@Wc, req)
            if (!u.startsWith("http")) return null
            val typ = when {
                req.isForMainFrame -> "mainFrame"
                else -> Lumen.typVon(u, req.requestHeaders["Accept"] ?: "")
            }
            val o = JSONObject().put("t", "request").put("wc", id).put("url", u).put("type", typ).put("method", req.method)
                .put("headers", JSONObject(req.requestHeaders as Map<*, *>))
            val r = f.bridge.request(o, if (req.isForMainFrame) 8000 else 4000) as? JSONObject ?: return null
            return when {
                r.optBoolean("cancel") -> if (req.isForMainFrame) leer("text/html", 200) else leer("text/plain", 403)
                r.has("redirectURL") -> {
                    val ziel = Lumen.toWeb(r.getString("redirectURL"))
                    if (req.isForMainFrame) html("<!doctype html><script>location.replace(${JSONObject.quote(ziel)})</script>") else leer("text/plain", 403)
                }
                r.has("addHeaders") && req.method == "GET" && req.isForMainFrame -> selbstLaden(req, r.getJSONObject("addHeaders"))
                else -> null
            }
        }

        override fun shouldOverrideUrlLoading(view: WebView, req: WebResourceRequest): Boolean {
            val u = req.url.toString()
            if (u.startsWith("lumen://")) { view.loadUrl(Lumen.toWeb(u)); return true }
            if (!req.isForMainFrame) return false
            if (!u.startsWith("http")) {
                if (preload == "content-preload.js" || kind == "window" || preload == "ui-preload.js") f.extern(u)
                return true
            }
            if (req.isRedirect) return false
            val r = f.bridge.request(JSONObject().put("t", "willNavigate").put("wc", id).put("url", Lumen.toNode(u)), 1500) as? JSONObject
            return r?.optBoolean("prevented") == true
        }

        override fun onPageStarted(view: WebView, u: String, favicon: Bitmap?) {
            url = u; seiteGestartet = u
            ereignis("did-start-loading", laden = true)
        }

        override fun doUpdateVisitedHistory(view: WebView, u: String, isReload: Boolean) {
            val voll = seiteGestartet != null
            url = u
            if (voll) { seiteGestartet = null; ereignis("did-navigate", Lumen.toNode(u), 200, "OK") }
            else ereignis("did-navigate-in-page", Lumen.toNode(u), true)
        }

        override fun onPageFinished(view: WebView, u: String) {
            url = u
            ereignis("did-stop-loading", laden = false)
            ereignis("did-finish-load", laden = false)
        }

        override fun onReceivedError(view: WebView, req: WebResourceRequest, err: WebResourceError) {
            if (req.isForMainFrame) ereignis("did-fail-load", chromiumCode(err.errorCode, err.description.toString()), err.description.toString(), Lumen.toNode(req.url.toString()), true)
        }

        // Zertifikatfehler: nie trotzdem öffnen, aber eine Fehlerseite statt einer leeren Seite zeigen
        override fun onReceivedSslError(view: WebView, handler: SslErrorHandler, error: android.net.http.SslError) {
            handler.cancel()
            val u = error.url ?: return
            if (u == url || u == seiteGestartet) ereignis("did-fail-load", -200, "net::ERR_CERT_INVALID", Lumen.toNode(u), true)
        }

        // Anmeldefenster von Routern und Firmenseiten (HTTP-Anmeldung); Lumen speichert nichts davon
        override fun onReceivedHttpAuthRequest(view: WebView, handler: HttpAuthHandler, host: String, realm: String) {
            f.httpAnmelden(host, realm, url.startsWith("http:")) { name, pw -> if (name == null) handler.cancel() else handler.proceed(name, pw) }
        }

        override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
            f.absturz(this@Wc)
            return true
        }
    }

    inner class Chrome : WebChromeClient() {
        override fun onReceivedTitle(view: WebView, title: String?) {
            titel = title ?: ""
            ereignis("page-title-updated", titel, true)
        }

        override fun onCreateWindow(view: WebView, isDialog: Boolean, isUserGesture: Boolean, resultMsg: Message): Boolean {
            // Adresse des neuen Fensters herausfinden, dann wie Electron fragen (setWindowOpenHandler)
            val tmp = WebView(view.context)
            tmp.webViewClient = object : WebViewClient() {
                override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest): Boolean { oeffnen(r.url.toString()); v.destroy(); return true }
                override fun onPageStarted(v: WebView, u: String, fav: Bitmap?) { oeffnen(u); v.stopLoading(); v.destroy() }
            }
            (resultMsg.obj as WebView.WebViewTransport).webView = tmp
            resultMsg.sendToTarget()
            return true
        }
        private var letztes = ""
        private fun oeffnen(u: String) {
            if (u == letztes || u == "about:blank") return
            letztes = u
            f.bridge.requestAsync(JSONObject().put("t", "windowOpen").put("wc", id).put("url", Lumen.toNode(u))) { }
        }

        override fun onGeolocationPermissionsShowPrompt(origin: String, callback: GeolocationPermissions.Callback) {
            f.erlaubnis(this@Wc, "geolocation", origin) { ok -> callback.invoke(origin, ok, false) }
        }

        override fun onPermissionRequest(request: PermissionRequest) {
            val res = request.resources.filter { it == PermissionRequest.RESOURCE_VIDEO_CAPTURE || it == PermissionRequest.RESOURCE_AUDIO_CAPTURE }
            if (res.isEmpty()) { request.deny(); return }
            f.erlaubnis(this@Wc, "media", request.origin.toString(), res.map { if (it == PermissionRequest.RESOURCE_VIDEO_CAPTURE) "video" else "audio" }) { ok -> if (ok) request.grant(res.toTypedArray()) else request.deny() }
        }

        override fun onShowFileChooser(view: WebView, cb: ValueCallback<Array<Uri>>, params: FileChooserParams): Boolean =
            f.dateiWaehlen(cb, params)

        override fun onConsoleMessage(m: ConsoleMessage): Boolean {
            if (m.messageLevel() == ConsoleMessage.MessageLevel.ERROR) Log.w("LumenWeb", "${m.message()} (${m.sourceId()}:${m.lineNumber()})")
            return true
        }

        private var vollbild: View? = null
        override fun onShowCustomView(v: View, cb: CustomViewCallback) { vollbild = v; f.vollbild(v, cb) }
        override fun onHideCustomView() { vollbild = null; f.vollbildEnde() }
    }

    private fun leer(mime: String, status: Int) =
        WebResourceResponse(mime, "utf-8", status, if (status == 200) "OK" else "Blocked", mapOf("Cache-Control" to "no-store"), ByteArrayInputStream(ByteArray(0)))
    private fun html(s: String) =
        WebResourceResponse("text/html", "utf-8", 200, "OK", mapOf("Cache-Control" to "no-store"), ByteArrayInputStream(s.toByteArray()))

    /** Seite selbst laden, um Kopfzeilen zu ergänzen (z. B. YouTube eingeschränkt). */
    private fun selbstLaden(req: WebResourceRequest, extra: JSONObject): WebResourceResponse? = try {
        val c = URL(req.url.toString()).openConnection() as HttpURLConnection
        c.instanceFollowRedirects = true
        for ((k, v) in req.requestHeaders) c.setRequestProperty(k, v)
        CookieManager.getInstance().getCookie(req.url.toString())?.let { c.setRequestProperty("Cookie", it) }
        for (k in extra.keys()) c.setRequestProperty(k, extra.getString(k))
        val code = c.responseCode
        c.headerFields["Set-Cookie"]?.forEach { CookieManager.getInstance().setCookie(req.url.toString(), it) }
        val typ = (c.contentType ?: "text/html").split(";")
        val cs = typ.getOrNull(1)?.substringAfter("charset=", "utf-8")?.trim() ?: "utf-8"
        val h = HashMap<String, String>()
        for ((k, v) in c.headerFields) if (k != null && !k.equals("Set-Cookie", true) && !k.equals("Content-Encoding", true) && !k.equals("Content-Length", true)) h[k] = v.joinToString(", ")
        WebResourceResponse(typ[0].trim(), cs, code, c.responseMessage ?: "OK", h, if (code >= 400) c.errorStream ?: ByteArrayInputStream(ByteArray(0)) else c.inputStream)
    } catch (e: Exception) { null }

    fun zerstoeren() {
        try { web.stopLoading(); web.destroy() } catch (e: Exception) { }
    }
}
