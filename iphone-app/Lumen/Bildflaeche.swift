import CoreGraphics

/// Wo auf einem Bildschirmausschnitt ist überhaupt ein Bild? (25.12.) Dieselbe Rechnung wie am Mac, dort steht auch die Erklärung:
/// mac-app/lib/bildflaeche.js. Wer hier etwas ändert, ändert es auch dort.
enum Bildflaeche {
    static let ohneBild = 0.005
    static let wenigBild = 0.12
    private static let feld = 16, gleich = 3

    private static func hautton(_ r: Int, _ g: Int, _ b: Int) -> Bool {
        r > 45 && r > g && g >= b && r - b > 24 && r - b < 170 && Double(g - b) < 0.85 * Double(r - b)
    }

    /// Anteil der Bildfelder (0 bis 1) und die grössten Bilder, höchstens vier
    static func suchen(_ cg: CGImage) -> (anteil: Double, stellen: [CGRect]) {
        let breite = cg.width, hoehe = cg.height, sp = breite / feld, ze = hoehe / feld
        var p = [UInt8](repeating: 0, count: breite * hoehe * 4)
        let gezeichnet = p.withUnsafeMutableBytes { roh -> Bool in
            guard let c = CGContext(data: roh.baseAddress, width: breite, height: hoehe, bitsPerComponent: 8, bytesPerRow: breite * 4,
                                    space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue) else { return false }
            c.draw(cg, in: CGRect(x: 0, y: 0, width: breite, height: hoehe))
            return true
        }
        guard gezeichnet, sp > 0, ze > 0 else { return (1, []) }
        var karte = [UInt8](repeating: 0, count: sp * ze), bild = 0
        p.withUnsafeBufferPointer { p in
            var orte = [Int](repeating: 0, count: 64)
            for fy in 0..<ze { for fx in 0..<sp {
                var i = 0
                for j in stride(from: 0, to: feld, by: 2) { for k in stride(from: 0, to: feld, by: 2) {
                    orte[i] = ((fy * feld + j) * breite + fx * feld + k) * 4; i += 1
                } }
                var meiste = 0, ort = orte[0]
                for k in stride(from: 3, to: 64, by: 7) {
                    let o = orte[k], r = Int(p[o]), g = Int(p[o + 1]), b = Int(p[o + 2])
                    var z = 0
                    for q in orte where abs(Int(p[q]) - r) <= gleich && abs(Int(p[q + 1]) - g) <= gleich && abs(Int(p[q + 2]) - b) <= gleich { z += 1 }
                    if z > meiste { meiste = z; ort = o }
                }
                if Double(meiste) < 0.4 * 64 || hautton(Int(p[ort]), Int(p[ort + 1]), Int(p[ort + 2])) { karte[fy * sp + fx] = 1; bild += 1 }
            } }
        }
        // Zusammenhängende Felder sind ein Bild; Lücken bis zu zwei Feldern gehören dazu
        var gruppen: [(zahl: Int, ort: CGRect)] = [], stapel: [Int] = []
        for s in karte.indices where karte[s] == 1 {
            var x0 = sp, x1 = 0, y0 = ze, y1 = 0, zahl = 0
            karte[s] = 2; stapel.append(s)
            while let f = stapel.popLast() {
                let x = f % sp, y = f / sp
                zahl += 1; x0 = min(x0, x); x1 = max(x1, x); y0 = min(y0, y); y1 = max(y1, y)
                for yy in max(0, y - 3)...min(ze - 1, y + 3) { for xx in max(0, x - 3)...min(sp - 1, x + 3) where karte[yy * sp + xx] == 1 {
                    karte[yy * sp + xx] = 2; stapel.append(yy * sp + xx)
                } }
            }
            let l = max(0, x0 - 1) * feld, o = max(0, y0 - 1) * feld
            gruppen.append((zahl, CGRect(x: l, y: o, width: min(breite, (x1 + 2) * feld) - l, height: min(hoehe, (y1 + 2) * feld) - o)))
        }
        return (Double(bild) / Double(sp * ze), gruppen.sorted { $0.zahl > $1.zahl }.prefix(4).map(\.ort))
    }
}
