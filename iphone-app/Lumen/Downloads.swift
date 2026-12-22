import SwiftUI

/// Geladene Dateien (Lumen › Downloads) ansehen, teilen und löschen (22.12.). Erreichbar im Browser unter «Mehr».
/// Hier liegt nur, was die Prüfung bestanden hat; gesperrte Dateien speichert das iPhone gar nicht erst.
/// Das iPhone hat für App-Dateien keinen verlässlichen Papierkorb, darum fragt Lumen vor dem Löschen nach.
@MainActor
struct DownloadsSheet: View {
    @Environment(\.dismiss) private var dismiss
    @State private var dateien: [Datei] = []
    @State private var weg: Datei?
    @State private var alleWeg = false
    @State private var fehler = false

    struct Datei: Identifiable {
        let url: URL, groesse: Int, zeit: Date
        var id: String { url.lastPathComponent }
        @MainActor var lesbar: Bool { ["pdf", "txt", "md"].contains(url.pathExtension.lowercased()) && !Kinder.shared.versteckt.contains("dokumente") }
    }

    var body: some View {
        NavigationStack {
            List {
                ForEach(dateien) { d in
                    HStack(spacing: 12) {
                        if d.lesbar {
                            Button { lesen(d) } label: { zeile(d, "doc.text") }
                        } else {
                            ShareLink(item: d.url) { zeile(d, "square.and.arrow.up") }
                        }
                        Button { weg = d } label: { Image(systemName: "trash").foregroundStyle(Theme.muted).frame(width: 44, height: 44) }
                            .accessibilityLabel("Löschen")
                    }
                    .buttonStyle(.borderless)
                    .swipeActions(edge: .trailing, allowsFullSwipe: false) {
                        Button { weg = d } label: { Label("Löschen", systemImage: "trash") }.tint(.red)
                    }
                    .listRowBackground(Theme.card)
                }
            }
            .overlay { if dateien.isEmpty { Text("Noch keine Downloads.").foregroundStyle(Theme.muted) } }
            .scrollContentBackground(.hidden)
            .background(Theme.bg)
            .navigationTitle("Downloads")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarLeading) { if dateien.count > 1 { Button("Alle löschen …") { alleWeg = true } } }
                ToolbarItem(placement: .topBarTrailing) { Button("Fertig") { dismiss() } }
            }
            .alert("Datei löschen?", isPresented: Binding(get: { weg != nil }, set: { if !$0 { weg = nil } }), presenting: weg) { d in
                Button("Löschen", role: .destructive) { loeschen([d]) }
                Button("Abbrechen", role: .cancel) {}
            } message: { d in Text(verbatim: d.id + "\n" + I18n.t("Sie wird endgültig von diesem iPhone gelöscht.")) }
            .alert("Alle Downloads löschen?", isPresented: $alleWeg) {
                Button("Alle löschen", role: .destructive) { loeschen(dateien) }
                Button("Abbrechen", role: .cancel) {}
            } message: { Text("Die Dateien werden endgültig von diesem iPhone gelöscht.") }
            .alert("Das Löschen hat nicht geklappt.", isPresented: $fehler) { Button("OK", role: .cancel) {} }
        }
        .tint(Theme.accent)
        .onAppear(perform: laden)
    }

    private func zeile(_ d: Datei, _ symbol: String) -> some View {
        HStack(spacing: 12) {
            Image(systemName: symbol).foregroundStyle(Theme.accent).frame(width: 24)
            VStack(alignment: .leading, spacing: 2) {
                Text(verbatim: d.id).foregroundStyle(Theme.text).lineLimit(2)
                Text(verbatim: ByteCountFormatter.string(fromByteCount: Int64(d.groesse), countStyle: .file)).font(.caption).foregroundStyle(Theme.muted)
            }
            Spacer(minLength: 0)
        }
        .contentShape(Rectangle())
    }

    private func laden() {
        let keys: Set<URLResourceKey> = [.fileSizeKey, .contentModificationDateKey, .isRegularFileKey]
        let laufend = BrowserModel.shared.laufendeZiele   // was gerade noch lädt, erscheint erst, wenn es fertig ist
        let l = (try? FileManager.default.contentsOfDirectory(at: BrowserModel.downloadsFolder, includingPropertiesForKeys: Array(keys), options: .skipsHiddenFiles)) ?? []
        dateien = l.compactMap { u in
            guard !laufend.contains(u.lastPathComponent), let v = try? u.resourceValues(forKeys: keys), v.isRegularFile == true else { return nil }
            return Datei(url: u, groesse: v.fileSize ?? 0, zeit: v.contentModificationDate ?? .distantPast)
        }.sorted { $0.zeit > $1.zeit }
    }

    private func loeschen(_ l: [Datei]) {
        var schief = false
        for d in l {
            do { try FileManager.default.removeItem(at: d.url) } catch { if FileManager.default.fileExists(atPath: d.url.path) { schief = true } }
            if BrowserModel.shared.gesichert?.lastPathComponent == d.id { BrowserModel.shared.gesichert = nil }
        }
        laden()
        if schief { Task { @MainActor in try? await Task.sleep(nanoseconds: 400_000_000); fehler = true } }   // erst wenn die Rückfrage zu ist
    }

    private func lesen(_ d: Datei) {
        Reading.pageQ["dokumente"] = "Downloads/" + d.id
        dismiss()
        Task { @MainActor in try? await Task.sleep(nanoseconds: 400_000_000); Navigation.shared.openSeite("dokumente") }
    }
}
