import CoreML
import CoreVideo
import Foundation
import JavaScriptCore
import Vision

/// Liest den Text auf dem Bildschirm mit Apples Texterkennung und prüft ihn mit dem Textfilter von Lumen
/// (textfilter.txt = mac-app/lib/textfilter.js auf main). Alles auf dem iPhone. Der Text wird weder gespeichert noch protokolliert.
final class Textpruefer {
    private let js: JSContext
    private let filter: JSValue

    init() throws {
        guard let url = Bundle.main.url(forResource: "textfilter", withExtension: "txt"), let c = JSContext() else { throw CocoaError(.fileNoSuchFile) }
        c.evaluateScript("var module = { exports: {} };")
        c.evaluateScript(try String(contentsOf: url, encoding: .utf8))
        guard let f = c.objectForKeyedSubscript("module")?.objectForKeyedSubscript("exports")?.objectForKeyedSubscript("bad"), !f.isUndefined else { throw CocoaError(.featureUnsupported) }
        js = c; filter = f
    }

    /// Ergebnis: Ist der Text unpassend, und wie viele Zeichen waren zu lesen?
    func pruefe(_ buffer: CVPixelBuffer) throws -> (treffer: Bool, zeichen: Int) {
        let r = VNRecognizeTextRequest()
        r.recognitionLevel = .accurate
        r.recognitionLanguages = ["de-DE", "en-US", "fr-FR", "it-IT"]
        r.usesLanguageCorrection = false
        // Im Hintergrund ist der Grafikchip gesperrt: Neural Engine, sonst Prozessor
        for (stufe, geraete) in try r.supportedComputeStageDevices {
            let ohneGrafik = geraete.filter { if case .gpu = $0 { return false }; return true }
            let ane = ohneGrafik.first { if case .neuralEngine = $0 { return true }; return false }
            if let g = ane ?? ohneGrafik.first { r.setComputeDevice(g, for: stufe) }
        }
        try VNImageRequestHandler(cvPixelBuffer: buffer, orientation: .up).perform([r])
        let text = (r.results ?? []).compactMap { $0.topCandidates(1).first }.filter { $0.confidence >= 0.4 }.map(\.string).joined(separator: "\n")
        return (filter.call(withArguments: [text, true])?.toBool() ?? false, text.count)
    }
}
