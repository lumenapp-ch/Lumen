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
 ki:'<path d="M4 5.5h16v10.5H10l-5 4v-4H4z"/><path d="M9 9.2h.01M15 9.2h.01" stroke-width="2.200"/><path d="M8.800 12c1.800 1.700 4.600 1.700 6.400 0"/>',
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
 settings:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/><path d="M4 12h5M13 12h7"/><circle cx="11" cy="12" r="2.2"/>',
 darstellung:'<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 0 0 17z" fill="currentColor" stroke="none" opacity=".35"/>',
 weg:'<path d="M8 11a4 4 0 0 1 8 0M3 11h18M12 3v1.5M5.6 5.6l1 1M18.4 5.6l-1 1M10 11 6 20.5M14 11l4 9.5M12 14.5V16M12 19v1.5"/>',
 whatsapp:'<path d="M4 20l1.2-3.9A8 8 0 1 1 8 18.9z"/><path d="M9 9.2c0 2.8 2.5 5.5 5.6 5.7.5 0 1-.6 1.1-1.1l-1.6-.9-.8.7c-1-.4-2-1.4-2.4-2.4l.7-.8-.9-1.6c-.5.1-1.1.6-1.1 1.1z" stroke-width="1.3"/>',
 telegram:'<path d="M21 4.5 3 11.3l5.6 2 2.1 6.2 3-3.7 4.6 3.4z"/><path d="M8.6 13.3 17 7.5l-6.3 7.3"/>',
 threema:'<path d="M12 4.5c-4.7 0-8.5 3-8.5 6.8 0 2.1 1.2 4 3.1 5.2L6 19.5l3.4-1.6c.8.2 1.7.3 2.6.3 4.7 0 8.5-3 8.5-6.9S16.7 4.5 12 4.5z"/><rect x="9.3" y="10.3" width="5.4" height="4" rx=".8"/><path d="M10.4 10.3V9.2a1.6 1.6 0 0 1 3.2 0v1.1"/>',
 zoom:'<rect x="2.8" y="7" width="12.4" height="10" rx="2.6"/><path d="m15.2 10.6 5.4-3v8.8l-5.4-3"/>',
 alle:'<rect x="4" y="4" width="6.5" height="6.5" rx="2"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="2"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="2"/><path d="M16.75 14v5.5M14 16.75h5.5"/>'
};
// Farbton je Bereich (warm, gedämpft)
window.LUMEN_TON = { begleiten:'terra', gebete:'gold', zoom:'blau', whatsapp:'salbei', telegram:'blau', threema:'navy', home:'gold', tagebuch:'gold', heute:'sonne', bibel:'rot', programm:'salbei', kurs:'salbei', beichte:'lila', anlaufstellen:'terra', kalender:'rot', mail:'blau', karte:'salbei', dokumente:'blau', dateitresor:'navy', uebersetzer:'lila', nachschlagen:'lila', aufgaben:'salbei', notizen:'sonne', haushalt:'gold', kontakte:'terra', timer:'terra', sprachassistent:'gold', rechner:'gold', ki:'lila', qr:'navy', wetter:'blau', tagesablauf:'sonne', fokuszeiten:'terra', passwoerter:'navy', profil:'terra', patron:'sonne', sicherung:'salbei', nachrichten:'navy', statistik:'gold', settings:'navy', alle:'gold', darstellung:'lila', weg:'navy', zuhause:'salbei' };
window.lumenSvg = (k, s) => `<svg viewBox="0 0 24 24" width="${s || 20}" height="${s || 20}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${window.LUMEN_SYM[k]}</svg>`;
// Werkzeuge nach Thema (für Seitenleiste und «Alle Werkzeuge»)
window.LUMEN_NAMEN = { begleiten: 'Ich begleite', gebete: 'Gebete', beichte: 'Beichte', zoom: 'Zoom', whatsapp: 'WhatsApp', telegram: 'Telegram', threema: 'Threema', home: 'Start', tagebuch: 'Tagebuch', heute: 'Tagesheiliger', bibel: 'Bibel', programm: 'Kurse', kurs: 'Gemeinsam unterwegs', anlaufstellen: 'Anlaufstellen', kalender: 'Kalender', mail: 'Mail', karte: 'Karte', dokumente: 'Dokumente', dateitresor: 'Dateitresor', uebersetzer: 'Übersetzer', nachschlagen: 'Nachschlagen', aufgaben: 'Aufgaben', notizen: 'Notizen', haushalt: 'Haushaltsbuch', kontakte: 'Kontakte', timer: 'Timer', sprachassistent: 'Sprachassistent', rechner: 'Rechner', ki: 'Lumi', qr: 'QR-Codes', wetter: 'Wetter', tagesablauf: 'Mein Tagesablauf', fokuszeiten: 'Fokuszeiten', passwoerter: 'Passwörter', profil: 'Mein Profil', patron: 'Mein Patron', sicherung: 'Sicherung', nachrichten: 'Nachrichten', statistik: 'Statistik', settings: 'Einstellungen', alle: 'Alle Werkzeuge', darstellung: 'Darstellung', weg: 'Mein Weg', zuhause: 'Zuhause schützen' };
// Aufräumen 19.12.: vier Themen für Werkzeuge; «Persönlich» (Einstellungs-Dinge) erscheint nur in ⌘K und den Einstellungen
window.LUMEN_GRUPPEN = [
  ['Glaube und Weg', [['tagebuch', 'Ziele, Abend, Dankbarkeit'], ['programm', 'Dein Plan für jeden Tag'], ['kurs', 'Kurs mit deiner Vertrauensperson'], ['anlaufstellen', 'Beratung, Seelsorge, Notfall'], ['beichte', 'Kirchen und Kapellen in deiner Nähe'], ['heute', 'Heiliger, Lesungen, Evangelium'], ['gebete', 'Mitbeten, Rosenkranz'], ['patron', 'Dein Begleiter durchs Jahr'], ['bibel', 'Allioli-Bibel'], ['statistik', 'Dein Weg in Zahlen']]],
  ['Alltag', [['kalender', 'Termine und Kirchenjahr'], ['aufgaben', 'Erinnerungen'], ['notizen', 'Gedanken und Listen'], ['haushalt', 'Einnahmen und Ausgaben'], ['kontakte', 'Adressen und Geburtstage'], ['rechner', 'Rechnen und umrechnen'], ['qr', 'Lesen und erstellen'], ['karte', 'Orte und Wege'], ['wetter', 'Heute und morgen'], ['nachrichten', 'Ruhige Nachrichten']]],
  ['Mail und Chats', [['mail', 'Posteingang'], ['whatsapp', 'Chats mit Bildfilter'], ['telegram', 'Chats mit Bildfilter'], ['threema', 'Chats mit Bildfilter'], ['zoom', 'Videotreffen im Browser']]],
  ['Lernen und Arbeiten', [['dokumente', 'PDFs lesen und scannen'], ['dateitresor', 'Ausweise, Verträge, Scans'], ['uebersetzer', 'Texte übersetzen'], ['nachschlagen', 'Wörter erklären'], ['ki', 'Deine KI-Hilfe: fragen, Texte, zusammenfassen'], ['timer', 'Lernzeit und Wecker'], ['sprachassistent', '«Hey Lumen» und Sprachbefehle']]],
  ['Für andere da sein', [['begleiten', 'Menschen begleiten, die selbst Lumen nutzen']]],
  ['Persönlich', [['profil', 'Adresse und Zahlung'], ['passwoerter', 'Sicher gespeichert'], ['tagesablauf', 'Morgen, Arbeit, Abend, Ruhetag'], ['fokuszeiten', 'Ablenkung sperren'], ['sicherung', 'Umzug auf neuen Mac'], ['zuhause', 'Fernseher, Konsolen, Gäste'], ['darstellung', 'Bild und Schrift']]]
];
// Am Handy (Android) gibt es keine KI-Hilfe und kein «Hey Lumen» (nur Mac); Messenger laufen dort als eigene Apps,
// und der Router-Filter lässt sich hinter dem eigenen Handy-Filter nicht prüfen
if (document.documentElement.classList.contains('android')) window.LUMEN_GRUPPEN = window.LUMEN_GRUPPEN.map(([g, l]) => [g, l.filter(([k]) => !['ki', 'sprachassistent', 'whatsapp', 'telegram', 'threema', 'zoom', 'zuhause'].includes(k))]).filter(([, l]) => l.length);
window.LUMEN_NUR_SUCHE = ['Persönlich'];
// Seitenleiste: was man selbst wählt (beim Einrichten oder später); Vorschlag für den Anfang
window.LUMEN_LEISTE_STANDARD = ['tagebuch', 'programm', 'aufgaben', 'notizen', 'kalender', 'mail'];
window.LUMEN_START_STANDARD = ['tagebuch', 'heute', 'bibel', 'programm', 'kalender', 'mail', 'karte'];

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

// ---------- App-Symbole (Wunsch 21.12.: «wie echte Apps, realistischer», eigene Gestaltung) ----------
// Farbige Kacheln für Lumens Werkzeuge. Unter «Darstellung»
// lässt sich zu den bisherigen Linien-Symbolen zurückwechseln (look.symbole = 'linie').
window.LUMEN_APPSYM = {};
{
const G=(id,a,b,x1=0,y1=0,x2=0,y2=1)=>`<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const R=(id,a,b)=>`<radialGradient id="${id}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>`;
const sh=id=>`<filter id="${id}" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="1.6" stdDeviation="1.6" flood-color="#2a1a05" flood-opacity=".35"/></filter>`;
const glanz=`<path d="M0 0h64v26C44 31 20 31 0 26z" fill="#fff" opacity=".13"/>`;
const bg=(k,a,b)=>`${G(k+'bg',a,b)}`;
const tile=(k,a,b,inner,defs='')=>a?`<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><defs>${bg(k,a,b)}${sh(k+'s')}${defs}</defs><rect width="64" height="64" fill="url(#${k}bg)"/>${glanz}<g filter="url(#${k}s)">${inner}</g></svg>`
 :`<svg viewBox="4 4 56 56" xmlns="http://www.w3.org/2000/svg" data-frei="1"><defs>${sh(k+'s')}${defs}</defs><g filter="url(#${k}s)">${inner}</g></svg>`; // freistehend, ohne Kachel
const I = {
mail:tile('ma','#5fb0f5','#2361c4',`<rect x="10" y="17" width="44" height="31" rx="4" fill="url(#mae)"/><path d="M10.6 19.5 32 36l21.4-16.5" fill="none" stroke="#c7d6ea" stroke-width="2"/><path d="M11 46.5 26.5 32M53 46.5 37.5 32" stroke="#d9e3f0" stroke-width="1.4"/>`,G('mae','#ffffff','#e6edf6')),
aufgaben:tile('au','#7ed37a','#2f9a4c',`<rect x="12" y="12" width="40" height="40" rx="7" fill="url(#auc)"/>${[0,1,2].map(i=>`<rect x="18" y="${19+i*10}" width="7" height="7" rx="2" fill="${i<2?'#34a853':'#fff'}" stroke="${i<2?'#2a8a44':'#b9c3cf'}" stroke-width="1.2"/>${i<2?`<path d="M19.6 ${22.6+i*10}l1.9 1.9 3.2-3.6" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`:''}<path d="M29 ${22.5+i*10}h17" stroke="${i<2?'#b8c1cc':'#5b6474'}" stroke-width="2" stroke-linecap="round"/>`).join('')}`,G('auc','#ffffff','#eef2f5')),
wetter:tile('we','#7cc6ff','#2b7fe0',`<circle cx="25" cy="25" r="15" fill="#ffe27a" opacity=".35"/><circle cx="25" cy="25" r="11" fill="url(#wesn)"/><path d="M20 49h26a9 9 0 0 0 .9-17.96A11.5 11.5 0 0 0 25 33.5 7.75 7.75 0 0 0 20 49z" fill="url(#wec)"/>`,R('wesn','#fff3a6','#ffb01f')+G('wec','#ffffff','#dbe7f4')),
gebete:tile('ge','#3b4f86','#1d2a52',`<g fill="url(#geb)">${Array.from({length:12},(_,i)=>{const a=-Math.PI/2+i*Math.PI*2/12+Math.PI/12;return `<circle cx="${(32+14*Math.cos(a)).toFixed(1)}" cy="${(27+13*Math.sin(a)).toFixed(1)}" r="3"/>`}).join('')}</g><path d="M32 40v5" stroke="#d9b45a" stroke-width="1.5"/><path d="M32 45v12M27.5 49.5h9" stroke="url(#gek)" stroke-width="3" stroke-linecap="round"/>`,R('geb','#fff3c0','#c4902f')+G('gek','#ffe9a0','#c99632')),
passwoerter:tile('pw','#4a5a86','#232f52',`<circle cx="24" cy="32" r="11" fill="url(#pwk)"/><circle cx="24" cy="32" r="4.2" fill="#2b3760"/><path d="M33 29.5h20v5h-3v5h-5v-5h-3v4h-4v-4h-5z" fill="url(#pwk)"/>`,G('pwk','#ffe9a0','#c99632'))
};


Object.assign(window.LUMEN_APPSYM, I);
}
{
const G=(id,a,b,x2=0,y2=1)=>`<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const R=(id,a,b)=>`<radialGradient id="${id}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>`;
const sh=id=>`<filter id="${id}" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="1.6" stdDeviation="1.6" flood-color="#2a1a05" flood-opacity=".35"/></filter>`;
const glanz=`<path d="M0 0h64v26C44 31 20 31 0 26z" fill="#fff" opacity=".13"/>`;
const tile=(k,a,b,inner,defs='')=>a?`<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><defs>${G(k+'bg',a,b)}${sh(k+'sh')}${defs}</defs><rect width="64" height="64" fill="url(#${k}bg)"/>${glanz}<g filter="url(#${k}sh)">${inner}</g></svg>`
 :`<svg viewBox="4 4 56 56" xmlns="http://www.w3.org/2000/svg" data-frei="1"><defs>${sh(k+'sh')}${defs}</defs><g filter="url(#${k}sh)">${inner}</g></svg>`;
const W='#fff', gold=id=>G(id,'#ffe9a0','#c99632');
const P={
anlaufstellen:tile('an','#ff8064','#d2362c',`<path d="M17 13c2-2 5-2 6.5.5l4 6.5c1.2 2 .8 4-.8 5.5l-3 2.7c2.5 5.3 6.3 9.2 11.7 11.9l2.8-3.1c1.5-1.6 3.6-2 5.5-.8l6.5 4c2.4 1.5 2.6 4.5.6 6.5l-3.6 3.5c-2.2 2.1-5.2 2.7-8.2 1.7C25.5 47.5 16.5 38.5 12.3 25c-.9-3-.2-6 1.8-8.2z" fill="url(#anh)"/><path transform="translate(44 20) scale(1.05)" d="M0 9C-6 4.5-10 1-10-3.5-10-7-7.5-9-5-9-2.8-9-1-7.8 0-6 1-7.8 2.8-9 5-9 7.5-9 10-7 10-3.5 10 1 6 4.5 0 9z" fill="#fff"/>`,G('anh','#ffffff','#e3e8ee')),
zuhause:tile('zh','#a9d4ff','#3d7fd6',`<path d="M12 30 32 13l20 17" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M17 28v24h30V28L32 16z" fill="#fff"/><path d="M24 40a11 11 0 0 1 16 0M27.5 44a6 6 0 0 1 9 0" fill="none" stroke="#3d7fd6" stroke-width="2.8" stroke-linecap="round"/><circle cx="32" cy="48" r="2" fill="#3d7fd6"/>`),
};


Object.assign(window.LUMEN_APPSYM, P);
}
// Klare Farben (Wahl der Person 22.12.: «wie WhatsApp, Google oder Zoom»): volle Kachel, eine Farbe, ein weisses Zeichen.
// Zeichen aus Phosphor Icons 2.1.1 (MIT, © Phosphor Icons, 256er Raster), der Rest selbst gezeichnet. Keine fremden Logos nachahmen.
{
const V=(id,a,b)=>`<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="64" height="64" fill="url(#${id})"/><path d="M0 0h64v26C44 31 20 31 0 26z" fill="#fff" opacity=".1"/>`;
const svg=x=>`<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">${x}</svg>`;
const Z=(d,s,dx=0,dy=0)=>`<path transform="translate(${32-s/2+dx} ${32-s/2+dy}) scale(${s/256})" fill="#fff" d="${d}"/>`;
const E={
tagebuch:['#c07a45','#83461f',42,'M208,32H48A16,16,0,0,0,32,48V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V48A16,16,0,0,0,208,32ZM80,208H48V48H80Zm96-56H112a8,8,0,0,1,0-16h64a8,8,0,0,1,0,16Zm0-32H112a8,8,0,0,1,0-16h64a8,8,0,0,1,0,16Z'],
programm:['#5f83ff','#2c49cf',46,'M176,207.24a119,119,0,0,0,16-7.73V240a8,8,0,0,1-16,0Zm11.76-88.43-56-29.87a8,8,0,0,0-7.52,14.12L171,128l17-9.06Zm64-29.87-120-64a8,8,0,0,0-7.52,0l-120,64a8,8,0,0,0,0,14.12L32,117.87v48.42a15.91,15.91,0,0,0,4.06,10.65C49.16,191.53,78.51,216,128,216a130,130,0,0,0,48-8.76V130.67L171,128l-43,22.93L43.83,106l0,0L25,96,128,41.07,231,96l-18.78,10-.06,0L188,118.94a8,8,0,0,1,4,6.93v73.64a115.63,115.63,0,0,0,27.94-22.57A15.91,15.91,0,0,0,224,166.29V117.87l27.76-14.81a8,8,0,0,0,0-14.12Z'],
notizen:['#ffd84a','#f5ae00',42,'M224,128v80a16,16,0,0,1-16,16H48a16,16,0,0,1-16-16V48A16,16,0,0,1,48,32h80a8,8,0,0,1,0,16H48V208H208V128a8,8,0,0,1,16,0Zm5.66-58.34-96,96A8,8,0,0,1,128,168H96a8,8,0,0,1-8-8V128a8,8,0,0,1,2.34-5.66l96-96a8,8,0,0,1,11.32,0l32,32A8,8,0,0,1,229.66,69.66Zm-17-5.66L192,43.31,179.31,56,200,76.69Z'],
home:['#ff8d5c','#e2502a',42,'M224,120v96a8,8,0,0,1-8,8H160a8,8,0,0,1-8-8V164a4,4,0,0,0-4-4H108a4,4,0,0,0-4,4v52a8,8,0,0,1-8,8H40a8,8,0,0,1-8-8V120a16,16,0,0,1,4.69-11.31l80-80a16,16,0,0,1,22.62,0l80,80A16,16,0,0,1,224,120Z'],
timer:['#4a5266','#1b2130',42,'M61.66,37.66l-32,32A8,8,0,0,1,18.34,58.34l32-32A8,8,0,0,1,61.66,37.66Zm176,20.68-32-32a8,8,0,0,0-11.32,11.32l32,32a8,8,0,0,0,11.32-11.32ZM224,136a96,96,0,1,1-96-96A96.11,96.11,0,0,1,224,136Zm-32,0a8,8,0,0,0-8-8H136V80a8,8,0,0,0-16,0v56a8,8,0,0,0,8,8h56A8,8,0,0,0,192,136Z'],
begleiten:['#ff80a6','#dc3069',44,'M230.33,141.06a24.34,24.34,0,0,0-18.61-4.77C230.5,117.33,240,98.48,240,80c0-26.47-21.29-48-47.46-48A47.58,47.58,0,0,0,156,48.75,47.58,47.58,0,0,0,119.46,32C93.29,32,72,53.53,72,80c0,11,3.24,21.69,10.06,33a31.87,31.87,0,0,0-14.75,8.4L44.69,144H16A16,16,0,0,0,0,160v40a16,16,0,0,0,16,16H120a7.93,7.93,0,0,0,1.94-.24l64-16a6.94,6.94,0,0,0,1.19-.4L226,182.82l.44-.2a24.6,24.6,0,0,0,3.93-41.56Zm-10.9,27.15-38,16.18L119,200H56V155.31l22.63-22.62A15.86,15.86,0,0,1,89.94,128H140a12,12,0,0,1,0,24H112a8,8,0,0,0,0,16h32a8.32,8.32,0,0,0,1.79-.2l67-15.41.31-.08a8.6,8.6,0,0,1,6.3,15.9Z'],
kurs:['#6cc24a','#3a8f22',46,'M164.47,195.63a8,8,0,0,1-6.7,12.37H10.23a8,8,0,0,1-6.7-12.37,95.83,95.83,0,0,1,47.22-37.71,60,60,0,1,1,66.5,0A95.83,95.83,0,0,1,164.47,195.63Zm87.91-.15a95.87,95.87,0,0,0-47.13-37.56A60,60,0,0,0,144.7,54.59a4,4,0,0,0-1.33,6A75.83,75.83,0,0,1,147,150.53a4,4,0,0,0,1.07,5.53,112.32,112.32,0,0,1,29.85,30.83,23.92,23.92,0,0,1,3.65,16.47,4,4,0,0,0,3.95,4.64h60.3a8,8,0,0,0,7.73-5.93A8.22,8.22,0,0,0,252.38,195.48Z'],
beichte:['#a86bee','#6a2fb8',44,'M228.12,145.14,192,123.47V104a8,8,0,0,0-4-7L136,67.36V48h16a8,8,0,0,0,0-16H136V16a8,8,0,0,0-16,0V32H104a8,8,0,0,0,0,16h16V67.36L68,97.05a8,8,0,0,0-4,7v19.47L27.88,145.14A8,8,0,0,0,24,152v64a8,8,0,0,0,8,8h72a8,8,0,0,0,8-8V168a16,16,0,0,1,32,0v48a8,8,0,0,0,8,8h72a8,8,0,0,0,8-8V152A8,8,0,0,0,228.12,145.14ZM64,208H40V156.53l24-14.4Zm152,0H192V142.13l24,14.4Z'],
haushalt:['#3cc583','#14854f',42,'M216,64H56a8,8,0,0,1,0-16H192a8,8,0,0,0,0-16H56A24,24,0,0,0,32,56V184a24,24,0,0,0,24,24H216a16,16,0,0,0,16-16V80A16,16,0,0,0,216,64Zm-36,80a12,12,0,1,1,12-12A12,12,0,0,1,180,144Z'],
settings:['#a3adbb','#687385',44,'M237.94,107.21a8,8,0,0,0-3.89-5.4l-29.83-17-.12-33.62a8,8,0,0,0-2.83-6.08,111.91,111.91,0,0,0-36.72-20.67,8,8,0,0,0-6.46.59L128,41.85,97.88,25a8,8,0,0,0-6.47-.6A111.92,111.92,0,0,0,54.73,45.15a8,8,0,0,0-2.83,6.07l-.15,33.65-29.83,17a8,8,0,0,0-3.89,5.4,106.47,106.47,0,0,0,0,41.56,8,8,0,0,0,3.89,5.4l29.83,17,.12,33.63a8,8,0,0,0,2.83,6.08,111.91,111.91,0,0,0,36.72,20.67,8,8,0,0,0,6.46-.59L128,214.15,158.12,231a7.91,7.91,0,0,0,3.9,1,8.09,8.09,0,0,0,2.57-.42,112.1,112.1,0,0,0,36.68-20.73,8,8,0,0,0,2.83-6.07l.15-33.65,29.83-17a8,8,0,0,0,3.89-5.4A106.47,106.47,0,0,0,237.94,107.21ZM128,168a40,40,0,1,1,40-40A40,40,0,0,1,128,168Z'],
statistik:['#ffa24a','#ea6a0c',42,'M232,208a8,8,0,0,1-8,8H32a8,8,0,0,1,0-16h8V136a8,8,0,0,1,8-8H72a8,8,0,0,1,8,8v64H96V88a8,8,0,0,1,8-8h32a8,8,0,0,1,8,8V200h16V40a8,8,0,0,1,8-8h40a8,8,0,0,1,8,8V200h8A8,8,0,0,1,232,208Z'],
kontakte:['#d59a68','#a2622f',42,'M160,112a24,24,0,1,1-24-24A24,24,0,0,1,160,112Zm64-72V216a16,16,0,0,1-16,16H64a16,16,0,0,1-16-16V192H32a8,8,0,0,1,0-16H48V136H32a8,8,0,0,1,0-16H48V80H32a8,8,0,0,1,0-16H48V40A16,16,0,0,1,64,24H208A16,16,0,0,1,224,40ZM190.4,163.2A67.88,67.88,0,0,0,163,141.51a40,40,0,1,0-53.94,0A67.88,67.88,0,0,0,81.6,163.2a8,8,0,1,0,12.8,9.6,52,52,0,0,1,83.2,0,8,8,0,1,0,12.8-9.6Z'],
dokumente:['#4db4ff','#1480d8',42,'M213.66,82.34l-56-56A8,8,0,0,0,152,24H56A16,16,0,0,0,40,40V216a16,16,0,0,0,16,16H200a16,16,0,0,0,16-16V88A8,8,0,0,0,213.66,82.34ZM160,176H96a8,8,0,0,1,0-16h64a8,8,0,0,1,0,16Zm0-32H96a8,8,0,0,1,0-16h64a8,8,0,0,1,0,16Zm-8-56V44l44,44Z'],
dateitresor:['#66728a','#333c50',42,'M216,40H40A16,16,0,0,0,24,56V192a16,16,0,0,0,16,16H56v16a8,8,0,0,0,16,0V208H184v16a8,8,0,0,0,16,0V208h16a16,16,0,0,0,16-16V56A16,16,0,0,0,216,40Zm-8,96H179.09a36,36,0,1,1,0-16H208a8,8,0,0,1,0,16Zm-44-8a20,20,0,1,1-20-20A20,20,0,0,1,164,128Z'],
uebersetzer:['#7f7bff','#4a3fd0',44,'M160,129.89,175.06,160H144.94l6.36-12.7v0ZM224,48V208a16,16,0,0,1-16,16H48a16,16,0,0,1-16-16V48A16,16,0,0,1,48,32H208A16,16,0,0,1,224,48ZM207.16,188.42l-40-80a8,8,0,0,0-14.32,0L139.66,134.8a62.31,62.31,0,0,1-23.61-10A79.61,79.61,0,0,0,135.6,80H152a8,8,0,0,0,0-16H112V56a8,8,0,0,0-16,0v8H56a8,8,0,0,0,0,16h63.48a63.73,63.73,0,0,1-15.3,34.05,65.93,65.93,0,0,1-9-13.61,8,8,0,0,0-14.32,7.12,81.75,81.75,0,0,0,11.4,17.15A63.62,63.62,0,0,1,56,136a8,8,0,0,0,0,16,79.56,79.56,0,0,0,48.11-16.13,78.33,78.33,0,0,0,28.18,13.66l-19.45,38.89a8,8,0,0,0,14.32,7.16L136.94,176h46.12l9.78,19.58a8,8,0,1,0,14.32-7.16Z'],
nachschlagen:['#28b8e8','#0b7fb4',44,'M232,48H168a32,32,0,0,0-32,32v87.73a8.17,8.17,0,0,1-7.47,8.25,8,8,0,0,1-8.53-8V80A32,32,0,0,0,88,48H24a8,8,0,0,0-8,8V200a8,8,0,0,0,8,8H96a24,24,0,0,1,24,23.94,7.9,7.9,0,0,0,5.12,7.55A8,8,0,0,0,136,232a24,24,0,0,1,24-24h72a8,8,0,0,0,8-8V56A8,8,0,0,0,232,48ZM208,168H168.27a8.17,8.17,0,0,1-8.25-7.47,8,8,0,0,1,8-8.53h39.73a8.17,8.17,0,0,1,8.25,7.47A8,8,0,0,1,208,168Zm0-32H168.27a8.17,8.17,0,0,1-8.25-7.47,8,8,0,0,1,8-8.53h39.73a8.17,8.17,0,0,1,8.25,7.47A8,8,0,0,1,208,136Zm0-32H168.27A8.17,8.17,0,0,1,160,96.53,8,8,0,0,1,168,88h39.73A8.17,8.17,0,0,1,216,95.47,8,8,0,0,1,208,104Z'],
rechner:['#5a6272','#262c39',42,'M200,24H56A16,16,0,0,0,40,40V216a16,16,0,0,0,16,16H200a16,16,0,0,0,16-16V40A16,16,0,0,0,200,24ZM88,200a12,12,0,1,1,12-12A12,12,0,0,1,88,200Zm0-40a12,12,0,1,1,12-12A12,12,0,0,1,88,160Zm40,40a12,12,0,1,1,12-12A12,12,0,0,1,128,200Zm0-40a12,12,0,1,1,12-12A12,12,0,0,1,128,160Zm40,40a12,12,0,1,1,12-12A12,12,0,0,1,168,200Zm0-40a12,12,0,1,1,12-12A12,12,0,0,1,168,160Zm16-56a8,8,0,0,1-8,8H80a8,8,0,0,1-8-8V64a8,8,0,0,1,8-8h96a8,8,0,0,1,8,8Z'],
qr:['#3b3f4a','#101319',42,'M120,56v48a16,16,0,0,1-16,16H56a16,16,0,0,1-16-16V56A16,16,0,0,1,56,40h48A16,16,0,0,1,120,56Zm-16,80H56a16,16,0,0,0-16,16v48a16,16,0,0,0,16,16h48a16,16,0,0,0,16-16V152A16,16,0,0,0,104,136Zm96-96H152a16,16,0,0,0-16,16v48a16,16,0,0,0,16,16h48a16,16,0,0,0,16-16V56A16,16,0,0,0,200,40ZM144,184a8,8,0,0,0,8-8V144a8,8,0,0,0-16,0v32A8,8,0,0,0,144,184Zm64-32H184v-8a8,8,0,0,0-16,0v56H144a8,8,0,0,0,0,16h32a8,8,0,0,0,8-8V168h24a8,8,0,0,0,0-16Zm0,32a8,8,0,0,0-8,8v16a8,8,0,0,0,16,0V192A8,8,0,0,0,208,184Z'],
sprachassistent:['#ffb23e','#ee7f00',42,'M80,128V64a48,48,0,0,1,96,0v64a48,48,0,0,1-96,0Zm128,0a8,8,0,0,0-16,0,64,64,0,0,1-128,0,8,8,0,0,0-16,0,80.11,80.11,0,0,0,72,79.6V240a8,8,0,0,0,16,0V207.6A80.11,80.11,0,0,0,208,128Z'],
tagesablauf:['#ffbf3a','#f08a00',46,'M248,160a8,8,0,0,1-8,8H16a8,8,0,0,1,0-16H56.45a73.54,73.54,0,0,1-.45-8,72,72,0,0,1,144,0,73.54,73.54,0,0,1-.45,8H240A8,8,0,0,1,248,160Zm-40,32H48a8,8,0,0,0,0,16H208a8,8,0,0,0,0-16ZM80.84,59.58a8,8,0,0,0,14.32-7.16l-8-16a8,8,0,0,0-14.32,7.16ZM20.42,103.16l16,8a8,8,0,1,0,7.16-14.31l-16-8a8,8,0,1,0-7.16,14.31ZM216,112a8,8,0,0,0,3.57-.84l16-8a8,8,0,1,0-7.16-14.31l-16,8A8,8,0,0,0,216,112ZM164.42,63.16a8,8,0,0,0,10.74-3.58l8-16a8,8,0,0,0-14.32-7.16l-8,16A8,8,0,0,0,164.42,63.16Z'],
fokuszeiten:['#6676e8','#333fa8',42,'M200,75.64V40a16,16,0,0,0-16-16H72A16,16,0,0,0,56,40V76a16.08,16.08,0,0,0,6.41,12.8L114.67,128,62.4,167.2A16.07,16.07,0,0,0,56,180v36a16,16,0,0,0,16,16H184a16,16,0,0,0,16-16V180.36a16,16,0,0,0-6.36-12.77L141.26,128l52.38-39.59A16.05,16.05,0,0,0,200,75.64Z'],
profil:['#8b9bb8','#54647f',42,'M230.93,220a8,8,0,0,1-6.93,4H32a8,8,0,0,1-6.92-12c15.23-26.33,38.7-45.21,66.09-54.16a72,72,0,1,1,73.66,0c27.39,8.95,50.86,27.83,66.09,54.16A8,8,0,0,1,230.93,220Z'],
sicherung:['#34c38f','#0d8259',44,'M208,40H48A16,16,0,0,0,32,56v56c0,52.72,25.52,84.67,46.93,102.19,23.06,18.86,46,25.26,47,25.53a8,8,0,0,0,4.2,0c1-.27,23.91-6.67,47-25.53C198.48,196.67,224,164.72,224,112V56A16,16,0,0,0,208,40Zm-34.32,69.66-56,56a8,8,0,0,1-11.32,0l-24-24a8,8,0,0,1,11.32-11.32L112,148.69l50.34-50.35a8,8,0,0,1,11.32,11.32Z'],
darstellung:['#f073c8','#b32f8d',42,'M200.77,53.89A103.27,103.27,0,0,0,128,24h-1.07A104,104,0,0,0,24,128c0,43,26.58,79.06,69.36,94.17A32,32,0,0,0,136,192a16,16,0,0,1,16-16h46.21a31.81,31.81,0,0,0,31.2-24.88,104.43,104.43,0,0,0,2.59-24A103.28,103.28,0,0,0,200.77,53.89ZM84,168a12,12,0,1,1,12-12A12,12,0,0,1,84,168Zm0-56a12,12,0,1,1,12-12A12,12,0,0,1,84,112Zm44-24a12,12,0,1,1,12-12A12,12,0,0,1,128,88Zm44,24a12,12,0,1,1,12-12A12,12,0,0,1,172,112Z'],
heute_christlich:['#ffc93c','#ec9400',44,'M240,56V200a8,8,0,0,1-8,8H160a24,24,0,0,0-24,23.94,7.9,7.9,0,0,1-5.12,7.55A8,8,0,0,1,120,232a24,24,0,0,0-24-24H24a8,8,0,0,1-8-8V56a8,8,0,0,1,8-8H88a32,32,0,0,1,32,32v87.73a8.17,8.17,0,0,0,7.47,8.25,8,8,0,0,0,8.53-8V80a32,32,0,0,1,32-32h64A8,8,0,0,1,240,56Z'],
heute_ohne:['#ffc93c','#ec9400',44,'M176,232a8,8,0,0,1-8,8H88a8,8,0,0,1,0-16h80A8,8,0,0,1,176,232Zm40-128a87.55,87.55,0,0,1-33.64,69.21A16.24,16.24,0,0,0,176,186v6a16,16,0,0,1-16,16H96a16,16,0,0,1-16-16v-6a16,16,0,0,0-6.23-12.66A87.59,87.59,0,0,1,40,104.49C39.74,56.83,78.26,17.14,125.88,16A88,88,0,0,1,216,104Zm-32.11-9.34a57.6,57.6,0,0,0-46.56-46.55,8,8,0,0,0-2.66,15.78c16.57,2.79,30.63,16.85,33.44,33.45A8,8,0,0,0,176,104a9,9,0,0,0,1.35-.11A8,8,0,0,0,183.89,94.66Z']
};
const A=window.LUMEN_APPSYM;
for(const [k,[a,b,s,d]] of Object.entries(E))A[k]=svg(V(k.replace('_','')+'x',a,b)+Z(d,s));
Object.assign(A,{
bibel:svg(V('bix','#ee5148','#b41c22')+`<path d="M20 9.500h27a3 3 0 0 1 3 3v31a3 3 0 0 1-3 3H21.500a2.500 2.500 0 0 0 0 5H50V53a1.500 1.500 0 0 1-1.500 1.500H21a7 7 0 0 1-7-7v-32a6 6 0 0 1 6-6z" fill="#fff"/><path d="M30 17h4.500v6.500H41V28h-6.500v12H30V28h-6.500v-4.500H30z" fill="#cf2f2e"/>`),
heute:svg(V('hex','#ffc93c','#ec9400')+`<ellipse cx="32" cy="13.500" rx="11" ry="3.600" fill="none" stroke="#fff" stroke-width="3.200"/><circle cx="32" cy="28" r="8" fill="#fff"/><path d="M15 53c1-9.500 8-14.500 17-14.500S48 43.500 49 53a2 2 0 0 1-2 2H17a2 2 0 0 1-2-2z" fill="#fff"/>`),
patron:svg(V('pxx','#35c3d6','#0c8499')+`<path d="M12 56V31a20 20 0 0 1 40 0v25z" fill="#fff"/><circle cx="32" cy="29" r="10" fill="#ffc93c"/><circle cx="32" cy="29" r="5.500" fill="#0c8499"/><path d="M20 56c0-11 4.500-18 12-18s12 7 12 18z" fill="#0c8499"/>`),
ki:svg(V('kix','#8a5cff','#4a1fc4')+`<path d="M16 13h32a6 6 0 0 1 6 6v20a6 6 0 0 1-6 6H31L20 54v-9h-4a6 6 0 0 1-6-6V19a6 6 0 0 1 6-6z" fill="#fff"/><circle cx="24" cy="25.500" r="3.200" fill="#5a2bd8"/><circle cx="40" cy="25.500" r="3.200" fill="#5a2bd8"/><path d="M23 33c4.500 5 13.500 5 18 0" fill="none" stroke="#5a2bd8" stroke-width="3.200" stroke-linecap="round"/>`),
nachrichten:svg(`<rect width="64" height="64" fill="#fff"/><path d="M9 11h46v11H9z" fill="#1f2430"/><path d="M9 28h21v25H9z" fill="#ea4335"/><path d="M36 30h19M36 37.500h19M36 45h19M36 52h12" stroke="#1f2430" stroke-width="3.400"/>`),
kalender:svg(`<rect width="64" height="64" fill="#fff"/><path d="M0 0h64v19H0z" fill="#ea4335"/><text x="32" y="52" text-anchor="middle" font-family="LumenText,Helvetica,Arial,sans-serif" font-weight="700" font-size="34" fill="#2b2f3a">21</text>`),
karte:svg(V('ktx','#3ccfb4','#0b9384')+Z('M228.92,49.69a8,8,0,0,0-6.86-1.45L160.93,63.52,99.58,32.84a8,8,0,0,0-5.52-.6l-64,16A8,8,0,0,0,24,56V200a8,8,0,0,0,9.94,7.76l61.13-15.28,61.35,30.68A8.15,8.15,0,0,0,160,224a8,8,0,0,0,1.94-.24l64-16A8,8,0,0,0,232,200V56A8,8,0,0,0,228.92,49.69ZM96,176a8,8,0,0,0-1.94.24L40,189.75V62.25L95.07,48.48l.93.46Zm120,17.75-55.07,13.77-.93-.46V80a8,8,0,0,0,1.94-.23L216,66.25Z',46,-2,3)+`<path d="M42 9a11 11 0 0 0-11 11c0 8.500 11 19 11 19s11-10.500 11-19A11 11 0 0 0 42 9z" fill="#ea4335" stroke="#fff" stroke-width="2.500"/><circle cx="42" cy="20" r="4" fill="#fff"/>`),
weg:svg(`<rect width="64" height="64" fill="#38a5f5"/><circle cx="38" cy="23" r="10" fill="#ffd43b"/><path d="M0 35c12-9 22-8 32-3s20 3 32-3v35H0z" fill="#34b85a"/><path d="M36 33c5 2.500 3 5.500-3 8.500-7 3.500-6 7 0 10 5 2.600 5 7 1 12.500h17c2-6 0-11-7-14.500-5-2.500-5-4.500-1-7 5-3.500 3-8-7-9.500z" fill="#fff"/>`),
alle:svg(`<rect width="64" height="64" fill="#fff"/><rect x="12" y="12" width="18" height="18" rx="5" fill="#f5b31d"/><rect x="34" y="12" width="18" height="18" rx="5" fill="#2b3f86"/><rect x="12" y="34" width="18" height="18" rx="5" fill="#34a853"/><rect x="34" y="34" width="18" height="18" rx="5" fill="#ea4335"/>`)
});
}
(() => {
  const A = window.LUMEN_APPSYM, TON0 = { ...window.LUMEN_TON };
  let n = 0;
  if (!document.getElementById('lumenAppCss')) {
    const st = document.createElement('style'); st.id = 'lumenAppCss';
    st.textContent = '.app{background:none!important;border-color:transparent!important;overflow:hidden!important;box-shadow:0 1px 2.5px rgba(60,40,10,.22)!important;color:inherit}.app.frei{overflow:visible!important;box-shadow:none!important}svg.lapp{width:100%!important;height:100%!important;display:block;max-width:none}';
    (document.head || document.documentElement).appendChild(st);
  }
  const an = k => window.lumenSymStil !== 'linie' && A[k];
  // «Bibellese» (christlich) und «Gedanke» (ohne) haben ein eigenes Zeichen
  const bild = k => k === 'heute' && A['heute_' + window.lumenAusrichtung] || A[k];
  window.lumenSymStilAnwenden = () => { for (const k of Object.keys(A)) window.LUMEN_TON[k] = an(k) ? (A[k].includes('data-frei') ? 'app frei' : 'app') : TON0[k]; };
  const svg = window.lumenSvg;
  window.lumenSvg = (k, s) => {
    if (!an(k)) return svg(k, s);
    n++; // eigene Kennungen je Bild, sonst greifen Verläufe in versteckten Teilen ins Leere
    let x = bild(k).replace(/(id="|url\(#)([a-z]+)/g, (m, a, b) => a + b + '_' + n).replace('<svg ', '<svg class="lapp" aria-hidden="true" ');
    if (k === 'kalender') x = x.replace('>21<', '>' + new Date().getDate() + '<');
    return x;
  };
  window.lumenSymStilAnwenden();
  document.addEventListener('lumen-ausrichtung', () => { window.lumenSymStilAnwenden(); if (window.lumenSymNeu) try { window.lumenSymNeu(); } catch {} });
  document.addEventListener('lumen-symstil', () => { window.lumenSymStilAnwenden(); if (window.lumenSymNeu) try { window.lumenSymNeu(); } catch {} });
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
    const i = l.findIndex(([g]) => g === 'Mail und Chats'), j = i >= 0 ? i + 1 : Math.min(2, l.length);
    const eig = w.filter(x => x.gruppe !== 'Microsoft 365'), ms = w.filter(x => x.gruppe === 'Microsoft 365');
    const neu = []; if (eig.length || msg.length) neu.push(['Meine Web-Apps', [...msg, ...eig.map(x => [x.id, x.host])]]); if (ms.length) neu.push(['Microsoft 365', ms.map(x => [x.id, x.host])]);
    return [...l.slice(0, j), ...neu, ...l.slice(j)];
  };
})();

// Nur die Werkzeug-Themen (ohne «Persönlich»): für «Alle Werkzeuge», die Seitenleiste und die Einrichtung
window.lumenThemen = an => window.lumenGruppen(an).filter(([g]) => !window.LUMEN_NUR_SUCHE.includes(g));
