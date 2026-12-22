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
