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
window.LUMEN_NAMEN = { mitteilungen: 'Mitteilungen und Zeiten', begleiten: 'Ich begleite', gebete: 'Gebete', beichte: 'Beichte', zoom: 'Zoom', whatsapp: 'WhatsApp', telegram: 'Telegram', threema: 'Threema', home: 'Start', tagebuch: 'Tagebuch', heute: 'Tagesheiliger', bibel: 'Bibel', programm: 'Kurse', routinen: 'Meine Routinen', kurs: 'Gemeinsam unterwegs', anlaufstellen: 'Anlaufstellen', kalender: 'Kalender', mail: 'Mail', karte: 'Karte', dokumente: 'Dokumente', dateitresor: 'Dateitresor', uebersetzer: 'Übersetzer', nachschlagen: 'Nachschlagen', aufgaben: 'Aufgaben', notizen: 'Notizen', haushalt: 'Haushaltsbuch', kontakte: 'Kontakte', timer: 'Wecker', sprachassistent: 'Sprachassistent', rechner: 'Rechner', qr: 'QR-Codes', wetter: 'Wetter', tagesablauf: 'Mein Tagesablauf', fokuszeiten: 'Fokus- und Schlafenszeiten', passwoerter: 'Passwörter', profil: 'Mein Profil', patron: 'Mein Patron', sicherung: 'Sicherung', statistik: 'Statistik', settings: 'Einstellungen', alle: 'Alle Werkzeuge', darstellung: 'Darstellung', weg: 'Mein Weg', zuhause: 'Zuhause schützen' };
// Themen (Wahl 23.12., «Kästen»): sechs Themen für Werkzeuge; «Persönlich» (Einstellungs-Dinge) erscheint nur in ⌘K und den Einstellungen
window.LUMEN_GRUPPEN = [
  ['Mein Weg', [['tagebuch', 'Ziele, Abend, Dankbarkeit'], ['programm', 'Dein Plan für jeden Tag'], ['routinen', 'Morgen, Heimkommen, Abend'], ['statistik', 'Dein Weg in Zahlen']]],
  ['Glaube', [['heute', 'Heiliger, Lesungen, Evangelium'], ['gebete', 'Mitbeten, Rosenkranz'], ['bibel', 'Allioli-Bibel'], ['patron', 'Dein Begleiter durchs Jahr'], ['beichte', 'Kirchen und Kapellen in deiner Nähe']]],
  ['Hilfe und Begleitung', [['anlaufstellen', 'Beratung, Seelsorge, Notfall'], ['begleiten', 'Menschen begleiten, die selbst Lumen nutzen']]],
  ['Planen und Kontakt', [['kalender', 'Termine und Kirchenjahr'], ['aufgaben', 'Erinnerungen'], ['notizen', 'Gedanken und Listen'], ['timer', 'Lernzeit und Aufstehen'], ['mail', 'Posteingang'], ['kontakte', 'Adressen und Geburtstage'], ['whatsapp', 'Chats mit Bildfilter'], ['telegram', 'Chats mit Bildfilter'], ['threema', 'Chats mit Bildfilter'], ['zoom', 'Videotreffen im Browser']]],
  ['Dokumente und Wissen', [['dokumente', 'PDFs lesen und scannen'], ['dateitresor', 'Ausweise, Verträge, Scans'], ['uebersetzer', 'Texte übersetzen']]],
  ['Praktisches', [['karte', 'Orte und Wege'], ['wetter', 'Heute und morgen'], ['haushalt', 'Einnahmen und Ausgaben'], ['rechner', 'Rechnen und umrechnen'], ['qr', 'Lesen und erstellen'], ['sprachassistent', '«Hey Lumen» und Sprachbefehle']]],
  ['Persönlich', [['profil', 'Adresse und Zahlung'], ['passwoerter', 'Sicher gespeichert'], ['tagesablauf', 'Tag und Fokuszeiten'], ['sicherung', 'Umzug auf neuen Mac'], ['zuhause', 'Fernseher, Konsolen, Gäste'], ['darstellung', 'Bild und Schrift']]]
];
window.LUMEN_NUR_SUCHE = ['Persönlich'];
// Am Handy (Android) gibt es kein «Hey Lumen» (nur Mac); Messenger laufen dort als eigene Apps
if (document.documentElement?.classList?.contains('android')) window.LUMEN_GRUPPEN = window.LUMEN_GRUPPEN.map(([g, l]) => [g, l.filter(([k]) => !['sprachassistent', 'whatsapp', 'telegram', 'threema', 'zoom'].includes(k))]).filter(([, l]) => l.length);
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

// ---------- App-Symbole (Wahl der Person 25.12.: echt wie die Karte) ----------
// Jedes Symbol zeigt den Gegenstand selbst (Papier, Leder, Metall, Landschaft) und füllt die ganze Kachel. 64er Raster.
// Alle selbst gezeichnet, keine fremden Logos nachahmen. Unter «Darstellung» wählt man look.symbole: 'auto' (hell oder dunkel wie Lumen, Standard), 'hell', 'dunkel' oder 'linie'.
// Kennungen in den Zeichnungen (id) nur aus Kleinbuchstaben: lumenSvg hängt je Bild eine Nummer an. 21 und {TAG} ersetzt es durch das heutige Datum und den Wochentag.
window.LUMEN_APPSYM = {};
{
// Bausteine: L/G Verlauf (Linie/Kreis, Masse im Raster), O Verlauf je Form (Kugel), W Schatten, R Rechteck, C Kreis, P Fläche, S Strich, T Schrift, V ganzes Bild
const L=(id,st,x1=0,y1=0,x2=0,y2=64)=>`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${st.map((s,i)=>Array.isArray(s)?`<stop offset="${s[0]}" stop-color="${s[1]}"${s[2]!=null?` stop-opacity="${s[2]}"`:''}/>`:`<stop offset="${i/(st.length-1)}" stop-color="${s}"/>`).join('')}</linearGradient>`;
const G=(id,st,cx,cy,r)=>`<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${r}">${st.map((s,i)=>Array.isArray(s)?`<stop offset="${s[0]}" stop-color="${s[1]}"${s[2]!=null?` stop-opacity="${s[2]}"`:''}/>`:`<stop offset="${i/(st.length-1)}" stop-color="${s}"/>`).join('')}</radialGradient>`;
const O=(id,st,cx=.35,cy=.3,r=.75)=>`<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${st.map((s,i)=>`<stop offset="${i/(st.length-1)}" stop-color="${s}"/>`).join('')}</radialGradient>`;
const W=(id,dy,b,o,c='#0b1020')=>`<filter id="${id}" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="${dy}" stdDeviation="${b}" flood-color="${c}" flood-opacity="${o}"/></filter>`;
const B=(id,b)=>`<filter id="${id}" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="${b}"/></filter>`;
const R=(x,y,w,h,r,f,z='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${z}/>`,C=(x,y,r,f,z='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${z}/>`,P=(d,f,z='')=>`<path d="${d}" fill="${f}" ${z}/>`,S=(d,c,w,z='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${z}/>`;
const T=(x,y,s,f,t,w=600,z='')=>`<text x="${x}" y="${y}" text-anchor="middle" font-family="-apple-system,'SF Pro Display','Helvetica Neue',Inter,Arial,sans-serif" font-weight="${w}" font-size="${s}" fill="${f}" ${z}>${t}</text>`;
const V=(defs,x)=>`<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><defs>${defs}</defs>${x}</svg>`;
const voll=f=>`<rect width="64" height="64" fill="${f}"/>`;
const WOLKE='M-17 9.500a8.500 8.500 0 0 1-1.200-16.900A7.500 7.500 0 0 1-8-11.300 12.500 12.500 0 0 1 13.200-5.300 7.600 7.600 0 0 1 15.500 9.500z';
const svg=x=>`<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">${x}</svg>`;
const HERZ='M0 9.500C-6 5-11-.5-11-5.500A5.700 5.700 0 0 1 0-7.300 5.700 5.700 0 0 1 11-5.500C11-.5 6 5 0 9.500z';
const ZAHNRAD=(n,ra,ri,b)=>{let d='';for(let i=0;i<n;i++){const a=i*2*Math.PI/n,p=(r,w)=>`${(r*Math.cos(a+w)).toFixed(2)} ${(r*Math.sin(a+w)).toFixed(2)}`;d+=(i?'L':'M')+p(ri,-b*1.500)+'L'+p(ra,-b)+`A${ra} ${ra} 0 0 1 `+p(ra,b)+'L'+p(ri,b*1.500)+`A${ri} ${ri} 0 0 1 ${(ri*Math.cos((i+1)*2*Math.PI/n-b*1.500)).toFixed(2)} ${(ri*Math.sin((i+1)*2*Math.PI/n-b*1.500)).toFixed(2)}`}return d+'z'};
const PERSON=(hemd,haar,haut='url(#qh)')=>P('M-15 22c0-9.500 6-14 15-14s15 4.500 15 14z',hemd)+P('M-4 3h8v7a4 4 0 0 1-8 0z','#d89c72')+`<ellipse cx="0" cy="-3" rx="7.600" ry="9" fill="${haut}"/>`+P('M-8.600-2C-10-11-5-15.500.5-15.500S10-11 8.600-2C7.500-6 5-7.500 2-8-2-7.500-6.500-7-8.600-2z',haar);
const taste=(x,y,w,h,f,z,c,g=6)=>`<g filter="url(#qe)">${R(x,y,w,h,2.2,`url(#${f})`)}</g>`+S(`M${x+2} ${y+.9}h${w-4}`,'#fff',.8,'opacity=".55"')+(z?T(x+w/2,y+h/2+g*.36,g,c,z,600):'');
const STRAHL=(x,y,r1,r2,n,c,w,o)=>Array.from({length:n},(_,i)=>{const a=i*2*Math.PI/n;return S(`M${(x+r1*Math.cos(a)).toFixed(1)} ${(y+r1*Math.sin(a)).toFixed(1)}L${(x+r2*Math.cos(a)).toFixed(1)} ${(y+r2*Math.sin(a)).toFixed(1)}`,c,w,`opacity="${o}"`)}).join('');
Object.assign(window.LUMEN_APPSYM,{
kalender:V(L('qa',['#ff5a50','#ea2b2f'],0,0,0,20)+L('qb',['#ffffff','#f1f2f5'],0,19,0,64)+L('qc',[[0,'#000',.2],[1,'#000',0]],0,19,0,23),
 voll('url(#qb)')+R(0,0,64,19.500,0,'url(#qa)')+R(0,19.500,64,4,0,'url(#qc)')+T(32,14,10.500,'#fff','{TAG}',700,'letter-spacing=".6"')+T(32,54,35,'#1d1f27','21',500,'letter-spacing="-1"')),
mail:V(L('qa',['#53b8ff','#1470f0'])+L('qb',['#ffffff','#dfeaf8'],0,20,0,52)+L('qc',['#ffffff','#f1f6fd'],0,14,0,38)+L('qd',['#e9f1fb','#cbdcf1'],0,24,0,52)+W('qe',1.6,2.2,.3,'#052a6b')+W('qf',.9,1,.28,'#0b2f66')+`<clipPath id="qg"><rect x="7" y="14.500" width="50" height="36" rx="5"/></clipPath>`,
 voll('url(#qa)')+`<g filter="url(#qe)">${R(7,14.500,50,36,5,'url(#qb)')}</g><g clip-path="url(#qg)">${P('M4 13 30 34 4 54z','url(#qd)')}${P('M60 13 34 34 60 54z','url(#qd)')}<g filter="url(#qf)">${P('M3 55 28.500 32.500a5.200 5.200 0 0 1 7 0L61 55z','#f6f9fe')}</g><g filter="url(#qf)">${P('M3 10h58L35.600 35.300a5.200 5.200 0 0 1-7.200 0z','url(#qc)')}</g></g>`),
notizen:V(L('qa',['#ffd84d','#f8b90f'],0,0,0,17)+L('qb',['#fffefa','#f5f1e6'],0,17,0,64)+L('qc',[[0,'#6b4a00',.25],[1,'#6b4a00',0]],0,16.5,0,20.5)+L('qd',['#ffc83d','#f39a0b','#d97b00'],0,-4.5,0,4.5)+W('qe',1.8,1.5,.32),
 voll('url(#qb)')+R(0,0,64,16.500,0,'url(#qa)')+R(0,16.500,64,4,0,'url(#qc)')+Array.from({length:11},(_,i)=>C(3+i*5.8,20.500,.8,'#d9d2bf')).join('')+[30,40.500,51].map(y=>S(`M0 ${y}h64`,'#d8dbe2',.8)).join('')+S('M8 27.500c2.500-3.500 4 1.500 6.500-.8s3.500-2 5.500.3 4-1.500 6-.5M8 38c2-2.500 4 .8 6-.5s3-1.200 5 .2','#3b4253',1.700)+`<g filter="url(#qe)" transform="translate(25.500 52.500) rotate(-45)">${P('M0 0 8-4.500v9z','#f3d3a5')}${P('M0 0 3-1.700v3.400z','#2c303a')}${R(8,-4.500,27,9,0,'url(#qd)')}${R(8,-1.500,27,3,0,'#ffd873','opacity=".55"')}${R(35,-4.500,4,9,0,'#c9ced8')}${R(39,-4.500,6,9,2.2,'#ff7d86')}</g>`),
aufgaben:V(L('qb',['#ffffff','#eff1f5'])+L('qa',['#5fdc78','#1eb14b'],0,0,0,64)+W('qe',.7,.8,.25,'#0a5a25'),
 voll('url(#qb)')+[0,1,2].map(i=>{const y=14.500+i*17.500,f=i<2;return (f?`<g filter="url(#qe)">${C(13.500,y,6,'url(#qa)')}</g>`+S(`M10.700 ${y+.2}l2 2 3.700-4.200`,'#fff',1.900):`<circle cx="13.500" cy="${y}" r="5.300" fill="none" stroke="#b9bfca" stroke-width="1.500"/>`)+S(`M25.500 ${y-2.400}h${[26,20,28][i]}`,f?'#b4bac6':'#2b303c',2.600)+S(`M25.500 ${y+3}h${[15,24,17][i]}`,'#d7dbe2',2)+(i<2?S(`M25.500 ${y+8.750}h38.500`,'#dfe2e8',.7):'')}).join('')),
tagebuch:V(L('qa',['#a5663a','#7a4322','#64351a'],0,0,64,64)+L('qb',['#5b2f16','#7d4726','#5d3118'],0,0,11,0)+L('qc',[[0,'#000',.35],[1,'#000',0]],11,0,15,0)+L('qd',['#f5564e','#c81f2b'],0,0,0,40)+G('qg',[[0,'#fff',.28],[1,'#fff',0]],24,6,44)+L('qh',['#ffe7ae','#d9a84a'],0,22,0,44)+W('qe',.8,.9,.4),
 voll('url(#qa)')+voll('url(#qg)')+R(0,0,11,64,0,'url(#qb)')+R(11,0,4,64,0,'url(#qc)')+`<rect x="16" y="4" width="54" height="56" rx="4" fill="none" stroke="#e7bd8f" stroke-opacity=".6" stroke-width=".9" stroke-dasharray="2.200 1.700"/>`+`<g filter="url(#qe)">${R(21,22,24,17,2.500,'url(#qh)')}</g>`+S('M25.500 28h15M25.500 33h9','#8d6320',1.700)+`<g filter="url(#qe)">${P('M50-2h8.500v41l-4.250-3.800L50 39z','url(#qd)')}</g>`),
wetter:V(L('qa',['#1c7be8','#55b4fa','#a5dcff'])+G('qb',[[0,'#fff3b0',.95],[.35,'#ffe27a',.45],[1,'#ffe27a',0]],22,22,27)+O('qc',['#fff6bf','#ffd63f','#ffb411'],.4,.35,.7)+L('qd',['#ffffff','#f3f9ff','#c3def7'],0,-15,0,10)+L('qf',['#e4f2ff','#a9d1f5'],0,-15,0,10)+W('qe',1.800,2.200,.24,'#0a3f86'),
 voll('url(#qa)')+C(22,22,27,'url(#qb)')+C(22,22,11.500,'url(#qc)')+`<g transform="translate(52 32) scale(.8)" opacity=".85">${P(WOLKE,'url(#qf)')}</g><g transform="translate(34 46) scale(1.180)" filter="url(#qe)">${P(WOLKE,'url(#qd)')}</g>`),
timer:V(L('qa',['#34373f','#0e1015'])+O('qb',['#ffffff','#f4f5f8','#dcdfe6'],.5,.4,.65)+W('qe',1.500,1.800,.55)+W('qf',.7,.7,.3),
 voll('url(#qa)')+`<g filter="url(#qe)">${C(32,32,26,'url(#qb)')}</g>`+Array.from({length:60},(_,i)=>{const a=i*Math.PI/30,h=i%5===0,r=h?20.500:22.500;return S(`M${(32+r*Math.sin(a)).toFixed(2)} ${(32-r*Math.cos(a)).toFixed(2)}L${(32+23.8*Math.sin(a)).toFixed(2)} ${(32-23.8*Math.cos(a)).toFixed(2)}`,h?'#22252d':'#a5abb7',h?1.500:.6)}).join('')+`<g filter="url(#qf)">${S('M32 32 23.500 25.500','#1a1c22',3.400)}${S('M32 32 43.500 18.500','#1a1c22',2.600)}</g><g filter="url(#qf)">${S('M28.800 24.500 38.500 48','#ff7a1a',1.300)}</g>`+C(32,32,2.500,'#ff7a1a')+C(32,32,.9,'#fff')),
bibel:V(L('qa',['#c02a33','#8e1420','#6d0c17'],0,0,64,64)+G('qg',[[0,'#fff',.25],[1,'#fff',0]],20,8,44)+L('qb',['#5e0913','#96202a','#650c16'],0,0,9,0)+L('qc',[[0,'#000',.35],[1,'#000',0]],9,0,13,0)+L('qh',['#fff0b8','#e6b54c','#b9832a'],0,14,0,48)+L('qp',['#fffaf0','#d8cdb6'],58,0,64,0)+W('qe',.6,.5,.45),
 voll('url(#qa)')+voll('url(#qg)')+R(0,0,9,64,0,'url(#qb)')+R(9,0,4,64,0,'url(#qc)')+R(59,0,5,64,0,'url(#qp)')+[60.300,61.700,63].map(x=>S(`M${x} 0v64`,'#b8ab90',.35)).join('')+R(58,0,1,64,0,'#4d0810')+`<rect x="15" y="5" width="38" height="54" rx="2.500" fill="none" stroke="url(#qh)" stroke-width="1.100"/><g filter="url(#qe)">${P('M31.700 14h4.600v9.700H45v4.600h-8.700V49h-4.600V28.300H23v-4.600h8.700z','url(#qh)')}</g>`),
gebete:V(G('qa',['#4a63b5','#25357a','#121a45'],24,16,58)+O('qb',['#fff8d8','#f0c65a','#a8701c'])+L('qh',['#fff1bd','#e5b047','#a8701c'],0,36,0,62)+W('qe',1.200,1,.5),
 voll('url(#qa)')+`<circle cx="32" cy="20.500" r="17" fill="none" stroke="#c99a3c" stroke-width=".9"/><g filter="url(#qe)">`+Array.from({length:14},(_,i)=>{const a=(i+.5)*Math.PI/7+Math.PI/2;return C((32+17*Math.cos(a)).toFixed(2),(20.500+17*Math.sin(a)).toFixed(2),3.100,'url(#qb)')}).join('')+C(32,39,3.500,'url(#qb)')+P('M30 42.500h4v5h5.200a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H34v8.500a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1v-8.500h-5.200a1 1 0 0 1-1-1v-2a1 1 0 0 1 1-1H30z','url(#qh)')+'</g>'),
beichte:V(L('qa',['#3f97f0','#a9dbff','#e9f6ff'],0,0,0,46)+L('qb',['#8fd86a','#3f9f43'],0,42,0,64)+L('qc',['#6ec45a','#2f8a3c'],0,46,0,64)+L('qw',['#ffffff','#e6e9ef'],20,0,46,0)+L('qd',['#d9694a','#a8402b'],0,22,0,38)+L('qk',['#dfe3ea','#c3cad6'],0,30,0,54)+L('qp',['#8a5a34','#5c3719'],0,42,0,54)+W('qe',1,1.200,.25),
 voll('url(#qa)')+P('M-2 48C10 38 26 41 36 44s22-3 30-6v28H-2z','url(#qb)')+`<g filter="url(#qe)">${P('M34 37h22v16H34z','url(#qk)')}${P('M31 38.500 36 28h17l5.500 10.500z','url(#qd)')}${P('M14 27h20v26H14z','url(#qw)')}${P('M11.500 28.500 24 12l12.500 16.500z','url(#qd)')}</g>`+S('M24 3.500v9M20.800 6.700h6.400','#c9932f',1.800)+P('M20.500 53v-7.500a3.500 3.500 0 0 1 7 0V53z','url(#qp)')+C(24,33,3.200,'#5b9bd8')+S('M24 29.800v6.400M20.800 33h6.400','#fff',.7)+[41,49].map(x=>P(`M${x-1.800} 48v-4.500a1.800 1.800 0 0 1 3.600 0V48z`,'#5b86b5')).join('')+P('M-2 55c16-5 40-3 68-1v12H-2z','url(#qc)')+P('M20.500 53h7c1 4-3 6-6 11h-12c4-5 11-7 11-11z','#f0dfb8')),
heute:V(L('qa',['#5aa9f0','#cbe8ff','#fff1c9'])+L('qb',['#ffffff','#e3e8f2'],22,0,44,0)+L('qc',['#c8323a','#8a1524'],18,20,48,64)+O('qh',['#ffe3ca','#efbb93'])+O('qn',['#fffbe0','#ffe07a','#f0b02c'],.5,.5,.55)+L('qw',['#ffffff','#dfeefb'],0,48,0,64)+W('qe',1.200,1.400,.28,'#123a66'),
 voll('url(#qa)')+STRAHL(32,17,14,60,18,'#fff',1.700,.4)+C(32,17,12.500,'url(#qn)')+`<circle cx="32" cy="17" r="12.500" fill="none" stroke="#d9961f" stroke-width="1"/><g filter="url(#qe)">${S('M50 12v50','#9a6a35',2.200)}${S('M50 14c0-8 9-8 9-1.500 0 4-5 4.500-5 1.500','#d9a53a',2.300)}${P('M32 24c7 0 12 4 13.500 12L49 62H15l3.500-26C20 28 25 24 32 24z','url(#qb)')}${P('M25 25.500C19 27 16.500 31 15.500 37L11 62h13c1-13 .5-25 5.500-37.500zM39 25.500c6 1.500 8.500 5.500 9.500 11.500l3 25H40c-1-13-.5-25-5.500-37.500z','url(#qc)')}</g>`+P('M32 8.500c4.600 0 7.200 3.200 7 8-.3 6-3 10.500-7 10.500s-6.700-4.500-7-10.500c-.2-4.800 2.400-8 7-8z','#5b3a22')+P('M32 11c3.300 0 5 2.300 5 5.500 0 4-2 6.500-5 6.500s-5-2.500-5-6.500C27 13.300 28.700 11 32 11z','url(#qh)')+S('M32 33v10M28.500 36.500h7','#c98e22',1.900)+P('M-2 58c6-5 11-4 14-1 4-5 11-5 14-1 5-4 11-3 14 1 4-4 10-3 13 1 4-3 8-3 13-1v9H-2z','url(#qw)')),
programm:V(L('qa',['#6f94ff','#2b49d2'])+G('qg',[[0,'#fff',.35],[1,'#fff',0]],20,4,44)+L('qb',['#3a4260','#171c30'],0,12,0,40)+L('qc',['#2b3252','#0f1324'],0,30,0,52)+L('qt',['#4e5878','#2a3150'],8,26,56,26)+L('qh',['#ffe892','#eba91f'],0,26,0,56)+W('qe',2.200,2.200,.4,'#071250'),
 voll('url(#qa)')+voll('url(#qg)')+`<g filter="url(#qe)">${P('M17 29v13.500C17 48 23.500 51 32 51s15-3 15-8.500V29z','url(#qc)')}${P('M30.600 12.800a3.500 3.500 0 0 1 2.800 0L59.500 25a1.500 1.500 0 0 1 0 2.700L33.400 40a3.500 3.500 0 0 1-2.800 0L4.500 27.700a1.500 1.500 0 0 1 0-2.700z','url(#qb)')}</g>`+P('M4 26.800 30.600 39.300a3.500 3.500 0 0 0 2.800 0L60 26.800a1.500 1.500 0 0 1-.5 1.900L33.400 41.300a3.500 3.500 0 0 1-2.800 0L4.500 28.700a1.500 1.500 0 0 1-.5-1.900z','url(#qt)')+C(32,25.800,1.800,'#f2b935')+S('M32 25.800 51.500 31v13','url(#qh)',1.700)+P('M51.500 43c2.600 0 3.200 5 3.700 12.500a1 1 0 0 1-1 1h-5.400a1 1 0 0 1-1-1C48.300 48 48.900 43 51.500 43z','url(#qh)')+S('M49.500 47.500h4','#b87a10',1)),
rechner:V(L('qa',['#fdfdfe','#d9dee7'])+L('qb',['#9fc4b4','#d3ecdd'],0,6,0,21)+L('qk',['#ffffff','#e3e7ee'],0,24,0,62)+L('qo',['#ffb347','#f27a12'],0,24,0,62)+L('qr',['#5b6474','#3a414e'],0,24,0,36)+W('qe',.9,.7,.38,'#1b2333'),
 voll('url(#qa)')+R(5,5,54,16.500,3.500,'#39404c')+R(6.500,6.500,51,13.500,2.500,'url(#qb)')+S('M8 8.200h48','#000',1.400,'opacity=".14"')+P('M34 6.500h14l-8 13.500H26z','#fff','opacity=".22"')
 +[0,1,2].map(i=>[0,1,2,3].map(j=>{if(j===3&&i===2)return '';if(j===3&&i===1)return taste(46.700,37.100,12.300,21.900,'qo','');return taste(5+j*13.900,25.500+i*11.600,12.300,10.300,j===3?'qo':i?'qk':'qr','')}).join('')).join('')+S('M49.900 30.650h5.900M49.900 48h5.900M52.850 45.050v5.900M8.700 28.200l4.900 4.900M13.600 28.200l-4.900 4.900M22.100 29.200h5.900M22.100 32.100h5.900M36 30.650h5.900','#fff',1.700)+[[38.950,28],[38.950,33.300]].map(([x,y])=>C(x,y,1.050,'#fff')).join('')),
haushalt:V(L('qa',['#2b303c','#12151c'])+L('qb',['#57d98a','#1a9e55'],0,8,0,30)+L('qc',['#ffd24a','#f2a013'],0,17,0,38)+L('qd',['#5fb4ff','#1c6fe8'],0,26,0,48)+L('ql',['#a86c40','#7b4522','#633418'],0,36,0,64)+W('qe',-.6,1.200,.4)+G('qg',[[0,'#fff',.25],[1,'#fff',0]],20,38,34),
 voll('url(#qa)')+[['qb',7],['qc',16.500],['qd',26]].map(([f,y])=>`<g filter="url(#qe)">${R(6,y,52,34,5,`url(#${f})`)}</g>`).join('')+S('M12 12.500h13','#eafff2',2)+S('M12 22h9','#fff7dc',2)+S('M12 31.500h15','#e4f2ff',2)+C(51,12.500,2,'#eafff2')+C(51,22,2,'#fff7dc')+C(48.500,31.500,2.400,'#fff','opacity=".9"')+C(51.500,31.500,2.400,'#bfe0ff','opacity=".8"')+`<g filter="url(#qe)">${P('M0 37.500h20c3.500 0 4.500 6.500 12 6.500s8.500-6.500 12-6.500h20V66H0z','url(#ql)')}</g>`+P('M0 37.500h20c3.500 0 4.500 6.500 12 6.500s8.500-6.500 12-6.500h20V66H0z','url(#qg)')+S('M0 40.300h19c3.300 0 4.500 6.500 13 6.500s9.700-6.500 13-6.500h19M0 60h64','#edc397',.9,'stroke-dasharray="2.200 1.800" opacity=".75"')),
statistik:V(L('qb',['#ffffff','#eff1f5'])+L('qa',[[0,'#ff8a2b',.55],[1,'#ff8a2b',0]],0,18,0,58)+L('qs',['#ff5e3a','#ffa42b'],0,0,64,0)+W('qe',1,1,.3,'#8a3300'),
 voll('url(#qb)')+[14,25,36,47].map(y=>S(`M0 ${y}h64`,'#dfe2e9',.7)).join('')+P('M0 48C8 47 10 38 17 39s8 6 14 1 6-17 13-18 7 4 20-11v53H0z','url(#qa)')+`<g filter="url(#qe)">${S('M-2 48C8 47 10 38 17 39s8 6 14 1 6-17 13-18 6 2 9-2','url(#qs)',3.400)}</g>`+C(53,20,5,'#fff',`filter="url(#qe)"`)+C(53,20,3.200,'#ff8f2b')+[8,20,32,44,56].map(x=>S(`M${x} 57v2`,'#b6bcc8',1.200)).join('')),
home:V(L('qa',['#57b0f7','#c9ebff'],0,0,0,50)+L('qb',['#fffdf6','#ecdfc8'],0,24,0,58)+L('qc',['#ff7a55','#d13f2a'],0,8,0,32)+L('qd',['#b5683a','#7c3f1e'],0,40,0,58)+L('qe',['#fff0a8','#ffc44d'],0,34,0,46)+L('qf',['#86d264','#3b9a41'],0,50,0,64)+O('qg',['#8fdc6c','#2f8f3c'])+W('qh',1.2,1.500,.28),
 voll('url(#qa)')+P('M-2 52c18-5 46-5 68 0v14H-2z','url(#qf)')+R(42,9,6.500,14,1,'#b3472f')+R(41,8,8.500,3,1,'#8f3322')+`<g filter="url(#qh)">${P('M11 28 32 11l21 17v28H11z','url(#qb)')}${P('M29.300 6.700a4.200 4.200 0 0 1 5.400 0L61 28.500a2.700 2.700 0 0 1-3.500 4.100L32 11.800 6.500 32.600A2.700 2.700 0 0 1 3 28.500z','url(#qc)')}</g>`+R(26.500,37,11,19,1.500,'#fff')+R(27.700,38.200,8.600,17.800,.8,'url(#qd)')+C(34.500,47.500,.8,'#ffd97a')+[14.500,41].map(x=>R(x,35,9,10,1.200,'#fff')+R(x+1,36,7,8,.5,'url(#qe)')+S(`M${x+4.500} 36v8M${x+1} 40h7`,'#fff',.9)).join('')+C(32,24.500,3.700,'#fff')+C(32,24.500,2.700,'url(#qe)')+C(9,55,5.500,'url(#qg)')+C(15.500,57,4.300,'url(#qg)')+C(55,55.500,5.500,'url(#qg)')+P('M27 56h10l4 10H23z','#e9d8b6')),
zuhause:V(L('qa',['#101a4a','#2f4d9e','#6f86cf'])+L('qb',['#33406f','#1b2447'],0,30,0,58)+L('qc',['#566399','#2b3767'],0,24,0,40)+L('qe',['#fff3b5','#ffbe3d'],0,40,0,52)+G('qg',[[0,'#ffd873',.65],[1,'#ffd873',0]],32,47,24)+L('qf',['#1f3d50','#0e1f33'],0,52,0,64),
 voll('url(#qa)')+[[8,9],[54,7],[59,20],[5,24],[47,14],[15,16]].map(([x,y],i)=>C(x,y,i%2?.6:.9,'#fff','opacity=".85"')).join('')+C(32,47,24,'url(#qg)')+P('M-2 55h68v11H-2z','url(#qf)')+P('M17 38 32 27l15 11v18H17z','url(#qb)')+P('M30.300 24.600a2.800 2.800 0 0 1 3.400 0L51.500 38a2 2 0 0 1-2.500 3.200L32 28.500 15 41.200A2 2 0 0 1 12.500 38z','url(#qc)')+R(21.500,42.500,8,8,1,'url(#qe)')+R(34.500,42.500,8,8,1,'url(#qe)')+S('M25.500 42.500v8M38.500 42.500v8','#33406f',.9)+S('M27.200 19.600a7 7 0 0 1 9.600 0','#8fe3ff',2.700)+S('M22.600 14.800a13.700 13.700 0 0 1 18.800 0','#8fe3ff',2.700,'opacity=".85"')+S('M18 10a20.400 20.400 0 0 1 28 0','#8fe3ff',2.700,'opacity=".6"')),
weg:V(L('qa',['#5a9ff0','#ffd9a0','#ffedc4'],0,0,0,36)+G('qg',[[0,'#fff6c8',1],[.35,'#ffe08a',.6],[1,'#ffe08a',0]],40,24,24)+O('qs',['#fffbe0','#ffcf45'])+L('qb',['#8ea6cf','#c3cfe3'],0,12,0,36)+L('qc',['#a5d977','#4fae55'],0,32,0,54)+L('qd',['#5fbf58','#1f7f3c'],0,42,0,64)+L('qp',['#fff3cf','#e8c88a'],0,33,0,64)+L('qt',['#3fa05a','#17653a'],0,36,0,52),
 voll('url(#qa)')+P('M-2 36 12 17l8 9 7-6 12 14 9-9 18 13v8H-2z','url(#qb)')+P('M12 17l8 9-5 1-3-2-4 1.500zM27 20l6 7-4 .5-2-1.500-4 1.500-1.500-2.500z','#fff','opacity=".85"')+C(40,24,24,'url(#qg)')+C(40,24,7,'url(#qs)')+P('M-2 37c14-8 26-6 37-3 11 3 20 2 31-3v36H-2z','url(#qc)')+P('M-2 48c11-7 21-7 31-3s23 5 37-4v26H-2z','url(#qd)')+P('M39.300 34.600c4 1.900 2 4-3 6.300-8 3.600-8.500 7.300-1 10.400C42 54 41 59 34.500 66h18.800c4.700-8.500 1.700-13.500-6-16.500-5.500-2.200-5-3.800-.5-6 5.500-2.700 3-7-3.500-8.700z','url(#qp)')+[[10,46,1],[17,49,.75],[57,45,.8]].map(([x,y,s])=>`<g transform="translate(${x} ${y}) scale(${s})">${R(-1,4,2,5,0,'#6b4427')}${P('M0-11 6-2H3.500L8 5H-8l4.500-7H-6z','url(#qt)')}</g>`).join('')),
begleiten:V(L('qa',['#ffb2c6','#f05a86'])+G('qg',[[0,'#fff',.6],[1,'#fff',0]],32,20,30)+O('qb',['#ff8c93','#ee2f49','#b50f2e'],.32,.25,.85)+L('qh',['#ffdfc4','#f2b48a','#dc9266'],0,36,0,62)+L('qi',['#ffe6d0','#eeb089'],0,34,0,50)+L('qs',['#4f7fe0','#2c50ac'],0,0,64,0)+W('qe',1.500,1.600,.3,'#6d0a28'),
 voll('url(#qa)')+C(32,20,30,'url(#qg)')+`<g filter="url(#qe)">${P('M-2 45h9l14-2.500c4-.7 6 .8 9 2.500l8 1.500c4 .8 4 5.500 0 5.500l-8 .3 9 .4c3 0 5-1 7-2.500l9-7c3.500-2.500 7 1 4.500 4.500L48 60c-2 2.500-4 3.500-8 3.500H-2z','url(#qh)')}</g>`+P('M-2 43.500h10a2 2 0 0 1 2 2V66H-2z','url(#qs)')+R(8,42.500,4,24,1.500,'#fff')+S('M30.500 52.200c3 .5 6 .4 9-.2','#c67f55',1)+`<g transform="translate(35 23) scale(1.620)"><g filter="url(#qe)">${P(HERZ,'url(#qb)')}</g><ellipse cx="-5.600" cy="-6" rx="3" ry="1.900" transform="rotate(-35 -5.600 -6)" fill="#fff" opacity=".6"/></g>`),
kurs:V(L('qa',['#8fd0f5','#d7f0ff'],0,0,0,40)+L('qb',['#9ede7a','#4faa4c'],0,34,0,64)+O('qg',['#a5e07c','#3f9a48'])+O('qh',['#ffe3ca','#efbb93'])+L('qc',['#3f8df0','#1c56c2'],0,8,0,22)+L('qd',['#ffb545','#ee7f1b'],0,8,0,22)+W('qe',1,1.400,.28),
 voll('url(#qa)')+C(6,28,14,'url(#qg)')+C(58,26,15,'url(#qg)')+C(32,31,10,'url(#qg)')+P('M-2 40c18-5 46-5 68 0v26H-2z','url(#qb)')+`<g transform="translate(43.500 38.500) scale(1.180)" filter="url(#qe)">${PERSON('url(#qd)','#5b3520')}</g><g transform="translate(21.500 41) scale(1.280)" filter="url(#qe)">${PERSON('url(#qc)','#2e2a33')}</g>`),
heute_christlich:V(L('qa',['#ffd766','#f29f12'])+G('qg',[[0,'#fffbe0',.95],[1,'#fff3b0',0]],32,20,34)+L('qb',['#fffdf6','#f6ecd4','#d9c49a'],4,0,32,0)+L('qc',['#d9c49a','#f6ecd4','#fffdf6'],32,0,60,0)+L('qd',['#9c2430','#64101b'],0,20,0,58)+L('qh',['#f0c25a','#b07a1c'],0,24,0,46)+W('qe',1.600,1.800,.35,'#6b3b00'),
 voll('url(#qa)')+Array.from({length:16},(_,i)=>{const a=i*Math.PI/8;return S(`M32 20L${(32+60*Math.cos(a)).toFixed(1)} ${(20+60*Math.sin(a)).toFixed(1)}`,'#fff8d6',2.200,'opacity=".35"')}).join('')+C(32,20,34,'url(#qg)')+`<g filter="url(#qe)">${P('M2 21c11-4 22-3 30 2 8-5 19-6 30-2v35c-11-3-22-2.500-30 2-8-4.500-19-5-30-2z','url(#qd)')}</g>`+P('M5 18.500c10-3.500 20-2.500 27 2.500v33c-7-4.500-17-5-27-2z','url(#qb)')+P('M59 18.500c-10-3.500-20-2.500-27 2.500v33c7-4.500 17-5 27-2z','url(#qc)')+S('M10 25c6-1.500 11-1.200 16 .8M10 31c6-1.500 11-1.200 16 .8M10 37c6-1.500 11-1.200 16 .8M10 43c6-1.500 11-1.200 16 .8','#a9987a',1.400)+P('M44 23.500l3.500-.5v7l5.500-.6v3.500l-5.500.6v12l-3.500.6v-12.200l-5 .8v-3.500l5-.8z','url(#qh)')+P('M30.500 20h3v40l-1.500-2-1.500 2z','#d8323a')),
heute_ohne:V(L('qa',['#26345f','#101730'])+G('qg',[[0,'#ffe58a',.95],[.4,'#ffc83d',.4],[1,'#ffc83d',0]],32,26,34)+G('qb',[[0,'#fffef0',1],[.5,'#ffe98f',.95],[1,'#ffc234',.9]],32,27,19)+L('qc',['#8a919e','#f1f3f7','#9aa1ae','#5c6370'],23,0,41,0),
 voll('url(#qa)')+C(32,26,34,'url(#qg)')+P('M32 6.500c-10.500 0-18 7.700-18 17.500 0 6.500 3.200 10.500 6 14 2 2.500 3.200 4.500 3.500 7.500h17c.3-3 1.500-5 3.500-7.500 2.800-3.500 6-7.500 6-14 0-9.800-7.500-17.500-18-17.500z','url(#qb)')+S('M28 45 26 29c2.500 2 3.500-2 6-2s3.500 4 6 2l-2 16','#f08a00',1.500)+P('M20 20c1-5 4.500-8.500 9-9.500','none','stroke="#fff" stroke-width="2.600" stroke-linecap="round" opacity=".85"')+R(23.500,45.500,17,3.800,1.500,'url(#qc)')+R(24,49.900,16,3.600,1.500,'url(#qc)')+R(25,54.100,14,3.400,1.500,'url(#qc)')+P('M28 58h8c0 2.500-2 3.500-4 3.500S28 60.500 28 58z','#3c424e')),
patron:V(L('qa',['#c9c0ae','#8f8571'])+L('qb',['#2f8fe0','#1a3f9c'],0,8,0,58)+L('qc',['#ffd95c','#f09a1c'],0,10,0,34)+L('qd',['#e2483f','#9d1a2b'],0,34,0,60)+W('qe',.8,1,.5)+`<clipPath id="qk"><path d="M12 64V29a20 20 0 0 1 40 0v35z"/></clipPath>`+G('qg',[[0,'#fff',.4],[1,'#fff',0]],32,24,26),
 voll('url(#qa)')+S('M0 14h10M54 14h10M0 28h8M56 28h8M0 42h8M56 42h8M0 56h8M56 56h8M6 0v14M58 0v14M3 28v14M61 28v14M4 56v8M60 56v8','#6f6653',.9,'opacity=".6"')+`<g filter="url(#qe)">${P('M8 66V29a24 24 0 0 1 48 0v37z','#e9e2d2')}</g>`+P('M11 66V29a21 21 0 0 1 42 0v37z','#262a33')+`<g clip-path="url(#qk)">${voll('url(#qb)')}${P('M12 9h12v14H8zM52 9H40v14h16z','#5cc6e8')}${P('M8 44h12v22H8zM44 44h12v22H44z','#39a878')}${C(32,25,13,'url(#qc)')}${P('M16 66c0-16 6-24 16-24s16 8 16 24z','url(#qd)')}${P('M27 42h10l2 24H25z','#f6ecd4')}${C(32,42,0,'#fff')}${P('M32 16.500c5 0 8 3.500 8 9S37 38 32 38s-8-7-8-12.500 3-9 8-9z','#7a4a2a')}${P('M32 19.500c3.600 0 5.700 2.700 5.700 6.700s-2.200 7.300-5.700 7.300-5.700-3.300-5.700-7.300 2.100-6.700 5.700-6.700z','#f6cfa8')}${S('M32 47v9M28.500 50.500h7','#b07a1c',1.800)}${S('M32 9v3M12 33l7-4M52 33l-7-4M12 44h8.500M43.500 44H52M20 52l-8 4M44 52l8 4M25 42l-6 24M39 42l6 24M24 13l-4-5M40 13l4-5','#262a33',1.300)}<circle cx="32" cy="25" r="13" fill="none" stroke="#262a33" stroke-width="1.300"/>${C(32,24,26,'url(#qg)')}</g>`),
anlaufstellen:V(L('qa',['#ff7a68','#d8262f'])+G('qk',[[0,'#fff',.35],[1,'#fff',0]],16,6,44)+L('qb',['#ffffff','#f1f3f8','#c3cad8'],14,16,44,56)+O('qc',['#ffffff','#ffe3e3','#ffb9bf'],.35,.25,.9)+W('qe',2,2,.35,'#5c0610'),
 voll('url(#qa)')+voll('url(#qk)')+`<g filter="url(#qe)">${P('M15.500 13.500c2.500-2.300 6-1.800 7.700 1l4 6.700c1.500 2.500 1 5.300-1 7.200l-2.700 2.500c2 4.700 5.800 8.600 10.500 10.700l2.700-2.600c2-1.900 5-2.200 7.200-.7l6.400 4.200c2.700 1.800 3 5.400.7 7.700l-3.200 3.200c-2.200 2.200-5.300 3-8.300 2.200C23 51.500 11.700 39.500 9.500 24.300c-.5-3 .5-6 2.700-7.900z','url(#qb)')}</g>`+S('M16.500 17c1.200-1 2.700-.8 3.500.5M13.500 25c2 11 10 20.500 21 25','#fff',1.500,'opacity=".9"')+`<g transform="translate(45 21) scale(1.080)" filter="url(#qe)">${P(HERZ,'url(#qc)')}</g>`),
kontakte:V(L('qa',['#c98a55','#8e5227'])+L('qb',['#ffffff','#eef0f4'])+L('qc',['#a9d0f8','#5d93dc'],0,12,0,42)+O('qh',['#ffe3ca','#efbb93'])+L('qd',['#35b38a','#147a5a'],0,8,0,22)+W('qe',1.200,1.500,.35,'#3d1c04')+`<clipPath id="qk"><circle cx="29" cy="25" r="13.500"/></clipPath>`,
 voll('url(#qa)')+[['#ffc53d',9],['#ff5a4d',23],['#4aa3f0',37]].map(([f,y])=>`<g filter="url(#qe)">${R(46,y,15,11.500,3,f)}</g>`).join('')+`<g filter="url(#qe)">${R(-4,5,56,54,5,'url(#qb)')}</g>`+[13,23,33,43,52].map(y=>C(5,y,1.700,'#a8602f')+S(`M-2 ${y}h6`,'#c6ccd6',1.600)).join('')+C(29,25,13.500,'url(#qc)')+`<g clip-path="url(#qk)"><g transform="translate(29 26) scale(.92)">${PERSON('url(#qd)','#6b4226')}</g></g>`+S('M16.500 45.500h25','#363b47',2.600)+S('M20 51.500h18','#b9bfca',2.200)),
dokumente:V(L('qa',['#eaf4ff','#b9d9fa'])+L('qb',['#4fb0ff','#1c76e6'],0,30,0,62)+L('qc',['#2f8bea','#155bbd'],0,12,0,40)+L('qp',['#ffffff','#eef1f6'],0,8,0,44)+W('qe',1,1.400,.25,'#0a2f6b')+W('qf',-1,1.800,.3,'#0a2f6b'),
 voll('url(#qa)')+`<g filter="url(#qe)">${P('M5 17a4 4 0 0 1 4-4h12l5 5h29a4 4 0 0 1 4 4v34H5z','url(#qc)')}</g><g filter="url(#qe)" transform="rotate(-5 32 30)">${R(12,9,34,40,2,'url(#qp)')}</g><g filter="url(#qe)" transform="rotate(3 32 30)">${R(17,6.500,34,42,2,'url(#qp)')}${S('M22 13h14','#2f7fe0',2.400)}${S('M22 18.500h24M22 23.500h24M22 28.500h18','#b4bcc9',1.500)}</g><g filter="url(#qf)">${P('M1.500 35a3.500 3.500 0 0 1 3.500-4h54a3.500 3.500 0 0 1 3.500 4L59.500 57a4.500 4.500 0 0 1-4.500 4H9a4.500 4.500 0 0 1-4.500-4z','url(#qb)')}</g>`+S('M5.500 32.700h53','#9fd3ff',1,'opacity=".9"')+R(24,43,16,7.500,1.800,'#fff','opacity=".92"')+S('M27.500 46.750h9','#7fb2ee',1.500)),
dateitresor:V(L('qa',['#8f99ab','#5a6375','#3b4252'],0,0,64,64)+L('qb',['#dfe4ec','#a4adbd','#7a8496'],8,8,56,56)+O('qc',['#ffffff','#b9c1cf','#6d7687'],.35,.3,.85)+L('qd',['#f7f9fc','#99a2b3'],0,20,0,44)+L('qh',['#ffe08a','#c78a22'],0,26,0,38)+W('qe',1.200,1.300,.45)+W('qf',.6,.6,.4),
 voll('url(#qa)')+`<rect x="4.500" y="4.500" width="55" height="55" rx="9" fill="#2c3240"/><g filter="url(#qe)">${R(7,7,50,50,7,'url(#qb)')}</g>`+`<rect x="9.500" y="9.500" width="45" height="45" rx="5" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width=".9"/>`+[[13,13],[51,13],[13,51],[51,51]].map(([x,y])=>C(x,y,1.700,'#69728a')+C(x-.3,y-.4,1,'#e9edf3')).join('')+[20,36].map(y=>R(3,y,5,9,1.800,'url(#qd)','stroke="#4a5263" stroke-width=".6"')).join('')+`<g filter="url(#qe)">${Array.from({length:5},(_,i)=>{const a=i*2*Math.PI/5-Math.PI/2,x=32+15*Math.cos(a),y=32+15*Math.sin(a);return S(`M32 32L${x.toFixed(1)} ${y.toFixed(1)}`,'#e8ecf2',3.400)+C(x.toFixed(1),y.toFixed(1),3,'url(#qc)')}).join('')}<circle cx="32" cy="32" r="11.500" fill="none" stroke="#dfe4ec" stroke-width="3.200"/></g>`+C(32,32,5.800,'url(#qh)','filter="url(#qf)"')+C(32,31,1.300,'#5b3d0a')+P('M31.300 31.300h1.400l.6 4h-2.600z','#5b3d0a')),
passwoerter:V(G('qa',['#4b63b8','#263577','#141c48'],22,14,60)+L('qb',['#fff0b0','#f0bd45','#b67a18'],-12,-12,12,12)+L('qc',['#fff0b0','#eeb840','#a96f14'],0,-3,0,3.500)+W('qe',2,1.800,.5),
 voll('url(#qa)')+`<circle cx="15" cy="47" r="9.500" fill="none" stroke="#c3cad8" stroke-width="2.300"/><circle cx="15" cy="47" r="9.500" fill="none" stroke="#fff" stroke-width=".7" opacity=".7"/><g transform="translate(23 40) rotate(-42)" filter="url(#qe)">${P('M9-3.300h29a2 2 0 0 1 2 2v2.600a2 2 0 0 1-2 2h-1.500v7a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1v-4h-2.500v5.500a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1v-8.500H9z','url(#qc)')}<path d="M0-12.500a12.500 12.500 0 1 0 0 25 12.500 12.500 0 0 0 0-25zM-4.500-4.500a4.500 4.500 0 1 1 0 9 4.500 4.500 0 0 1 0-9z" fill="url(#qb)" fill-rule="evenodd"/><circle r="10" fill="none" stroke="#fff6cf" stroke-width=".9" opacity=".8"/>${S('M13-1.200h24','#fff6cf',1,'opacity=".9"')}</g>`),
uebersetzer:V(L('qa',['#8f8bff','#4a3fd6'])+G('qk',[[0,'#fff',.35],[1,'#fff',0]],18,4,42)+L('qb',['#ffffff','#e6e9f8'],0,8,0,38)+L('qc',['#ffcf5a','#f59a14'],0,26,0,58)+W('qe',1.800,1.900,.35,'#150c5c'),
 voll('url(#qa)')+voll('url(#qk)')+`<g filter="url(#qe)">${P('M34 25h19a6 6 0 0 1 6 6v15a6 6 0 0 1-6 6h-1v7.500L43.500 52H34a6 6 0 0 1-6-6V31a6 6 0 0 1 6-6z','url(#qc)')}</g><g filter="url(#qe)">${P('M12 6h22a6.500 6.500 0 0 1 6.500 6.500v17A6.500 6.500 0 0 1 34 36H20l-8.500 8V36A6 6 0 0 1 5.500 29.500v-17A6.500 6.500 0 0 1 12 6z','url(#qb)')}</g>`+T(23,29.500,24,'#4338ca','A',700)+T(49,47.500,19,'#fff','é',700)),
nachschlagen:V(L('qa',['#2aa5dc','#0f6aa8'])+L('qb',['#ffffff','#f4f1e8','#cfc8b4'],3,0,32,0)+L('qc',['#cfc8b4','#f4f1e8','#ffffff'],32,0,61,0)+L('qd',['#fdfeff','#c6cedb','#7e899c'],30,26,56,52)+G('qg',[[0,'#ffffff',.85],[.7,'#cdeaff',.55],[1,'#8cc7f2',.6]],40,33,14)+L('qh',['#7a4524','#4a2510'],0,-3,0,4)+W('qe',1.500,1.700,.35),
 voll('url(#qa)')+`<g filter="url(#qe)">${P('M1 13c11-4 23-3 31 2 8-5 20-6 31-2v42c-11-3-23-2.500-31 2-8-4.500-20-5-31-2z','#0b4f80')}</g>`+P('M3.500 10.500c10-3.500 21-2.500 28.500 2.500v40c-7.500-4.500-18.500-5-28.500-2z','url(#qb)')+P('M60.500 10.500c-10-3.500-21-2.500-28.500 2.500v40c7.500-4.500 18.500-5 28.500-2z','url(#qc)')+S('M8 17c7-1.800 13-1.500 19 .8','#1f86c4',2.200)+S('M8 23c7-1.800 13-1.500 19 .8M8 28.500c7-1.800 13-1.500 19 .8M8 34c7-1.800 13-1.500 19 .8M8 39.500c7-1.800 13-1.500 19 .8M8 45c5-1.200 9-1.200 13-.5M37 18c6-2.300 12-2.600 19-.8M37 23.500c6-2.300 12-2.600 19-.8','#b0aa99',1.300)+`<g filter="url(#qe)"><g transform="translate(42 34) rotate(45)">${R(12,-3.200,19,6.400,3.200,'url(#qh)')}${R(11,-2,4,4,0,'#aeb7c6')}</g><circle cx="42" cy="34" r="12" fill="url(#qg)" stroke="url(#qd)" stroke-width="3.200"/></g>`+S('M35.500 35c5-1.900 9-1.900 13.500-.7','#6c6a60',2)+S('M34.500 29.500c1-2.500 3-4.200 5.500-4.800','#fff',1.800)),
qr:(()=>{const g=[[1,1,1,1,1,1,1,0,1,0,1,1,1,1,1,1,1],[1,0,0,0,0,0,1,0,0,1,1,0,0,0,0,0,1],[1,0,1,1,1,0,1,0,1,1,1,0,1,1,1,0,1],[1,0,1,1,1,0,1,0,0,1,1,0,1,1,1,0,1],[1,0,1,1,1,0,1,0,1,0,1,0,1,1,1,0,1],[1,0,0,0,0,0,1,0,1,1,1,0,0,0,0,0,1],[1,1,1,1,1,1,1,0,1,0,1,1,1,1,1,1,1],[0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0],[1,0,1,1,0,1,1,1,0,1,1,0,1,0,1,1,0],[0,1,0,0,1,0,0,1,1,0,1,1,0,1,0,0,1],[1,1,1,1,1,1,1,0,1,1,0,1,1,0,1,1,0],[1,0,0,0,0,0,1,0,0,1,1,0,1,1,0,1,1],[1,0,1,1,1,0,1,0,1,0,1,1,0,0,1,0,1],[1,0,1,1,1,0,1,0,1,1,0,1,1,0,1,1,0],[1,0,1,1,1,0,1,0,0,1,1,0,0,1,1,0,1],[1,0,0,0,0,0,1,0,1,0,1,1,1,0,0,1,1],[1,1,1,1,1,1,1,0,1,1,0,0,1,1,0,1,0]];const s=44/17;
 return V(L('qa',['#ffffff','#eceff4'])+G('qg',[[0,'#ff3b30',.45],[1,'#ff3b30',0]],0,0,1).replace('gradientUnits="userSpaceOnUse"','gradientUnits="userSpaceOnUse" gradientTransform="translate(32 32) scale(34 7)"'),voll('url(#qa)')+P(g.map((z,y)=>z.map((v,x)=>v?`M${(10+x*s).toFixed(2)} ${(10+y*s).toFixed(2)}h${(s+.05).toFixed(2)}v${(s+.05).toFixed(2)}h-${(s+.05).toFixed(2)}z`:'').join('')).join(''),'#14161c')+R(0,24,64,16,0,'url(#qg)')+S('M4 32h56','#ff3b30',1.700)+S('M5 15V9a4 4 0 0 1 4-4h6M49 5h6a4 4 0 0 1 4 4v6M59 49v6a4 4 0 0 1-4 4h-6M15 59H9a4 4 0 0 1-4-4v-6','#2f7ff0',2.400))})(),
sprachassistent:V(L('qa',['#ffb648','#ef6d0c'])+G('qk',[[0,'#fff',.4],[1,'#fff',0]],32,18,34)+L('qb',['#757d8c','#f6f8fb','#c3cad6','#5d6573'],20,0,44,0)+L('qc',['#3b414e','#1a1d25'],0,30,0,60)+L('qd',['#5a6170','#dfe4ec','#727a89'],20,0,44,0)+W('qe',1.700,1.900,.4,'#5e2200')+`<clipPath id="qm"><path d="M20.500 17.500a11.500 11.500 0 0 1 23 0V25h-23z"/></clipPath>`,
 voll('url(#qa)')+[24,30].map(r=>`<circle cx="32" cy="25" r="${r}" fill="none" stroke="#fff" stroke-width="1.600" opacity="${r<25?.4:.22}"/>`).join('')+voll('url(#qk)')+`<g filter="url(#qe)">${S('M15.500 27v4a16.500 16.500 0 0 0 33 0v-4','#2a2e39',3.400)}${R(30,47,4,9,0,'url(#qd)')}${R(20,55,24,4.500,2.250,'url(#qc)')}${P('M20.500 17.500a11.500 11.500 0 0 1 23 0V31a11.500 11.500 0 0 1-23 0z','url(#qb)')}</g>`+`<g clip-path="url(#qm)">${S(Array.from({length:14},(_,i)=>`M${6+i*3} 4l22 22M${58-i*3} 4l-22 22`).join(''),'#4b5262',.7,'opacity=".75"')}</g>`+R(20.500,24.500,23,3,0,'#f08a1a')+R(28,33,8,3,1.500,'#3b414e')+C(32,39.500,1.300,'#43d16a')),
tagesablauf:V(L('qa',['#f0643c','#ffa63f','#ffe08a'],0,0,0,40)+G('qg',[[0,'#fffbe0',1],[.35,'#ffe58a',.75],[1,'#ffe58a',0]],32,37,30)+O('qs',['#fffef0','#ffe06a','#ffc02e'],.5,.3,.8)+L('qb',['#f59a4a','#b34a6b','#4a2f6b'],0,40,0,64)+L('qc',['#8a4a86','#5b356f'],0,28,0,42)+L('qp',[[0,'#fff6c0',.95],[1,'#ffd35a',.15]],0,40,0,64)+`<clipPath id="qm"><rect width="64" height="40"/></clipPath>`,
 voll('url(#qa)')+`<g clip-path="url(#qm)">${Array.from({length:9},(_,i)=>{const a=-Math.PI*(i+.5)/9;return S(`M${(32+17.500*Math.cos(a)).toFixed(1)} ${(38+17.500*Math.sin(a)).toFixed(1)}L${(32+(i%2?25:29)*Math.cos(a)).toFixed(1)} ${(38+(i%2?25:29)*Math.sin(a)).toFixed(1)}`,'#fff3bd',2.300,'opacity=".9"')}).join('')}${C(32,37,30,'url(#qg)')}${C(32,38,13,'url(#qs)')}${P('M-2 42v-7l8-5 6 4 5-2 6 10zM66 42V31l-7-3-7 6-4-1-7 9z','url(#qc)')}</g>`+R(0,40,64,24,0,'url(#qb)')+[[42,24],[45.500,18],[49,22],[52.500,14],[56,17],[59.500,10]].map(([y,w])=>R(32-w/2,y,w,1.800,.9,'url(#qp)')).join('')+S('M4 47h7M52 50h8M6 56h9M48 58h7','#ffc48a',1,'opacity=".5"')),
fokuszeiten:V(L('qa',['#7f8cf5','#3a3fb8'])+G('qk',[[0,'#fff',.35],[1,'#fff',0]],32,28,34)+L('qb',['#6b3a1c','#d99a62','#a5663a','#5a2f14'],12,0,52,0)+L('qc',[[0,'#ffffff',.75],[.3,'#dfe9ff',.3],[.7,'#dfe9ff',.3],[1,'#ffffff',.6]],17,0,47,0)+L('qd',['#ffe08a','#f0a92a'],0,18,0,52)+W('qe',1.700,1.900,.35,'#0c0d52'),
 voll('url(#qa)')+voll('url(#qk)')+`<g filter="url(#qe)">${R(14.500,11,2.600,42,1,'url(#qb)')}${R(46.900,11,2.600,42,1,'url(#qb)')}${P('M19 11h26c0 10-3 14.500-10 20.200v1.600C42 38.500 45 43 45 53H19c0-10 3-14.500 10-20.200v-1.600C22 25.500 19 21 19 11z','url(#qc)','stroke="#eef3ff" stroke-width="1.100"')}</g>`+P('M22.500 20.500c5 1.500 14 1.500 19 0-1.600 3.800-4.500 6.500-8.500 9.800v1h-2v-1c-4-3.300-6.900-6-8.500-9.800z','url(#qd)')+R(31.500,30,1,20,0,'#f6bd45')+P('M20.500 51.800c.3-3 5-5.500 11.500-9.300 6.500 3.800 11.200 6.300 11.500 9.300z','url(#qd)')+S('M22.500 14c.3 4 1.300 7 3 9.500M22 48c.5-3 1.500-5.500 3-7.500','#fff',1.500,'opacity=".85"')+`<g filter="url(#qe)">${R(11,6.500,42,6,2.500,'url(#qb)')}${R(11,51.500,42,6,2.500,'url(#qb)')}</g>`+S('M14 8h36M14 53h36','#ffdcb5',.8,'opacity=".6"')),
profil:V(L('qa',['#7fa6dc','#38599a'])+L('qb',['#ffffff','#e9edf4'],0,14,0,60)+L('qc',['#cfe2fa','#86aee6'],0,24,0,46)+O('qh',['#ffe3ca','#efbb93'])+L('qd',['#3f62c4','#22397f'],0,8,0,22)+L('qi',['#f2f5fa','#97a2b5'],0,8,0,18)+W('qe',1.700,2,.35,'#0a1c44')+`<clipPath id="qk"><rect x="19.500" y="22" width="25" height="24" rx="3"/></clipPath>`,
 voll('url(#qa)')+P('M20-2h7l6.500 13h-4zM44-2h-7l-6.500 13h4z','#e2483f')+P('M27-2h3l3 8-1.500 3zM37-2h-3','#b32a2a')+`<g filter="url(#qe)">${R(12,14.500,40,47,5,'url(#qb)')}</g>`+R(27.500,16.800,9,2.600,1.300,'#56709f')+R(29.500,9,5,9,1.500,'url(#qi)')+R(19.500,22,25,24,3,'url(#qc)')+`<g clip-path="url(#qk)"><g transform="translate(32 35) scale(.88)">${PERSON('url(#qd)','#4a2e1c')}</g></g>`+S('M21.500 51.500h21','#2f3646',2.600)+S('M25 57h14','#aab3c3',2)),
sicherung:V(L('qa',['#1c8f68','#0a4a38'])+G('qk',[[0,'#8ff0c4',.55],[1,'#8ff0c4',0]],32,26,34)+L('qr',['#ffffff','#b9c3d2','#7a879b'],12,6,52,58)+L('qb',['#4fe09a','#17a368'],0,12,0,54)+L('qc',['#2fc480','#0c7d50'],0,12,0,54)+W('qe',1.800,2,.45,'#01271b')+W('qf',.8,.7,.35,'#01271b'),
 voll('url(#qa)')+voll('url(#qk)')+`<g filter="url(#qe)">${P('M32 5c6 4.500 13 6.500 21 7v17c0 14.500-8 24-21 30-13-6-21-15.500-21-30V12c8-.5 15-2.500 21-7z','url(#qr)')}</g>`+P('M32 10c5 3.300 10.500 5 17 5.600V29c0 12-6.300 19.800-17 25.200z','url(#qc)')+P('M32 10c-5 3.300-10.500 5-17 5.600V29c0 12 6.300 19.800 17 25.200z','url(#qb)')+S('M23 31.500l6.500 6.700L42 24.500','#fff',5,'filter="url(#qf)"')),
darstellung:V(L('qa',['#f7a8d8','#c13f9b'])+G('qk',[[0,'#fff',.4],[1,'#fff',0]],18,8,40)+L('qb',['#eec08c','#c98a4e','#a56a33'],8,8,52,58)+W('qe',1.700,1.900,.35,'#4a0a38')+W('qf',.6,.5,.35)+L('qs',['#6fd0ff','#1b74dc'],0,-3,0,3)+L('qm',['#f6f8fb','#8f99aa'],0,-3,0,3),
 voll('url(#qa)')+voll('url(#qk)')+`<g filter="url(#qe)">${P('M30 9C15 9 4 19 4 32.500S15 57 28 57c4.500 0 6.500-2.500 6-5.500-.6-3.500 0-7 5-7h8c7 0 11-4.500 11-11C58 19 45 9 30 9zM26 45.500a4.200 4.200 0 1 1 0 .1z','url(#qb)','fill-rule="evenodd"')}</g>`+S('M10 27c3-8 11-13 20-13s18 5 22 12','#ffe2bd',1,'opacity=".6"')+[['#ff4b3e',14.500,33],['#ffc42e',19,21.500],['#3fc75f',31,17.500],['#2f8df5',43,22]].map(([f,x,y])=>`<g filter="url(#qf)">${P(`M${x-5} ${y}c-.5-3.500 2.500-5 5.500-4.800s5.300 2 4.800 5.200-3 4.300-5.600 4.200-4.300-1.500-4.700-4.600z`,f)}</g><ellipse cx="${x-1.300}" cy="${y-2}" rx="1.800" ry="1" fill="#fff" opacity=".7"/>`).join('')+`<g transform="translate(37 42) rotate(38)" filter="url(#qe)">${P('M-9 0c2.500-1.500 4-3.200 8-3.200v6.400c-4 0-5.500-1.700-8-3.200z','#8b3df0')}${R(-1.500,-3,6,6,.6,'url(#qm)')}${P('M4.500-2.800 27-1.600a1.600 1.600 0 0 1 0 3.200L4.500 2.800z','url(#qs)')}</g>`),
settings:V(L('qa',['#5b6474','#2a303c'])+L('qb',['#ffffff','#c6cdd9','#868fa0'],-18,-18,18,18)+L('qc',['#d3a45c','#f8dda0','#a8742a'],-10,-10,10,10)+W('qe',1.600,1.600,.5)+O('qd',['#4a5261','#262b36']),
 voll('url(#qa)')+`<g transform="translate(51 51)" filter="url(#qe)">${P(ZAHNRAD(9,14,10.500,.16),'url(#qc)')}${C(0,0,5,'#2f3541')}</g><g transform="translate(27 27)" filter="url(#qe)">${P(ZAHNRAD(12,22.500,18,.125),'url(#qb)')}<circle r="14.500" fill="none" stroke="#7d8697" stroke-width="1.100"/><circle r="15.300" fill="none" stroke="#fff" stroke-width=".6"/>${Array.from({length:5},(_,i)=>{const a=i*2*Math.PI/5-Math.PI/2;return C((10*Math.cos(a)).toFixed(2),(10*Math.sin(a)).toFixed(2),2.700,'url(#qd)')}).join('')}${C(0,0,4.600,'url(#qd)')}</g>`),
einfuehrung:V(L('qa',['#5ec3ff','#1467c9'])+G('qk',[[0,'#fff',.35],[1,'#fff',0]],18,6,42)+L('qb',['#fff0b8','#dca63c','#94611a','#f0c86a'],8,8,56,56)+O('qc',['#ffffff','#f7f1e2','#ddd0b2'],.45,.4,.65)+L('qr',['#ff7a6b','#c81f28'],32,0,38,0)+L('qd',['#5b6a94','#26304f'],26,0,32,0)+W('qe',1.900,2.100,.4,'#03224e')+W('qf',.8,.7,.4),
 voll('url(#qa)')+voll('url(#qk)')+`<g filter="url(#qe)">${C(32,32,26,'url(#qb)')}</g>`+C(32,32,22,'#6d4712')+C(32,32,21.300,'url(#qc)')+Array.from({length:36},(_,i)=>{const a=i*Math.PI/18,k=i%9===0?0:i%3===0?17.800:19;return k?S(`M${(32+k*Math.sin(a)).toFixed(2)} ${(32-k*Math.cos(a)).toFixed(2)}L${(32+20.300*Math.sin(a)).toFixed(2)} ${(32-20.300*Math.cos(a)).toFixed(2)}`,'#6b5a3a',i%3?.5:.9):''}).join('')+T(32,19.300,7,'#c81f28','N',700)+`<g transform="rotate(32 32 32)" filter="url(#qf)">${P('M32 15v17h-4.300z','#ff8375')}${P('M32 15v17h4.300z','#c81f28')}${P('M32 49V32h-4.300z','#5b6a94')}${P('M32 49V32h4.300z','#26304f')}${C(32,32,2.500,'url(#qb)')}</g>`+S('M14.300 29c1-4 3-7.500 6-10','#fff',1.700,'opacity=".7"')),
nachrichten:V(L('qa',['#e8e3d8','#bdb5a4'])+L('qb',['#ffffff','#f3efe6'])+L('qc',['#6cbcf5','#d9f0ff'],0,27,0,46)+L('qd',['#5fb45a','#2c7f42'],0,38,0,50)+W('qe',1.400,1.800,.3,'#3a2f18'),
 voll('url(#qa)')+`<g filter="url(#qe)" transform="rotate(4 32 34)">${R(9,9,52,60,1.500,'#f4f0e7')}</g><g filter="url(#qe)" transform="rotate(-3 32 34)">${R(4,6,52,64,1.500,'url(#qb)')}${R(8.500,10.500,43,8.500,1,'#c9252d')}${T(30,17.300,7.400,'#fff','NEWS',800,'letter-spacing="1.600"')}${S('M9.500 23.500h41','#1e222b',2.600)}${R(8.500,28,22,18,1,'url(#qc)')}${P('M8.500 42l6-7 5 5 3.500-3 7.500 6v3h-22z','url(#qd)')}${C(25.500,32,2,'#ffd23f')}${S('M34.500 29.500h16M34.500 33.500h16M34.500 37.500h16M34.500 41.500h16M34.500 45.500h11M9.500 51h41M9.500 55h41M9.500 59h41M9.500 63h30','#a8a59c',1.400)}</g>`),
alle:V(L('qa',['#3a4674','#161c38'])+[['qb','#ff8a7a','#e2332f'],['qc','#ffd75e','#f29d12'],['qd','#7fdc7a','#26a04b'],['qf','#6cc2ff','#1b6fe0'],['qg','#b79bff','#6a3fdc'],['qh','#ffa9d0','#dd3f87'],['qi','#5fe0d0','#0f9a94'],['qj','#ffffff','#cfd6e4'],['qk','#ffb25e','#e86a14']].map(([i,a,b])=>`<linearGradient id="${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join('')+W('qe',1,1,.45),
 voll('url(#qa)')+`<g filter="url(#qe)">`+['qb','qc','qd','qf','qg','qh','qi','qj','qk'].map((f,i)=>R(8+(i%3)*17,8+Math.floor(i/3)*17,14,14,4,`url(#${f})`)).join('')+'</g>'+[0,1,2,3,4,5,6,7,8].map(i=>S(`M${11.500+(i%3)*17} ${9.100+Math.floor(i/3)*17}h7`,'#fff',.8,'opacity=".6"')).join('')),
mitteilungen:V(L('qa',['#8d7bff','#4a32c4'])+G('qk',[[0,'#fff',.35],[1,'#fff',0]],20,6,42)+L('qb',['#fff0b0','#f3bd45','#b67a18'],14,8,50,50)+O('qc',['#ffe08a','#c98a1e'])+O('qd',['#ff8077','#e2262f'])+W('qe',1.900,2,.4,'#160b52'),
 voll('url(#qa)')+voll('url(#qk)')+`<g filter="url(#qe)">${C(32,49.500,5.200,'url(#qc)')}${P('M32 7.500a3.600 3.600 0 0 1 3.600 3.700v1C42.500 13.800 47 19.500 47 27v7.500c0 3.500 1.500 5.700 4.200 8 1.700 1.500.8 4.500-1.500 4.500H14.300c-2.300 0-3.200-3-1.500-4.500 2.700-2.300 4.200-4.500 4.200-8V27c0-7.500 4.500-13.200 11.400-14.800v-1A3.600 3.600 0 0 1 32 7.500z','url(#qb)')}</g>`+S('M22.500 33v-6c0-4.500 2.200-8 6-9.500','#fff',2,'opacity=".75"')+S('M15 43.200h34','#a86c12',1.100,'opacity=".7"')+`<g filter="url(#qe)">${C(46.500,16,8,'url(#qd)')}</g>`+T(46.500,20,11,'#fff','1',700)),
routinen:V(L('qa',['#ffb08a','#e4573c'])+G('qk',[[0,'#fff',.4],[1,'#fff',0]],18,6,42)+L('qb',['#ffffff','#d9dfe9'],0,8,0,56)+L('qc',['#5ab4f8','#bfe6ff'],0,12,0,32)+L('qd',['#26336f','#0f1740'],0,32,0,52)+O('qs',['#fffbe0','#ffce3d','#ffab12'])+W('qe',1.800,2,.38,'#5c1406')+W('qf',.7,.6,.4)+`<clipPath id="qm"><circle cx="32" cy="32" r="19.500"/></clipPath>`,
 voll('url(#qa)')+voll('url(#qk)')+`<g filter="url(#qe)">${C(32,32,25.500,'url(#qb)')}</g><g clip-path="url(#qm)">${R(12,12,40,20,0,'url(#qc)')}${R(12,32,40,20,0,'url(#qd)')}${C(32,22.500,5.500,'url(#qs)')}${P('M12 32c5-4 9-4 13-1.500s8 2 12-.5 9-3.500 15-1V32z','#57b765')}${P('M34.500 36.500a6 6 0 1 0 4.500 8.800 5 5 0 0 1-4.500-8.800z','#fff3c9')}${[[21,38],[45,38],[25,46],[41,50]].map(([x,y])=>C(x,y,.8,'#fff')).join('')}</g><circle cx="32" cy="32" r="19.500" fill="none" stroke="#8b95a8" stroke-width=".8"/>`+[0,1,2,3,4,5,6,7,8,9,10,11].map(i=>{const a=i*Math.PI/6;return C((32+22.500*Math.sin(a)).toFixed(2),(32-22.500*Math.cos(a)).toFixed(2),i%3?.7:1.200,'#5d677a')}).join('')+`<g filter="url(#qf)">${S('M32 32 46 24','#e4402f',2.600)}${C(32,32,3.200,'#e4402f')}</g>`+C(32,32,1.100,'#fff')),
karte:svg(`<rect width="64" height="64" fill="#f4ecd8"/>`+P('M0 0h27L15 26 0 32z','#8ed08a')+P('M64 36v28H36l8-19z','#8ed08a')+S('M-4 52C14 46 22 60 34 70','#5fb6f2',11)+S('M-4 39C16 33 28 30 34 18S46 2 48-4','#fff',7.500)+S('M26 32c10 2 18 14 42 12','#fff',5.500)+`<g transform="translate(36 47) scale(1.420)"><path d="M0 0C-3.500-5.500-10-11.500-10-19a10 10 0 0 1 20 0C10-11.500 3.500-5.500 0 0z" fill="#e93d33"/><circle cy="-19" r="3.900" fill="#fff"/></g>`)
});
}
// Dunkle Fassung wie am Home-Bildschirm des iPhones (Wunsch 24.12.): dieselbe Zeichnung bei Nacht. Je Symbol neue Farben für Verläufe (Kennung)
// und einzelne Farben (#…); eine Zahl macht einen Schimmer schwächer. Jedes neue Symbol braucht hier einen Eintrag (symbole-dunkel-test.js prüft es).
{
const BLATT=['#33353d','#1d1e23'];
const D={
kalender:{qb:BLATT,'#1d1f27':'#f6f7fa'},
mail:{qa:['#2a3547','#11151d'],qb:['#6fbcff','#2f7fe6'],qc:['#9ad3ff','#5dabf8'],qd:['#4d9bf0','#2a6fd0'],'#f6f9fe':'#79bffd'},
notizen:{qb:['#34322d','#201f1c'],'#d9d2bf':'#5a564b','#d8dbe2':'#4a4843','#3b4253':'#f0ecdf'},
aufgaben:{qb:BLATT,'#b4bac6':'#7b818d','#2b303c':'#f4f5f8','#d7dbe2':'#4a4e59','#dfe2e8':'#44474f','#b9bfca':'#868c98'},
tagebuch:{qa:['#74451f','#4e2b14','#2d180b'],qb:['#2e1709','#553017','#331a0b'],qg:.5,'#e7bd8f':'#c0905c'},
wetter:{qa:['#0b1330','#213a78','#4a6cb0'],qb:['#dfe8ff','#b9ccff','#b9ccff'],qc:['#ffffff','#eef1f9','#c5cde0'],qd:['#dfe6f3','#aebbd6','#7182a8'],qf:['#8394b8','#4a5b82']},
timer:{qa:['#2b2d34','#0a0b0e'],qb:['#454852','#31333b','#202228'],'#22252d':'#f4f5f8','#a5abb7':'#868c98','#1a1c22':'#f6f7fa'},
bibel:{qa:['#8a1b25','#5d0d17','#38070d'],qb:['#36050b','#6b121b','#40080e'],qg:.5,qp:['#cfc5ae','#8d8470']},
gebete:{qa:['#2d3766','#161c3c','#080a18']},
beichte:{qa:['#0f1738','#36477f','#8a83ae'],qb:['#3f6f47','#1f432a'],qc:['#2f6039','#143220'],qw:['#c3cadb','#8e98af'],qd:['#b04c35','#702c1e'],qk:['#8f99ae','#656f85'],'#5b86b5':'#ffd06a','#5b9bd8':'#ffd06a','#f0dfb8':'#94896c'},
heute:{qa:['#0e1738','#33477f','#7a76a5'],qw:['#8d98b8','#59648a'],qb:['#e6eaf3','#b9c2d4']},
programm:{qa:['#2c3560','#10142a'],qg:.4,qb:['#7f92da','#44549c'],qc:['#4d5ea4','#262f60'],qt:['#a3b2ec','#5d6eb4']},
rechner:{qa:['#3a3e48','#17191e'],qb:['#5f8577','#8fb3a2'],qk:['#5a606d','#3b404b'],qr:['#8b94a6','#646d7f'],'#39404c':'#08090b'},
haushalt:{qa:['#1d2028','#090b0f'],ql:['#80502d','#58321b','#3a1f10'],qg:.5},
statistik:{qb:BLATT,'#dfe2e9':'#42454e','#b6bcc8':'#7b818d'},
home:{qa:['#101839','#44589c'],qb:['#c6ccdc','#8c95ac'],qc:['#bd4f39','#7c2b1f'],qf:['#33643d','#173520'],qg:['#46854d','#1b4526'],'#b3472f':'#7c3021','#8f3322':'#5c2115','#e9d8b6':'#8b8168'},
zuhause:{qa:['#050818','#152452','#34488a']},
weg:{qa:['#161c40','#74507c','#e79a63'],qb:['#3c4569','#66688f'],qc:['#457a4d','#214a30'],qd:['#2c6039','#102d1b'],qp:['#e0cb99','#8f7c57'],qt:['#245a37','#0f3320'],qg:.6},
begleiten:{qa:['#4a2230','#190b11'],qg:['#ff7d9f','#ff7d9f',.55]},
kurs:{qa:['#16233f','#3b5583'],qb:['#33643d','#173520'],qg:['#46854d','#1b4526']},
heute_christlich:{qa:['#5a4012','#171004'],qg:.45,qb:['#efe6cf','#ddd0b0','#a8946a'],qc:['#a8946a','#ddd0b0','#efe6cf'],'#fff8d6':'#e6b84a'},
heute_ohne:{qa:['#1c2132','#08090f'],qg:.75},
patron:{qa:['#4b473e','#25231e'],'#e9e2d2':'#938c79','#6f6653':'#171511'},
anlaufstellen:{qa:['#3f1d20','#150a0b'],qk:.35,qb:['#ff9a8c','#f2473f','#b01d27']},
kontakte:{qa:['#74491f','#33200f'],qb:['#3f424b','#25272d'],'#363b47':'#f4f5f8','#b9bfca':'#7b818d'},
dokumente:{qa:['#232e3f','#0e131b'],qp:['#eef2f8','#cfd6e2']},
dateitresor:{qa:['#474d5b','#292e39','#13161c'],qb:['#8a93a5','#5a6272','#353b48'],'#2c3240':'#0c0e13'},
passwoerter:{qa:['#2d3768','#151b3a','#070918']},
uebersetzer:{qa:['#2d2b56','#100f22'],qk:.3,qb:['#9a96ff','#584de0'],'#4338ca':'#ffffff'},
nachschlagen:{qa:['#153c55','#081720'],'#0b4f80':'#1b6f9f',qb:['#e6e2d6','#d6d0c0','#a09a86'],qc:['#a09a86','#d6d0c0','#e6e2d6'],'#b0aa99':'#8c8675'},
qr:{qa:BLATT,'#14161c':'#f6f7fa','#2f7ff0':'#5aa2ff'},
sprachassistent:{qa:['#4a2a10','#150b04'],qk:.35,'#2a2e39':'#959dae',qc:['#959dae','#4c5260']},
tagesablauf:{qa:['#2c1a48','#b8493f','#f5a549'],qb:['#b25a32','#4e2450','#150e2a'],qc:['#3e2450','#22143a'],qg:.8},
fokuszeiten:{qa:['#2d3066','#101126'],qk:.35},
profil:{qa:['#2b3f63','#0f1726'],qb:['#555a67','#2f323b'],'#2f3646':'#f4f5f8','#aab3c3':'#7b818d','#56709f':'#0f1115'},
sicherung:{qa:['#13402f','#05140f'],qk:.4},
darstellung:{qa:['#542347','#190914'],qk:.35},
settings:{qa:['#30343e','#0e1014']},
einfuehrung:{qa:['#19395a','#08131f'],qk:.35,qc:['#454852','#31333b','#1f2127'],'#6b5a3a':'#aab0bc','#5b6a94':'#ffffff','#26304f':'#aab3c3','#c81f28':'#ff5a4d'},
nachrichten:{qa:['#383530','#151412'],qb:['#383a41','#24262b'],'#f4f0e7':'#2a2b30','#1e222b':'#f6f7fa','#a8a59c':'#81848d'},
alle:{qa:['#242839','#090b12']},
mitteilungen:{qa:['#2c2659','#100d24'],qk:.35},
routinen:{qa:['#4f2419','#170a07'],qk:.35,qb:['#6b7282','#343945'],'#5d677a':'#e9edf4'},
karte:{'#f4ecd8':'#24272e','#8ed08a':'#2c5a3c','#5fb6f2':'#2f6fa8','stroke="#fff"':'stroke="#6a707e"','#e93d33':'#ff5147'}
};
const fertig={};
window.lumenDunkel=k=>{
 if(fertig[k])return fertig[k];
 let s=window.LUMEN_APPSYM[k];if(!s)return s;
 for(const [a,w] of Object.entries(D[k]||{})){
  if(!/^[a-z]+$/.test(a)){s=s.split(a).join(w);continue}
  s=s.replace(new RegExp(`(id="${a}"[^>]*>)(.*?)(</(?:linear|radial)Gradient>)`),(m,x,y,z)=>{
   let i=0;const f=typeof w==='number'?w:typeof w[w.length-1]==='number'?w[w.length-1]:1;
   return x+y.replace(/<stop [^>]*>/g,t=>{
    const c=Array.isArray(w)&&w[i++];if(typeof c==='string')t=t.replace(/stop-color="[^"]*"/,`stop-color="${c}"`);
    return f===1?t:t.replace(/stop-opacity="([^"]*)"/,(g,o)=>`stop-opacity="${(o*f).toFixed(2)}"`)})+z});
 }
 return fertig[k]=s};
}
(() => {
  const A = window.LUMEN_APPSYM, TON0 = { ...window.LUMEN_TON };
  const tag = d => { try { return d.toLocaleDateString(window.LUMEN_LANG || 'de', { weekday: 'short' }).replace(/\W/g, '').slice(0, 3).toUpperCase(); } catch { return ''; } };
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
    if (k === 'kalender') { const d = new Date(); x = x.replace('>21<', '>' + d.getDate() + '<').replace('{TAG}', tag(d)); }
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
