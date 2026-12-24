import AppIntents
import SwiftUI
import WidgetKit

// «Durchatmen»: der Notfall-Knopf ohne Suchen, vom Sperrbildschirm, vom Kontrollzentrum oder von der Aktionstaste aus.
// Der Name ist bewusst neutral: Wer mitschaut, sieht nur eine Atemübung. Lumen zählt hier nichts und zeigt nichts Privates.
// Diese Datei gehört zur App und zu den Widgets: Apple öffnet die App nur, wenn beide den Befehl kennen.

/// Apples «Öffnen»-Befehl verlangt ein Ziel. Es gibt nur dieses eine.
enum DurchatmenZiel: String, AppEnum {
    case durchatmen
    static let typeDisplayRepresentation: TypeDisplayRepresentation = "Durchatmen"
    static let caseDisplayRepresentations: [DurchatmenZiel: DisplayRepresentation] = [.durchatmen: "Durchatmen"]
}

struct DurchatmenIntent: OpenIntent {
    static let title: LocalizedStringResource = "Durchatmen"
    static let description = IntentDescription("Öffnet Lumen bei der Hilfe für schwere Momente und pausiert den Browser 12 Minuten.")
    @Parameter(title: "Ziel", default: .durchatmen) var target: DurchatmenZiel

    init() {}

    @MainActor
    func perform() async throws -> some IntentResult {
        #if !LUMEN_WIDGET
        if AppStore.shared.setupDone { WidgetZiel.durchatmen(Navigation.shared) }
        #endif
        return .result()
    }
}

#if LUMEN_WIDGET
/// Knopf fürs Kontrollzentrum, für die zwei Knöpfe unten am Sperrbildschirm und für die Aktionstaste (ab iOS 18)
@available(iOS 18.0, *)
struct DurchatmenKnopf: ControlWidget {
    var body: some ControlWidgetConfiguration {
        StaticControlConfiguration(kind: "ch.lumenapp.durchatmen") {
            ControlWidgetButton(action: DurchatmenIntent()) {
                Label("Durchatmen", systemImage: "wind")
            }
        }
        .displayName("Durchatmen")
        .description("Öffnet Lumen bei der Hilfe für schwere Momente und pausiert den Browser 12 Minuten.")
    }
}

/// Rundes Widget für den Sperrbildschirm (ab iOS 17)
struct DurchatmenWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "durchatmen", provider: DurchatmenPlan()) { _ in
            ZStack {
                AccessoryWidgetBackground()
                Image(systemName: "wind").font(.system(size: 26, weight: .semibold)).widgetAccentable()
            }
            .accessibilityElement()
            .accessibilityLabel(Text("Durchatmen"))
            .widgetURL(Ziel.url("durchatmen"))
            .containerBackground(for: .widget) { Color.clear }
        }
        .configurationDisplayName("Durchatmen")
        .description("Öffnet Lumen bei der Hilfe für schwere Momente und pausiert den Browser 12 Minuten.")
        .supportedFamilies([.accessoryCircular])
    }
}

struct DurchatmenEintrag: TimelineEntry { let date: Date }

/// Das Bild ändert sich nie, darum genügt ein einziger Eintrag.
struct DurchatmenPlan: TimelineProvider {
    func placeholder(in context: Context) -> DurchatmenEintrag { .init(date: Date()) }
    func getSnapshot(in context: Context, completion: @escaping (DurchatmenEintrag) -> Void) { completion(.init(date: Date())) }
    func getTimeline(in context: Context, completion: @escaping (Timeline<DurchatmenEintrag>) -> Void) {
        completion(Timeline(entries: [.init(date: Date())], policy: .never))
    }
}
#endif
