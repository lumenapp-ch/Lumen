import SwiftUI

/// Alle offenen Seiten als Karten: wählen, schliessen, neue Seite (23.12.). Die Spalten richten sich nach der Breite,
/// so passt die Übersicht auch auf breite Bildschirme.
struct SeitenUebersicht: View {
    @ObservedObject var model = BrowserModel.shared
    @Environment(\.dismiss) private var dismiss
    @State private var alleZu = false
    @Environment(\.lumenBreit) private var breit
    private var spalten: [GridItem] { [GridItem(.adaptive(minimum: breit ? 230 : 150, maximum: breit ? 380 : 260), spacing: breit ? 22 : 16)] }

    private var offen: [BrowserSeite] { model.seiten.filter { $0.hatSeite } }

    var body: some View {
        NavigationStack {
            ScrollViewReader { rolle in
                ScrollView {
                    if offen.isEmpty {
                        Text("Keine Seite offen").foregroundStyle(Theme.muted).padding(.top, 80)
                    }
                    LazyVGrid(columns: spalten, spacing: breit ? 22 : 18) {
                        ForEach(offen) { s in
                            SeitenKarte(seite: s, aktiv: s.id == model.aktivId, hoehe: breit ? 240 : 170) {
                                model.waehlen(s.id)
                                dismiss()
                            } zu: {
                                withAnimation(.easeInOut(duration: 0.2)) { model.schliessen(s.id) }
                            }
                            .id(s.id)
                        }
                    }
                    .padding(breit ? 28 : 18)
                }
                .onAppear { rolle.scrollTo(model.aktivId, anchor: .center) }
            }
            .background(Theme.bg)
            .navigationTitle(offen.count == 1 ? Text("1 offene Seite") : Text("\(offen.count) offene Seiten"))
            .navigationBarTitleDisplayMode(.inline)   // der grosse Titel liesse oben viel Platz leer
            .toolbar {
                ToolbarItemGroup(placement: .bottomBar) {
                    Button { model.neueSeite(); dismiss() } label: { Image(systemName: "plus") }
                        .accessibilityLabel("Neue Seite")
                    Spacer()
                    Button("Alle schliessen") { alleZu = true }.disabled(offen.isEmpty)
                    Spacer()
                    Button("Fertig") { dismiss() }.fontWeight(.semibold)
                }
            }
            .confirmationDialog("Alle offenen Seiten schliessen?", isPresented: $alleZu, titleVisibility: .visible) {
                Button("Alle schliessen", role: .destructive) { model.alleSchliessen(); dismiss() }
                Button("Abbrechen", role: .cancel) {}
            }
        }
        .tint(Theme.accent)
        .task { await model.bildMachen() }
    }
}

private struct SeitenKarte: View {
    @ObservedObject var seite: BrowserSeite
    let aktiv: Bool
    let hoehe: CGFloat
    let waehlen: () -> Void
    let zu: () -> Void

    private var name: String { seite.titel.isEmpty ? seite.host : seite.titel }

    var body: some View {
        VStack(spacing: 0) {
            HStack(spacing: 4) {
                Text(verbatim: name).font(.footnote.weight(.semibold)).foregroundStyle(Theme.text).lineLimit(1)
                    .frame(maxWidth: .infinity, alignment: .leading)
                Button(action: zu) {
                    Image(systemName: "xmark").font(.system(size: 13, weight: .medium)).foregroundStyle(Theme.muted)
                        .frame(width: 38, height: 38).contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .accessibilityLabel(Text(verbatim: I18n.t("{0} schliessen", name)))
            }
            .padding(.leading, 12)
            Color.clear
                .overlay(alignment: seite.bild == nil ? .top : .topLeading) {   // breite Seiten zeigen den Anfang, nicht die Mitte
                    if let b = seite.bild {
                        Image(uiImage: b).resizable().scaledToFill()
                    } else {
                        VStack(spacing: 8) {
                            Text(verbatim: String(seite.host.prefix(1)).uppercased()).font(.system(size: 34, weight: .bold, design: .serif)).foregroundStyle(Theme.accent)
                            Text(verbatim: seite.host).font(.caption).foregroundStyle(Theme.muted).lineLimit(1)
                        }
                        .padding(.top, 48).padding(.horizontal, 8)
                    }
                }
                .frame(height: hoehe)
                .clipped()
                .accessibilityHidden(true)
        }
        .background(Theme.card)
        .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
        .overlay(RoundedRectangle(cornerRadius: 14, style: .continuous).stroke(aktiv ? Theme.accent : Theme.border, lineWidth: aktiv ? 2.5 : 1))
        .shadow(color: Theme.shadow.opacity(0.12), radius: 6, y: 2)
        .contentShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
        .onTapGesture(perform: waehlen)
        .accessibilityElement(children: .contain)
        .accessibilityAddTraits(aktiv ? [.isButton, .isSelected] : .isButton)
        .accessibilityLabel(Text(verbatim: name))
        .accessibilityAction(.default, waehlen)
    }
}
