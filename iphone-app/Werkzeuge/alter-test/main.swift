// Prüft das Urteil der Altersabfrage (Altersabfrage.swift, ohne ALTERSABFRAGE gebaut): Apples Altersspanne → unter 18, ab 18 oder keine Aussage
func pruefe(_ was: String, _ ist: Bool?, _ soll: Bool?) { precondition(ist == soll, "\(was): \(String(describing: ist)) statt \(String(describing: soll))") }
pruefe("unter 13", Alter.urteil(von: nil, bis: 12), true)
pruefe("13 bis 15", Alter.urteil(von: 13, bis: 15), true)
pruefe("16 bis 17", Alter.urteil(von: 16, bis: 17), true)
pruefe("mit einziger Grenze 18", Alter.urteil(von: nil, bis: 17), true)
pruefe("ab 18", Alter.urteil(von: 18, bis: nil), false)
pruefe("ab 21", Alter.urteil(von: 21, bis: nil), false)
pruefe("ohne Angabe", Alter.urteil(von: nil, bis: nil), nil)
pruefe("nur untere Grenze unter 18", Alter.urteil(von: 13, bis: nil), nil)
precondition(!Alter.unter18 && Alter.versteckt.isEmpty, "ohne ALTERSABFRAGE darf nichts eingeschränkt sein")
print("ok: Altersabfrage")
