import SwiftUI
import UserNotifications

/// Mitteilungen (Timer, Wecker, Aufgaben) auch zeigen und hörbar machen, während Lumen offen ist,
/// und ein Tipp auf eine Timer-Mitteilung öffnet den Timer.
final class Mitteilungen: NSObject, UNUserNotificationCenterDelegate {
    static let shared = Mitteilungen()
    func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification) async -> UNNotificationPresentationOptions {
        [.banner, .list, .sound]
    }
    func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse) async {
        let id = response.notification.request.identifier
        let info = response.notification.request.content.userInfo
        let kontakt = info["kontakt"] as? String ?? "", dok = info["dok"] as? String ?? "", seite = info["seite"] as? String ?? ""
        await MainActor.run {
            if id.hasPrefix("lumen.dt."), !dok.isEmpty { Dateitresor.oeffnen(dok) }
            else if id.hasPrefix("lumen.geb."), !kontakt.isEmpty { Kontakte.oeffne(kontakt) }
            else if id.hasPrefix("lumen.timer") || id.hasPrefix("lumen.wecker") { Navigation.shared.openSeite("timer") }
            else if id.hasPrefix("lumen.aufgabe") { Navigation.shared.openSeite("aufgaben") }
            else if id.hasPrefix("lumen.mt.") { Mitteilungsplan.oeffnen(seite) }
        }
    }
}

@main
struct LumenApp: App {
    init() {
        UNUserNotificationCenter.current().delegate = Mitteilungen.shared
        // Eigene Texte der App (Knöpfe, Einstellungen) in der Sprache von Lumen, nicht nur der des iPhones
        UserDefaults.standard.set([Look.sprache], forKey: "AppleLanguages")
        Theme.nativ = Look.nativ
    }
    @StateObject private var store = AppStore.shared
    @StateObject private var nav = Navigation.shared

    var body: some Scene {
        WindowGroup {
            RootView()
                #if LINKS_VON_AUSSEN || STANDARDBROWSER || DEBUG
                .modifier(LinksEmpfang())
                #endif
                .environmentObject(store)
                .environmentObject(nav)
                .tint(Theme.accent)
                .environment(\.locale, Locale(identifier: nav.sprache))
        }
    }
}

/// Wechselt zwischen den Bereichen der App.
@MainActor
final class Navigation: ObservableObject {
    static let shared = Navigation()
    enum Tab: Hashable { case start, browser, plan, more }

    @Published var tab: Tab = .browser   // Browser zuerst (Wunsch 21.12.): am iPhone ist Browsen das Wichtigste
    /// Hell oder dunkel (Darstellung): creme, weiss, dunkel oder system
    @Published var thema: String = Look.thema { didSet { Theme.thema = thema } }
    @Published var sprache: String = Look.sprache
    /// Hinweis beim ersten Tippen auf die WhatsApp-Kachel
    @Published var whatsappHinweis = false
    /// Vom Such-Widget: Browser zeigen und gleich die Tastatur öffnen
    @Published var sucheFokus = false
    /// Von «Durchatmen»: ohne Startanimation gleich zur Hilfe
    @Published var eilig = false
    /// Vom Evangelium-Widget: Seite «Heute» beim Evangelium öffnen
    var heuteAnker = ""
    var farbschema: ColorScheme? { thema == "dunkel" ? .dark : thema == "system" ? nil : .light }
    lazy var journal = PageModel(start: "tagebuch.html")
    lazy var startPage = PageModel(start: "start.html")
    lazy var blockedPage = PageModel(start: "blocked.html")
    lazy var historyPage = PageModel(start: "verlauf.html")
    /// Unterseiten öffnen als ganze Seite mit Zurück-Knopf und Wischgeste (wie Apples Apps), je Reiter ein eigener Stapel (echtes iPhone, 21.12.)
    @Published var pfade: [Tab: [String]] = [:]
    func pfad(_ t: Tab) -> Binding<[String]> { Binding(get: { self.pfade[t] ?? [] }, set: { self.pfade[t] = $0 }) }
    func offen(_ id: String) -> Bool { pfade.values.contains { $0.contains(id) } }
    func zeige(_ id: String) {
        for k in Array(pfade.keys) { pfade[k]?.removeAll { $0 == id } }   // eine Seite steht nie in zwei Stapeln
        pfade[tab, default: []].append(id)
    }
    func zu(_ id: String) { for k in Array(pfade.keys) { pfade[k]?.removeAll { $0 == id } } }
    private func schalter(_ id: String) -> (Bool) -> Void { { $0 ? self.zeige(id) : self.zu(id) } }
    var showHistory: Bool { get { offen("verlauf") } set { schalter("verlauf")(newValue) } }
    var showHelp: Bool { get { offen("hilfe") } set { schalter("hilfe")(newValue) } }
    var showStatus: Bool { get { offen("status") } set { schalter("status")(newValue) } }
    var showCalendar: Bool { get { offen("kalender") } set { schalter("kalender")(newValue) } }
    var showLook: Bool { get { offen("darstellung") } set { schalter("darstellung")(newValue) } }
    var showWarum: Bool { get { offen("warum") } set { schalter("warum")(newValue) } }
    var showHeute: Bool { get { offen("heute") } set { schalter("heute")(newValue) } }
    var showWetter: Bool { get { offen("wetter") } set { schalter("wetter")(newValue) } }
    var showStatistik: Bool { get { offen("statistik") } set { schalter("statistik")(newValue) } }
    var showKarte: Bool { get { offen("karte") } set { schalter("karte")(newValue) } }
    var showAufgaben: Bool { get { offen("aufgaben") } set { schalter("aufgaben")(newValue) } }
    var showTimer: Bool { get { offen("timer") } set { schalter("timer")(newValue) } }
    var showSettings: Bool { get { offen("settings") } set { schalter("settings")(newValue) } }
    @Published var showProgramm = false {
        didSet { if showProgramm { showProgramm = false; tab = .plan; programmPage.load("programm.html") } }
    }
    /// Weitere Lumen-Seiten als Blatt (Patron, Dokumente, Übersetzer, Nachschlagen, Werkzeuge …)
    struct Blatt: Identifiable { let id: String }
    var blatt: Blatt? {
        get { nil }
        set { if let b = newValue { zeige(b.id) } }
    }
    private var blattSeiten: [String: PageModel] = [:]
    /// Nach einem Abgleich: offene Seiten dieses Bereichs neu laden
    func seiteNeu(_ name: String) {
        for p in PageModel.all.allObjects where p.webView.url?.lastPathComponent == name + ".html" { p.webView.reload() }
    }
    func seite(_ name: String) -> PageModel {
        if let p = blattSeiten[name] { return p }
        let p = PageModel(start: name + ".html")
        blattSeiten[name] = p
        return p
    }
    /// Nach dem Schliessen eines Blatts dessen Seite freigeben (spart Speicher; beim nächsten Öffnen frisch geladen).
    func seiteFrei(_ name: String, _ model: PageModel) {
        if name != "begleiten", blattSeiten[name] === model { blattSeiten[name] = nil }
    }
    /// «Alles finden» unter «Mehr»: private Bereiche für die Suche entsperren
    @Published var sucheEntsperren = false
    lazy var mehrPage = PageModel(start: "mehr.html")
    lazy var aufgabenPage = PageModel(start: "aufgaben.html")
    /// Treffer aus «Alles finden», den die Aufgaben beim Öffnen zeigen
    var aufgabenZiel: String?
    lazy var timerPage = PageModel(start: "timer.html")
    lazy var kartePage = PageModel(start: "karte.html")
    lazy var programmPage = PageModel(start: "programm.html")
    lazy var statistikPage = PageModel(start: "statistik.html")
    lazy var wetterPage = PageModel(start: "wetter.html")
    var heuteHash = ""   // Sprung auf der Seite «Heute», z. B. «#stille»
    lazy var heutePage = PageModel(start: "heute.html")
    lazy var warumPage = PageModel(start: "warum.html")
    lazy var lookPage = PageModel(start: "darstellung.html")
    lazy var calendarPage = PageModel(start: "kalender.html")
    lazy var helpPage = PageModel(start: "hilfe.html")
    lazy var statusPage = PageModel(start: "status.html")
    /// Nach einem Moduswechsel: Startseite, Tagebuch und Plan neu laden
    func neuLaden() {
        for p in [startPage, journal, programmPage, mehrPage] { p.webView.reload() }
    }
    func closePages() {
        pfade = [:]
    }
    /// Schritt aus der Einführung geöffnet: Sie bleibt darunter liegen. Manche Seiten kommen erst nach einem Moment dazu, darum zuerst sie allein.
    func hinterEinfuehrung() {
        let offen = (pfade[tab] ?? []).filter { $0 != "hilfe" }
        pfade[tab] = ["hilfe"] + offen
    }
    /// Einführung einmal nach der Einrichtung zeigen (wie am Mac).
    func introOnce() {
        if Kinder.shared.aktiv { return }   // die Einführung ist für Erwachsene
        let k = "einfuehrungGezeigt"
        guard !UserDefaults.standard.bool(forKey: k) else { return }
        UserDefaults.standard.set(true, forKey: k)
        Task { @MainActor in
            try? await Task.sleep(nanoseconds: 800_000_000)
            self.showHelp = true
        }
    }
    lazy var bible = PageModel(start: "bibel.html")

    func openInBrowser(_ input: String) {
        browserZeigen()
        if BrowserModel.shared.hasPage, BrowserModel.shared.blocked == nil { BrowserModel.shared.neueSeite() }   // die offene Seite bleibt stehen
        BrowserModel.shared.open(input)
    }
    func openInBrowser(url: URL) {
        browserZeigen()
        BrowserModel.shared.oeffnenDaneben(url)
    }
    /// Der Browser selbst muss zu sehen sein, keine darüber geöffnete Seite (z. B. das Tagebuch)
    func browserZeigen() {
        pfade[.browser] = []
        tab = .browser
    }
    /// Tagebuch und Bibel als ganze Seite im jetzigen Reiter: Zurück führt dorthin, wo man war (vier Reiter, 22.12.)
    func openJournal() { zeige("tagebuch") }
    /// ref z. B. "#Mt/5/8" (wie am Mac) oder leer.
    func openBible(_ ref: String) {
        zeige("bibel")
        if !ref.isEmpty { bible.load("bibel.html" + ref) }
    }
    /// Seiten aus der Mac-Seitenleiste (ui 'seite')
    func openSeite(_ name: String, hash: String = "") {
        closePages()
        if Kinder.shared.versteckt.contains(name) || Alter.versteckt.contains(name) { return }
        if let art = Tagesablauf.ruhtSeite(name) { BrowserModel.shared.zeigeRuhe(art, seite: name); return }
        switch name {
        case "tagebuch": openJournal()
        case "webapp-neu" where !Kinder.shared.aktiv: zeige("dienste")   // Schalter für alles, was in Lumen läuft
        case "webapp-adresse", "webapp-neu": seite("werkzeuge").load("werkzeuge.html#neu"); blatt = Blatt(id: "werkzeuge")   // direkt zum Eingabefeld
        case "bibel": openBible("")
        case "settings": showSettings = true
        case "kindinfo": if Kinder.shared.aktiv { zeige("kindinfo") }
        case "programm": showProgramm = true
        case "heute": heuteHash = hash; showHeute = true
        case "kalender": showCalendar = true
        case "statistik": showStatistik = true
        case "karte": showKarte = true
        case "wetter": showWetter = true
        case "fokuszeiten": openSeite("tagesablauf", hash: "#eigene")   // Fokuszeiten stehen in «Mein Tagesablauf»
        case "aufgaben": showAufgaben = true
        case "timer": showTimer = true
        case "darstellung": showLook = true
        case "hilfe": showHelp = true
        case "status": showStatus = true
        case "meldungen": if Meldung.bereit { zeige(name) }
        #if FAMILY_CONTROLS || DEBUG
        case "appsperre": zeige(name)
        #endif
        case "durchatmen": if !Kinder.shared.aktiv { zeige(name) }
        case "bilderwarnung": if !Kinder.shared.aktiv { zeige(name) }
        case "home": tab = .start
        #if STANDARDBROWSER || DEBUG
        case "standardbrowser": if Standardbrowser.da { zeige(name) }
        #endif
        default:
            if name.hasPrefix("w_"), let u = WebApps.url(name) { WebApps.benutzt(name); openInBrowser(u); break }
            if let u = Messenger.urls[name], Messenger.an.contains(name) { WebApps.benutzt(name); openInBrowser(u); break }
            if name == "whatsapp", Messenger.whatsappDa { WebApps.benutzt(name); UIApplication.shared.open(Messenger.whatsappApp); break }
            if name == "touchid" {
                Task { @MainActor in try? await Task.sleep(nanoseconds: 350_000_000); self.blatt = Blatt(id: name) }
                break
            }
            let erlaubt = ["tagesablauf", "mitteilungen", "mail", "abgleich", "anlaufstellen", "beichte", "gebete", "kurs", "saeule", "haus", "routinen", "wochenbericht", "begleiten", "rueckmeldung", "kontakte", "dateitresor", "passwoerter", "patron", "profil", "haushalt", "rechner", "qr", "notizen", "dokumente", "uebersetzer", "nachschlagen", "werkzeuge", "datenschutz", "lizenzen", "warum", "verstehen", "zuhause"]
            guard erlaubt.contains(name) else { break }
            Task { @MainActor in
                try? await Task.sleep(nanoseconds: 350_000_000)   // erst das alte Blatt schliessen lassen
                self.seite(name).load(name + ".html" + hash)
                self.blatt = Blatt(id: name)
            }
        }
    }
    /// Notfall: Browser 12 Minuten sperren und die Hilfe zeigen (wie am Mac).
    func openSOS() {
        Guard.shared.startSos()
    }
}

/// Eingebaute Seite als Blatt, immer mit sichtbarem „Fertig“ (wie der Zurück-Knopf am Mac).
struct SheetPage: View {
    let model: PageModel
    /// Privater Bereich (Face ID / eigener Code), z. B. "notizen"
    var bereich: String = ""
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        PrivatTor(bereich: bereich, seite: model) { PageContainer(model: model) }
            .safeAreaInset(edge: .top, spacing: 0) {
                HStack {
                    Button { dismiss() } label: { Label("Fertig", systemImage: "chevron.left") }
                        .font(.body.weight(.semibold))
                        .padding(.horizontal, 18).padding(.vertical, 10)
                    Spacer()
                }
                .background(Theme.bg)
                .dynamicTypeSize(...DynamicTypeSize.accessibility1)   // «Fertig» wächst mit, aber nicht über die halbe Breite
            }
            .presentationDragIndicator(.visible)
            .background { if bereich == "uebersetzer" { UebersetzerHost(ort: "blatt") } }
    }
}

struct RootView: View {
    @EnvironmentObject var store: AppStore
    @EnvironmentObject var nav: Navigation
    @ObservedObject private var kinder = Kinder.shared
    @ObservedObject private var fern = Fern.shared
    @Environment(\.scenePhase) private var scenePhase
    /// Animation beim Öffnen: einmal je Programmstart
    @State private var startbild = Startanimation.gewuenscht

    var body: some View {
        ZStack {
            ClassifierHost().frame(width: 4, height: 4).allowsHitTesting(false)
            UebersetzerHost(ort: "haupt")   // Apples Übersetzung für «Seite übersetzen» im Browser
            if store.setupDone {
                BreiterRahmen {   // iPad: Seitenleiste links statt der Reiter unten
                TabView(selection: $nav.tab) {
                    Stapel(tab: .browser) { BrowserView() }
                        .tabItem { Label("Browser", systemImage: "globe") }
                        .tag(Navigation.Tab.browser)
                    Stapel(tab: .start) { StartView() }
                        .tabItem { Label("Heute", systemImage: "sun.horizon") }
                        .tag(Navigation.Tab.start)
                    if !kinder.aktiv {   // die Kurse sind für Erwachsene
                        Stapel(tab: .plan) { PlanView() }
                            .tabItem { Label("Kurse", systemImage: "graduationcap") }
                            .tag(Navigation.Tab.plan)
                    }
                    Stapel(tab: .more) { MoreView() }
                        .tabItem { Label("Mehr", systemImage: "square.grid.2x2") }
                        .tag(Navigation.Tab.more)
                }
                }
            } else if store.nurBegleiten {
                NurBegleitenView()
            } else {
                SetupWizard()
            }
            if startbild {
                Startanimation { startbild = false }.zIndex(10)
            }
        }
        #if DEBUG
        .overlay { if WidgetVorschau.an { WidgetVorschau() } }
        #endif
        .preferredColorScheme(nav.farbschema)
        .onReceive(nav.$eilig) { if $0 { startbild = false; nav.eilig = false } }
        #if LINKS_VON_AUSSEN || STANDARDBROWSER || DEBUG
        .onReceive(LinksVonAussen.shared.$geoeffnet) { if $0 > 0 { startbild = false } }   // Link angetippt: gleich die Seite, ohne Animation
        #endif
        // Einziger Empfang für Adressen von aussen: lumenapp:// kommt von den Widgets und vom Begleiter, http(s) aus anderen Apps
        .onOpenURL { url in
            if url.scheme == "lumenapp" {
                startbild = false   // wer vom Widget kommt, will gleich ans Ziel
                if url.host == "begleiten" { Begleiten.oeffnen(url) }   // «In Lumen öffnen» auf der Begleiter-Seite
                else if url.host == "verbinden" { Fern.shared.oeffnen(url) }   // Bestätigung der Vertrauensperson
                else if url.host == "meldung" { Meldung.oeffnen(url) }   // Handy der Vertrauensperson für Sofort-Meldungen
                else if store.setupDone, url.host == "ermutigung" { Begleiter.oeffnen(url) }
                else if store.setupDone { WidgetZiel.oeffnen(url, nav: nav) }
                return
            }
            #if STANDARDBROWSER || DEBUG
            Standardbrowser.linkErhalten()
            #endif
            #if LINKS_VON_AUSSEN || STANDARDBROWSER || DEBUG
            LinksVonAussen.shared.oeffnen(url)
            #endif
        }
        .onAppear {
            Theme.thema = nav.thema
            Guard.shared.start()
            Toene.einrichten()
            Task { try? await Task.sleep(nanoseconds: 20_000_000_000); await WebApps.messengerSymboleHolen(); await WebApps.symboleNachholen() }
            #if DEBUG
            Vorschau.anwenden(store: store, nav: nav)
            #endif
            Task { await kinder.wiederherstellen() }
            if store.setupDone { nav.introOnce() }
            // Link verschickt, Bestätigung fehlt noch: beim Start daran erinnern
            if store.setupDone, fern.offen != nil {
                Task { try? await Task.sleep(nanoseconds: 4_000_000_000); if fern.offen != nil, !nav.showHelp, Guard.shared.mode == nil { fern.zeigen = true } }
            }
        }
        #if ALTERSABFRAGE
        .task(id: startbild) { if !startbild { await Altersabfrage.pruefen() } }   // erst nach der Animation beim Öffnen
        #endif
        .sheet(isPresented: $fern.zeigen) { FernBlatt() }
        .onChange(of: store.setupDone) { _, done in if done { nav.introOnce() } }
        .onChange(of: scenePhase) { _, p in Privat.shared.phase(p)
            if p == .active { Mitteilungsplan.zurueck() }   // neuer Tag, neuer Plan
            #if FAMILY_CONTROLS || DEBUG
            if p == .active { AppBlocker.shared.pruefeZugriff() } else if p == .background { AppBlocker.shared.imHintergrund() }
            #endif
            #if WIDGETS_EIGENE || DEBUG
            if p == .active { WidgetDaten.uebernehmen() } else if p == .inactive { Task { await WidgetDaten.schreiben() } }
            #endif
        }
    }
}

/// Ein Reiter mit eigenem Seitenstapel: Unterseiten kommen von rechts, oben links «Zurück», Wischen vom Rand geht zurück.
struct Stapel<Inhalt: View>: View {
    @EnvironmentObject var nav: Navigation
    @Environment(\.lumenBreit) private var breit
    let tab: Navigation.Tab
    @ViewBuilder let inhalt: () -> Inhalt

    var body: some View {
        NavigationStack(path: nav.pfad(tab)) {
            inhalt()
                .toolbar(.hidden, for: .navigationBar)
                .toolbar(breit ? .hidden : .automatic, for: .tabBar)
                .ignoresSafeArea(.container, edges: breit ? .bottom : [])   // ohne Reiter unten gehen die Seiten bis an den Rand
                .navigationDestination(for: String.self) { ZielSeite(id: $0).toolbar(breit || $0 == "hilfe" ? .hidden : .automatic, for: .tabBar) }
        }
    }
}

/// Eine Unterseite als ganze Seite mit Titel oben
struct ZielSeite: View {
    @EnvironmentObject var nav: Navigation
    let id: String

    static let titel: [String: String] = [
        "tagebuch": "Tagebuch", "bibel": "Bibel",
        "hilfe": "Hilfe", "kalender": "Kalender", "karte": "Karte", "aufgaben": "Aufgaben", "timer": "Wecker", "settings": "Einstellungen",
        "statistik": "Meine Statistik", "wochenbericht": "Dein Wochenbericht", "wetter": "Wetter", "tagesablauf": "Mein Tagesablauf", "mitteilungen": "Mitteilungen und Zeiten", "heute": "Heute", "warum": "Warum es sich lohnt", "verstehen": "Zuerst verstehen", "saeule": "Die Säule von heute", "haus": "Dein Haus", "routinen": "Meine Routinen",
        "darstellung": "Darstellung", "status": "Status", "verlauf": "Verlauf", "mail": "Mail", "abgleich": "Abgleich",
        "anlaufstellen": "Anlaufstellen", "beichte": "Beichte", "gebete": "Gebete", "kurs": "Gemeinsam unterwegs", "begleiten": "Ich begleite",
        "rueckmeldung": "Rückmeldung", "kontakte": "Kontakte", "dateitresor": "Dateitresor", "passwoerter": "Passwörter", "patron": "Mein Patron",
        "profil": "Mein Profil", "haushalt": "Haushaltsbuch", "rechner": "Rechner", "qr": "QR-Codes", "notizen": "Notizen", "dokumente": "Dokumente",
        "uebersetzer": "Übersetzer", "nachschlagen": "Nachschlagen", "werkzeuge": "Alle Werkzeuge", "datenschutz": "Datenschutz und Impressum",
        "lizenzen": "Lizenzen", "kindinfo": "Lumen und deine Eltern", "dienste": "Dienste in Lumen", "touchid": "Face ID und Code", "standardbrowser": "Standardbrowser",
        "appsperre": "Apps sperren", "meldungen": "Sofort-Meldungen", "durchatmen": "Hilfe mit einem Tipp", "bilderwarnung": "Warnung vor heiklen Bildern",
        "zuhause": "Zuhause schützen"]

    var body: some View {
        inhalt
            .navigationTitle(Text(LocalizedStringKey(Self.titel[id] ?? "")))
            .navigationBarTitleDisplayMode(.inline)
            .toolbar(.visible, for: .navigationBar)
            .toolbarBackground(Theme.bg, for: .navigationBar)
    }

    @ViewBuilder private var inhalt: some View {
        switch id {
        case "settings": SettingsView(eingebettet: true).environmentObject(AppStore.shared)
        case "touchid": PrivatEinstellungen(eingebettet: true)
        case "kindinfo": KindInfoSeite()
        case "dienste": DiensteSeite()
        case "meldungen": MeldungSeite()
        #if FAMILY_CONTROLS || DEBUG
        case "appsperre": AppsSeite().environmentObject(AppStore.shared)
        #endif
        case "durchatmen": DurchatmenGuide()
        case "bilderwarnung": BilderWarnungGuide()
        #if STANDARDBROWSER || DEBUG
        case "standardbrowser": StandardbrowserSeite()
        #endif
        case "tagebuch": SeitenInhalt(model: nav.journal, bereich: "tagebuch")
        case "bibel": SeitenInhalt(model: nav.bible)
        case "hilfe": SeitenInhalt(model: nav.helpPage)
        case "kalender": SeitenInhalt(model: nav.calendarPage, bereich: "kalender").onAppear { nav.calendarPage.run("typeof load === 'function' && load()") }
        case "karte": SeitenInhalt(model: nav.kartePage)
        case "aufgaben": SeitenInhalt(model: nav.aufgabenPage, bereich: "aufgaben").onAppear { nav.aufgabenPage.load(nav.aufgabenZiel ?? "aufgaben.html"); nav.aufgabenZiel = nil }
        case "timer": SeitenInhalt(model: nav.timerPage).onAppear { nav.timerPage.run("typeof load === 'function' && load()") }
        case "statistik": SeitenInhalt(model: nav.statistikPage, bereich: "statistik").onAppear { nav.statistikPage.load("statistik.html") }
        case "wetter": SeitenInhalt(model: nav.wetterPage)
        case "heute": SeitenInhalt(model: nav.heutePage).onAppear { nav.heutePage.load("heute.html" + (nav.heuteAnker.isEmpty ? nav.heuteHash : nav.heuteAnker)); nav.heuteAnker = ""; nav.heuteHash = "" }
        case "warum": SeitenInhalt(model: nav.warumPage)
        case "darstellung": SeitenInhalt(model: nav.lookPage)
        case "status": SeitenInhalt(model: nav.statusPage).onAppear { nav.statusPage.run("typeof load === 'function' && load()") }
        case "verlauf": SeitenInhalt(model: nav.historyPage, bereich: "verlauf").onAppear { nav.historyPage.run("typeof load === 'function' && load()") }
        default:
            let m = nav.seite(id)
            SeitenInhalt(model: m, bereich: id).onDisappear { if !nav.offen(id) { nav.seiteFrei(id, m) } }
        }
    }
}

struct SeitenInhalt: View {
    let model: PageModel
    var bereich: String = ""
    @Environment(\.lumenBreit) private var breit
    var body: some View {
        PrivatTor(bereich: bereich, seite: model) { PageContainer(model: model) }
            .ignoresSafeArea(.container, edges: breit ? .bottom : [])
            .background(Theme.bg)
            .background { if bereich == "uebersetzer" { UebersetzerHost(ort: "blatt") } }
    }
}

/// Tab «Kurse» (wie die Mac-Seite programm.html)
struct PlanView: View {
    @EnvironmentObject var nav: Navigation

    var body: some View {
        PageContainer(model: nav.programmPage)
            .background(Theme.bg)
            .onChange(of: nav.tab) { _, t in if t == .plan { nav.programmPage.load("programm.html") } }
    }
}

/// Tab «Mehr»: alle Werkzeuge wie in der Mac-Seitenleiste, mit Suche (Seite mehr.html)
struct MoreView: View {
    @EnvironmentObject var nav: Navigation
    @ObservedObject private var pv = Privat.shared

    var body: some View {
        PageContainer(model: nav.mehrPage)
            .background(Theme.bg)
            .onChange(of: nav.tab) { _, t in if t == .more { nav.mehrPage.run("typeof neu === 'function' && neu()") } else { AllesFinden.weg() } }
            // Entsperrt: Treffer nachreichen. Wieder gesperrt: private Treffer sofort von der Seite nehmen
            .onChange(of: pv.offen) { _, _ in nav.sucheEntsperren = false; nav.mehrPage.run("typeof fundeNeu === 'function' && fundeNeu()") }
            .sheet(isPresented: $nav.sucheEntsperren) { PrivatSperre(bereich: AllesFinden.bereich).presentationDragIndicator(.visible) }
    }
}

#if DEBUG
/// Nur für die Bauprüfung auf GitHub: «-LumenVorschau mehr» öffnet direkt eine Seite für ein Bildschirmfoto.
@MainActor
enum Vorschau {
    /// App-Store-Bilder zeigen einen gewöhnlichen Abend (17. November 2026, 19:41), nie einen Feiertag, gleich wann sie entstehen.
    /// Notfall und Begleiten rechnen mit Zeiten aus Swift und behalten die echte Uhr.
    static let abend: Date? = {
        guard let v = UserDefaults.standard.string(forKey: "LumenVorschau"),
              ["store-start", "store-bibel", "store-tagebuch", "store-mehr", "store-plan", "store-kalender"].contains(v) else { return nil }
        return Calendar.current.date(from: DateComponents(year: 2026, month: 11, day: 17, hour: 19, minute: 41))
    }()
    static var uhrSkript: String? {
        abend.map { "(() => { const D = Date, o = \(Int($0.timeIntervalSince1970 * 1000)) - D.now(); window.Date = new Proxy(D, { construct: (t, a) => new t(...(a.length ? a : [t.now() + o])), apply: () => new D(D.now() + o).toString(), get: (t, k) => k === 'now' ? () => t.now() + o : t[k] }); })()" }
    }

    static func anwenden(store: AppStore, nav: Navigation) {
        guard var v = UserDefaults.standard.string(forKey: "LumenVorschau"), !v.isEmpty else { return }
        // «store-tagebuch»: dieselbe Seite mit Beispieleinträgen, für die Bilder im App Store
        let laden = v.hasPrefix("store-")
        if laden { v = String(v.dropFirst(6)) }
        if v == "einrichtung" { return }
        if v.hasPrefix("einrichtung") { store.setupDone = false; return }   // «einrichtung2c»: Schritt 2 der Einrichtung (SetupWizard liest den Rest)
        store.setupDone = true
        UserDefaults.standard.set(true, forKey: "einfuehrungGezeigt")
        _ = Look.handle("set", ["abend": "aus"], page: "darstellung.html")   // Bildschirmfotos ohne Abendlicht
        // App-Store-Bilder: Sprache wie das Simulator-Gerät, Beispielname, private Bereiche offen
        let sprache = String((Locale.preferredLanguages.first ?? "de").prefix(2))
        _ = Look.handle("set", ["sprache": sprache], page: "darstellung.html")
        _ = Look.handle("set", ["name": "Lukas"], page: "wizard.html")
        // Prüfung: «-LumenThema dunkel» zeigt die Seiten im Dunkelmodus
        // («lumen-weiss»: dazu im Lumen-Stil statt im iPhone-Stil)
        if let t = UserDefaults.standard.string(forKey: "LumenThema"), !t.isEmpty {
            _ = Look.handle("set", ["thema": t.replacingOccurrences(of: "lumen-", with: ""), "iphone": t.hasPrefix("lumen-") ? "lumen" : "nativ"], page: "darstellung.html")
        }
        Privat.shared.wahl([])
        if laden { beispiele(sprache) }
        if v.hasPrefix("kind") { Kinder.shared.vorschau() }
        Task { @MainActor in
            await iPadQuer()
            try? await Task.sleep(nanoseconds: 2_500_000_000)
            switch v {
            case "kind-mehr": nav.tab = .more
            case "kind-start": nav.tab = .start
            case "kind-browser": nav.tab = .browser
            case "kind-einstellungen": nav.openSeite("settings")
            case "kind-anlaufstellen": nav.openSeite("anlaufstellen")
            case "kind-noch": nav.openInBrowser("https://de.wikipedia.org/wiki/Igel")
            case "kind-dienst": nav.openInBrowser("https://www.youtube.com/")
            case "start": nav.tab = .start
            case "mehr":
                nav.tab = .more
                if laden { nav.mehrPage.run("location.reload()") }   // die Favoriten kamen erst nach dem ersten Laden dazu
            // «Alles finden»: Treffer, mit gesperrten Notizen, Entsperrblatt, geöffneter Treffer
            case "suche", "suche-zu", "suche-entsperren", "suche-notiz", "suche-aufgabe": await suche(v, nav)
            case "mehr-standard":   // ganz nach unten, dort steht «Standardbrowser»
                nav.tab = .more
                try? await Task.sleep(nanoseconds: 5_000_000_000)
                nav.mehrPage.run("window.scrollTo(0, 99999)")
            // Link aus einer anderen App (Standardbrowser): normal, unverschlüsselt und gesperrt
            case "extern": LinksVonAussen.shared.oeffnen(URL(string: "https://de.wikipedia.org/wiki/Bibel")!)
            case "extern-http": LinksVonAussen.shared.oeffnen(URL(string: "http://neverssl.com/")!)
            case "extern-gesperrt": LinksVonAussen.shared.oeffnen(URL(string: "https://xxx.example.com/")!)
            case "tagebuch" where laden:   // der Abend mit den Beispieleinträgen, gleich zu welcher Uhrzeit das Bild entsteht
                nav.openJournal()
                for _ in 0..<20 {
                    try? await Task.sleep(nanoseconds: 1_000_000_000)
                    nav.journal.run(abendZeigen)
                }
            case "tagebuch": nav.openJournal()
            case "plan": nav.tab = .plan
            case "browser", "browser-ganz", "suchen", "suchen-text", "whatsapp-hinweis":
                _ = Look.handle("set", ["browserBild": v == "browser-ganz" ? "ganz" : "oben"], page: "darstellung.html")
                nav.tab = .browser
                Messenger.vorschau = true
                Task { for u in ["https://www.youtube.com", "https://www.notion.so"] { _ = await WebApps.neu(["url": u]) }; await WebApps.messengerSymboleHolen(); nav.whatsappHinweis = v == "whatsapp-hinweis" }
            case "notfall": nav.tab = .browser; nav.openSOS()
            case "seiten", "seiten-offen", "seiten-lesezeichen", "seiten-spaeter": await seiten(v, nav)
            case "einfuehrung": nav.showHelp = true
            case "link-menue":   // Menü beim langen Druck auf einen Link
                nav.openInBrowser("https://de.wikipedia.org/wiki/Bibel")
                try? await Task.sleep(nanoseconds: 9_000_000_000)
                BrowserModel.shared.linkMenu(URL(string: "https://de.wikipedia.org/wiki/Matterhorn")!)
            case "kurzvideos": nav.openSeite("settings")   // SettingsView zeigt dann «Reels und Shorts» zuoberst
            // Telegram muss auch bei gesperrten Einstellungen auf die Browser-Startseite kommen. Danach bleibt ein Passwort: als letztes Bild nehmen.
            case "telegram-gesperrt":
                _ = await store.setPin("pruefung-2026"); store.lockNow()
                DienstWahl.shared.setzen("telegram", true)
                nav.tab = .browser
            // Bauprüfung: Sprung aus einem Widget, z. B. «ziel-suche», «ziel-evangelium», «ziel-bibel»
            case let z where z.hasPrefix("ziel-"):
                let weg = z == "ziel-bibel" ? "bibel/Ps%2022,1" : z == "ziel-evangelium" ? "evangelium/Lk%201,46" : String(z.dropFirst(5))
                if let u = URL(string: "lumenapp://" + weg) { WidgetZiel.oeffnen(u, nav: nav) }
            case let t where t.hasPrefix("tag-"):   // «tag-karte-morgen», «tag-heute-abend», «tag-seite-ruhetag», «tag-ruht»
                let teile = t.split(separator: "-").map(String.init), wann = teile.count > 2 ? teile[2] : "ruhetag"
                let tag = wann == "ruhetag" ? 27 : 22, h = ["morgen": 7, "arbeit": 10, "abend": 21, "ruhetag": 9][wann] ?? 9
                Tagesablauf.vorschauZeit = Calendar.current.date(from: DateComponents(year: 2026, month: 12, day: tag, hour: h, minute: 10))
                _ = Tagesablauf.handle("setzen", ["an": true, "ansicht": teile[1] == "seite" ? "seite" : "karte"], page: "tagesablauf.html")
                Task { for u in ["https://www.youtube.com", "https://www.notion.so"] { _ = await WebApps.neu(["url": u]) } }
                if teile[1] == "ruht" { nav.openSeite("mail") } else { nav.tab = teile[1] == "karte" ? .browser : .start; Tagesablauf.melden() }
            default: if v.hasPrefix("https://") { nav.openInBrowser(v) } else { nav.openSeite(v) }
            }
        }
    }
    private static let abendZeigen = "(() => { const d = document.querySelector('.card.dank'), zu = d && d.closest('.klappzu'); if (!d) return; if (zu) zu.classList.remove('klappzu'); d.scrollIntoView({ block: 'start' }); window.scrollBy(0, -8); })()"

    /// Erfundene Einträge für die Bilder im App Store: drei Wochen Tagebuch, eine begleitete Person, eine Nummer für den Notfall und Favoriten
    private static func beispiele(_ sprache: String) {
        guard let alle = try? JSONSerialization.jsonObject(with: Data(beispielTexte.utf8)) as? [String: [String: Any]],
              let t = alle[sprache] ?? alle["de"] else { return }
        let jetzt = Date(), ms = jetzt.timeIntervalSince1970 * 1000, kal = Calendar.current
        func tag(_ n: Int) -> String { Day.key(kal.date(byAdding: .day, value: n, to: jetzt)!) }
        var tage: [String: Any] = [:]
        for n in 1...22 { tage[tag(-n)] = ["rein": true, "moodA": 3] as [String: Any] }
        if let a = abend { for n in 1...22 { tage[Day.key(kal.date(byAdding: .day, value: -n, to: a)!)] = ["rein": true, "moodA": 3] as [String: Any] } }
        let routine = t["routine"] as? [String] ?? []
        tage[tag(0)] = ["rein": true, "moodM": 3, "moodA": 4, "ave": ["m": 3, "t": 3, "a": 3], "routine": Dictionary(uniqueKeysWithValues: routine.map { ($0, true) }),
                        "dank": t["dank"] ?? [String](), "gefuehle": t["gefuehle"] ?? "", "plus": t["plus"] ?? "", "minus": t["minus"] ?? ""] as [String: Any]
        if let a = abend { tage[Day.key(a)] = tage[tag(0)] }
        Diary.shared.vorschau(tage: tage, config: ["why": t["warum"] ?? "", "ziel": 30, "routine": routine, "routineV2": true, "alternativen": t["statt"] ?? [String](),
                                                   "helfer": [["n": "Thomas", "t": "+41 79 000 00 00"]], "contact": "Thomas"], meilensteine: [1, 3, 7, 14, 17, 21])
        // Schlüssel aus dem Beispiel der Norm RFC 4648, gehört niemandem
        let person: [String: Any] = ["id": "a", "key": "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP", "name": "Lukas",
            "berichte": [["p": "", "s": "", "at": ms, "d": ["von": tag(-11), "bis": tag(-5), "n": "Lukas", "gs": 1, "h": "x"] as [String: Any]] as [String: Any]],
            "anfragen": [["a": "0123456789abcdef", "z": t["seite"] ?? "", "u": "", "k": "", "g": "", "n": "Lukas", "t": ms - 600_000, "at": ms - 600_000] as [String: Any]],
            "erm": [["at": ms - 86_400_000, "t": t["mut"] ?? ""] as [String: Any]]]
        let ordner = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("Lumen", isDirectory: true)
        try? FileManager.default.createDirectory(at: ordner, withIntermediateDirectories: true)
        if let d = try? JSONSerialization.data(withJSONObject: ["personen": [person], "aktiv": "a", "zuletzt": ["person": "a"]] as [String: Any]) {
            try? d.write(to: ordner.appendingPathComponent("begleiten.json"), options: .atomic)
        }
        Begleiten.vorschau = true
        Task { _ = await Werkzeuge.handle("setzen", ["kalender", "mail", "notizen", "aufgaben", "karte", "wetter", "haushalt", "passwoerter"], page: "werkzeuge.html") }
    }
    private static let beispielTexte = #"""
    {"de": {"warum": "Ich will frei sein und mit reinem Herzen lieben.", "routine": ["Morgengebet", "Bett machen", "Spaziergang"], "statt": ["Laufen gehen", "Jemanden anrufen", "Kalt duschen"],
      "dank": ["Das Essen mit der Familie", "Der Spaziergang im Schnee", "Ein ruhiger Abend"],
      "gefuehle": "Am Nachmittag war ich unruhig. Statt am Handy zu bleiben, bin ich nach draussen gegangen. Danach war es wieder ruhig in mir. Ich merke, dass es leichter wird.",
      "plus": "Ehrlich mit einem Freund geredet.", "minus": "Am Morgen zu lange liegen geblieben.", "seite": "rezepte-aus-aller-welt.example", "mut": "Ich bin stolz auf dich."},
     "en": {"warum": "I want to be free and love with a pure heart.", "routine": ["Morning prayer", "Make the bed", "Go for a walk"], "statt": ["Go for a run", "Call someone", "Take a cold shower"],
      "dank": ["The meal with my family", "The walk in the snow", "A quiet evening"],
      "gefuehle": "I felt restless this afternoon. Instead of staying on my phone, I went outside. Afterwards I was calm again. I can tell it’s getting easier.",
      "plus": "Had an honest talk with a friend.", "minus": "Stayed in bed too long this morning.", "seite": "recipes-from-around-the-world.example", "mut": "I’m proud of you."},
     "fr": {"warum": "Je veux être libre et aimer avec un cœur pur.", "routine": ["Prière du matin", "Faire le lit", "Promenade"], "statt": ["Aller courir", "Appeler quelqu’un", "Prendre une douche froide"],
      "dank": ["Le repas en famille", "La promenade dans la neige", "Une soirée tranquille"],
      "gefuehle": "Cet après-midi, j’étais agité. Au lieu de rester sur mon téléphone, je suis sorti. Ensuite, le calme est revenu. Je sens que ça devient plus facile.",
      "plus": "J’ai parlé franchement avec un ami.", "minus": "Je suis resté trop longtemps au lit ce matin.", "seite": "recettes-du-monde.example", "mut": "Je suis fier de toi."},
     "it": {"warum": "Voglio essere libero e amare con cuore puro.", "routine": ["Preghiera del mattino", "Rifare il letto", "Passeggiata"], "statt": ["Andare a correre", "Chiamare qualcuno", "Fare una doccia fredda"],
      "dank": ["Il pranzo in famiglia", "La passeggiata nella neve", "Una serata tranquilla"],
      "gefuehle": "Oggi pomeriggio ero inquieto. Invece di restare al telefono, sono uscito. Poi è tornata la calma. Sento che diventa più facile.",
      "plus": "Ho parlato sinceramente con un amico.", "minus": "Stamattina sono rimasto troppo a letto.", "seite": "ricette-dal-mondo.example", "mut": "Sono fiero di te."}}
    """#

    /// Offene Seiten, Lesezeichen mit Ordnern und «Später lesen» mit Beispielen; «seiten» wechselt zurück zur ersten Seite
    private static func seiten(_ v: String, _ nav: Navigation) async {
        let b = BrowserModel.shared, wiki = "https://de.wikipedia.org/wiki/"
        nav.tab = .browser
        b.alleSchliessen()
        for n in ["Oeschinensee", "Apfelkuchen", "Matterhorn"] {
            b.neueSeite(URL(string: wiki + n)!)
            try? await Task.sleep(nanoseconds: 9_000_000_000)
            await b.bildMachen()
        }
        b.neueSeite(URL(string: wiki + "Fahrplan")!, hintergrund: true)
        AppStore.shared.bookmarks = [Bookmark(title: "Wikipedia", url: "https://de.wikipedia.org/")] + ["Apfelkuchen", "Zopf"].map { Bookmark(title: $0, url: wiki + $0, ordner: "Rezepte") }
        for (n, m) in [("Gezeiten", 9), ("Angelus", 4), ("Wandern", 6)] { SpaeterLesen.shared.merken(URL(string: wiki + n)!, titel: n, minuten: m) }
        if v == "seiten", let erste = b.seiten.first { b.waehlen(erste.id) }
        if v != "seiten" { NotificationCenter.default.post(name: Notification.Name("LumenVorschauSeiten"), object: v) }
    }
    private static func suche(_ v: String, _ nav: Navigation) async {
        _ = Tasks.handle("speichern", ["id": "vorschau1", "t": "Alte Police kündigen", "datum": Day.key()], page: "aufgaben.html")
        if (Notes.abLesen()["notizen"] as? [Any] ?? []).isEmpty { for (i, n) in ["Umzug", "Versicherungen"].enumerated() {
            _ = await Notes.handle("speichern", ["id": "vorschau\(i)", "titel": n, "html": "<p>Die neue Police liegt im blauen Ordner.</p>"], page: "notizen.html")
        } }
        if v == "suche-zu" || v == "suche-entsperren" { Privat.shared.wahl(["notizen", "tagebuch"]) }
        nav.tab = .more
        let klick = ["suche-entsperren": "#schloss", "suche-notiz": "[data-b=notizen]", "suche-aufgabe": "[data-b=aufgaben]"][v] ?? ""
        // Der Simulator ist langsam: so oft versuchen, bis die Seite da ist und der Treffer steht
        for _ in 0..<60 {
            try? await Task.sleep(nanoseconds: 300_000_000)
            nav.mehrPage.run("(() => { const q = document.getElementById('q'); if (!q || typeof fundeHolen !== 'function' || window.vorschauFertig) return; if (!q.value) { q.value = 'police'; q.dispatchEvent(new Event('input')); return; } const z = '\(klick)' && document.querySelector('#funde \(klick)'); if (z) { window.vorschauFertig = 1; z.click(); } })()")
        }
    }
}
#endif
