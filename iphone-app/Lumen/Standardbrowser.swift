import SwiftUI
import UIKit

// Lumen als Standardbrowser: Links aus anderen Apps (Nachrichten, Mail, WhatsApp …) gehen geschützt in Lumen auf.
// Apple muss das mit der Berechtigung com.apple.developer.web-browser erlauben. Bis dahin ist nichts davon im
// App-Store-Programm (Regel 2.5.19: keine ruhenden Funktionen). testflight.yml setzt über die Repo-Variable
// LUMEN_STANDARDBROWSER: «pruefung» = LINKS_VON_AUSSEN (Fassung, mit der Apple den Antrag prüft), «ja» = dazu STANDARDBROWSER.

#if LINKS_VON_AUSSEN || STANDARDBROWSER || DEBUG
/// Nimmt http- und https-Links vom System entgegen und öffnet sie im geschützten Browser.
@MainActor
final class LinksVonAussen: ObservableObject {
    static let shared = LinksVonAussen()
    /// Hinweis für Vertrauenspersonen ohne eigenen Schutz: der Browser ist noch nicht eingerichtet
    @Published var hinweis = false
    /// Zählt geöffnete Links, damit die Ansichten Startbild und Lesezeichen-Blatt wegräumen
    @Published private(set) var geoeffnet = 0
    private var wartet: URL?

    func oeffnen(_ url: URL) {
        guard let s = url.scheme?.lowercased(), s == "http" || s == "https", url.host?.isEmpty == false else { return }
        wartet = url
        let store = AppStore.shared
        guard store.setupDone else {
            hinweis = store.nurBegleiten   // in der Einrichtung geht der Link gleich danach auf
            return
        }
        let nav = Navigation.shared
        nav.pfade[.browser] = []           // Unterseiten über dem Browser schliessen, andere Reiter bleiben, wie sie sind
        nav.tab = .browser
        BrowserModel.shared.popupSchliessen()
        geoeffnet += 1
        // Gleich die Adresse und den Ladebalken zeigen: Nach einem Kaltstart dauert es, bis die Sperrliste da ist
        if Guard.shared.mode == nil { BrowserModel.shared.linkKommt(url) }
        nachholen()
    }

    /// Öffnet einen wartenden Link, sobald die Einrichtung fertig ist und weder Notfall noch Fokus-Fragen den Browser sperren.
    func nachholen() {
        guard let url = wartet, AppStore.shared.setupDone, Guard.shared.mode == nil else { return }
        Task { @MainActor in
            // Nach einem Kaltstart zuerst die Sperrliste laden, sonst wären eingebettete Inhalte kurz ungefiltert
            #if DEBUG
            let beginn = Date()
            #endif
            await BrowserModel.shared.regelnAbwarten()
            #if DEBUG
            NSLog("LUMENJS extern %.1f", Date().timeIntervalSince(beginn))
            #endif
            guard self.wartet == url, Guard.shared.mode == nil else { return }
            self.wartet = nil
            Atempause.fremderLink = true
            BrowserModel.shared.oeffnenDaneben(url)
        }
    }

    func verwerfen() { wartet = nil }
}

/// Holt wartende Links nach und zeigt den Hinweis; angenommen werden sie in RootView (onOpenURL)
struct LinksEmpfang: ViewModifier {
    @EnvironmentObject var store: AppStore
    @ObservedObject private var links = LinksVonAussen.shared

    func body(content: Content) -> some View {
        content
            .onChange(of: store.setupDone) { _, fertig in if fertig { links.nachholen() } }
            .onReceive(Guard.shared.$mode.receive(on: RunLoop.main)) { if $0 == nil { links.nachholen() } }
            .alert("Lumen ist noch nicht eingerichtet", isPresented: $links.hinweis) {
                Button("Eigenen Schutz einrichten") { store.nurBegleiten = false }
                Button("Abbrechen", role: .cancel) { links.verwerfen() }
            } message: {
                Text("Lumen öffnet Links, sobald dein eigener Schutz auf diesem iPhone eingerichtet ist.")
            }
    }
}
#endif

#if STANDARDBROWSER || DEBUG
@MainActor
enum Standardbrowser {
    private static let schluessel = "standardbrowser"

    /// In Testfassungen ohne Apples Erlaubnis steht Lumen nicht zur Wahl; dort nur für Bildschirmfotos der Bauprüfung zeigen.
    static var da: Bool {
        #if STANDARDBROWSER
        return true
        #else
        return UserDefaults.standard.string(forKey: "LumenVorschau")?.contains("standard") == true
        #endif
    }

    /// Letzter bekannter Stand; nil = noch nie erfahren
    static var stand: Bool? { UserDefaults.standard.object(forKey: schluessel) as? Bool }

    /// Links aus anderen Apps bekommt nur der Standardbrowser
    static func linkErhalten() {
        UserDefaults.standard.set(true, forKey: schluessel)
    }

    /// Fragt iOS. Apple beantwortet das nur wenige Male im Jahr, darum nur nach dem Besuch der Einstellungen aufrufen.
    static func pruefen() {
        guard #available(iOS 18.2, *), let ist = try? UIApplication.shared.isDefault(.webBrowser) else { return }
        UserDefaults.standard.set(ist, forKey: schluessel)
    }

    static func einstellungenOeffnen() {
        var ziel = UIApplication.openSettingsURLString
        if #available(iOS 18.3, *) { ziel = UIApplication.openDefaultApplicationsSettingsURLString }
        if let u = URL(string: ziel) { UIApplication.shared.open(u) }
    }
}

/// Seite «Standardbrowser» (Mehr) und Karte am Schluss der Einrichtung
struct StandardbrowserInhalt: View {
    /// In der Einrichtung kürzer
    var kurz = false
    @Environment(\.scenePhase) private var phase
    @State private var gefragt = false
    @State private var stand = Standardbrowser.stand

    var body: some View {
        VStack(alignment: .leading, spacing: 16) {
            if kurz {
                Text("Links immer geschützt öffnen").font(.headline)
            } else {
                Image(systemName: "link").font(.system(size: 40, weight: .light)).foregroundStyle(Theme.accent).accessibilityHidden(true)
                Text("Links immer geschützt öffnen").font(.title.weight(.semibold))
            }
            Text("Mach Lumen zu deinem Standardbrowser. Dann öffnen sich Links aus Nachrichten, Mail und vielen anderen Apps in Lumen statt in Safari.")
                .foregroundStyle(Theme.muted)
            if stand == true {
                Label("Lumen ist dein Standardbrowser.", systemImage: "checkmark.circle.fill")
                    .font(.body.weight(.semibold)).foregroundStyle(Theme.accent)
            } else {
                if !kurz {
                    VStack(alignment: .leading, spacing: 12) {
                        if #available(iOS 18.3, *) {
                            GuideStep(n: 1, text: "Tippe unten auf **Standard-Apps öffnen**.")
                            GuideStep(n: 2, text: "Wähle **Browser-App**.")
                        } else {
                            GuideStep(n: 1, text: "Tippe unten auf **iPhone-Einstellungen öffnen**.")
                            GuideStep(n: 2, text: "Wähle **Standard-Browser-App**.")
                        }
                        GuideStep(n: 3, text: "Wähle **Lumen**.")
                    }
                    .card()
                } else if #available(iOS 18.3, *) {
                    Text("Wähle dort «Browser-App» und dann «Lumen».").font(.footnote).foregroundStyle(Theme.muted)
                } else {
                    Text("Wähle dort «Standard-Browser-App» und dann «Lumen».").font(.footnote).foregroundStyle(Theme.muted)
                }
                Button { gefragt = true; Standardbrowser.einstellungenOeffnen() } label: {
                    if #available(iOS 18.3, *) { Text("Standard-Apps öffnen") } else { Text("iPhone-Einstellungen öffnen") }
                }
                .buttonStyle(LumenButtonStyle(secondary: kurz))
            }
            if !kurz {
                Text("Gut zu wissen: Manche Apps wie Instagram oder Facebook zeigen Links in einem eigenen Fenster innerhalb der App. Diese Links kommen nicht zu Lumen.")
                    .font(.footnote).foregroundStyle(Theme.muted)
            }
        }
        .onChange(of: phase) { _, p in
            guard p == .active else { return }
            if gefragt { gefragt = false; Standardbrowser.pruefen() }
            stand = Standardbrowser.stand
        }
    }
}

struct StandardbrowserSeite: View {
    var body: some View {
        ScrollView { StandardbrowserInhalt().padding(20) }
            .background(Theme.bg)
    }
}
#endif
