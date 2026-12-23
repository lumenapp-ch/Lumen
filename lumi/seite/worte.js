// Lumis eigene Sätze in vier Sprachen. Alles andere, was sie zeigt, kommt wörtlich aus den geprüften Texten.
self.LUMI_WORTE = {
  de: {
    unter: 'Findet Antworten in Lumen. Alles bleibt auf deinem Gerät.', versuch: 'Versuch: Diese Lumi ist noch nicht in der App.', platz: 'Frag mich etwas …', senden: 'Senden', laedt: 'Lumi wacht auf …', denkt: 'Lumi sucht …', fehler: 'Lumi konnte nicht geladen werden. Lade die Seite bitte neu.', sprache: 'Sprache',
    probier: ['Wer kann mein Tagebuch sehen?', 'Darf ich an Karfreitag Fisch essen?', 'Stell einen Timer auf 10 Minuten', 'Wo ist mein Mietvertrag?', 'Wer war die heilige Rita?', 'Erzähl mir einen Witz'],
    start: ['Hallo, ich bin Lumi.', 'Ich kenne die Hilfe von Lumen, die Heiligen, Gebete und Grundlagen des Glaubens. Ich finde deine Notizen und stelle dir den Timer. Was ich nicht sicher weiss, sage ich dir.'],
    hallo: ['Hallo! Schön, dass du da bist.', 'Was möchtest du wissen?'], geht: ['Mir geht es gut, danke!', 'Ich bin ein kleines Programm und immer wach. Und du?'],
    wer: ['Ich bin Lumi, die kleine Helferin in Lumen.', 'Ich bin ein Programm, kein Mensch. Ich denke mir keine Antworten aus, sondern zeige dir geprüfte Texte und führe Befehle aus. Alles geschieht auf deinem Gerät.'],
    kannst: ['Das kann ich:', '• Fragen zu Lumen beantworten\n• Heilige, Gebete und Grundlagen des Glaubens nachschlagen\n• Timer, Wecker, Aufgaben und Notizen anlegen\n• in deinen eigenen Sachen suchen\n• die richtige Seite in Lumen öffnen'],
    danke: ['Gern geschehen!', ''], tschuess: ['Bis bald!', 'Gott segne dich.'], lieb: ['Oh, danke!', 'Das macht mich gleich ein bisschen heller.'],
    witz: [['Was macht eine Kerze, wenn sie Feierabend hat?', 'Sie geht aus.'], ['Warum können Geister so schlecht lügen?', 'Weil man durch sie hindurchsieht.'], ['Was sagt der grosse Stift zum kleinen Stift?', 'Wachs mal, Stift!']],
    krise: ['Du musst das nicht allein tragen.', '{name} ist für dich da: Telefon {tel}. In Lebensgefahr ruf sofort {not} an.', 'Ruf jetzt an. Wenn du nicht reden magst, geh zu einem Menschen in deiner Nähe.'],
    schwer: ['Leg das Gerät kurz weg. Der Drang geht vorbei.', 'Steh auf, geh in einen anderen Raum oder nach draussen. Ruf jemanden an, dem du vertraust.'],
    gefallen: ['Gut, dass du es sagst.', 'Ein Fall ist nicht das Ende deines Weges. Steh auf, leg das Gerät weg und rede heute mit einem Menschen darüber.'],
    sorge: ['Das klingt schwer.', 'Ich bin nur ein Programm und kann dir das nicht abnehmen. Ein Mensch kann zuhören: jemand, dem du vertraust, ein Seelsorger oder {name}, Telefon {tel}. In Lebensgefahr ruf {not} an.'],
    mensch: ['Das kann ich dir nicht sein.', 'Ich bin ein Programm. Ein echter Mensch tut dir besser: jemand, dem du vertraust, ein Seelsorger oder eine Fachperson. Ich helfe dir gern, jemanden zu finden.'],
    nein: ['Das weiss ich nicht.', 'Dazu habe ich in Lumen keinen geprüften Text, und raten möchte ich nicht.'], vielleicht: ['Da bin ich nicht sicher.', 'Meinst du etwas davon?'],
    seite: ['{name}', 'Das findest du hier in Lumen.'], eigenes: ['Das habe ich bei dir gefunden:', ''], beispiel: 'Erfundene Beispiele. In Lumen durchsucht Lumi deine eigenen Sachen.', auch: 'Auch dazu', mehr: 'Ganz lesen', quelle: 'Quelle', woertlich: 'wörtlich',
    spaeter: 'In Lumen führt dieser Knopf direkt dorthin.', befehl: 'In Lumen geschieht das sofort. Hier im Versuch bleibt es bei der Vorschau.',
    knopf: { notfall: 'Notfall öffnen', person: 'Vertrauensperson anrufen', stellen: 'Anlaufstellen', beichte: 'Beichte finden', tagebuch: 'Ins Tagebuch', netz: 'Im Internet suchen', oeffnen: 'Öffnen', anrufen: '{tel} anrufen' },
    b: { timer: 'Timer: {min} Minuten', timerStopp: 'Timer beendet', timerStand: 'So lange läuft der Timer noch', wecker: 'Wecker: {zeit}', uhrzeit: 'Es ist {jetzt}.', datum: 'Heute ist {heute}.', rechnen: '{aus} = {wert}', aufgabe: 'Aufgabe: {t}', termin: 'Termin: {t}', notiz: 'Notiz: {text}', wetter: 'Das Wetter für deinen Ort', uebersetzen: 'Übersetzer: {text}', vorlesen: 'Ich lese es dir vor', oeffnen: 'Ich öffne es' }
  },
  en: {
    unter: 'Finds answers in Lumen. Everything stays on your device.', versuch: 'Trial: this Lumi is not in the app yet.', platz: 'Ask me something …', senden: 'Send', laedt: 'Lumi is waking up …', denkt: 'Lumi is looking …', fehler: 'Lumi could not be loaded. Please reload the page.', sprache: 'Language',
    probier: ['Who can see my journal?', 'May I eat fish on Good Friday?', 'Set a timer for 10 minutes', 'Where is my tenancy agreement?', 'Who was Saint Rita?', 'Tell me a joke'],
    start: ['Hello, I’m Lumi.', 'I know Lumen’s help pages, the saints, prayers and the basics of the faith. I can find your notes and set a timer for you. If I am not sure of something, I will say so.'],
    hallo: ['Hello! Lovely to see you.', 'What would you like to know?'], geht: ['I’m well, thank you!', 'I’m a small program and always awake. How about you?'],
    wer: ['I’m Lumi, the little helper in Lumen.', 'I’m a program, not a person. I don’t make up answers. I show you checked texts and carry out commands. Everything happens on your device.'],
    kannst: ['Here is what I can do:', '• answer questions about Lumen\n• look up saints, prayers and the basics of the faith\n• set timers and alarms, add tasks and notes\n• search your own things\n• open the right page in Lumen'],
    danke: ['You’re welcome!', ''], tschuess: ['See you soon!', 'God bless you.'], lieb: ['Oh, thank you!', 'That makes me glow a little brighter.'],
    witz: [['Why did the candle take a day off?', 'It was feeling burnt out.'], ['Why did the bicycle fall over?', 'It was two-tired.'], ['What do you call a bear with no teeth?', 'A gummy bear.']],
    krise: ['You don’t have to carry this alone.', '{name} is there for you: phone {tel}. If your life is in danger, call {not} at once.', 'Call now. If you don’t feel like talking, go to someone near you.'],
    schwer: ['Put the device down for a moment. The urge will pass.', 'Get up, go into another room or outside. Call someone you trust.'],
    gefallen: ['It’s good that you say it.', 'A fall is not the end of your path. Get up, put the device away and talk to someone about it today.'],
    sorge: ['That sounds hard.', 'I’m only a program and can’t take this off your shoulders. A person can listen: someone you trust, a priest or {name}, phone {tel}. If your life is in danger, call {not}.'],
    mensch: ['I can’t be that for you.', 'I’m a program. A real person will do you more good: someone you trust, a priest or a professional. I’m happy to help you find someone.'],
    nein: ['I don’t know that.', 'I have no checked text about it in Lumen, and I’d rather not guess.'], vielleicht: ['I’m not sure about that.', 'Do you mean one of these?'],
    seite: ['{name}', 'You’ll find it here in Lumen.'], eigenes: ['Here is what I found among your things:', ''], beispiel: 'Made-up examples. In Lumen, Lumi searches your own things.', auch: 'Related', mehr: 'Read in full', quelle: 'Source', woertlich: 'word for word',
    spaeter: 'In Lumen this button takes you straight there.', befehl: 'In Lumen this happens at once. Here in the trial it is only a preview.',
    knopf: { notfall: 'Open Emergency', person: 'Call trusted person', stellen: 'Help services', beichte: 'Find confession', tagebuch: 'Open journal', netz: 'Search the web', oeffnen: 'Open', anrufen: 'Call {tel}' },
    b: { timer: 'Timer: {min} minutes', timerStopp: 'Timer stopped', timerStand: 'Time left on the timer', wecker: 'Alarm: {zeit}', uhrzeit: 'It is {jetzt}.', datum: 'Today is {heute}.', rechnen: '{aus} = {wert}', aufgabe: 'Task: {t}', termin: 'Appointment: {t}', notiz: 'Note: {text}', wetter: 'The weather where you are', uebersetzen: 'Translator: {text}', vorlesen: 'I’ll read it to you', oeffnen: 'Opening it' }
  },
  fr: {
    unter: 'Trouve des réponses dans Lumen. Tout reste sur ton appareil.', versuch: 'Essai : cette Lumi n’est pas encore dans l’app.', platz: 'Pose-moi une question…', senden: 'Envoyer', laedt: 'Lumi se réveille…', denkt: 'Lumi cherche…', fehler: 'Impossible de charger Lumi. Recharge la page, s’il te plaît.', sprache: 'Langue',
    probier: ['Qui voit mon journal ?', 'Puis-je manger du poisson le Vendredi saint ?', 'Mets un minuteur de 10 minutes', 'Où est mon contrat de bail ?', 'Qui était sainte Rita ?', 'Raconte-moi une blague'],
    start: ['Bonjour, je suis Lumi.', 'Je connais l’aide de Lumen, les saints, les prières et les bases de la foi. Je retrouve tes notes et je règle ton minuteur. Si je ne suis pas sûre de quelque chose, je te le dis.'],
    hallo: ['Bonjour ! Je suis contente de te voir.', 'Que veux-tu savoir ?'], geht: ['Je vais bien, merci !', 'Je suis un petit programme, toujours réveillé. Et toi ?'],
    wer: ['Je suis Lumi, la petite aide de Lumen.', 'Je suis un programme, pas une personne. Je n’invente pas de réponses : je te montre des textes vérifiés et j’exécute des commandes. Tout se passe sur ton appareil.'],
    kannst: ['Voici ce que je sais faire :', '• répondre aux questions sur Lumen\n• chercher des saints, des prières et les bases de la foi\n• régler minuteurs et réveils, ajouter des tâches et des notes\n• chercher dans tes propres affaires\n• ouvrir la bonne page de Lumen'],
    danke: ['Avec plaisir !', ''], tschuess: ['À bientôt !', 'Que Dieu te bénisse.'], lieb: ['Oh, merci !', 'Ça me fait briller un peu plus.'],
    witz: [['Que dit une imprimante dans l’eau ?', 'J’ai papier !'], ['Quel est le comble pour un électricien ?', 'De ne pas être au courant.'], ['Que fait une fraise sur un cheval ?', 'Tagada, tagada !']],
    krise: ['Tu n’as pas à porter cela tout seul.', '{name} est là pour toi : téléphone {tel}. En danger de mort, appelle tout de suite le {not}.', 'Appelle maintenant. Si tu n’as pas envie de parler, va voir quelqu’un près de toi.'],
    schwer: ['Pose l’appareil un instant. L’envie va passer.', 'Lève-toi, va dans une autre pièce ou dehors. Appelle quelqu’un en qui tu as confiance.'],
    gefallen: ['C’est bien que tu le dises.', 'Une chute n’est pas la fin de ton chemin. Relève-toi, range l’appareil et parles-en à quelqu’un aujourd’hui.'],
    sorge: ['Cela semble difficile.', 'Je ne suis qu’un programme et je ne peux pas porter cela à ta place. Une personne peut t’écouter : quelqu’un en qui tu as confiance, un prêtre ou {name}, téléphone {tel}. En danger de mort, appelle le {not}.'],
    mensch: ['Je ne peux pas être cela pour toi.', 'Je suis un programme. Une vraie personne te fera plus de bien : quelqu’un en qui tu as confiance, un prêtre ou un professionnel. Je t’aide volontiers à trouver quelqu’un.'],
    nein: ['Je ne sais pas.', 'Je n’ai pas de texte vérifié à ce sujet dans Lumen, et je préfère ne pas deviner.'], vielleicht: ['Je n’en suis pas sûre.', 'Est-ce l’un de ceux-ci ?'],
    seite: ['{name}', 'Tu le trouves ici dans Lumen.'], eigenes: ['Voici ce que j’ai trouvé dans tes affaires :', ''], beispiel: 'Exemples inventés. Dans Lumen, Lumi cherche dans tes propres affaires.', auch: 'À lire aussi', mehr: 'Lire en entier', quelle: 'Source', woertlich: 'mot pour mot',
    spaeter: 'Dans Lumen, ce bouton t’y mène directement.', befehl: 'Dans Lumen, cela se fait tout de suite. Ici, dans l’essai, ce n’est qu’un aperçu.',
    knopf: { notfall: 'Ouvrir Urgence', person: 'Appeler ma personne de confiance', stellen: 'Services d’aide', beichte: 'Trouver une confession', tagebuch: 'Ouvrir le journal', netz: 'Chercher sur Internet', oeffnen: 'Ouvrir', anrufen: 'Appeler le {tel}' },
    b: { timer: 'Minuteur : {min} minutes', timerStopp: 'Minuteur arrêté', timerStand: 'Temps restant du minuteur', wecker: 'Réveil : {zeit}', uhrzeit: 'Il est {jetzt}.', datum: 'Nous sommes le {heute}.', rechnen: '{aus} = {wert}', aufgabe: 'Tâche : {t}', termin: 'Rendez-vous : {t}', notiz: 'Note : {text}', wetter: 'La météo chez toi', uebersetzen: 'Traducteur : {text}', vorlesen: 'Je te le lis', oeffnen: 'Je l’ouvre' }
  },
  it: {
    unter: 'Trova risposte in Lumen. Tutto resta sul tuo dispositivo.', versuch: 'Prova: questa Lumi non è ancora nell’app.', platz: 'Chiedimi qualcosa…', senden: 'Invia', laedt: 'Lumi si sta svegliando…', denkt: 'Lumi sta cercando…', fehler: 'Impossibile caricare Lumi. Ricarica la pagina, per favore.', sprache: 'Lingua',
    probier: ['Chi vede il mio diario?', 'Posso mangiare pesce il Venerdì santo?', 'Imposta un timer di 10 minuti', 'Dov’è il mio contratto d’affitto?', 'Chi era santa Rita?', 'Raccontami una barzelletta'],
    start: ['Ciao, sono Lumi.', 'Conosco la guida di Lumen, i santi, le preghiere e le basi della fede. Trovo le tue note e imposto il timer. Se non sono sicura di qualcosa, te lo dico.'],
    hallo: ['Ciao! Che bello vederti.', 'Che cosa vuoi sapere?'], geht: ['Sto bene, grazie!', 'Sono un piccolo programma, sempre sveglio. E tu?'],
    wer: ['Sono Lumi, la piccola aiutante di Lumen.', 'Sono un programma, non una persona. Non invento risposte: ti mostro testi verificati ed eseguo comandi. Tutto avviene sul tuo dispositivo.'],
    kannst: ['Ecco che cosa so fare:', '• rispondere a domande su Lumen\n• cercare santi, preghiere e le basi della fede\n• impostare timer e sveglie, aggiungere attività e note\n• cercare tra le tue cose\n• aprire la pagina giusta di Lumen'],
    danke: ['Prego!', ''], tschuess: ['A presto!', 'Dio ti benedica.'], lieb: ['Oh, grazie!', 'Così brillo un po’ di più.'],
    witz: [['Qual è il colmo per un elettricista?', 'Non essere al corrente.'], ['Che cosa fa un gallo in mezzo al mare?', 'Galleggia.'], ['Qual è il colmo per un matematico?', 'Avere troppi problemi.']],
    krise: ['Non devi portare questo peso da solo.', '{name} è lì per te: telefono {tel}. Se sei in pericolo di vita, chiama subito il {not}.', 'Chiama adesso. Se non te la senti di parlare, vai da una persona vicina a te.'],
    schwer: ['Metti giù il dispositivo per un momento. L’impulso passa.', 'Alzati, vai in un’altra stanza o all’aperto. Chiama qualcuno di cui ti fidi.'],
    gefallen: ['È un bene che tu lo dica.', 'Una caduta non è la fine del tuo cammino. Rialzati, metti via il dispositivo e parlane oggi con qualcuno.'],
    sorge: ['Sembra difficile.', 'Sono solo un programma e non posso toglierti questo peso. Una persona può ascoltarti: qualcuno di cui ti fidi, un sacerdote o {name}, telefono {tel}. Se sei in pericolo di vita, chiama il {not}.'],
    mensch: ['Questo non posso esserlo per te.', 'Sono un programma. Una persona vera ti farà più bene: qualcuno di cui ti fidi, un sacerdote o un professionista. Ti aiuto volentieri a trovare qualcuno.'],
    nein: ['Questo non lo so.', 'In Lumen non ho un testo verificato su questo, e preferisco non tirare a indovinare.'], vielleicht: ['Non ne sono sicura.', 'Intendi una di queste cose?'],
    seite: ['{name}', 'Lo trovi qui in Lumen.'], eigenes: ['Ecco che cosa ho trovato tra le tue cose:', ''], beispiel: 'Esempi inventati. In Lumen, Lumi cerca tra le tue cose.', auch: 'Vedi anche', mehr: 'Leggi tutto', quelle: 'Fonte', woertlich: 'parola per parola',
    spaeter: 'In Lumen questo pulsante ti porta direttamente lì.', befehl: 'In Lumen succede subito. Qui nella prova è solo un’anteprima.',
    knopf: { notfall: 'Apri Emergenza', person: 'Chiama la persona di fiducia', stellen: 'Servizi di aiuto', beichte: 'Trova una confessione', tagebuch: 'Apri il diario', netz: 'Cerca su Internet', oeffnen: 'Apri', anrufen: 'Chiama il {tel}' },
    b: { timer: 'Timer: {min} minuti', timerStopp: 'Timer fermato', timerStand: 'Tempo rimasto del timer', wecker: 'Sveglia: {zeit}', uhrzeit: 'Sono le {jetzt}.', datum: 'Oggi è {heute}.', rechnen: '{aus} = {wert}', aufgabe: 'Attività: {t}', termin: 'Appuntamento: {t}', notiz: 'Nota: {text}', wetter: 'Il meteo da te', uebersetzen: 'Traduttore: {text}', vorlesen: 'Te lo leggo', oeffnen: 'Lo apro' }
  }
};
// Erfundene Beispiele für «eigene Sachen», nur für den Versuch: [Bereich, Titel, Ordner oder Datum, Text]
self.LUMI_BEISPIELE = {
  de: { bereich: { dateitresor: 'Dateitresor', notizen: 'Notizen', kalender: 'Kalender' }, d: [['dateitresor', 'Mietvertrag Seestrasse', 'Verträge', 'Kündigungsfrist drei Monate, Wohnung Vermieter'], ['dateitresor', 'Pass, gültig bis Mai 2031', 'Ausweise', 'Reisepass Scan'], ['notizen', 'Ideen für die Ferien', 'Familie', 'Wandern im Engadin, Hütte früh reservieren'], ['kalender', 'Zahnarzt', '14. Januar, 10.30 Uhr', 'Termin Kontrolle'], ['notizen', 'Rezept Zopf', 'Küche', '1 kg Mehl, 120 g Butter, 6 dl Milch, 42 g Hefe']] },
  en: { bereich: { dateitresor: 'Document vault', notizen: 'Notes', kalender: 'Calendar' }, d: [['dateitresor', 'Tenancy agreement, Lake Road', 'Contracts', 'Three months’ notice, flat landlord lease'], ['dateitresor', 'Passport, valid until May 2031', 'ID', 'passport scan'], ['notizen', 'Holiday ideas', 'Family', 'Hiking in the Engadin, book the hut early'], ['kalender', 'Dentist', '14 January, 10.30', 'appointment check-up'], ['notizen', 'Bread recipe', 'Kitchen', '1 kg flour, 120 g butter, 6 dl milk, 42 g yeast']] },
  fr: { bereich: { dateitresor: 'Coffre à documents', notizen: 'Notes', kalender: 'Calendrier' }, d: [['dateitresor', 'Contrat de bail, rue du Lac', 'Contrats', 'Préavis de trois mois, appartement propriétaire'], ['dateitresor', 'Passeport, valable jusqu’en mai 2031', 'Pièces d’identité', 'scan passeport'], ['notizen', 'Idées pour les vacances', 'Famille', 'Randonnée en Engadine, réserver la cabane tôt'], ['kalender', 'Dentiste', '14 janvier, 10 h 30', 'rendez-vous contrôle'], ['notizen', 'Recette de la tresse', 'Cuisine', '1 kg de farine, 120 g de beurre, 6 dl de lait, 42 g de levure']] },
  it: { bereich: { dateitresor: 'Cassaforte documenti', notizen: 'Note', kalender: 'Calendario' }, d: [['dateitresor', 'Contratto d’affitto, via del Lago', 'Contratti', 'Disdetta tre mesi, appartamento proprietario'], ['dateitresor', 'Passaporto, valido fino a maggio 2031', 'Documenti d’identità', 'scansione passaporto'], ['notizen', 'Idee per le vacanze', 'Famiglia', 'Escursioni in Engadina, prenotare presto il rifugio'], ['kalender', 'Dentista', '14 gennaio, ore 10.30', 'appuntamento controllo'], ['notizen', 'Ricetta della treccia', 'Cucina', '1 kg di farina, 120 g di burro, 6 dl di latte, 42 g di lievito']] }
};
// Krisentelefon je Land: Nummern aus mac-app/ui/anlaufstellen-daten.js (bau/seite.js prüft, dass sie gleich sind)
self.LUMI_KRISE = {
  ch: { tel: '143', not: ['144', '112'], name: { de: 'Die Dargebotene Hand', en: 'Die Dargebotene Hand (Helping Hand)', fr: 'La Main Tendue', it: 'Telefono Amico' } },
  de: { tel: '0800 111 0 111', not: ['112'], name: { de: 'Die TelefonSeelsorge', en: 'TelefonSeelsorge (crisis line)', fr: 'TelefonSeelsorge (écoute)', it: 'TelefonSeelsorge (ascolto)' } },
  at: { tel: '142', not: ['144', '112'], name: { de: 'Die Telefonseelsorge', en: 'Telefonseelsorge (crisis line)', fr: 'Telefonseelsorge (écoute)', it: 'Telefonseelsorge (ascolto)' } },
  fr: { tel: '3114', not: ['15', '112'], name: { de: 'Die nationale Suizidprävention', en: 'The national suicide prevention line', fr: 'La ligne nationale de prévention du suicide', it: 'La linea nazionale di prevenzione del suicidio' } },
  it: { tel: '02 2327 2327', not: ['112'], name: { de: 'Telefono Amico', en: 'Telefono Amico', fr: 'Telefono Amico', it: 'Telefono Amico' } }
};
