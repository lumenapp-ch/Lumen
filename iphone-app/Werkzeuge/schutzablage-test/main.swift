// Prüft SchutzAblage.swift auf einem Mac (läuft in iphone-build.yml)
import Foundation

var fehler = 0
func pruefe(_ ok: Bool, _ was: String) { print(ok ? "ok     " : "FEHLER ", was); if !ok { fehler += 1 } }
func d(_ s: String) -> Data { Data(s.utf8) }
let leer = SchutzStand()
let gut = SchutzStand(einstellungen: d("streng"), sperre: d("pin"), eingerichtet: true)

pruefe(SchutzAblage.massgebend(ablage: gut, datei: SchutzStand(einstellungen: d("locker"), sperre: d("andere"), eingerichtet: true), mitPasswort: true) == gut, "veränderte Dateien gelten nicht")
pruefe(SchutzAblage.massgebend(ablage: gut, datei: leer, mitPasswort: true) == gut, "fehlende Dateien heben den Schutz nicht auf")
pruefe(SchutzAblage.massgebend(ablage: leer, datei: gut, mitPasswort: false) == gut, "erstes Update und neues iPhone übernehmen die Dateien")
pruefe(SchutzAblage.massgebend(ablage: SchutzStand(einstellungen: d("streng"), sperre: d("ohne"), eingerichtet: true), datei: leer, mitPasswort: false) == leer, "ohne Passwort beginnt eine Neuinstallation frisch")
pruefe(SchutzAblage.massgebend(ablage: leer, datei: leer, mitPasswort: false) == leer, "erster Start")

func lies(_ n: String) -> String? { if case .daten(let x) = SchutzAblage.lesen(n) { return String(decoding: x, as: UTF8.self) }; return nil }
SchutzAblage.loeschen("test")
if case .fehlt = SchutzAblage.lesen("test") { pruefe(true, "fehlt erkannt") } else { pruefe(false, "fehlt erkannt") }
pruefe(SchutzAblage.schreiben(d("eins"), "test") && lies("test") == "eins", "schreiben und lesen")
pruefe(SchutzAblage.schreiben(d("zwei"), "test") && lies("test") == "zwei", "überschreiben")
SchutzAblage.loeschen("test")
pruefe(lies("test") == nil, "löschen")
exit(fehler == 0 ? 0 : 1)
