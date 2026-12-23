import Foundation
import CoreLocation

/// Wetter und Karte (wie Mac 1.21): Open-Meteo, Ortsname über OpenStreetMap, Standort über CoreLocation.
/// Gespeichert in wetter.json {ort:{name,lat,lon,auto}, daten, t}.
@MainActor
enum Weather {
    private static let file: URL = {
        let u = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
            .appendingPathComponent("Lumen", isDirectory: true)
        try? FileManager.default.createDirectory(at: u, withIntermediateDirectories: true)
        return u.appendingPathComponent("wetter.json")
    }()
    private static var w: [String: Any] = {
        guard let d = try? Data(contentsOf: file), let o = try? JSONSerialization.jsonObject(with: d) as? [String: Any] else { return [:] }
        return o
    }()
    private static let codes: [String: [String]] = {
        guard let d = Web.text("wetter-codes.json").data(using: .utf8),
              let o = try? JSONSerialization.jsonObject(with: d) as? [String: [String]] else { return [:] }
        return o
    }()
    private static var refreshing = false

    private static func save() {
        if let d = try? JSONSerialization.data(withJSONObject: w) { try? d.write(to: file, options: .atomic) }
    }

    /// Gewählter Ort (für die Karte)
    static var place: Any? { w["ort"] }

    static func fetchJSON(_ url: String) async throws -> Any { try await json(url) }

    private static func json(_ url: String) async throws -> Any {
        guard let u = URL(string: url) else { throw URLError(.badURL) }
        var r = URLRequest(url: u)
        r.setValue("Lumen/\(Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "") (iPhone-App)", forHTTPHeaderField: "User-Agent")
        let (data, resp) = try await URLSession.shared.data(for: r)
        guard (resp as? HTTPURLResponse)?.statusCode == 200 else { throw URLError(.badServerResponse) }
        return try JSONSerialization.jsonObject(with: data)
    }

    private static func refresh(force: Bool = false) async {
        guard let ort = w["ort"] as? [String: Any], let lat = ort["lat"] as? NSNumber, let lon = ort["lon"] as? NSNumber, !refreshing else { return }
        let t = (w["t"] as? NSNumber)?.doubleValue ?? 0
        if !force, w["daten"] != nil, Date().timeIntervalSince1970 * 1000 - t < 30 * 60000 { return }
        refreshing = true
        defer { refreshing = false }
        do {
            let d = try await json("https://api.open-meteo.com/v1/forecast?latitude=\(lat)&longitude=\(lon)&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,is_day&hourly=temperature_2m,weather_code,precipitation_probability&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset&timezone=auto&forecast_days=7")
            w["daten"] = d
            w["t"] = Date().timeIntervalSince1970 * 1000
            w.removeValue(forKey: "fehler")
            save()
        } catch { w["fehler"] = error.localizedDescription }
    }

    private static func short() -> [String: Any] {
        guard let ort = w["ort"] as? [String: Any] else { return ["ort": NSNull()] }
        let name = ort["name"] as? String ?? ""
        guard let c = (w["daten"] as? [String: Any])?["current"] as? [String: Any] else { return ["ort": name] }
        let code = (c["weather_code"] as? NSNumber)?.intValue ?? -1
        let k = codes[String(code)] ?? ["", "🌡️"]
        let night = (c["is_day"] as? NSNumber)?.intValue == 0 && code <= 1
        return ["ort": name, "temp": Int(((c["temperature_2m"] as? NSNumber)?.doubleValue ?? 0).rounded()), "text": k[0], "icon": night ? "🌙" : k[1]]
    }

    #if WIDGETS_EIGENE || DEBUG
    /// Fürs Widget: die geladene Vorhersage der nächsten zwei Tage, Stunde für Stunde. Das Widget lädt selbst nichts nach.
    static func fuersWidget() -> WidgetStand.Wetter? {
        guard let ort = w["ort"] as? [String: Any], let d = w["daten"] as? [String: Any], let h = d["hourly"] as? [String: Any], let tg = d["daily"] as? [String: Any],
              let zeiten = h["time"] as? [String], let grad = h["temperature_2m"] as? [Any], let code = h["weather_code"] as? [Any] else { return nil }
        let f = DateFormatter()
        f.locale = Locale(identifier: "en_US_POSIX")
        f.timeZone = TimeZone(secondsFromGMT: (d["utc_offset_seconds"] as? NSNumber)?.intValue ?? 0)   // Ortszeit der Vorhersage
        func zeit(_ s: String?) -> Date? {
            guard let s else { return nil }
            f.dateFormat = s.count == 10 ? "yyyy-MM-dd" : "yyyy-MM-dd'T'HH:mm"
            return f.date(from: s)
        }
        func zahl(_ l: Any?, _ i: Int) -> Int? { ((l as? [Any]).flatMap { $0.indices.contains(i) ? $0[i] as? NSNumber : nil }).map { Int($0.doubleValue.rounded()) } }
        let sonne = zip(tg["sunrise"] as? [String] ?? [], tg["sunset"] as? [String] ?? []).compactMap { a, b in zeit(a).flatMap { x in zeit(b).map { (x, $0) } } }
        let ab = Date().addingTimeInterval(-3600), bis = Date().addingTimeInterval(48 * 3600)
        let stunden = zeiten.indices.compactMap { i -> WidgetStand.Stunde? in
            guard let z = zeit(zeiten[i]), z > ab, z < bis, let g = zahl(grad, i), let c = zahl(code, i) else { return nil }
            let k = codes[String(c)] ?? ["", "🌡️"], nacht = c <= 1 && !sonne.contains { $0.0 <= z && z < $0.1 }
            return .init(zeit: z, grad: g, bild: nacht ? "🌙" : k[1], text: I18n.t(k[0]))
        }
        guard !stunden.isEmpty else { return nil }
        let tage = (tg["time"] as? [String] ?? []).prefix(4).enumerated().compactMap { i, s -> WidgetStand.Tag? in
            guard let z = zeit(s), let a = zahl(tg["temperature_2m_max"], i), let b = zahl(tg["temperature_2m_min"], i) else { return nil }
            return .init(zeit: z, hoch: a, tief: b)
        }
        return .init(ort: ort["name"] as? String ?? "", stunden: stunden, tage: tage)
    }
    #endif

    private static func full() -> [String: Any] {
        ["ort": w["ort"] ?? NSNull(), "daten": w["daten"] ?? NSNull(), "t": w["t"] ?? 0, "codes": codes]
    }

    static func handle(_ cmd: String, _ arg: Any?, page: String) async -> Any? {
        guard page == "wetter.html" || page == "start.html" else { return nil }
        switch cmd {
        case "kurz":
            Task { await refresh() }
            return short()
        case "open":
            Navigation.shared.showWetter = true
            return true
        default: break
        }
        guard page == "wetter.html" else { return nil }
        switch cmd {
        case "get":
            await refresh()
            return full()
        case "suche":
            guard let q = (arg as? String)?.trimmingCharacters(in: .whitespaces), !q.isEmpty,
                  let enc = String(q.prefix(80)).addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed) else { return [Any]() }
            guard let r = try? await json("https://geocoding-api.open-meteo.com/v1/search?count=6&language=de&name=" + enc) as? [String: Any] else { return [Any]() }
            return (r["results"] as? [[String: Any]] ?? []).map { x -> [String: Any] in
                ["name": x["name"] ?? "", "region": [x["admin1"], x["country"]].compactMap { $0 as? String }.joined(separator: ", "),
                 "lat": x["latitude"] ?? 0, "lon": x["longitude"] ?? 0]
            }
        case "setOrt":
            guard let a = arg as? [String: Any], let lat = (a["lat"] as? NSNumber)?.doubleValue, let lon = (a["lon"] as? NSNumber)?.doubleValue,
                  lat.isFinite, lon.isFinite else { return nil }
            var name = String((a["name"] as? String ?? "").prefix(80))
            if name.isEmpty {
                let r = try? await json(String(format: "https://nominatim.openstreetmap.org/reverse?format=json&zoom=10&accept-language=de&lat=%.2f&lon=%.2f", lat, lon)) as? [String: Any]
                let ad = r?["address"] as? [String: Any] ?? [:]
                name = ["city", "town", "village", "municipality", "county"].compactMap { ad[$0] as? String }.first ?? "Mein Standort"
            }
            w["ort"] = ["name": name, "lat": (lat * 1000).rounded() / 1000, "lon": (lon * 1000).rounded() / 1000, "auto": a["auto"] as? Bool ?? false]
            w.removeValue(forKey: "daten")
            w["t"] = 0
            await refresh(force: true)
            save()
            return full()
        case "pos":
            return await Locator.current(still: (arg as? [String: Any])?["still"] as? Bool ?? false)
        default:
            return nil
        }
    }
}

/// Einmalige Standortabfrage für die Wetter-Seite (ersetzt navigator.geolocation).
@MainActor
final class Locator: NSObject, CLLocationManagerDelegate {
    private let manager = CLLocationManager()
    private var done: ((Any) -> Void)?
    private static var current_: Locator?

    /// `still`: nicht um Erlaubnis fragen (Seite öffnet sich gerade), dann Fehler 0 = noch nicht gefragt
    static func current(still: Bool = false) async -> Any {
        let l = Locator()
        if still && l.manager.authorizationStatus == .notDetermined { return ["error": 0] }
        current_ = l
        return await withCheckedContinuation { c in
            l.done = { r in c.resume(returning: r); current_ = nil }
            l.manager.delegate = l
            l.manager.desiredAccuracy = kCLLocationAccuracyKilometer
            switch l.manager.authorizationStatus {
            case .notDetermined: l.manager.requestWhenInUseAuthorization()
            case .denied, .restricted: l.finish(["error": 1])
            default: l.manager.requestLocation()
            }
            Task { @MainActor in
                try? await Task.sleep(nanoseconds: 15_000_000_000)
                l.finish(["error": 3])
            }
        }
    }

    private func finish(_ r: Any) {
        done?(r)
        done = nil
    }

    nonisolated func locationManagerDidChangeAuthorization(_ m: CLLocationManager) {
        Task { @MainActor in
            switch m.authorizationStatus {
            case .authorizedWhenInUse, .authorizedAlways: m.requestLocation()
            case .denied, .restricted: self.finish(["error": 1])
            default: break
            }
        }
    }

    nonisolated func locationManager(_ m: CLLocationManager, didUpdateLocations locs: [CLLocation]) {
        guard let c = locs.last?.coordinate else { return }
        Task { @MainActor in self.finish(["lat": c.latitude, "lon": c.longitude]) }
    }

    nonisolated func locationManager(_ m: CLLocationManager, didFailWithError error: Error) {
        Task { @MainActor in self.finish(["error": 2]) }
    }
}
