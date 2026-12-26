import SwiftUI

// Einrichtungs-Assistent beim ersten Start (wie am Mac).

struct SetupWizard: View {
    @EnvironmentObject var store: AppStore
    @State private var step = 0
    /// Wer geht mit dir? "hier", "fern" oder "niemand"; vpWeiter: die Wahl ist getroffen
    @State private var vpWahl = "hier"
    @State private var vpWeiter = false
    @State private var pvGewaehlt = false
    @ObservedObject private var fern = Fern.shared
    @State private var pin = ""
    @State private var pin2 = ""
    @State private var pinError = ""
    @State private var busy = false
    @State private var vorname = ""
    @State private var pvWahl = Set(Privat.standardWahl)
    // Aussehen mit Live-Vorschau (21.12.)
    @State private var stil = Look.nativ ? "nativ" : "lumen"
    @State private var thema = Look.thema
    @State private var farbe = "gold"
    // Schon ein anderes Gerät? (2.24)
    @State private var abSatz = ""
    @State private var abEigen = false
    @State private var abMsg = ""
    /// iPhone eines Kindes: eigener Weg mit dem QR-Code der Eltern
    @State private var kind = false

    var body: some View {
        ZStack {
            Theme.background
            VStack(spacing: 0) {
                HStack(spacing: 6) {
                    ForEach(1..<5) { i in
                        Capsule().fill(i <= stand ? Theme.accent : Theme.border).frame(height: 4)
                    }
                }
                .opacity(kind || stand == 0 ? 0 : 1)
                .padding(.horizontal, 28)
                .padding(.top, 16)

                ScrollView {
                    VStack(spacing: 20) {
                        if kind { KindEinrichtung(schritt: kindSchritt) { kind = false } } else { switch step {
                        case 0: welcome
                        case 1: geraete
                        case 2: strictness
                        case 3: aussehen
                        case 4: EinrichtChats()
                        case 5: password
                        case 6: privat
                        default: done
                        } }
                    }
                    .frame(maxWidth: 620)   // iPad: angenehme Zeilenlänge
                    .padding(28).frame(maxWidth: .infinity)
                }
                // Lange Liste: «Weiter» bleibt immer sichtbar
                if step == 4 && !kind {
                    Button("Übernehmen") { step = 7 }.buttonStyle(LumenButtonStyle()).padding(.horizontal, 28).padding(.vertical, 10)
                }
            }
        }
        .foregroundStyle(Theme.text)
        #if DEBUG
        .onAppear {
            // Nur für Bildschirmfotos der Bauprüfung: «-LumenVorschau einrichtung2c» springt zu Schritt 2, Variante c
            guard let v = UserDefaults.standard.string(forKey: "LumenVorschau"), v.hasPrefix("einrichtung"), let n = Int(String(v.dropFirst(11).prefix(1))) else { return }
            if n == 8 || n == 9 { Kinder.shared.vorschau(); kindSchritt = n - 7; kind = true; return }   // iPhone eines Kindes: Bildschirmzeit, Info
            if n == 7 { kind = true; return }
            step = v.hasSuffix("k") || v.hasSuffix("l") ? 4 : n == 0 ? 0 : n >= 3 ? n + 2 : n + 1; vorname = "Lukas"
            if v.hasSuffix("b") { stil = "lumen"; store.updateSettings { $0.modus = "kampf" } }
            // Chats: einrichtung2k vor der Wahl, 2l mit Telegram
            if v.hasSuffix("k") || v.hasSuffix("l") { Messenger.vorschau = true; store.updateSettings { $0.messenger = v.hasSuffix("l") ? ["telegram"] : [] } }
            // Vertrauensperson aus der Ferne: einrichtung3 Frage, 3d noch niemanden, 3e Einladung, 3g Antwort da, 3f verbunden, 3h Code setzen, 3i beim nächsten Treffen
            if v.hasSuffix("d") { vpWahl = "niemand"; vpWeiter = true }
            if let art = ["e": "link", "f": "verbunden", "g": "zusage", "h": "code", "i": "spaeter"][String(v.suffix(1))] { vpWahl = "fern"; vpWeiter = true; Fern.shared.vorschau(art) }
            if v.hasSuffix("c") { stil = "lumen"; thema = "dunkel"; farbe = "salbei" }
        }
        #endif
    }

    /// Fortschritt oben, vier Teile (23.12.): Was passt zu dir, Wer geht mit dir, Passwort oder Link, Fertig. Freiwilliges zählt nicht mit.
    private var stand: Int { step == 2 ? 1 : step == 5 ? (vpWeiter || fern.verbunden ? 3 : 2) : step == 7 ? 4 : 0 }

    /// Alles Nötige ist beantwortet. Was nicht eigens gewählt wird, gilt so, wie Lumen es vorschlägt.
    private func fertig() {
        if !pvGewaehlt { Privat.shared.wahl(Array(pvWahl)) }
        step = 7
    }

    @State private var kindSchritt = 0
    @State private var bedingungen = false

    private var welcome: some View {
        VStack(spacing: 18) {
            LumenLogo(size: 110).padding(.top, 30)
            Text("Willkommen bei Lumen").font(.largeTitle.weight(.semibold)).multilineTextAlignment(.center)
            Text("Geschützt surfen, im Licht.").foregroundStyle(Theme.muted)
            VStack(alignment: .leading, spacing: 12) {
                Label("Ein eigener Browser, der Seiten, Bilder, Videos und Texte prüft – ganz auf diesem iPhone.", systemImage: "shield")
                Label("Tagebuch, Bibel und das Wort für jeden Tag, wie am Mac.", systemImage: "book")
                Label("Die Einstellungen schützt ein Passwort, das deine Vertrauensperson festlegt.", systemImage: "lock")
            }
            .card()
            // Gleicher Hinweis wie im Mac-Assistenten (wizard.html)
            VStack(spacing: 6) {
                Text("Mit der Nutzung von Lumen bist du mit den Nutzungsbedingungen einverstanden: Kein Filter ist perfekt, und Lumen ersetzt keine Fachhilfe.")
                    .font(.footnote).foregroundStyle(Theme.muted).multilineTextAlignment(.center)
                Button("Nutzungsbedingungen lesen") { bedingungen = true }.font(.footnote.weight(.semibold)).tint(Theme.accent)
            }
            Button("Einverstanden und einrichten") { step = 2 }.buttonStyle(LumenButtonStyle())
            Button("Mit einem anderen Gerät verbinden") { step = 1 }.buttonStyle(LumenButtonStyle(secondary: true))
            // Vertrauensperson ohne eigenen Schutz: direkt zu «Ich begleite» (eigener Schutz lässt sich dort später einrichten)
            Button("Ich will nur jemanden begleiten") { store.nurBegleiten = true }
                .buttonStyle(LumenButtonStyle(secondary: true))
            Button("iPhone eines Kindes") { kind = true }.buttonStyle(LumenButtonStyle(secondary: true))
        }
        .sheet(isPresented: $bedingungen) {
            NavigationStack {
                PageContainer(model: Navigation.shared.seite("datenschutz"))
                    .background(Theme.bg)
                    .onAppear { Navigation.shared.seite("datenschutz").load("datenschutz.html#nutzung") }
                    .navigationTitle(Text("Nutzungsbedingungen")).navigationBarTitleDisplayMode(.inline)
                    .toolbar { ToolbarItem(placement: .confirmationAction) { Button("Fertig") { bedingungen = false } } }
            }
        }
    }

    /// Schon Lumen auf einem anderen Gerät? Per QR-Code vom Mac oder mit dem Ersatz-Code verbinden
    private var geraete: some View {
        VStack(alignment: .leading, spacing: 16) {
            Image(systemName: "laptopcomputer.and.iphone").font(.system(size: 40, weight: .light)).foregroundStyle(Theme.accent)
            Text("Hast du Lumen schon auf einem anderen Gerät?").font(.title.weight(.semibold))
            Text("Dann holt dieses iPhone deine Inhalte und denselben Schutz dazu. Verschlüsselt über dein eigenes iCloud Drive, ohne Konto und ohne Lumen-Server.")
                .foregroundStyle(Theme.muted)
            schutzWahl(false, "Gleicher Schutz wie auf meinen anderen Geräten (empfohlen)", "Strenger gilt sofort überall. Lockern geht nur mit dem Passwort der Vertrauensperson.")
            schutzWahl(true, "Eigener Schutz auf diesem iPhone", "Inhalte werden abgeglichen, der Schutz nicht. Das lässt sich später auf der Abgleich-Seite ändern.")
            Button(busy ? "Verbinde …" : "QR-Code am Mac scannen") { verbinden(nil) }
                .buttonStyle(LumenButtonStyle()).disabled(busy)
            Text("Am Mac: Einstellungen › Abgleich zwischen Geräten › «iPhone verbinden».").font(.footnote).foregroundStyle(Theme.muted)
            TextField("Oder den Ersatz-Code eingeben", text: $abSatz)
                .textInputAutocapitalization(.characters).autocorrectionDisabled()
                .padding(12).background(Theme.card).clipShape(RoundedRectangle(cornerRadius: 12))
                .overlay(RoundedRectangle(cornerRadius: 12).stroke(Theme.border))
            if !abSatz.isEmpty {
                Button("Mit dem Ersatz-Code verbinden") { verbinden(abSatz) }.buttonStyle(LumenButtonStyle(secondary: true)).disabled(busy)
            }
            if !abMsg.isEmpty { Text(I18n.satz(abMsg)).font(.footnote).foregroundStyle(Theme.bad) }
            Button("Zurück") { step = 0 }.buttonStyle(LumenButtonStyle(secondary: true))
        }
    }

    private func schutzWahl(_ eigen: Bool, _ title: String, _ text: String) -> some View {
        Button { abEigen = eigen } label: {
            HStack(alignment: .top, spacing: 12) {
                Image(systemName: abEigen == eigen ? "largecircle.fill.circle" : "circle").foregroundStyle(Theme.accent)
                VStack(alignment: .leading, spacing: 4) {
                    Text(LocalizedStringKey(title)).font(.headline).foregroundStyle(Theme.text)
                    Text(LocalizedStringKey(text)).font(.footnote).foregroundStyle(Theme.muted).multilineTextAlignment(.leading)
                }
                Spacer(minLength: 0)
            }
            .card()
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(abEigen == eigen ? .isSelected : [])
    }

    /// satz = nil: QR-Code scannen. Der Schutz kommt mit dem ersten Abgleich, die nächsten Schritte zeigen ihn schon an.
    private func verbinden(_ satz: String?) {
        busy = true; abMsg = ""
        Task {
            if abEigen { _ = await Abgleich.handle("bereich", ["name": "schutz", "an": false]) }
            let r = await Abgleich.handle(satz == nil ? "scannen" : "einrichten", satz.map { ["satz": $0, "wiederholung": $0] }) as? [String: Any] ?? [:]
            busy = false
            if r["abbruch"] as? Bool == true { return }
            if r["ok"] as? Bool == true { abSatz = ""; step = 2 }
            else { abMsg = I18n.t(r["error"] as? String ?? "Das hat nicht geklappt.") }
        }
    }

    private var strictness: some View {
        VStack(alignment: .leading, spacing: 18) {
            Text("Was passt zu dir?").font(.title.weight(.semibold))
            Text("Wie heisst du?").font(.headline)
            TextField("Vorname (für die Begrüssung, freiwillig)", text: $vorname)
                .padding(12).background(Theme.card)
                .clipShape(RoundedRectangle(cornerRadius: 12))
                .overlay(RoundedRectangle(cornerRadius: 12).stroke(Theme.border))
                .onChange(of: vorname) { _, v in _ = Look.handle("set", ["name": v], page: "wizard.html") }
            Text("Wofür ist Lumen da?").font(.headline).padding(.top, 6)
            modusWahl("glaube", "Sicher surfen und im Glauben wachsen", "Ohne Tageszähler, Notfall-Knopf, Meilensteine und Plan «Freiheit».")
            modusWahl("kampf", "Frei werden von Pornografie und Unreinheit", "Dazu Tageszähler, Notfall-Knopf, Meilensteine, Plan «Freiheit» und Frühwarnungen.")
            Text("Wie streng?").font(.headline).padding(.top, 6)
            Text("Das lässt sich später mit dem Passwort ändern.").foregroundStyle(Theme.muted)
            Text("Dafür prüft Lumen, was auf einer Webseite sichtbar ist, direkt auf deinem iPhone. Nichts davon wird verschickt.").font(.footnote).foregroundStyle(Theme.muted)
            choice(true, "Streng (empfohlen)", "Blendet auch leicht bekleidete Bilder und anzügliche Texte aus. Unsichere Bilder bleiben verschwommen.")
            choice(false, "Normal", "Blendet eindeutig unanständige Inhalte aus.")
            if store.settings.modus == "kampf" {
                // Vorschlag nach der Antwort oben (21.12.)
                Label("Vorschlag für dich: Streng. Oft beginnt es nicht mit eindeutigen Bildern, sondern mit leicht bekleideten Personen. Streng fängt genau das früh ab.", systemImage: "star")
                    .font(.footnote).foregroundStyle(Theme.text)
                    .padding(12).frame(maxWidth: .infinity, alignment: .leading)
                    .background(RoundedRectangle(cornerRadius: 12).fill(Theme.accent.opacity(0.12)))
            }
            Button("Weiter") { step = 5 }.buttonStyle(LumenButtonStyle())
        }
    }

    /// Stil, Grundfarbe und Akzentfarbe wählen, mit Vorschau daneben (Regel: jede Aussehen-Einstellung mit Live-Vorschau)
    private var aussehen: some View {
        VStack(alignment: .leading, spacing: 16) {
            Text("Wie soll Lumen aussehen?").font(.title.weight(.semibold))
            Text("Die Vorschau zeigt sofort, wie es wirkt. Du kannst es später unter Darstellung ändern.").foregroundStyle(Theme.muted)
            EinrichtVorschau(name: vorname.trimmingCharacters(in: .whitespaces), kampf: store.settings.modus == "kampf", stil: stil, thema: thema, farbe: farbe)
            Picker("Stil", selection: $stil) {
                Text("Wie das iPhone").tag("nativ")
                Text("Warm wie Lumen").tag("lumen")
            }
            .pickerStyle(.segmented)
            Picker("Grundfarbe", selection: $thema) {
                Text("Hell").tag("creme")
                if stil == "lumen" { Text("Weiss").tag("weiss") }
                Text("Dunkel").tag("dunkel")
                Text("Automatisch").tag("system")
            }
            .pickerStyle(.segmented)
            .onChange(of: stil) { _, s in if s == "nativ" && thema == "weiss" { thema = "creme" } }
            HStack(spacing: 10) {
                ForEach([("gold", 0xa8781f), ("salbei", 0x4f7a4a), ("himmelblau", 0x3f6f9f), ("weinrot", 0x8e2f3c)] as [(String, UInt32)], id: \.0) { f, c in
                    Button { farbe = f } label: {
                        Circle().fill(Color(hex: c)).frame(width: 30, height: 30)
                            .overlay(Circle().stroke(Theme.text, lineWidth: farbe == f ? 2.5 : 0).padding(-4))
                    }
                    .buttonStyle(.plain)
                    .accessibilityLabel(Text(LocalizedStringKey(f.prefix(1).uppercased() + f.dropFirst())))
                    .accessibilityAddTraits(farbe == f ? .isSelected : [])
                }
                Spacer()
            }
            .padding(.horizontal, 4)
            Button("Übernehmen") {
                _ = Look.handle("set", ["iphone": stil, "thema": thema, "farbe": farbe], page: "wizard.html")
                step = 7
            }
            .buttonStyle(LumenButtonStyle())
        }
    }

    private func modusWahl(_ value: String, _ title: String, _ text: String) -> some View {
        Button { store.updateSettings { $0.modus = value } } label: {
            HStack(alignment: .top, spacing: 12) {
                Image(systemName: store.settings.modus == value ? "largecircle.fill.circle" : "circle")
                    .foregroundStyle(Theme.accent).font(.title3)
                VStack(alignment: .leading, spacing: 4) {
                    Text(LocalizedStringKey(title)).font(.headline)
                    Text(LocalizedStringKey(text)).font(.subheadline).foregroundStyle(Theme.muted)
                }
                Spacer(minLength: 0)
            }
            .card()
        }
        .buttonStyle(.plain)
    }

    private func choice(_ value: Bool, _ title: String, _ text: String) -> some View {
        Button {
            store.updateSettings { $0.strict = value }
        } label: {
            HStack(alignment: .top, spacing: 12) {
                Image(systemName: store.settings.strict == value ? "largecircle.fill.circle" : "circle")
                    .foregroundStyle(Theme.accent)
                VStack(alignment: .leading, spacing: 4) {
                    Text(LocalizedStringKey(title)).font(.headline).foregroundStyle(Theme.text)
                    Text(LocalizedStringKey(text)).font(.footnote).foregroundStyle(Theme.muted).multilineTextAlignment(.leading)
                }
            }
            .card()
        }
    }

    private var password: some View {
        if fern.verbunden || fern.zusage != nil || (vpWeiter && vpWahl == "fern") { return AnyView(vpAusDerFerne) }
        if !vpWeiter { return AnyView(vertrauensperson) }
        return vpWahl == "niemand" ? AnyView(nochNiemand) : AnyView(passwortFeld)
    }

    /// Wer geht mit dir? Drei Wege: Sie ist hier, sie bekommt einen Link (Fern.swift), oder es gibt noch niemanden.
    private var vertrauensperson: some View {
        VStack(alignment: .leading, spacing: 14) {
            Text("Wer geht mit dir?").font(.title.weight(.semibold))
            Text("Ein Filter allein hält nicht lange. Darum hütet ein Mensch, dem du vertraust, das Passwort und gibt Seiten frei. Dein Tagebuch sieht er nie.")
                .foregroundStyle(Theme.muted)
            vpKarte("hier", "Meine Vertrauensperson ist gerade hier", "Sie wählt gleich das Passwort.")
            vpKarte("fern", "Wir verbinden ihr Handy", "Sie scannt einen Code oder bekommt einen Link, wo immer sie ist.")
            vpKarte("niemand", "Ich habe noch niemanden", "Lumen filtert trotzdem ab heute. Wir helfen dir, jemanden zu finden.")
            // Feste Regel: Ehepartner oder Freund/Freundin nie als Vertrauensperson
            Label("**Wer eignet sich?** Eine Freundin oder ein Freund des gleichen Geschlechts, ein Mentor oder ein Seelsorger. **Nicht dein Ehepartner und nicht dein fester Freund oder deine feste Freundin:** Freigaben und Berichte machen aus Liebe Kontrolle.", systemImage: "person.2")
                .font(.footnote).foregroundStyle(Theme.muted)
                .padding(12).frame(maxWidth: .infinity, alignment: .leading)
                .background(Theme.card).clipShape(RoundedRectangle(cornerRadius: 12))
            Button("Weiter") {
                if vpWahl == "fern" { fern.neu() } else { fern.verwerfen() }
                vpWeiter = true
            }
            .buttonStyle(LumenButtonStyle())
        }
    }

    private func vpKarte(_ value: String, _ title: String, _ text: String) -> some View {
        Button { vpWahl = value } label: {
            HStack(alignment: .top, spacing: 12) {
                Image(systemName: vpWahl == value ? "largecircle.fill.circle" : "circle").foregroundStyle(Theme.accent)
                VStack(alignment: .leading, spacing: 4) {
                    Text(LocalizedStringKey(title)).font(.headline).foregroundStyle(Theme.text).multilineTextAlignment(.leading)
                    Text(LocalizedStringKey(text)).font(.footnote).foregroundStyle(Theme.muted).multilineTextAlignment(.leading)
                }
                Spacer(minLength: 0)
            }
            .card()
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(vpWahl == value ? .isSelected : [])
    }

    /// Ohne Vertrauensperson filtert Lumen, ist aber nicht abgeschlossen. Das sagt die Seite offen. Fern.vpFrage erinnert einmal pro Woche.
    private var nochNiemand: some View {
        let frage = I18n.t("Ich arbeite an etwas, das mir wichtig ist. Würdest du mich dabei begleiten? Du musst nichts können, nur ab und zu nachfragen.")
        return VStack(alignment: .leading, spacing: 16) {
            Text("Du kannst heute schon anfangen").font(.title.weight(.semibold))
            Text("Lumen prüft ab jetzt jede Seite und jedes Bild. Eine Vertrauensperson kannst du jederzeit dazunehmen.").foregroundStyle(Theme.muted)
            Label("**Gut zu wissen:** Bis dahin kannst du den Schutz selbst lockern und Lumen wieder löschen. Richtig fest wird er erst mit einem zweiten Menschen.", systemImage: "info.circle")
                .font(.footnote).padding(12).frame(maxWidth: .infinity, alignment: .leading)
                .background(RoundedRectangle(cornerRadius: 12).fill(Theme.accent.opacity(0.12)))
            Text("Wer könnte es sein?").font(.headline)
            VStack(alignment: .leading, spacing: 12) {
                Text("Ein guter Freund oder eine gute Freundin des gleichen Geschlechts")
                Text("Ein Mentor oder jemand aus deiner Gemeinschaft")
                Text("Ein Priester oder Seelsorger")
            }
            .frame(maxWidth: .infinity, alignment: .leading).card()
            Text("So kannst du fragen").font(.headline)
            Text(verbatim: frage).frame(maxWidth: .infinity, alignment: .leading).card()
            ShareLink(item: frage) { Label("Frage verschicken", systemImage: "square.and.arrow.up") }.buttonStyle(LumenButtonStyle(secondary: true))
            Button("Weiter") { fertig() }.buttonStyle(LumenButtonStyle())
            Button("Zurück") { vpWeiter = false }.font(.callout).tint(Theme.accent).frame(maxWidth: .infinity)
        }
    }

    private var vpAusDerFerne: some View {
        VStack(alignment: .leading, spacing: 18) {
            FernInhalt(knopf: "Weiter") { fertig() }
            if !fern.verbunden {
                Button("Später, weiter einrichten") { fertig() }.font(.callout.weight(.semibold)).tint(Theme.accent).frame(maxWidth: .infinity)
                if fern.zusage == nil { Button("Zurück") { fern.verwerfen(); vpWeiter = false }.font(.callout).tint(Theme.accent).frame(maxWidth: .infinity) }
            }
        }
    }

    private var passwortFeld: some View {
        VStack(alignment: .leading, spacing: 16) {
            Text("Passwort der Vertrauensperson").font(.title.weight(.semibold))
            Text("Gib das iPhone jetzt deiner Vertrauensperson. Sie wählt ein Passwort und behält es für sich. Ohne dieses Passwort lassen sich die Einstellungen nicht mehr ändern.")
                .foregroundStyle(Theme.muted)
            SecureField("Passwort (mind. 6 Zeichen)", text: $pin)
                .textContentType(.newPassword)
                .padding(12).background(Theme.card).clipShape(RoundedRectangle(cornerRadius: 12))
                .overlay(RoundedRectangle(cornerRadius: 12).stroke(Theme.border))
            SecureField("Noch einmal", text: $pin2)
                .textContentType(.newPassword)
                .padding(12).background(Theme.card).clipShape(RoundedRectangle(cornerRadius: 12))
                .overlay(RoundedRectangle(cornerRadius: 12).stroke(Theme.border))
            if !pinError.isEmpty { Text(LocalizedStringKey(pinError)).font(.footnote).foregroundStyle(Theme.bad) }
            Button(busy ? "Speichere …" : "Passwort festlegen") {
                guard pin.count >= 6 else { pinError = "Bitte mindestens 6 Zeichen."; return }
                guard pin == pin2 else { pinError = "Die beiden Eingaben sind verschieden."; return }
                busy = true
                Task {
                    if await store.setPin(pin) { fertig() } else { pinError = "Das hat nicht geklappt." }
                    busy = false
                    pin = ""; pin2 = ""
                }
            }
            .buttonStyle(LumenButtonStyle())
            .disabled(busy)
            Button("Zurück") { pin = ""; pin2 = ""; pinError = ""; vpWeiter = false }.font(.callout).tint(Theme.accent).frame(maxWidth: .infinity).disabled(busy)
        }
    }

    /// Face ID oder Code: selbst wählen, was geschützt ist (wie Touch-ID-Wahl am Mac 2.3)
    private var privat: some View {
        let pv = Privat.shared
        let name = pv.biometrie.isEmpty ? String(localized: "dein Code") : pv.biometrieName
        return VStack(alignment: .leading, spacing: 16) {
            Image(systemName: pv.biometrie == "faceid" ? "faceid" : pv.biometrie.isEmpty ? "lock" : "touchid")
                .font(.system(size: 44, weight: .light)).foregroundStyle(Theme.accent)
            Text("Was soll \(name) schützen?").font(.title.weight(.semibold))
            Text("Diese Bereiche gehen erst mit \(name) auf, damit niemand hineinschaut, wenn du dein iPhone jemandem zeigst. Du kannst das jederzeit ändern.")
                .foregroundStyle(Theme.muted)
            LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], spacing: 10) {
                ForEach(Privat.bereiche, id: \.0) { k, t in
                    let an = pvWahl.contains(k)
                    Button {
                        if an { pvWahl.remove(k) } else { pvWahl.insert(k) }
                    } label: {
                        HStack(spacing: 8) {
                            Image(systemName: an ? "checkmark.circle.fill" : "circle")
                                .foregroundStyle(an ? Theme.accent : Theme.muted)
                            Text(LocalizedStringKey(t)).font(.body.weight(an ? .semibold : .regular))
                                .lineLimit(1).minimumScaleFactor(0.8)
                            Spacer(minLength: 0)
                        }
                        .padding(.horizontal, 14).frame(minHeight: 50)
                        .background(RoundedRectangle(cornerRadius: 14).fill(an ? Theme.accent.opacity(0.14) : Theme.card))
                        .overlay(RoundedRectangle(cornerRadius: 14).stroke(an ? Theme.accent : Theme.border, lineWidth: an ? 1.5 : 1))
                    }
                    .buttonStyle(.plain)
                    .accessibilityAddTraits(an ? .isSelected : [])
                }
            }
            Text("\(pvWahl.count) gewählt").font(.footnote).foregroundStyle(Theme.muted)
            Button("Übernehmen") { pv.wahl(Array(pvWahl)); pvGewaehlt = true; step = 7 }.buttonStyle(LumenButtonStyle())
        }
    }

    private var done: some View {
        VStack(alignment: .leading, spacing: 16) {
            if store.hasPin {
                Text("Fast fertig").font(.title.weight(.semibold))
                Text("Lumen ist eingerichtet. Damit es nicht gelöscht oder mit Safari umgangen werden kann, richtet deine Vertrauensperson noch die Bildschirmzeit des iPhones ein:")
                    .foregroundStyle(Theme.muted)
                VStack(alignment: .leading, spacing: 12) {
                    let code = fern.schritt == .gesetzt   // gerade eben gesetzt
                    if !code { GuideStep(n: 1, text: "**Einstellungen › Bildschirmzeit** mit eigenem Code der Vertrauensperson. Fragt das iPhone nach einem Apple Account, gibt sie ihren eigenen an.") }
                    GuideStep(n: code ? 1 : 2, text: "*Apps löschen* und *Apps installieren*: **Nicht erlauben**.")
                    GuideStep(n: code ? 2 : 3, text: "**Erlaubte Apps**: Safari ausschalten.")
                }
                .card()
                Text("Die ausführliche Anleitung steht in Lumen unter Einstellungen › Ganzes iPhone schützen.")
                    .font(.footnote).foregroundStyle(Theme.muted)
            } else {
                Text("Alles bereit").font(.title.weight(.semibold))
                Text("Lumen filtert ab jetzt.").foregroundStyle(Theme.muted)
            }
            Text("Wenn du magst, gleich noch").font(.headline).padding(.top, 4)
            VStack(spacing: 0) {
                extra("Aussehen", "paintpalette", 3)
                Divider()
                extra("Deine Dienste in Lumen", "bubble.left.and.bubble.right", 4)
                Divider()
                extra("Private Bereiche schützen", "lock", 6)
            }
            .card()
            #if STANDARDBROWSER || DEBUG
            if Standardbrowser.da { StandardbrowserInhalt(kurz: true).card() }
            #endif
            if !Alter.unter18 { hilfMit }
            Button("Lumen starten") {
                store.setupDone = true
                Mitteilungsplan.erlaubnisFragen()
            }
            .buttonStyle(LumenButtonStyle())
        }
    }

    /// Lumen ist neu: um Rückmeldungen bitten. Sendet nichts. Das iPhone eines Kindes richten Eltern auf einem anderen Weg ein und sehen das nicht.
    private var hilfMit: some View {
        HStack(alignment: .top, spacing: 14) {
            Image(systemName: "sunrise").font(.title.weight(.medium)).foregroundStyle(Color(hex: 0xffe08a)).accessibilityHidden(true)
            VStack(alignment: .leading, spacing: 4) {
                Text("Lumen ist neu. Hilf mit!").font(.headline)
                Text("Fehlt dir etwas, oder geht etwas nicht? Sag es uns unter Mehr › «Rückmeldung geben». Wir lesen jede Rückmeldung und wollen Lumen wirklich besser machen. Ab und zu fragen wir dich auch kurz.")
                    .font(.subheadline)
            }
        }
        .foregroundStyle(.white)
        .padding(16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(LinearGradient(colors: [Color(hex: 0x26304f), Color(hex: 0x4b4f78), Color(hex: 0x8a5a58)], startPoint: .topLeading, endPoint: .bottomTrailing), in: RoundedRectangle(cornerRadius: 18))
        .accessibilityElement(children: .combine)
    }

    /// Freiwilliger Teil: öffnen, wählen, zurück auf die letzte Seite
    private func extra(_ title: LocalizedStringKey, _ bild: String, _ ziel: Int) -> some View {
        Button { step = ziel } label: {
            HStack(spacing: 12) {
                Image(systemName: bild).foregroundStyle(Theme.accent).frame(width: 26)
                Text(title).foregroundStyle(Theme.text)
                Spacer(minLength: 0)
                Image(systemName: "chevron.right").font(.footnote.weight(.semibold)).foregroundStyle(Theme.muted)
            }
            .frame(minHeight: 46).contentShape(Rectangle())
        }
        .buttonStyle(.plain)
    }
}
