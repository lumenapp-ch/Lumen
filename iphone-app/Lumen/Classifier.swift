import Foundation
import SwiftUI
import UIKit
import WebKit
import ImageIO
import AVFoundation

// Bilderkennung: die gleichen KI-Modelle wie am Mac (build/classifier-src.js), läuft unsichtbar und ganz auf dem iPhone.
// Bilder werden von der App geladen, auf 224×224 Pixel verkleinert und dem Modell übergeben.

private final class WeakMessageHandler: NSObject, WKScriptMessageHandler {
    weak var target: WKScriptMessageHandler?
    init(_ target: WKScriptMessageHandler) { self.target = target }
    func userContentController(_ ucc: WKUserContentController, didReceive message: WKScriptMessage) {
        target?.userContentController(ucc, didReceive: message)
    }
}

@MainActor
final class Classifier: NSObject, WKScriptMessageHandler, WKNavigationDelegate {
    static let shared = Classifier()

    let webView: WKWebView
    private var pending: [String: CheckedContinuation<[String: Any], Never>] = [:]
    private var cache: [String: [String: Any]] = [:]
    private var cacheOrder: [String] = []
    private let session: URLSession = {
        let c = URLSessionConfiguration.default
        c.timeoutIntervalForRequest = 15
        c.httpCookieStorage = nil
        return URLSession(configuration: c)
    }()

    private override init() {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        config.setURLSchemeHandler(LumenSchemeHandler(), forURLScheme: "lumen")
        webView = WKWebView(frame: CGRect(x: 0, y: 0, width: 4, height: 4), configuration: config)
        super.init()
        config.userContentController.add(WeakMessageHandler(self), name: "kfc")
        webView.navigationDelegate = self
        laden()
    }

    func userContentController(_ ucc: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any], let id = body["id"] as? String else { return }
        let r = body["r"] as? [String: Any] ?? ["ok": false]
        fertig(id, r)
    }

    static let failed: [String: Any] = ["ok": false]

    /// Antwort im gleichen Format wie die Chrome-Erweiterung: { ok, scores: { porn, hentai, sexy, neutral, drawing } }
    func classify(src: String, dataUrl: String?) async -> [String: Any] {
        let key = dataUrl == nil ? src : nil
        if let key, let hit = cache[key] { return hit }

        var data: Data?
        var type = "image/jpeg"
        if let du = dataUrl ?? (src.hasPrefix("data:") ? src : nil) {
            (data, type) = Self.decodeDataURL(du)
        } else if let url = URL(string: src), let scheme = url.scheme, scheme == "http" || scheme == "https" {
            if let res = try? await session.data(from: url) {
                data = res.0
                type = res.1.mimeType ?? type
            }
        }
        guard let data else { return Self.failed }
        guard data.count < 25_000_000 else { return remember(key, Self.failed) }
        if type.contains("svg") {
            // Reine Zeichnungen und Symbole sind frei. Steckt ein Foto darin, zeichnet und prüft classifier-src.js die Datei.
            let text = String(decoding: data, as: UTF8.self)
            guard text.range(of: "<(\\w+:)?(image|feImage|foreignObject)[\\s>]", options: [.regularExpression, .caseInsensitive]) != nil else {
                return remember(key, ["ok": true, "scores": NSNull()])
            }
            let r = await run(data, typ: "image/svg+xml")
            return r["ok"] as? Bool == true ? remember(key, r) : r
        }
        // Bewegte Bilder (GIF, WebP, PNG): mehrere Einzelbilder prüfen, das ungünstigste zählt (früher nur das erste Bild)
        let frames = Self.frames(data)
        if frames.count > 1 {
            var worst: [String: Any]?
            var worstSum = -1.0
            for f in frames {
                let r = await run(f, video: src == "video-frame", typ: "image/jpeg;ganz") // Einzelbilder nicht in Teile zerlegen (wie am Mac)
                guard r["ok"] as? Bool == true else { return r }
                let sc = r["scores"] as? [String: Any] ?? [:]
                func v(_ k: String) -> Double { (sc[k] as? NSNumber)?.doubleValue ?? 0 }
                let sum = v("porn") + v("hentai") + v("sexy")
                if sum > worstSum { worstSum = sum; worst = r }
            }
            return remember(key, worst ?? Self.failed)
        }
        guard let bild = UIImage(data: data), let small = Self.verkleinert(bild) else { return remember(key, Self.failed) }
        let result = await run(small, video: src == "video-frame")
        if result["ok"] as? Bool == true { return remember(key, result) }
        return result
    }

    /// Ein verkleinertes JPEG von der Bilderkennung bewerten lassen (siehe classifier-src.js)
    private func run(_ small: Data, video: Bool = false, typ: String = "image/jpeg") async -> [String: Any] {
        let id = UUID().uuidString
        return await withCheckedContinuation { cont in
            pending[id] = cont
            auftraege[id] = Auftrag(b64: small.base64EncodedString(), typ: video ? typ + ";video" : typ)
            reihe.append(id)
            senden()
            Task { @MainActor [weak self] in
                try? await Task.sleep(nanoseconds: 25_000_000_000)
                guard let self, let a = self.auftraege[id] else { return }
                self.fertig(id, a.versuche == 1 && self.bereit ? Self.failed : Self.ausfall)
            }
        }
    }

    // MARK: Neustart nach einem Absturz (23.12.)
    // iOS beendet die Bilderkennung bei knappem Speicher von selbst. Dann startet sie neu, und wartende Bilder kommen
    // nochmals dran. Klappt es auch beim zweiten Mal nicht, gilt das Bild als ausgefallen, und die Seite verdeckt es.

    private struct Auftrag { let b64: String; let typ: String; var versuche = 0 }
    private var auftraege: [String: Auftrag] = [:]
    private var reihe: [String] = []
    private var bereit = false
    private var abstuerze: [Date] = []
    static let ausfall: [String: Any] = ["ok": false, "ausfall": true]

    private func senden() {
        guard bereit else { return } // vor dem Laden wartet alles in der Reihe
        for id in reihe {
            guard var a = auftraege[id] else { continue }
            a.versuche += 1
            auftraege[id] = a
            webView.callAsyncJavaScript("__lumenJob(id, b64, type)", arguments: ["id": id, "b64": a.b64, "type": a.typ],
                                        in: nil, in: .page, completionHandler: nil)
        }
        reihe = []
    }

    private func fertig(_ id: String, _ ergebnis: [String: Any]) {
        auftraege.removeValue(forKey: id)
        pending.removeValue(forKey: id)?.resume(returning: ergebnis)
    }

    private func laden() {
        webView.load(URLRequest(url: URL(string: "lumen://app/classifier.html")!))
    }

    private func neuStarten() {
        bereit = false
        for (id, a) in auftraege where a.versuche > 1 { fertig(id, Self.ausfall) }
        reihe = Array(auftraege.keys)
        let jetzt = Date()
        abstuerze = abstuerze.filter { jetzt.timeIntervalSince($0) < 60 } + [jetzt]
        guard abstuerze.count > 5 else { return laden() }
        // Stürzt sie immer wieder ab: kurze Pause, damit das iPhone nicht heissläuft
        Task { @MainActor [weak self] in
            try? await Task.sleep(nanoseconds: 15_000_000_000)
            self?.laden()
        }
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        bereit = true
        senden()
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { neuStarten() }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) { neuStarten() }

    /// Bild eines Videos von einem fremden Server an der laufenden Stelle: Die Seite darf es nicht auslesen,
    /// darum holt die App das Bild selbst (wie am Mac über die Bilderkennung).
    func classifyVideoFrame(_ url: URL, at t: Double, referer: String?) async -> [String: Any] {
        guard let scheme = url.scheme?.lowercased(), scheme == "http" || scheme == "https" else { return Self.failed }
        var opts: [String: Any] = [:]
        if let referer, !referer.isEmpty { opts["AVURLAssetHTTPHeaderFieldsKey"] = ["Referer": referer] }
        let gen = AVAssetImageGenerator(asset: AVURLAsset(url: url, options: opts))
        gen.appliesPreferredTrackTransform = true
        gen.maximumSize = CGSize(width: 448, height: 448)
        gen.requestedTimeToleranceBefore = CMTime(seconds: 1, preferredTimescale: 600)
        gen.requestedTimeToleranceAfter = CMTime(seconds: 1, preferredTimescale: 600)
        let zeit = CMTime(seconds: max(0, t), preferredTimescale: 600)
        let cg: CGImage? = await withCheckedContinuation { cont in
            gen.generateCGImagesAsynchronously(forTimes: [NSValue(time: zeit)]) { _, img, _, _, _ in cont.resume(returning: img) }
        }
        guard let cg, let small = Self.shrink(UIImage(cgImage: cg)) else { return Self.failed }
        return await run(small, video: true)
    }

    /// 8 Einzelbilder eines bewegten Bildes, über die ganze Länge verteilt, dazu die 4 am längsten gezeigten (leer bei Standbildern)
    nonisolated static func frames(_ data: Data) -> [Data] {
        guard let src = CGImageSourceCreateWithData(data as CFData, nil) else { return [] }
        let n = CGImageSourceGetCount(src)
        guard n > 1 else { return [] }
        let proben = min(8, n)
        var stellen = (0..<proben).map { $0 * n / proben }
        if n > proben && n <= 300 {
            let zeiten = (0..<n).map { dauer(src, $0) }
            let mittel = zeiten.reduce(0, +) / Double(n)
            let lange = (0..<n).filter { zeiten[$0] > 1.5 * mittel }.sorted { zeiten[$0] > zeiten[$1] }.prefix(4)
            stellen += lange.filter { !stellen.contains($0) }
        }
        return stellen.compactMap { stelle in
            guard let cg = CGImageSourceCreateImageAtIndex(src, stelle, nil) else { return nil }
            return verkleinert(UIImage(cgImage: cg))
        }
    }

    /// Wie lange ein Einzelbild gezeigt wird, in Sekunden (0, wenn unbekannt)
    nonisolated private static func dauer(_ src: CGImageSource, _ i: Int) -> Double {
        guard let p = CGImageSourceCopyPropertiesAtIndex(src, i, nil) as? [CFString: Any] else { return 0 }
        for (art, feld) in [(kCGImagePropertyGIFDictionary, kCGImagePropertyGIFUnclampedDelayTime), (kCGImagePropertyPNGDictionary, kCGImagePropertyAPNGUnclampedDelayTime), (kCGImagePropertyWebPDictionary, kCGImagePropertyWebPUnclampedDelayTime)] {
            if let d = (p[art] as? [CFString: Any])?[feld] as? NSNumber { return d.doubleValue }
        }
        return 0
    }

    private func remember(_ key: String?, _ r: [String: Any]) -> [String: Any] {
        guard let key else { return r }
        cache[key] = r
        cacheOrder.append(key)
        if cacheOrder.count > 3000 { cache.removeValue(forKey: cacheOrder.removeFirst()) }
        return r
    }

    private static func decodeDataURL(_ s: String) -> (Data?, String) {
        guard s.hasPrefix("data:"), let comma = s.firstIndex(of: ",") else { return (nil, "") }
        let meta = s[s.index(s.startIndex, offsetBy: 5)..<comma]
        let type = meta.split(separator: ";").first.map(String.init) ?? "image/jpeg"
        let payload = String(s[s.index(after: comma)...])
        if meta.contains("base64") { return (Data(base64Encoded: payload), type) }
        return (payload.removingPercentEncoding?.data(using: .utf8), type)
    }

    /// Verkleinert ein Bild auf 224×224 (so gross ist das Modell) und gibt JPEG zurück.
    nonisolated static func shrink(_ data: Data) -> Data? {
        guard let img = UIImage(data: data) else { return nil }
        return shrink(img)
    }
    nonisolated static func shrink(_ img: UIImage) -> Data? {
        guard img.size.width > 0 else { return nil }
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        format.opaque = true
        let r = UIGraphicsImageRenderer(size: CGSize(width: 224, height: 224), format: format)
        let out = r.image { ctx in
            UIColor.white.setFill()
            ctx.fill(CGRect(x: 0, y: 0, width: 224, height: 224))
            img.draw(in: CGRect(x: 0, y: 0, width: 224, height: 224))
        }
        return out.jpegData(compressionQuality: 0.85)
    }

    /// Verkleinert auf höchstens 448 Pixel und behält das Seitenverhältnis. Lange Bildstreifen bleiben grösser (kurze Seite bis 256,
    /// lange bis 1600 Pixel), damit die Bilderkennung die einzelnen Fotos darin noch erkennt (wie standbild() in content.js).
    nonisolated static func verkleinert(_ img: UIImage) -> Data? {
        guard img.size.width > 0, img.size.height > 0 else { return nil }
        let kurz = min(img.size.width, img.size.height), lang = max(img.size.width, img.size.height)
        let m = min(1, max(448 / lang, min(256 / kurz, 1600 / lang)))
        let ziel = CGSize(width: max(1, (img.size.width * m).rounded()), height: max(1, (img.size.height * m).rounded()))
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        format.opaque = true
        return UIGraphicsImageRenderer(size: ziel, format: format).image { ctx in
            UIColor.white.setFill()
            ctx.fill(CGRect(origin: .zero, size: ziel))
            img.draw(in: CGRect(origin: .zero, size: ziel))
        }.jpegData(compressionQuality: 0.85)
    }

    /// Prüft eine heruntergeladene Bilddatei. true = unbedenklich.
    func isImageFileOK(_ url: URL, strict: Bool) async -> Bool {
        guard let data = try? Data(contentsOf: url),
              let b64 = UIImage(data: data).flatMap(Self.verkleinert)?.base64EncodedString() else { return false }
        let r = await classify(src: "download", dataUrl: "data:image/jpeg;base64," + b64)
        guard r["ok"] as? Bool == true else { return false }
        guard let s = r["scores"] as? [String: Any] else { return true }
        return !Verdict.isBad(s, strict: strict)
    }
}

/// Gleiche Schwellen wie im Inhaltsskript (content.js).
enum Verdict {
    static func isBad(_ s: [String: Any], strict: Bool) -> Bool {
        func v(_ k: String) -> Double { (s[k] as? NSNumber)?.doubleValue ?? 0 }
        let explicit = v("porn") + v("hentai"), sexy = v("sexy")
        if strict { return explicit >= 0.3 || sexy >= 0.45 || explicit + sexy >= 0.6 }
        return explicit >= 0.55 || sexy >= 0.85
    }
}

/// Hält die unsichtbare Bilderkennung im Fenster, damit sie mit voller Geschwindigkeit läuft.
struct ClassifierHost: UIViewRepresentable {
    func makeUIView(context: Context) -> UIView {
        let host = UIView(frame: CGRect(x: 0, y: 0, width: 4, height: 4))
        host.isUserInteractionEnabled = false
        host.alpha = 0.02
        let wv = Classifier.shared.webView
        wv.removeFromSuperview()
        wv.frame = host.bounds
        host.addSubview(wv)
        return host
    }
    func updateUIView(_ uiView: UIView, context: Context) {}
}
