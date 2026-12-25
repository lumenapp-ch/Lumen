import Foundation
import CryptoKit
import LocalAuthentication
import UIKit
import SwiftUI

/// «Ich begleite»: der Lumen Begleiter in der App (Seite begleiten.html aus mac-app/ui, gleicher Code wie die Web-App).
/// Gegenstück zu ipcMain 'begleiten' in mac-app/main.js.
/// - Getrennt vom eigenen Schutz: eigene Datei (begleiten.json, nur auf diesem iPhone, nicht im iCloud-Backup, nicht im Abgleich).
/// - Immer hinter Face ID / eigenem Code / Code des iPhones (Privat, Bereich "begleiten"), sonst verlangt die Seite eine eigene PIN.
/// - Keine Selbstfreigabe: Der eigene Freigabe-Schlüssel (RemoteCode) ist hier nur als Kennung bekannt und wird abgelehnt.
@MainActor
enum Begleiten {
    private static let file: URL = {
        let u = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("Lumen", isDirectory: true)
        try? FileManager.default.createDirectory(at: u, withIntermediateDirectories: true)
        return u.appendingPathComponent("begleiten.json")
    }()

    /// Kann die App den Bereich selbst sperren? (Face ID, eigener Code oder Code des iPhones)
    static var sperreMoeglich: Bool {
        if Privat.shared.hatCode { return true }
        var e: NSError?
        return LAContext().canEvaluatePolicy(.deviceOwnerAuthentication, error: &e)
    }

    #if DEBUG
    static var vorschau = false
    #endif

    /// Anfrage (#a=) oder Einladung zum Begleiten (#v=) aus einer Nachricht (lumenapp://begleiten#…), die Seite holt sie nach dem Entsperren ab
    private static var link: String?
    static func oeffnen(_ url: URL) {
        guard url.scheme == "lumenapp", url.host == "begleiten", !Kinder.shared.aktiv, let f = url.fragment,
              f.range(of: "^[av]=[A-Za-z0-9_-]{8,4000}$", options: .regularExpression) != nil else { return }
        link = "#" + f
        if AppStore.shared.setupDone { Navigation.shared.openSeite("begleiten") }
        else if AppStore.shared.nurBegleiten { Navigation.shared.seite("begleiten").load("begleiten.html") }
    }

    static func handle(_ cmd: String, _ arg: Any?, page: String) async -> Any? {
        guard page == "begleiten.html", !Privat.shared.gesperrt("begleiten") else { return nil }
        switch cmd {
        case "laden":
            return (try? String(contentsOf: file, encoding: .utf8)) ?? NSNull()
        case "speichern":
            guard let s = arg as? String, s.utf8.count < 2_000_000, let d = s.data(using: .utf8),
                  var o = (try? JSONSerialization.jsonObject(with: d)) as? [String: Any], let personen = o["personen"] as? [[String: Any]] else { return false }
            // Der eigene Schlüssel wird nie gespeichert, auch nicht an der Oberfläche vorbei
            if let eigen = RemoteCode.kennung() {
                o["personen"] = personen.filter { p in
                    guard let k = p["key"] as? String, !k.isEmpty else { return true }
                    return RemoteCode.kennung(SymmetricKey(data: RemoteCode.vonBase32(k))) != eigen
                }
            }
            guard let out = try? JSONSerialization.data(withJSONObject: o) else { return false }
            do {
                try out.write(to: file, options: [.atomic, .completeFileProtection])
                var u = file; var rv = URLResourceValues(); rv.isExcludedFromBackup = true; try? u.setResourceValues(rv)
                return true
            } catch { return false }
        case "gesichert":
            #if DEBUG
            if vorschau { return true }   // Bilder für den App Store: Der Simulator hat keinen Code
            #endif
            return Privat.shared.geschuetzt("begleiten")
        case "kennungen":
            return [RemoteCode.kennung(), Fern.shared.offen?.i].compactMap { $0 }   // dazu der eigene offene Link: nicht selbst annehmen
        case "eigeneAnfrage":
            return false   // Am iPhone stellt Lumen keine Anfragen (kein Anfrage-Kasten auf der Sperrseite)
        case "extern":
            guard let s = arg as? String, let url = URL(string: s) else { return false }
            if url.scheme == "mailto" || url.scheme == "sms" { _ = await UIApplication.shared.open(url); return true }
            if url.host == "wa.me" {   // direkt in WhatsApp; ohne WhatsApp im geschützten Browser
                if await UIApplication.shared.open(url, options: [.universalLinksOnly: true]) { return true }
                Navigation.shared.closePages(); Navigation.shared.openInBrowser(url: url); return true
            }
            let hilfeSeite = ["help.netflix.com", "help.disneyplus.com", "support.apple.com", "support.google.com", "support.spotify.com"].contains(url.host ?? "") || s.hasPrefix("https://www.primevideo.com/help?")   // Anleitungen «Filme und Serien», «Musik und Geräte» und Altersfreigabe
            if url.host == "lumenapp-ch.github.io" || (url.scheme == "https" && hilfeSeite) { Navigation.shared.closePages(); Navigation.shared.openInBrowser(url: url); return true }
            return false
        case "link":
            defer { link = nil }
            return link ?? NSNull()
        case "qr":
            return await QRScanner.scannen() ?? NSNull()
        case "nurBegleiten":
            return !AppStore.shared.setupDone && AppStore.shared.nurBegleiten
        case "schutzEinrichten":
            guard !AppStore.shared.setupDone else { return false }
            AppStore.shared.nurBegleiten = false   // zeigt die Einrichtung
            return true
        default:
            return nil
        }
    }
}

/// Start ohne eigenen Schutz: «Ich will nur jemanden begleiten» (Einrichtung, erster Schritt)
struct NurBegleitenView: View {
    @EnvironmentObject var nav: Navigation
    var body: some View {
        PrivatTor(bereich: "begleiten", seite: nav.seite("begleiten")) { PageContainer(model: nav.seite("begleiten")) }
            .background(Theme.background.ignoresSafeArea())
    }
}
