// Einführung am iPhone und iPad: Texte und Reihenfolge (gezeichnet in einfuehrung.js, Aufbau wie in mac-app/ui/einfuehrung-mac.js).
// Jedes Kapitel zeigt einen Ort der App. Am iPad liegen die vier Knöpfe links statt unten (Seitenleiste.swift).
window.LUMEN_EINF = {
  geraet: 'ios', stille: ['tagebuch'],
  kapitel: ({ ausr, kampf, kind, breit }) => [
    { art: 'anfang', licht: 'tag', h: 'Der Browser, der auf deiner Seite steht.', s: 'In wenigen Minuten kennst du dich aus.', weiter: 'Zeig es mir' },
    { licht: 'tag', h: 'Surf wie gewohnt', pt: [
      { t: 'Bilder', s: 'Lumen prüft Bilder auf deinem iPhone. Anstössiges bleibt verdeckt. Kein Filter erkennt alles.', o: 'web', w: 'bilder' },
      { t: 'Videos', s: 'Unauffällige Videos laufen sofort. Zeigt sich etwas Unpassendes, hält Lumen an.', o: 'web', w: 'video' },
      { t: 'Ohne Werbung', s: 'Werbung und Cookie-Fenster blendet Lumen von selbst aus.', o: 'web', w: 'werbung' },
      { t: 'Webseiten', s: 'Unpassende Seiten öffnen sich gar nicht. Stattdessen findest du gleich Hilfe.', o: 'sperre' }] },
    { licht: 'tag', h: 'Browser', tab: 'web', lead: breit ? 'Links der erste Knopf. Von hier gehst du ins Internet.' : 'Unten der erste Knopf. Von hier gehst du ins Internet.', o: 'browser', pt: [
      { t: 'Suche', s: 'Hier suchst du im Web oder gibst eine Adresse ein.', z: 'suche' },
      { t: 'Web-Apps', s: 'Was du oft öffnest, liegt als Symbol bereit.', z: 'apps' },
      { t: 'Menü', s: 'Lesezeichen, Verlauf, Downloads und der Werbeblocker.', z: 'menue' }] },
    { licht: 'gold', h: 'Heute', tab: 'heute', lead: breit ? 'Links der zweite Knopf. Hier beginnt dein Tag.' : 'Unten der zweite Knopf. Hier beginnt dein Tag.', o: 'heute', pt: [
      { t: 'Dein Weg', s: 'Jeden Tag ein kleiner Schritt. Die zwei Kacheln wählst du selbst.', z: 'weg' },
      ausr === 'katholisch' ? { t: 'Fest', s: 'Der Heilige oder das Fest des Tages, mit Lesung und Evangelium.', z: 'fest' }
        : ausr === 'christlich' ? { t: 'Fest', s: 'Das Fest oder ein Bibelwort für heute.', z: 'fest' }
        : { t: 'Gedanke', s: 'Jeden Tag ein neuer Gedanke und ein ruhiges Bild.', z: 'fest' },
      { t: 'Dein Tag', s: 'Was jetzt dran ist: Routine, Aufgaben, am Abend der Rückblick.', z: 'tag' },
      { t: 'Wort', s: ausr === 'ohne' ? 'Ein Satz, der dich durch den Tag trägt.' : 'Ein Vers aus der Bibel, der dich durch den Tag trägt.', z: 'wort' }] },
    { licht: 'gold', h: 'Dein Tagebuch', lead: 'Unter «Heute» und bei den Favoriten. Es gehört nur dir.', o: 'tagebuch', pt: [
      { t: 'Dein Weg', s: 'Der Ring zeigt, wie weit du auf dem Weg zu deinem Ziel bist.', z: 'weg' },
      { t: 'Fragen', s: 'Morgens Routine und Ziele, abends Rückblick und Dankbarkeit.', z: 'fragen' },
      { t: 'Privat', s: 'Deine Vertrauensperson sieht es nie. Wenn du willst, schützt es Face ID.', schloss: true }] },
    !kind && { licht: 'daemmerung', h: 'Kurse', tab: 'kurse', lead: breit ? 'Links der dritte Knopf. Geführte Wege, jeden Tag ein Stück.' : 'Unten der dritte Knopf. Geführte Wege, jeden Tag ein Stück.', o: 'kurse', pt: [
      { t: 'Heute', s: 'Dein laufender Kurs steht oben. Ein Tipp öffnet den Tag von heute.', z: 'heute' },
      { t: 'Zur Zeit', s: 'Wege durch Advent und Fastenzeit starten von selbst zur richtigen Zeit.', z: 'zeit' },
      { t: 'Mehr', s: 'Dein Plan für schwere Momente und alle weiteren Kurse.', z: 'mehr' }] },
    { licht: 'daemmerung', h: 'Mehr', tab: 'mehr', lead: breit ? 'Links der letzte Knopf. Hier liegt alles Übrige.' : 'Unten der letzte Knopf. Hier liegt alles Übrige.', o: 'mehr', pt: [
      { t: 'Suche', s: 'Findet Werkzeuge, Notizen, Termine und Einstellungen.', z: 'suche' },
      { t: 'Favoriten', s: 'Was du oft brauchst, steht oben. Du wählst es selbst.', z: 'favoriten' },
      { t: 'Themen', s: ausr === 'ohne' ? 'Sechs Kacheln, sauber geordnet: vom Kalender bis zu den Web-Apps.' : 'Sechs Kacheln, sauber geordnet: vom Kalender bis zur Bibel.', z: 'themen' },
      { t: 'Einstellungen', k: 'Optionen', s: 'Schutz, Aussehen und Vertrauensperson. Auch diese Einführung liegt hier.', z: 'einstellungen' }] },
    kampf && !kind && { licht: 'nacht', h: 'Wenn es schwer wird', o: 'browser', lead: 'Hilfe ist immer einen Tipp entfernt.', pt: [
      breit ? { t: 'Notfall', s: 'Im Browser links in der Leiste. Unter «Heute» heisst er «Hilfe im Moment der Versuchung».', o: 'browser', dom: '.notbtn' }
        : { t: 'Notfall', s: 'Im Browser oben rechts. Unter «Heute» heisst er «Hilfe im Moment der Versuchung».', o: 'browser', z: 'not' },
      { t: '12 Minuten', s: 'So lange bleibt der Browser zu. Du atmest durch, und der Drang wird schwächer.', o: 'not' },
      { t: 'Deine Hilfe', s: 'Du legst vorher fest, was dir hilft. Das steht dann zuoberst.', o: 'hilfe' }] },
    !kind && { licht: 'tag', h: 'Du gehst nicht allein', beg: true, o: 'link', pt: [
      { t: 'Verbinden', s: 'Du schickst deiner Vertrauensperson einen Link. Sie sagt Ja, und ihr seid verbunden.', o: 'link' },
      { t: 'Freigeben', s: 'Brauchst du eine gesperrte Seite, gibt sie sie auf ihrem Handy frei.', o: 'beg' },
      { t: 'Bericht', s: 'Einmal pro Woche sieht sie Zahlen. Nie dein Tagebuch, nie deine Suchen.', o: 'bericht', z: 'bericht' }] },
    !kind && { licht: 'tag', h: 'Der Code, den nur sie kennt', lead: 'Der Bildschirmzeit-Code macht deinen Schutz fest. Deine Vertrauensperson legt ihn an.', o: 'codet', pt: [
      { t: 'Warum', s: 'In einem schwachen Moment ist Lumen schnell gelöscht. Dieser Code verhindert das.', o: 'codew' },
      { t: 'Nur sie', s: 'Gib ihr dein iPhone und schau weg. Sie legt den Code fest und behält ihn für sich.', o: 'codet' },
      { t: 'Ihr Account', s: 'Fragt das iPhone nach einem Apple Account, nimmt sie ihren eigenen. Sonst liesse sich der Code zurücksetzen.', o: 'codea' },
      { t: 'Anleitung', s: 'Jeder Schritt steht unter «Mehr» › «Einstellungen» › «Apps sperren», ganz oben.', o: 'codes' }] },
    { licht: 'gold', h: 'Lumen als Widget', lead: ausr === 'ohne' ? 'Suche, Aufgaben und Wetter siehst du, ohne Lumen zu öffnen.' : 'Suche, Bibelwort und Wetter siehst du, ohne Lumen zu öffnen.', o: 'heim', pt: [
      { t: 'Halten', s: 'Halte eine leere Stelle auf dem Home-Bildschirm gedrückt, bis die Symbole wackeln.', o: 'halten' },
      { t: 'Menü', s: 'Tippe oben links auf den Knopf zum Bearbeiten, dann auf «Widget hinzufügen».', o: 'zufuegen' },
      { t: 'Wählen', s: 'Suche nach «Lumen» und wische zum Widget, das dir gefällt. Tippe dann auf den blauen Knopf.', o: 'waehlen' },
      { t: 'Sperrbildschirm', s: 'Halte den Sperrbildschirm gedrückt und tippe auf «Anpassen». Widgets kommen unter die Uhr.', o: 'sperrb', dom: '.sw' }] },
    { art: 'ende', licht: 'tag', h: 'Womit fängst du an?', s: 'Drei Dinge, die sich am Anfang lohnen.', weiter: 'Lumen öffnen' }
  ]
};
