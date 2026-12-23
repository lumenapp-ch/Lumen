import SwiftUI

/// Beim ersten Tippen auf die WhatsApp-Kachel (Wunsch 22.12.): WhatsApp geht in seiner eigenen App auf, dort filtert Lumen nicht;
/// Instagram, Facebook und andere laufen besser hier im Browser, dann läuft der Filter mit.
struct WhatsAppHinweis: View {
    let logo: UIImage?
    let oeffnen: () -> Void
    let hinzufuegen: () -> Void

    var body: some View {
        ViewThatFits(in: .vertical) {
            inhalt
            ScrollView { inhalt }
        }
        .frame(maxWidth: .infinity)
        .background(Theme.startflaeche.ignoresSafeArea())
        .presentationDetents([.height(470), .large])
        .presentationDragIndicator(.visible)
    }

    private var inhalt: some View {
        VStack(spacing: 0) {
            zeichen
            Text("WhatsApp öffnet seine App")
                .font(.system(size: 25, weight: .bold, design: .serif)).foregroundStyle(Theme.titel)
                .multilineTextAlignment(.center).fixedSize(horizontal: false, vertical: true)
                .padding(.top, 18).accessibilityAddTraits(.isHeader)
            VStack(spacing: 0) {
                zeile("eye.slash", Theme.muted, "WhatsApp", "In der eigenen App kann Lumen nichts filtern.")
                Rectangle().fill(Theme.border).frame(height: 0.5).padding(.leading, 56)
                zeile("checkmark.shield.fill", Color(hex: 0x5e9a62), "Instagram, Facebook und Co.", "Öffne sie hier in Lumen, dann läuft der Filter mit.")
            }
            .background(Theme.card, in: RoundedRectangle(cornerRadius: 18, style: .continuous))
            .overlay(RoundedRectangle(cornerRadius: 18, style: .continuous).stroke(Theme.border.opacity(0.7)))
            .padding(.top, 20)
            Button("WhatsApp öffnen", action: oeffnen).buttonStyle(LumenButtonStyle()).padding(.top, 22)
            Button(action: hinzufuegen) {
                Text("Andere in Lumen hinzufügen").font(.body.weight(.semibold)).foregroundStyle(Theme.accent)
                    .frame(maxWidth: .infinity, minHeight: 44)
            }
            .buttonStyle(.plain).padding(.top, 6)
        }
        .padding(.horizontal, 24).padding(.top, 34).padding(.bottom, 12)
    }

    private var zeichen: some View {
        Group {
            if let logo { Image(uiImage: logo).resizable().scaledToFit().padding(10) }
            else { Image(systemName: "message.fill").font(.system(size: 30)).foregroundStyle(Color(hex: 0x5e9a62)) }
        }
        .frame(width: 68, height: 68)
        .background(Color.white, in: RoundedRectangle(cornerRadius: 17, style: .continuous))
        .shadow(color: Theme.shadow.opacity(0.18), radius: 12, y: 5)
        .overlay(alignment: .topTrailing) {
            Image(systemName: "arrow.up.right").font(.system(size: 12, weight: .bold)).foregroundStyle(Theme.aufAccent)
                .frame(width: 26, height: 26).background(Theme.accent, in: Circle()).offset(x: 9, y: -9)
        }
        .accessibilityHidden(true)
    }

    private func zeile(_ symbol: String, _ farbe: Color, _ titel: LocalizedStringKey, _ text: LocalizedStringKey) -> some View {
        HStack(spacing: 14) {
            Image(systemName: symbol).font(.system(size: 20, weight: .semibold)).foregroundStyle(farbe).frame(width: 28)
            VStack(alignment: .leading, spacing: 2) {
                Text(titel).font(.body.weight(.semibold)).foregroundStyle(Theme.text)
                Text(text).font(.subheadline).foregroundStyle(Theme.muted).fixedSize(horizontal: false, vertical: true)
            }
            Spacer(minLength: 0)
        }
        .padding(14)
        .accessibilityElement(children: .combine)
    }
}
