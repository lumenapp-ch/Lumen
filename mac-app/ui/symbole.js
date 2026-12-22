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
 ki:'<path d="M4 5.5h16v10.5H10l-5 4v-4H4z"/><path d="M12 7.6l.9 2.2 2.2.9-2.2.9-.9 2.2-.9-2.2-2.2-.9 2.2-.9z"/>',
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
// Gegenständliche, farbige Symbole für Lumens Werkzeuge; manche mit Kachel, manche freistehend. Unter «Darstellung»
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
tagebuch:tile('tb',0,0,`<rect x="15" y="10" width="34" height="44" rx="4" fill="url(#tbl)"/><rect x="15" y="10" width="6" height="44" rx="3" fill="#5a2f18" opacity=".55"/><rect x="25" y="20" width="18" height="10" rx="2" fill="#f4e2b8" opacity=".9"/><path d="M27 23.5h14M27 26.5h10" stroke="#8a5a2b" stroke-width="1.3" stroke-linecap="round"/><path d="M41 10v18l3-2.4 3 2.4V10z" fill="#c9302c"/><rect x="45" y="30" width="7" height="6" rx="2" fill="#4a2512"/>`,G('tbl','#a8643a','#6e3a1d')),
kalender:tile('ka','#ffffff','#ece6dc',`<rect x="10" y="12" width="44" height="42" rx="7" fill="#fff"/><path d="M10 19a7 7 0 0 1 7-7h30a7 7 0 0 1 7 7v6H10z" fill="url(#kar)"/><rect x="19" y="8" width="4" height="10" rx="2" fill="#7c8696"/><rect x="41" y="8" width="4" height="10" rx="2" fill="#7c8696"/><text x="32" y="47.5" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="21" fill="#2b2f3a">21</text>`,G('kar','#ef6b57','#c63b2f')),
mail:tile('ma','#5fb0f5','#2361c4',`<rect x="10" y="17" width="44" height="31" rx="4" fill="url(#mae)"/><path d="M10.6 19.5 32 36l21.4-16.5" fill="none" stroke="#c7d6ea" stroke-width="2"/><path d="M11 46.5 26.5 32M53 46.5 37.5 32" stroke="#d9e3f0" stroke-width="1.4"/>`,G('mae','#ffffff','#e6edf6')),
notizen:tile('no','#ffd970','#f2a91c',`<rect x="14" y="11" width="36" height="44" rx="3.5" fill="url(#nop)"/><rect x="14" y="11" width="36" height="8" rx="3.5" fill="#e0dad0"/><g fill="#9aa1ad">${[20,26,32,38,44].map(x=>`<circle cx="${x}" cy="15" r="1.4"/>`).join('')}</g><path d="M19 27h26M19 33h26M19 39h26M19 45h17" stroke="#c9d4e6" stroke-width="1.4"/><path d="M19 27h16" stroke="#3b4458" stroke-width="1.8" stroke-linecap="round"/>`,G('nop','#fffef8','#f4efe3')),
aufgaben:tile('au','#7ed37a','#2f9a4c',`<rect x="12" y="12" width="40" height="40" rx="7" fill="url(#auc)"/>${[0,1,2].map(i=>`<rect x="18" y="${19+i*10}" width="7" height="7" rx="2" fill="${i<2?'#34a853':'#fff'}" stroke="${i<2?'#2a8a44':'#b9c3cf'}" stroke-width="1.2"/>${i<2?`<path d="M19.6 ${22.6+i*10}l1.9 1.9 3.2-3.6" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`:''}<path d="M29 ${22.5+i*10}h17" stroke="${i<2?'#b8c1cc':'#5b6474'}" stroke-width="2" stroke-linecap="round"/>`).join('')}`,G('auc','#ffffff','#eef2f5')),
karte:tile('kt',0,0,`<path d="M10 16l14-5 16 5 14-5v37l-14 5-16-5-14 5z" fill="#f6f1e4"/><path d="M24 11v37M40 16v37" stroke="#d8cfba" stroke-width="1.2"/><path d="M10 30c8-4 14 6 22 1s14-7 22-3v6c-8-3-13 1-21 5s-15-5-23-2z" fill="#9dd0f0"/><path d="M10 40l14-6 6 4-6 10-14 5z" fill="#bfe0a8"/><path d="M36 17a8 8 0 0 1 8 8c0 6-8 14-8 14s-8-8-8-14a8 8 0 0 1 8-8z" fill="url(#ktp)"/><circle cx="36" cy="25" r="3" fill="#fff"/>`,G('ktp','#ff6a55','#d02b22')),
wetter:tile('we','#7cc6ff','#2b7fe0',`<circle cx="25" cy="25" r="15" fill="#ffe27a" opacity=".35"/><circle cx="25" cy="25" r="11" fill="url(#wesn)"/><path d="M20 49h26a9 9 0 0 0 .9-17.96A11.5 11.5 0 0 0 25 33.5 7.75 7.75 0 0 0 20 49z" fill="url(#wec)"/>`,R('wesn','#fff3a6','#ffb01f')+G('wec','#ffffff','#dbe7f4')),
bibel:tile('bi',0,0,`<rect x="15" y="9" width="35" height="46" rx="3.5" fill="url(#bib)"/><path d="M47 11v42" stroke="#e8c66a" stroke-width="3"/><path d="M47 11v42" stroke="#fff3c4" stroke-width="1" opacity=".7"/><path d="M31 19v22M24 26h14" stroke="url(#big)" stroke-width="3.6" stroke-linecap="round"/><path d="M36 55v6l2.5-2 2.5 2v-6z" fill="#e8c66a"/>`,G('bib','#a5312b','#6d1a17')+G('big','#fff0b0','#d9a73c')),
gebete:tile('ge','#3b4f86','#1d2a52',`<g fill="url(#geb)">${Array.from({length:12},(_,i)=>{const a=-Math.PI/2+i*Math.PI*2/12+Math.PI/12;return `<circle cx="${(32+14*Math.cos(a)).toFixed(1)}" cy="${(27+13*Math.sin(a)).toFixed(1)}" r="3"/>`}).join('')}</g><path d="M32 40v5" stroke="#d9b45a" stroke-width="1.5"/><path d="M32 45v12M27.5 49.5h9" stroke="url(#gek)" stroke-width="3" stroke-linecap="round"/>`,R('geb','#fff3c0','#c4902f')+G('gek','#ffe9a0','#c99632')),
timer:tile('ti',0,0,`<path d="M19 51l-4 5.5M45 51l4 5.5" stroke="url(#tif)" stroke-width="4.4" stroke-linecap="round"/><path d="M22 14.5C24 6 40 6 42 14.5" fill="none" stroke="url(#tif)" stroke-width="2.6"/><g transform="rotate(-33 32 37)"><path d="M23 15.5a9 8.5 0 0 1 18 0z" fill="url(#tig)"/><path d="M26 13c.7-2.3 2.3-3.6 4.3-4" stroke="#fff" stroke-width="1.7" fill="none" stroke-linecap="round" opacity=".75"/><path d="M32 15v4" stroke="#7c8696" stroke-width="2.4"/></g><g transform="rotate(33 32 37)"><path d="M23 15.5a9 8.5 0 0 1 18 0z" fill="url(#tig)"/><path d="M26 13c.7-2.3 2.3-3.6 4.3-4" stroke="#fff" stroke-width="1.7" fill="none" stroke-linecap="round" opacity=".6"/><path d="M32 15v4" stroke="#7c8696" stroke-width="2.4"/></g><path d="M32 18v-5" stroke="#7c8696" stroke-width="2.2"/><rect x="29" y="10.5" width="6" height="4.2" rx="1.8" fill="#7c8696"/><circle cx="32" cy="37" r="20" fill="url(#tir)"/><circle cx="32" cy="37" r="15.8" fill="#fffdf6"/><path d="M15.5 31a18 18 0 0 1 11-11" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".6"/><path d="M32 23V25.2" stroke="#2f3646" stroke-width="2.2" stroke-linecap="round" transform="rotate(0 32 37)"/><path d="M32 23V25.2" stroke="#2f3646" stroke-width="1" stroke-linecap="round" transform="rotate(30 32 37)"/><path d="M32 23V25.2" stroke="#2f3646" stroke-width="1" stroke-linecap="round" transform="rotate(60 32 37)"/><path d="M32 23V25.2" stroke="#2f3646" stroke-width="2.2" stroke-linecap="round" transform="rotate(90 32 37)"/><path d="M32 23V25.2" stroke="#2f3646" stroke-width="1" stroke-linecap="round" transform="rotate(120 32 37)"/><path d="M32 23V25.2" stroke="#2f3646" stroke-width="1" stroke-linecap="round" transform="rotate(150 32 37)"/><path d="M32 23V25.2" stroke="#2f3646" stroke-width="2.2" stroke-linecap="round" transform="rotate(180 32 37)"/><path d="M32 23V25.2" stroke="#2f3646" stroke-width="1" stroke-linecap="round" transform="rotate(210 32 37)"/><path d="M32 23V25.2" stroke="#2f3646" stroke-width="1" stroke-linecap="round" transform="rotate(240 32 37)"/><path d="M32 23V25.2" stroke="#2f3646" stroke-width="2.2" stroke-linecap="round" transform="rotate(270 32 37)"/><path d="M32 23V25.2" stroke="#2f3646" stroke-width="1" stroke-linecap="round" transform="rotate(300 32 37)"/><path d="M32 23V25.2" stroke="#2f3646" stroke-width="1" stroke-linecap="round" transform="rotate(330 32 37)"/><path d="M32 37l-6-4.5" stroke="#2f3646" stroke-width="3" stroke-linecap="round"/><path d="M32 37l5.5-9" stroke="#2f3646" stroke-width="2.2" stroke-linecap="round"/><path d="M32 37v8" stroke="#e0602a" stroke-width="1.3" stroke-linecap="round"/><circle cx="32" cy="37" r="2" fill="#e0602a"/>`,G('tir','#f2705f','#b92c26')+G('tig','#f4f6f8','#9aa4b0')+G('tif','#c9cfd8','#7c8696')),
haushalt:tile('hh',0,0,`<rect x="10" y="18" width="40" height="30" rx="6" fill="url(#hhw)"/><path d="M14 18l22-7 4 7z" fill="#e9dcc0"/><path d="M18 18l20-4 1.5 4z" fill="#3f9b5a"/><rect x="36" y="27" width="18" height="12" rx="4" fill="#8a542a"/><circle cx="42" cy="33" r="2.5" fill="#f0d38a"/><circle cx="22" cy="48" r="7" fill="url(#hhm)"/><circle cx="22" cy="48" r="5" fill="none" stroke="#b88a24" stroke-width="1"/>`,G('hhw','#a86a3a','#6f411f')+R('hhm','#fff1a8','#d6a32c')),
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
home:tile('hm','#f7e3b5','#e3b75f',`<path d="M12 31 32 14l20 17" fill="none" stroke="#a8443a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M17 29v22h30V29L32 17z" fill="url(#hmw)"/><path d="M17 29 32 17l15 12" fill="#c2564a"/><rect x="28" y="38" width="8" height="13" rx="1.5" fill="#8a5a2b"/><rect x="38" y="33" width="5" height="5" rx="1" fill="#9fd0f5"/>`,G('hmw','#fffaf0','#efe2c8')),
alle:tile('al','#fbf4e8','#eadcc3',[['#f0a81e','#ffd25e',12,12],['#2f73c9','#6aaef0',35,12],['#4f9a55','#8cc47f',12,35],['#c9473a','#ef7a66',35,35]].map(([b,a,x,y],i)=>`<rect x="${x}" y="${y}" width="17" height="17" rx="5" fill="${a}"/><rect x="${x}" y="${y}" width="17" height="17" rx="5" fill="${b}" opacity=".45"/>`).join('')),
settings:tile('se','#c9cfd8','#8e98a6',`<g transform="translate(32 32)"><circle r="16" fill="url(#seg)"/>${Array.from({length:8},(_,i)=>`<rect x="-3.5" y="-21" width="7" height="8" rx="1.5" fill="url(#seg)" transform="rotate(${i*45})"/>`).join('')}<circle r="7" fill="#7d8796"/><circle r="4" fill="#5c6573"/></g>`,G('seg','#f4f6f8','#b9c1cc')),
programm:tile('pr',0,0,`<g transform="translate(4.5 4) scale(.86)"><path d="M16 32v13c0 5 7.5 9 16 9s16-4 16-9V32z" fill="url(#prb)"/><path d="M16 40c3 4 9 6 16 6s13-2 16-6" fill="none" stroke="#fff" stroke-opacity=".12" stroke-width="1.5"/><path d="M32 12 3 26.5 32 41l29-14.5z" fill="url(#pra)"/><path d="M3 26.5 32 41l29-14.5v2.6L32 43.6 3 29.1z" fill="#2a3b70"/><path d="M32 13.5 7 26l25-10.5L57 26z" fill="#fff" opacity=".22"/><path d="M32 26.5 53 31v12" fill="none" stroke="url(#prc)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="32" cy="26.5" rx="3.2" ry="1.9" fill="#ffe08a"/><circle cx="53" cy="44" r="2.8" fill="#e0aa3c"/><path d="M50.8 46h4.4l1.8 11h-8z" fill="url(#prc)"/><path d="M52 48l-.8 9M54 48l.8 9" stroke="#9a6a14" stroke-width=".8"/></g>`,G('pra','#7391d6','#40589f')+G('prb','#4f69ad','#2f427c')+G('prc','#ffe08a','#c98f24')),
kurs:tile('ku','#ffd7a8','#ef9a4a',`<circle cx="23" cy="22" r="7" fill="#f6d3b3"/><circle cx="41" cy="22" r="7" fill="#e7b48c"/><path d="M12 50c0-9 5-15 11-15s11 6 11 15z" fill="#3f6690"/><path d="M30 50c0-9 5-15 11-15s11 6 11 15z" fill="#4f9a55"/><path d="M28 41h8" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>`),
begleiten:tile('bg','#ffd0c4','#e98a76',`<circle cx="24" cy="21" r="7" fill="#f6d3b3"/><path d="M11 50c0-10 6-16 13-16 4 0 7 1.5 9 4" fill="#2b3a66"/><path d="M43 52s-12-7-12-15a6 6 0 0 1 12-2 6 6 0 0 1 12 2c0 8-12 15-12 15z" fill="url(#bgh)"/>`,G('bgh','#ff7a6a','#d33a34')),
anlaufstellen:tile('an','#ff8064','#d2362c',`<path d="M17 13c2-2 5-2 6.5.5l4 6.5c1.2 2 .8 4-.8 5.5l-3 2.7c2.5 5.3 6.3 9.2 11.7 11.9l2.8-3.1c1.5-1.6 3.6-2 5.5-.8l6.5 4c2.4 1.5 2.6 4.5.6 6.5l-3.6 3.5c-2.2 2.1-5.2 2.7-8.2 1.7C25.5 47.5 16.5 38.5 12.3 25c-.9-3-.2-6 1.8-8.2z" fill="url(#anh)"/><path transform="translate(44 20) scale(1.05)" d="M0 9C-6 4.5-10 1-10-3.5-10-7-7.5-9-5-9-2.8-9-1-7.8 0-6 1-7.8 2.8-9 5-9 7.5-9 10-7 10-3.5 10 1 6 4.5 0 9z" fill="#fff"/>`,G('anh','#ffffff','#e3e8ee')),
beichte:tile('be',0,0,`<path d="M8 22c0-6 10-10 24-12 14 2 24 6 24 12v34H8z" fill="url(#bew)"/><path d="M6 22c2-7 12-11 26-13 14 2 24 6 26 13z" fill="#5a2f18"/><path d="M32 4.5v6.5M29 7.3h6" stroke="url(#beg)" stroke-width="2.6" stroke-linecap="round"/><rect x="11" y="27" width="12" height="27" rx="2" fill="url(#bev)"/><rect x="41" y="27" width="12" height="27" rx="2" fill="url(#bev)"/><path d="M14 28v26M17 28v26M20 28v26M44 28v26M47 28v26M50 28v26" stroke="#3e1f4f" stroke-width=".8" opacity=".45"/><rect x="25" y="20" width="14" height="34" rx="2" fill="#7a4424"/><rect x="27" y="23" width="10" height="12" rx="1.5" fill="#3a1d0e"/><path d="M29 23v12M32 23v12M35 23v12M27 27h10M27 31h10" stroke="#c99a5a" stroke-width=".9"/><circle cx="36" cy="44" r="1.2" fill="#e8c66a"/><path d="M6 54h52" stroke="#4a2512" stroke-width="3" stroke-linecap="round"/>`,G('bew','#a8643a','#6e3a1d')+gold('beg')+G('bev','#8a5bb5','#4e2a74')),
heute:tile('hu','#8fb6ef','#3d68b8',`<ellipse cx="32" cy="15" rx="12" ry="4" fill="none" stroke="url(#hug)" stroke-width="3"/><circle cx="32" cy="28" r="8.5" fill="#f6d3b3"/><path d="M15 56c2-11 9-17 17-17s15 6 17 17z" fill="#8a3b2e"/><path d="M27 39l5 8 5-8" fill="#f4e2b8"/>`,gold('hug')),
patron:tile('pa','#f7e7c0','#e0b965',`<circle cx="32" cy="26" r="16" fill="#fff3c4" opacity=".55"/><ellipse cx="32" cy="15" rx="10" ry="3.4" fill="none" stroke="#c99632" stroke-width="2.6"/><circle cx="32" cy="26" r="7.5" fill="#f6d3b3"/><path d="M17 55c2-10 8-16 15-16s13 6 15 16z" fill="#4a5a86"/><path d="M32 39v16" stroke="#fff" stroke-width="1.5" opacity=".5"/>`),
statistik:tile('st','#ffffff','#eef1f5',`<path d="M12 50h40" stroke="#c4cad2" stroke-width="2" stroke-linecap="round"/><rect x="15" y="34" width="8" height="15" rx="2" fill="#6aaef0"/><rect x="28" y="24" width="8" height="25" rx="2" fill="#8cc47f"/><rect x="41" y="14" width="8" height="35" rx="2" fill="#f0a81e"/>`),
kontakte:tile('ko','#d9b48c','#a8784c',`<rect x="14" y="9" width="38" height="46" rx="5" fill="url(#kop)"/><rect x="11" y="16" width="5" height="5" rx="2" fill="#7a4a24"/><rect x="11" y="29" width="5" height="5" rx="2" fill="#7a4a24"/><rect x="11" y="42" width="5" height="5" rx="2" fill="#7a4a24"/><circle cx="33" cy="26" r="7" fill="#c9cfd8"/><path d="M21 45c1.5-6 6-9 12-9s10.5 3 12 9z" fill="#c9cfd8"/>`,G('kop','#ffffff','#ece6dc')),
nachrichten:tile('na','#ffffff','#eceef2',`<rect x="12" y="12" width="40" height="40" rx="4" fill="#fff" stroke="#d6dae0"/><rect x="17" y="17" width="30" height="7" rx="1.5" fill="#26304f"/><rect x="17" y="28" width="13" height="12" rx="1.5" fill="#9fc3e8"/><path d="M34 30h13M34 34h13M34 38h9M17 45h30" stroke="#b8c0cc" stroke-width="2" stroke-linecap="round"/>`),
dokumente:tile('do',0,0,`<path d="M18 8h20l12 12v34a3 3 0 0 1-3 3H18a3 3 0 0 1-3-3V11a3 3 0 0 1 3-3z" fill="url(#dop)"/><path d="M38 8v9a3 3 0 0 0 3 3h9z" fill="#c9d7ea"/><path d="M21 28h22M21 34h22M21 40h22M21 46h14" stroke="#9fb0c8" stroke-width="2" stroke-linecap="round"/><rect x="34" y="42" width="18" height="10" rx="2.5" fill="#d33a34"/><text x="43" y="49.6" text-anchor="middle" font-family="Helvetica,Arial" font-weight="700" font-size="7" fill="#fff">PDF</text>`,G('dop','#ffffff','#e9eef5')),
dateitresor:tile('dt','#59647d','#252c3e',`<rect x="10" y="12" width="44" height="40" rx="6" fill="url(#dtb)"/><rect x="14" y="16" width="36" height="32" rx="4" fill="none" stroke="#8a93a6" stroke-width="1.2"/><circle cx="32" cy="32" r="9" fill="url(#dtd)"/><circle cx="32" cy="32" r="3" fill="#59647d"/>${[0,60,120,180,240,300].map(r=>`<path d="M32 22.5v3" stroke="#59647d" stroke-width="1.6" transform="rotate(${r} 32 32)"/>`).join('')}<rect x="47" y="28" width="3" height="8" rx="1.2" fill="#c4cad2"/>`,G('dtb','#d4d9e1','#9aa3b2')+R('dtd','#ffffff','#b9c1cc')),
uebersetzer:tile('ue','#b18ae6','#6b3fba',`<rect x="9" y="11" width="28" height="22" rx="6" fill="#fff"/><path d="M15 37l3-5h8" fill="#fff"/><text x="23" y="27.5" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="14" fill="#6b3fba">A</text><rect x="27" y="29" width="28" height="22" rx="6" fill="#ffd25e"/><path d="M49 55l-3-5h-8" fill="#ffd25e"/><text x="41" y="45.5" text-anchor="middle" font-family="Helvetica,Arial" font-weight="700" font-size="13" fill="#5a3c0a">文</text>`),
nachschlagen:tile('ns',0,0,`<path d="M10 16c7-3 14-3 21 1v36c-7-4-14-4-21-1z" fill="#fffdf6"/><path d="M54 16c-7-3-14-3-21 1v36c7-4 14-4 21-1z" fill="#f3ecdc"/><path d="M31 17v36h2V17z" fill="#c9b78f"/><path d="M14 24h12M14 29h12M14 34h9M38 24h12" stroke="#c9c1b0" stroke-width="1.6" stroke-linecap="round"/><circle cx="43" cy="38" r="8" fill="#dcefff" fill-opacity=".7" stroke="#3b4458" stroke-width="3"/><path d="M49 44l6 6" stroke="#3b4458" stroke-width="4" stroke-linecap="round"/>`),
ki:tile('ki','#5b4ec9','#24206b',`<path d="M32 10l4.5 12.5L49 27l-12.5 4.5L32 44l-4.5-12.5L15 27l12.5-4.5z" fill="url(#kis)"/><path d="M47 38l2 5.5 5.5 2-5.5 2-2 5.5-2-5.5-5.5-2 5.5-2z" fill="#ffd9a8"/><path d="M17 41l1.4 3.6 3.6 1.4-3.6 1.4-1.4 3.6-1.4-3.6-3.6-1.4 3.6-1.4z" fill="#a9d4ff"/>`,G('kis','#ffffff','#ffd98a')),
rechner:tile('re',0,0,`<rect x="15" y="7" width="34" height="50" rx="6" fill="url(#reb)"/><rect x="19" y="12" width="26" height="11" rx="2.5" fill="#cfe6c8"/><text x="42" y="20.5" text-anchor="end" font-family="Helvetica" font-weight="700" font-size="8" fill="#2f4a2a">128</text>${[0,1,2,3].map(r=>[0,1,2].map(c=>`<rect x="${19+c*9.2}" y="${27+r*7.3}" width="7" height="5.5" rx="1.6" fill="${c===2&&r===3?'#f0a81e':'#5c6678'}"/>`).join('')).join('')}`,G('reb','#3b4458','#1f2533')),
qr:tile('qr','#ffffff','#eef1f5',`${[[12,12],[38,12],[12,38]].map(([x,y])=>`<rect x="${x}" y="${y}" width="14" height="14" rx="3" fill="none" stroke="#26304f" stroke-width="3.4"/><rect x="${x+4.5}" y="${y+4.5}" width="5" height="5" rx="1" fill="#26304f"/>`).join('')}<g fill="#26304f">${[[38,38],[46,38],[42,42],[38,46],[46,46],[30,14],[30,22],[14,30],[22,30],[30,30],[34,34]].map(([x,y])=>`<rect x="${x}" y="${y}" width="4" height="4" rx=".8"/>`).join('')}</g>`),
sprachassistent:tile('sp','#ffd25e','#e89a1e',`<rect x="25" y="10" width="14" height="27" rx="7" fill="url(#spm)"/><path d="M19 30a13 13 0 0 0 26 0" fill="none" stroke="#5a3c0a" stroke-width="3" stroke-linecap="round"/><path d="M32 43v8M25 52h14" stroke="#5a3c0a" stroke-width="3" stroke-linecap="round"/>`,G('spm','#ffffff','#d6dbe3')),
tagesablauf:tile('ta','#ffd98a','#f0a04a',`<circle cx="32" cy="38" r="12" fill="#fff6d6"/><path d="M32 13v7M13.5 20.5l5 5M50.5 20.5l-5 5" stroke="#fff6d6" stroke-width="4" stroke-linecap="round"/><path d="M0 40h64v24H0z" fill="#5f8a57"/><path d="M0 40h64v4H0z" fill="#7fab74"/>`),
fokuszeiten:tile('fz',0,0,`<path d="M18 8h28M18 56h28" stroke="#7a4a24" stroke-width="5" stroke-linecap="round"/><path d="M21 10c0 12 22 12 22 22s-22 10-22 22M43 10c0 12-22 12-22 22s22 10 22 22" fill="#e9f3fb" fill-opacity=".85" stroke="#b8c8d8" stroke-width="2"/><path d="M26 18h12l-6 9z" fill="#f0b452"/><path d="M24 52c2-6 6-9 8-9s6 3 8 9z" fill="#f0b452"/>`),
profil:tile('pf','#e7b48c','#b7754a',`<circle cx="32" cy="25" r="10" fill="#fff"/><path d="M13 56c2-13 10-20 19-20s17 7 19 20z" fill="#fff"/>`),
sicherung:tile('si','#7fcfa8','#2e8a63',`<path d="M32 9 13 16v14c0 12 8 21 19 25 11-4 19-13 19-25V16z" fill="url(#sis)"/><path d="M32 22v17m0 0-6.5-6.5M32 39l6.5-6.5" stroke="#2e8a63" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,G('sis','#ffffff','#dff1e8')),
zuhause:tile('zh','#a9d4ff','#3d7fd6',`<path d="M12 30 32 13l20 17" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M17 28v24h30V28L32 16z" fill="#fff"/><path d="M24 40a11 11 0 0 1 16 0M27.5 44a6 6 0 0 1 9 0" fill="none" stroke="#3d7fd6" stroke-width="2.8" stroke-linecap="round"/><circle cx="32" cy="48" r="2" fill="#3d7fd6"/>`),
darstellung:tile('ds',0,0,`<path d="M32 9C18 9 8 19 8 31c0 9 7 12 12 11 4-1 6 1 6 4 0 5 3 9 9 9 13 0 21-11 21-23S45 9 32 9z" fill="url(#dsp)"/>${[['#c9473a',20,24],['#f0a81e',29,17],['#4f9a55',40,19],['#2f73c9',46,29]].map(([c,x,y])=>`<circle cx="${x}" cy="${y}" r="4.3" fill="${c}"/>`).join('')}<circle cx="38" cy="44" r="5" fill="#f6f0e6"/>`,G('dsp','#f3dcb6','#d6b07c')),
weg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="wgbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fb8e6"/><stop offset="1" stop-color="#ffd596"/></linearGradient><radialGradient id="wgs"><stop offset="0" stop-color="#fffbe0"/><stop offset=".4" stop-color="#fff0b0" stop-opacity=".85"/><stop offset="1" stop-color="#ffe9a0" stop-opacity="0"/></radialGradient><linearGradient id="wgh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9cf8a"/><stop offset="1" stop-color="#6fae62"/></linearGradient><linearGradient id="wgv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fbf62"/><stop offset="1" stop-color="#33803f"/></linearGradient><linearGradient id="wgw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3d6"/><stop offset="1" stop-color="#e2bd84"/></linearGradient></defs><rect width="64" height="64" fill="url(#wgbg)"/><circle cx="38" cy="25" r="24" fill="url(#wgs)"/><circle cx="38" cy="25" r="8" fill="#fffdf0"/><path d="M0 33c10-7 20-7 31-2s22 3 33-3v36H0z" fill="url(#wgh)"/><path d="M0 42c14-6 30-7 64-3v25H0z" fill="url(#wgv)"/><path d="M37.5 30.5c3 2 .5 4.5-4 7-6 3.3-7 6.5-1 10 6 3.6 4 9-5.5 16.5h25c5-9 2.5-15-5-19-5.5-3-5.5-4.5-2-7 3.5-2.6 1-6-4.5-7.5z" fill="url(#wgw)"/></svg>`
};


Object.assign(window.LUMEN_APPSYM, P);
}
(() => {
  const A = window.LUMEN_APPSYM, TON0 = { ...window.LUMEN_TON };
  let n = 0;
  if (!document.getElementById('lumenAppCss')) {
    const st = document.createElement('style'); st.id = 'lumenAppCss';
    st.textContent = '.app{background:none!important;border-color:transparent!important;overflow:hidden!important;box-shadow:0 1px 2.5px rgba(60,40,10,.22)!important;color:inherit}.app.frei{overflow:visible!important;box-shadow:none!important}svg.lapp{width:100%!important;height:100%!important;display:block;max-width:none}';
    (document.head || document.documentElement).appendChild(st);
  }
  const an = k => window.lumenSymStil !== 'linie' && A[k] && !(k === 'heute' && window.lumenAusrichtung && window.lumenAusrichtung !== 'katholisch');
  window.lumenSymStilAnwenden = () => { for (const k of Object.keys(A)) window.LUMEN_TON[k] = an(k) ? (A[k].includes('data-frei') ? 'app frei' : 'app') : TON0[k]; };
  const svg = window.lumenSvg;
  window.lumenSvg = (k, s) => {
    if (!an(k)) return svg(k, s);
    n++; // eigene Kennungen je Bild, sonst greifen Verläufe in versteckten Teilen ins Leere
    let x = A[k].replace(/(id="|url\(#)([a-z]+)/g, (m, a, b) => a + b + '_' + n).replace('<svg ', '<svg class="lapp" aria-hidden="true" ');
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
    return `<b style="font:800 ${Math.round((s || 20) * 0.8)}px/1 Nunito,sans-serif">${w.name[0].toUpperCase()}</b>`;
  };
  const gr = window.lumenGruppen;
  window.lumenGruppen = an => {
    // WhatsApp, Telegram, Threema, Zoom gehören zu «Meine Web-Apps» (Wunsch 21.12.: «sind auch Web-Apps»)
    const MS = ['whatsapp', 'telegram', 'threema', 'zoom'], HOST = { whatsapp: 'web.whatsapp.com', telegram: 'web.telegram.org', threema: 'web.threema.ch', zoom: 'app.zoom.us' };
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
