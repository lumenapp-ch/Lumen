import SwiftUI
#if canImport(Translation)
import Translation
#endif

/// Übersetzen am iPhone mit Apples eigener Übersetzung (Translation-Framework, ab iOS 18).
/// Die Sprachpakete lädt iOS einmal von Apple; danach übersetzt das iPhone selbst, ohne Google und ohne fremden Server.
/// Eine Sitzung gibt es nur über SwiftUI (`translationTask`): Aufträge kommen in eine Warteschlange, die unsichtbare
/// `UebersetzerHost`-Ansicht am richtigen Ort (Hauptfenster oder geöffnetes Blatt) führt sie aus.
@MainActor
final class AppleUebersetzer: ObservableObject {
    static let shared = AppleUebersetzer()

    enum Fehler: Error { case zuAlt, abgebrochen }
    /// Wo die Sitzung laufen soll: "haupt" (Browser-Seite) oder "blatt" (Übersetzer-Seite im Blatt).
    /// Nur dort kann iOS bei Bedarf fragen, ob das Sprachpaket geladen werden darf.
    @Published private(set) var ort = ""
    @Published private(set) var version = 0

    private struct Auftrag {
        let texte: [String]; let von: String?; let ziel: String; let ort: String
        let fertig: CheckedContinuation<(texte: [String?], von: String?), Error>
    }
    private var schlange: [Auftrag] = []
    private(set) var aktuell: (von: String?, ziel: String)?

    nonisolated static var verfuegbar: Bool { if #available(iOS 18.0, *) { return true } else { return false } }

    /// Sprachen, die Apples Übersetzung kennt (Auswahl wie im Übersetzer der Mac-App, ohne Latein und Kroatisch).
    nonisolated static let sprachen = ["de": "Deutsch", "en": "Englisch", "fr": "Französisch", "it": "Italienisch", "es": "Spanisch", "pt": "Portugiesisch",
                           "nl": "Niederländisch", "pl": "Polnisch", "uk": "Ukrainisch"]

    /// Übersetzt viele Texte auf einmal; `von` = nil erkennt die Sprache selbst.
    func uebersetze(_ texte: [String], von: String?, ziel: String, ort: String) async throws -> (texte: [String?], von: String?) {
        guard Self.verfuegbar else { throw Fehler.zuAlt }
        return try await withCheckedThrowingContinuation { c in
            schlange.append(Auftrag(texte: texte, von: von, ziel: ziel, ort: ort, fertig: c))
            if schlange.count == 1 { naechster() }
        }
    }

    private func naechster() {
        guard let a = schlange.first else { aktuell = nil; ort = ""; return }
        aktuell = (a.von, a.ziel); ort = a.ort; version += 1
    }

    #if canImport(Translation)
    @available(iOS 18.0, *)
    func konfiguration(fuer ort: String) -> TranslationSession.Configuration? {
        guard ort == self.ort, let a = aktuell else { return nil }
        var k = TranslationSession.Configuration(source: a.von.map { Locale.Language(identifier: $0) }, target: Locale.Language(identifier: a.ziel))
        for _ in 0..<(version % 1000) { k.invalidate() }   // gleiche Sprachen zweimal hintereinander: neue Version löst erneut aus
        return k
    }

    @available(iOS 18.0, *)
    func arbeite(_ session: TranslationSession) async {
        guard let a = schlange.first else { return }
        do {
            try await session.prepareTranslation()   // fragt bei Bedarf, ob das Sprachpaket geladen werden darf
            let anfragen = a.texte.enumerated().map { TranslationSession.Request(sourceText: $0.element, clientIdentifier: String($0.offset)) }
            var out = [String?](repeating: nil, count: a.texte.count), erkannt: String? = a.von
            for try await r in session.translate(batch: anfragen) {
                if let s = r.clientIdentifier, let i = Int(s), i < out.count { out[i] = r.targetText }
                if erkannt == nil { erkannt = r.sourceLanguage.languageCode?.identifier }
            }
            a.fertig.resume(returning: (out, erkannt))
        } catch {
            a.fertig.resume(throwing: error)
        }
        schlange.removeFirst()
        naechster()
    }
    #endif

    /// Wird eine Ansicht mit offener Sitzung geschlossen (Blatt zu), bekommen wartende Aufträge eine Fehlermeldung statt ewig zu warten.
    func ortWeg(_ weg: String) {
        guard ort == weg else { return }
        let alle = schlange.filter { $0.ort == weg }
        schlange.removeAll { $0.ort == weg }
        alle.forEach { $0.fertig.resume(throwing: Fehler.abgebrochen) }
        naechster()
    }
}

/// Unsichtbarer Platz für die Übersetzungs-Sitzung (im Hauptfenster und in jedem Blatt).
struct UebersetzerHost: View {
    let ort: String
    @ObservedObject private var u = AppleUebersetzer.shared

    var body: some View {
        Group {
            #if canImport(Translation)
            if #available(iOS 18.0, *) {
                Color.clear
                    .translationTask(u.konfiguration(fuer: ort)) { session in
                        await u.arbeite(session)
                    }
            } else {
                Color.clear
            }
            #else
            Color.clear
            #endif
        }
        .frame(width: 0, height: 0)
        .accessibilityHidden(true)
        .onDisappear { u.ortWeg(ort) }
    }
}
