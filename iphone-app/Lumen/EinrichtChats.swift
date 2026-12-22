import SwiftUI

// Einrichtung: Chats, die in Lumen selbst laufen (Wunsch 22.12.: «gross vermerken»). Telegram gross, weil es am iPhone
// eine richtige Handy-Ansicht hat; WhatsApp gibt es dort nur als eigene App. Eigene Zeichen statt fremder Logos: Das echte
// Logo holt Lumen erst, wenn der Dienst gewählt ist, vorher geht keine Anfrage an ihn.
struct EinrichtChats: View {
    @EnvironmentObject var store: AppStore
    let weiter: () -> Void
    @State private var instagram = WebApps.ist("w_instagram")

    private var telegram: Bool { store.settings.messenger.contains("telegram") }

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            VStack(alignment: .leading, spacing: 6) {
                Text("Deine Chats in Lumen").font(.title.weight(.semibold)).accessibilityAddTraits(.isHeader)
                Text("Telegram und Instagram laufen gefiltert in Lumen.").foregroundStyle(Theme.muted)
            }
            telegramKarte
            HStack(spacing: 14) {
                zeichen("camera", 0xc4703f, 46)
                Toggle(isOn: $instagram) { name("Instagram", "Nur Nachrichten und Leute, denen du folgst") }.tint(Theme.accent)
            }
            .card()
            if Messenger.whatsappDa {
                HStack(spacing: 14) {
                    zeichen("message.fill", 0x5e9a62, 46)
                        .overlay(alignment: .topTrailing) {
                            Image(systemName: "arrow.up.right").font(.system(size: 9, weight: .bold)).foregroundStyle(Theme.accent)
                                .frame(width: 20, height: 20).background(Theme.card, in: Circle())
                                .overlay(Circle().stroke(Theme.border)).offset(x: 6, y: -6)
                        }
                    name("WhatsApp", "Öffnet seine eigene App, dort filtert Lumen nicht")
                    Spacer(minLength: 0)
                }
                .card()
                .accessibilityElement(children: .combine)
            }
            Text("Neue Nachrichten melden sich hier nicht von selbst.")
                .font(.footnote).foregroundStyle(Theme.muted).frame(maxWidth: .infinity)
            Button("Weiter") {
                instagramSetzen()
                weiter()
            }
            .buttonStyle(LumenButtonStyle())
        }
    }

    private var telegramKarte: some View {
        VStack(spacing: 14) {
            zeichen("paperplane.fill", 0x3a82d6, 72)
            Text(verbatim: "Telegram").font(.title2.weight(.bold))
            VStack(alignment: .leading, spacing: 8) {
                punkt("Alle Chats, Gruppen und Kanäle")
                punkt("Fotos und Videos werden gefiltert")
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            Button(action: telegramSetzen) {
                HStack(spacing: 8) {
                    if telegram { Image(systemName: "checkmark").fontWeight(.bold) }
                    Text(telegram ? "Kommt auf die Startseite" : "In Lumen nutzen")
                }
                .font(.body.weight(.semibold)).foregroundStyle(.white)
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

    private func zeichen(_ symbol: String, _ farbe: UInt32, _ g: CGFloat) -> some View {
        Image(systemName: symbol).font(.system(size: g * 0.46, weight: .semibold)).foregroundStyle(.white)
            .frame(width: g, height: g)
            .background(Color(hex: farbe), in: RoundedRectangle(cornerRadius: g * 0.26, style: .continuous))
            .accessibilityHidden(true)
    }

    private func name(_ titel: String, _ text: LocalizedStringKey) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(verbatim: titel).font(.headline)
            Text(text).font(.footnote).foregroundStyle(Theme.muted).fixedSize(horizontal: false, vertical: true)
        }
    }

    private func punkt(_ text: LocalizedStringKey) -> some View {
        HStack(spacing: 10) {
            Image(systemName: "checkmark.circle.fill").foregroundStyle(Color(hex: 0x5e9a62)).accessibilityHidden(true)
            Text(text).fixedSize(horizontal: false, vertical: true)
        }
    }

    private func telegramSetzen() {
        let an = !telegram
        withAnimation(.easeInOut(duration: 0.2)) {
            store.updateSettings { s in
                s.messenger.removeAll { $0 == "telegram" }
                if an { s.messenger.append("telegram") }
            }
        }
        if an { Task { await WebApps.messengerSymboleHolen() } }
    }

    /// Erst mit «Weiter», damit Hin- und Herschalten nichts doppelt anlegt
    private func instagramSetzen() {
        guard instagram != WebApps.ist("w_instagram") else { return }
        if instagram { Task { _ = await WebApps.neu(["k": "instagram"]) } } else { _ = WebApps.weg("w_instagram") }
    }
}
