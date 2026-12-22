package ch.lumenapp.lumen

import android.content.Context
import java.util.Locale

/**
 * Texte, die Android selbst zeigt (Hinweise, Mitteilungen, Dialoge), in den vier Sprachen von Lumen.
 * Die Sprache kommt aus den Lumen-Einstellungen; bis Lumen das erste Mal lief, gilt die Sprache des Handys.
 * Reihenfolge: Deutsch, Englisch, Französisch, Italienisch. {0} wird ersetzt.
 */
object Texte {
    @Volatile private var sprache = ""

    fun sprache(ctx: Context): String {
        if (sprache.isEmpty()) sprache = Schutz.prefs(ctx).getString("sprache", null)
            ?: Locale.getDefault().language.takeIf { it in setOf("en", "fr", "it") } ?: "de"
        return sprache
    }
    fun setzen(ctx: Context, s: String) {
        if (s !in setOf("de", "en", "fr", "it") || s == Schutz.prefs(ctx).getString("sprache", "")) return
        sprache = s
        Schutz.prefs(ctx).edit().putString("sprache", s).apply()
    }

    fun t(ctx: Context, k: String, x: String = ""): String {
        val l = T[k] ?: return k
        return l[when (sprache(ctx)) { "en" -> 1; "fr" -> 2; "it" -> 3; else -> 0 }].replace("{0}", x)
    }

    private val T = mapOf(
        "geschuetzt" to listOf(
            "Lumen ist geschützt. Entfernen geht nur mit dem Antrag in Lumen.",
            "Lumen is protected. To remove it, use the request in Lumen.",
            "Lumen est protégé. Pour le supprimer, fais la demande dans Lumen.",
            "Lumen è protetto. Per rimuoverlo, fai la richiesta in Lumen."),
        "dnsFest" to listOf(
            "Solange Lumen geschützt ist, bleibt das private DNS auf «Automatisch».",
            "While Lumen is protected, private DNS stays on “Automatic”.",
            "Tant que Lumen est protégé, le DNS privé reste sur « Automatique ».",
            "Finché Lumen è protetto, il DNS privato resta su «Automatico»."),
        "vpn" to listOf(
            "Andere VPNs sind gesperrt, weil sie den Lumen-Filter umgehen.",
            "Other VPNs are blocked because they bypass the Lumen filter.",
            "Les autres VPN sont bloqués, car ils contournent le filtre de Lumen.",
            "Gli altri VPN sono bloccati perché aggirano il filtro di Lumen."),
        "app" to listOf("{0} ist in Lumen gesperrt.", "{0} is blocked in Lumen.", "{0} est bloquée dans Lumen.", "{0} è bloccata in Lumen."),
        "browser" to listOf(
            "Andere Browser sind gesperrt. Lumen ist dein Browser.",
            "Other browsers are blocked. Lumen is your browser.",
            "Les autres navigateurs sont bloqués. Lumen est ton navigateur.",
            "Gli altri browser sono bloccati. Lumen è il tuo browser."),
        "sperrzeit" to listOf("Sperrzeit: {0} ist jetzt gesperrt.", "Blocked time: {0} is blocked right now.", "Horaire bloqué : {0} est bloquée pour le moment.", "Orario di blocco: {0} ora è bloccata."),
        "limit" to listOf(
            "Das Zeitlimit für {0} ist für heute erreicht.",
            "You have reached today’s time limit for {0}.",
            "La limite de temps du jour pour {0} est atteinte.",
            "Il limite di tempo di oggi per {0} è raggiunto."),
        "adminWarum" to listOf(
            "Damit Lumen nicht einfach gelöscht werden kann. Entfernen geht dann nur mit dem Antrag in Lumen.",
            "So that Lumen cannot simply be deleted. After that, you can only remove it with the request in Lumen.",
            "Pour que Lumen ne puisse pas être simplement supprimé. Ensuite, la suppression passe uniquement par la demande dans Lumen.",
            "Così Lumen non può essere semplicemente eliminato. Dopo, puoi rimuoverlo solo con la richiesta in Lumen."),
        "adminAus" to listOf(
            "Lumen schützt dich. Zum Entfernen stelle bitte in Lumen unter Einstellungen den Antrag.",
            "Lumen is protecting you. To remove it, please make the request in Lumen under Settings.",
            "Lumen te protège. Pour le supprimer, fais la demande dans Lumen, sous Réglages.",
            "Lumen ti protegge. Per rimuoverlo, fai la richiesta in Lumen, nelle Impostazioni."),
        "filterName" to listOf("Lumen-Filter", "Lumen filter", "Filtre Lumen", "Filtro Lumen"),
        "filterAn" to listOf("Lumen-Filter ist aktiv", "Lumen filter is on", "Le filtre Lumen est actif", "Il filtro Lumen è attivo"),
        "filterText" to listOf(
            "Gesperrte Seiten sind auch in anderen Apps gesperrt.",
            "Blocked pages are blocked in other apps too.",
            "Les pages bloquées le sont aussi dans les autres apps.",
            "Le pagine bloccate lo sono anche nelle altre app."),
        "filterAus" to listOf("Der Lumen-Filter ist aus", "The Lumen filter is off", "Le filtre Lumen est désactivé", "Il filtro Lumen è disattivato"),
        "filterAusText" to listOf(
            "Tippe hier, um ihn wieder einzuschalten.",
            "Tap here to turn it back on.",
            "Appuie ici pour le réactiver.",
            "Tocca qui per riattivarlo."),
        "waechterAus" to listOf("Der Lumen-Wächter ist aus", "The Lumen guard is off", "Le Gardien Lumen est désactivé", "Il Guardiano Lumen è disattivato"),
        "waechterAusText" to listOf(
            "Tippe hier und schalte ihn aus und wieder ein.",
            "Tap here, then turn it off and on again.",
            "Appuie ici, désactive-le puis réactive-le.",
            "Tocca qui, disattivalo e riattivalo."),
        "updateDa" to listOf("Lumen {0} ist bereit", "Lumen {0} is ready", "Lumen {0} est prêt", "Lumen {0} è pronto"),
        "updateText" to listOf(
            "Die neue Version ist geladen und geprüft. Jetzt installieren? Lumen schliesst sich dabei kurz.",
            "The new version has been downloaded and checked. Install it now? Lumen will close for a moment.",
            "La nouvelle version est téléchargée et vérifiée. L’installer maintenant ? Lumen se ferme un court instant.",
            "La nuova versione è stata scaricata e verificata. Installarla ora? Lumen si chiude per un momento."),
        "updateErlauben" to listOf(
            "Android fragt einmal, ob Lumen Apps installieren darf. Schalte es ein und geh zurück, dann geht es weiter.",
            "Android asks once whether Lumen may install apps. Turn it on and go back to continue.",
            "Android demande une fois si Lumen peut installer des apps. Active l’option et reviens en arrière pour continuer.",
            "Android chiede una volta se Lumen può installare app. Attiva l’opzione e torna indietro per continuare."),
        "updateFehler" to listOf(
            "Das Update liess sich nicht installieren. Versuche es später nochmals.",
            "The update could not be installed. Please try again later.",
            "La mise à jour n’a pas pu être installée. Réessaie plus tard.",
            "Non è stato possibile installare l’aggiornamento. Riprova più tardi."),
        "updateFertig" to listOf("Lumen ist aktualisiert", "Lumen has been updated", "Lumen est à jour", "Lumen è aggiornato"),
        "updateFertigText" to listOf("Tippe hier, um Lumen zu öffnen.", "Tap here to open Lumen.", "Appuie ici pour ouvrir Lumen.", "Tocca qui per aprire Lumen."),
        "webAlt" to listOf("Fast bereit", "Almost ready", "Presque prêt", "Quasi pronto"),
        "webAltText" to listOf(
            "Lumen braucht eine neuere Version von «Android System WebView». Das ist ein Baustein von Android, mit dem Apps Webseiten anzeigen. Aktualisiere ihn im Play Store und öffne Lumen danach wieder.",
            "Lumen needs a newer version of “Android System WebView”. This is the part of Android that apps use to show web pages. Update it in the Play Store, then open Lumen again.",
            "Lumen a besoin d’une version plus récente d’« Android System WebView ». C’est l’élément d’Android qui permet aux apps d’afficher des pages web. Mets-le à jour dans le Play Store, puis rouvre Lumen.",
            "Lumen ha bisogno di una versione più recente di «Android System WebView». È il componente di Android con cui le app mostrano le pagine web. Aggiornalo nel Play Store e poi riapri Lumen."),
        "webAltKnopf" to listOf("Im Play Store aktualisieren", "Update in the Play Store", "Mettre à jour dans le Play Store", "Aggiorna nel Play Store"),
        // Handy eines Kindes (mac-app/lib/kinder.js)
        "geschuetztKind" to listOf(
            "Deine Eltern haben Lumen hier eingerichtet. Ausschalten und löschen geht nur mit ihrem Code.",
            "Your parents set up Lumen here. Turning it off or deleting it needs their code.",
            "Tes parents ont configuré Lumen ici. Pour le désactiver ou le supprimer, il faut leur code.",
            "I tuoi genitori hanno configurato Lumen qui. Per disattivarlo o eliminarlo serve il loro codice."),
        "adminWarumKind" to listOf(
            "Damit dein Kind Lumen nicht löschen kann. Aufheben kannst du das jederzeit in Lumen mit deinem Eltern-Code.",
            "So that your child cannot delete Lumen. You can undo this at any time in Lumen with your parent code.",
            "Pour que ton enfant ne puisse pas supprimer Lumen. Tu peux l’annuler à tout moment dans Lumen avec ton code des parents.",
            "Così tuo figlio o tua figlia non può eliminare Lumen. Puoi annullarlo in qualsiasi momento in Lumen con il tuo codice dei genitori."),
        "adminAusKind" to listOf(
            "Deine Eltern haben Lumen für dich eingerichtet. Ausschalten geht in Lumen mit ihrem Code.",
            "Your parents set up Lumen for you. It can be turned off in Lumen with their code.",
            "Tes parents ont configuré Lumen pour toi. Il se désactive dans Lumen avec leur code.",
            "I tuoi genitori hanno configurato Lumen per te. Si disattiva in Lumen con il loro codice."),
        "waechterHinweisKind" to listOf(
            "Lumen nutzt dafür die Bedienungshilfen von Android (AccessibilityService API). Der Lumen-Wächter erkennt damit auf dem Handy deines Kindes, welche App oder welche Seite der Android-Einstellungen sich öffnet, auch wenn Lumen geschlossen ist.\n\nDas braucht Lumen, um die Apps, anderen Browser und VPN-Apps zu schliessen, die du für dein Kind sperrst. Und es verhindert, dass dein Kind den Wächter ausschaltet oder Lumen löscht. Du kannst beides jederzeit in Lumen mit deinem Eltern-Code aufheben.\n\nLumen liest keine Bildschirminhalte, Nachrichten oder Eingaben. Lumen zählt auf dem Handy, wie lange heute welche App offen ist. Diese Angaben bleiben auf diesem Handy und werden an niemanden geschickt, auch nicht an dich.\n\nStimme nur zu, wenn du Mutter, Vater oder erziehungsberechtigt bist.",
            "For this, Lumen uses Android’s accessibility features (AccessibilityService API). On your child’s phone, they let the Lumen guard see which app or which page of the Android settings is opening, even when Lumen is closed.\n\nLumen needs this to close the apps, other browsers and VPN apps you block for your child. It also keeps your child from turning the guard off or deleting Lumen. You can undo both at any time in Lumen with your parent code.\n\nLumen does not read what is on the screen, messages or anything typed. Lumen counts on the phone how long each app is open today. This information stays on this phone and is not sent to anyone, not even to you.\n\nOnly agree if you are a parent or legal guardian.",
            "Pour cela, Lumen utilise les fonctions d’accessibilité d’Android (AccessibilityService API). Sur le téléphone de ton enfant, le Gardien Lumen voit ainsi quelle app ou quelle page des paramètres Android s’ouvre, même quand Lumen est fermé.\n\nLumen en a besoin pour fermer les apps, les autres navigateurs et les apps VPN que tu bloques pour ton enfant. Cela empêche aussi ton enfant de désactiver le Gardien ou de supprimer Lumen. Tu peux annuler les deux à tout moment dans Lumen avec ton code des parents.\n\nLumen ne lit ni le contenu de l’écran, ni les messages, ni ce qui est écrit. Lumen compte sur le téléphone combien de temps chaque app est ouverte aujourd’hui. Ces informations restent sur ce téléphone et ne sont envoyées à personne, pas même à toi.\n\nN’accepte que si tu es parent ou titulaire de l’autorité parentale.",
            "Per questo Lumen usa le funzioni di accessibilità di Android (AccessibilityService API). Sul telefono di tuo figlio o tua figlia il Guardiano Lumen vede così quale app o quale pagina delle impostazioni di Android si apre, anche quando Lumen è chiuso.\n\nLumen ne ha bisogno per chiudere le app, gli altri browser e le app VPN che blocchi. Impedisce anche di disattivare il Guardiano o di eliminare Lumen. Puoi annullare entrambe le cose in qualsiasi momento in Lumen con il tuo codice dei genitori.\n\nLumen non legge il contenuto dello schermo, i messaggi o ciò che viene scritto. Lumen conta sul telefono per quanto tempo oggi ogni app è aperta. Queste informazioni restano su questo telefono e non vengono inviate a nessuno, nemmeno a te.\n\nAccetta solo se sei un genitore o eserciti la responsabilità genitoriale."),
        // Google Play: Hinweise vor dem Einschalten (Zustimmung.kt)
        "waechterTitel" to listOf("Lumen-Wächter einschalten?", "Turn on the Lumen guard?", "Activer le Gardien Lumen ?", "Attivare il Guardiano Lumen?"),
        "waechterHinweis" to listOf(
            "Lumen nutzt dafür die Bedienungshilfen von Android (AccessibilityService API). Der Lumen-Wächter erkennt damit, welche App gerade offen ist, auch wenn Lumen geschlossen ist.\n\nDas braucht Lumen, um die Apps, anderen Browser und VPN-Apps zu schliessen, die in Lumen gesperrt sind, und um Zeitlimits und Sperrzeiten durchzusetzen. Dafür zählt Lumen auf dem Handy, wie lange du heute welche App benutzt.\n\nLumen liest keine Bildschirminhalte, Nachrichten oder Eingaben. Diese Angaben bleiben auf deinem Handy und werden an niemanden geschickt.\n\nDu kannst den Wächter jederzeit in den Android-Einstellungen ausschalten.",
            "For this, Lumen uses Android’s accessibility features (AccessibilityService API). They let the Lumen guard see which app is open, even when Lumen is closed.\n\nLumen needs this to close the apps, other browsers and VPN apps that are blocked in Lumen, and to enforce time limits and blocked times. To do so, Lumen counts on your phone how long you use each app today.\n\nLumen does not read what is on your screen, your messages or anything you type. This information stays on your phone and is not sent to anyone.\n\nYou can turn the guard off at any time in the Android settings.",
            "Pour cela, Lumen utilise les fonctions d’accessibilité d’Android (AccessibilityService API). Le Gardien Lumen voit ainsi quelle app est ouverte, même quand Lumen est fermé.\n\nLumen en a besoin pour fermer les apps, les autres navigateurs et les apps VPN bloqués dans Lumen, et pour appliquer les limites de temps et les horaires bloqués. Pour cela, Lumen compte sur ton téléphone combien de temps tu utilises chaque app aujourd’hui.\n\nLumen ne lit ni le contenu de l’écran, ni tes messages, ni ce que tu écris. Ces informations restent sur ton téléphone et ne sont envoyées à personne.\n\nTu peux désactiver le Gardien à tout moment dans les paramètres Android.",
            "Per questo Lumen usa le funzioni di accessibilità di Android (AccessibilityService API). Così il Guardiano Lumen vede quale app è aperta, anche quando Lumen è chiuso.\n\nLumen ne ha bisogno per chiudere le app, gli altri browser e le app VPN bloccati in Lumen e per applicare limiti di tempo e orari di blocco. Per farlo, Lumen conta sul tuo telefono per quanto tempo usi oggi ogni app.\n\nLumen non legge il contenuto dello schermo, i messaggi o ciò che scrivi. Queste informazioni restano sul tuo telefono e non vengono inviate a nessuno.\n\nPuoi disattivare il Guardiano in qualsiasi momento nelle impostazioni di Android."),
        "filterTitel" to listOf("Filter für das ganze Handy einschalten?", "Turn on the filter for the whole phone?", "Activer le filtre pour tout le téléphone ?", "Attivare il filtro per tutto il telefono?"),
        "filterHinweis" to listOf(
            "Lumen nutzt dafür den VPN-Dienst von Android (VpnService). Das VPN läuft nur auf deinem Handy. Es prüft die Namen der Webseiten, die deine Apps aufrufen (DNS), und sperrt unpassende Seiten auch in anderen Apps.\n\nErlaubte Anfragen gehen wie sonst an den DNS-Server deines Netzes. Der übrige Datenverkehr läuft nicht durch Lumen. Lumen speichert die Namen nicht und schickt sie an niemanden sonst.\n\nAndroid fragt gleich, ob Lumen eine VPN-Verbindung einrichten darf, und zeigt danach ein Schlüsselsymbol. Du kannst den Filter jederzeit ausschalten.",
            "For this, Lumen uses Android’s VPN service (VpnService). The VPN runs only on your phone. It checks the names of the websites your apps open (DNS) and blocks unsuitable sites in other apps too.\n\nAllowed requests go to your network’s DNS server as usual. All other traffic stays outside Lumen. Lumen does not store the names and does not send them to anyone else.\n\nAndroid will now ask whether Lumen may set up a VPN connection, and will then show a key icon. You can turn the filter off at any time.",
            "Pour cela, Lumen utilise le service VPN d’Android (VpnService). Le VPN fonctionne uniquement sur ton téléphone. Il vérifie les noms des sites que tes apps ouvrent (DNS) et bloque aussi les sites inappropriés dans les autres apps.\n\nLes demandes autorisées vont comme d’habitude au serveur DNS de ton réseau. Le reste du trafic ne passe pas par Lumen. Lumen n’enregistre pas ces noms et ne les envoie à personne d’autre.\n\nAndroid va demander si Lumen peut établir une connexion VPN, puis affichera une icône de clé. Tu peux désactiver le filtre à tout moment.",
            "Per questo Lumen usa il servizio VPN di Android (VpnService). La VPN funziona solo sul tuo telefono. Controlla i nomi dei siti che le tue app aprono (DNS) e blocca i siti inadatti anche nelle altre app.\n\nLe richieste consentite vanno come al solito al server DNS della tua rete. Il resto del traffico non passa da Lumen. Lumen non salva i nomi e non li invia a nessun altro.\n\nAndroid chiederà se Lumen può creare una connessione VPN e poi mostrerà l’icona di una chiave. Puoi disattivare il filtro in qualsiasi momento."),
        "zustimmen" to listOf("Zustimmen", "Agree", "Accepter", "Accetto"),
        "nichtJetzt" to listOf("Nicht jetzt", "Not now", "Pas maintenant", "Non ora"),
        "installieren" to listOf("Installieren", "Install", "Installer", "Installa"),
        "spaeter" to listOf("Später", "Later", "Plus tard", "Più tardi"),
        "weiter" to listOf("Weiter", "Continue", "Continuer", "Continua"),
        "bestaetigen" to listOf("Bitte bestätigen", "Please confirm", "Merci de confirmer", "Conferma, per favore"),
        "keineApp" to listOf("Keine App dafür gefunden.", "No app found for this.", "Aucune app trouvée pour cela.", "Nessuna app trovata per questo."),
        "inDownloads" to listOf(
            "«{0}» liegt im Ordner «Downloads» deines Handys.",
            "“{0}” is in your phone’s Downloads folder.",
            "« {0} » se trouve dans le dossier Téléchargements de ton téléphone.",
            "«{0}» si trova nella cartella Download del tuo telefono."),
        "anmelden" to listOf("Anmelden", "Sign in", "Se connecter", "Accedi"),
        "anmeldenText" to listOf(
            "{0} verlangt einen Benutzernamen und ein Passwort.",
            "{0} asks for a user name and password.",
            "{0} demande un nom d’utilisateur et un mot de passe.",
            "{0} richiede un nome utente e una password."),
        "benutzer" to listOf("Benutzername", "User name", "Nom d’utilisateur", "Nome utente"),
        "passwort" to listOf("Passwort", "Password", "Mot de passe", "Password"),
        "abbrechen" to listOf("Abbrechen", "Cancel", "Annuler", "Annulla"),
        "unverschluesselt" to listOf(
            "Achtung: Die Verbindung zu dieser Seite ist nicht verschlüsselt.",
            "Warning: the connection to this site is not encrypted.",
            "Attention : la connexion à ce site n’est pas chiffrée.",
            "Attenzione: la connessione a questo sito non è cifrata.")
    )
}
