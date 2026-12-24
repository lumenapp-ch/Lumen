// Prüft WebPush.swift auf einem Mac (läuft in iphone-build.yml). Die Werte stimmen mit mac-app/lib/meldung.js überein
// (mac-app/test/meldung-iphone-test.js), es sind keine echten Schlüssel.
import CryptoKit
import Foundation

var fehler = 0
func pruefe(_ ok: Bool, _ was: String) { print(ok ? "ok     " : "FEHLER ", was); if !ok { fehler += 1 } }
let freigabe = Data(repeating: 7, count: 20)
let link = "kAvNxuq7gMRmPi_7MvyjGkhfZ08hgcMoTcAYbm7H_vULe_Y5EWxyEajWFt2-QRdkDY6279dGmZhY9T0hGZDOfbGcf2j-Gs9Wi4spNnOOwaUihmICHsUty4bfcUp3LR8jS8Sp8_c08m7Nv_WnQsYbsWnKG2QIkBBe-eqoqE-ZZLzoz8Df_b-qWCk5SsbrFnwoAAmkVWxhuheqyghXA08AfScKh5dG_qXukGirRPkHl0XcHljn9Yw3Ra6HmIci_nDhJBWkaC-dQk9V2Nv5a1vYHk0ItyThAGSLE4EnVCfdldDrslePdfTfo18hQG6ntFgN-DfNok2IGoTC79ZDgJvWvmU-fx5ldf5hQvW4EFZ1giqeaRYgxgRoabaVUPmLcT-vbSiVqK7u9_QIEULub5LJgYRdnuzKs9UAeRRyWAT0lDk8oUfALqmhLkjFT5ejnwLoomu4OAq3Xt1Wh0AqD8QHk7MUkgYKYNBswXoEq7n6Ug"

// RFC 8291, Anhang A
let eigen = try! P256.KeyAgreement.PrivateKey(rawRepresentation: WebPush.vonB64url("yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw")!)
let norm = WebPush.verschluesseln(Data("When I grow up, I want to be a watermelon".utf8), p256dh: "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4", auth: "BTBZMqHH6r4Tts7J_aSIgg", salt: WebPush.vonB64url("DGv6ra1nlYgDCS1FRnbzlw")!, eigen: eigen)
pruefe(norm.map(WebPush.b64url) == "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN", "Verschlüsselung entspricht RFC 8291")

let abo = WebPush.aboAusLink(link, freigabe)
pruefe(abo?.e == "https://web.push.apple.com/Beispiel" && abo?.g == "Handy von Paul", "Link aus der Mac-App und dem Begleiter wird gelesen")
pruefe(WebPush.aboAusLink(link, Data(repeating: 8, count: 20)) == nil, "Link mit fremdem Schlüssel gilt nicht")
pruefe(WebPush.aboAusLink(String(link.dropLast(2)) + "AA", freigabe) == nil, "veränderter Link gilt nicht")

if let a = abo, let k = WebPush.vapid(a.e, pub: a.vp, priv: a.vd) {
    let t = k.dropFirst("vapid t=".count).components(separatedBy: ", k=")[0].components(separatedBy: ".")
    let pub = try! P256.Signing.PublicKey(x963Representation: WebPush.vonB64url(a.vp)!)
    let sig = try! P256.Signing.ECDSASignature(rawRepresentation: WebPush.vonB64url(t[2])!)
    pruefe(pub.isValidSignature(sig, for: Data((t[0] + "." + t[1]).utf8)), "VAPID-Unterschrift ist gültig")
    let o = try! JSONSerialization.jsonObject(with: WebPush.vonB64url(t[1])!) as! [String: Any]
    pruefe(o["aud"] as? String == "https://web.push.apple.com" && o["sub"] as? String == "mailto:kontakt.lumen@icloud.com", "VAPID-Angaben")
} else { pruefe(false, "VAPID") }

for (e, ok) in [("https://web.push.apple.com/a", true), ("https://fcm.googleapis.com/a", true), ("https://updates.push.services.mozilla.com/a", true), ("https://evil.example/a", false),
                ("http://web.push.apple.com/a", false), ("https://web.push.apple.com:8443/a", false), ("https://push.apple.com.evil.example/a", false), ("https://x.fcm.googleapis.com/a", false)] {
    pruefe(WebPush.dienstErlaubt(e) == ok, "Dienst " + e)
}
exit(fehler == 0 ? 0 : 1)
