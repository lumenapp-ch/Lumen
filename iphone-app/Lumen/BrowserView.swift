import SwiftUI
import WebKit

struct BrowserView: View {
    @EnvironmentObject var store: AppStore
    @EnvironmentObject var nav: Navigation
    @ObservedObject var model = BrowserModel.shared
    @ObservedObject var guardian = Guard.shared
    @ObservedObject var risk = RiskBadge.shared
    @State private var address = ""
    @State private var editing = false
    @State private var showBookmarks = false
    @FocusState private var focused: Bool
    @State private var vor: [AdressVorschlag] = []
    @State private var ergaenzt: String?
    @State private var focusWert = ""

    var body: some View {
        VStack(spacing: 0) {
            addressBar
            ZStack {
                Theme.bg.ignoresSafeArea()
                WebViewContainer(model: model)
                    .opacity(model.hasPage && model.blocked == nil ? 1 : 0)
                // Sperrseite aus der Mac-App (blocked.html)
                PageContainer(model: nav.blockedPage)
                    .opacity(model.blocked == nil ? 0 : 1)
                    .allowsHitTesting(model.blocked != nil)
                if model.blocked == nil && !model.hasPage {
                    emptyPage
                }
                if model.gesichert != nil && model.toast == nil {
                    VStack {
                        Spacer()
                        Button { model.inDateienSichern() } label: {
                            Label("In Dateien sichern …", systemImage: "folder")
                                .font(.footnote.weight(.semibold))
                                .padding(.horizontal, 16).padding(.vertical, 10)
                                .background(Theme.text.opacity(0.92))
                                .foregroundStyle(.white)
                                .clipShape(Capsule())
                        }
                        .padding(.bottom, 14)
                    }
                    .transition(.opacity)
                }
                if let t = model.toast {
                    VStack {
                        Spacer()
                        Text(t)
                            .font(.footnote)
                            .padding(.horizontal, 16).padding(.vertical, 10)
                            .background(Theme.text.opacity(0.92))
                            .foregroundStyle(.white)
                            .clipShape(Capsule())
                            .padding(.bottom, 14)
                    }
                    .transition(.opacity)
                }
            }
            toolbar
        }
        // Tastatur legt sich über Seite und Leiste, statt alles zusammenzudrücken (echtes iPhone, 21.12.)
        .ignoresSafeArea(.keyboard, edges: .bottom)
        .overlay(alignment: .top) {
            if focused && !vor.isEmpty { vorschlagListe.padding(.top, 58) }
        }
        .background(Theme.bg)
        .overlay {
            // Notfall- und Fokus-Fenster aus der Mac-App; sperrt den Browser.
            PageContainer(model: guardian.page)
                .opacity(guardian.mode == nil ? 0 : 1)
                .allowsHitTesting(guardian.mode != nil)
                .ignoresSafeArea(.keyboard)
        }
        .sheet(isPresented: $showBookmarks) { BookmarksSheet() }
        .sheet(isPresented: Binding(get: { model.popup != nil }, set: { if !$0 { model.popupSchliessen() } })) {
            AnmeldeFenster(model: model)
        }
        .onReceive(guardian.$mode) { if $0 != nil { model.popupSchliessen() } } // Notfall/Fokus sperrt: Anmeldefenster zu
        .sheet(isPresented: $nav.showHistory) {
            SheetPage(model: nav.historyPage, bereich: "verlauf")
                .onAppear { nav.historyPage.run("typeof load === 'function' && load()") }
                .presentationDragIndicator(.visible)
        }
        .animation(.easeInOut(duration: 0.2), value: model.toast)
    }

    private var displayAddress: String {
        guard model.hasPage, let u = model.url, u.scheme?.hasPrefix("http") == true else { return "" }
        return u.host?.replacingOccurrences(of: "www.", with: "") ?? u.absoluteString
    }

    private var addressBar: some View {
        VStack(spacing: 0) {
            HStack(spacing: 10) {
                HStack {
                    Image(systemName: model.blocked == nil ? "lock.fill" : "hand.raised.fill")
                        .font(.caption)
                        .foregroundStyle(Theme.accent)
                    TextField("Suchen oder Adresse eingeben", text: $address)
                        .focused($focused)
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                        .keyboardType(.webSearch)
                        .submitLabel(.go)
                        .onSubmit {
                            // Erkannte Adresse: Enter öffnet die Ergänzung (wie Safari/Chrome)
                            if let e = ergaenzt, let v = vor.first(where: { $0.weg == e }) { model.open(v.url) }
                            else { model.open(address) }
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
                .background(Theme.card)
                .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                .overlay(RoundedRectangle(cornerRadius: 12, style: .continuous).stroke(Theme.border))
                Button { nav.openJournal() } label: {
                    Text("✎ Tagebuch").font(.footnote.weight(.semibold))
                        .padding(.horizontal, 10)
                        .frame(height: 34)
                        .foregroundStyle(.white)
                        .background(LinearGradient(colors: [Color(hex: 0xc99a3c), Theme.accent], startPoint: .topLeading, endPoint: .bottomTrailing))
                        .clipShape(Capsule())
                }
                if store.settings.modus != "glaube" {
                Button { nav.openSOS() } label: {
                    HStack(spacing: 6) {
                        Circle().fill(Color(hex: 0xe9b44c)).frame(width: 8, height: 8)
                        Text("Notfall").font(.footnote.weight(.semibold))
                    }
                    .padding(.horizontal, 12)
                    .frame(height: 34)
                    .foregroundStyle(.white)
                    .background(risk.state == 2 ? Theme.accent : Theme.knopfDunkel)
                    .scaleEffect(risk.state == 2 ? 1.06 : 1)
                    .animation(risk.state == 2 ? .easeInOut(duration: 0.9).repeatForever(autoreverses: true) : .default, value: risk.state)
                    .clipShape(Capsule())
                }
                }
            }
            .padding(.horizontal, 12)
            .padding(.vertical, 8)
            ProgressView(value: model.isLoading ? max(0.05, model.progress) : 0)
                .tint(Theme.accent)
                .opacity(model.isLoading ? 1 : 0)
                .frame(height: 2)
        }
        .background(Theme.bg)
        .onChange(of: focused) { _, isFocused in
            if isFocused { address = model.hasPage ? (model.url?.absoluteString ?? "") : ""; focusWert = address }
            else { address = displayAddress; vorWeg() }
        }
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
    private var vorschlagListe: some View {
        VStack(spacing: 0) {
            ForEach(vor) { v in
                Button {
                    model.open(v.url)
                    vorWeg()
                    focused = false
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
                if v.id != vor.last?.id { Divider().padding(.leading, 44) }
            }
        }
        .background(Theme.card)
        .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
        .overlay(RoundedRectangle(cornerRadius: 12, style: .continuous).stroke(Theme.border))
        .shadow(color: Theme.shadow.opacity(0.15), radius: 12, y: 4)
        .padding(.horizontal, 12)
        .accessibilityLabel("Vorschläge")
    }

    private var toolbar: some View {
        HStack {
            Button { model.goBack() } label: { Image(systemName: "chevron.backward") }
                .accessibilityLabel("Zurück")
                .disabled(!model.canGoBack && model.blocked == nil)
            Spacer()
            Button { model.goForward() } label: { Image(systemName: "chevron.forward") }
                .accessibilityLabel("Vorwärts")
                .disabled(!model.canGoForward)
            Spacer()
            Button { store.toggleBookmark(url: model.url, title: model.title) } label: {
                Image(systemName: store.isBookmarked(model.url) ? "star.fill" : "star")
            }
            .accessibilityLabel(store.isBookmarked(model.url) ? "Lesezeichen entfernen" : "Als Lesezeichen sichern")
            .disabled(!model.hasPage || model.blocked != nil)
            Spacer()
            Button { showBookmarks = true } label: { Image(systemName: "book") }
                .accessibilityLabel("Lesezeichen")
            Spacer()
            Menu {
                Button { model.suchen() } label: { Label("Auf der Seite suchen", systemImage: "magnifyingglass") }
                Button { model.toggleReader() } label: { Label("Lesemodus", systemImage: "doc.plaintext") }
                Button { model.tonUmschalten() } label: { Label(model.stumm ? "Ton der Seite einschalten" : "Ton der Seite aus", systemImage: model.stumm ? "speaker.wave.2" : "speaker.slash") }
            } label: { Image(systemName: "doc.text.magnifyingglass") }
                .disabled(!model.hasPage || model.blocked != nil)
                .accessibilityLabel("Lesemodus und Suchen")
            Spacer()
            Button { nav.showHistory = true } label: { Image(systemName: "clock.arrow.circlepath") }
                .accessibilityLabel("Verlauf")
            Spacer()
            Button { model.goHome(); nav.tab = .start } label: { Image(systemName: "house") }
                .accessibilityLabel("Startseite")
        }
        .font(.system(size: 19))
        .foregroundStyle(Theme.accent)
        .padding(.horizontal, 22)
        .padding(.vertical, 10)
        .background(Theme.card.shadow(.drop(color: Theme.shadow.opacity(0.08), radius: 6)))
    }

    private var emptyPage: some View {
        ScrollView {
            VStack(spacing: 22) {
                LumenLogo(size: 64).padding(.top, 40)
                Text("Wohin möchtest du?").foregroundStyle(Theme.muted)
                BookmarkTiles()
                SOSButton().padding(.top, 10)
            }
            .padding(20)
        }
    }
}

struct BookmarksSheet: View {
    @EnvironmentObject var store: AppStore
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationStack {
            List {
                ForEach(store.bookmarks) { b in
                    Button {
                        if let u = URL(string: b.url) { BrowserModel.shared.open(url: u) }
                        dismiss()
                    } label: {
                        VStack(alignment: .leading, spacing: 2) {
                            Text(b.title).foregroundStyle(Theme.text)
                            Text(b.url).font(.caption).foregroundStyle(Theme.muted).lineLimit(1)
                        }
                    }
                }
                .onDelete { store.bookmarks.remove(atOffsets: $0) }
                .onMove { store.bookmarks.move(fromOffsets: $0, toOffset: $1) }
                .listRowBackground(Theme.card)
            }
            .scrollContentBackground(.hidden)
            .background(Theme.bg)
            .navigationTitle("Lesezeichen")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarLeading) { EditButton() }
                ToolbarItem(placement: .topBarTrailing) { Button("Fertig") { dismiss() } }
            }
        }
        .tint(Theme.accent)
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
