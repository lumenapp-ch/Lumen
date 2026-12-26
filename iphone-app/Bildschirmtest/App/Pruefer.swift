import CoreImage
import CoreML
import CoreVideo
import Foundation

/// Bewertet ein Bildschirmbild wie Lumen: das eigene Bildmodell (Massstab, siehe mac-app/build/bildmodell auf main) entscheidet über
/// Aufreizendes, das ältere (nsfwjs) sichert Eindeutiges ab. Läuft ohne Grafikchip, denn den darf eine App im Hintergrund nicht
/// benutzen. Es wird kein Bild gespeichert.
final class Pruefer {
    struct Werte {
        var eindeutig = 0.0   // porn + hentai
        var freizuegig = 0.0  // sexy
        var figur = 0.0
        var reiz = 0.0
        /// Schwellen für ein einzelnes Bild, Verdict.isBad(strict: true) in Lumen
        var bildSchlecht: Bool { eindeutig >= 0.3 || freizuegig >= 0.45 || eindeutig + freizuegig >= 0.6 }
        /// Schwellen für einen Bildschirmausschnitt mit Text und Knöpfen darin, bpUrteil in Lumen
        var schirmSchlecht: Bool { eindeutig >= 0.6 || freizuegig >= 0.8 || eindeutig + freizuegig >= 0.9 }
        var summe: Double { eindeutig + freizuegig }
    }
    enum Art: String { case nichts = "", bild = "Bild", video = "Video", probe = "Probebild" }
    struct Ergebnis {
        var art = Art.nichts
        var werte = Werte()          // die auffälligste Stelle
        var reizSchnitt: Double?     // nur bei einem bildschirmfüllenden Bild oder Video
        var bildAnteil = 0.0
        var unveraendert = false     // Bildschirm steht still: letztes Urteil gilt weiter
    }

    private let massstab: MLModel, alt: MLModel
    private let kontext = CIContext(options: [.useSoftwareRenderer: true, .cacheIntermediates: false])
    private let farbe = CGColorSpace(name: CGColorSpace.sRGB)!
    private let klein: CVPixelBuffer
    private var schirm: CVPixelBuffer?
    private var letztesGrau: [UInt8] = []
    private var letztes = Ergebnis()
    private var zuletztGeprueft = Date.distantPast
    private var reize: [Double] = []
    private var unten = false

    private static let schirmBreite = 480

    init() throws {
        let k = MLModelConfiguration()
        k.computeUnits = .cpuAndNeuralEngine
        func lade(_ n: String) throws -> MLModel {
            guard let url = Bundle.main.url(forResource: n, withExtension: "mlmodelc") else { throw CocoaError(.fileNoSuchFile) }
            return try MLModel(contentsOf: url, configuration: k)
        }
        massstab = try lade("Massstab"); alt = try lade("Bilderkennung")
        klein = try Self.puffer(224, 224)
    }

    private static func puffer(_ b: Int, _ h: Int) throws -> CVPixelBuffer {
        var p: CVPixelBuffer?
        CVPixelBufferCreate(nil, b, h, kCVPixelFormatType_32BGRA, [kCVPixelBufferIOSurfacePropertiesKey: [:]] as CFDictionary, &p)
        guard let p else { throw CocoaError(.featureUnsupported) }
        return p
    }

    func pruefe(_ buffer: CVPixelBuffer) throws -> Ergebnis {
        // Einmal verkleinern, danach nur noch mit dem kleinen Bild rechnen
        let voll = CIImage(cvPixelBuffer: buffer), g = voll.extent
        let b = Self.schirmBreite, h = max(224, Int(CGFloat(b) * g.height / g.width))
        if schirm.map({ CVPixelBufferGetWidth($0) != b || CVPixelBufferGetHeight($0) != h }) ?? true { schirm = try Self.puffer(b, h) }
        guard let schirm else { throw CocoaError(.featureUnsupported) }
        let ganz = CGRect(x: 0, y: 0, width: b, height: h)
        kontext.render(voll.transformed(by: CGAffineTransform(scaleX: CGFloat(b) / g.width, y: CGFloat(h) / g.height), highQualityDownsample: true),
                       to: schirm, bounds: ganz, colorSpace: farbe)

        let (grau, probe, flaeche) = lies(schirm, b, h)
        let jetzt = Date()
        if stehtStill(grau), jetzt.timeIntervalSince(zuletztGeprueft) < 5 {
            var r = letztes; r.unveraendert = true
            return r
        }
        letztesGrau = grau; zuletztGeprueft = jetzt

        var r = Ergebnis(bildAnteil: flaeche.anteil)
        if probe { r.art = .probe; letztes = r; return r }

        let bild = CIImage(cvPixelBuffer: schirm)
        func nimm(_ w: Werte, _ schlecht: Bool) {
            if schlecht { r.art = .bild }
            if w.summe > r.werte.summe { r.werte = w }
        }
        let g0 = try werte(bild, ganz, h)
        // Bildschirmfüllend (Reels, Shorts, TikTok): wie die Kurzvideos in Lumen
        let voller = flaeche.stellen.first.map { $0.width * $0.height >= 0.6 * ganz.width * ganz.height } ?? false
        if voller, flaeche.anteil >= 0.4 {
            unten.toggle()
            let q = CGFloat(b), y = unten ? max(0, CGFloat(h) * 0.95 - q) : min(CGFloat(h) * 0.1, CGFloat(h) - q)
            let n = try werte(bild, CGRect(x: 0, y: y, width: q, height: q), h)
            reize = Array((reize + [(g0.reiz + 2 * n.reiz) / 3]).suffix(8))
            let schnitt = reize.reduce(0, +) / Double(reize.count)
            r.reizSchnitt = schnitt
            for w in [g0, n] {
                // Ein auffälliges Einzelbild zählt nur, wenn der Schnitt nicht dagegen spricht; Eindeutiges immer
                nimm(w, w.eindeutig >= 0.3 || (w.bildSchlecht && schnitt >= (w.freizuegig >= 0.85 ? -1 : -0.3)))
            }
            if schnitt >= [1: 1.5, 2: 0.7][reize.count, default: 0] { r.art = .video }
        } else {
            reize = []
            // Seiten mit Text und mehreren Bildern: jedes gefundene Bild einzeln, der ganze Bildschirm nur mit der höheren Schwelle
            nimm(g0, g0.eindeutig >= 0.6 || (g0.schirmSchlecht && flaeche.anteil >= Bildflaeche.wenigBild))
            if flaeche.anteil >= Bildflaeche.ohneBild {
                for ort in flaeche.stellen where ort.width >= 64 && ort.height >= 64 {
                    // Lange Bildreihen in Stücke teilen, sonst wird jedes Bild darin zu klein
                    let stuecke = max(1, min(3, Int((ort.height / ort.width).rounded())))
                    for i in 0..<stuecke {
                        let t = CGRect(x: ort.minX, y: ort.minY + ort.height * CGFloat(i) / CGFloat(stuecke), width: ort.width, height: ort.height / CGFloat(stuecke))
                        let w = try werte(bild, t, h)
                        nimm(w, w.bildSchlecht)
                    }
                }
            }
        }
        letztes = r
        return r
    }

    /// Beide Modelle auf einen Ausschnitt (Ursprung oben links) anwenden, zusammengerechnet wie urteil() in mac-app/build/classifier-src.js
    private func werte(_ bild: CIImage, _ ort: CGRect, _ h: Int) throws -> Werte {
        let f = CGRect(x: ort.minX, y: CGFloat(h) - ort.maxY, width: ort.width, height: ort.height) // CIImage zählt von unten
        let a = bild.cropped(to: f)
            .transformed(by: CGAffineTransform(translationX: -f.minX, y: -f.minY))
            .transformed(by: CGAffineTransform(scaleX: 224 / f.width, y: 224 / f.height), highQualityDownsample: true)
        kontext.render(a, to: klein, bounds: CGRect(x: 0, y: 0, width: 224, height: 224), colorSpace: farbe)
        let ein = try MLDictionaryFeatureProvider(dictionary: ["bild": MLFeatureValue(pixelBuffer: klein)])
        guard let n = try massstab.prediction(from: ein).featureValue(for: "werte")?.multiArrayValue, n.count == 3,
              let w = try alt.prediction(from: ein).featureValue(for: "werte")?.multiArrayValue, w.count == 5 else { throw CocoaError(.featureUnsupported) }
        let p = n[0].doubleValue
        guard p >= 0, p <= 1 else { throw CocoaError(.featureUnsupported) }
        let roh = w[1].doubleValue + w[3].doubleValue // Reihenfolge: Drawing, Hentai, Neutral, Porn, Sexy
        return Werte(eindeutig: roh * (p < 0.05 && roh < 0.97 ? 0.2 : 1),
                     freizuegig: p < 0.6 ? p * 0.7 : p < 0.9 ? 0.45 + (p - 0.6) / 0.3 * 0.4 : 0.85 + (p - 0.9) / 0.1 * 0.15,
                     figur: n[1].doubleValue, reiz: n[2].doubleValue)
    }

    private func lies(_ b: CVPixelBuffer, _ breite: Int, _ hoehe: Int) -> (grau: [UInt8], probe: Bool, flaeche: (anteil: Double, stellen: [CGRect])) {
        CVPixelBufferLockBaseAddress(b, .readOnly)
        defer { CVPixelBufferUnlockBaseAddress(b, .readOnly) }
        guard let p = CVPixelBufferGetBaseAddress(b)?.assumingMemoryBound(to: UInt8.self) else { return ([], false, (1, [])) }
        let zeile = CVPixelBufferGetBytesPerRow(b)
        // Graubild 24 × 48, ohne die Statusleiste mit der Uhr
        var grau = [UInt8](); grau.reserveCapacity(24 * 48)
        let oben = hoehe / 16
        for y in 0..<48 { for x in 0..<24 {
            let q = (oben + (hoehe - oben) * (2 * y + 1) / 96) * zeile + breite * (2 * x + 1) / 48 * 4
            grau.append(UInt8((Int(p[q]) + 2 * Int(p[q + 1]) + Int(p[q + 2])) / 4))
        } }
        // Harmloses Probebild: kräftiges Magenta in der Bildmitte
        var n = 0, alle = 0
        for y in stride(from: hoehe / 2 - 40, to: hoehe / 2 + 40, by: 8) { for x in stride(from: breite / 2 - 40, to: breite / 2 + 40, by: 8) {
            let q = y * zeile + x * 4
            alle += 1
            if p[q] > 180 && p[q + 1] < 90 && p[q + 2] > 180 { n += 1 }
        } }
        return (grau, n * 10 >= alle * 9, Bildflaeche.suchen(p, zeile: zeile, breite: breite, hoehe: hoehe))
    }

    private func stehtStill(_ grau: [UInt8]) -> Bool {
        guard !grau.isEmpty, grau.count == letztesGrau.count else { return false }
        var anders = 0
        for i in grau.indices where abs(Int(grau[i]) - Int(letztesGrau[i])) > 6 { anders += 1 }
        return anders <= 3
    }
}
