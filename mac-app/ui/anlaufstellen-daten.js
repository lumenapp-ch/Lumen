// Anlaufstellen: geprüfte Hilfsangebote, fest in Lumen eingebaut (nichts wird nachgeladen oder gesendet).
// Jede Stelle mit Quelle und Prüfdatum. Texte auf Deutsch, übersetzt über i18n. web/chat/mail können je Sprache verschieden sein ({ de, fr, it, en }).
// tags: gratis, anonym, 24h, christlich, online, englisch; sprachen: Sprachen des Angebots (falls bekannt)
window.LUMEN_ANLAUF = {
  geprueft: '2026-12-22',
  laender: [
    { id: 'ch', name: 'Schweiz' }, { id: 'de', name: 'Deutschland' }, { id: 'at', name: 'Österreich' },
    { id: 'fr', name: 'Frankreich' }, { id: 'it', name: 'Italien' },
    { id: 'gb', name: 'Grossbritannien' }, { id: 'ie', name: 'Irland' }, { id: 'us', name: 'USA' }, { id: 'ca', name: 'Kanada' }, { id: 'online', name: 'Online, überall' }
  ],
  gruppen: [
    { id: 'krise', name: 'Krise und Gespräch' }, { id: 'porno', name: 'Pornografie und Sexsucht' }, { id: 'seelsorge', name: 'Seelsorge' },
    { id: 'sucht', name: 'Sucht' }, { id: 'gruppen', name: 'Selbsthilfegruppen' }, { id: 'psyche', name: 'Psyche' },
    { id: 'jung', name: 'Junge Menschen' }, { id: 'familie', name: 'Familie' }, { id: 'gewalt', name: 'Gewalt' }
  ],
  // Länderkürzel aus den Geräteeinstellungen (CH, DE …) → Land in dieser Liste, sonst «online»
  landFuer(code) {
    const c = String(code || '').toLowerCase(), l = c === 'li' ? 'ch' : c;
    return this.laender.some(x => x.id === l) ? l : 'online';
  },
  // Krisentelefon (rund um die Uhr) und Notruf je Land, auch für die Krisen-Hilfe von Lumi
  krise: {
    ch: { name: 'Die Dargebotene Hand', tel: '143', not: '144 oder 112' },
    de: { name: 'TelefonSeelsorge', tel: '0800 111 0 111', not: '112' },
    at: { name: 'Telefonseelsorge', tel: '142', not: '144 oder 112' },
    fr: { name: 'Die nationale Suizidprävention', tel: '3114', not: '15 oder 112' },
    it: { name: 'Telefono Amico', tel: '02 2327 2327', not: '112' },
    gb: { name: 'Samaritans', tel: '116 123', not: '999 oder 112' },
    ie: { name: 'Samaritans', tel: '116 123', not: '112 oder 999' },
    us: { name: '988 Lifeline', tel: '988', not: '911' },
    ca: { name: '988 Helpline', tel: '988', not: '911' }
  },
  // Notfall-Kacheln oben (rot = Lebensgefahr)
  notfall: {
    ch: [
      { tel: '144', titel: 'Sanität', s: 'Lebensgefahr, Unfall', rot: true },
      { tel: '117', titel: 'Polizei', s: 'Akute Gefahr, Gewalt', rot: true },
      { tel: '143', titel: 'Die Dargebotene Hand', s: 'Tag und Nacht, anonym', mehr: 'krise-143' },
      { tel: '147', titel: 'Pro Juventute', s: 'Für junge Menschen, 24 Stunden', mehr: 'jung-147' }
    ],
    de: [
      { tel: '112', titel: 'Rettungsdienst und Feuerwehr', s: 'Lebensgefahr, Unfall', rot: true },
      { tel: '110', titel: 'Polizei', s: 'Akute Gefahr, Gewalt', rot: true },
      { tel: '0800 111 0 111', titel: 'TelefonSeelsorge', s: 'Tag und Nacht, gratis', mehr: 'de-ts' }
    ],
    at: [
      { tel: '144', titel: 'Rettung', s: 'Lebensgefahr, Unfall', rot: true },
      { tel: '133', titel: 'Polizei', s: 'Akute Gefahr, Gewalt', rot: true },
      { tel: '142', titel: 'Telefonseelsorge', s: 'Tag und Nacht, gratis', mehr: 'at-ts' },
      { tel: '147', titel: 'Rat auf Draht', s: 'Für junge Menschen, 24 Stunden', mehr: 'at-147' }
    ],
    fr: [
      { tel: '15', titel: 'SAMU', s: 'Lebensgefahr, Unfall', rot: true },
      { tel: '17', titel: 'Polizei', s: 'Akute Gefahr, Gewalt', rot: true },
      { tel: '112', titel: 'Europäischer Notruf', s: 'Lebensgefahr, auch auf Englisch', rot: true },
      { tel: '3114', titel: 'Suizidprävention', s: 'Tag und Nacht, gratis', mehr: 'fr-3114' }
    ],
    it: [
      { tel: '112', titel: 'Notruf', s: 'Lebensgefahr, Unfall', rot: true },
      { tel: '118', titel: 'Rettungsdienst', s: 'Medizinischer Notfall', rot: true },
      { tel: '02 2327 2327', titel: 'Telefono Amico', s: 'Tag und Nacht, gratis', mehr: 'it-ta' },
      { tel: '19696', titel: 'Telefono Azzurro', s: 'Für Kinder und Jugendliche, 24 Stunden', mehr: 'it-az' }
    ],
    gb: [
      { tel: '999', titel: 'Notruf', s: 'Lebensgefahr, Polizei, Rettung', rot: true },
      { tel: '116 123', titel: 'Samaritans', s: 'Tag und Nacht, gratis', mehr: 'gb-sam' },
      { tel: '0800 1111', titel: 'Childline', s: 'Für Kinder und Jugendliche, 24 Stunden', mehr: 'gb-child' }
    ],
    ie: [
      { tel: '112', titel: 'Notruf', s: 'Lebensgefahr, Polizei, Rettung', rot: true },
      { tel: '116 123', titel: 'Samaritans', s: 'Tag und Nacht, gratis', mehr: 'ie-sam' },
      { tel: '1800 66 66 66', titel: 'Childline', s: 'Für Kinder und Jugendliche', mehr: 'ie-child' }
    ],
    us: [
      { tel: '911', titel: 'Notruf', s: 'Lebensgefahr, Polizei, Rettung', rot: true },
      { tel: '988', titel: '988 Lifeline', s: 'Tag und Nacht, gratis', mehr: 'us-988' }
    ],
    ca: [
      { tel: '911', titel: 'Notruf', s: 'Lebensgefahr, Polizei, Rettung', rot: true },
      { tel: '988', titel: '988 Helpline', s: 'Tag und Nacht', mehr: 'ca-988' },
      { tel: '1 800 668 6868', titel: 'Kids Help Phone', s: 'Für junge Menschen, 24 Stunden', mehr: 'ca-khp' }
    ]
  },
  stellen: [
    // ---------- Schweiz ----------
    { id: 'krise-143', land: 'ch', gruppe: 'krise', name: 'Die Dargebotene Hand', tel: '143',
      text: 'Ein offenes Ohr bei Sorgen, Einsamkeit und Krisen, am Telefon, im Chat und per Mail. Ein Anruf kostet 20 Rappen. Auf Englisch: «Heart2Heart», 0800 143 000, täglich 18 bis 23 Uhr.',
      chat: { de: 'https://www.143.ch/chat-deutschschweiz/', it: 'https://www.143.ch/it/chat-svizzera-italiana/' },
      mail: { de: 'https://www.143.ch/mail-beratung/' },
      web: { de: 'https://www.143.ch/', fr: 'https://www.143.ch/fr/', it: 'https://www.143.ch/it/', en: 'https://www.143.ch/en/' },
      tags: ['anonym', '24h'], sprachen: 'DE · FR · IT · EN', quelle: '143.ch, ch.ch' },
    { id: 'krise-rkr', land: 'ch', gruppe: 'krise', name: 'Reden kann retten',
      text: 'Suizidprävention von Bund und Kantonen: Hilfe bei Suizidgedanken, für Angehörige und Hinterbliebene.',
      web: { de: 'https://www.reden-kann-retten.ch/', fr: 'https://www.parler-peut-sauver.ch/', it: 'https://www.parlare-puo-salvare.ch/' },
      tags: ['gratis'], sprachen: 'DE · FR · IT', quelle: 'reden-kann-retten.ch' },
    { id: 'seel-net', land: 'ch', gruppe: 'seelsorge', name: 'Seelsorge.net',
      text: 'Schriftliche Seelsorge der reformierten und katholischen Kirchen. Du schreibst dein Anliegen, eine Seelsorgerin oder ein Seelsorger antwortet dir persönlich und bleibt deine Ansprechperson.',
      mail: { de: 'https://www.seelsorge.net/neue-seelsorgeanfrage' }, mailText: 'Anliegen schreiben',
      web: { de: 'https://www.seelsorge.net/' }, tags: ['gratis', 'anonym', 'christlich'], sprachen: 'DE', quelle: 'seelsorge.net' },
    { id: 'seel-livenet', land: 'ch', gruppe: 'seelsorge', name: 'Livenet-Beratung',
      text: 'Christliche Lebensberatung: Fragen schriftlich stellen, Gebet und eine Liste mit Beratungsstellen. Offen für alle, unabhängig vom Glauben.',
      mail: { de: 'https://www.livenet-beratung.ch/frage' }, mailText: 'Frage stellen',
      web: { de: 'https://www.livenet-beratung.ch/' }, tags: ['christlich'], sprachen: 'DE', quelle: 'livenet-beratung.ch' },
    { id: 'seel-fsspx', land: 'ch', gruppe: 'seelsorge', name: 'Piusbruderschaft: Beichte und Begleitung',
      text: 'Priester der Priesterbruderschaft St. Pius X. für Beichte und geistliche Begleitung, mit Kapellen und Messzeiten in der ganzen Schweiz.',
      web: { de: 'https://fsspx.ch/de', fr: 'https://fsspx.ch/fr' }, tags: ['christlich'], sprachen: 'DE · FR', quelle: 'liberame.ch, fsspx.ch' },
    { id: 'seel-fssp', land: 'ch', gruppe: 'seelsorge', name: 'Petrusbruderschaft: Beichte und Begleitung',
      text: 'Priester der Priesterbruderschaft St. Petrus für Beichte und geistliche Begleitung, mit Kirchen und Messzeiten in der Schweiz.',
      web: { de: 'https://petrusbruderschaft.de/pages/wo-wir-sind/schweiz/messorte.php' }, tags: ['christlich'], sprachen: 'DE · FR', quelle: 'petrusbruderschaft.de' },
    { id: 'porno-escape', land: 'ch', gruppe: 'porno', name: 'ESCAPE.jetzt',
      text: 'Christliche Begleitung aus dem Pornokonsum: ein Jahr Einzelbegleitung mit unverbindlichem Erstgespräch, Freiheitsgruppen, Hilfe für Angehörige.',
      web: { de: 'https://www.escape.jetzt/' }, mail: { de: 'https://www.escape.jetzt/kontakt/' }, mailText: 'Kontakt aufnehmen',
      tags: ['christlich'], sprachen: 'DE', quelle: 'escape.jetzt, jesus.ch' },
    { id: 'porno-frei', land: 'ch', gruppe: 'porno', name: 'Porno-frei.ch',
      text: '«30 Tage pornofrei»: einen Monat lang jeden Tag eine ermutigende Mail. Dazu Informationen und Schweizer Adressen für Beratung und Gruppen, auch für Ehefrauen.',
      web: { de: 'https://porno-frei.ch/' }, tags: ['gratis', 'christlich'], sprachen: 'DE', quelle: 'porno-frei.ch' },
    { id: 'porno-reinfrei', land: 'ch', gruppe: 'porno', name: 'Rein und Frei',
      text: 'Christlicher Coach für Männer: Gratis-Gruppe «Siegreiche Männer» mit Live-Calls, Chat und Videokurs, dazu ein Coaching gegen Bezahlung und eine Gebetsgruppe.',
      web: { de: 'https://reinundfrei.ch/' }, tags: ['christlich', 'online'], sprachen: 'DE', quelle: 'reinundfrei.ch' },
    { id: 'porno-virtus', land: 'ch', gruppe: 'porno', name: 'Virtus',
      text: 'App der Katholischen Jugendbewegung (KJB): Vorsätze und Gewohnheiten festhalten, überprüfen und mit einem Rechenschaftspartner dranbleiben.',
      web: { de: 'https://virtus-tracker.web.app/' }, webText: 'App öffnen', tags: ['christlich'], quelle: 'liberame.ch, virtus-tracker.web.app' },
    { id: 'sucht-safezone', land: 'ch', gruppe: 'sucht', name: 'SafeZone.ch',
      text: 'Online-Suchtberatung von Bund und Kantonen: Alkohol, Glücksspiel, Online- und Kaufsucht und weitere. Antwort innert drei Arbeitstagen, mit Selbsttests.',
      mail: { de: 'https://www.safezone.ch/de/', fr: 'https://www.safezone.ch/fr/', it: 'https://www.safezone.ch/it/' }, mailText: 'Beratung online',
      tags: ['gratis', 'anonym', 'online'], sprachen: 'DE · FR · IT', quelle: 'bag.admin.ch, safezone.ch' },
    { id: 'sucht-aa', land: 'ch', gruppe: 'sucht', name: 'Anonyme Alkoholiker', tel: '0848 848 885',
      text: 'Selbsthilfegruppen in der ganzen Schweiz für Menschen, die mit dem Trinken aufhören wollen. Telefon rund um die Uhr.',
      web: { de: 'https://www.anonyme-alkoholiker.ch/' }, tags: ['anonym', '24h'], quelle: 'zh.ch' },
    { id: 'gr-ch', land: 'ch', gruppe: 'gruppen', name: 'Selbsthilfe Schweiz', tel: '061 333 86 01',
      text: 'Vermittelt Gruppen in deiner Region, auch zu Sex- und Liebessucht (zum Beispiel SA, SLAA). Der erste Kontakt läuft über ein regionales Selbsthilfezentrum.',
      web: { de: 'https://www.selbsthilfeschweiz.ch/shch/de/selbsthilfeangebote/suche.html', fr: 'https://www.selbsthilfeschweiz.ch/shch/fr.html', it: 'https://www.selbsthilfeschweiz.ch/shch/it.html' }, webText: 'Gruppe suchen',
      tags: ['gratis'], sprachen: 'DE · FR · IT', quelle: 'bag.admin.ch, selbsthilfeschweiz.ch' },
    { id: 'gr-zh', land: 'ch', gruppe: 'gruppen', name: 'Selbsthilfe Zürich', tel: '043 288 88 88',
      text: 'Kennt die Gruppen im Raum Zürich, darunter Sexaholics Anonymous und SLAA (auch online), und hilft bei der Kontaktaufnahme.',
      web: { de: 'https://www.pukzh.ch/sites/default/assets/File/Flyer_Selbsthilfe_Z%C3%BCrich.pdf' }, webText: 'Flyer mit Gruppen', tags: ['gratis'], sprachen: 'DE', quelle: 'Gruppenliste Selbsthilfe Zürich 2025' },
    { id: 'psy-pms', land: 'ch', gruppe: 'psyche', name: 'Pro Mente Sana', tel: '0848 800 858',
      text: 'Beratungstelefon für Menschen mit psychischen Belastungen und ihre Angehörigen: Fragen zu Gesundheit, Recht und Hilfsangeboten.',
      web: { de: 'https://promentesana.ch/', it: 'https://promentesana.ch/it/', en: 'https://promentesana.ch/english' }, quelle: 'promentesana.ch' },
    { id: 'psy-vbg', land: 'ch', gruppe: 'psyche', name: 'Beratung und Therapie',
      text: 'Verzeichnis christlicher Fachleute für psychologische Beratung, Psychotherapie, Psychiatrie und Supervision, herausgegeben vom Netzwerk «Psychologie und Glaube» der VBG.',
      web: { de: 'https://www.beratungundtherapie.ch/', fr: 'https://www.conseilettherapie.ch/' }, webText: 'Fachperson suchen', tags: ['christlich'], sprachen: 'DE · FR', quelle: 'beratungundtherapie.ch, liberame.ch' },
    { id: 'jung-147', land: 'ch', gruppe: 'jung', name: 'Pro Juventute 147', tel: '147',
      text: 'Beratung für Kinder und Jugendliche: Telefon rund um die Uhr, WhatsApp täglich 7.30 bis 22 Uhr, Mail an beratung@147.ch, Peer-Chat am Abend.',
      web: { de: 'https://www.147.ch/de/', fr: 'https://www.147.ch/fr/', it: 'https://www.147.ch/it/' },
      tags: ['gratis', '24h'], sprachen: 'DE · FR · IT', quelle: '147.ch' },
    { id: 'fam-enr', land: 'ch', gruppe: 'familie', name: 'Elternnotruf', tel: '0848 35 45 55',
      text: 'Hilfe für Eltern und Bezugspersonen bei Erziehungsfragen, Stress und Krisen. Telefon rund um die Uhr, dazu Mail und Chat.',
      web: { de: 'https://www.elternnotruf.ch/', en: 'https://www.elternnotruf.ch/en/' }, mail: { de: 'https://mailberatung.elternnotruf.ch/' },
      tags: ['gratis', 'anonym', '24h'], quelle: 'elternnotruf.ch' },
    { id: 'gew-142', land: 'ch', gruppe: 'gewalt', name: 'Opferhilfe 142', tel: '142',
      text: 'Für alle, die körperliche, psychische oder sexuelle Gewalt erlebt haben, und ihre Angehörigen. Eine Anzeige ist nicht nötig. Bei akuter Gefahr: 117.',
      web: { de: 'https://www.opferhilfe-schweiz.ch/de/', fr: 'https://www.opferhilfe-schweiz.ch/fr/', it: 'https://www.opferhilfe-schweiz.ch/it/', en: 'https://www.opferhilfe-schweiz.ch/en/' }, tags: ['gratis', '24h'], quelle: 'sg.ch, beobachter.ch' },
    { id: 'tox-145', land: 'ch', gruppe: 'krise', name: 'Tox Info Suisse', tel: '145',
      text: 'Notfallnummer bei Vergiftungen und Verdacht auf Vergiftung.', web: { de: 'https://www.toxinfo.ch/' }, tags: ['24h'], quelle: 'bag.admin.ch, ch.ch' },

    // ---------- Deutschland ----------
    { id: 'de-ts', land: 'de', gruppe: 'krise', name: 'TelefonSeelsorge', tel: '0800 111 0 111',
      text: 'Getragen von evangelischer und katholischer Kirche: am Telefon (auch 0800 111 0 222 und 116 123), im Chat und per Mail, rund um die Uhr.',
      web: { de: 'https://www.telefonseelsorge.de/' }, tags: ['gratis', 'anonym', '24h', 'christlich'], quelle: 'telefonseelsorge.de' },
    { id: 'de-wk', land: 'de', gruppe: 'porno', name: 'Weisses Kreuz',
      text: 'Lebens- und Beziehungsberatung nach christlichen Werten, auch zum Thema Internet-Sexsucht. Beratungsstellen in ganz Deutschland, teils per Telefon, Mail oder Video.',
      web: { de: 'https://www.weisses-kreuz.de/' }, tags: ['christlich'], sprachen: 'DE', quelle: 'weisses-kreuz.de' },
    { id: 'de-caritas', land: 'de', gruppe: 'sucht', name: 'Caritas Online-Suchtberatung',
      text: 'Anonyme Online-Beratung der Caritas bei Suchtfragen, mit Chat.',
      mail: { de: 'https://www.caritas.de/hilfeundberatung/onlineberatung/suchtberatung/start' }, mailText: 'Beratung online',
      tags: ['gratis', 'anonym', 'online', 'christlich'], quelle: 'caritas.de' },
    { id: 'de-fands', land: 'de', ueberall: true, vorne: 1, gruppe: 'porno', name: 'Free & Strong (freeXstrong)',
      text: 'Christliches 12-Wochen-Programm für Männer in festen Kleingruppen, vor Ort oder online, mit Videokurs, Rechenschaftspartner und SOS-Anruf. Drei Module gratis.',
      web: { de: 'https://freeandstrong.de/' }, tags: ['christlich', 'online'], sprachen: 'DE', quelle: 'freeandstrong.de, liberame.ch' },
    { id: 'de-freeindeed', land: 'de', ueberall: true, vorne: 2, gruppe: 'porno', name: 'free!ndeed',
      text: 'Christlicher Verein für Freiheit von Pornografie, überkonfessionell und auch mit katholischen Gemeinden: Kurse, Freiheitsgruppen und Erstgespräch (zurzeit eingeschränkt).',
      web: { de: 'https://free-indeed.de/', fr: 'https://free-indeed.fr/' }, tags: ['christlich'], sprachen: 'DE · FR', quelle: 'free-indeed.de, die-tagespost.de' },
    { id: 'de-gendavid', land: 'de', ueberall: true, gruppe: 'porno', name: 'Generation David',
      text: 'Online-Kurs von free!ndeed für Männer nach biblischen Grundsätzen, mit einem Rechenschaftspartner. Etwa 59 Euro.',
      web: { de: 'https://free-indeed.de/generation-david/' }, tags: ['christlich', 'online'], sprachen: 'DE', quelle: 'liberame.ch, free-indeed.de' },
    { id: 'de-genesther', land: 'de', ueberall: true, gruppe: 'porno', name: 'Generation Esther',
      text: 'Derselbe Weg von free!ndeed für Frauen. Etwa 49 Euro.',
      web: { de: 'https://free-indeed.de/generation-esther-movement/' }, tags: ['christlich', 'online'], sprachen: 'DE', quelle: 'liberame.ch, free-indeed.de' },
    { id: 'de-digisucht', land: 'de', gruppe: 'sucht', name: 'DigiSucht',
      text: 'Kostenlose Online-Suchtberatung der Bundesländer, auch bei Mediensucht, mit Chat und Terminen bei einer Beratungsstelle.',
      web: { de: 'https://www.suchtberatung.digital/' }, tags: ['gratis', 'anonym', 'online'], sprachen: 'DE', quelle: 'freivonx.de, suchtberatung.digital' },
    { id: 'de-kathberatung', land: 'de', gruppe: 'familie', name: 'Katholische Beratung',
      text: 'Ehe-, Familien- und Lebensberatungsstellen der Bistümer in ganz Deutschland, dazu Online-Beratung.',
      web: { de: 'https://www.katholische-beratung.de/beratung/beratungsstellensuche' }, webText: 'Stelle suchen', tags: ['christlich'], sprachen: 'DE', quelle: 'katholische-beratung.de' },

    // ---------- Österreich ----------
    { id: 'at-ts', land: 'at', gruppe: 'krise', name: 'Telefonseelsorge', tel: '142',
      text: 'Rund um die Uhr am Telefon, Chat täglich 16 bis 23 Uhr, auch per Mail und WhatsApp. Getragen von den Diözesen und Partnern.',
      web: { de: 'https://www.telefonseelsorge.at/' }, tags: ['gratis', '24h', 'christlich'], quelle: 'telefonseelsorge.at, oesterreich.gv.at' },
    { id: 'at-147', land: 'at', gruppe: 'jung', name: 'Rat auf Draht', tel: '147',
      text: 'Für Kinder, Jugendliche und junge Erwachsene, rund um die Uhr.', web: { de: 'https://www.rataufdraht.at/' }, tags: ['gratis', 'anonym', '24h'], quelle: 'rataufdraht.at' },
    { id: 'at-116006', land: 'at', gruppe: 'gewalt', name: 'Opfer-Notruf', tel: '116 006',
      text: 'Beratung für Opfer von Straftaten.', web: { de: 'https://www.opfer-notruf.at/' }, tags: ['gratis'], quelle: 'oesterreich.gv.at' },
    { id: 'at-safersurfing', land: 'at', gruppe: 'porno', name: 'Safersurfing', tel: '+43 2236 864 327',
      text: 'Verein für Kinderschutz im Internet und Hilfe bei Pornografiesucht, auch für Angehörige. Gratis.',
      web: { de: 'https://www.safersurfing.org/' }, tags: ['gratis'], sprachen: 'DE', quelle: 'safersurfing.org, liberame.ch' },

    // ---------- Frankreich ----------
    { id: 'fr-fsj', land: 'fr', gruppe: 'jung', name: 'Fil Santé Jeunes', tel: '0 800 235 236',
      text: 'Für junge Menschen von 12 bis 25 Jahren, täglich 9 bis 23 Uhr, auch im Chat.', web: { de: 'https://www.filsantejeunes.com/' }, tags: ['gratis', 'anonym'], sprachen: 'FR', quelle: 'sante.fr' },
    { id: 'fr-dis', land: 'fr', gruppe: 'sucht', name: 'Drogues Info Service', tel: '0 800 23 13 13',
      text: 'Hilfe bei Drogen und Alkohol, täglich 8 bis 2 Uhr. Bei Glücksspiel: Joueurs Info Service, 09 74 75 13 13.', web: { de: 'https://www.drogues-info-service.fr/' }, tags: ['gratis', 'anonym'], sprachen: 'FR', quelle: 'sante.fr' },
    { id: 'fr-libre', land: 'fr', gruppe: 'porno', name: 'Libre pour aimer',
      text: 'Katholischer 40-Tage-Weg zur inneren Freiheit, mit Begleitung per Mail oder gratis in der App «Prier Aujourd’hui».',
      web: { de: 'https://librepouraimer.com/' }, tags: ['christlich', 'gratis'], sprachen: 'FR', quelle: 'librepouraimer.com, liberame.ch' },
    { id: 'fr-coeur', land: 'fr', gruppe: 'porno', name: 'Cœur Hackeur',
      text: 'Begleitung bei Pornografiesucht, einzeln oder in Gruppen per Video, auch für Partner und Eltern.',
      web: { de: 'https://www.coeur-hackeur.fr/' }, tags: ['online'], sprachen: 'FR', quelle: 'coeur-hackeur.fr, liberame.ch' },

    { id: 'fr-3114', land: 'fr', gruppe: 'krise', name: '3114', tel: '3114',
      text: 'Nationale Nummer zur Suizidprävention, rund um die Uhr, auch für Angehörige. Fachleute hören zu und helfen weiter.', web: { de: 'https://www.sante.fr/le-numero-national-de-prevention-du-suicide-0' }, tags: ['gratis', '24h'], sprachen: 'FR', quelle: 'sante.fr' },

    // ---------- Italien ----------
    { id: 'it-ta', land: 'it', gruppe: 'krise', name: 'Telefono Amico', tel: '02 2327 2327',
      text: 'Zuhören rund um die Uhr. WhatsApp 324 011 72 52, täglich 18 bis 21 Uhr.', web: { de: 'https://www.telefonoamico.it/' }, tags: ['gratis', '24h'], sprachen: 'IT', quelle: 'telefonoamico.it' },
    { id: 'it-az', land: 'it', gruppe: 'jung', name: 'Telefono Azzurro', tel: '19696',
      text: 'Für Kinder, Jugendliche und Familien, rund um die Uhr. Kindernotruf: 114.', web: { de: 'https://azzurro.it/' }, tags: ['gratis', '24h'], sprachen: 'IT', quelle: 'azzurro.it' },
    { id: 'it-1522', land: 'it', gruppe: 'gewalt', name: '1522', tel: '1522',
      text: 'Nationale Nummer gegen Gewalt und Stalking, rund um die Uhr.', web: { de: 'https://www.1522.eu/' }, tags: ['gratis', '24h'], sprachen: 'IT', quelle: 'istat.it' },

    // ---------- Grossbritannien ----------
    { id: 'gb-sam', land: 'gb', gruppe: 'krise', name: 'Samaritans', tel: '116 123',
      text: 'Ein offenes Ohr bei Sorgen und Krisen, rund um die Uhr. Bei dringenden gesundheitlichen Fragen: NHS, Telefon 111.', web: { de: 'https://www.samaritans.org/' }, tags: ['gratis', '24h'], sprachen: 'EN', quelle: 'samaritans.org, annafreud.org' },
    { id: 'gb-child', land: 'gb', gruppe: 'jung', name: 'Childline', tel: '0800 1111',
      text: 'Für alle unter 19 Jahren, rund um die Uhr am Telefon und im Chat.', web: { de: 'https://www.childline.org.uk/' }, tags: ['gratis', '24h'], sprachen: 'EN', quelle: 'childline.org.uk, annafreud.org' },

    // ---------- Irland ----------
    { id: 'ie-sam', land: 'ie', gruppe: 'krise', name: 'Samaritans', tel: '116 123',
      text: 'Ein offenes Ohr bei Sorgen und Krisen, rund um die Uhr.', web: { de: 'https://www.samaritans.org/' }, tags: ['gratis', '24h'], sprachen: 'EN', quelle: 'hse.ie' },
    { id: 'ie-text', land: 'ie', gruppe: 'krise', name: 'Text About It',
      text: 'Hilfe per SMS, rund um die Uhr: Schick das Wort HELLO an 50808.', web: { de: 'https://www2.hse.ie/mental-health/services-support/get-urgent-help/' }, tags: ['gratis', '24h'], sprachen: 'EN', quelle: 'hse.ie' },
    { id: 'ie-child', land: 'ie', gruppe: 'jung', name: 'Childline', tel: '1800 66 66 66',
      text: 'Für Kinder und Jugendliche, am Telefon und im Chat.', web: { de: 'https://www.childline.ie/' }, tags: ['gratis'], sprachen: 'EN', quelle: 'hse.ie' },

    // ---------- USA ----------
    { id: 'us-988', land: 'us', gruppe: 'krise', name: '988 Lifeline', tel: '988',
      text: 'Hilfe bei Suizidgedanken und seelischer Not, rund um die Uhr am Telefon, per SMS an 988 und im Chat. Auch auf Spanisch.', web: { de: 'https://988lifeline.org/' }, tags: ['gratis', '24h'], sprachen: 'EN · ES', quelle: 'samhsa.gov, 988lifeline.org' },
    { id: 'us-samhsa', land: 'us', gruppe: 'sucht', name: 'SAMHSA National Helpline', tel: '1 800 662 4357',
      text: 'Vermittelt bei Sucht und seelischen Problemen Behandlung und Gruppen in deiner Nähe, rund um die Uhr. Keine Beratung am Telefon.', web: { de: 'https://www.samhsa.gov/find-help/helplines/national-helpline' }, tags: ['gratis', '24h'], sprachen: 'EN · ES', quelle: 'samhsa.gov' },
    { id: 'us-childhelp', land: 'us', gruppe: 'gewalt', name: 'Childhelp', tel: '1 800 422 4453',
      text: 'Hilfe bei Gewalt gegen Kinder, rund um die Uhr am Telefon, per SMS und im Chat.', web: { de: 'https://www.childhelphotline.org/' }, tags: ['24h'], sprachen: 'EN · ES', quelle: 'childhelphotline.org' },

    // ---------- Kanada ----------
    { id: 'ca-988', land: 'ca', gruppe: 'krise', name: '988 Helpline', tel: '988',
      text: 'Hilfe bei Suizidgedanken, rund um die Uhr am Telefon und per SMS an 988, auf Englisch und Französisch.', web: { de: 'https://988.ca/', fr: 'https://988.ca/fr/a-propos-de-nous' }, tags: ['24h'], sprachen: 'EN · FR', quelle: 'canada.ca' },
    { id: 'ca-khp', land: 'ca', gruppe: 'jung', name: 'Kids Help Phone', tel: '1 800 668 6868',
      text: 'Für junge Menschen von 5 bis 29 Jahren, rund um die Uhr. Per SMS: Schick das Wort CONNECT an 686868.', web: { de: 'https://kidshelpphone.ca/' }, tags: ['gratis', '24h'], sprachen: 'EN · FR', quelle: 'canada.ca' },

    // ---------- Online, überall ----------
    // «auch»: erscheint zusätzlich in diesen Ländern
    { id: 'on-ir', land: 'online', auch: ['gb', 'ie', 'us', 'ca'], gruppe: 'porno', name: 'Integrity Restored',
      text: 'Katholische Hilfe bei Pornografie für Betroffene und Ehepartner.', web: { de: 'https://www.integrityrestored.com/' }, tags: ['christlich', 'englisch'], sprachen: 'EN', quelle: 'usccb.org' },
    { id: 'on-cir', land: 'online', auch: ['gb', 'ie', 'us', 'ca'], gruppe: 'porno', name: 'Catholic in Recovery',
      text: 'Katholische Zwölf-Schritte-Gruppen online, auch für Pornografie und für Angehörige.', web: { de: 'https://catholicinrecovery.com/' }, tags: ['christlich', 'englisch', 'online'], sprachen: 'EN', quelle: 'usccb.org' },
    { id: 'on-ex90', land: 'online', auch: ['gb', 'ie', 'us', 'ca'], gruppe: 'porno', name: 'Exodus 90',
      text: 'Katholisches 90-Tage-Programm für Männer in kleinen Gruppen.', web: { de: 'https://exodus90.com/' }, tags: ['christlich', 'englisch'], sprachen: 'EN', quelle: 'usccb.org' },
    { id: 'on-fi', land: 'online', auch: ['gb', 'ie', 'us', 'ca'], gruppe: 'porno', name: 'Free Indeed!',
      text: 'Christliche App mit Gemeinschaft und Werkzeugen gegen Pornografie, gratis mit freiwilligem Abo.', web: { de: 'https://apps.apple.com/app/free-indeed/id1669226287' }, webText: 'Im App Store', tags: ['christlich', 'englisch'], sprachen: 'EN', quelle: 'apps.apple.com' },
    { id: 'on-strive', land: 'online', auch: ['gb', 'ie', 'us', 'ca'], gruppe: 'porno', name: 'Strive 21',
      text: '21 Tage mit täglichem Video und einer Aufgabe, mit dem katholischen Autor Matt Fradd. Gratis.',
      web: { de: 'https://www.covenanteyes.com/strive/' }, tags: ['christlich', 'gratis', 'englisch'], sprachen: 'EN', quelle: 'covenanteyes.com, liberame.ch' },
    { id: 'on-ct', land: 'online', auch: ['gb', 'ie', 'us', 'ca'], gruppe: 'psyche', name: 'CatholicTherapists.com',
      text: 'Verzeichnis katholischer Therapeuten, viele auch per Video.',
      web: { de: 'https://www.catholictherapists.com/' }, webText: 'Fachperson suchen', tags: ['christlich', 'englisch', 'online'], sprachen: 'EN', quelle: 'catholictherapists.com' },
    { id: 'de-fsspx', land: 'de', gruppe: 'seelsorge', name: 'Piusbruderschaft: Beichte und Begleitung',
      text: 'Priester der Priesterbruderschaft St. Pius X. für Beichte und geistliche Begleitung, mit Kapellen und Messzeiten in ganz Deutschland.',
      web: { de: 'https://fsspx.de/de/priorate-und-messzentren' }, tags: ['christlich'], sprachen: 'DE', quelle: 'fsspx.de' },
    { id: 'de-fssp', land: 'de', gruppe: 'seelsorge', name: 'Petrusbruderschaft: Beichte und Begleitung',
      text: 'Priester der Priesterbruderschaft St. Petrus für Beichte und geistliche Begleitung, mit Kirchen und Messzeiten in ganz Deutschland.',
      web: { de: 'https://petrusbruderschaft.de/pages/wo-wir-sind/deutschland/messorte.php' }, tags: ['christlich'], sprachen: 'DE', quelle: 'petrusbruderschaft.de' },
    { id: 'at-fsspx', land: 'at', gruppe: 'seelsorge', name: 'Piusbruderschaft: Beichte und Begleitung',
      text: 'Priester der Priesterbruderschaft St. Pius X. für Beichte und geistliche Begleitung, mit Kapellen und Messzeiten in ganz Österreich.',
      web: { de: 'https://fsspx.at/de/priorate-und-messzentren' }, tags: ['christlich'], sprachen: 'DE', quelle: 'fsspx.at' },
    { id: 'at-fssp', land: 'at', gruppe: 'seelsorge', name: 'Petrusbruderschaft: Beichte und Begleitung',
      text: 'Priester der Priesterbruderschaft St. Petrus für Beichte und geistliche Begleitung, mit Kirchen und Messzeiten in Österreich.',
      web: { de: 'https://petrusbruderschaft.de/pages/wo-wir-sind/oesterreich/messorte.php' }, tags: ['christlich'], sprachen: 'DE', quelle: 'petrusbruderschaft.de' },
    { id: 'fr-fsspx', land: 'fr', gruppe: 'seelsorge', name: 'Piusbruderschaft: Beichte und Begleitung',
      text: 'Priester der Priesterbruderschaft St. Pius X. für Beichte und geistliche Begleitung, mit Kapellen und Messzeiten in ganz Frankreich.',
      web: { fr: 'https://laportelatine.org/lieux' }, tags: ['christlich'], sprachen: 'FR', quelle: 'laportelatine.org' },
    { id: 'fr-fssp', land: 'fr', gruppe: 'seelsorge', name: 'Petrusbruderschaft: Beichte und Begleitung',
      text: 'Priester der Priesterbruderschaft St. Petrus für Beichte und geistliche Begleitung, mit Kirchen und Messzeiten in Frankreich.',
      web: { fr: 'https://www.fssp.fr/nous-decouvrir/ou-nous-trouver/' }, tags: ['christlich'], sprachen: 'FR', quelle: 'fssp.fr' },
    { id: 'it-fsspx', land: 'it', gruppe: 'seelsorge', name: 'Piusbruderschaft: Beichte und Begleitung',
      text: 'Priester der Priesterbruderschaft St. Pius X. für Beichte und geistliche Begleitung, mit Kapellen und Messzeiten in ganz Italien.',
      web: { it: 'https://fsspx.it/' }, tags: ['christlich'], sprachen: 'IT', quelle: 'fsspx.news' },
    { id: 'it-fssp', land: 'it', gruppe: 'seelsorge', name: 'Petrusbruderschaft: Beichte und Begleitung',
      text: 'Priester der Priesterbruderschaft St. Petrus für Beichte und geistliche Begleitung, mit Kirchen und Messzeiten weltweit, auch in Italien.',
      web: { de: 'https://www.fssp.org/de/wo-wir-sind/hauser-und-apostolate/', fr: 'https://www.fssp.org/fr/nous-trouver/maisons-et-apostolats/', en: 'https://www.fssp.org/en/find-us/where-are-we/' }, tags: ['christlich'], sprachen: 'IT', quelle: 'fssp.org' },
    { id: 'on-fsspx', land: 'online', auch: ['gb', 'ie', 'us', 'ca'], gruppe: 'seelsorge', name: 'Piusbruderschaft weltweit',
      text: 'Messorte und Priester der Priesterbruderschaft St. Pius X. weltweit, für Beichte und geistliche Begleitung.',
      web: { de: 'https://fsspx.news/de/messorte', fr: 'https://fsspx.news/fr/centres-messe', en: 'https://fsspx.news/en/mass-centers-and-schools' }, tags: ['christlich'], quelle: 'liberame.ch' },
    { id: 'on-fssp', land: 'online', auch: ['gb', 'ie', 'us', 'ca'], gruppe: 'seelsorge', name: 'Petrusbruderschaft weltweit',
      text: 'Häuser und Messorte der Priesterbruderschaft St. Petrus auf der ganzen Welt, für Beichte und geistliche Begleitung.',
      web: { de: 'https://www.fssp.org/de/wo-wir-sind/hauser-und-apostolate/', fr: 'https://www.fssp.org/fr/nous-trouver/maisons-et-apostolats/', en: 'https://www.fssp.org/en/find-us/where-are-we/' }, tags: ['christlich'], sprachen: 'DE · FR · EN', quelle: 'fssp.org' },
    { id: 'on-sa', land: 'online', auch: ['gb', 'ie', 'us', 'ca'], gruppe: 'gruppen', name: 'Sexaholics Anonymous',
      text: 'Weltweite Zwölf-Schritte-Gemeinschaft bei Sexsucht, mit Treffen vor Ort und online.', web: { de: 'https://www.sa.org/' }, tags: ['gratis', 'anonym', 'englisch'], quelle: 'usccb.org, sa.org' },
    { id: 'on-ftnd', land: 'online', auch: ['gb', 'ie', 'us', 'ca'], gruppe: 'porno', name: 'Fight the New Drug',
      text: 'Nicht religiös: Aufklärung über die Folgen von Pornografie, mit dem Begleitprogramm Fortify.', web: { de: 'https://fightthenewdrug.org/' }, tags: ['englisch'], sprachen: 'EN', quelle: 'usccb.org' }
  ]
};
