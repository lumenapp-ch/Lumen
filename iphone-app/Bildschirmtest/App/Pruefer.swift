import CoreImage
import CoreML
import CoreVideo
import Foundation

/// Bewertet ein Bildschirmbild mit derselben Bilderkennung wie Lumen (nsfwjs, als Core ML).
/// Läuft ohne Grafikchip, denn den darf eine App im Hintergrund nicht benutzen. Es wird kein Bild gespeichert.
final class Pruefer {
    struct Ergebnis {
        var eindeutig: Double   // porn + hentai
        var freizuegig: Double  // sexy
        var probebild: Bool
        /// Gleiche Schwellen wie Verdict.isBad(strict: true) in Lumen
        var treffer: Bool { eindeutig >= 0.3 || freizuegig >= 0.45 || eindeutig + freizuegig >= 0.6 }
    }

    private let modell: MLModel
    private let kontext = CIContext(options: [.useSoftwareRenderer: true, .cacheIntermediates: false])
    private let klein: CVPixelBuffer

    init() throws {
        let k = MLModelConfiguration()
        k.computeUnits = .cpuAndNeuralEngine
        guard let url = Bundle.main.url(forResource: "Bilderkennung", withExtension: "mlmodelc") else { throw CocoaError(.fileNoSuchFile) }
        modell = try MLModel(contentsOf: url, configuration: k)
        var b: CVPixelBuffer?
        CVPixelBufferCreate(nil, 224, 224, kCVPixelFormatType_32BGRA, [kCVPixelBufferIOSurfacePropertiesKey: [:]] as CFDictionary, &b)
        guard let b else { throw CocoaError(.featureUnsupported) }
        klein = b
    }

    /// Ganzer Bildschirm und drei Quadrate (oben, Mitte, unten), damit auch ein kleineres Bild auffällt. Das ungünstigste zählt.
    func pruefe(_ buffer: CVPixelBuffer) throws -> Ergebnis {
        let bild = CIImage(cvPixelBuffer: buffer)
        let g = bild.extent
        let s = min(g.width, g.height)
        var felder = [g]
        for i in 0..<3 {
            let t = CGFloat(i) / 2
            felder.append(CGRect(x: g.minX + (g.width - s) * t, y: g.minY + (g.height - s) * t, width: s, height: s))
        }
        var r = Ergebnis(eindeutig: 0, freizuegig: 0, probebild: false)
        for (i, f) in felder.enumerated() {
            let a = bild.cropped(to: f)
                .transformed(by: CGAffineTransform(translationX: -f.minX, y: -f.minY))
                .transformed(by: CGAffineTransform(scaleX: 224 / f.width, y: 224 / f.height), highQualityDownsample: true)
            kontext.render(a, to: klein, bounds: CGRect(x: 0, y: 0, width: 224, height: 224), colorSpace: CGColorSpace(name: CGColorSpace.sRGB))
            if i == 2 && istProbebild() { r.probebild = true }
            let ein = try MLDictionaryFeatureProvider(dictionary: ["bild": MLFeatureValue(pixelBuffer: klein)])
            guard let w = try modell.prediction(from: ein).featureValue(for: "werte")?.multiArrayValue, w.count == 5 else { continue }
            // Reihenfolge: Drawing, Hentai, Neutral, Porn, Sexy
            let e = w[1].doubleValue + w[3].doubleValue, x = w[4].doubleValue
            if e + x > r.eindeutig + r.freizuegig { r.eindeutig = e; r.freizuegig = x }
        }
        return r
    }

    /// Harmloses Probebild: kräftiges Magenta in der Bildmitte
    private func istProbebild() -> Bool {
        CVPixelBufferLockBaseAddress(klein, .readOnly)
        defer { CVPixelBufferUnlockBaseAddress(klein, .readOnly) }
        guard let p = CVPixelBufferGetBaseAddress(klein)?.assumingMemoryBound(to: UInt8.self) else { return false }
        let zeile = CVPixelBufferGetBytesPerRow(klein)
        var n = 0, alle = 0
        for y in stride(from: 90, to: 134, by: 4) {
            for x in stride(from: 90, to: 134, by: 4) {
                let q = p + y * zeile + x * 4
                alle += 1
                if q[0] > 180 && q[1] < 90 && q[2] > 180 { n += 1 }
            }
        }
        return n * 10 >= alle * 9
    }
}
