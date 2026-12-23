import SwiftUI

// Live-Vorschau in der Einrichtung (21.12., Wunsch: «beim Einrichten direkt sehen, wie das dann aussieht»).
// Ein kleines iPhone (am iPad ein kleines iPad mit Seitenleiste) mit der Lumen-Startseite, das Name, Wofür, Stil, Grundfarbe und Akzentfarbe sofort zeigt.
// Feste Farben (nicht Theme.*), weil die Wahl erst nach «Weiter» gilt.
struct EinrichtVorschau: View {
    var name: String
    var kampf: Bool
    var stil: String      // "nativ" oder "lumen"
    var thema: String     // creme, weiss, dunkel, system
    var farbe: String     // gold, salbei, himmelblau, weinrot, kirchenjahr
    var hervor: String = ""   // "gruss", "modus" oder "" (ganzes Bild)
    @Environment(\.colorScheme) private var system

    private var dunkel: Bool { thema == "dunkel" || (thema == "system" && system == .dark) }
    private var nativ: Bool { stil != "lumen" }
    private var bg: Color { Color(hex: dunkel ? (nativ ? 0x000000 : 0x1d1c1a) : nativ ? 0xf2f2f7 : thema == "weiss" ? 0xffffff : 0xfbf4e8) }
    private var card: Color { Color(hex: dunkel ? (nativ ? 0x1c1c1e : 0x272522) : nativ || thema == "weiss" ? 0xffffff : 0xfffdf9) }
    private var ink: Color { Color(hex: dunkel ? (nativ ? 0xffffff : 0xece6da) : nativ ? 0x000000 : thema == "weiss" ? 0x111111 : 0x26304f) }
    private var mute: Color { Color(hex: dunkel ? 0x8e8e93 : nativ ? 0x8a8a8e : 0x857a6a) }
    private var line: Color { Color(hex: dunkel ? 0x38383a : nativ ? 0xe5e5ea : 0xeadfcd) }
    private var acc: Color {
        let hell: [String: UInt32] = ["gold": 0xa8781f, "salbei": 0x4f7a4a, "himmelblau": 0x3f6f9f, "weinrot": 0x8e2f3c, "kirchenjahr": 0x6b4a8c]
        let dkl: [String: UInt32] = ["gold": 0xd9b46a, "salbei": 0x94b88a, "himmelblau": 0x8fb0d2, "weinrot": 0xc98a93, "kirchenjahr": 0xb89acb]
        return Color(hex: (dunkel ? dkl : hell)[farbe] ?? 0xa8781f)
    }
    private var gruss: String {
        let h = Calendar.current.component(.hour, from: Date())
        let g = h < 11 ? String(localized: "Guten Morgen") : h < 18 ? String(localized: "Guten Tag") : String(localized: "Guten Abend")
        return name.isEmpty ? g : "\(g), \(name)"
    }

    var body: some View {
        VStack(spacing: 8) {
            Text("So sieht dein Lumen aus").font(.caption.weight(.bold)).textCase(.uppercase).foregroundStyle(Theme.accent)
            telefon
                .frame(width: Geraet.iPad ? 290 : 190, height: Geraet.iPad ? 380 : 370)
                .animation(.easeInOut(duration: 0.3), value: "\(name)\(kampf)\(stil)\(thema)\(farbe)")
        }
        .frame(maxWidth: .infinity)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text("Vorschau der Startseite"))
    }

    private var telefon: some View {
        ZStack(alignment: .top) {
            RoundedRectangle(cornerRadius: Geraet.iPad ? 22 : 30, style: .continuous).fill(Color(hex: 0x1c1c1e))
            HStack(spacing: 0) {
            if Geraet.iPad { leiste }
            VStack(alignment: .leading, spacing: 7) {
                HStack {
                    Text("9:41").font(.system(size: 8, weight: .semibold))
                    Spacer()
                    if !Geraet.iPad {
                        Capsule().fill(.black).frame(width: 46, height: 13)
                        Spacer()
                    }
                    Image(systemName: "battery.75").font(.system(size: 8))
                }
                .foregroundStyle(ink).padding(.bottom, 2)
                HStack(spacing: 6) {
                    LumenLogo(size: 20)
                    VStack(alignment: .leading, spacing: 0) {
                        Text(gruss).font(nativ ? .system(size: 11, weight: .bold) : .system(size: 11, weight: .semibold, design: .serif))
                            .lineLimit(1).minimumScaleFactor(0.7)
                        Text(Date(), format: .dateTime.weekday(.wide).day().month(.wide)).font(.system(size: 6.5)).foregroundStyle(mute)
                    }
                }
                .padding(3).overlay(hl("gruss"))
                VStack(spacing: 5) {
                    if kampf {
                        Text("Hilfe im Moment der Versuchung").font(.system(size: 6.5, weight: .semibold)).foregroundStyle(Color(hex: dunkel ? 0xf3bcc2 : 0x8e2f3c))
                            .frame(maxWidth: .infinity).padding(.vertical, 5)
                            .background(Capsule().fill(Color(hex: dunkel ? 0x4a2329 : 0xf7e4e3)))
                            .transition(.scale.combined(with: .opacity))
                    }
                    RoundedRectangle(cornerRadius: 6).fill(nativ ? line.opacity(0.7) : card).frame(height: 15)
                        .overlay(Text("Im Web suchen").font(.system(size: 6.5)).foregroundStyle(mute).padding(.leading, 6), alignment: .leading)
                        .overlay(RoundedRectangle(cornerRadius: 6).stroke(nativ ? Color.clear : acc.opacity(0.6)))
                }
                .padding(2).overlay(hl("modus"))
                karte {
                    HStack(spacing: 3) { Circle().fill(acc).frame(width: 4, height: 4); Text("Heute").font(.system(size: 6)).foregroundStyle(mute) }
                    Text("Tagesheiliger").font(nativ ? .system(size: 10, weight: .bold) : .system(size: 10, weight: .semibold, design: .serif))
                    balken(0.95); balken(0.9); balken(0.6)
                    HStack { Spacer(); Text("Heute lesen →").font(.system(size: 6.5, weight: .semibold)).foregroundStyle(acc) }
                }
                karte {
                    Text("DEIN TAG").font(.system(size: 5.5, weight: .bold)).foregroundStyle(acc)
                    if kampf {
                        HStack(spacing: 5) {
                            ZStack { Circle().stroke(acc, lineWidth: 2); Text("1").font(.system(size: 7, weight: .bold)) }.frame(width: 16, height: 16)
                            VStack(alignment: .leading, spacing: 0) {
                                Text("TAG 1").font(.system(size: 5, weight: .bold)).foregroundStyle(acc)
                                Text("Frei seit heute").font(.system(size: 7.5, weight: .semibold))
                            }
                        }
                        .transition(.opacity)
                    } else {
                        balken(0.8); balken(0.5)
                    }
                }
                .overlay(hl("modus"))
                Spacer(minLength: 0)
                if !Geraet.iPad {
                    HStack { symbole }
                        .padding(.vertical, 6)
                        .background(Capsule().fill(card).shadow(color: .black.opacity(0.08), radius: 4, y: 1))
                }
            }
            .padding(.horizontal, Geraet.iPad ? 16 : 10).padding(.top, 8).padding(.bottom, 8)
            }
            .foregroundStyle(ink)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
            .background(bg)
            .clipShape(RoundedRectangle(cornerRadius: Geraet.iPad ? 17 : 25, style: .continuous))
            .padding(5)
        }
        .shadow(color: .black.opacity(0.18), radius: 14, y: 8)
    }

    private var symbole: some View {
        ForEach(["globe", "sun.horizon", "graduationcap", "square.grid.2x2"], id: \.self) { s in
            Image(systemName: s).font(.system(size: 9)).foregroundStyle(s == "sun.horizon" ? acc : ink)
                .frame(maxWidth: .infinity).frame(height: Geraet.iPad ? 20 : nil)
        }
    }
    /// Seitenleiste am iPad
    private var leiste: some View {
        VStack(spacing: 2) { symbole; Spacer(minLength: 0) }
            .padding(.top, 26).frame(width: 28).background(card)
            .overlay(alignment: .trailing) { Rectangle().fill(line).frame(width: 0.5) }
    }

    private func karte<C: View>(@ViewBuilder _ c: () -> C) -> some View {
        VStack(alignment: .leading, spacing: 4, content: c)
            .padding(8).frame(maxWidth: .infinity, alignment: .leading)
            .background(RoundedRectangle(cornerRadius: nativ ? 9 : 11, style: .continuous).fill(card))
            .overlay(RoundedRectangle(cornerRadius: nativ ? 9 : 11, style: .continuous).stroke(nativ ? Color.clear : line))
    }
    private func balken(_ w: CGFloat) -> some View {
        GeometryReader { g in Capsule().fill(line).frame(width: g.size.width * w, height: 3.5) }.frame(height: 3.5)
    }
    @ViewBuilder private func hl(_ teil: String) -> some View {
        if hervor == teil { RoundedRectangle(cornerRadius: 9).stroke(acc, lineWidth: 1.5) }
    }
}
