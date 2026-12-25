import SwiftUI

// Einstellungen: geschützt mit dem Passwort der Vertrauensperson (wie am Mac).

struct SettingsView: View {
    @EnvironmentObject var store: AppStore
    @State private var now = Date()
    private let timer = Timer.publish(every: 5, on: .main, in: .common).autoconnect()
    /// Als ganze Seite im Stapel eines Reiters (ohne eigenen Stapel)
    var eingebettet = false

    var body: some View {
        Group {
            if eingebettet { inhalt } else { NavigationStack { inhalt } }
        }
        .onReceive(timer) { now = $0 }   // sperrt nach 5 Minuten von selbst wieder
        .id(store.isUnlocked)
    }

    private var inhalt: some View {
            Group {
                if store.isUnlocked { SettingsForm() } else { PinGate() }
            }
            .navigationTitle("Einstellungen")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: eingebettet ? .topBarTrailing : .topBarLeading) {
                    Button { Navigation.shared.showStatus = true } label: { Label("Status", systemImage: "checkmark.shield") }
                }
                ToolbarItem(placement: .topBarTrailing) {
                    Button { Navigation.shared.showHelp = true } label: { Label("Hilfe", systemImage: "questionmark.circle") }
                }
            }
    }
}

struct PinGate: View {
    @EnvironmentObject var store: AppStore
    @State private var pin = ""
    @State private var wrong = false
    @State private var busy = false
    @State private var vergessen = false
    @State private var code = ""
    @State private var neu = ""
    @State private var neu2 = ""
    @State private var resetMsg = ""
    private var kind: Bool { Kinder.shared.aktiv }

    var body: some View {
        ZStack {
            Theme.background
            VStack(spacing: 18) {
                LumenLogo(size: 72)
                Text("Die Einstellungen sind geschützt")
                    .font(.title3.weight(.semibold)).foregroundStyle(Theme.text)
                Text(kind ? "Bitte deine Eltern, den Code aus ihrem Lumen einzugeben." : "Bitte deine Vertrauensperson, das Lumen-Passwort einzugeben.")
                    .multilineTextAlignment(.center).foregroundStyle(Theme.muted)
                SecureField(kind ? "Eltern-Code" : "Passwort", text: $pin)
                    .keyboardType(kind ? .numberPad : .default)
                    .textContentType(.oneTimeCode)
                    .padding(12)
                    .background(Theme.card)
                    .clipShape(RoundedRectangle(cornerRadius: 12))
                    .overlay(RoundedRectangle(cornerRadius: 12).stroke(wrong ? Theme.bad : Theme.border))
                    .onSubmit(check)
                if wrong { if let bis = store.pinWartenBis { Text(verbatim: store.wartenText(bis)).font(.footnote).foregroundStyle(Theme.bad) } else { Text(kind ? "Der Code stimmt nicht." : "Das Passwort stimmt nicht.").font(.footnote).foregroundStyle(Theme.bad) } }
                Button(busy ? "Prüfe …" : "Entsperren", action: check)
                    .buttonStyle(LumenButtonStyle())
                    .disabled(pin.isEmpty || busy)
                if kind { KindScanKnopf().font(.footnote.weight(.semibold)).foregroundStyle(Theme.accent) }
                if RemoteCode.isSetUp && !kind {
                    Button("Passwort vergessen?") { vergessen.toggle() }
                        .font(.footnote.weight(.semibold)).foregroundStyle(Theme.accent)
                }
                if vergessen {
                    VStack(spacing: 10) {
                        Text("Die Vertrauensperson öffnet ihren Begleiter und gibt den aktuellen Code ein. Danach wählt sie ein neues Passwort.")
                            .font(.footnote).multilineTextAlignment(.center).foregroundStyle(Theme.muted)
                        TextField("Code aus dem Begleiter", text: $code).keyboardType(.numberPad).textContentType(.oneTimeCode)
                            .padding(12).background(Theme.card).clipShape(RoundedRectangle(cornerRadius: 12))
                        SecureField("Neues Passwort (mind. 6 Zeichen)", text: $neu)
                            .padding(12).background(Theme.card).clipShape(RoundedRectangle(cornerRadius: 12))
                        SecureField("Neues Passwort wiederholen", text: $neu2)
                            .padding(12).background(Theme.card).clipShape(RoundedRectangle(cornerRadius: 12))
                        if !resetMsg.isEmpty { Text(I18n.satz(resetMsg)).font(.footnote).foregroundStyle(Theme.bad) }
                        Button(busy ? "Prüfe …" : "Neues Passwort setzen", action: reset)
                            .buttonStyle(LumenButtonStyle())
                            .disabled(code.isEmpty || neu.isEmpty || busy)
                    }
                }
                Spacer()
                StatsLine()
            }
            .padding(28)
        }
    }

    private func check() {
        guard !pin.isEmpty, !busy else { return }
        busy = true
        Task {
            wrong = !(await store.unlock(pin))
            pin = ""
            busy = false
        }
    }

    private func reset() {
        guard !busy else { return }
        guard neu.count >= 6 else { resetMsg = "Mindestens 6 Zeichen."; return }
        guard neu == neu2 else { resetMsg = "Die beiden Eingaben sind verschieden."; return }
        busy = true
        Task {
            let ok = await store.resetPin(code: code, pin: neu)
            resetMsg = ok ? "" : (store.pinWartenBis.map { store.wartenText($0) } ?? String(localized: "Der Code stimmt nicht. Bitte einen frischen Code aus dem Begleiter nehmen."))
            code = ""; neu = ""; neu2 = ""
            busy = false
        }
    }
}

struct StatsLine: View {
    @EnvironmentObject var store: AppStore
    var body: some View {
        Text("Bisher ausgeblendet: \(store.stats.pages) Seiten, \(store.stats.images) Bilder")
            .font(.footnote).foregroundStyle(Theme.muted)
    }
}

struct SettingsForm: View {
    @EnvironmentObject var store: AppStore
    @State private var allow = ""
    @State private var block = ""
    @State private var focusSites = ""
    @State private var email = ""

    private static let hm: DateFormatter = {
        let f = DateFormatter()
        f.locale = Locale(identifier: "en_US_POSIX")
        f.dateFormat = "HH:mm"
        return f
    }()
    private func timeBinding(_ key: WritableKeyPath<FilterSettings, String>) -> Binding<Date> {
        Binding(get: { Self.hm.date(from: store.settings[keyPath: key]) ?? Self.hm.date(from: "21:30")! },
                set: { d in store.updateSettings { $0[keyPath: key] = Self.hm.string(from: d) } })
    }
    @State private var newPin = ""
    @State private var newPin2 = ""
    @State private var pinMsg = ""
    @State private var kindFrage = false

    private func binding(_ key: WritableKeyPath<FilterSettings, Bool>) -> Binding<Bool> {
        Binding(get: { store.settings[keyPath: key] },
                set: { v in store.updateSettings { $0[keyPath: key] = v } })
    }

    @ViewBuilder private var section0: some View {
    Section {
        Toggle("Schutz eingeschaltet", isOn: binding(\.enabled))
        Picker("Strenge", selection: binding(\.strict)) {
            Text("Streng (empfohlen)").tag(true)
            Text("Normal").tag(false)
        }
        .grosseSchriftAuswahl()
    } footer: { Text("Streng blendet auch leicht bekleidete Bilder und anzügliche Texte aus.") }

    }

    @ViewBuilder private var section1: some View {
    Section("Seiten") {
        Toggle("Sperrliste (rund 45 000 Seiten)", isOn: binding(\.blockDomains))
        Toggle("Erweiterte Sperrliste (rund 900 000)", isOn: binding(\.blockExtended))
        Toggle("Stichwörter in Adressen", isOn: binding(\.blockKeywords))
        Toggle("Sichere Suche (Google, Bing, DuckDuckGo)", isOn: binding(\.safeSearch))
    }

    }

    @ViewBuilder private var section2: some View {
    Section {
        Toggle("Bilder prüfen", isOn: binding(\.imageFilter))
        Toggle("Sichtbaren Bereich zusätzlich prüfen", isOn: binding(\.bildschirmPruefung))
        Toggle("Videos prüfen", isOn: binding(\.videoFilter))
        Toggle(isOn: binding(\.youtubeRuhig)) {
            VStack(alignment: .leading, spacing: 2) {
                Text("YouTube in Ruhe")
                Text("Keine Empfehlungen auf der Startseite und neben dem Video, Shorts nur nach ihrer eigenen Regel, kein automatisches nächstes Video, keine Kommentare. Suche, Abos und das Video selbst bleiben.")
                    .font(.caption).foregroundStyle(Theme.muted)
            }
        }
        Toggle(isOn: binding(\.shopMode)) {
            VStack(alignment: .leading, spacing: 2) {
                Text("Einkaufen in Kleidergeschäften")
                Text("Erkennt Online-Shops und lässt dort Produktfotos und Begriffe wie «Unterwäsche» zu, damit du normal einkaufen kannst. Fotos mit Models in Unterwäsche bleiben verwischt, Eindeutiges bleibt gesperrt. In schwierigen Zeiten und in der Abendruhe gilt wieder die volle Strenge.")
                    .font(.caption).foregroundStyle(Theme.muted)
            }
        }
        Toggle("Texte prüfen", isOn: binding(\.textFilter))
        Toggle("Video-, Musik- und Archiv-Downloads sperren", isOn: binding(\.blockMediaDownloads))
    } header: { Text("Inhalte") } footer: {
        Text("Die Prüfung läuft ganz auf diesem iPhone. Sachliche Seiten zu Glauben, Aufklärung, Gesundheit oder Hilfe bleiben offen.")
    }

    }

    @ViewBuilder private var section3: some View {
    Section {
        TextEditor(text: $allow).frame(minHeight: 70).font(.footnote.monospaced())
        Button("Immer erlaubte Seiten speichern") {
            store.updateSettings { $0.allowlist = allow.split(whereSeparator: \.isNewline).map(String.init) }
            allow = store.settings.allowlist.joined(separator: "\n")
        }
    } header: { Text("Immer erlaubt (eine Adresse pro Zeile)") } footer: {
        Text("Auf diesen Seiten ist der Filter ganz aus. Nur für Seiten, denen du völlig vertraust.")
    }

    }

    @ViewBuilder private var section4: some View {
    Section {
        Toggle("Atempause", isOn: binding(\.focusGuard))
        if store.settings.focusGuard {
            Picker("Ab dem wievielten Öffnen am Tag?", selection: Binding(get: { store.settings.atemAb },
                                                                        set: { v in store.updateSettings { $0.atemAb = v } })) {
                Text("ab dem 2. Mal").tag(2)
                Text("ab dem 3. Mal").tag(3)
                Text("ab dem 5. Mal").tag(5)
            }
            AtemVorschau(ab: store.settings.atemAb)
            atemGruppe("YouTube", "youtube")
            atemGruppe("Instagram, Facebook, TikTok und andere", "sozial")
            atemGruppe("Nachrichten und Sport", "news")
            atemGruppe("Shopping", "shopping")
        }
        Stepper(store.settings.focusLongMinutes == 0 ? "Kurze Frage nach langem Surfen: aus" : "Kurze Frage nach \(store.settings.focusLongMinutes) Min., nie mitten in einem Video",
                value: Binding(get: { store.settings.focusLongMinutes },
                               set: { v in store.updateSettings { $0.focusLongMinutes = v } }), in: 0...180, step: 15)
        TextEditor(text: $focusSites).frame(minHeight: 60).font(.footnote.monospaced())
        Button("Weitere Seiten mit Atempause speichern") {
            store.updateSettings { $0.focusSites = focusSites.split(whereSeparator: \.isNewline).map(String.init) }
            focusSites = store.settings.focusSites.joined(separator: "\n")
        }
    } header: { Text("Atempause") } footer: {
        Text("Beim ersten und zweiten Öffnen am Tag passiert nichts. Danach atmest du zuerst zehn Sekunden durch und entscheidest neu. Kein Video wird unterbrochen. Gilt für Seiten im Lumen-Browser.")
    }

    }
    private func atemGruppe(_ titel: LocalizedStringKey, _ id: String) -> some View {
        Toggle(titel, isOn: Binding(get: { store.settings.atemSeiten.contains(id) },
                                    set: { an in store.updateSettings { s in s.atemSeiten.removeAll { $0 == id }; if an { s.atemSeiten.append(id) } } }))
    }

    @ViewBuilder private var section5: some View {
    Section {
        Toggle("Abendruhe", isOn: Binding(get: { !store.settings.eveningFrom.isEmpty },
                                          set: { on in store.updateSettings { $0.eveningFrom = on ? "21:30" : "" } }))
        if !store.settings.eveningFrom.isEmpty {
            DatePicker("Ab", selection: timeBinding(\.eveningFrom), displayedComponents: .hourAndMinute)
            DatePicker("Bis", selection: timeBinding(\.eveningTo), displayedComponents: .hourAndMinute)
        }
    } header: { Text("Abendruhe") } footer: {
        Text("In dieser Zeit sind nur noch Tagebuch, Bibel und kirchliche Seiten offen.")
    }

    }

    @ViewBuilder private var section6: some View {
    Section {
        Toggle(isOn: binding(\.versuchePause)) {
            VStack(alignment: .leading, spacing: 2) {
                Text("Pause nach mehreren Versuchen")
                Text("Wer innert 15 Minuten mehrmals nach Pornografie sucht, sieht zuerst eine Vorwarnung. Beim nächsten Versuch macht Lumen von selbst 12 Minuten Pause, wie mit dem Notfall-Knopf.").font(.footnote).foregroundStyle(Theme.muted)
            }
        }
        Toggle("Schwierige Zeiten lernen", isOn: binding(\.riskLearning))
        let slots = Risk.describe(Risk.profile())
        if store.settings.riskLearning {
            if slots.isEmpty { Text("Noch keine wiederkehrenden Zeiten erkannt.").font(.footnote).foregroundStyle(Theme.muted) }
            ForEach(slots, id: \.self) { Text($0).font(.footnote) }
        }
    } header: { Text("Frühwarnung") } footer: {
        Text("Lumen merkt sich, wann Notfälle und Rückfälle oft vorkommen, warnt 20 Minuten vorher und ist in dieser Zeit strenger.")
    }

    }

    @ViewBuilder private var section7: some View {
    Section {
        TextField("E-Mail der Vertrauensperson", text: $email)
            .keyboardType(.emailAddress).textInputAutocapitalization(.never).autocorrectionDisabled()
            .onSubmit { store.updateSettings { $0.reportEmail = email }; email = store.settings.reportEmail }
        Picker("Wochentag", selection: Binding(get: { store.settings.reportDay },
                                               set: { v in store.updateSettings { $0.reportDay = v } })) {
            ForEach(0..<7, id: \.self) { i in Text(["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"][i]).tag(i) }
        }
        .grosseSchriftAuswahl()
        Text(Report.text(Report.week())).font(.footnote).foregroundStyle(Theme.muted)
        Button("E-Mail jetzt vorbereiten") {
            store.updateSettings { $0.reportEmail = email }
            email = store.settings.reportEmail
            Report.send()
        }
        .disabled(email.isEmpty)
    } header: { Text("Wochenbericht") } footer: {
        Text("Nur Zahlen, das Tagebuch bleibt privat. Am gewählten Tag ab 9 Uhr bereitet Lumen die E-Mail vor; du musst sie nur noch abschicken.")
    }

    }

    @ViewBuilder private var section8: some View {
    Section("Immer gesperrt (eine Adresse pro Zeile)") {
        TextEditor(text: $block).frame(minHeight: 70).font(.footnote.monospaced())
        Button("Gesperrte Seiten speichern") {
            store.updateSettings { $0.blocklist = block.split(whereSeparator: \.isNewline).map(String.init) }
            block = store.settings.blocklist.joined(separator: "\n")
        }
    }

    }

    @ViewBuilder private var section9: some View {
    Section {
        SecureField("Neues Passwort (mind. 6 Zeichen)", text: $newPin)
        SecureField("Noch einmal", text: $newPin2)
        Button("Passwort ändern") {
            guard newPin.count >= 6 else { pinMsg = "Mindestens 6 Zeichen."; return }
            guard newPin == newPin2 else { pinMsg = "Die beiden Eingaben sind verschieden."; return }
            Task {
                pinMsg = await store.setPin(newPin) ? "Passwort geändert." : "Nicht möglich."
                newPin = ""; newPin2 = ""
            }
        }
        if !pinMsg.isEmpty { Text(LocalizedStringKey(pinMsg)).font(.footnote).foregroundStyle(Theme.accent) }
    } header: { Text("Passwort der Vertrauensperson") }

    }

    @ViewBuilder private var section10: some View {
    Section {
        #if FAMILY_CONTROLS || DEBUG
        // Im App Store erst, wenn Apple die Family-Controls-Erlaubnis erteilt hat (release.yml setzt FAMILY_CONTROLS)
        NavigationLink("Apps sperren und Inhalte ab 18") { AppsView() }
        #endif
        NavigationLink("Ganzes iPhone schützen") { PhoneProtectionGuide() }
        NavigationLink("Warnung vor heiklen Bildern") { BilderWarnungGuide() }
        if AppStore.shared.settings.modus != "glaube" { NavigationLink("Hilfe mit einem Tipp") { DurchatmenGuide() } }
        NavigationLink("Sperrliste für Safari") { SafariGuide() }
        if !Kinder.shared.aktiv {
            Toggle(isOn: binding(\.zuhauseSchutz)) {
                VStack(alignment: .leading, spacing: 2) {
                    Text("Schutz fürs ganze Zuhause")
                    Text("Zeigt unter «Mehr» die Seite «Zuhause schützen»: So richtet ihr einen Filter im WLAN ein, auch für Fernseher, Konsolen und Gäste.")
                        .font(.caption).foregroundStyle(Theme.muted)
                }
            }
            if store.settings.zuhauseSchutz { Button("Zuhause schützen öffnen") { Navigation.shared.openSeite("zuhause") } }
        }
    } header: { Text("Mehr Schutz") }

    }

    @ViewBuilder private var section11: some View {
    Section {
        Button("Einstellungen wieder sperren") { store.lockNow() }
            .foregroundStyle(Theme.bad)
    } footer: { StatsLine() }
    }

    /// iPhone eines Kindes: nur, was die Eltern brauchen
    @ViewBuilder private var kindForm: some View {
        KindEinstellungen()
        section8
        section10
        section11
    }

    @ViewBuilder private var form: some View {
            #if DEBUG
            if UserDefaults.standard.string(forKey: "LumenVorschau") == "kurzvideos" { KurzvideosSection() }
            #endif
            section0
            ModusSection()
            section1
            KurzvideosSection()
            SchutzregelnSection()
            MessengerSection()
            section2
            section3
            section4
            section5
            section6
            section7
            section8
            section9
            section10
            if store.hasPin { RemoteCodeSection(); MeldungSection() }
            FernSection()
            Section {
                Button("QR-Code der Eltern scannen …") { kindFrage = true }
            } header: { Text("iPhone eines Kindes") } footer: { Text("Macht aus diesem iPhone das iPhone eines Kindes, mit Schutz nach Alter und Freigaben der Eltern.") }
            section11
    }

    var body: some View {
        Form {
            if Kinder.shared.aktiv { kindForm } else { form }
        }
        .sheet(isPresented: $kindFrage) { KindUmstellen() }
        .scrollContentBackground(.hidden)
        .background(Theme.bg)
        .onAppear {
            allow = store.settings.allowlist.joined(separator: "\n")
            block = store.settings.blocklist.joined(separator: "\n")
            focusSites = store.settings.focusSites.joined(separator: "\n")
            email = store.settings.reportEmail
        }
    }
}

struct GuideStep: View {
    let n: Int
    let text: String
    var body: some View {
        HStack(alignment: .top, spacing: 12) {
            Text("\(n)")
                .font(.footnote.weight(.bold))
                .frame(width: 26, height: 26)
                .background(Theme.accent.opacity(0.15))
                .foregroundStyle(Theme.accent)
                .clipShape(Circle())
            Text(LocalizedStringKey(text)).foregroundStyle(Theme.text)
        }
    }
}

/// Apple erlaubt es keiner App, sich selbst gegen Löschen zu schützen. Das geht nur mit der
/// Bildschirmzeit des iPhones – einmal eingerichtet von der Vertrauensperson.
struct PhoneProtectionGuide: View {
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                Text("Damit Lumen nicht gelöscht oder umgangen werden kann, richtet deine Vertrauensperson einmal die Bildschirmzeit ein. Den Code dafür kennt nur sie.")
                    .foregroundStyle(Theme.muted)
                GuideStep(n: 1, text: "**Einstellungen › Bildschirmzeit** öffnen und einschalten.")
                GuideStep(n: 2, text: "**Bildschirmzeit-Code verwenden** – die Vertrauensperson wählt den Code.")
                GuideStep(n: 3, text: "**Beschränkungen › Käufe im iTunes & App Store**: *Apps löschen* und *Apps installieren* auf **Nicht erlauben**.")
                GuideStep(n: 4, text: "**Beschränkungen › Erlaubte Apps**: **Safari** ausschalten. So ist Lumen der einzige Browser.")
                GuideStep(n: 5, text: "**Beschränkungen › Inhaltsbeschränkungen › Webinhalt**: *Websites für Erwachsene beschränken*.")
                GuideStep(n: 6, text: "**Beschränkungen › Inhaltsbeschränkungen**: Filme, TV-Sendungen und Apps nach Wunsch beschränken; *Explizite Sprache* bei Musik ausschalten.")
                GuideStep(n: 7, text: "**Beschränkungen › Änderungen erlauben**: *Code-Änderungen* und *Accountänderungen* auf **Nicht erlauben**. So lässt sich weder der Code noch die Apple-ID umgehen.")
                // «Apps sperren» gibt es nur mit Apples Family-Controls-Erlaubnis; ohne sie darf die Anleitung nicht darauf verweisen (Regel 2.5.19)
                #if FAMILY_CONTROLS || DEBUG
                GuideStep(n: 8, text: "In Lumen unter **Apps sperren und Inhalte ab 18** den Bildschirmzeit-Zugriff erlauben.")
                GuideStep(n: 9, text: "Unter **App-Limits** kannst du Zeitlimits für einzelne Apps setzen.")
                #else
                GuideStep(n: 8, text: "Unter **App-Limits** kannst du Zeitlimits für einzelne Apps setzen.")
                #endif
                #if FAMILY_CONTROLS || DEBUG
                Text("Hinweis: Bis auf Schritt 8 macht man das in den iPhone-Einstellungen, nicht in Lumen.")
                    .font(.footnote).foregroundStyle(Theme.muted)
                #else
                Text("Hinweis: Diese Schritte macht man in den iPhone-Einstellungen, nicht in Lumen. Apple lässt App-Sperren und den Löschschutz nur so zu.")
                    .font(.footnote).foregroundStyle(Theme.muted)
                #endif
                #if FAMILY_CONTROLS || DEBUG
                Text("Ehrlich: Wer den Bildschirmzeit-Code kennt, kann alles wieder ändern. Darum kennt ihn nur die Vertrauensperson. Wird der Zugriff für Lumen trotzdem ausgeschaltet, zeigt Lumen das deutlich an, zählt es im Wochenbericht und meldet es der Vertrauensperson, wenn sie ihr Handy verbunden hat.")
                    .font(.footnote).foregroundStyle(Theme.muted)
                #else
                Text("Ehrlich: Wer den Bildschirmzeit-Code kennt, kann alles wieder ändern. Darum kennt ihn nur die Vertrauensperson.")
                    .font(.footnote).foregroundStyle(Theme.muted)
                #endif
            }
            .padding(20)
        }
        .background(Theme.bg)
        .navigationTitle("Ganzes iPhone schützen")
        .navigationBarTitleDisplayMode(.inline)
    }
}

/// Apples eigene Prüfung für Nachrichten, AirDrop und FaceTime: Dort kann Lumen nichts prüfen (support.apple.com/105071)
struct BilderWarnungGuide: View {
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                Text("Lumen prüft Bilder nur im eigenen Browser. Für Apples Nachrichten, AirDrop und Videonachrichten in FaceTime hat das iPhone eine eigene Warnung: Sie verdeckt anstössige Bilder und Videos, bevor du sie siehst.")
                    .foregroundStyle(Theme.muted)
                GuideStep(n: 1, text: "**Einstellungen › Datenschutz & Sicherheit** öffnen.")
                GuideStep(n: 2, text: "Ganz nach unten zu **Warnung vor sensiblen Inhalten**.")
                GuideStep(n: 3, text: "Den Schalter einschalten. Bei den Apps darunter alle eingeschaltet lassen.")
                Text("Das iPhone prüft die Bilder selbst, Apple bekommt sie nicht zu sehen.")
                    .font(.footnote).foregroundStyle(Theme.muted)
                Text("Ehrlich: Du kannst ein verdecktes Bild trotzdem öffnen und die Warnung wieder ausschalten. Sie schützt vor Überraschungen, sie ist keine Sperre. In WhatsApp und den meisten anderen Apps wirkt sie nicht.")
                    .font(.footnote).foregroundStyle(Theme.muted)
            }
            .padding(20)
        }
        .background(Theme.bg)
        .navigationTitle("Warnung vor heiklen Bildern")
        .navigationBarTitleDisplayMode(.inline)
    }
}

struct DurchatmenGuide: View {
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                Text("Mit «Durchatmen» bist du vom Sperrbildschirm aus mit einem Tipp bei der Hilfe von Lumen. Der Knopf macht dasselbe wie der Notfall-Knopf: 12 Minuten Pause für den Browser. Von aussen sieht man nur das Wort «Durchatmen».")
                    .foregroundStyle(Theme.muted)
                Text("Auf dem Sperrbildschirm").font(.headline)
                GuideStep(n: 1, text: "Den Sperrbildschirm lange gedrückt halten, dann **Anpassen**.")
                GuideStep(n: 2, text: "Auf das Feld unter der Uhr tippen und **Lumen › Durchatmen** wählen.")
                if #available(iOS 18.0, *) {
                    Text("Im Kontrollzentrum").font(.headline)
                    GuideStep(n: 1, text: "Kontrollzentrum öffnen und oben links auf das **Plus** tippen.")
                    GuideStep(n: 2, text: "**Steuerelement hinzufügen**, nach «Durchatmen» suchen und antippen.")
                    Text("Denselben Knopf kannst du unten auf den Sperrbildschirm legen, anstelle von Taschenlampe oder Kamera. Hat dein iPhone eine Aktionstaste, geht es auch dort: **Einstellungen › Aktionstaste › Steuerelement**.")
                        .font(.footnote).foregroundStyle(Theme.muted)
                }
            }
            .padding(20)
        }
        .background(Theme.bg)
        .navigationTitle("Hilfe mit einem Tipp")
        .navigationBarTitleDisplayMode(.inline)
    }
}

struct SafariGuide: View {
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                Text("Lumen bringt die Sperrliste auch für Safari mit, falls Safari nicht ganz ausgeschaltet ist.")
                    .foregroundStyle(Theme.muted)
                GuideStep(n: 1, text: "**Einstellungen › Apps › Safari › Erweiterungen** öffnen (bei älteren iPhones: *Einstellungen › Safari › Inhaltsblocker*).")
                GuideStep(n: 2, text: "**Lumen-Sperrliste** einschalten.")
                Text("Safari prüft damit die Adressen, aber nicht Bilder, Videos und Texte. Das kann nur der Lumen-Browser.")
                    .font(.footnote).foregroundStyle(Theme.muted)
            }
            .padding(20)
        }
        .background(Theme.bg)
        .navigationTitle("Sperrliste für Safari")
        .navigationBarTitleDisplayMode(.inline)
    }
}


// Wie am Mac: Ausrichtung (Glaube oder Kampf), Schutzregeln je Dienst, Messenger im Browser.
struct ModusSection: View {
    @EnvironmentObject var store: AppStore
    var body: some View {
        Section {
            Picker("Wofür Lumen da ist", selection: Binding(get: { store.settings.modus },
                                                         set: { v in store.updateSettings { $0.modus = v }; Navigation.shared.neuLaden() })) {
                Text("Sicher surfen und im Glauben wachsen").tag("glaube")
                Text("Kampf gegen Pornografie und Unreinheit").tag("kampf")
            }
            .pickerStyle(.inline)
            .labelsHidden()
        } header: { Text("Wofür Lumen da ist") } footer: {
            Text(LocalizedStringKey(store.settings.modus == "glaube"
                 ? "Ohne Tageszähler, Notfall-Knopf, Meilensteine, Plan «Freiheit» und Frühwarnungen."
                 : "Mit Tageszähler, Notfall-Knopf, Meilensteinen, Plan «Freiheit», Frühwarnungen und Rückfall-Zahlen im Wochenbericht."))
        }
    }
}

/// Reels und Shorts: eine Regel für Instagram, Facebook und YouTube, mit Zeit je Freigabe (Wunsch der Person, 24.12.)
struct KurzvideosSection: View {
    @EnvironmentObject var store: AppStore
    private var regel: String { Dienste.kurzImmerZu ? "zu" : store.settings.dienstRegeln["kurzvideos"] ?? "zeit" }
    private func zeit(_ name: String, _ feld: WritableKeyPath<FilterSettings, Int>) -> some View {
        Picker(selection: Binding(get: { store.settings[keyPath: feld] }, set: { v in store.updateSettings { $0[keyPath: feld] = v } })) {
            ForEach([5, 10, 15, 20, 30, 45, 60], id: \.self) { Text("\($0) Minuten").tag($0) }
        } label: { Text(verbatim: name) }
        .grosseSchriftAuswahl()
    }
    var body: some View {
        Section {
            Picker("Reels und Shorts", selection: Binding(get: { regel }, set: { v in store.updateSettings { $0.dienstRegeln["kurzvideos"] = (v == "zeit" ? nil : v) } })) {
                Text("Offen, mit Zeitlimit").tag("zeit")
                Text("Offen, ohne Zeitlimit").tag("offen")
                Text("Nur mit Freigabe").tag("freigabe")
                Text("Gesperrt").tag("zu")
            }
            .grosseSchriftAuswahl()
            .disabled(Dienste.kurzImmerZu)
            if regel == "freigabe" || regel == "zeit" {
                Text(regel == "zeit" ? LocalizedStringKey("Zeit pro Tag") : LocalizedStringKey("Zeit pro Freigabe")).font(.subheadline).foregroundStyle(.secondary)
                zeit("Instagram", \.kurzInstagram)
                zeit("Facebook", \.kurzFacebook)
                zeit("YouTube", \.kurzYoutube)
            }
        } header: { Text("Reels und Shorts") } footer: {
            VStack(alignment: .leading, spacing: 6) {
                Text("Am besten begrenzt lassen: Der Filter arbeitet nicht zu 100 Prozent, einzelne heikle Videos können durchrutschen.")
                if regel == "freigabe" || regel == "zeit" { Text("Tipp: Lieber kurz halten, zum Beispiel 15 Minuten. Bei Kurzvideos kommt immer gleich das nächste, so vergeht schnell mehr Zeit, als man wollte.") }
                if Alter.unter18 { Text("Für Minderjährige bleiben sie gesperrt.") }
            }
        }
    }
}

struct SchutzregelnSection: View {
    @EnvironmentObject var store: AppStore
    private let dienste: [[String: Any]] = Dienste.liste().filter { $0["id"] as? String != "kurzvideos" }
    private static let stufen: [(String, String)] = [("offen", "Offen"), ("schutz", "Mit Schutzregeln"), ("freigabe", "Nur mit Freigabe"), ("zu", "Gesperrt")]
    private func binding(_ d: [String: Any]) -> Binding<String> {
        let id = d["id"] as? String ?? "", std = d["stufe"] as? String ?? "offen"
        return Binding(get: { store.settings.dienstRegeln[id] ?? std },
                       set: { v in store.updateSettings { $0.dienstRegeln[id] = (v == std ? nil : v) } })
    }
    var body: some View {
        Section {
            ForEach(dienste.indices, id: \.self) { i in
                let d = dienste[i]
                Picker(selection: binding(d)) {
                    ForEach(Self.stufen.filter { $0.0 != "schutz" || (d["schutz"] as? Bool ?? false) }, id: \.0) { Text(I18n.satz($0.1)).tag($0.0) }
                } label: {
                    VStack(alignment: .leading, spacing: 2) {
                        Text(d["name"] as? String ?? "")
                        Text(d["host"] as? String ?? "").font(.caption).foregroundStyle(Theme.muted)
                    }
                }
                .grosseSchriftAuswahl()
            }
        } header: { Text("Schutzregeln") } footer: {
            Text("Gilt überall im Lumen-Browser. «Nur mit Freigabe» öffnet den Dienst mit Passwort oder Code der Vertrauensperson, jeweils für 30 Minuten, Filme und Serien für 3 Stunden.")
        }
    }
}

struct MessengerSection: View {
    @EnvironmentObject var store: AppStore
    var body: some View {
        Section {
            ForEach(DienstWahl.shared.dienste) { DienstZeile(dienst: $0) }
            Toggle(isOn: Binding(get: { store.settings.messengerPruefen || Alter.unter18 }, set: { v in store.updateSettings { $0.messengerPruefen = v } })) {
                VStack(alignment: .leading, spacing: 2) {
                    Text("Bilder und Videos erst nach der Prüfung zeigen")
                    Text("Normalerweise erscheinen Fotos, Videos und Status in WhatsApp, Telegram, Threema und Messenger sofort, und Lumen verdeckt nur Eindeutiges. Eingeschaltet gilt auch dort die volle Strenge: Alles bleibt unscharf, bis es geprüft ist.").font(.caption).foregroundStyle(Theme.muted)
                    #if ALTERSABFRAGE
                    if Alter.unter18 { Text("Für Minderjährige ist das immer eingeschaltet.").font(.caption).foregroundStyle(Theme.muted) }
                    #endif
                }
            }
            .disabled(Alter.unter18)
        } header: { Text("Chats und Netzwerke") } footer: {
            #if FAMILY_CONTROLS || DEBUG
            Text("WhatsApp, Threema und Zoom haben am iPhone keine brauchbare Webversion. In ihren Apps kann Lumen nichts filtern. Ihre Apps lassen sich unter «Apps sperren» sperren.")
            #else
            Text("WhatsApp, Threema und Zoom haben am iPhone keine brauchbare Webversion. In ihren Apps kann Lumen nichts filtern. Ihre Apps sperrt die Vertrauensperson in der Bildschirmzeit des iPhones.")
            #endif
        }
    }
}

/// Bei sehr grosser Schrift passt eine Auswahl nicht mehr neben ihren Titel: dann die Möglichkeiten als Liste darunter zeigen.
private struct GrosseSchriftAuswahl: ViewModifier {
    @Environment(\.dynamicTypeSize) private var groesse
    func body(content: Content) -> some View {
        if groesse.isAccessibilitySize { content.pickerStyle(.inline) } else { content }
    }
}
extension View {
    func grosseSchriftAuswahl() -> some View { modifier(GrosseSchriftAuswahl()) }
}

/// Kleine Vorschau neben der Einstellung: was beim wievielten Öffnen passiert
private struct AtemVorschau: View {
    let ab: Int
    @State private var gross = false
    @Environment(\.accessibilityReduceMotion) private var ruhig
    var body: some View {
        HStack(spacing: 14) {
            ForEach(1...max(2, ab), id: \.self) { n in
                ZStack {
                    Circle().fill(n == ab ? Theme.accent.opacity(0.45) : Color.clear).overlay(Circle().stroke(Theme.accent.opacity(0.6)))
                        .scaleEffect(n == ab && gross ? 1.15 : 0.9)
                    Text(verbatim: "\(n)").font(.footnote.bold())
                }.frame(width: 28, height: 28)
            }
            Text("10 Sekunden atmen").font(.footnote).foregroundStyle(Theme.muted)
        }
        .padding(.vertical, 4)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text("Vorschau"))
        .onAppear { if !ruhig { withAnimation(.easeInOut(duration: 2.5).repeatForever(autoreverses: true)) { gross = true } } }
    }
}
