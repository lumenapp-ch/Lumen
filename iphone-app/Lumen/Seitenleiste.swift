import SwiftUI

// iPad: links eine Seitenleiste wie am Mac statt der vier Reiter unten.
// In einem schmalen Fenster (geteilter Bildschirm) bleibt alles wie am iPhone.

private struct BreitSchluessel: EnvironmentKey { static let defaultValue = false }
extension EnvironmentValues {
    /// Genug Platz für die Seitenleiste (nur iPad)
    var lumenBreit: Bool {
        get { self[BreitSchluessel.self] }
        set { self[BreitSchluessel.self] = newValue }
    }
}

/// Legt die Seitenleiste neben die Reiter. Die Reiter bleiben dieselben, damit offene Seiten beim Drehen oder Teilen stehen bleiben.
struct BreiterRahmen<Inhalt: View>: View {
    @Environment(\.horizontalSizeClass) private var klasse
    @State private var breite: CGFloat = 0
    @State private var imFenster = false
    @ViewBuilder let inhalt: () -> Inhalt

    private var breit: Bool { Geraet.iPad && klasse == .regular }

    var body: some View {
        HStack(spacing: 0) {
            if breit { Seitenleiste(quer: breite >= 1100, imFenster: imFenster) }
            inhalt().environment(\.lumenBreit, breit)
        }
        .background {
            GeometryReader { g in
                Color.clear
                    .onAppear { messen(g) }
                    .onChange(of: g.size) { _, _ in messen(g) }
            }
        }
    }

    private func messen(_ g: GeometryProxy) {
        breite = g.size.width
        imFenster = g.size.width < UIScreen.main.bounds.width - 1
    }
}

struct Seitenleiste: View {
    /// Viel Platz: anfangs mit Namen. Hochformat: anfangs nur Symbole. Beides merkt sich Lumen getrennt.
    let quer: Bool
    /// Lumen läuft in einem Fenster: Oben links liegen dann die Fensterknöpfe von iPadOS
    var imFenster = false
    @EnvironmentObject private var store: AppStore
    @EnvironmentObject private var nav: Navigation
    @ObservedObject private var kinder = Kinder.shared
    @ObservedObject private var risk = RiskBadge.shared
    @AppStorage("leisteQuerOffen") private var querOffen = true
    @AppStorage("leisteHochOffen") private var hochOffen = false
    @State private var favoriten: [String] = []
    @State private var namen: [String: String] = [:]
    private var offen: Bool { quer ? querOffen : hochOffen }

    private static let symbole: [String: String] = [
        "tagebuch": "pencil.line", "kurs": "figure.2", "begleiten": "person.2", "anlaufstellen": "phone", "beichte": "mappin.and.ellipse",
        "heute": "sparkles", "gebete": "hands.sparkles", "patron": "person.crop.circle", "bibel": "book", "statistik": "chart.bar",
        "kalender": "calendar", "mail": "envelope", "whatsapp": "message", "telegram": "paperplane", "aufgaben": "checklist",
        "notizen": "note.text", "haushalt": "creditcard", "kontakte": "person.crop.rectangle.stack", "dateitresor": "lock.doc",
        "rechner": "plus.forwardslash.minus", "qr": "qrcode", "karte": "map", "wetter": "cloud.sun", "nachrichten": "newspaper",
        "dokumente": "doc.text", "uebersetzer": "character.bubble", "nachschlagen": "text.magnifyingglass", "timer": "timer",
        "tagesablauf": "clock", "fokuszeiten": "moon", "passwoerter": "key", "profil": "person.text.rectangle", "darstellung": "paintbrush"]

    /// Offene Unterseite, sonst nil
    private var seite: String? { nav.pfade[nav.tab]?.last }

    var body: some View {
        VStack(spacing: 0) {
            kopf
            ScrollView {
                VStack(alignment: .leading, spacing: 2) {
                    zeile("Browser", "globe", an: seite == nil && nav.tab == .browser) { nav.browserZeigen() }
                    zeile("Heute", "sun.horizon", an: seite == nil && nav.tab == .start) { reiter(.start) }
                    if !kinder.aktiv {
                        zeile("Kurse", "graduationcap", an: seite == nil && nav.tab == .plan) { reiter(.plan) }
                    }
                    if !favoriten.isEmpty {
                        if offen {
                            Text("Favoriten").font(.footnote.weight(.semibold)).foregroundStyle(Theme.muted)
                                .padding(.horizontal, 12).padding(.top, 20).padding(.bottom, 4)
                                .accessibilityAddTraits(.isHeader)
                        } else {
                            Divider().padding(.vertical, 10)
                        }
                        ForEach(favoriten, id: \.self) { id in favorit(id) }
                    }
                    Divider().padding(.vertical, 10)
                    zeile("Mehr", "square.grid.2x2", an: seite == nil && nav.tab == .more) { reiter(.more) }
                }
                .padding(.horizontal, 10).padding(.bottom, 12)
            }
            .scrollBounceBehavior(.basedOnSize)
            if store.settings.modus != "glaube" { notfall }
        }
        .frame(width: offen ? 250 : 68)
        .background(Theme.card.ignoresSafeArea())
        .overlay(alignment: .trailing) { Rectangle().fill(Theme.border).frame(width: 0.5).ignoresSafeArea() }
        .dynamicTypeSize(...DynamicTypeSize.accessibility1)
        .onAppear(perform: laden)
        .onReceive(NotificationCenter.default.publisher(for: Werkzeuge.favoritenNotiz)) { _ in laden() }
        .onReceive(NotificationCenter.default.publisher(for: WebApps.geaendertNotiz)) { _ in laden() }
        .onChange(of: kinder.aktiv) { _, _ in laden() }
        .accessibilityElement(children: .contain)
        .accessibilityLabel("Seitenleiste")
    }

    private func laden() {
        favoriten = Werkzeuge.start().filter { $0 != "programm" }   // steht oben als «Kurse»
        namen = Dictionary(WebApps.liste().map { ($0["id"] as? String ?? "", $0["name"] as? String ?? "") }, uniquingKeysWith: { a, _ in a })
    }

    private func reiter(_ t: Navigation.Tab) {
        nav.pfade[t] = []
        nav.tab = t
    }

    private var kopf: some View {
        HStack {
            if offen {
                Text(verbatim: "Lumen").font(.system(size: 24, weight: .bold, design: .serif)).foregroundStyle(Theme.titel)
                    .accessibilityAddTraits(.isHeader)
                Spacer()
            }
            Button {
                withAnimation(Look.animationen ? .easeInOut(duration: 0.2) : nil) { if quer { querOffen.toggle() } else { hochOffen.toggle() } }
            } label: {
                Image(systemName: "sidebar.left").font(.system(size: 19)).foregroundStyle(Theme.accent).frame(width: 44, height: 44)
            }
            .buttonStyle(.plain).hoverEffect()
            .accessibilityLabel(offen ? Text("Seitenleiste einklappen") : Text("Seitenleiste ausklappen"))
        }
        .padding(.leading, offen ? 22 : 0).padding(.trailing, offen ? 8 : 0).padding(.top, imFenster ? 40 : 8).padding(.bottom, 10)
    }

    @ViewBuilder private func favorit(_ id: String) -> some View {
        let logo = id == "telegram" ? WebApps.logo(id) : id.hasPrefix("w_") ? WebApps.logo(String(id.dropFirst(2))) : nil
        if let name = namen[id] ?? (Messenger.alle.contains(id) ? (id == "whatsapp" ? "WhatsApp" : id.capitalized) : nil) {
            zeile(LocalizedStringKey(name), Self.symbole[id] ?? "globe", bild: logo, an: false) { nav.openSeite(id) }
        } else {
            let name = id == "heute" ? "Tagesheiliger" : id == "nachrichten" ? "Nachrichten" : ZielSeite.titel[id] ?? id
            zeile(LocalizedStringKey(name), Self.symbole[id] ?? "square", an: seite == id) { nav.openSeite(id) }
        }
    }

    private func zeile(_ name: LocalizedStringKey, _ symbol: String, bild: UIImage? = nil, an: Bool, _ tun: @escaping () -> Void) -> some View {
        Button(action: tun) {
            HStack(spacing: 12) {
                Group {
                    if let bild { Image(uiImage: bild).resizable().scaledToFit().frame(width: 22, height: 22).clipShape(RoundedRectangle(cornerRadius: 5)) }
                    else { Image(systemName: symbol).font(.system(size: 18)).foregroundStyle(Theme.accent) }
                }
                .frame(width: 26)
                if offen { Text(name).font(.body.weight(an ? .semibold : .regular)).foregroundStyle(Theme.text).lineLimit(1); Spacer(minLength: 0) }
            }
            .frame(maxWidth: .infinity, minHeight: 44)
            .padding(.horizontal, offen ? 10 : 0)
            .background(an ? Theme.accent.opacity(0.15) : Color.clear, in: RoundedRectangle(cornerRadius: 10, style: .continuous))
            .contentShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
        }
        .buttonStyle(.plain).hoverEffect()
        .accessibilityLabel(Text(name))
        .accessibilityAddTraits(an ? .isSelected : [])
    }

    /// Immer am gleichen Ort, auf jeder Seite; bei erhöhtem Risiko kräftig
    private var notfall: some View {
        let wach = risk.state == 2
        return Button { nav.openSOS() } label: {
            HStack(spacing: 8) {
                Image(systemName: "lifepreserver").font(.system(size: 18, weight: .semibold))
                if offen { Text("Notfall").font(.body.weight(.bold)).lineLimit(1) }
            }
            .foregroundStyle(wach ? Color.white : Theme.notfall)
            .frame(maxWidth: .infinity).frame(height: 48)
            .background(wach ? Theme.notfallKraft : Theme.notfallFlaeche)
            .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
        }
        .buttonStyle(.plain).hoverEffect()
        .accessibilityLabel("Notfall")
        .padding(.horizontal, 10).padding(.vertical, 12)
    }
}

// MARK: Browserleiste am iPad

struct BreiteKnoepfeLinks: View {
    @ObservedObject var model: BrowserModel
    var body: some View {
        HStack(spacing: 18) {
            Button { model.goBack() } label: { Image(systemName: "chevron.backward") }
                .accessibilityLabel("Zurück")
                .disabled(!model.hasPage && model.blocked == nil)
            Button { model.goForward() } label: { Image(systemName: "chevron.forward") }
                .accessibilityLabel("Vorwärts")
                .disabled(!model.canGoForward)
            Button { model.goHome() } label: { Image(systemName: "house") }
                .accessibilityLabel("Startseite")
        }
        .font(.system(size: 19)).foregroundStyle(Theme.accent)
    }
}

struct BreiteKnoepfeRechts: View {
    @EnvironmentObject private var store: AppStore
    @EnvironmentObject private var nav: Navigation
    @ObservedObject var model: BrowserModel
    var body: some View {
        HStack(spacing: 18) {
            Button { store.toggleBookmark(url: model.url, title: model.title) } label: {
                Image(systemName: store.isBookmarked(model.url) ? "star.fill" : "star")
            }
            .accessibilityLabel(store.isBookmarked(model.url) ? "Lesezeichen entfernen" : "Als Lesezeichen sichern")
            .disabled(!model.hasPage || model.blocked != nil)
            Button { nav.openJournal() } label: { Image(systemName: "pencil.line") }
                .accessibilityLabel("Tagebuch")
        }
        .font(.system(size: 19)).foregroundStyle(Theme.accent)
    }
}

/// Tastenkürzel wie in Safari, für ein iPad mit Tastatur
struct BrowserTasten: View {
    @ObservedObject var model: BrowserModel
    let adresse: () -> Void
    var body: some View {
        Group {
            Button("Adresse eingeben", action: adresse).keyboardShortcut("l", modifiers: .command)
            Button("Neu laden") { model.reload() }.keyboardShortcut("r", modifiers: .command).disabled(!model.hasPage)
            Button("Auf der Seite suchen") { model.suchen() }.keyboardShortcut("f", modifiers: .command).disabled(!model.hasPage || model.blocked != nil)
            Button("Zurück") { model.goBack() }.keyboardShortcut("[", modifiers: .command).disabled(!model.hasPage && model.blocked == nil)
            Button("Vorwärts") { model.goForward() }.keyboardShortcut("]", modifiers: .command).disabled(!model.canGoForward)
        }
        .opacity(0).allowsHitTesting(false).accessibilityHidden(true)
    }
}
