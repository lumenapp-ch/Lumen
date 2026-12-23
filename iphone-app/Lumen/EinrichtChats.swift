import SwiftUI

// Einrichtung: Dienste, die in Lumen selbst laufen (Wunsch 22.12.: «gross vermerken»). Telegram gross, weil es am iPhone eine
// richtige Handy-Ansicht hat, darunter die Schalter für alle anderen (DienstWahl.swift). «Weiter» steht fest unten (SetupWizard).
struct EinrichtChats: View {
    @ObservedObject private var wahl = DienstWahl.shared
    private var telegram: Bool { wahl.an.contains("telegram") }

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            VStack(alignment: .leading, spacing: 6) {
                Text("Deine Dienste in Lumen").font(.title.weight(.semibold)).accessibilityAddTraits(.isHeader)
                Text("Schalte ein, was du brauchst. Der Filter läuft überall mit.").foregroundStyle(Theme.muted)
            }
            telegramKarte
            DienstListe(ohneTelegram: true)
            WhatsAppZeile()
            Text("Neue Nachrichten melden sich hier nicht von selbst.")
                .font(.footnote).foregroundStyle(Theme.muted).frame(maxWidth: .infinity)
        }
    }

    private var telegramKarte: some View {
        VStack(spacing: 14) {
            if let d = wahl.dienste.first(where: { $0.id == "telegram" }) { DienstZeichen(dienst: d, groesse: 72) }
            Text(verbatim: "Telegram").font(.title2.weight(.bold))
            VStack(alignment: .leading, spacing: 8) {
                punkt("Alle Chats, Gruppen und Kanäle")
                punkt("Eindeutige Bilder werden verdeckt")
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            Button {
                withAnimation(.easeInOut(duration: 0.2)) { wahl.setzen("telegram", !telegram) }
            } label: {
                HStack(spacing: 8) {
                    if telegram { Image(systemName: "checkmark").fontWeight(.bold) }
                    if telegram { Text("Kommt auf die Startseite") } else { Text("In Lumen nutzen") }
                }
                .font(.body.weight(.semibold)).foregroundStyle(telegram ? Color.white : Theme.aufAccent)
                .padding(.vertical, 13).padding(.horizontal, 16).frame(maxWidth: .infinity)
                .background(telegram ? Color(hex: 0x4f7a4a) : Theme.accent, in: RoundedRectangle(cornerRadius: 14, style: .continuous))
            }
            .buttonStyle(.plain)
            .accessibilityAddTraits(telegram ? .isSelected : [])
            if telegram {
                Text("Den Code zum Anmelden schickt Telegram meistens in seine App. Lass sie bis dahin installiert.")
                    .font(.footnote).foregroundStyle(Theme.muted)
                    .fixedSize(horizontal: false, vertical: true).frame(maxWidth: .infinity, alignment: .leading)
            }
        }
        .frame(maxWidth: .infinity)
        .card()
    }

    private func punkt(_ text: LocalizedStringKey) -> some View {
        HStack(spacing: 10) {
            Image(systemName: "checkmark.circle.fill").foregroundStyle(Color(hex: 0x5e9a62)).accessibilityHidden(true)
            Text(text).fixedSize(horizontal: false, vertical: true)
        }
    }
}
