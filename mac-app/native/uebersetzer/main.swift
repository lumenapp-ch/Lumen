// Lumen Uebersetzer Helper: übersetzt am Mac mit Apples eigener Übersetzung (Translation-Framework, ab macOS 15),
// direkt auf dem Gerät, ohne Google und ohne fremden Server. Lumen startet dieses Hilfsprogramm bei Bedarf.
// Aufträge kommen als JSON-Zeilen über stdin, Antworten gehen als JSON-Zeilen über stdout:
//   {"id":1,"texte":["Hallo"],"von":"de"|null,"ziel":"en","titel":"Lumen übersetzt …"}
//   {"id":1,"texte":["Hello"],"von":"de"}   oder   {"id":1,"fehler":"zuAlt"|"sprache"|"abgebrochen"|"fehler"}
// Sind beide Sprachpakete schon geladen (ab macOS 26), übersetzt es ohne Fenster. Sonst öffnet es ein kleines Fenster,
// in dem macOS bei Bedarf fragt, ob das Sprachpaket von Apple geladen werden darf (einmalig je Sprache).
import AppKit
import SwiftUI
import NaturalLanguage
#if canImport(Translation)
import Translation
#endif

struct Auftrag: Decodable { let id: Int; let texte: [String]; let von: String?; let ziel: String; let titel: String? }
struct Antwort: Encodable { let id: Int; var texte: [String?]? = nil; var von: String? = nil; var fehler: String? = nil }

func senden(_ a: Antwort) {
    guard var d = try? JSONEncoder().encode(a) else { return }
    d.append(0x0a)
    FileHandle.standardOutput.write(d)
}

/// Sprache eines Textes erkennen (auf dem Gerät), z. B. "de", "en", "zh-Hans"
func erkenne(_ texte: [String]) -> String? {
    let r = NLLanguageRecognizer()
    r.processString(String(texte.joined(separator: "\n").prefix(4000)))
    guard let l = r.dominantLanguage, l != .undetermined else { return nil }
    return l.rawValue
}

@MainActor
final class Arbeiter {
    static let shared = Arbeiter()
    private var schlange: [Auftrag] = []
    private var laeuft = false
    private var fenster: NSWindow?
    private var imFenster: (auftrag: Auftrag, von: String?)?

    func neu(_ a: Auftrag) {
        schlange.append(a)
        if !laeuft { weiter() }
    }

    private func weiter() {
        guard let a = schlange.first else { laeuft = false; fensterZu(); return }
        laeuft = true
        Task { await self.bearbeite(a) }
    }

    private func fertig(_ r: Antwort) {
        senden(r)
        if !schlange.isEmpty { schlange.removeFirst() }
        weiter()
    }

    private func bearbeite(_ a: Auftrag) async {
        #if canImport(Translation)
        guard #available(macOS 15.0, *) else { fertig(Antwort(id: a.id, fehler: "zuAlt")); return }
        let gewuenscht = (a.von ?? "").isEmpty || a.von == "auto" ? nil : a.von
        let von = gewuenscht ?? erkenne(a.texte)
        if let von, Locale.Language(identifier: von).languageCode == Locale.Language(identifier: a.ziel).languageCode {
            fertig(Antwort(id: a.id, texte: a.texte, von: von)); return   // schon in der Zielsprache
        }
        let ziel = Locale.Language(identifier: a.ziel)
        let quelle = von.map { Locale.Language(identifier: $0) }
        if let quelle {
            let status = await LanguageAvailability().status(from: quelle, to: ziel)
            if status == .unsupported { fertig(Antwort(id: a.id, von: von, fehler: "sprache")); return }
            #if compiler(>=6.2)
            if status == .installed, #available(macOS 26.0, *) {
                let s = TranslationSession(installedSource: quelle, target: ziel)
                do { fertig(try await uebersetze(s, a, von)) } catch { fertig(Antwort(id: a.id, von: von, fehler: "fehler")) }
                return
            }
            #endif
        }
        // Mit kleinem Fenster: dort fragt macOS bei Bedarf nach dem Sprachpaket
        imFenster = (a, von)
        fensterAuf(HostAnsicht(konfig: TranslationSession.Configuration(source: quelle, target: ziel),
                               titel: a.titel ?? "Lumen übersetzt mit Apple, direkt auf deinem Mac …").id(a.id))
        #else
        fertig(Antwort(id: a.id, fehler: "zuAlt"))
        #endif
    }

    #if canImport(Translation)
    @available(macOS 15.0, *)
    func arbeite(_ session: TranslationSession) async {
        guard let f = imFenster else { return }
        imFenster = nil
        let a = f.auftrag, von = f.von
        do {
            try await session.prepareTranslation()
            fertig(try await uebersetze(session, a, von))
        } catch {
            fertig(Antwort(id: a.id, von: von, fehler: error is CancellationError ? "abgebrochen" : "fehler"))
        }
    }

    @available(macOS 15.0, *)
    private func uebersetze(_ s: TranslationSession, _ a: Auftrag, _ von: String?) async throws -> Antwort {
        let anfragen = a.texte.enumerated().map { TranslationSession.Request(sourceText: $0.element, clientIdentifier: String($0.offset)) }
        var out = [String?](repeating: nil, count: a.texte.count)
        var erkannt = von
        for r in try await s.translations(from: anfragen) {
            if let c = r.clientIdentifier, let i = Int(c), i < out.count { out[i] = r.targetText }
            if erkannt == nil { erkannt = r.sourceLanguage.languageCode?.identifier }
        }
        return Antwort(id: a.id, texte: out, von: erkannt)
    }
    #endif

    private func fensterAuf<V: View>(_ ansicht: V) {
        if fenster == nil {
            let w = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 360, height: 130), styleMask: [.titled], backing: .buffered, defer: false)
            w.title = "Lumen"
            w.isReleasedWhenClosed = false
            w.level = .floating
            fenster = w
        }
        fenster?.contentView = NSHostingView(rootView: ansicht)
        fenster?.center()
        NSApp.activate(ignoringOtherApps: true)
        fenster?.makeKeyAndOrderFront(nil)
    }

    private func fensterZu() { fenster?.orderOut(nil) }
}

#if canImport(Translation)
@available(macOS 15.0, *)
struct HostAnsicht: View {
    let konfig: TranslationSession.Configuration
    let titel: String
    var body: some View {
        VStack(spacing: 12) {
            ProgressView().controlSize(.small)
            Text(titel).font(.system(size: 13)).multilineTextAlignment(.center).fixedSize(horizontal: false, vertical: true)
        }
        .padding(22)
        .frame(width: 360, height: 130)
        .translationTask(konfig) { session in
            await Arbeiter.shared.arbeite(session)
        }
    }
}
#endif

// Aufträge lesen; endet Lumen (stdin zu), endet auch das Hilfsprogramm
Thread.detachNewThread {
    while let zeile = readLine(strippingNewline: true) {
        guard let d = zeile.data(using: .utf8), let a = try? JSONDecoder().decode(Auftrag.self, from: d) else { continue }
        Task { @MainActor in Arbeiter.shared.neu(a) }
    }
    exit(0)
}
let app = NSApplication.shared
app.setActivationPolicy(.accessory)
app.run()
