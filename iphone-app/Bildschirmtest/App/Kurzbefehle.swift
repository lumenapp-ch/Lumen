import AppIntents

/// Für Automationen in Apples App «Kurzbefehle»: Wird eine bestimmte App geöffnet, beginnt das Mitschauen,
/// wird sie geschlossen, endet es. Ohne das Zeichen «geschlossen» schaut der Test einfach weiter mit (sichere Seite).
struct MitschauenBeginnen: AppIntent {
    static let title: LocalizedStringResource = "Mitschauen beginnen"
    static let description = IntentDescription("Für die Automation «App wird geöffnet». Läuft das Mitschauen schon, passiert nichts.")
    static var supportedModes: IntentModes { [.background, .foreground(.dynamic)] }

    @MainActor func perform() async throws -> some IntentResult {
        let m = Mitschauer.shared
        m.appGeoeffnet()
        if !m.laeuft {
            try await continueInForeground(alwaysConfirm: false)
            m.starte()
        }
        return .result()
    }
}

struct MitschauenBeenden: AppIntent {
    static let title: LocalizedStringResource = "Mitschauen beenden"
    static let description = IntentDescription("Für die Automation «App wird geschlossen». Endet nach 30 Sekunden, ausser die App wird vorher wieder geöffnet.")

    @MainActor func perform() async throws -> some IntentResult {
        Mitschauer.shared.appGeschlossen()
        return .result()
    }
}
