import SwiftUI

// Gestaltung "Warmes Creme" – die gleichen Farben wie in der Mac-App.
extension Color {
    init(hex: UInt32) {
        self.init(red: Double((hex >> 16) & 0xff) / 255,
                  green: Double((hex >> 8) & 0xff) / 255,
                  blue: Double(hex & 0xff) / 255)
    }
}

extension UIColor {
    convenience init(hex: UInt32) {
        self.init(red: CGFloat((hex >> 16) & 0xff) / 255, green: CGFloat((hex >> 8) & 0xff) / 255, blue: CGFloat(hex & 0xff) / 255, alpha: 1)
    }
}

enum Theme {
    /// Grundfarbe wie am Mac (1.75): creme, weiss, dunkel oder system; «dunkel» kommt über den Dunkelmodus
    static var thema = "creme"
    /// iPhone-Stil (20.12., Wunsch der Person): schlicht wie Apples eigene Apps; «lumen» = bisheriger warmer Stil
    static var nativ = true
    private static func dyn(_ creme: UInt32, weiss: UInt32, dunkel: UInt32, ios: UInt32? = nil, iosDunkel: UInt32? = nil) -> Color {
        Color(UIColor { tc in
            if tc.userInterfaceStyle == .dark { return UIColor(hex: Theme.nativ ? (iosDunkel ?? dunkel) : dunkel) }
            if Theme.nativ { return UIColor(hex: ios ?? weiss) }
            return UIColor(hex: Theme.thema == "weiss" ? weiss : creme)
        })
    }
    static let bg = dyn(0xfbf4e8, weiss: 0xffffff, dunkel: 0x1d1c1a, ios: 0xf2f2f7, iosDunkel: 0x000000)
    static let bgLight = dyn(0xfffaf0, weiss: 0xffffff, dunkel: 0x22211e, ios: 0xf2f2f7, iosDunkel: 0x000000)
    static let bgDeep = dyn(0xf4ead9, weiss: 0xf7f7f7, dunkel: 0x191816, ios: 0xf2f2f7, iosDunkel: 0x000000)
    static let card = dyn(0xfffdf9, weiss: 0xffffff, dunkel: 0x272522, ios: 0xffffff, iosDunkel: 0x1c1c1e)
    static let border = dyn(0xeadfcd, weiss: 0xe3e3e3, dunkel: 0x3b3731, ios: 0xc6c6c8, iosDunkel: 0x38383a)
    static let accent = dyn(0xa8781f, weiss: 0xa8781f, dunkel: 0xd9b46a)
    /// Schrift auf goldener Fläche: im Dunkelmodus ist das Gold hell, darum dort dunkle Schrift
    static let aufAccent = dyn(0xffffff, weiss: 0xffffff, dunkel: 0x241c0c)
    static let text = dyn(0x26304f, weiss: 0x111111, dunkel: 0xece6da, ios: 0x000000, iosDunkel: 0xffffff)
    /// Dunkle Knopffläche mit weisser Schrift (Notfall, Hilfe in der Versuchung): bleibt auch im Dunkelmodus dunkel
    static let knopfDunkel = dyn(0x26304f, weiss: 0x111111, dunkel: 0x3b4262, ios: 0x1c1c1e, iosDunkel: 0x3a3a3c)
    /// Notfall: ruhiges Weinrot, gut lesbar in jedem Stil; «Kraft» bei erhöhtem Risiko mit weisser Schrift
    static let notfall = dyn(0x8e2f3c, weiss: 0x8e2f3c, dunkel: 0xf3bcc2, ios: 0x8e2f3c, iosDunkel: 0xf3bcc2)
    static let notfallFlaeche = dyn(0xf7e4e3, weiss: 0xf7e4e3, dunkel: 0x4a2329, ios: 0xf7e4e3, iosDunkel: 0x4a2329)
    static let notfallKraft = Color(hex: 0x8e2f3c)
    /// Browser-Startseite: warmes, ruhiges Licht in jedem hellen Stil
    static let startOben = dyn(0xfdf9f1, weiss: 0xffffff, dunkel: 0x1d1c1a, ios: 0xfdf9f1, iosDunkel: 0x000000)
    static let startUnten = dyn(0xf3e7d0, weiss: 0xf7f3ea, dunkel: 0x191816, ios: 0xf5ead6, iosDunkel: 0x000000)
    static let titel = dyn(0x26304f, weiss: 0x26304f, dunkel: 0xece6da, ios: 0x26304f, iosDunkel: 0xffffff)
    static var startflaeche: LinearGradient { LinearGradient(colors: [startOben, startUnten], startPoint: .top, endPoint: .bottom) }
    static let muted = dyn(0x857a6a, weiss: 0x666666, dunkel: 0xa59b8b, ios: 0x8a8a8e, iosDunkel: 0x8e8e93)
    static let bad = Color(hex: 0xa33b2b)
    static let shadow = Color(red: 0.47, green: 0.35, blue: 0.16)

    static var background: some View {
        RadialGradient(colors: [bgLight, bg, bgDeep], center: UnitPoint(x: 0.5, y: 0.3),
                       startRadius: 0, endRadius: 700)
            .ignoresSafeArea()
    }
}

struct CardModifier: ViewModifier {
    func body(content: Content) -> some View {
        content
            .padding(16)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Theme.card)
            .clipShape(RoundedRectangle(cornerRadius: Theme.nativ ? 12 : 16, style: .continuous))
            .overlay(RoundedRectangle(cornerRadius: Theme.nativ ? 12 : 16, style: .continuous).stroke(Theme.border, lineWidth: Theme.nativ ? 0 : 1))
            .shadow(color: Theme.shadow.opacity(Theme.nativ ? 0 : 0.07), radius: 10, y: 4)
    }
}

extension View {
    func card() -> some View { modifier(CardModifier()) }
}

struct LumenButtonStyle: ButtonStyle {
    var secondary = false
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.body.weight(.semibold))
            .padding(.vertical, 12)
            .padding(.horizontal, 20)
            .frame(maxWidth: .infinity)
            .foregroundStyle(secondary ? Theme.accent : Theme.aufAccent)
            .background(secondary ? Theme.card : Theme.accent)
            .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
            .overlay(RoundedRectangle(cornerRadius: 14, style: .continuous).stroke(Theme.accent, lineWidth: 1))
            .opacity(configuration.isPressed ? 0.75 : 1)
    }
}

struct LumenLogo: View {
    var size: CGFloat = 96
    var body: some View {
        Image("Logo")
            .resizable()
            .scaledToFit()
            .frame(width: size, height: size)
            .shadow(color: Color(red: 0.72, green: 0.53, blue: 0.17).opacity(0.35), radius: 14, y: 8)
    }
}
