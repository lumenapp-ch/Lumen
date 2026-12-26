// Einführung auf Android: Texte und Reihenfolge (gezeichnet in einfuehrung.js, Aufbau wie in einfuehrung-mac.js).
// android-app/werkzeuge/vorbereiten.py setzt sie in hilfe.html ein, die Bilder liegen in android-app/einf-android/.
// Auf dem Handy eines Kindes gibt es die Einführung nicht (lib/kinder.js, versteckt).
window.LUMEN_EINF = {
  geraet: 'android', stille: ['tagebuch'],
  // Leiste unten wie in android-app/web/android.js (lumenNav)
  leiste: [
    ['Start', '<path d="M4 11l8-7 8 7v8.500a1 1 0 0 1-1 1h-4.500v-6h-5v6H5a1 1 0 0 1-1-1z"/>', 'start'],
    ['Browser', '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5.500 5 5.500 13 0 18c-5.500-5-5.500-13 0-18z"/>', 'web'],
    ['Mein Tag', '<path d="M6 3.500h11a1.500 1.500 0 0 1 1.500 1.500v14a1.500 1.500 0 0 1-1.500 1.500H6z"/><path d="M6 3.500v17M9.500 8h5.500M9.500 11.500h4"/>', 'tagebuch'],
    ['Mein Plan', '<path d="M4 6.500l5-2 6 2 5-2v13l-5 2-6-2-5 2z"/><path d="M9 4.500v13M15 6.500v13"/>', 'plan'],
    ['Mehr', '<rect x="4" y="4" width="6.800" height="6.800" rx="1.800"/><rect x="13.200" y="4" width="6.800" height="6.800" rx="1.800"/><rect x="4" y="13.200" width="6.800" height="6.800" rx="1.800"/><rect x="13.200" y="13.200" width="6.800" height="6.800" rx="1.800"/>', 'mehr']],
  kapitel: ({ ausr, kampf }) => [
    { art: 'anfang', licht: 'tag', h: 'Der Browser, der auf deiner Seite steht.', s: 'In wenigen Minuten kennst du dich aus.', weiter: 'Zeig es mir' },
    { licht: 'tag', h: 'Surf wie gewohnt.', pt: [
      { t: 'Bilder', s: 'Lumen prüft Bilder auf deinem Handy. Anstössiges bleibt verdeckt. Kein Filter erkennt alles.', o: 'web', w: 'bilder' },
      { t: 'Videos', s: 'Unauffällige Videos laufen sofort. Zeigt sich etwas Unpassendes, hält Lumen an.', o: 'web', w: 'video' },
      { t: 'Webseiten', s: 'Unpassende Seiten öffnen sich gar nicht. Stattdessen findest du gleich Hilfe.', o: 'sperre' }] },
    { licht: 'gold', h: 'Hier beginnt dein Tag.', tab: 'start', o: 'start', pt: [
      { t: 'Dein Weg', s: 'Jeden Tag ein kleiner Schritt. Die zwei Kacheln wählst du selbst.', z: 'weg' },
      ausr === 'katholisch' ? { t: 'Das Fest des Tages', k: 'Fest', s: 'Der Heilige oder das Fest, mit Lesung und Evangelium.', z: 'fest' }
        : ausr === 'christlich' ? { t: 'Das Fest des Tages', k: 'Fest', s: 'Das Fest oder ein Bibelwort für heute.', z: 'fest' }
        : { t: 'Gedanke', s: 'Jeden Tag ein neuer Gedanke und ein ruhiges Bild.', z: 'fest' }] },
    { licht: 'daemmerung', h: 'Dein Tagebuch gehört nur dir.', tab: 'tagebuch', o: 'tagebuch', pt: [
      { t: 'Dein Weg', s: 'Der Ring zeigt, wie weit du auf dem Weg zu deinem Ziel bist.', z: 'weg' },
      { t: 'Morgen bis Abend', k: 'Dein Tag', s: 'Morgens Routine und Ziele, abends Rückblick und Dankbarkeit.', z: 'tag' },
      { t: 'Privat', s: 'Deine Vertrauensperson sieht es nie. Wenn du willst, schützt es ein eigener Code.', schloss: true }] },
    kampf && { licht: 'nacht', h: 'Wenn es schwer wird.', o: 'not', pt: [
      { t: '12 Minuten Abstand', k: '12 Minuten', s: 'Ein Tipp auf «Notfall», und der Browser bleibt so lange zu. Du atmest durch, und der Drang wird schwächer.', o: 'not' },
      { t: 'Deine Hilfe', s: 'Du legst vorher fest, was dir hilft. Das steht dann zuoberst.', o: 'hilfe' }] },
    { licht: 'tag', h: 'Du gehst nicht allein.', beg: true, o: 'link', pt: [
      { t: 'Verbinden', s: 'Du schickst deiner Vertrauensperson einen Link. Sie sagt Ja, und ihr seid verbunden.', o: 'link' },
      { t: 'Freigeben', s: 'Brauchst du eine gesperrte Seite, gibt sie sie auf ihrem Handy frei.', o: 'beg' },
      { t: 'Wochenbericht', k: 'Bericht', s: 'Sie sieht Zahlen. Nie dein Tagebuch, nie deine Suchen.', o: 'bericht', z: 'bericht' }] },
    { art: 'ende', licht: 'tag', h: 'Womit fängst du an?', s: 'Drei Dinge, die sich am Anfang lohnen.', weiter: 'Lumen öffnen' }
  ]
};
