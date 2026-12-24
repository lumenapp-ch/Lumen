// «Le mie routine»: versione italiana di routinen-texte.js (stessa struttura, vedi lì).
window.LUMEN_ROUTINEN = {
  w: {
    titel: 'Le mie routine', lead: 'Una routine dà una direzione al mattino e ti sostiene la sera, quando sei stanco. Hai già deciso prima.',
    womit: 'Da dove cominci?', eine: 'Per iniziare ne basta una.',
    noch: 'Ancora una?', nochText: 'Lascia alla prima qualche settimana per mettere radici. Puoi aggiungerne un’altra in qualsiasi momento.',
    ruht: 'In pausa. Lumen non ti mostra nulla al riguardo e non invia notifiche.', aendern: 'Modifica', kleinstes: 'Oggi solo il passo più piccolo', alle: 'Tutti i passi, dopotutto',
    mitteilungen: 'Notifiche e orari', hilft: 'Perché aiuta', warum: 'Perché le routine sono così importanti per noi', zurueck: 'Indietro',
    beispiele: 'Esempi da riprendere', beispieleText: 'Toccane uno e cambia ciò che non ti va bene.',
    beginnt: 'Con che cosa comincia?', beginntText: 'Qualcosa che fai comunque ogni giorno. A questo agganci la tua routine.', eigenerMoment: 'O un momento tuo', nehmen: 'Usa questo',
    dann: 'E poi?', dannText: 'Scegli da uno a tre passi, nell’ordine che vuoi.', voll: 'Tre bastano. Toccane uno per toglierlo.', ersterSchritt: 'Qui apparirà il tuo primo passo',
    eigener: 'O qualcosa di tuo', dazu: 'Aggiungi', schwer: 'E nei giorni difficili?', schwerText: 'Allora basta questo solo passo. Così non perdi il filo.',
    beginnen: 'Comincio così', sichern: 'Salva', weg: 'Rimuovi questa routine'
  },
  zeiten: {
    morgen: { n: 'Mattino', w: 'Il primo gesto dà la direzione alla giornata.', fertig: 'Fatto. La giornata può cominciare.', passt: 'Fa per te: al mattino per te è stato spesso difficile.',
      a: ['Dopo la sveglia', 'Dopo aver lavato i denti', 'Dopo il primo caffè'],
      s: [{ t: 'Bere un bicchiere d’acqua', w: 'Facile da fare, anche mezzo addormentato.' }, { t: 'Una breve preghiera del mattino', w: 'Prima del telefono, bastano due minuti.', ohne: ['Due minuti di silenzio', 'Prima del telefono, alla finestra aperta.'] }, { t: 'Uscire dieci minuti', w: 'La luce e il movimento svegliano.' }, { t: 'Rifare il letto', w: 'Una cosa è già fatta.' }, { t: 'Guardare avanti: quando sarà dura oggi?', w: 'Così il momento difficile ti sorprende meno.' }],
      bsp: [['Poco tempo', [0, 1]], ['In movimento', [3, 2, 4]]],
      t: 'Il mattino dà la direzione', x: 'Se cominci a scorrere lo schermo a letto, lasci decidere ad altri che cosa ti riempie la testa. Bastano dieci minuti senza schermo, e la giornata comincia con te. Secondo alcuni studi, al mattino anche le nuove abitudini si radicano meglio.',
      zb: 'Per esempio: alzarsi, bere acqua, pregare un momento, uscire.', zbOhne: 'Per esempio: alzarsi, bere acqua, restare un momento in silenzio, uscire.' },
    heim: { n: 'Ritorno a casa', w: 'La tensione cala, e la mano cerca il telefono.', fertig: 'Fatto. Adesso sei davvero a casa.', passt: 'Fa per te: in questo momento della giornata per te è stato spesso difficile.',
      a: ['Quando la porta è chiusa', 'Dopo aver tolto le scarpe', 'Dopo aver cambiato i vestiti'],
      s: [{ t: 'Mettere il telefono al suo posto in corridoio', w: 'Ciò che non hai in mano ti attira meno.' }, { t: 'Cambiarmi e bere qualcosa', w: 'La giornata di lavoro è finita.' }, { t: 'Fare qualcosa con le mani', w: 'Cucinare, riordinare o suonare riempie l’ora vuota.' }, { t: 'Parlare con qualcuno', w: 'Basta una telefonata.' }],
      bsp: [['Abito per conto mio', [0, 2, 3]], ['Lunga giornata di lavoro', [0, 1]]],
      t: 'Il ritorno a casa è sottovalutato', x: 'La porta si chiude, la tensione cala, e nessuno guarda. Proprio allora la mano cerca il telefono. Una sequenza fissa ti porta davvero a casa, prima che cominci l’ora vuota.',
      zb: 'Per esempio: mettere il telefono al suo posto, cambiarsi, bere qualcosa, cucinare.', zbOhne: 'Per esempio: mettere il telefono al suo posto, cambiarsi, bere qualcosa, cucinare.' },
    abend: { n: 'Sera', w: 'Stanchi e soli: per molti è il momento più difficile.', fertig: 'Fatto. Dormi bene.', passt: 'Fa per te: di sera per te è stato spesso difficile.',
      a: ['Dopo aver lavato i piatti', 'Dopo aver lavato i denti', 'Dopo il telegiornale'],
      s: [{ t: 'Caricare il telefono in corridoio', w: 'Così di notte non è accanto a te.' }, { t: 'Due frasi nel diario', w: 'Che cosa è andato bene, che cosa è stato difficile?' }, { t: 'Una breve preghiera della sera', w: 'Mettere la giornata in buone mani.', ohne: ['Un minuto di silenzio', 'Lasciare andare la giornata in pace.'] }, { t: 'Preparare i vestiti per domani', w: 'Il mattino comincia più facilmente.' }, { t: 'Leggere qualche pagina', w: 'Un libro finisce da solo, un feed no.' }],
      bsp: [['Addormentarmi in pace', [0, 2, 4]], ['Chiudere la giornata', [0, 1, 3]]],
      t: 'La sera protegge la notte', x: 'Sei stanco, forse solo, e per molti è il momento più difficile. Per questo non decidi soltanto alle undici. Ciò che di notte ti attira è allora già in corridoio.',
      zb: 'Per esempio: caricare il telefono in corridoio, scrivere due frasi, pregare, spegnere la luce.', zbOhne: 'Per esempio: caricare il telefono in corridoio, scrivere due frasi, un minuto di silenzio, spegnere la luce.' }
  },
  gruende: [
    { t: 'La lotta diventa più facile', x: 'Devi comunque lottare, ma non devi decidere di nuovo ogni giorno.', glaube: ['Decidi una volta sola', 'Poi non devi più chiederti ogni giorno da dove cominciare.'] },
    { t: 'La tua testa impara con te', x: 'Ciò che fai spesso nello stesso posto col tempo riesce quasi da sé. Anche il bene.' },
    { t: 'Basta poco', x: 'Tre passi sono abbastanza. Un giorno saltato cambia poco.' }
  ],
  warum: {
    muede: ['Dal mattino alla sera, la tua routine ti sostiene', 'Ciò che comincia bene al mattino spesso ti aiuta per tutta la giornata. Parti con qualcosa che hai scelto tu, prima dei messaggi e delle richieste degli altri.', 'Anche la sera diventa più facile. A quell’ora sei stanco, forse solo, e ogni decisione costa forza. Per questo i buoni propositi falliscono spesso proprio quando ne hai più bisogno.', 'È qui che una routine ti aiuta. Hai già deciso quando stavi bene. La sera devi fare soltanto il prossimo piccolo passo.'],
    verzicht: ['La rinuncia fa spazio, una routine lo riempie', 'Quando lasci qualcosa, si libera del tempo. È bello, ma all’inizio è anche vuoto, e in quel vuoto il vecchio torna volentieri. Per questo in Lumen rinuncia e abitudini vanno insieme. Nello spazio che si libera metti qualcosa di buono.'],
    kreis: { t: 'Così nasce un’abitudine', x: 'Qualcosa la fa scattare, tu fai qualcosa, e questo ti dà qualcosa. Spesso non puoi evitare ciò che la fa scattare. Ma puoi esercitarti in ciò che viene dopo.',
      teile: ['Che cosa la fa scattare', 'Che cosa fai', 'Che cosa ti dà'],
      alt: { n: 'Una vecchia abitudine', l: ['Stanco e solo a letto', 'Prendere in mano il telefono', 'Distratto per poco, poi vuoto'], x: 'A farla scattare è la stanchezza. Il telefono promette riposo, ma ti toglie il sonno. E ogni volta la strada per arrivarci diventa più breve.' },
      neu: { n: 'Una nuova routine', l: ['I piatti sono lavati', 'Caricare il telefono in corridoio, scrivere due frasi', 'La giornata è finita, e ti addormenti'], x: 'A farla scattare è qualcosa che succede comunque ogni sera. Quindi non devi ricordartene. E ogni volta anche questa strada diventa più breve.' } },
    dreiT: 'Tre momenti che decidono la tua giornata',
    forschung: { t: 'Che cosa dice la ricerca', x: 'Non ci affidiamo soltanto alla nostra sensazione. Nove lavori sostengono ciò che molti conoscono dalla propria vita quotidiana.', glaube: 'Non ci affidiamo soltanto alla nostra sensazione. Sette lavori sostengono ciò che molti conoscono dalla propria vita quotidiana.',
      luecken: 'Una struttura lascia meno vuoti', tragen: 'Le abitudini sostengono',
      grenze: 'La maggior parte di questi lavori mostra dei legami e non dimostra una causa. Non abbiamo trovato uno studio che verifichi direttamente le routine contro la pornografia. Una routine non sostituisce una consulenza o una terapia.', grenzeGlaube: 'La maggior parte di questi lavori mostra dei legami e non dimostra una causa. Una routine non sostituisce una consulenza o una terapia.' },
    erwarten: { t: 'Che cosa puoi aspettarti', l: [
      ['Nei primi giorni', 'Sembra insolito, e devi ancora pensarci. È normale. Scegli passi così piccoli da riuscirci anche quando sei stanco.'],
      ['Dopo qualche settimana', 'Cominciare è più facile, perché ciò che la fa scattare te lo ricorda. Ora vale la pena continuare e non aggiungere ancora nulla di nuovo.'],
      ['Dopo circa due mesi', 'Per molti ora funziona quasi da sé. Per alcuni va molto più in fretta, per altri ci vuole quasi un anno. Vanno bene entrambe le cose.'],
      ['Se salti un giorno', 'Un solo giorno non cambia quasi nulla. Il giorno dopo fai semplicemente il passo più piccolo. Se cadi, non ricominci da zero.']] },
    leichter: { t: 'Che cosa lo rende più facile', l: [
      ['Agganciala a qualcosa che c’è già', 'Dopo aver lavato i denti, dopo aver lavato i piatti, quando la porta è chiusa. Così non ti serve né una sveglia né una buona giornata.'],
      ['Comincia più in piccolo di quanto vorresti', 'Al massimo tre passi. Ciò che riesci a fare anche in una brutta giornata, resta.'],
      ['Rendila comoda', 'Metti il cavo di ricarica in corridoio e il libro sul cuscino. Si fa più volentieri ciò che è già pronto.'],
      ['Parlane con qualcuno', 'La tua persona di fiducia può sapere in che cosa ti eserciti e chiederti come va. Decidi tu che cosa raccontare. Lumen non le invia nulla al riguardo.']] },
    anders: { t: 'E se la tua giornata è diversa?', l: [
      ['Lavoro a turni', 'L’ora non è importante, l’ordine sì: tornare a casa, rallentare, via il telefono, dormire.'],
      ['Fine settimana e vacanze', 'Proprio i giorni liberi diventano facilmente lunghi. Mantieni almeno il primo e l’ultimo passo.'],
      ['In viaggio', 'In una camera d’albergo manca il posto abituale. Decidi prima dove starà il telefono e la sera chiama qualcuno.']] },
    glaube: ['Anche la fede ne vive', 'Da sempre i cristiani pregano a ore fisse, al mattino e alla sera. Questo non toglie nulla alla preghiera. Fa sì che ci sia anche nei giorni in cui non senti nulla.'],
    dauerQuelle: 'Sulla durata e sui giorni saltati: Singh e altri, 2024, e Lally e altri, 2010.', los: 'Crea ora una routine'
  },
  luecken: {
    fernandez: { z: '104 diari', t: 'Le ore vuote sono ore difficili', x: 'Alcuni ricercatori hanno letto i diari di uomini che volevano smettere con la pornografia. Uno scrisse che stare a letto senza nulla da fare era un forte stimolo. Per continuare puntavano per esempio su movimento, amici, un’occupazione e un sonno regolare.', q: 'Fernandez e altri, 2021' },
    bothe: { z: '2646 persone', t: 'La noia attira', x: 'Scacciare la noia è uno dei motivi per cui le persone guardano pornografia. Chi lo fa per questo tende a guardarla più spesso e a fare più fatica a controllarsi.', q: 'Bőthe e altri, 2021' },
    kowalczyk: { z: '108 persone', t: 'Il tempo non pianificato lo rende più difficile', x: 'In uno studio con persone che volevano liberarsi dagli oppioidi, nel gruppo senza farmaco aggiuntivo ha resistito meno a lungo chi aveva molto tempo non pianificato. Con un lavoro o persone di cui occuparsi è andata bene più a lungo.', q: 'Kowalczyk e altri, 2017' },
    bmc: { z: '910 503 persone', t: 'Una giornata ordinata fa bene', x: 'Un’analisi su 32 Paesi mostra che dove il ritmo abituale della giornata era disturbato, abbattimento e ansia erano un po’ più frequenti.', q: 'BMC Medicine, 2024' }
  },
  tragen: {
    wood: { z: 'Dal 35 al 43 %', t: 'Gran parte della giornata va avanti per abitudine', x: 'È la parte di ciò che alcuni studenti annotavano ora per ora che facevano quasi ogni giorno e per lo più nello stesso posto. Ciò in cui ti eserciti segna quindi gran parte della tua giornata.', q: 'Wood, Quinn e Kashy, 2002' },
    neal: { z: '5 studi', t: 'Le abitudini reggono quando manca la forza', x: 'In settimane d’esame impegnative, gli studenti facevano ancora più spesso ciò a cui erano ben abituati. Valeva per le buone e per le cattive abitudini. Per questo conviene esercitare prima quelle buone.', q: 'Neal, Wood e Drolet, 2013' },
    gollwitzer: { z: '94 test', t: 'Un momento fisso aiuta', x: 'Chi stabilisce in anticipo quando, dove e come farà qualcosa raggiunge più facilmente il suo obiettivo. La differenza era da media a grande. Proprio così è costruita una routine in Lumen: «Dopo aver lavato i piatti carico il telefono in corridoio.»', q: 'Gollwitzer e Sheeran, 2006' },
    galla: { z: '2274 persone', t: 'L’autocontrollo ha molto a che fare con l’abitudine', x: 'Chi sa controllarsi bene ha spesso anche buone abitudini e deve sforzarsi meno. I sei studi mostrano un legame. Non dimostrano quale sia la causa.', q: 'Galla e Duckworth, 2015' },
    singh: { z: 'Circa 2 mesi', t: 'Tanto ci vuole per molti', x: 'In un’analisi di 20 studi la durata mediana era tra 59 e 66 giorni, ad alcuni ne sono bastati 4, ad altri ne sono serviti 335. Al mattino e se scelte da sé, le abitudini diventavano di solito più forti.', q: 'Singh e altri, 2024' }
  }
};
