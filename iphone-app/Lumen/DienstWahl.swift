import SwiftUI

// Chats und Netzwerke, die in Lumen selbst laufen, zum Ein- und Ausschalten (Wunsch 22.12.: «direkt alle einbauen, nur noch
// mit dem Knopf ein oder aus»). Dieselbe Liste in der Einrichtung, hinter «Hinzufügen» und in den Einstellungen.
// Was eingeschaltet ist, liegt wie bisher bei den eigenen Web-Apps (Telegram bei den Messengern).
@MainActor
final class DienstWahl: ObservableObject {
    static let shared = DienstWahl()
    struct Dienst: Identifiable { let id: String; let name: String; let url: String; let farbe: UInt32; let chat: Bool; var regel = "" }

    /// `regel` gilt nur bei Stufe «schutz» (mac-app/lib/dienste.js). WhatsApp, Threema, Signal, Teams und Slack fehlen bewusst:
    /// am iPhone nur eigene App.
    private static let alle: [Dienst] = [
        Dienst(id: "telegram", name: "Telegram", url: "https://web.telegram.org/k/", farbe: 0x3a82d6, chat: true),
        Dienst(id: "discord", name: "Discord", url: "https://discord.com/", farbe: 0x5865c9, chat: true),
        Dienst(id: "gchat", name: "Google Chat", url: "https://chat.google.com/", farbe: 0x4f8a5b, chat: true),
        Dienst(id: "instagram", name: "Instagram", url: "https://www.instagram.com/", farbe: 0xc4703f, chat: false, regel: "Entdecken bleibt zu. Für Reels gilt eine eigene Regel."),
        Dienst(id: "facebook", name: "Facebook", url: "https://www.facebook.com/", farbe: 0x3a6fc4, chat: false, regel: "Für Reels gilt eine eigene Regel. Chats gehen hier vielleicht nicht."),
        Dienst(id: "x", name: "X", url: "https://x.com/", farbe: 0x26304f, chat: false, regel: "Entdecken bleibt zu"),
        Dienst(id: "threads", name: "Threads", url: "https://www.threads.net/", farbe: 0x3c3a37, chat: false, regel: "Die Suche bleibt zu"),
        Dienst(id: "reddit", name: "Reddit", url: "https://www.reddit.com/", farbe: 0xd0584a, chat: false, regel: "«Beliebt» und «Alle» bleiben zu"),
        Dienst(id: "linkedin", name: "LinkedIn", url: "https://www.linkedin.com/", farbe: 0x2f6a9c, chat: false),
        Dienst(id: "pinterest", name: "Pinterest", url: "https://www.pinterest.com/", farbe: 0xb23a3a, chat: false, regel: "Entdecken bleibt zu"),
        Dienst(id: "bluesky", name: "Bluesky", url: "https://bsky.app/", farbe: 0x3a92d6, chat: false, regel: "Entdecken bleibt zu"),
        Dienst(id: "youtube", name: "YouTube", url: "https://www.youtube.com/", farbe: 0xc8372d, chat: false, regel: "Für Shorts gilt eine eigene Regel"),
        Dienst(id: "tiktok", name: "TikTok", url: "https://www.tiktok.com/", farbe: 0x4a4458, chat: false)]

    /// Nur, was die gemeinsame Liste (dienste.js) kennt
    let dienste: [Dienst]
    @Published private(set) var an: Set<String> = []
    @Published private(set) var fehler = ""
    private var laeuft = false

    private init() {
        let bekannt = Set(Dienste.beliebt().compactMap { $0["k"] as? String })
        dienste = Self.alle.filter { $0.id == "telegram" || bekannt.contains($0.id) }
        laden()
    }

    private func istAn(_ k: String) -> Bool {
        k == "telegram" ? AppStore.shared.settings.messenger.contains(k) : WebApps.ist("w_" + k)
    }
    /// Beim Öffnen der Liste: Stand übernehmen (Abgleich, «Entfernen» in den Werkzeugen)
    func laden() {
        guard !laeuft else { return }
        an = Set(dienste.map(\.id).filter { istAn($0) }); fehler = ""
    }
    func stufe(_ d: Dienst) -> String { Dienste.stufe(d.url) }
    func gesperrt(_ d: Dienst) -> Bool { stufe(d) == "zu" }

    func setzen(_ k: String, _ v: Bool) {
        if v { an.insert(k) } else { an.remove(k) }
        fehler = ""
        if k == "telegram" {
            if v, let f = WebApps.messengerFehler(k) { an.remove(k); fehler = f; return }
            AppStore.shared.messengerSetzen(k, v)
            if v { WebApps.zuletztDazu(k) }
            WebApps.neuAnzeigen()
            if v { Task { await WebApps.messengerSymboleHolen(); objectWillChange.send() } }
        } else if !laeuft {
            laeuft = true
            Task { await nachfuehren(); laeuft = false }
        }
    }
    /// Einer nach dem andern: Das Symbol holen dauert, und zwei zugleich würden sich in der Liste überschreiben.
    private func nachfuehren() async {
        while let d = dienste.first(where: { $0.id != "telegram" && an.contains($0.id) != istAn($0.id) }) {
            guard an.contains(d.id) else { _ = WebApps.weg("w_" + d.id); continue }
            let r = await WebApps.neu(["k": d.id]) as? [String: Any]
            if istAn(d.id) { objectWillChange.send() }   // jetzt ist das echte Logo da
            else { an.remove(d.id); fehler = r?["fehler"] as? String ?? "Das hat nicht geklappt." }
        }
    }
}

/// Die Schalter, in zwei Gruppen
struct DienstListe: View {
    @ObservedObject private var wahl = DienstWahl.shared
    /// In der Einrichtung steht Telegram schon gross darüber
    var ohneTelegram = false

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            gruppe("Chats", wahl.dienste.filter { $0.chat && !(ohneTelegram && $0.id == "telegram") })
            gruppe("Netzwerke", wahl.dienste.filter { !$0.chat })
            if !wahl.fehler.isEmpty { Text(I18n.satz(wahl.fehler)).font(.footnote).foregroundStyle(Theme.bad) }
        }
        .onAppear { wahl.laden() }
    }

    @ViewBuilder private func gruppe(_ titel: LocalizedStringKey, _ l: [DienstWahl.Dienst]) -> some View {
        if !l.isEmpty {
            Text(titel).font(.subheadline.weight(.semibold)).foregroundStyle(Theme.muted)
                .padding(.leading, 4).padding(.top, 10).accessibilityAddTraits(.isHeader)
            VStack(spacing: 0) {
                ForEach(l) { d in
                    if d.id != l.first?.id { Rectangle().fill(Theme.border).frame(height: 0.5).padding(.leading, 63) }
                    DienstZeile(dienst: d).padding(.horizontal, 14).padding(.vertical, 10).frame(minHeight: 58)
                }
            }
            .background(Theme.card)
            .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
            .overlay(RoundedRectangle(cornerRadius: 16, style: .continuous).stroke(Theme.border.opacity(0.7)))
        }
    }
}

struct DienstZeile: View {
    let dienst: DienstWahl.Dienst
    @ObservedObject private var wahl = DienstWahl.shared

    private var text: String {
        switch wahl.stufe(dienst) {
        case "zu": return "Von deiner Vertrauensperson gesperrt"
        case "freigabe": return "Nur mit Freigabe, je 30 Minuten"
        case "schutz": return dienst.regel
        default: return ""
        }
    }
    var body: some View {
        let zu = wahl.gesperrt(dienst)
        Toggle(isOn: Binding(get: { !zu && wahl.an.contains(dienst.id) }, set: { wahl.setzen(dienst.id, $0) })) {
            HStack(spacing: 13) {
                DienstZeichen(dienst: dienst, groesse: 36)
                VStack(alignment: .leading, spacing: 2) {
                    Text(verbatim: dienst.name).font(.body.weight(.semibold)).foregroundStyle(Theme.text)
                    if !text.isEmpty {
                        Text(LocalizedStringKey(text)).font(.footnote).foregroundStyle(Theme.muted).fixedSize(horizontal: false, vertical: true)
                    }
                }
            }
        }
        .tint(Theme.accent)
        .disabled(zu)
    }
}

/// Eigenes Zeichen statt fremder Logos: Das echte Logo holt Lumen erst, wenn der Dienst eingeschaltet ist.
struct DienstZeichen: View {
    let dienst: DienstWahl.Dienst
    let groesse: CGFloat

    var body: some View {
        Group {
            if let i = WebApps.logo(dienst.id) {
                Image(uiImage: i).resizable().scaledToFit().padding(groesse * 0.12).frame(width: groesse, height: groesse).background(Color.white)
            } else {
                Group {
                    if dienst.id == "telegram" { Image(systemName: "paperplane.fill").font(.system(size: groesse * 0.46, weight: .semibold)) }
                    else { Text(verbatim: String(dienst.name.prefix(1))).font(.system(size: groesse * 0.52, weight: .bold)) }
                }
                .foregroundStyle(.white).frame(width: groesse, height: groesse).background(Color(hex: dienst.farbe))
            }
        }
        .clipShape(RoundedRectangle(cornerRadius: groesse * 0.26, style: .continuous))
        .overlay(RoundedRectangle(cornerRadius: groesse * 0.26, style: .continuous).stroke(Theme.border.opacity(0.6)))
        .accessibilityHidden(true)
    }
}

/// WhatsApp hat am iPhone keine brauchbare Webseite: nur zeigen, wohin die Kachel führt
struct WhatsAppZeile: View {
    var body: some View {
        if Messenger.whatsappDa {
            HStack(spacing: 14) {
                Image(systemName: "message.fill").font(.system(size: 18, weight: .semibold)).foregroundStyle(.white)
                    .frame(width: 40, height: 40)
                    .background(Color(hex: 0x5e9a62), in: RoundedRectangle(cornerRadius: 11, style: .continuous))
                    .overlay(alignment: .topTrailing) {
                        Image(systemName: "arrow.up.right").font(.system(size: 9, weight: .bold)).foregroundStyle(Theme.accent)
                            .frame(width: 20, height: 20).background(Theme.card, in: Circle())
                            .overlay(Circle().stroke(Theme.border)).offset(x: 6, y: -6)
                    }
                    .accessibilityHidden(true)
                VStack(alignment: .leading, spacing: 2) {
                    Text(verbatim: "WhatsApp").font(.body.weight(.semibold)).foregroundStyle(Theme.text)
                    Text("Öffnet seine eigene App, dort filtert Lumen nicht").font(.footnote).foregroundStyle(Theme.muted)
                        .fixedSize(horizontal: false, vertical: true)
                }
                Spacer(minLength: 0)
            }
            .card()
            .accessibilityElement(children: .combine)
        }
    }
}

/// «Hinzufügen» auf der Browser-Startseite
struct DiensteSeite: View {
    @EnvironmentObject var nav: Navigation

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 14) {
                Text("Was eingeschaltet ist, steht auf der Browser-Startseite.").foregroundStyle(Theme.muted)
                DienstListe()
                WhatsAppZeile()
                Button { nav.openSeite("webapp-adresse") } label: {
                    Label("Andere Webseite hinzufügen", systemImage: "plus")
                }
                .buttonStyle(LumenButtonStyle(secondary: true))
                Text("Neue Nachrichten melden sich hier nicht von selbst.")
                    .font(.footnote).foregroundStyle(Theme.muted).frame(maxWidth: .infinity)
            }
            .padding(20)
        }
        .background(Theme.bg)
    }
}
