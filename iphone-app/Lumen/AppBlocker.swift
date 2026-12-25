// Ganze Datei nur mit Apples Family-Controls-Erlaubnis (release/testflight setzt FAMILY_CONTROLS über die Repo-Variable
// LUMEN_FAMILY_CONTROLS = ja). Ohne Erlaubnis ist nichts davon im App-Store-Programm (Regel 2.5.19: keine ruhenden Funktionen).
#if FAMILY_CONTROLS || DEBUG
import SwiftUI
import FamilyControls
import ManagedSettings

// Apps auf dem iPhone direkt in Lumen sperren oder freigeben.
// Apple erlaubt das nur über die Bildschirmzeit-Schnittstelle (Family Controls):
// Lumen sieht die Apps nicht selbst, sondern zeigt Apples eigene App-Liste.
// Dafür braucht es das bezahlte Apple-Entwicklerkonto und die Fähigkeit „Family Controls“ in Xcode.

@MainActor
final class AppBlocker: ObservableObject {
    static let shared = AppBlocker()

    @Published var selection = FamilyActivitySelection()
    @Published private(set) var authorized = false
    @Published var message = ""
    /// Der Bildschirmzeit-Zugriff war erlaubt und wurde in den iPhone-Einstellungen wieder entzogen (21.12.)
    @Published private(set) var entzogen = UserDefaults.standard.bool(forKey: "lumen.fcEntzogen")
    @Published var adultContent: Bool = UserDefaults.standard.object(forKey: "lumen.adult") as? Bool ?? true {
        didSet { UserDefaults.standard.set(adultContent, forKey: "lumen.adult"); apply() }
    }
    private let managed = ManagedSettingsStore()

    private let file: URL = {
        let u = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
            .appendingPathComponent("Lumen", isDirectory: true)
        try? FileManager.default.createDirectory(at: u, withIntermediateDirectories: true)
        return u.appendingPathComponent("apps.json")
    }()

    private init() {
        if let d = try? Data(contentsOf: file), let s = try? JSONDecoder().decode(FamilyActivitySelection.self, from: d) {
            selection = s
        }
        pruefeZugriff()
    }

    /// Nicht mit «== .approved» vergleichen: Seit iOS 26.4 gibt es eine zweite Art von Ja (mit Zugriff auf Nutzungsdaten, nur EU)
    private static var erlaubt: Bool {
        let s = AuthorizationCenter.shared.authorizationStatus
        return s != .denied && s != .notDetermined
    }

    /// Beim Start und bei jeder Rückkehr in die App: Wurde der Zugriff entzogen, sind die App-Sperren und der
    /// Löschschutz weg. Das hält Lumen fest (Wochenbericht) und zeigt es deutlich an.
    func pruefeZugriff() {
        authorized = Self.erlaubt
        let warErlaubt = UserDefaults.standard.bool(forKey: "lumen.fcErlaubt")
        if authorized {
            UserDefaults.standard.set(true, forKey: "lumen.fcErlaubt")
            if entzogen { entzogen = false; UserDefaults.standard.set(false, forKey: "lumen.fcEntzogen") }
        } else if warErlaubt && !entzogen {
            entzogen = true
            UserDefaults.standard.set(true, forKey: "lumen.fcEntzogen")
            Report.count("aenderungen"); Report.count("gelockert") // im Wochenbericht: «Schutz gelockert»
            Meldung.melden("umgehung", "zugriffWeg")
        }
    }

    func authorize() async {
        do {
            // iPhone eines Kindes: Apple fragt nach dem Apple Account der Eltern statt nach Face ID. Danach kann das Kind Lumen ohne sie
            // nicht löschen und den Zugriff nicht ausschalten.
            try await AuthorizationCenter.shared.requestAuthorization(for: Kinder.shared.aktiv ? .child : .individual)
            pruefeZugriff()
            message = ""
            apply()
        } catch {
            authorized = false
            message = Kinder.shared.aktiv && (error as? FamilyControlsError) == .invalidAccountType
                ? "Dafür muss auf diesem iPhone der Apple Account deines Kindes aus eurer Familienfreigabe angemeldet sein."
                : "Das iPhone hat den Zugriff nicht erlaubt. Versuche es später noch einmal."
        }
    }

    /// Gesperrte Apps zeigen beim Öffnen einen Lumen-Hinweis; Lumen selbst lässt sich nicht löschen.
    func apply() {
        guard authorized else { return }
        managed.shield.applications = selection.applicationTokens.isEmpty ? nil : selection.applicationTokens
        managed.shield.applicationCategories = selection.categoryTokens.isEmpty ? nil : .specific(selection.categoryTokens)
        managed.shield.webDomains = selection.webDomainTokens.isEmpty ? nil : selection.webDomainTokens
        managed.application.denyAppRemoval = true
        // Inhalte ab 18 in Apple-Apps (Bücher, Apple TV, Musik, Podcasts, App Store, Safari)
        if adultContent {
            // Apples Skala ist bei Serien und Filmen verschieden (Doku ManagedSettings, US-Stufen): Serien 400 = TV-PG, 500 = TV-14;
            // Filme 300 = PG-13, 400 = R. Bei 400 wären Filme mit R noch erlaubt, oft mit eindeutigen Szenen.
            managed.media.maximumTVShowRating = 400
            managed.media.maximumMovieRating = 300
            managed.media.denyExplicitContent = true            // Musik, Podcasts, Bücher
            managed.media.denyBookstoreErotica = true
            managed.appStore.maximumRating = 600             // Apple-Skala: Apps bis 17+, keine 18+-Apps
            managed.webContent.blockedByFilter = .auto()        // Safari: Websites für Erwachsene
        } else {
            managed.media.maximumTVShowRating = nil
            managed.media.maximumMovieRating = nil
            managed.media.denyExplicitContent = nil
            managed.media.denyBookstoreErotica = nil
            managed.appStore.maximumRating = nil
            managed.webContent.blockedByFilter = nil
        }
        if let d = try? JSONEncoder().encode(selection) { try? d.write(to: file, options: .atomic) }
    }

    /// «Kinderschutz beenden»: alle Sperren aufheben und den Zugriff zurückgeben, sonst liesse sich Lumen danach nicht löschen
    func beenden() {
        managed.clearAllSettings()
        selection = FamilyActivitySelection()
        try? FileManager.default.removeItem(at: file)
        UserDefaults.standard.set(false, forKey: "lumen.fcErlaubt")   // selbst zurückgegeben, nicht entzogen
        UserDefaults.standard.set(false, forKey: "lumen.fcEntzogen")
        entzogen = false
        guard authorized else { return }
        authorized = false
        AuthorizationCenter.shared.revokeAuthorization { _ in }
    }

    func unblock(_ token: ApplicationToken) {
        selection.applicationTokens.remove(token)
        apply()
    }

    func unblockCategory(_ token: ActivityCategoryToken) {
        selection.categoryTokens.remove(token)
        apply()
    }
}

/// «Mehr» › «Einstellungen» › «Apps sperren»: direkt dorthin, hinter demselben Passwort wie die Einstellungen
struct AppsSeite: View {
    @EnvironmentObject var store: AppStore
    @State private var now = Date()
    private let timer = Timer.publish(every: 5, on: .main, in: .common).autoconnect()

    var body: some View {
        Group { if store.isUnlocked { AppsView() } else { PinGate() } }
            .onReceive(timer) { now = $0 }   // sperrt nach 5 Minuten von selbst wieder
            .id(store.isUnlocked)
    }
}

struct AppsView: View {
    @ObservedObject var blocker = AppBlocker.shared
    @State private var picking = false

    var body: some View {
        List {
            if blocker.entzogen && !blocker.authorized {
                Section {
                    Label("Der Bildschirmzeit-Zugriff für Lumen wurde ausgeschaltet. App-Sperren und Löschschutz wirken nicht mehr.", systemImage: "exclamationmark.triangle.fill")
                        .foregroundStyle(Theme.bad)
                }
                .listRowBackground(Theme.card)
            }
            Section {
                NavigationLink { PhoneProtectionGuide() } label: { Label("Lumen fest machen (Bildschirmzeit-Code)", systemImage: "lock.shield") }
            } footer: {
                Text("Mit einem Bildschirmzeit-Code, den nur die Vertrauensperson kennt, lässt sich Lumen nicht mehr löschen. Je nach iOS-Version lässt sich der Zugriff trotzdem ausschalten. Dann zeigt Lumen es hier an und zählt es im Wochenbericht. Hat die Vertrauensperson ihr Handy verbunden, bekommt sie beim nächsten Öffnen von Lumen auch eine Meldung.")
            }
            .listRowBackground(Theme.card)
            if !blocker.authorized {
                Section {
                    Text("Damit Lumen Apps wie Bücher oder Apple TV sperren kann, muss das iPhone einmal den Zugriff auf die Bildschirmzeit erlauben.")
                        .foregroundStyle(Theme.text)
                    Button("Zugriff erlauben") { Task { await blocker.authorize() } }
                    if !blocker.message.isEmpty {
                        Text(I18n.satz(blocker.message)).font(.footnote).foregroundStyle(Theme.bad)
                    }
                } footer: {
                    Text("Apple lässt keine App frei alle Apps auflisten. Lumen zeigt dafür Apples eigene Liste deiner Apps.")
                }
                .listRowBackground(Theme.card)
            } else {
                Section {
                    Button { picking = true } label: { Label("Apps zum Sperren auswählen", systemImage: "checklist") }
                } footer: {
                    Text("In der Liste alle Apps ankreuzen, die gesperrt sein sollen. Lumen selbst kann nicht gelöscht werden, solange das aktiv ist.")
                }
                .listRowBackground(Theme.card)

                Section {
                    Toggle("Inhalte ab 18 sperren", isOn: $blocker.adultContent)
                } footer: {
                    Text("Gilt in Apple-Apps: Bücher, Apple TV, Musik, Podcasts, App Store und Safari. In Apps anderer Anbieter kann man den Inhalt nicht prüfen, nur die ganze App sperren.")
                }
                .listRowBackground(Theme.card)

                Section("Gesperrt") {
                    if blocker.selection.applicationTokens.isEmpty && blocker.selection.categoryTokens.isEmpty {
                        Text("Noch keine App gesperrt.").foregroundStyle(Theme.muted)
                    }
                    ForEach(Array(blocker.selection.categoryTokens), id: \.self) { t in
                        HStack {
                            Label(t)
                            Spacer()
                            Button("Freigeben") { blocker.unblockCategory(t) }.buttonStyle(.borderless)
                        }
                    }
                    ForEach(Array(blocker.selection.applicationTokens), id: \.self) { t in
                        HStack {
                            Label(t)
                            Spacer()
                            Button("Freigeben") { blocker.unblock(t) }.buttonStyle(.borderless)
                        }
                    }
                }
                .listRowBackground(Theme.card)
            }
        }
        .scrollContentBackground(.hidden)
        .background(Theme.bg)
        .navigationTitle("Apps sperren")
        .navigationBarTitleDisplayMode(.inline)
        .familyActivityPicker(isPresented: $picking, selection: $blocker.selection)
        .onChange(of: blocker.selection) { _, _ in blocker.apply() }
    }
}
#endif
