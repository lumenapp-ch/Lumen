import SwiftUI
import JavaScriptCore
import UniformTypeIdentifiers

/// Lesezeichen mit Ordnern und Übernahme aus anderen Browsern (23.12.). Die Regeln stehen in mac-app/lib/lesezeichen.js
/// (Web/lesezeichen-lib.js) und laufen in JavaScriptCore, damit beide Geräte gleich übernehmen.
@MainActor
enum Lesezeichen {
    static let max = 5000
    static func name(_ s: String) -> String {
        String(s.replacingOccurrences(of: "\\s+", with: " ", options: .regularExpression).trimmingCharacters(in: .whitespaces).prefix(40))
    }
    static func ordner(_ liste: [Bookmark]) -> [String] {
        var out: [String] = []
        for o in liste.compactMap(\.ordner) where !out.contains(o) { out.append(o) }
        return out
    }

    private static let ctx: JSContext? = {
        guard let c = JSContext() else { return nil }
        c.exceptionHandler = { _, e in NSLog("Lesezeichen-JS: %@", e?.toString() ?? "") }
        let darf: @convention(block) (String) -> Bool = { u in MainActor.assumeIsolated { AdressVorschlaege.ok(u) } }
        c.setObject(darf, forKeyedSubscript: "__darf" as NSString)
        c.evaluateScript(Web.text("lesezeichen-lib.js"))
        c.evaluateScript("""
        function __html(alt, html, quelle) {
          var L = LumenLesezeichen, d = L.ausHtml(html), r = L.uebernehmen(alt, d.liste, quelle, __darf);
          return { liste: r.liste, dazu: r.dazu, doppelt: r.doppelt, gesperrt: r.gesperrt, leer: !d.liste.length && !d.spaeter.length,
            spaeter: L.sauber(d.spaeter).filter(function (x) { return /^https?:/i.test(x.url) && __darf(x.url); }) };
        }
        """)
        return c
    }()

    /// Sätze zum Ergebnis, fertig übersetzt
    static func uebernehmen(_ datei: URL) -> [String] {
        let zugriff = datei.startAccessingSecurityScopedResource()
        defer { if zugriff { datei.stopAccessingSecurityScopedResource() } }
        let schlecht = [I18n.t("Diese Datei konnte Lumen nicht lesen. Wähl die Datei, die auf .html endet.")]
        guard let d = try? Data(contentsOf: datei), d.count < 40_000_000, let html = String(data: d, encoding: .utf8) ?? String(data: d, encoding: .isoLatin1) else { return schlecht }
        let store = AppStore.shared
        let alt = store.bookmarks.map { b -> [String: Any] in b.ordner.map { ["url": b.url, "title": b.title, "ordner": $0] } ?? ["url": b.url, "title": b.title] }
        guard let r = ctx?.objectForKeyedSubscript("__html")?.call(withArguments: [alt, html, I18n.t("Übernommen")])?.toObject() as? [String: Any] else { return schlecht }
        if r["leer"] as? Bool == true { return [I18n.t("In dieser Datei stehen keine Lesezeichen.")] }
        func zahl(_ k: String) -> Int { (r[k] as? NSNumber)?.intValue ?? 0 }
        let ids = Dictionary(store.bookmarks.map { ($0.url, $0.id) }, uniquingKeysWith: { a, _ in a })
        if zahl("dazu") > 0 {
            store.bookmarks = ((r["liste"] as? [[String: Any]]) ?? []).compactMap { x in
                guard let u = x["url"] as? String else { return nil }
                return Bookmark(id: ids[u] ?? UUID(), title: x["title"] as? String ?? u, url: u, ordner: x["ordner"] as? String)
            }
        }
        var spaeter = 0
        for x in ((r["spaeter"] as? [[String: Any]]) ?? []).reversed() {
            guard let s = x["url"] as? String, let u = URL(string: s), !SpaeterLesen.shared.liste.contains(where: { $0.url == s }) else { continue }
            SpaeterLesen.shared.merken(u, titel: x["title"] as? String ?? ""); spaeter += 1
        }
        func satz(_ n: Int, _ eins: String, _ viele: String) -> String { n == 1 ? I18n.t(eins) : I18n.t(viele, String(n)) }
        var out = [satz(zahl("dazu"), "1 Lesezeichen übernommen.", "{0} Lesezeichen übernommen.")]
        if zahl("doppelt") > 0 { out.append(satz(zahl("doppelt"), "1 war schon da.", "{0} waren schon da.")) }
        if zahl("gesperrt") > 0 { out.append(satz(zahl("gesperrt"), "1 Seite ist in Lumen gesperrt und kam nicht mit.", "{0} Seiten sind in Lumen gesperrt und kamen nicht mit.")) }
        if spaeter > 0 { out.append(satz(spaeter, "1 Seite steht neu unter «Später lesen».", "{0} Seiten stehen neu unter «Später lesen».")) }
        return out
    }
}

/// «Lesezeichen und Später lesen»: zwei Listen in einem Blatt
struct LesezeichenBlatt: View {
    @EnvironmentObject var store: AppStore
    @ObservedObject private var spaeter = SpaeterLesen.shared
    @Environment(\.dismiss) private var dismiss
    @State private var bereich: Int   // 0: Lesezeichen, 1: Später lesen
    @State private var suche = ""
    @State private var bearbeitet: Bookmark?
    @State private var ordnerAlt: String?
    @State private var ordnerNeu = ""
    @State private var ordnerWeg: String?
    @State private var waehlt = false
    @State private var ergebnis: [String] = []

    init(bereich: Int = 0) { _bereich = State(initialValue: bereich) }

    private var gefunden: [Bookmark] {
        let q = suche.lowercased().split(separator: " ")
        return q.isEmpty ? store.bookmarks : store.bookmarks.filter { b in
            let t = (b.title + " " + b.url + " " + (b.ordner ?? "")).lowercased()
            return q.allSatisfy { t.contains($0) }
        }
    }

    var body: some View {
        NavigationStack {
            VStack(spacing: 0) {
                Picker("Liste", selection: $bereich) {
                    Text("Lesezeichen").tag(0)
                    Text("Später lesen").tag(1)
                }
                .pickerStyle(.segmented)
                .padding(.horizontal, 16).padding(.vertical, 10)
                if bereich == 0 { lesezeichen } else { gemerkt }
            }
            .frame(maxWidth: 760).frame(maxWidth: .infinity)
            .background(Theme.bg)
            .navigationTitle(bereich == 0 ? Text("Lesezeichen") : Text("Später lesen"))
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarLeading) { if bereich == 0 { EditButton() } }
                ToolbarItem(placement: .topBarTrailing) { Button("Fertig") { dismiss() } }
            }
            .sheet(item: $bearbeitet) { LesezeichenAendern(b: $0) }
            .alert("Ordner umbenennen", isPresented: Binding(get: { ordnerAlt != nil }, set: { if !$0 { ordnerAlt = nil } })) {
                TextField("Name des Ordners", text: $ordnerNeu)
                Button("Speichern") {
                    let n = Lesezeichen.name(ordnerNeu)
                    if let alt = ordnerAlt, !n.isEmpty { store.ordnerAendern(alt, n) }
                    ordnerAlt = nil
                }
                Button("Abbrechen", role: .cancel) { ordnerAlt = nil }
            }
            .confirmationDialog("Ordner mit allen Lesezeichen darin löschen?", isPresented: Binding(get: { ordnerWeg != nil }, set: { if !$0 { ordnerWeg = nil } }), titleVisibility: .visible) {
                Button("Löschen", role: .destructive) {
                    if let o = ordnerWeg { store.bookmarks.removeAll { $0.ordner == o } }
                    ordnerWeg = nil
                }
                Button("Abbrechen", role: .cancel) { ordnerWeg = nil }
            }
            .fileImporter(isPresented: $waehlt, allowedContentTypes: [.html]) { r in
                if case .success(let u) = r { ergebnis = Lesezeichen.uebernehmen(u) }
            }
        }
        .tint(Theme.accent)
    }

    private func oeffnen(_ url: String) {
        guard let u = URL(string: url) else { return }
        BrowserModel.shared.oeffnenDaneben(u)
        dismiss()
    }

    // MARK: Lesezeichen

    private func zeile(_ b: Bookmark) -> some View {
        Button { oeffnen(b.url) } label: {
            VStack(alignment: .leading, spacing: 2) {
                Text(verbatim: b.title).foregroundStyle(Theme.text).lineLimit(1)
                Text(verbatim: b.url).font(.caption).foregroundStyle(Theme.muted).lineLimit(1)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .contentShape(Rectangle())
        }
        .swipeActions(edge: .trailing) {
            Button("Entfernen", role: .destructive) { store.bookmarks.removeAll { $0.id == b.id } }
            Button("Ändern") { bearbeitet = b }.tint(Theme.accent)
        }
        .contextMenu {
            Button { bearbeitet = b } label: { Label("Ändern", systemImage: "pencil") }
            Button(role: .destructive) { store.bookmarks.removeAll { $0.id == b.id } } label: { Label("Lesezeichen entfernen", systemImage: "trash") }
        }
        .listRowBackground(Theme.card)
    }

    private func teil(_ liste: [Bookmark]) -> some View {
        ForEach(liste) { zeile($0) }
            .onDelete { i in let weg = Set(i.map { liste[$0].id }); store.bookmarks.removeAll { weg.contains($0.id) } }
            .onMove { von, nach in
                guard suche.isEmpty else { return }
                var neu = liste; neu.move(fromOffsets: von, toOffset: nach)
                var platz = neu.makeIterator()
                let ids = Set(liste.map(\.id))
                store.bookmarks = store.bookmarks.map { ids.contains($0.id) ? platz.next() ?? $0 : $0 }
            }
    }

    private var lesezeichen: some View {
        let alle = gefunden, lose = alle.filter { $0.ordner == nil }
        return List {
            if store.bookmarks.isEmpty {
                Text("Noch keine Lesezeichen. Mit dem Stern unten in der Leiste legst du eines an.").foregroundStyle(Theme.muted).listRowBackground(Theme.card)
            } else if alle.isEmpty {
                Text("Kein Lesezeichen passt dazu.").foregroundStyle(Theme.muted).listRowBackground(Theme.card)
            }
            if !lose.isEmpty { Section { teil(lose) } }
            ForEach(Lesezeichen.ordner(alle), id: \.self) { o in
                Section {
                    teil(alle.filter { $0.ordner == o })
                } header: {
                    HStack {
                        Label { Text(verbatim: o) } icon: { Image(systemName: "folder") }
                            .font(.subheadline.weight(.semibold)).foregroundStyle(Theme.text).textCase(nil)
                        Spacer()
                        Menu {
                            Button { ordnerNeu = o; ordnerAlt = o } label: { Label("Umbenennen", systemImage: "pencil") }
                            Button { store.ordnerAendern(o, nil) } label: { Label("Ordner auflösen", systemImage: "folder.badge.minus") }
                            Button(role: .destructive) { ordnerWeg = o } label: { Label("Ordner löschen", systemImage: "trash") }
                        } label: { Image(systemName: "ellipsis").frame(width: 36, height: 28) }
                            .accessibilityLabel(Text(verbatim: I18n.t("Ordner «{0}» ändern", o)))
                    }
                }
            }
            Section {
                Button { ergebnis = []; waehlt = true } label: { Label("Aus einer Datei übernehmen …", systemImage: "square.and.arrow.down") }
                    .listRowBackground(Theme.card)
                ForEach(ergebnis, id: \.self) { Text(verbatim: $0).font(.footnote).foregroundStyle(Theme.text).listRowBackground(Theme.card) }
            } footer: {
                Text("Aus Safari: Einstellungen, Apps, Safari, Exportieren. Aus Chrome: am Computer im Lesezeichen-Manager exportieren. Liegt die Datei in einem ZIP, tippe es zuerst in der Dateien-App an. Alles bleibt auf deinem iPhone.")
            }
        }
        .scrollContentBackground(.hidden)
        .searchable(text: $suche, placement: .navigationBarDrawer(displayMode: .automatic), prompt: Text("Lesezeichen suchen"))
    }

    // MARK: Später lesen

    private func wann(_ x: GemerkteSeite) -> String {
        let d = Date(timeIntervalSince1970: Double(x.at) / 1000), k = Calendar.current
        let tag = k.isDateInToday(d) ? I18n.t("Heute gemerkt") : k.isDateInYesterday(d) ? I18n.t("Gestern gemerkt")
            : I18n.t("Gemerkt am {0}", d.formatted(.dateTime.day().month(.wide).locale(Locale(identifier: Look.sprache))))
        return [x.host, tag, x.min > 0 ? I18n.t("{0} Min.", String(x.min)) : ""].filter { !$0.isEmpty }.joined(separator: " · ")
    }

    private func gemerkte(_ liste: [GemerkteSeite]) -> some View {
        ForEach(liste) { x in
            Button {
                oeffnen(x.url)
            } label: {
                VStack(alignment: .leading, spacing: 3) {
                    Text(verbatim: x.titel).foregroundStyle(Theme.text).lineLimit(2)
                    Text(verbatim: wann(x)).font(.caption).foregroundStyle(Theme.muted).lineLimit(1)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                .contentShape(Rectangle())
            }
            .swipeActions(edge: .trailing) {
                Button("Entfernen", role: .destructive) { spaeter.entfernen(x.url) }
                Button(x.gelesen > 0 ? "Ungelesen" : "Gelesen") { spaeter.gelesen(x.url, x.gelesen == 0) }.tint(Theme.accent)
            }
            .contextMenu {
                Button { spaeter.gelesen(x.url, x.gelesen == 0) } label: {
                    Label(x.gelesen > 0 ? "Nochmals lesen" : "Als gelesen abhaken", systemImage: x.gelesen > 0 ? "arrow.uturn.backward" : "checkmark")
                }
                Button(role: .destructive) { spaeter.entfernen(x.url) } label: { Label("Entfernen", systemImage: "trash") }
            }
            .listRowBackground(Theme.card)
        }
    }

    private var gemerkt: some View {
        let neu = spaeter.liste.filter { $0.gelesen == 0 }, alt = spaeter.liste.filter { $0.gelesen > 0 }
        return List {
            if spaeter.liste.isEmpty {
                Text("Noch nichts gemerkt. Öffne eine Seite, tippe unten auf «Mehr» und dann auf «Später lesen».").foregroundStyle(Theme.muted).listRowBackground(Theme.card)
            } else {
                Section("Ungelesen") {
                    if neu.isEmpty { Text("Alles gelesen.").foregroundStyle(Theme.muted).listRowBackground(Theme.card) }
                    gemerkte(neu)
                }
                if !alt.isEmpty {
                    Section("Gelesen") {
                        gemerkte(alt)
                        Button("Gelesene entfernen", role: .destructive) { spaeter.gelesenLeeren() }.listRowBackground(Theme.card)
                    }
                }
            }
        }
        .scrollContentBackground(.hidden)
    }
}

/// Name und Ordner eines Lesezeichens ändern
private struct LesezeichenAendern: View {
    @EnvironmentObject var store: AppStore
    @Environment(\.dismiss) private var dismiss
    let b: Bookmark
    @State private var name: String
    @State private var ordner: String

    init(b: Bookmark) {
        self.b = b
        _name = State(initialValue: b.title)
        _ordner = State(initialValue: b.ordner ?? "")
    }

    var body: some View {
        NavigationStack {
            Form {
                Section("Name") { TextField("Name", text: $name) }
                Section("Ordner") {
                    TextField("Kein Ordner", text: $ordner)
                    ForEach(Lesezeichen.ordner(store.bookmarks), id: \.self) { o in
                        Button { ordner = ordner == o ? "" : o } label: {
                            HStack {
                                Label { Text(verbatim: o).foregroundStyle(Theme.text) } icon: { Image(systemName: "folder") }
                                Spacer()
                                if ordner == o { Image(systemName: "checkmark") }
                            }
                        }
                    }
                }
            }
            .navigationTitle("Lesezeichen ändern")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button("Abbrechen") { dismiss() } }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Speichern") {
                        if let i = store.bookmarks.firstIndex(where: { $0.id == b.id }) {
                            let n = name.trimmingCharacters(in: .whitespacesAndNewlines), o = Lesezeichen.name(ordner)
                            var neu = store.bookmarks[i]
                            if !n.isEmpty { neu.title = String(n.prefix(120)) }
                            neu.ordner = o.isEmpty ? nil : o
                            store.bookmarks[i] = neu
                        }
                        dismiss()
                    }
                }
            }
        }
        .tint(Theme.accent)
    }
}
