// Einführung am Mac und unter Windows: Texte und Reihenfolge (gezeichnet in einfuehrung.js, am iPhone gilt einfuehrung-ios.js).
// Je Kapitel: licht = Tageszeit, h = Titel, o = Seite im Fenster, pt = Einzelheiten mit t Titel, s Satz, o Seite,
// z = Stelle (Name aus einf-mac/stellen.js oder Masse), aus = Bild der Stelle, dom = Stelle im gezeichneten Fenster.
window.LUMEN_EINF = {
  geraet: 'mac', stille: ['tagebuch'],
  suche: [['timer', 'Wecker', 'Werkzeug'], ['settings', 'Weckton ändern', 'Einstellung'], ['aufgaben', 'Batterie für den Wecker kaufen', 'Aufgabe']],
  werkzeuge: a => [['kalender', 'Kalender'], ['mail', 'Mail'], ['notizen', 'Notizen'], ['aufgaben', 'Aufgaben'], ['timer', 'Wecker'], ['karte', 'Karte'], ...(a === 'ohne' ? [] : [['bibel', 'Bibel'], ['gebete', 'Gebete']]), ['weg', 'Mein Weg'], ['kontakte', 'Kontakte'], ['wetter', 'Wetter'], ['rechner', 'Rechner'], ['haushalt', 'Haushaltsbuch'], ['dokumente', 'Dokumente'], ['passwoerter', 'Passwörter'], ['uebersetzer', 'Übersetzer'], ['tagebuch', 'Tagebuch'], ['programm', 'Kurse'], ...(a === 'ohne' ? [['anlaufstellen', 'Anlaufstellen'], ['qr', 'QR-Codes']] : [])],
  kapitel: ({ ausr, kampf }) => [
    { art: 'anfang', licht: 'tag', h: 'Der Browser, der auf deiner Seite steht.', s: 'In wenigen Minuten kennst du dich aus.', weiter: 'Zeig es mir' },
    { licht: 'tag', h: 'Surf wie gewohnt.', pt: [
      { t: 'Bilder', s: 'Lumen prüft Bilder auf deinem Mac. Anstössiges bleibt verdeckt. Kein Filter erkennt alles.', o: 'web', w: 'bilder' },
      { t: 'Videos', s: 'Unauffällige Videos laufen sofort. Zeigt sich etwas Unpassendes, hält Lumen an.', o: 'web', w: 'video' },
      { t: 'Ohne Werbung', s: 'Werbung und Cookie-Fenster blendet Lumen von selbst aus.', o: 'web', w: 'werbung' },
      { t: 'Webseiten', s: 'Unpassende Seiten öffnen sich gar nicht. Stattdessen findest du gleich Hilfe.', o: 'sperre' }] },
    { licht: 'gold', h: 'Hier beginnt dein Tag.', o: 'start', pt: [
      { t: 'Dein Weg', s: 'Jeden Tag ein kleiner Schritt. Die zwei Kacheln wählst du selbst.', z: 'weg' },
      ausr === 'katholisch' ? { t: 'Das Fest des Tages', k: 'Fest', s: 'Der Heilige oder das Fest, mit Lesung und Evangelium.', z: 'fest' }
        : ausr === 'christlich' ? { t: 'Das Fest des Tages', k: 'Fest', s: 'Das Fest oder ein Bibelwort für heute.', z: 'fest' }
        : { t: 'Gedanke', s: 'Jeden Tag ein neuer Gedanke und ein ruhiges Bild.', z: 'fest' },
      { t: 'Dein Tag', s: 'Was jetzt dran ist: Routine, Aufgaben, am Abend der Rückblick.', z: 'tag' },
      { t: 'Wort für heute', k: 'Wort', s: ausr === 'ohne' ? 'Ein Satz, der dich durch den Tag trägt.' : 'Ein Vers aus der Bibel, der dich durch den Tag trägt.', z: 'wort' }] },
    { licht: 'gold', h: 'Zwei Tasten finden alles.', o: 'start', suche: true, pt: [
      { t: 'Werkzeuge', s: 'Ein paar Buchstaben genügen, und die Eingabetaste öffnet es.', z: [330, 274, 740, 80] },
      { t: 'Einstellungen', s: 'Du musst nicht wissen, wo etwas steht.', z: [330, 354, 740, 80] },
      { t: 'Deine eigenen Sachen', k: 'Eigenes', s: 'Auch Aufgaben, Notizen, Termine und Mails.', z: [330, 434, 740, 80] }] },
    { licht: 'daemmerung', h: 'Links liegt, was du brauchst.', o: 'start', pt: [
      { t: 'Deine Leiste', s: 'Tagebuch, Kurse, Kalender: Du wählst selbst, was hier steht.', aus: 'leiste', z: 'leiste' },
      { t: 'Anlaufstellen', s: 'Hilfe in deiner Nähe, wenn du mit jemandem reden willst.', aus: 'leiste', z: 'hilfe' },
      { t: 'Alle Werkzeuge', s: 'Alles Übrige, vom Wecker bis zum Haushaltsbuch.', o: 'wz', ring: true }] },
    { licht: 'daemmerung', h: 'Dein Tagebuch gehört nur dir.', o: 'tagebuch', pt: [
      { t: 'Dein Weg', s: 'Der Ring zeigt, wie weit du auf dem Weg zu deinem Ziel bist.', z: 'weg' },
      { t: 'Morgen bis Abend', s: 'Morgens Routine und Ziele, abends Rückblick und Dankbarkeit.', z: 'tag' },
      { t: 'Privat', s: 'Deine Vertrauensperson sieht es nie. Wenn du willst, schützt es Touch ID.', schloss: true }] },
    kampf && { licht: 'nacht', h: 'Wenn es schwer wird.', o: 'start', pt: [
      { t: 'Der Notfall-Knopf', k: 'Notfall', s: 'Er steht immer oben rechts, auf jeder Seite.', dom: '.notbtn' },
      { t: '12 Minuten Abstand', k: '12 Minuten', s: 'So lange bleibt der Browser zu. Du atmest durch, und der Drang wird schwächer.', o: 'not' },
      { t: 'Deine Hilfe', s: 'Du legst vorher fest, was dir hilft. Das steht dann zuoberst.', o: 'hilfe' }] },
    { licht: 'tag', h: 'Du gehst nicht allein.', beg: true, o: 'link', pt: [
      { t: 'Verbinden', s: 'Du schickst deiner Vertrauensperson einen Link. Sie sagt Ja, und ihr seid verbunden.', o: 'link' },
      { t: 'Freigeben', s: 'Brauchst du eine gesperrte Seite, gibt sie sie auf ihrem Handy frei.', o: 'beg' },
      { t: 'Wochenbericht', k: 'Bericht', s: 'Sie sieht Zahlen. Nie dein Tagebuch, nie deine Suchen.', o: 'bericht', z: 'bericht' },
      { t: 'Entfernen', s: 'Lumen geht nur mit ihrem Ja und nach 24 Stunden Bedenkzeit weg.', o: 'weg' }] },
    { art: 'ende', licht: 'tag', h: 'Womit fängst du an?', s: 'Drei Dinge, die sich am Anfang lohnen.', weiter: 'Lumen öffnen' }
  ]
};
