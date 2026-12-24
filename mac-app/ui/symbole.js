/* Symbole (Linie 1.7, 24er Raster) und Farbkacheln für Seitenleiste, Startseite und Werkzeuge */
window.LUMEN_SYM = {
 zuhause:'<path d="M3.5 11 12 4l8.5 7"/><path d="M5.5 9.5V20h13V9.5"/><path d="M9 15.2a4.2 4.2 0 0 1 6 0"/><path d="M10.6 17a1.9 1.9 0 0 1 2.8 0"/><circle cx="12" cy="18.6" r=".5"/>',
 home:'<path d="M3.5 10.5 12 4l8.5 6.5"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5.5h4V20"/>',
 tagebuch:'<path d="M6 3.5h11a1.5 1.5 0 0 1 1.5 1.5v14a1.5 1.5 0 0 1-1.5 1.5H6z"/><path d="M6 3.5v17M9.5 8h5.5M9.5 11.5h4"/><path d="M14.5 3.5v6l1.5-1.2 1.5 1.2v-6" />',
 heute:'<ellipse cx="12" cy="4.3" rx="5" ry="1.7"/><circle cx="12" cy="11" r="3.6"/><path d="M5 21c.9-3.6 3.7-5.6 7-5.6s6.1 2 7 5.6"/>',
 bibel:'<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z"/><path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19"/><path d="M12 6.5v7.5M9.3 9h5.4"/>',
 beichte:'<path d="M12 2v4M10 4h4"/><path d="M5 21V11l7-5 7 5v10"/><path d="M10 21v-5a2 2 0 0 1 4 0v5"/><path d="M3 21h18"/>',
 anlaufstellen:'<path d="M5 5.2c.9-.9 2.2-.8 2.9.2l1.5 2.3c.5.8.4 1.7-.3 2.3l-1 1a11 11 0 0 0 4.9 4.9l1-1c.6-.7 1.5-.8 2.3-.3l2.3 1.5c1 .7 1.1 2 .2 2.9l-1 1c-.9.8-2 1.1-3.2.7C9.3 18.9 5.1 14.7 3.3 9.4c-.4-1.2-.1-2.3.7-3.2z"/><path d="M16.5 10.5s-4-2.3-4-4.9a2.1 2.1 0 0 1 4-1 2.1 2.1 0 0 1 4 1c0 2.6-4 4.9-4 4.9z"/>',
 begleiten:'<circle cx="9" cy="7" r="2.6"/><path d="M3.5 19.5v-2.2a5.5 5.5 0 0 1 9.2-4.1"/><path d="M17 20.5s-4-2.4-4-5.4a2.2 2.2 0 0 1 4-1.3 2.2 2.2 0 0 1 4 1.3c0 3-4 5.4-4 5.4z"/>',
 kurs:'<circle cx="8" cy="6.5" r="2.3"/><circle cx="16" cy="6.5" r="2.3"/><path d="M4 20v-4.5a4 4 0 0 1 8 0V20M12 20v-4.5a4 4 0 0 1 8 0V20"/>',
 programm:'<path d="M12 5 2.5 9.5 12 14l9.5-4.5z"/><path d="M6.5 11.5v4.5c0 1.4 2.5 2.7 5.5 2.7s5.5-1.3 5.5-2.7v-4.5"/><path d="M21.5 9.5V15"/>',
 kalender:'<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/><circle cx="12" cy="15" r="1.6" fill="currentColor" stroke="none"/>',
 mail:'<rect x="3" y="5.5" width="18" height="13" rx="3"/><path d="m4 7.5 8 5.5 8-5.5"/>',
 karte:'<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>',
 dokumente:'<path d="M14 3H7.5A1.5 1.5 0 0 0 6 4.5v15A1.5 1.5 0 0 0 7.5 21h9a1.5 1.5 0 0 0 1.5-1.5V7z"/><path d="M14 3v4h4M9 12h6M9 15.5h6M9 9h2"/>',
 uebersetzer:'<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h7A1.5 1.5 0 0 1 14 5.5v5a1.5 1.5 0 0 1-1.5 1.5H9l-3 2.5V12h-.5A1.5 1.5 0 0 1 4 10.5z"/><path d="M14 9h4.5a1.5 1.5 0 0 1 1.5 1.5v5a1.5 1.5 0 0 1-1.5 1.5H18v2.5L15 17h-3.5a1.5 1.5 0 0 1-1.5-1.5V14"/><path d="M7 9.5l2-4 2 4M7.6 8.3h2.8"/>',
 nachschlagen:'<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v13H5.5A1.5 1.5 0 0 0 4 18.5z"/><path d="M4 18.5A1.5 1.5 0 0 0 5.5 20H10"/><circle cx="16" cy="14" r="3.5"/><path d="m18.6 16.6 2.4 2.4"/><path d="M11 4h5.5A1.5 1.5 0 0 1 18 5.5V9"/>',
 dateitresor:'<rect x="3.5" y="5" width="17" height="14.5" rx="2.5"/><circle cx="12" cy="12.25" r="3.2"/><path d="M12 9.05v1.2M12 14.25v1.2M8.8 12.25H10M14 12.25h1.2M6.5 19.5V21M17.5 19.5V21"/>',
 notizen:'<path d="M5.5 4.5A1.5 1.5 0 0 1 7 3h10a1.5 1.5 0 0 1 1.5 1.5V14l-5.5 7H7a1.5 1.5 0 0 1-1.5-1.5z"/><path d="M18.5 14H14.5a1.5 1.5 0 0 0-1.5 1.5V21"/><path d="M9 8h6M9 11.5h4"/>',
 haushalt:'<path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H17a1.5 1.5 0 0 1 1.5 1.5V8"/><rect x="4" y="8" width="16.5" height="11.5" rx="2.5"/><path d="M20.5 12h-4a1.75 1.75 0 0 0 0 3.5h4"/><circle cx="16.6" cy="13.75" r=".6" fill="currentColor" stroke="none"/>',
 kontakte:'<rect x="4.5" y="3" width="15" height="18" rx="3"/><circle cx="12" cy="10" r="2.8"/><path d="M8 17.2c.8-2 2.2-3 4-3s3.2 1 4 3"/><path d="M19.5 7.5h1.5M19.5 12h1.5M19.5 16.5h1.5"/>',
 aufgaben:'<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="m8 12.3 2.7 2.7L16.2 9.5"/>',
 rechner:'<rect x="5" y="3" width="14" height="18" rx="2.5"/><rect x="8" y="6" width="8" height="3.5" rx=".8"/><path d="M8.5 13h.01M12 13h.01M15.5 13h.01M8.5 16.5h.01M12 16.5h.01M15.5 16.5h.01" stroke-width="2.2"/>',
 qr:'<rect x="3.5" y="3.5" width="6.5" height="6.5" rx="1.2"/><rect x="14" y="3.5" width="6.5" height="6.5" rx="1.2"/><rect x="3.5" y="14" width="6.5" height="6.5" rx="1.2"/><path d="M14 14h2.5v2.5M20.5 14v.01M14 20.5h.01M17.5 20.5h3v-3M6.75 6.75h.01M17.25 6.75h.01M6.75 17.25h.01" stroke-width="1.9"/>',
 sprachassistent:'<path d="M12 3.2v1.6M3.2 12h1.6M19.2 12h1.6" opacity=".55"/><rect x="9.3" y="6.5" width="5.4" height="8.6" rx="2.7"/><path d="M7 12.2a5 5 0 0 0 10 0M12 17.2v3"/>',
 timer:'<circle cx="12" cy="13.5" r="7"/><path d="M12 9.5v4l2.6 1.7M7.2 18.8 5.5 21M16.8 18.8l1.7 2.2M3.2 7.6A3 3 0 0 1 7.6 3.7M20.8 7.6a3 3 0 0 0-4.4-3.9"/>',
 wetter:'<circle cx="9" cy="8.5" r="3"/><path d="M9 2.5v1.2M3 8.5h1.2M4.8 4.3l.9.9M13.2 4.3l-.9.9"/><path d="M8.5 20h9a3.5 3.5 0 0 0 .4-7 5 5 0 0 0-9.6 1A3 3 0 0 0 8.5 20z"/>',
 tagesablauf:'<path d="M3 18.5h18M6.5 15a5.5 5.5 0 0 1 11 0M12 4v3M4.5 8l1.8 1.8M19.5 8l-1.8 1.8M8 21.5h8"/>',
 fokuszeiten:'<path d="M7 3h10M7 21h10"/><path d="M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9"/><path d="M10 18h4" />',
 gebete:'<circle cx="12" cy="4" r="1.3"/><circle cx="16.6" cy="5.6" r="1.3"/><circle cx="19" cy="9.8" r="1.3"/><circle cx="7.4" cy="5.6" r="1.3"/><circle cx="5" cy="9.8" r="1.3"/><circle cx="7.4" cy="14" r="1.3"/><circle cx="16.6" cy="14" r="1.3"/><path d="M12 15.5v6M9.8 17.8h4.4"/>',
 patron:'<ellipse cx="8" cy="4.6" rx="3.2" ry="1.1"/><circle cx="8" cy="9" r="2.6"/><path d="M3 20c.4-3.6 2.4-5.6 5-5.6s4.6 2 5 5.6"/><circle cx="16.5" cy="10.5" r="2.3"/><path d="M13.6 15.6c.8-.8 1.8-1.3 2.9-1.3 2.3 0 4 1.8 4.4 5.7"/>',
 sicherung:'<path d="M12 3 4.5 6v5.5c0 4.4 3.2 8.2 7.5 9.5 4.3-1.3 7.5-5.1 7.5-9.5V6z"/><path d="M12 8v7m0 0-3-3m3 3 3-3"/>',
 profil:'<circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20c.8-4 3.8-6 7.5-6s6.7 2 7.5 6"/>',
 passwoerter:'<circle cx="7.2" cy="12" r="5"/><path d="M7.2 9.1v5.8M5.1 11.2h4.2"/><path d="M12.2 12h9.2M16.6 12v4.4h2.4v-2.4M21.4 12v3.2"/>',
 nachrichten:'<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h10A1.5 1.5 0 0 1 17 5.5V19a1.5 1.5 0 0 0 1.5 1.5H6A2 2 0 0 1 4 18.5z"/><path d="M17 9h2.5a.5.5 0 0 1 .5.5V19a1.5 1.5 0 0 1-3 0"/><path d="M7.5 8h6M7.5 11.5h6M7.5 15h4"/>',
 statistik:'<path d="M4 20h16"/><rect x="5.5" y="12" width="3" height="5.5" rx="1"/><rect x="10.5" y="7" width="3" height="10.5" rx="1"/><rect x="15.5" y="10" width="3" height="7.5" rx="1"/>',
 einfuehrung:'<circle cx="12" cy="12" r="8.5"/><path d="m15.8 8.200-2.300 5.300-5.300 2.300 2.300-5.300z"/>',
 settings:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/><path d="M4 12h5M13 12h7"/><circle cx="11" cy="12" r="2.2"/>',
 mitteilungen:'<path d="M6 16.5V11a6 6 0 0 1 12 0v5.500l1.500 2h-15zM10 21h4"/>',
 darstellung:'<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 0 0 17z" fill="currentColor" stroke="none" opacity=".35"/>',
 routinen:'<path d="M19.6 12a7.6 7.6 0 1 1-2.500-5.600"/><path d="M17.600 2.800v3.900h-3.900"/><path d="m8.700 12.200 2.400 2.400 4.300-4.700"/>',
 weg:'<path d="M8 11a4 4 0 0 1 8 0M3 11h18M12 3v1.5M5.6 5.6l1 1M18.4 5.6l-1 1M10 11 6 20.5M14 11l4 9.5M12 14.5V16M12 19v1.5"/>',
 whatsapp:'<path d="M4 20l1.2-3.9A8 8 0 1 1 8 18.9z"/><path d="M9 9.2c0 2.8 2.5 5.5 5.6 5.7.5 0 1-.6 1.1-1.1l-1.6-.9-.8.7c-1-.4-2-1.4-2.4-2.4l.7-.8-.9-1.6c-.5.1-1.1.6-1.1 1.1z" stroke-width="1.3"/>',
 telegram:'<path d="M21 4.5 3 11.3l5.6 2 2.1 6.2 3-3.7 4.6 3.4z"/><path d="M8.6 13.3 17 7.5l-6.3 7.3"/>',
 threema:'<path d="M12 4.5c-4.7 0-8.5 3-8.5 6.8 0 2.1 1.2 4 3.1 5.2L6 19.5l3.4-1.6c.8.2 1.7.3 2.6.3 4.7 0 8.5-3 8.5-6.9S16.7 4.5 12 4.5z"/><rect x="9.3" y="10.3" width="5.4" height="4" rx=".8"/><path d="M10.4 10.3V9.2a1.6 1.6 0 0 1 3.2 0v1.1"/>',
 zoom:'<rect x="2.8" y="7" width="12.4" height="10" rx="2.6"/><path d="m15.2 10.6 5.4-3v8.8l-5.4-3"/>',
 alle:'<rect x="4" y="4" width="6.5" height="6.5" rx="2"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="2"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="2"/><path d="M16.75 14v5.5M14 16.75h5.5"/>'
};
// Farbton je Bereich (warm, gedämpft)
window.LUMEN_TON = { mitteilungen:'lila', einfuehrung:'blau', begleiten:'terra', gebete:'gold', zoom:'blau', whatsapp:'salbei', telegram:'blau', threema:'navy', home:'gold', tagebuch:'gold', heute:'sonne', bibel:'rot', programm:'salbei', kurs:'salbei', routinen:'terra', beichte:'lila', anlaufstellen:'terra', kalender:'rot', mail:'blau', karte:'salbei', dokumente:'blau', dateitresor:'navy', uebersetzer:'lila', nachschlagen:'lila', aufgaben:'salbei', notizen:'sonne', haushalt:'gold', kontakte:'terra', timer:'terra', sprachassistent:'gold', rechner:'gold',  qr:'navy', wetter:'blau', tagesablauf:'sonne', fokuszeiten:'terra', passwoerter:'navy', profil:'terra', patron:'sonne', sicherung:'salbei', statistik:'gold', settings:'navy', alle:'gold', darstellung:'lila', weg:'navy', zuhause:'salbei' };
window.lumenSvg = (k, s) => `<svg viewBox="0 0 24 24" width="${s || 20}" height="${s || 20}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${window.LUMEN_SYM[k]}</svg>`;
// Werkzeuge nach Thema (für Seitenleiste und «Alle Werkzeuge»)
window.LUMEN_NAMEN = { mitteilungen: 'Mitteilungen und Zeiten', begleiten: 'Ich begleite', gebete: 'Gebete', beichte: 'Beichte', zoom: 'Zoom', whatsapp: 'WhatsApp', telegram: 'Telegram', threema: 'Threema', home: 'Start', tagebuch: 'Tagebuch', heute: 'Tagesheiliger', bibel: 'Bibel', programm: 'Kurse', routinen: 'Meine Routinen', kurs: 'Gemeinsam unterwegs', anlaufstellen: 'Anlaufstellen', kalender: 'Kalender', mail: 'Mail', karte: 'Karte', dokumente: 'Dokumente', dateitresor: 'Dateitresor', uebersetzer: 'Übersetzer', nachschlagen: 'Nachschlagen', aufgaben: 'Aufgaben', notizen: 'Notizen', haushalt: 'Haushaltsbuch', kontakte: 'Kontakte', timer: 'Timer', sprachassistent: 'Sprachassistent', rechner: 'Rechner', qr: 'QR-Codes', wetter: 'Wetter', tagesablauf: 'Mein Tagesablauf', fokuszeiten: 'Fokus- und Schlafenszeiten', passwoerter: 'Passwörter', profil: 'Mein Profil', patron: 'Mein Patron', sicherung: 'Sicherung', statistik: 'Statistik', settings: 'Einstellungen', alle: 'Alle Werkzeuge', darstellung: 'Darstellung', weg: 'Mein Weg', zuhause: 'Zuhause schützen' };
// Themen (Wahl 23.12., «Kästen»): sechs Themen für Werkzeuge; «Persönlich» (Einstellungs-Dinge) erscheint nur in ⌘K und den Einstellungen
window.LUMEN_GRUPPEN = [
  ['Mein Weg', [['tagebuch', 'Ziele, Abend, Dankbarkeit'], ['programm', 'Dein Plan für jeden Tag'], ['routinen', 'Morgen, Heimkommen, Abend'], ['statistik', 'Dein Weg in Zahlen']]],
  ['Glaube', [['heute', 'Heiliger, Lesungen, Evangelium'], ['gebete', 'Mitbeten, Rosenkranz'], ['bibel', 'Allioli-Bibel'], ['patron', 'Dein Begleiter durchs Jahr'], ['beichte', 'Kirchen und Kapellen in deiner Nähe']]],
  ['Hilfe und Begleitung', [['anlaufstellen', 'Beratung, Seelsorge, Notfall'], ['begleiten', 'Menschen begleiten, die selbst Lumen nutzen']]],
  ['Planen und Kontakt', [['kalender', 'Termine und Kirchenjahr'], ['aufgaben', 'Erinnerungen'], ['notizen', 'Gedanken und Listen'], ['timer', 'Lernzeit und Wecker'], ['mail', 'Posteingang'], ['kontakte', 'Adressen und Geburtstage'], ['whatsapp', 'Chats mit Bildfilter'], ['telegram', 'Chats mit Bildfilter'], ['threema', 'Chats mit Bildfilter'], ['zoom', 'Videotreffen im Browser']]],
  ['Dokumente und Wissen', [['dokumente', 'PDFs lesen und scannen'], ['dateitresor', 'Ausweise, Verträge, Scans'], ['uebersetzer', 'Texte übersetzen']]],
  ['Praktisches', [['karte', 'Orte und Wege'], ['wetter', 'Heute und morgen'], ['haushalt', 'Einnahmen und Ausgaben'], ['rechner', 'Rechnen und umrechnen'], ['qr', 'Lesen und erstellen'], ['sprachassistent', '«Hey Lumen» und Sprachbefehle']]],
  ['Persönlich', [['profil', 'Adresse und Zahlung'], ['passwoerter', 'Sicher gespeichert'], ['tagesablauf', 'Tag und Fokuszeiten'], ['sicherung', 'Umzug auf neuen Mac'], ['zuhause', 'Fernseher, Konsolen, Gäste'], ['darstellung', 'Bild und Schrift']]]
];
window.LUMEN_NUR_SUCHE = ['Persönlich'];
// Am Handy (Android) gibt es kein «Hey Lumen» (nur Mac); Messenger laufen dort als eigene Apps
if (document.documentElement.classList?.contains('android')) window.LUMEN_GRUPPEN = window.LUMEN_GRUPPEN.map(([g, l]) => [g, l.filter(([k]) => !['sprachassistent', 'whatsapp', 'telegram', 'threema', 'zoom'].includes(k))]).filter(([, l]) => l.length);
// Kein eigenes Symbol mehr (Wahl 23.12.), nur noch über die Suche: Der Kurs steht unter «Kurse», Nachschlagen im Rechtsklick, Fokuszeiten in «Mein Tagesablauf»
window.LUMEN_SUCHE_DAZU = [['Mein Weg', [['kurs', 'Kurs mit deiner Vertrauensperson']]], ['Dokumente und Wissen', [['nachschlagen', 'Wörter erklären']]], ['Persönlich', [['fokuszeiten', 'In «Mein Tagesablauf»'], ['mitteilungen', 'Was dich erreicht, Bettzeit je Wochentag']]]];
// Seitenleiste: was man selbst wählt (beim Einrichten oder später); Vorschlag für den Anfang
window.LUMEN_LEISTE_STANDARD = ['tagebuch', 'programm', 'aufgaben', 'notizen', 'kalender', 'mail'];
window.LUMEN_START_STANDARD = ['heute', 'bibel', 'karte']; // nur, was in der Seitenleiste fehlt

// Messenger erscheinen nur, wenn sie in den Einstellungen gewählt sind
window.lumenGruppen = an => window.LUMEN_GRUPPEN.map(([g, l]) => [g, l.filter(([k]) => !['whatsapp', 'telegram', 'threema', 'zoom', 'zuhause'].includes(k) || (an || []).includes(k))]).filter(([, l]) => l.length);

// Ausrichtung (katholisch / christlich / ohne): Namen, Symbole und sichtbare Bereiche anpassen
(() => {
  const HEUTE = { katholisch: ['Tagesheiliger', window.LUMEN_SYM.heute, 'Heiliger, Lesungen, Evangelium'],
    christlich: ['Bibellese', '<path d="M3 5.5c3-1 6-1 9 1 3-2 6-2 9-1v13c-3-1-6-1-9 1-3-2-6-2-9-1z"/><path d="M12 6.5v13"/>', 'Lesungen und Evangelium des Tages'],
    ohne: ['Gedanke', '<path d="M12 3c-1.8 2.2-3 3.8-3 5.6a3 3 0 0 0 6 0C15 6.8 13.8 5.2 12 3z"/><path d="M9.5 13.5h5v7h-5z"/><path d="M7 20.5h10"/>', 'Ein Gedanke für jeden Tag'] };
  window.lumenArSym = () => {
    const ar = window.lumenAusrichtung || 'katholisch', [n, svg, sub] = HEUTE[ar] || HEUTE.katholisch;
    window.LUMEN_NAMEN.heute = n; window.LUMEN_SYM.heute = svg;
    for (const [, l] of window.LUMEN_GRUPPEN) for (const e of l) { if (e[0] === 'heute') e[1] = sub; if (e[0] === 'gebete') e[1] = ar !== 'ohne' ? 'Mitbeten, Rosenkranz' : 'Zum Mitbeten'; if (e[0] === 'bibel') e[1] = ar === 'katholisch' ? 'Allioli-Bibel' : ar === 'christlich' ? 'Die Heilige Schrift' : 'Weisheit aus der Bibel'; if (e[0] === 'kalender') e[1] = ar === 'ohne' ? 'Termine und Feste' : 'Termine und Kirchenjahr'; }
  };
  // Was bei dieser Ausrichtung gar nicht erscheint, und was nicht auf die Startseite gehört
  window.lumenArWeg = () => window.lumenAusrichtung === 'ohne' ? ['patron', 'gebete', 'beichte'] : (window.lumenAusrichtung && window.lumenAusrichtung !== 'katholisch') ? ['patron'] : [];
  window.lumenArStart = l => l.filter(k => !window.lumenArWeg().includes(k) && !(window.lumenAusrichtung === 'ohne' && k === 'bibel'));
  const gr = window.lumenGruppen;
  window.lumenGruppen = an => gr(an).map(([g, l]) => [g, l.filter(([k]) => !window.lumenArWeg().includes(k))]).filter(([, l]) => l.length);
  document.addEventListener('lumen-ausrichtung', () => { window.lumenArSym(); if (window.lumenSymNeu) try { window.lumenSymNeu(); } catch {} });
})();

// ---------- App-Symbole (Wahl der Person 21., 22. und 24.12.) ----------
// Klare Kachelfarbe, ein weisser Gegenstand mit Schattenton, höchstens ein farbiger Akzent. 64er Raster, Gegenstand etwa 42 hoch.
// Alle selbst gezeichnet, keine fremden Logos nachahmen. Unter «Darstellung» wählt man look.symbole: 'auto' (hell oder dunkel wie Lumen, Standard), 'hell', 'dunkel' oder 'linie' (früheres 'app' gilt als 'auto').
window.LUMEN_APPSYM = {};
{
const G=(id,a,b,x1=0,y1=0,x2=0,y2=1)=>`<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const R=(id,a,b)=>`<radialGradient id="${id}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>`;
const sh=id=>`<filter id="${id}" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="1.6" stdDeviation="1.6" flood-color="#2a1a05" flood-opacity=".35"/></filter>`;
const tile=(k,a,b,inner,defs='')=>`<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><defs>${G(k+'bg',a,b)}${sh(k+'s')}${defs}</defs><rect width="64" height="64" fill="url(#${k}bg)"/><g filter="url(#${k}s)">${inner}</g></svg>`;
const V=(id,a,b)=>`<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="64" height="64" fill="url(#${id})"/>`;
const svg=x=>`<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">${x}</svg>`;
const S=(d,c,w)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const F=(d,c='#fff')=>`<path d="${d}" fill="${c}"/>`;
const K=(x,y,r,c='#fff')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const Q=(x,y,w,h,r,c='#fff')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
const NADEL=(x,y,s,c,p)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0C-3.500-5.500-10-11.500-10-19a10 10 0 0 1 20 0C10-11.500 3.500-5.500 0 0z" fill="${c}"/><circle cy="-19" r="3.900" fill="${p}"/></g>`;
const MENSCH=(x,y,s,c)=>`<g transform="translate(${x} ${y}) scale(${s})" fill="${c}"><circle cy="-11.500" r="9"/><path d="M-17 14.500C-17 5.500-9.500 1 0 1s17 4.500 17 13.500a3 3 0 0 1-3 3h-28a3 3 0 0 1-3-3z"/></g>`;
const BUCH=(h,s)=>F('M32 19.500C27 15.500 19.500 14 11.500 14A2.500 2.500 0 0 0 9 16.500V45a2.500 2.500 0 0 0 2.500 2.500c8 0 15.500 1 20.500 5z',h)+F('M32 19.500c5-4 12.500-5.500 20.500-5.500a2.500 2.500 0 0 1 2.500 2.500V45a2.500 2.500 0 0 1-2.500 2.500c-8 0-15.500 1-20.500 5z',s);
const RAD=(()=>{let d='';const n=8,p=(r,a)=>`${(32+r*Math.cos(a)).toFixed(2)} ${(32+r*Math.sin(a)).toFixed(2)}`;for(let i=0;i<n;i++){const a=i*2*Math.PI/n;d+=(i?'L':'M')+p(16.5,a-.27)+'L'+p(21,a-.17)+'L'+p(21,a+.17)+'L'+p(16.5,a+.27)+`A16.500 16.500 0 0 1 ${p(16.5,a+2*Math.PI/n-.27)}`}return d+'z'})();
const STR=(x,y,r,l,w,c)=>[3,4,5,6,7].map(i=>{const a=i*Math.PI/4,q=Math.cos(a),n=Math.sin(a);return S(`M${(x+r*q).toFixed(1)} ${(y+r*n).toFixed(1)}L${(x+(r+l)*q).toFixed(1)} ${(y+(r+l)*n).toFixed(1)}`,c,w)}).join('');
const ZAHL=(y,s,c='#26304f')=>`<text x="32" y="${y}" text-anchor="middle" font-family="LumenText,Helvetica,Arial,sans-serif" font-weight="700" font-size="${s}" fill="${c}">21</text>`;
Object.assign(window.LUMEN_APPSYM, {
mail:tile('ma','#5fb0f5','#2361c4',`<rect x="10" y="17" width="44" height="31" rx="4" fill="url(#mae)"/><path d="M10.6 19.5 32 36l21.4-16.5" fill="none" stroke="#c7d6ea" stroke-width="2"/><path d="M11 46.5 26.5 32M53 46.5 37.5 32" stroke="#d9e3f0" stroke-width="1.4"/>`,G('mae','#ffffff','#e6edf6')),
aufgaben:tile('au','#7ed37a','#2f9a4c',`<rect x="12" y="12" width="40" height="40" rx="7" fill="url(#auc)"/>${[0,1,2].map(i=>`<rect x="18" y="${19+i*10}" width="7" height="7" rx="2" fill="${i<2?'#34a853':'#fff'}" stroke="${i<2?'#2a8a44':'#b9c3cf'}" stroke-width="1.2"/>${i<2?`<path d="M19.6 ${22.6+i*10}l1.9 1.9 3.2-3.6" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`:''}<path d="M29 ${22.5+i*10}h17" stroke="${i<2?'#b8c1cc':'#5b6474'}" stroke-width="2" stroke-linecap="round"/>`).join('')}`,G('auc','#ffffff','#eef2f5')),
wetter:svg(V('wax','#58b4ff','#1f73dc')+STR(25,24,14.500,4,3.400,'#ffd84a')+K(25,24,10.500,'#ffd02e')+`<defs><clipPath id="wak"><path d="M-13 12a9 9 0 0 1-1.500-17.900A13 13 0 0 1 9.800-8.900 10.500 10.500 0 0 1 12.500 12z"/></clipPath></defs><g transform="translate(36.500 40.500) scale(.98)"><path d="M-13 12a9 9 0 0 1-1.500-17.900A13 13 0 0 1 9.800-8.900 10.500 10.500 0 0 1 12.500 12z" fill="#fff"/><path d="M-13 12a9 9 0 0 1-1.500-17.900A13 13 0 0 1 9.800-8.900 10.500 10.500 0 0 1 12.500 12z" fill="#fff"/><path clip-path="url(#wak)" d="M-26 5C-10 10 10 9 26 1v14h-52z" fill="#d5e8fb"/></g>`),
gebete:tile('ge','#3b4f86','#1d2a52',`<g fill="url(#geb)">${Array.from({length:12},(_,i)=>{const a=-Math.PI/2+i*Math.PI*2/12+Math.PI/12;return `<circle cx="${(32+14*Math.cos(a)).toFixed(1)}" cy="${(27+13*Math.sin(a)).toFixed(1)}" r="3"/>`}).join('')}</g><path d="M32 40v5" stroke="#d9b45a" stroke-width="1.5"/><path d="M32 45v12M27.5 49.5h9" stroke="url(#gek)" stroke-width="3" stroke-linecap="round"/>`,R('geb','#fff3c0','#c4902f')+G('gek','#ffe9a0','#c99632')),
anlaufstellen:tile('an','#ff8064','#d2362c',`<path d="M17 13c2-2 5-2 6.5.5l4 6.5c1.2 2 .8 4-.8 5.5l-3 2.7c2.5 5.3 6.3 9.2 11.7 11.9l2.8-3.1c1.5-1.6 3.6-2 5.5-.8l6.5 4c2.4 1.5 2.6 4.5.6 6.5l-3.6 3.5c-2.2 2.1-5.2 2.7-8.2 1.7C25.5 47.5 16.5 38.5 12.3 25c-.9-3-.2-6 1.8-8.2z" fill="url(#anh)"/><path transform="translate(44 20) scale(1.05)" d="M0 9C-6 4.5-10 1-10-3.5-10-7-7.5-9-5-9-2.8-9-1-7.8 0-6 1-7.8 2.8-9 5-9 7.5-9 10-7 10-3.5 10 1 6 4.5 0 9z" fill="#fff"/>`,G('anh','#ffffff','#e3e8ee')),
nachrichten:svg(`<rect width="64" height="64" fill="#fff"/><path d="M9 11h46v11H9z" fill="#1f2430"/><path d="M9 28h21v25H9z" fill="#ea4335"/><path d="M36 30h19M36 37.500h19M36 45h19M36 52h12" stroke="#1f2430" stroke-width="3.400"/>`),
kalender:svg(V('kax','#ff6a5c','#d3302a')+Q(13,18,38,40,6,'#f5b8b1')+Q(9,11,46,43,6.500)+F('M15.500 11h33a6.500 6.500 0 0 1 6.500 6.500V24H9v-6.500a6.500 6.500 0 0 1 6.500-6.500z','#ffd5cf')+S('M21.500 7.500v8M42.500 7.500v8','#8f1a17',4.200)+ZAHL(49,29)),
karte:svg(`<rect width="64" height="64" fill="#f4ecd8"/>`+F('M0 0h27L15 26 0 32z','#8ed08a')+F('M64 36v28H36l8-19z','#8ed08a')+S('M-4 52C14 46 22 60 34 70','#5fb6f2',11)+S('M-4 39C16 33 28 30 34 18S46 2 48-4','#fff',7.5)+S('M26 32c10 2 18 14 42 12','#fff',5.5)+NADEL(36,47,1.42,'#e93d33','#fff')),
programm:svg(V('prx','#5f83ff','#2c49cf')+F('M17.500 29h29v13.500c0 4.500-6.500 8-14.500 8s-14.500-3.500-14.500-8z','#c3d0ff')+F('M30.700 13.800a3 3 0 0 1 2.600 0l22.500 10.600a1.800 1.800 0 0 1 0 3.200L33.300 38.200a3 3 0 0 1-2.600 0L8.200 27.600a1.800 1.800 0 0 1 0-3.200z')+S('M32 26l18.500 4.500V42','#ffc53d',2.800)+F('M50.500 40.500c2 2.300 3 4.500 3 6.500a3 3 0 0 1-6 0c0-2 1-4.200 3-6.500z','#ffc53d')),
tagebuch:svg(V('tbx','#c07a45','#83461f')+Q(14,11,36,42,5)+F('M19 11h4v42h-4a5 5 0 0 1-5-5V16a5 5 0 0 1 5-5z','#e6c9b0')+F('M38 11h7v17.500l-3.500-3-3.500 3z','#e93d33')+S('M29 35h14.500M29 42.500h9','#b98a66',3)),
notizen:svg(V('nzx','#ffd034','#f2a200')+Q(13,11,33,42,5)+S('M20.500 21.500h18M20.500 29.500h13M20.500 37.500h7','#e9b44a',3)+`<g transform="translate(29.500 48.500) rotate(-45)"><path d="M-2.500-6.500H26a4.500 4.500 0 0 1 4.500 4.500v4A4.500 4.500 0 0 1 26 6.500H-2.500L-12 0z" fill="#f5b012"/><path d="M0-4.500h20v9H0L-9 0z" fill="#3d4456"/><path d="M0-4.500L-9 0 0 4.500z" fill="#ffe3b8"/><path d="M-5.500-1.750L-9 0l3.500 1.750z" fill="#3d4456"/><path d="M20-4.500h5a3 3 0 0 1 3 3v3a3 3 0 0 1-3 3h-5z" fill="#e93d33"/></g>`),
home:svg(V('hox','#ff8d5c','#e2502a')+Q(42,12.500,6.500,13,1.500,'#ffd3c2')+F('M29.700 10.900a3.500 3.500 0 0 1 4.600 0l20 17.300a3 3 0 0 1-3.900 4.500L48 30.600V50a3.500 3.500 0 0 1-3.500 3.500h-25A3.500 3.500 0 0 1 16 50V30.600l-2.400 2.100a3 3 0 0 1-3.900-4.500z')+F('M26 53.500V41a6 6 0 0 1 12 0v12.500z','#e2502a')),
timer:svg(V('tix','#4a5266','#1b2130')+S('M20 47l-4 5.500M44 47l4 5.500','#c5cbd8',4.500)+F('M10.200 25.500a9.500 9.500 0 0 1 13-12.500zM53.800 25.500a9.500 9.500 0 0 0-13-12.500z','#ff9f2e')+K(32,34,18.500)+S('M32 23.500V34l7 4.500','#262d3d',3.600)+K(32,34,2.600,'#e93d33')),
begleiten:svg(V('bgx','#ff80a6','#dc3069')+`<g transform="translate(32 26)">`+F('M0 13C-9.500 6.500-14.500 1.500-14.500-5.200A8 8 0 0 1 0-9.800 8 8 0 0 1 14.500-5.200C14.500 1.500 9.500 6.500 0 13z')+`</g>`+F('M9 38.500a2.500 2.500 0 0 1 2.500-2.500h3a2.500 2.500 0 0 1 2.500 2.500V50a2.500 2.500 0 0 1-2.500 2.500h-3A2.500 2.500 0 0 1 9 50z','#ffd0de')+F('M19.500 39c4-2.500 8.500-2 12 .8l1.800 1.200h5.200a3 3 0 0 1 0 6H31h9l9.300-5.200a3.300 3.300 0 0 1 3.500 5.600L42.500 53.500a7 7 0 0 1-4.500 1.200c-7-.4-12-1.900-18.500-3.700z')),
kurs:svg(V('kux','#6cc24a','#3a8f22')+MENSCH(42,32,.86,'#cbeebc')+`<g stroke="#51a636" stroke-width="3.500">${MENSCH(24,34,1,'#fff')}</g>`+MENSCH(24,34,1,'#fff')),
beichte:svg(V('bex','#a86bee','#6a2fb8')+F('M9.500 40.500 25 32v21H12a2.500 2.500 0 0 1-2.500-2.500zM54.500 40.500 39 32v21h13a2.500 2.500 0 0 0 2.500-2.500z','#e2cdfb')+F('M32 17.500 43.500 29v24h-23V29z')+S('M32 8.500V19M28 12.200h8','#fff',3)+F('M27.500 53v-7.500a4.500 4.500 0 0 1 9 0V53z','#6a2fb8')+K(32,31.500,3.300,'#ffc53d')),
haushalt:svg(V('hax','#3cc583','#14854f')+`<rect x="16" y="13" width="31" height="22" rx="3" fill="#a9ecc9" transform="rotate(-7 32 24)"/>`+Q(10,20.500,44,32,6)+F('M42 30.500h12v12H42a6 6 0 0 1 0-12z','#bfead2')+K(43,36.500,2.700,'#14854f')),
settings:svg(V('sex','#a3adbb','#687385')+`<path d="${RAD}" fill="#fff" stroke="#fff" stroke-width="2.500" stroke-linejoin="round"/>`+K(32,32,7.500,'#7f8a9b')),
statistik:svg(V('stx','#ffa24a','#ea6a0c')+Q(11,35,11.500,17,3,'#ffd9b5')+Q(26.250,25,11.500,27,3,'#ffecd9')+Q(41.500,12.500,11.500,39.500,3)),
kontakte:svg(V('kox','#d59a68','#a2622f')+Q(47,17,7,8.500,2.500,'#ffc53d')+Q(47,28,7,8.500,2.500,'#e93d33')+Q(47,39,7,8.500,2.500,'#4aa3f0')+Q(12,11,38,42,5.500)+MENSCH(31,33.500,.76,'#b0713c')),
dokumente:svg(V('dox','#4db4ff','#1480d8')+F('M20 10h16.500L50 23.500V49a5 5 0 0 1-5 5H20a5 5 0 0 1-5-5V15a5 5 0 0 1 5-5z')+F('M36.500 10 50 23.500h-9a4.500 4.500 0 0 1-4.500-4.500z','#a5d6fb')+S('M23 31.500h19M23 38.500h19M23 45.500h11','#4a9fe0',3)),
dateitresor:svg(V('dtx','#66728a','#333c50')+Q(16,47,7,8,2,'#aeb7c8')+Q(41,47,7,8,2,'#aeb7c8')+Q(9,11,46,40,6)+Q(14.500,16.500,35,29,3.500,'#dfe4ec')+S('M32 22.500v17M23.500 31h17M26 25l12 12M38 25 26 37','#4a556b',2.800)+K(32,31,6,'#4a556b')+K(32,31,2.400,'#ffc53d')),
uebersetzer:svg(V('uex','#7f7bff','#4a3fd0')+F('M29 26h21a5 5 0 0 1 5 5v14.500a5 5 0 0 1-5 5h-1V57l-7.500-6.500H29a5 5 0 0 1-5-5V31a5 5 0 0 1 5-5z','#ccc9ff')+S('M39 40.300h9.600a4.800 4.800 0 1 0-1.500 3.400','#4a3fd0',2.800)+S('M44 31.700l2.400-2.200','#4a3fd0',2.600)+`<path d="M14 9.500h20a5 5 0 0 1 5 5V29a5 5 0 0 1-5 5H22.500L15 40.500V34h-1a5 5 0 0 1-5-5V14.500a5 5 0 0 1 5-5z" fill="#fff" stroke="#6862ea" stroke-width="2.500"/>`+S('M18.200 28.500 24 15l5.800 13.500M20.300 24h7.400','#4a3fd0',3)),
nachschlagen:svg(V('nsx','#28b8e8','#0b7fb4')+BUCH('#fff','#c4ebfa')+K(43,39,11,'#149ccf')+S('M48.500 44.500 55 51','#149ccf',9)+S('M48.500 44.500 54.500 50.500','#ffc53d',4.500)+`<circle cx="43" cy="39" r="7" fill="#e9f8ff" stroke="#fff" stroke-width="3"/>`),
rechner:svg(V('rex','#5a6272','#262c39')+Q(14,9.500,36,45,6)+Q(19.500,15,25,9.500,2.500,'#8fd0b5')+[0,1,2].map(i=>[0,1,2].map(j=>Q(19.500+i*9,29.500+j*7.200,7,5,1.700,i==2&&j==2?'#ff8a1f':'#9aa3b3')).join('')).join('')),
qr:svg(V('qrx','#3b3f4a','#101319')+Q(10,10,44,44,6)+[[15.500,15.500],[35,15.500],[15.500,35]].map(([x,y])=>`<rect x="${x+1.500}" y="${y+1.500}" width="10.500" height="10.500" rx="2" fill="none" stroke="#16191f" stroke-width="3"/>`+Q(x+5,y+5,3.500,3.500,.6,'#16191f')).join('')+[[35,35],[43.500,35],[39.250,39.250],[35,43.500],[43.500,43.500]].map(([x,y])=>Q(x,y,5,5,1,'#16191f')).join('')),
fokuszeiten:svg(V('fox','#6676e8','#333fa8')+F('M19 15h26v5c0 6-9 8-9 12s9 6 9 12v5H19v-5c0-6 9-8 9-12s-9-6-9-12z','#cdd3ff')+F('M23.500 23h17c-2 3.500-7 5-8.500 9-1.500-4-6.500-5.500-8.500-9zM21 48.500c0-5 6-8.500 11-8.500s11 3.500 11 8.500z','#ffc53d')+Q(14.500,9.500,35,6.500,3)+Q(14.500,48,35,6.500,3)),
profil:svg(V('pfx','#8b9bb8','#54647f')+MENSCH(32,33.500,1.220,'#fff')),
sicherung:svg(V('six','#34c38f','#0d8259')+F('M32 9.500c5 3.800 11 6 18.500 6.300V31c0 11.500-7.500 19.500-18.500 24-11-4.500-18.500-12.500-18.500-24V15.800C21 15.500 27 13.300 32 9.500z')+F('M32 9.500c5 3.800 11 6 18.500 6.300V31c0 11.500-7.500 19.500-18.500 24z','#cdf1e2')+S('M23.500 32.500l6 6 11.500-12','#0d8259',4.200)),
mitteilungen:svg(V('mzx','#8f7cf0','#4a36ad')+F('M32 11.500a3.500 3.500 0 0 1 3.500 3.500v1.300A13.500 13.500 0 0 1 45.500 29.500v8l4 6.500h-35l4-6.500v-8a13.500 13.500 0 0 1 10-13.200V15a3.500 3.500 0 0 1 3.500-3.500z')+F('M26.500 47h11a5.500 5.500 0 0 1-11 0z','#ffd84a')),
darstellung:svg(V('dax','#f073c8','#b32f8d')+F('M32 10.500c12.500 0 22.500 8.700 22.500 19.800 0 7.200-5 12.200-12 12.200h-5c-3 0-4.500 2-3.700 4.700 1 3.300-.3 6.300-4.300 6.300C18 53.500 9.500 44 9.500 32S19.500 10.500 32 10.500z')+K(20,33,3.900,'#e93d33')+K(25,22.500,3.900,'#ffb71f')+K(37,20.500,3.900,'#34b85a')+K(45.500,29,3.900,'#3a8ff0')),
zuhause:svg(V('zhx','#79bdf8','#2f72cc')+F('M29.700 10.900a3.500 3.500 0 0 1 4.600 0l20 17.300a3 3 0 0 1-3.900 4.500L48 30.600V50a3.500 3.500 0 0 1-3.500 3.500h-25A3.500 3.500 0 0 1 16 50V30.600l-2.400 2.100a3 3 0 0 1-3.900-4.500z')+S('M23.500 36.500a12.500 12.500 0 0 1 17 0M27.500 41.500a6.800 6.800 0 0 1 9 0','#2f72cc',3)+K(32,46.300,2.300,'#2f72cc')),
bibel:svg(V('bix','#ee5148','#b41c22')+F('M20 9.500h27a3 3 0 0 1 3 3V52a2.500 2.500 0 0 1-2.500 2.500H21a7 7 0 0 1-7-7v-32a6 6 0 0 1 6-6z')+F('M21 44h29v6.500H21a3.250 3.250 0 0 1 0-6.500z','#f3b9b5')+F('M30 16h4.500v6H41v4.500h-6.500v11.500H30V26.500h-6.500V22H30z','#cf2f2e')),
heute:svg(V('hex','#ffc93c','#ec9400')+`<ellipse cx="32" cy="13" rx="13" ry="4.500" fill="none" stroke="#fff6d8" stroke-width="3.800"/>`+K(32,29,9)+F('M12.500 53.500C12.500 45 20.500 40.500 32 40.500S51.500 45 51.500 53.500a3 3 0 0 1-3 3h-33a3 3 0 0 1-3-3z')),
patron:svg(V('pxx','#35c3d6','#0c8499')+F('M11 52V30.500a21 21 0 0 1 42 0V52a2.500 2.500 0 0 1-2.500 2.500h-37A2.500 2.500 0 0 1 11 52z')+F('M15.500 50V30.500a16.500 16.500 0 0 1 33 0V50z','#0c7387')+K(32,28,9.500,'#ffc53d')+K(32,28.500,5.200)+F('M20.500 50c0-9 4-15 11.500-15s11.500 6 11.500 15z')+S('M32 39.500v8M29 42.500h6','#0c7387',2.200)),
heute_christlich:svg(V('hcx','#ffc93c','#ec9400')+BUCH('#fff','#fff0c9')+S('M43.500 24v15M38.500 29h10','#e08600',3.200)+S('M15.500 23.500c4 .2 7.500 1 10.500 2.500M15.500 31c4 .2 7.500 1 10.500 2.500M15.500 38.500c4 .2 7.500 1 10.500 2.500','#efb84c',2.600)),
heute_ohne:svg(V('hnx','#ffc93c','#ec9400')+F('M32 9c10 0 17.500 7.500 17.500 17 0 6-3 10-6.200 13.200-1.700 1.700-2.300 3.300-2.300 5.300H23c0-2-.6-3.600-2.300-5.300C17.500 36 14.500 32 14.500 26 14.500 16.500 22 9 32 9z')+S('M32 44V31.500M26.500 27l5.500 4.500 5.500-4.500','#f0a010',2.800)+S('M25.500 49h13M28.500 54h7','#fff0c9',3.600)),
alle:svg(V('alx','#4a5f9e','#26304f')+Q(12.500,12.500,17.500,17.500,5.200)+Q(34,12.500,17.500,17.500,5.200)+Q(12.500,34,17.500,17.500,5.200)+Q(34,34,17.500,17.500,5.200,'#ffc53d')),
einfuehrung:svg(V('eix','#5fc0ff','#1f7fd6')+K(32,32,21.500)+K(32,32,16.800,'#d9efff')+F('M44 20 36 36l-8-8z','#e93d33')+F('M20 44l8-16 8 8z','#26304f')+K(32,32,2.600)),
sprachassistent:svg(V('spx','#ffb23e','#ee7f00')+Q(23.500,9,17,29,8.500)+S('M28.500 18h7M28.500 24h7','#ffc983',2.600)+S('M16 30a16 16 0 0 0 32 0M32 46.500V54M24.500 54h15','#ffe9cc',4)),
tagesablauf:svg(V('tax','#ffbf3a','#f08a00')+F('M17.500 39a14.500 14.500 0 0 1 29 0z')+S('M32 12.500V18M14.300 20.300l3.700 3.700M49.700 20.300 46 24','#fff',4)+S('M9.500 41.500h45','#fff',4.600)+S('M18 50.500h28','#ffe2ae',4.600)),
passwoerter:svg(V('pwx','#4a5a86','#232f52')+`<defs><linearGradient id="pwk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe38a"/><stop offset="1" stop-color="#e0a62f"/></linearGradient></defs><path transform="translate(32 32) rotate(-45)" fill="url(#pwk)" fill-rule="evenodd" d="M-13-11.500a11.500 11.500 0 0 1 11.100 8.500H22a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2.500a2 2 0 0 1-2-2V3h-4v3.500a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V3h-8.900A11.500 11.500 0 1 1-13-11.500zM-15.500-4a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"/>`),
routinen:svg(V('rox','#ff9d7a','#e2583a')+S('M47.500 32a15.500 15.500 0 1 1-5-11.400','#fff',5)+F('M46.500 11.500v13h-13z')+S('m25 32.500 5.200 5.200 9.300-10.200','#ffe3b8',5)),
weg:svg(V('wgx','#6cc4ff','#2f93ea')+K(39,22,14,'#ffe68a').replace('/>',' opacity=".45"/>')+K(39,22,9.500,'#ffd02e')+F('M0 34c14-9 26-7 36-4 11 3 19 2 28-3v37H0z','#5ccf79')+F('M0 45c10-7 20-7 30-3s22 5 34-4v26H0z','#2faa55')+F('M38.500 30.600c4 1.900 2.500 4.400-3 7-8 3.800-8.500 7.900-1 11.400C41 52 40.500 57 34 64h18c4.500-8 1.500-13-6-16.500-5.500-2.600-5-4.500-.5-6.900 5.500-3 3.500-7.800-3.500-9.400z','#fff')),
});
}
// Dunkle Fassung der App-Symbole wie am Home-Bildschirm des iPhones (Wunsch 24.12.): gleiche Zeichnung, dunkler Grund,
// das Zeichen trägt die Farbe der Kachel. Sie wird aus der hellen Fassung gerechnet, damit neue Symbole von selbst auch dunkel da sind.
(() => {
  const A = window.LUMEN_APPSYM;
  const GRUND = ['#40434c', '#1c1e23'], LOCH = '#202126';
  const hsl = c => { const [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255), M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, d = M - m; let h = 0, s = 0; if (d) { s = d / (1 - Math.abs(2 * l - 1)); h = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; } return [h * 60, s, l]; };
  const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
  // Hauptfarbe je Zeichen (oben, unten), wo die Kachelfarbe auf Dunkel zu dunkel wäre
  const HAUPT = { mail:['#6cbcff','#2f86f0'], aufgaben:['#8ce685','#36b85a'], tagebuch:['#e3a06a','#b86c36'], notizen:['#ffdb57','#f5ac0e'], timer:['#f4f6fa','#c3cad8'], rechner:['#e9ecf2','#aeb6c5'], qr:['#ffffff','#cfd4de'], settings:['#dfe4ec','#98a3b5'], profil:['#c3d0e8','#8195b8'], dateitresor:['#ccd5e6','#8b98b2'], alle:['#a9bdf5','#6f88d6'], beichte:['#c793ff','#8f4fe0'], fokuszeiten:['#99a6ff','#5f6eea'], uebersetzer:['#a7a4ff','#6a62f0'], programm:['#86a1ff','#4c69ee'], haushalt:['#56dc9b','#1fa66c'], sicherung:['#4cdba6','#17a273'], nachschlagen:['#54d0f7','#16a0dc'], bibel:['#ff6d63','#dd2f35'], kontakte:['#e9b182','#bd7a45'], einfuehrung:['#86d1ff','#3b9bf0'], heute_christlich:['#ffd458','#f5a313'], zuhause:['#8fcbff','#4289e6'], patron:['#4fd8ea','#159bb2'], kurs:['#86dc64','#45a82b'] };
  // Einzelne Farben, die von der Regel abweichen
  const EIGEN = { kontakte: { '#ffc53d': '#ffc53d', '#e93d33': '#ff5a4d', '#4aa3f0': '#4aa3f0' }, tagebuch: { '#e93d33': '#ff5a4d' }, heute: { '#fff6d8': '#ffe08a' }, dateitresor: { '#aeb7c8': '#7d889f' }, heute_ohne: { '#fff0c9': '#c79a3a' }, tagesablauf: { '#ffe2ae': '#b9803a' }, einfuehrung: { '#d9efff': '#1c2c44', '#26304f': '#dbe6f5' }, patron: { '#0c7387': '#202126' } };
  // Ganze Bilder, die eigene dunkle Zeichnungen brauchen
  const NEU = {};
  const gr = id => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${GRUND[0]}"/><stop offset="1" stop-color="${GRUND[1]}"/></linearGradient>`;
  const G = (id, d = '') => gr(id) + d + `</defs><rect width="64" height="64" fill="url(#${id})"/>`;
  const svg = x => `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">${x}</svg>`;
  const lin = (id, a, b, y1 = 8, y2 = 56) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="${y1}" x2="0" y2="${y2}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  // Landkarte bei Nacht: dieselben Strassen, Wiesen und Nadel
  NEU.karte = svg('<rect width="64" height="64" fill="#24272e"/><path d="M0 0h27L15 26 0 32z" fill="#2c5a3c"/><path d="M64 36v28H36l8-19z" fill="#2c5a3c"/><path d="M-4 52C14 46 22 60 34 70" fill="none" stroke="#2f6fa8" stroke-width="11"/><path d="M-4 39C16 33 28 30 34 18S46 2 48-4" fill="none" stroke="#6a707e" stroke-width="7.5"/><path d="M26 32c10 2 18 14 42 12" fill="none" stroke="#6a707e" stroke-width="5.5"/><g transform="translate(36 47) scale(1.42)"><path d="M0 0C-3.5-5.500-10-11.500-10-19a10 10 0 0 1 20 0C10-11.500 3.500-5.500 0 0z" fill="#ff5147"/><circle cy="-19" r="3.900" fill="#fff"/></g>');
  // Weg zum Licht bei Dämmerung
  NEU.weg = svg('<defs>' + lin('zdwa', '#262b45', '#4a3a4e', 0, 40) + '</defs><rect width="64" height="64" fill="url(#zdwa)"/><circle cx="39" cy="22" r="14" fill="#ffd77a" opacity=".22"/><circle cx="39" cy="22" r="9.500" fill="#ffc93a"/><path d="M0 34c14-9 26-7 36-4 11 3 19 2 28-3v37H0z" fill="#2b6b45"/><path d="M0 45c10-7 20-7 30-3s22 5 34-4v26H0z" fill="#1a4a30"/><path d="M38.500 30.600c4 1.900 2.500 4.400-3 7-8 3.800-8.500 7.900-1 11.400C41 52 40.500 57 34 64h18c4.500-8 1.500-13-6-16.500-5.500-2.600-5-4.500-.5-6.900 5.500-3 3.500-7.800-3.500-9.400z" fill="#f6e3b4"/>');
  // Kalenderblatt: Das Blatt bleibt hell, damit die Zahl auch klein lesbar ist
  NEU.kalender = svg(G('zdka', lin('zdkb', '#ff7468', '#e6413a', 11, 24)) + '<rect x="13" y="18" width="38" height="40" rx="6" fill="#4a4d57"/><rect x="9" y="11" width="46" height="43" rx="6.500" fill="#f4f5f8"/><path d="M15.500 11h33a6.500 6.500 0 0 1 6.500 6.500V24H9v-6.500a6.500 6.500 0 0 1 6.500-6.500z" fill="url(#zdkb)"/><path d="M21.500 7.500v8M42.500 7.500v8" fill="none" stroke="#ffd0cb" stroke-width="4.200" stroke-linecap="round"/><text x="32" y="49" text-anchor="middle" font-family="LumenText,Helvetica,Arial,sans-serif" font-weight="700" font-size="29" fill="#1d1f26">21</text>');
  // Briefumschlag in Blau
  NEU.mail = svg(G('zdma', lin('zdmb', '#74c2ff', '#2b80ee', 15, 50)) + '<rect x="9" y="15.500" width="46" height="34" rx="5.500" fill="url(#zdmb)"/><path d="M11 46.800 26.500 32M53 46.800 37.500 32" stroke="#1c4f9e" stroke-width="2" stroke-linecap="round"/><path d="M10.500 19 28.800 34.600a5 5 0 0 0 6.400 0L53.500 19" fill="none" stroke="#1b1d23" stroke-width="3.400" stroke-linecap="round"/>');
  // Aufgaben: Häkchen in Grün, ohne Blatt
  NEU.aufgaben = svg(G('zdau', lin('zdav', '#8ce685', '#36b85a')) + [0, 1, 2].map(i => { const y = 13 + i * 14; return (i < 2 ? `<rect x="11" y="${y}" width="11" height="11" rx="3.200" fill="url(#zdav)"/><path d="M13.800 ${y + 5.700}l2.200 2.300 3.500-4.500" fill="none" stroke="#17191d" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/>` : `<rect x="12.200" y="${y + 1.200}" width="8.600" height="8.600" rx="2.400" fill="none" stroke="#8a90a0" stroke-width="2.400"/>`) + `<rect x="28" y="${y + 3.300}" width="${[25, 20, 23][i]}" height="4.400" rx="2.200" fill="${i < 2 ? '#8b919f' : '#eef0f4'}"/>`; }).join(''));
  // Hörer in Rot mit hellem Herz
  NEU.anlaufstellen = svg(G('zdan', lin('zdao', '#ff9079', '#e2463a')) + `<path d="${A.anlaufstellen.match(/<path d="([^"]+)"/)[1]}" fill="url(#zdao)"/>` + '<path transform="translate(44 20) scale(1.05)" d="M0 9C-6 4.5-10 1-10-3.5-10-7-7.5-9-5-9-2.8-9-1-7.8 0-6 1-7.8 2.8-9 5-9 7.5-9 10-7 10-3.5 10 1 6 4.5 0 9z" fill="#ffe3dc"/>');
  const fertig = {};
  window.lumenDunkel = k => fertig[k] || (fertig[k] = NEU[k] || umrechnen(k));
  const umrechnen = k => {
    const x = A[k], m = x && x.match(/stop-color="(#\w{6})"\/><stop offset="1" stop-color="(#\w{6})"/); if (!m) return x; // ohne Kachelgrund bleibt es, wie es ist
    const [a, b] = HAUPT[k] || [mix(m[1], '#ffffff', .08), m[2]], [H] = hsl(m[1]);
    const zwei = mix(mix(a, b, .5), GRUND[1], .45), e = EIGEN[k] || {}, id = 'zd' + k.replace(/[^a-z]/g, '');
    let i = 0;
    let y = x.replace(/#fff(?![0-9a-f])/g, '#ffffff').replace(/#[0-9a-f]{6}/g, c => {
      i++; if (i === 1) return GRUND[0]; if (i === 2) return GRUND[1];
      if (e[c]) return e[c];
      const [h, s, l] = hsl(c), nah = Math.min(Math.abs(h - H), 360 - Math.abs(h - H)) < 28;
      if (l > .985) return `url(#${id})`;
      if (l > .74 && (nah || s < .3)) return zwei;
      if (nah && l < .74) return LOCH;
      return c;
    });
    return y.replace('<defs>', '<defs>' + lin(id, a, b));
  };
})();
(() => {
  const A = window.LUMEN_APPSYM, TON0 = { ...window.LUMEN_TON };
  let n = 0;
  if (!document.getElementById('lumenAppCss')) {
    const st = document.createElement('style'); st.id = 'lumenAppCss';
    st.textContent = '.app{background:none!important;border-color:transparent!important;overflow:hidden!important;box-shadow:0 1px 2.5px rgba(60,40,10,.22)!important;color:inherit}.app.frei{overflow:visible!important;box-shadow:none!important}'
      + '.app.tf-dunkel{outline:1px solid rgba(255,255,255,.16);outline-offset:-1px}' // «tf-»: look.js färbt den feinen Rand nicht um
      + 'svg.lapp{width:100%!important;height:100%!important;display:block;max-width:none}';
    (document.head || document.documentElement).appendChild(st);
  }
  const an = k => window.lumenSymStil !== 'linie' && A[k];
  // «Bibellese» (christlich) und «Gedanke» (ohne) haben ein eigenes Zeichen
  const bild = k => { const n = k === 'heute' && A['heute_' + window.lumenAusrichtung] ? 'heute_' + window.lumenAusrichtung : k; return window.lumenSymStil === 'dunkel' ? window.lumenDunkel(n) : A[n]; };
  window.lumenSymStilAnwenden = () => { for (const k of Object.keys(A)) window.LUMEN_TON[k] = an(k) ? (A[k].includes('data-frei') ? 'app frei' : window.lumenSymStil === 'dunkel' ? 'app tf-dunkel' : 'app') : TON0[k]; };
  const svg = window.lumenSvg;
  window.lumenSvg = (k, s) => {
    if (!an(k)) return svg(k, s);
    n++; // eigene Kennungen je Bild, sonst greifen Verläufe in versteckten Teilen ins Leere
    let x = bild(k).replace(/(id="|url\(#)([a-z]+)/g, (m, a, b) => a + b + '_' + n).replace('<svg ', `<svg class="lapp" data-sym="${k}" data-gr="${s || ''}" aria-hidden="true" `);
    if (k === 'kalender') x = x.replace('>21<', '>' + new Date().getDate() + '<');
    return x;
  };
  window.lumenSymStilAnwenden();
  document.addEventListener('lumen-ausrichtung', () => { window.lumenSymStilAnwenden(); if (window.lumenSymNeu) try { window.lumenSymNeu(); } catch {} });
  // Seiten, die ihre Symbole nur einmal zeichnen (Mehr am iPhone, Hilfe, Einrichtung): die vorhandenen an Ort und Stelle tauschen
  const tauschen = alt => {
    for (const el of document.querySelectorAll('svg.lapp[data-sym]')) {
      const k = el.dataset.sym, p = el.parentElement;
      if (p && p.classList.contains('app')) { p.classList.remove(...alt[k].split(' ')); p.classList.add(...window.LUMEN_TON[k].split(' ')); }
      el.outerHTML = window.lumenSvg(k, +el.dataset.gr || undefined);
    }
  };
  document.addEventListener('lumen-symstil', () => { const alt = { ...window.LUMEN_TON }; window.lumenSymStilAnwenden(); try { if (window.lumenSymNeu) window.lumenSymNeu(); else tauschen(alt); } catch {} });
})();

// Eigene Web-Apps (Wunsch 18.12.): kommen aus lumen://app/webapps.js, mit dem echten Symbol der Seite
window.LUMEN_WEBAPPS = [];
window.LUMEN_MSYM = {};
window.lumenWebApps = (l, m) => {
  // Echtes Logo für WhatsApp, Telegram, Threema, Zoom (21.12.), von der Seite des Dienstes geholt
  window.LUMEN_MSYM = {};
  for (const [k, v] of Object.entries(m && typeof m === 'object' ? m : {})) if (['whatsapp', 'telegram', 'threema', 'zoom'].includes(k) && v && /^data:image\/[a-z.+-]+;base64,[A-Za-z0-9+/=]+$/.test(v.icon || '')) { window.LUMEN_MSYM[k] = { icon: v.icon, voll: !!v.voll }; window.LUMEN_TON[k] = 'weiss'; }
  const T = ['gold', 'sonne', 'rot', 'salbei', 'blau', 'lila', 'terra', 'navy'];
  window.LUMEN_WEBAPPS = (Array.isArray(l) ? l : []).filter(w => w && /^w_[a-z0-9_]+$/.test(w.id));
  for (const w of window.LUMEN_WEBAPPS) {
    w.name = String(w.name || '').replace(/[<>&"'`]/g, '') || 'Web-App';
    w.host = String(w.host || '').replace(/[^a-z0-9.-]/gi, '');
    if (!/^data:image\/[a-z.+-]+;base64,[A-Za-z0-9+/=]+$/.test(w.icon || '')) w.icon = '';
    window.LUMEN_NAMEN[w.id] = w.name; window.LUMEN_TON[w.id] = w.icon && w.voll ? 'weiss' : (T.includes(w.ton) ? w.ton : 'navy');
  }
};
(() => {
  const svg = window.lumenSvg;
  window.lumenSvg = (k, s) => {
    const w = window.LUMEN_WEBAPPS.find(x => x.id === k) || window.LUMEN_MSYM[k];
    if (!w) return svg(k, s);
    if (w.icon) return w.voll ? `<img src="${w.icon}" alt="" style="width:100%;height:100%;border-radius:inherit;object-fit:cover;display:block">`
      : `<img src="${w.icon}" alt="" style="width:${s || 20}px;height:${s || 20}px;object-fit:contain;display:block">`;
    return `<b style="font:800 ${Math.round((s || 20) * 0.8)}px/1 LumenText,sans-serif">${w.name[0].toUpperCase()}</b>`;
  };
  const gr = window.lumenGruppen;
  window.lumenGruppen = an => {
    // WhatsApp, Telegram, Threema, Zoom gehören zu «Meine Web-Apps» (Wunsch 21.12.: «sind auch Web-Apps»)
    const MS = ['whatsapp', 'telegram', 'threema', 'zoom'], HOST = { whatsapp: 'web.whatsapp.com', telegram: 'web.telegram.org', threema: 'web.threema.com', zoom: 'app.zoom.us' };
    const l = gr(an).map(([g, x]) => [g, x.filter(([k]) => !MS.includes(k))]).filter(([, x]) => x.length), w = window.LUMEN_WEBAPPS;
    const msg = MS.filter(k => (an || []).includes(k)).map(k => [k, HOST[k]]);
    if (!w.length && !msg.length) return l;
    const i = l.findIndex(([g]) => g === 'Planen und Kontakt'), j = i >= 0 ? i + 1 : Math.min(2, l.length);
    const eig = w.filter(x => x.gruppe !== 'Microsoft 365'), ms = w.filter(x => x.gruppe === 'Microsoft 365');
    const neu = []; if (eig.length || msg.length) neu.push(['Meine Web-Apps', [...msg, ...eig.map(x => [x.id, x.host])]]); if (ms.length) neu.push(['Microsoft 365', ms.map(x => [x.id, x.host])]);
    return [...l.slice(0, j), ...neu, ...l.slice(j)];
  };
})();

// Nur die Werkzeug-Themen (ohne «Persönlich»): für «Alle Werkzeuge», die Seitenleiste und die Einrichtung
window.lumenThemen = an => window.lumenGruppen(an).filter(([g]) => !window.LUMEN_NUR_SUCHE.includes(g));
