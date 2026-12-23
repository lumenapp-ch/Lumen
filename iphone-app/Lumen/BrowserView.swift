import SwiftUI
import WebKit

struct BrowserView: View {
    @EnvironmentObject var store: AppStore
    @EnvironmentObject var nav: Navigation
    /// iPad: Adresse und Knöpfe in einer Zeile oben, Notfall steht in der Seitenleiste
    @Environment(\.lumenBreit) private var breit
    @ObservedObject var model = BrowserModel.shared
    @ObservedObject var guardian = Guard.shared
    @ObservedObject var risk = RiskBadge.shared
    @State private var address = ""
    @State private var editing = false
    @State private var showBookmarks = false
    @State private var showSpaeter = false
    @State private var showSeiten = false
    @ObservedObject private var spaeter = SpaeterLesen.shared
    @State private var showDownloads = false
    @State private var showWerbung = false
    @FocusState private var focused: Bool
    @State private var vor: [AdressVorschlag] = []
    @State private var ergaenzt: String?
    @State private var focusWert = ""

    @State private var unterHoehe: CGFloat = 104
    /// Suchfeld unten (wie Safari) oder oben, wählbar unter Darstellung
    private var oben: Bool { breit || Look.suchfeldOben }
    /// Browser-Startseite (keine Seite offen): getippt wird direkt im Feld in der Mitte, keine zweite Leiste (echtes iPhone, 21.12.)
    @FocusState private var mitte: Bool
    @State private var eingabe = ""
    @StateObject private var grund = BrowserHintergrund()
    @State private var zeichenUnten: CGFloat = 340
    /// Bild auf der ganzen Seite: helle Schrift darüber
    private var aufBild: Bool { grund.ganz && grund.bild != nil }
    private var ruhig: Bool { !model.hasPage && model.blocked == nil }

    var body: some View {
        ZStack(alignment: .bottom) {
            // Seite: behält ihre Grösse, die Tastatur legt sich darüber (echtes iPhone, 21.12.)
            VStack(spacing: 0) {
                if oben && !ruhig { addressBar }
                if breit && model.blocked == nil { SeitenReiter(model: model) }
                ZStack {
                    Theme.bg.ignoresSafeArea()
                    if model.gezogen > 0 { emptyPage }   // liegt darunter, während die erste Seite weggewischt wird
                    WebViewContainer(model: model).id(model.aktivId)   // andere Seite gewählt: andere Ansicht
                        .offset(x: model.gezogen)
                        .shadow(color: .black.opacity(model.gezogen > 0 ? 0.18 : 0), radius: 10)
                        .opacity(model.hasPage && model.blocked == nil ? 1 : 0)
                    // Sperrseite aus der Mac-App (blocked.html)
                    PageContainer(model: nav.blockedPage)
                        .opacity(model.blocked == nil ? 0 : 1)
                        .allowsHitTesting(model.blocked != nil)
                    if model.blocked == nil && !model.hasPage {
                        emptyPage
                        if model.letzteSeite != nil { randStreifen(.trailing) { model.wiederVor() } }
                    }
                    if model.blocked != nil { randStreifen(.leading) { model.goBack() } }
                    if model.gesichert != nil && model.toast == nil {
                        VStack {
                            Spacer()
                            Button { model.inDateienSichern() } label: {
                                Label("In Dateien sichern …", systemImage: "folder")
                                    .font(.footnote.weight(.semibold))
                                    .padding(.horizontal, 16).padding(.vertical, 10)
                                    .background(Theme.text.opacity(0.92))
                                    .foregroundStyle(Theme.bg)
                                    .clipShape(Capsule())
                            }
                            .padding(.bottom, 14)
                        }
                        .transition(.opacity)
                    }
                    if let t = model.toast {
                        VStack {
                            Spacer()
                            Text(I18n.satz(t))
                                .font(.footnote)
                                .padding(.horizontal, 16).padding(.vertical, 10)
                                .background(Theme.text.opacity(0.92))
                                .foregroundStyle(Theme.bg)
                                .clipShape(Capsule())
                                .padding(.bottom, 14)
                        }
                        .transition(.opacity)
                    }
                }
                Color.clear.frame(height: ruhig || breit ? 0 : unterHoehe)
            }
            .ignoresSafeArea(.keyboard, edges: .bottom)
            // Leiste unten: Suchfeld (wenn unten) über der Tastatur, Knöpfe nur ohne Tastatur
            VStack(spacing: 0) {
                if !oben && !ruhig {
                    if focused && !vor.isEmpty { vorschlagListe.padding(.bottom, 6) }
                    addressBar
                }
                if !focused && !ruhig && !breit { toolbar }
            }
            .background(GeometryReader { g in
                Color.clear
                    .onAppear { if !focused && !ruhig { unterHoehe = g.size.height } }
                    .onChange(of: g.size.height) { _, h in if !focused && !ruhig { unterHoehe = h } }
            })
        }
        .overlay(alignment: .top) {
            if oben && focused && !vor.isEmpty { vorschlagListe.padding(.top, 58) }
        }
        .background(Theme.bg)
        .overlay {
            // Notfall- und Fokus-Fenster aus der Mac-App; sperrt den Browser.
            PageContainer(model: guardian.page)
                .opacity(guardian.mode == nil ? 0 : 1)
                .allowsHitTesting(guardian.mode != nil)
                .ignoresSafeArea(.keyboard)
                .background { if guardian.mode != nil { Theme.bg.ignoresSafeArea() } }   // auch hinter der Uhr nichts vom Browser
        }
        .modifier(BrowserBlaetter(lesezeichen: $showBookmarks, spaeter: $showSpaeter, seiten: $showSeiten))
        .sheet(isPresented: $showDownloads) { DownloadsSheet() }
        .sheet(isPresented: $showWerbung) { WerbeblockerBlatt() }
        #if LINKS_VON_AUSSEN || STANDARDBROWSER || DEBUG
        .onReceive(LinksVonAussen.shared.$geoeffnet) { if $0 > 0 { showBookmarks = false; showSpaeter = false; showSeiten = false; showDownloads = false; showWerbung = false; focused = false; mitte = false } }
        #endif
        .sheet(isPresented: Binding(get: { model.popup != nil }, set: { if !$0 { model.popupSchliessen() } })) {
            AnmeldeFenster(model: model)
        }
        .onReceive(guardian.$mode) { if $0 != nil { model.popupSchliessen(); showSeiten = false } } // Notfall/Fokus sperrt: Anmeldefenster und Übersicht zu
        .animation(.easeInOut(duration: 0.2), value: model.toast)
        .task(id: nav.sucheFokus) {
            guard nav.sucheFokus else { return }
            // Beim Kaltstart nimmt das Feld die Tastatur erst an, wenn der Browser wirklich zu sehen ist: bis zu 6 Sekunden versuchen
            for _ in 0..<20 {
                try? await Task.sleep(nanoseconds: 300_000_000)
                if Task.isCancelled || nav.tab != .browser || mitte || focused { break }
                if ruhig { mitte = true } else { focused = true }
            }
            nav.sucheFokus = false
        }
        #if DEBUG
        .onReceive(NotificationCenter.default.publisher(for: Notification.Name("LumenVorschauSeiten"))) { n in
            switch n.object as? String { case "seiten-offen": showSeiten = true; case "seiten-lesezeichen": showBookmarks = true; default: showSpaeter = true }
        }
        #endif
        .onChange(of: ruhig) { _, zu in if !zu { eingabe = ""; mitte = false } }
    }

    private var displayAddress: String {
        guard model.hasPage, let u = model.url, u.scheme?.hasPrefix("http") == true else { return "" }
        return u.host?.replacingOccurrences(of: "www.", with: "") ?? u.absoluteString
    }

    /// Seite ohne Verschlüsselung (http): deutlich zeigen, wie am Mac
    private var unverschluesselt: Bool { model.hasPage && model.blocked == nil && !focused && model.url?.scheme?.lowercased() == "http" }

    private var addressBar: some View {
        VStack(spacing: 0) {
            HStack(spacing: breit ? 16 : 10) {
                if breit { BreiteKnoepfeLinks(model: model) }
                HStack {
                    Image(systemName: model.blocked != nil ? "hand.raised.fill" : unverschluesselt ? "exclamationmark.triangle.fill" : "lock.fill")
                        .font(.caption)
                        .foregroundStyle(Theme.accent)
                    if unverschluesselt {
                        Text(verbatim: I18n.t("Nicht sicher")).font(.caption.weight(.semibold)).foregroundStyle(.red).fixedSize()
                            .accessibilityHint(Text(verbatim: I18n.t("Die Verbindung zu dieser Seite ist nicht verschlüsselt. Gib hier keine Passwörter ein.")))
                    }
                    TextField("Suchen oder Adresse eingeben", text: $address)
                        .focused($focused)
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                        .keyboardType(.webSearch)
                        .submitLabel(.go)
                        .multilineTextAlignment(focused ? .leading : .center)
                        .onSubmit {
                            // Erkannte Adresse: Enter öffnet die Ergänzung (wie Safari/Chrome)
                            if let e = ergaenzt, let v = vor.first(where: { $0.weg == e }) { model.open(v.url) }
                            else { model.tippen(address) }
                            vorWeg()
                            focused = false
                        }
                    if model.isLoading {
                        Button { model.stop() } label: { Image(systemName: "xmark") }
                            .accessibilityLabel("Laden stoppen")
                    } else if model.hasPage {
                        Button { model.reload() } label: { Image(systemName: "arrow.clockwise") }
                            .accessibilityLabel("Neu laden")
                    }
                }
                .foregroundStyle(Theme.text)
                .padding(.horizontal, 14)
                .frame(height: 42)
                .background(oben ? Theme.card : Theme.bg)
                .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                .overlay(RoundedRectangle(cornerRadius: 12, style: .continuous).stroke(Theme.border))
                if breit {
                    BreiteKnoepfeRechts(model: model)
                    seitenKnopf().font(.system(size: 19)).foregroundStyle(Theme.accent)
                    Menu { mehrEintraege } label: { Image(systemName: "ellipsis.circle") }
                        .font(.system(size: 19)).foregroundStyle(Theme.accent).accessibilityLabel("Mehr")
                } else if store.settings.modus != "glaube" { notfallKnopf }
            }
            .background { if breit { BrowserTasten(model: model) { focused = true } } }
            .padding(.horizontal, breit ? 18 : 12)
            .padding(.vertical, 8)
            .padding(.top, oben ? 0 : 2)
            if oben { ladeBalken }
        }
        .overlay(alignment: .top) { if !oben { ladeBalken } }
        .background(oben ? Theme.bg : Theme.card)
        .onChange(of: focused) { _, isFocused in
            if isFocused { address = model.hasPage ? (model.url?.absoluteString ?? "") : ""; focusWert = address }
            else { address = displayAddress; vorWeg() }
        }
        .onAppear { address = displayAddress }   // die Leiste kommt erst mit der offenen Seite
        .onChange(of: address) { _, neu in
            guard focused, neu != focusWert else { vorWeg(); return }
            let r = AdressVorschlaege.suchen(neu)
            vor = r.liste
            ergaenzt = r.ergaenzt
        }
        .onChange(of: model.url) { _, _ in if !focused { address = displayAddress } }
        .onChange(of: model.hasPage) { _, _ in if !focused { address = displayAddress } }
    }

    private func vorWeg() { vor = []; ergaenzt = nil }

    /// Liste unter der Adressleiste: zuerst die erkannte Adresse (Enter öffnet sie).
    private var vorschlagListe: some View { vorschlaege(vor) }

    private func vorschlaege(_ liste: [AdressVorschlag]) -> some View {
        VStack(spacing: 0) {
            ForEach(liste) { v in
                Button {
                    model.open(v.url)
                    vorWeg()
                    focused = false
                    mitte = false
                } label: {
                    HStack(spacing: 12) {
                        Image(systemName: v.lesezeichen ? "star" : "clock")
                            .font(.footnote)
                            .foregroundStyle(Theme.muted)
                            .frame(width: 18)
                        VStack(alignment: .leading, spacing: 1) {
                            Text(v.titel.isEmpty ? v.weg : v.titel)
                                .font(.subheadline.weight(v.titel.isEmpty ? .semibold : .regular))
                                .foregroundStyle(Theme.text)
                                .lineLimit(1)
                            if !v.titel.isEmpty {
                                Text(v.weg).font(.caption).foregroundStyle(Theme.muted).lineLimit(1)
                            }
                        }
                        Spacer(minLength: 4)
                        if v.weg == ergaenzt {
                            Image(systemName: "return").font(.caption).foregroundStyle(Theme.accent)
                                .accessibilityHidden(true)
                        }
                    }
                    .padding(.horizontal, 14)
                    .frame(height: 48)
                    .background(v.weg == ergaenzt ? Theme.accent.opacity(0.1) : Color.clear)
                    .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .accessibilityHint(v.weg == ergaenzt ? Text("Mit Öffnen auf der Tastatur") : Text(""))
                if v.id != liste.last?.id { Divider().padding(.leading, 44) }
            }
        }
        .background(Theme.card)
        .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
        .overlay(RoundedRectangle(cornerRadius: 12, style: .continuous).stroke(Theme.border))
        .shadow(color: Theme.shadow.opacity(0.15), radius: 12, y: 4)
        .frame(maxWidth: breit ? 620 : .infinity)
        .padding(.horizontal, 12)
        .accessibilityLabel("Vorschläge")
    }

    private var ladeBalken: some View {
        ProgressView(value: model.isLoading ? max(0.05, model.progress) : 0)
            .tint(Theme.accent)
            .opacity(model.isLoading ? 1 : 0)
            .frame(height: 2)
    }

    /// Ruhige Leiste: wenige Knöpfe, der Rest unter «Mehr» (echtes iPhone, 21.12.)
    private var toolbar: some View {
        let seite = model.hasPage && model.blocked == nil
        return HStack {
            Button { model.goBack() } label: { Image(systemName: "chevron.backward") }
                .accessibilityLabel("Zurück")
                .disabled(!seite && model.blocked == nil)
            Spacer()
            Button { model.goForward() } label: { Image(systemName: "chevron.forward") }
                .accessibilityLabel("Vorwärts")
                .disabled(!model.canGoForward)
            Spacer()
            Button { store.toggleBookmark(url: model.url, title: model.title) } label: {
                Image(systemName: store.isBookmarked(model.url) ? "star.fill" : "star")
            }
            .accessibilityLabel(store.isBookmarked(model.url) ? "Lesezeichen entfernen" : "Als Lesezeichen sichern")
            .disabled(!seite)
            Spacer()
            Button { nav.openJournal() } label: { Image(systemName: "pencil.line") }
                .accessibilityLabel("Tagebuch")
            Spacer()
            seitenKnopf()
            Spacer()
            Menu {
                mehrEintraege
            } label: { Image(systemName: "ellipsis.circle") }
                .accessibilityLabel("Mehr")
        }
        .frame(maxWidth: 760)
        .frame(maxWidth: .infinity)
        .font(.system(size: 19))
        .foregroundStyle(Theme.accent)
        .padding(.horizontal, 22)
        .padding(.vertical, 10)
        .background(Theme.card.shadow(.drop(color: Theme.shadow.opacity(0.08), radius: 6)))
    }

    /// Übersicht der offenen Seiten; dort führt «+» zur Startseite
    private func seitenKnopf(_ mass: CGFloat? = nil) -> some View {
        Button { focused = false; mitte = false; showSeiten = true } label: { Image(systemName: "square.on.square").frame(width: mass, height: mass).contentShape(Rectangle()) }
            .accessibilityLabel("Offene Seiten")
            .accessibilityValue(Text(verbatim: String(model.seiten.filter { $0.hatSeite }.count)))
    }

    /// Menü «Mehr»: Lesezeichen, Verlauf, Suchfeld oben oder unten; auf einer offenen Seite dazu Suchen, Lesemodus und Ton
    @ViewBuilder private var mehrEintraege: some View {
        let seite = model.hasPage && model.blocked == nil
        if seite {
            Button { model.teilen() } label: { Label("Seite teilen", systemImage: "square.and.arrow.up") }
            Button { model.spaeterLesen() } label: {
                spaeter.hat(model.url) ? Label("Aus «Später lesen» entfernen", systemImage: "bookmark.slash") : Label("Später lesen", systemImage: "bookmark")
            }
            Button { model.uebersetzen() } label: { Label("Seite übersetzen", systemImage: "character.bubble") }
            ControlGroup {
                Button { model.schriftAendern(-1) } label: { Text(verbatim: "A−") }.accessibilityLabel("Schrift kleiner")
                Button { model.schriftAendern(0) } label: { Text(verbatim: "\(model.schrift) %") }.accessibilityLabel(Text(verbatim: I18n.t("Schriftgrösse {0} %, zurücksetzen", String(model.schrift))))
                Button { model.schriftAendern(1) } label: { Text(verbatim: "A+") }.accessibilityLabel("Schrift grösser")
            } label: { Text("Schriftgrösse") }
                .controlGroupStyle(.compactMenu)
                .menuActionDismissBehavior(.disabled)   // die Seite dahinter zeigt die Wirkung sofort
            Divider()
        }
        Button { showBookmarks = true } label: { Label("Lesezeichen", systemImage: "book") }
        Button { showSpaeter = true } label: { Label("Gemerkte Seiten", systemImage: "books.vertical") }
        Button { nav.showHistory = true } label: { Label("Verlauf", systemImage: "clock.arrow.circlepath") }
        Button { showDownloads = true } label: { Label("Downloads", systemImage: "arrow.down.circle") }
        if !seite { Button { nav.openJournal() } label: { Label("Tagebuch", systemImage: "pencil.line") } }   // auf einer Seite steht es in der Leiste
        Button { showWerbung = true } label: { Label("Werbeblocker", systemImage: "shield.lefthalf.filled") }
        Divider()
        if seite {
            Button { model.suchen() } label: { Label("Auf der Seite suchen", systemImage: "magnifyingglass") }
            Button { model.toggleReader() } label: { Label("Lesemodus", systemImage: "doc.plaintext") }
            Button { model.tonUmschalten() } label: { Label(model.stumm ? "Ton der Seite einschalten" : "Ton der Seite aus", systemImage: model.stumm ? "speaker.wave.2" : "speaker.slash") }
            Divider()
        }
        // gleiche Wahl wie unter Darstellung, wirkt sofort (iPad: immer oben)
        if !breit { Button { _ = Look.handle("set", ["suchfeld": oben ? "unten" : "oben"], page: "darstellung.html") } label: {
            Label(oben ? "Suchfeld nach unten" : "Suchfeld nach oben", systemImage: oben ? "arrow.down.to.line" : "arrow.up.to.line")
        } }
    }

    private var gruss: String {
        let h = Calendar.current.component(.hour, from: Date())
        return h < 11 ? String(localized: "Guten Morgen") : h < 18 ? String(localized: "Guten Tag") : String(localized: "Guten Abend")
    }

    /// Entspannte Startseite nach dem Bild der Person (21.12.): Zeichen, Gruss, ein Suchfeld, darunter nur die eigenen Lesezeichen und Web-Apps
    private var emptyPage: some View {
        GeometryReader { g in
            ScrollView {
                VStack(spacing: 0) {
                    Zeichen().frame(width: 84, height: 84)   // das App-Symbol
                        .background(GeometryReader { z in
                            Color.clear
                                .onAppear { zeichenUnten = z.frame(in: .global).maxY }
                                .onChange(of: z.frame(in: .global).maxY) { _, y in zeichenUnten = y }
                        })
                        .shadow(color: Color(hex: 0xb8862b).opacity(0.2), radius: 14, y: 7)
                        .accessibilityHidden(true)
                    Text(gruss).font(.system(size: 30, weight: .bold, design: .serif)).foregroundStyle(aufBild ? Color.white : Theme.titel)
                        .shadow(color: .black.opacity(aufBild ? 0.45 : 0), radius: 6, y: 1)
                        .padding(.top, 24).accessibilityAddTraits(.isHeader)
                    suchfeldMitte.padding(.top, 26).zIndex(1)
                    if !store.bookmarks.isEmpty {
                        // so viele, wie ganz in eine Zeile passen (keine abgeschnittenen Namen)
                        ViewThatFits(in: .horizontal) {
                            lesezeichenZeile(3, ganz: true)
                            lesezeichenZeile(2, ganz: true)
                            lesezeichenZeile(1, ganz: false)
                        }
                        .padding(.top, 16)
                        .opacity(mitte && !vor.isEmpty ? 0 : 1)   // dort stehen dann die Vorschläge
                    }
                    // Beim Tippen ausgeblendet, sonst schneidet die Tastatur die Kacheln an
                    WebAppKacheln(aufBild: aufBild).padding(.top, 38)
                        .opacity(mitte ? 0 : 1).allowsHitTesting(!mitte).accessibilityHidden(mitte)
                    TagesKarte()   // «Mein Tagesablauf»: eine Sache, die jetzt dran ist
                        .opacity(mitte ? 0 : 1).allowsHitTesting(!mitte).accessibilityHidden(mitte)
                }
                .frame(maxWidth: 560)   // iPad: Suchfeld und Kacheln nicht über die ganze Breite
                .padding(.horizontal, 28).padding(.vertical, 60)
                .frame(maxWidth: .infinity, minHeight: g.size.height, alignment: .center)
                .contentShape(Rectangle())
                .onTapGesture { mitte = false }   // daneben tippen schliesst die Tastatur
                .animation(.easeInOut(duration: 0.2), value: mitte)
            }
        }
        .background(BrowserHintergrundFlaeche(grund: grund, bis: zeichenUnten))
        .onAppear { grund.neu() }
        .onReceive(NotificationCenter.default.publisher(for: Look.geaendertNotiz)) { _ in grund.neu() }
        .onReceive(NotificationCenter.default.publisher(for: UIApplication.willEnterForegroundNotification)) { _ in grund.neu() }   // «Wechselt von selbst»
        .overlay(alignment: .topTrailing) {
            HStack(spacing: 8) {
                if model.seiten.contains(where: { $0.hatSeite }) {
                    seitenKnopf(42).font(.system(size: 18)).foregroundStyle(Theme.accent)
                        .background(Circle().fill(grund.bild == nil ? Color.clear : Theme.card.opacity(0.92)))
                }
                Menu { mehrEintraege } label: { Image(systemName: "ellipsis").font(.system(size: 19)).foregroundStyle(Theme.accent).frame(width: 42, height: 42)
                    .background(Circle().fill(grund.bild == nil ? Color.clear : Theme.card.opacity(0.92))) }
                    .accessibilityLabel("Mehr")
                if store.settings.modus != "glaube" && !breit { notfallKnopf }
            }
            .padding(.trailing, 14).padding(.top, 4)
        }
    }

    /// Das Suchfeld der Startseite: bleibt beim Tippen an seinem Platz, Vorschläge erscheinen direkt darunter
    private var suchfeldMitte: some View {
        HStack(spacing: 12) {
            Image(systemName: "magnifyingglass").foregroundStyle(Theme.accent).accessibilityHidden(true)
            TextField("", text: $eingabe, prompt: Text("Im Web suchen").foregroundStyle(Theme.muted))
                .focused($mitte)
                .foregroundStyle(Theme.text)
                .textInputAutocapitalization(.never)
                .autocorrectionDisabled()
                .keyboardType(.webSearch)
                .submitLabel(.go)
                .accessibilityLabel("Im Web suchen")
                .onSubmit {
                    if let e = ergaenzt, let v = vor.first(where: { $0.weg == e }) { model.open(v.url) }
                    else { model.tippen(eingabe) }
                    vorWeg()
                    mitte = false
                }
            if !eingabe.isEmpty {
                Button { eingabe = "" } label: { Image(systemName: "xmark.circle.fill").foregroundStyle(Theme.muted.opacity(0.7)) }
                    .buttonStyle(.plain)
                    .accessibilityLabel("Löschen")
            }
        }
        .font(.body)
        .padding(.horizontal, 18).frame(height: 54)
        .background(Theme.card)
        .clipShape(RoundedRectangle(cornerRadius: 17, style: .continuous))
        .overlay(RoundedRectangle(cornerRadius: 17, style: .continuous).stroke(Theme.accent.opacity(mitte ? 0.9 : 0.45), lineWidth: mitte ? 1.5 : 1))
        .contentShape(Rectangle())
        .onTapGesture { mitte = true }   // auch Lupe und Rand öffnen die Tastatur
        .overlay(alignment: .top) {
            // höchstens drei, damit alle über der Tastatur stehen
            if mitte && !vor.isEmpty { vorschlaege(Array(vor.prefix(3))).padding(.horizontal, -12).offset(y: 62) }
        }
        .onChange(of: eingabe) { _, neu in
            let r = AdressVorschlaege.suchen(neu)
            vor = r.liste
            ergaenzt = r.ergaenzt
        }
        .onChange(of: mitte) { _, an in if !an { vorWeg() } }
        #if DEBUG
        .task {
            // Bauprüfung: «-LumenVorschau suchen» und «suchen-text» zeigen das Feld mit offener Tastatur
            guard let v = UserDefaults.standard.string(forKey: "LumenVorschau"), v.hasPrefix("suchen") else { return }
            try? await Task.sleep(nanoseconds: 4_000_000_000)
            mitte = true
            if v == "suchen-text" { eingabe = "cat" }
        }
        #endif
    }

    /// Zuerst die ohne Ordner: Sie entsprechen der Leiste am Mac
    private var startLesezeichen: [Bookmark] { store.bookmarks.filter { $0.ordner == nil } + store.bookmarks.filter { $0.ordner != nil } }

    private func lesezeichenZeile(_ zahl: Int, ganz: Bool) -> some View {
        HStack(spacing: 8) {
            ForEach(startLesezeichen.prefix(zahl)) { b in
                Button { model.open(b.url) } label: {
                    Text(b.title).font(.footnote.weight(.semibold)).foregroundStyle(Theme.text.opacity(0.8)).lineLimit(1)
                        .fixedSize(horizontal: ganz, vertical: false)
                        .padding(.horizontal, 14).frame(height: 36)
                        .background(aufBild ? AnyShapeStyle(Theme.card.opacity(0.92)) : AnyShapeStyle(Theme.accent.opacity(0.13))).clipShape(Capsule())
                }
                .buttonStyle(.plain)
            }
        }
    }

    /// Notfall mit Symbol und Namen, damit man den Knopf versteht (echtes iPhone, 22.12.); bei erhöhtem Risiko kräftig und pulsierend
    private var notfallKnopf: some View {
        let wach = risk.state == 2
        return Button { nav.openSOS() } label: {
            HStack(spacing: 6) {
                Image(systemName: "lifepreserver").font(.system(size: 17, weight: .semibold))
                Text("Notfall").font(.subheadline.weight(.bold)).lineLimit(1).fixedSize()
            }
            .foregroundStyle(wach ? Color.white : Theme.notfall)
            .padding(.leading, 11).padding(.trailing, 14)
            .frame(height: 42)
            .background(wach ? Theme.notfallKraft : Theme.notfallFlaeche)
            .clipShape(Capsule())
            .scaleEffect(wach ? 1.04 : 1)
            .animation(wach ? .easeInOut(duration: 0.9).repeatForever(autoreverses: true) : .default, value: risk.state)
        }
        .buttonStyle(.plain)
        .dynamicTypeSize(...DynamicTypeSize.xxLarge)   // neben dem Suchfeld muss Platz bleiben
        .accessibilityLabel("Notfall")
    }

    /// Schmaler Streifen am Rand, von dem aus man wischt (Sperrseite zurück, Startseite wieder vor)
    private func randStreifen(_ kante: HorizontalAlignment, _ tun: @escaping () -> Void) -> some View {
        Color.clear.frame(width: 18).contentShape(Rectangle())
            .gesture(DragGesture(minimumDistance: 12).onEnded { w in
                let weg = kante == .leading ? w.translation.width : -w.translation.width
                if weg > 70, weg > abs(w.translation.height) * 1.5 { tun() }
            })
            .frame(maxWidth: .infinity, alignment: kante == .leading ? .leading : .trailing)
            .accessibilityHidden(true)
    }
}

/// Eigene Web-Apps und gewählte Messenger als App-Kacheln (wie der Home-Bildschirm des iPhones)
struct WebAppKacheln: View {
    @EnvironmentObject var nav: Navigation
    /// steht auf dem Hintergrundbild: weisse Namen mit Schatten
    var aufBild = false
    @State private var apps: [[String: Any]] = []
    @State private var alle = false
    /// Beim ersten Mal sagen, dass WhatsApp in seiner eigenen App aufgeht und Lumen dort nichts filtert
    @AppStorage("whatsappErklaert") private var whatsappErklaert = false
    @State private var ruht: Set<String> = []   // «Mein Tagesablauf»: ruht gerade, blass
    /// Ruhig bleiben: eine Reihe mit den drei meistbenutzten, der Rest hinter «Alle»
    private var gezeigt: [[String: Any]] { alle || apps.count <= 3 ? apps : Array(apps.prefix(3)) }
    private let spalten = [GridItem(.adaptive(minimum: 70), spacing: 12)]
    private static let farben: [String: UInt32] = ["gold": 0xc49a45, "sonne": 0xe0a526, "rot": 0xd0584a, "salbei": 0x5e9a62,
                                                   "blau": 0x3a82d6, "lila": 0x8a63c2, "terra": 0xc4703f, "navy": 0x26304f]

    private func laden() {
        apps = WebApps.kacheln()
        ruht = Set(apps.compactMap { $0["id"] as? String }.filter { Tagesablauf.ruhtSeite($0) != nil })
    }

    private func bild(_ s: String) -> UIImage? {
        guard s.hasPrefix("data:image/"), !s.hasPrefix("data:image/svg"), let k = s.firstIndex(of: ",") else { return nil }
        return Data(base64Encoded: String(s[s.index(after: k)...])).flatMap { UIImage(data: $0) }
    }

    private func beschriftung(_ t: Text, _ farbe: Color) -> some View {
        t.font(aufBild ? .caption.weight(.semibold) : .caption).foregroundStyle(aufBild ? Color.white : farbe).lineLimit(1)
            .shadow(color: .black.opacity(aufBild ? 0.6 : 0), radius: 3, y: 1)
    }

    /// `app`: die Kachel öffnet eine andere App (WhatsApp), ein kleiner Pfeil zeigt es (Wunsch 22.12.)
    private func kachel(_ name: String, icon: String, ton: String, app: Bool = false) -> some View {
        VStack(spacing: 6) {
            Group {
                if let i = bild(icon) {
                    Image(uiImage: i).resizable().scaledToFit().padding(8).background(Color.white)
                } else {
                    Text(String(name.prefix(1)).uppercased()).font(.system(size: 24, weight: .bold)).foregroundStyle(.white)
                        .frame(maxWidth: .infinity, maxHeight: .infinity)
                        .background(Color(hex: Self.farben[ton] ?? 0x26304f))
                }
            }
            .frame(width: 58, height: 58)
            .clipShape(RoundedRectangle(cornerRadius: 15, style: .continuous))
            .overlay(RoundedRectangle(cornerRadius: 15, style: .continuous).stroke(Theme.border.opacity(0.6)))
            .overlay(alignment: .topTrailing) {
                if app {
                    Image(systemName: "arrow.up.right").font(.system(size: 10, weight: .bold)).foregroundStyle(Theme.accent)
                        .frame(width: 22, height: 22)
                        .background(Theme.card, in: Circle())
                        .overlay(Circle().stroke(Theme.border))
                        .offset(x: 7, y: -7)
                }
            }
            beschriftung(Text(name), Theme.text)
        }
        .frame(maxWidth: .infinity)
    }

    private func knopf(_ symbol: String, _ text: LocalizedStringKey, _ tun: @escaping () -> Void) -> some View {
        Button(action: tun) {
            VStack(spacing: 6) {
                Image(systemName: symbol).font(.system(size: 22, weight: .semibold)).foregroundStyle(Theme.accent)
                    .frame(width: 58, height: 58)
                    .background(Theme.card)
                    .clipShape(RoundedRectangle(cornerRadius: 15, style: .continuous))
                    .overlay(RoundedRectangle(cornerRadius: 15, style: .continuous).stroke(Theme.border))
                beschriftung(Text(text), Theme.muted)
            }
            .frame(maxWidth: .infinity)
        }
        .buttonStyle(.plain)
    }

    private func hinweisZu(_ dann: @escaping () -> Void) {
        whatsappErklaert = true
        nav.whatsappHinweis = false
        Task { @MainActor in
            try? await Task.sleep(nanoseconds: 350_000_000)   // erst das Blatt schliessen lassen
            dann()
        }
    }

    @ViewBuilder private var felder: some View {
        ForEach(Array(gezeigt.enumerated()), id: \.offset) { _, w in
            let id = w["id"] as? String ?? ""
            Button {
                if id == "whatsapp", !whatsappErklaert { nav.whatsappHinweis = true } else { nav.openSeite(id) }
            } label: {
                kachel(w["name"] as? String ?? "", icon: w["icon"] as? String ?? "", ton: w["ton"] as? String ?? "navy", app: id == "whatsapp")
                    .opacity(ruht.contains(id) ? 0.4 : 1)
            }
            .buttonStyle(.plain)
            .accessibilityHint(id == "whatsapp" ? Text("Öffnet die WhatsApp-App") : Text(verbatim: ""))
        }
        if gezeigt.count < apps.count {
            knopf("square.grid.2x2", "Alle") { withAnimation(.easeInOut(duration: 0.25)) { alle = true } }
        } else {
            knopf("plus", "Hinzufügen") { nav.openSeite("webapp-neu") }
        }
    }

    var body: some View {
        VStack(spacing: 14) {
            if gezeigt.count < 4 {
                // wenige Kacheln stehen in der Mitte statt links am Rand
                HStack(alignment: .top, spacing: 14) { felder.frame(width: 72) }
            } else {
                LazyVGrid(columns: spalten, spacing: 16) { felder }
            }
        }
        .sheet(isPresented: $nav.whatsappHinweis) {
            WhatsAppHinweis(logo: bild(apps.first { $0["id"] as? String == "whatsapp" }?["icon"] as? String ?? ""),
                            oeffnen: { hinweisZu { nav.openSeite("whatsapp") } },
                            hinzufuegen: { hinweisZu { nav.openSeite("webapp-neu") } })
        }
        .onAppear(perform: laden)
        .onReceive(NotificationCenter.default.publisher(for: WebApps.geaendertNotiz)) { _ in laden() }
        .onReceive(NotificationCenter.default.publisher(for: Tagesablauf.geaendert)) { _ in laden() }
    }
}

/// Blätter des Browsers: Lesezeichen, gemerkte und offene Seiten
private struct BrowserBlaetter: ViewModifier {
    @Binding var lesezeichen: Bool
    @Binding var spaeter: Bool
    @Binding var seiten: Bool
    func body(content: Content) -> some View {
        content
            .sheet(isPresented: $lesezeichen) { LesezeichenBlatt() }
            .sheet(isPresented: $spaeter) { LesezeichenBlatt(bereich: 1) }
            .fullScreenCover(isPresented: $seiten) { SeitenUebersicht() }
    }
}

/// Anmeldefenster («Mit Google/Apple/Microsoft anmelden»), schliesst sich nach dem Anmelden selbst
struct AnmeldeFenster: View {
    @ObservedObject var model: BrowserModel
    var body: some View {
        NavigationStack {
            Group {
                if let pw = model.popup { PopupContainer(webView: pw) } else { Color.clear }
            }
            .navigationTitle(Text(model.popup?.url?.host ?? ""))
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button { model.popupSchliessen() } label: { Text("Abbrechen") }
                }
            }
        }
        .presentationDragIndicator(.visible)
    }
}

private struct PopupContainer: UIViewRepresentable {
    let webView: WKWebView
    func makeUIView(context: Context) -> WKWebView { webView }
    func updateUIView(_ uiView: WKWebView, context: Context) {}
}
