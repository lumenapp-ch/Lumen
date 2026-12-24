// Die Säulen von Lumen: Der Glaube (ohne Konfession «Mein Warum») ist das Fundament, darauf stehen vier Säulen.
// Jeder Wochentag hat seine Säule und einen kleinen Schritt dazu. Gebraucht auf der Startseite (start.js) und auf saeule.html.
// Bilder: aus der Bildbibliothek (bilder.js), «saeule-gemeinschaft» ist ein Standbild aus dem Pexels-Video 4830414 (Pexels-Lizenz), «saeule-glaube» das Pexels-Foto 326260 (Pexels-Lizenz, Person im Hintergrund entfernt).
(function () {
  'use strict';
  const NAME = { schutz: 'Schutz', verzicht: 'Verzicht', gewohnheiten: 'Gewohnheiten', gemeinschaft: 'Gemeinschaft', glaube: 'Glaube', warum: 'Mein Warum' };
  // Bild und Ausschnitt (background-position)
  const BILD = {
    schutz: ['stadt-mont-saint-michel', '52% 50%'], verzicht: ['wasser-steg-see', '50% 45%'], gewohnheiten: ['himmel-weizenfeld-im-abendlicht', '50% 45%'],
    gemeinschaft: ['saeule-gemeinschaft', '50% 78%'], glaube: ['saeule-glaube', '68% 34%'], warum: ['himmel-baum-am-weg-bei-sonnenaufgang', '50% 45%']
  };
  const WOCHE = ['schutz', 'gewohnheiten', 'gemeinschaft', 'gewohnheiten', 'verzicht', 'gemeinschaft', 'glaube']; // Montag bis Sonntag
  // Je Säule 18 Schritte in drei Gruppen zu sechs (GRUPPE)
  const GRUPPE = ['Geht schnell', 'Im Lauf des Tages', 'Am Abend'];
  const SCHRITTE = {
    schutz: [
      ['Überleg am Morgen: Wann wird es heute eng? Nimm dir für diese Stunde etwas vor.',
        'Lies deinen Plan für schwere Momente einmal in Ruhe durch.',
        'Prüf, ob die Nummer für den Notfall noch stimmt.',
        'Schalte die Mitteilungen einer App aus, die dich oft ablenkt.',
        'Folge einem Konto nicht mehr, das dir nicht guttut.',
        'Räum den Startbildschirm auf: nur, was du wirklich brauchst.'],
      ['Nimm das Handy heute nicht mit ins Bad.',
        'Lass die Tür offen, wenn du heute am Computer sitzt.',
        'Schau nach, ob alle deine Geräte geschützt sind, auch das alte Tablet.',
        'Benutz den Laptop heute nur am Tisch, nie im Bett.',
        'Meide heute einen Ort oder eine Stunde, die dir oft schwerfällt.',
        'Leg das Handy beim Arbeiten in ein anderes Zimmer.'],
      ['Leg dein Handy heute Nacht vor die Schlafzimmertür.',
        'Leg fest, ab wann heute kein Bildschirm mehr läuft.',
        'Stell einen Wecker hin, damit das Handy draussen bleiben kann.',
        'Nimm dir für heute Abend etwas Schönes vor, bevor die leere Stunde kommt.',
        'Mach den Bildschirm eine Stunde vor dem Schlafen aus.',
        'Sag jemandem, wann du heute ins Bett gehst.']
    ],
    verzicht: [
      ['Warte heute ohne Handy: an der Kasse, im Bus, im Lift.',
        'Schau die Nachrichten heute nur einmal an.',
        'Lass heute eine App zu, die du oft ohne Grund öffnest.',
        'Nimm die Treppe statt den Lift.',
        'Steh auf, sobald der Wecker klingelt.',
        'Lass heute das letzte Wort jemand anderem.'],
      ['Iss heute ohne Handy am Tisch.',
        'Verzichte heute auf etwas Kleines, das du magst.',
        'Geh einen Weg ohne Musik und ohne Podcast.',
        'Kauf heute nichts, was du nicht brauchst.',
        'Lass heute das Süsse weg.',
        'Lass heute Kommentare und Likes aus.'],
      ['Schau heute Abend keine Serie.',
        'Lass das Handy nach dem Abendessen in einem anderen Zimmer.',
        'Iss heute Abend einfach, und sei dankbar dafür.',
        'Leg etwas zum Verschenken bereit, das du nicht mehr brauchst.',
        'Geh schlafen, auch wenn noch ein Video lockt.',
        'Lies heute Abend statt zu scrollen.']
    ],
    gewohnheiten: [
      ['Steh einmal auf und beweg dich zwei Minuten.',
        'Zieh dich an, bevor du das Handy in die Hand nimmst.',
        'Mach dein Bett, gleich nach dem Aufstehen.',
        'Trink am Morgen zuerst ein grosses Glas Wasser.',
        'Atme eine Minute lang ruhig durch.',
        'Schreib drei Dinge auf, für die du dankbar bist.'],
      ['Geh zehn Minuten zügig hinaus.',
        'Räum zehn Minuten etwas auf.',
        'Tu etwas mit den Händen: kochen, flicken, musizieren.',
        'Erledige die kleine Sache, die du schon lange aufschiebst.',
        'Koch heute etwas Einfaches selbst.',
        'Arbeite 25 Minuten an einer einzigen Sache.'],
      ['Lies heute fünf Seiten in einem Buch.',
        'Geh heute eine halbe Stunde früher schlafen.',
        'Leg die Kleider für morgen bereit.',
        'Schreib zwei Sätze über den Tag ins Tagebuch.',
        'Leg fest, was morgen zuerst kommt.',
        'Dehn dich vor dem Schlafen fünf Minuten.']
    ],
    gemeinschaft: [
      ['Schreib einem Menschen, dem du vertraust, einen ehrlichen Satz.',
        'Sag jemandem Danke, und sag auch, wofür.',
        'Frag heute einen Menschen, wie es geht, und hör einfach zu.',
        'Grüss heute jemanden mit Namen.',
        'Schick jemandem ein gutes Wort, einfach so.',
        'Antworte auf eine Nachricht, die schon lange wartet.'],
      ['Iss heute nicht allein, wenn es möglich ist.',
        'Ruf jemanden an, mit dem du lange nicht gesprochen hast.',
        'Nimm jemandem eine kleine Arbeit ab.',
        'Mach mit jemandem etwas ab, ohne Bildschirm.',
        'Geh mit jemandem eine Runde spazieren.',
        'Bring jemandem etwas Kleines mit.'],
      ['Geh heute Abend dorthin, wo andere sind.',
        'Erzähl jemandem, was heute gut war.',
        'Sag einem Menschen ehrlich, wie es dir geht.',
        'Bitte jemanden um Verzeihung, wenn etwas offen ist.',
        'Koch oder spiel heute Abend mit jemandem.',
        'Mach mit einem Menschen, dem du vertraust, das nächste Treffen ab.']
    ],
    glaube: [
      ['Beginne den Tag mit einem Satz an Gott, noch vor dem Handy.',
        'Bete heute für jemanden, der es schwer hat.',
        'Leg fest, wann du das nächste Mal zur Beichte gehst.',
        'Mach das Kreuzzeichen langsam und bewusst.',
        'Bitte deinen Schutzengel um Hilfe für heute.',
        'Sag in einer schweren Minute einfach: «Jesus, hilf mir.»'],
      ['Lies das Evangelium vom Tag. Es steht unter «Heute».',
        'Bete heute ein Gesätz des Rosenkranzes.',
        'Bleib fünf Minuten still in einer Kirche.',
        'Geh heute zur Messe, oder plan die nächste fest ein.',
        'Bete am Mittag den Engel des Herrn.',
        'Zünde in einer Kirche für jemanden eine Kerze an.'],
      ['Danke Gott am Abend für drei Dinge.',
        'Bete das Vaterunser langsam, Satz für Satz.',
        'Lies vor dem Schlafen einen Psalm.',
        'Schau mit Gott auf den Tag zurück: Was war gut, was nicht?',
        'Bete heute mit jemandem zusammen.',
        'Vertrau Gott vor dem Schlafen eine Sorge an.']
    ],
    warum: [
      ['Lies dein Warum. Stimmt es noch?',
        'Schreib in einem Satz auf, was dir heute wichtig ist.',
        'Denk an einen Menschen, für den du frei sein willst.',
        'Häng dein Warum dort auf, wo du es siehst.',
        'Sag dein Warum einmal laut.',
        'Nenne eine Sache, auf die du stolz bist.'],
      ['Sitz fünf Minuten still, ohne Handy.',
        'Geh einen Weg ganz in Stille.',
        'Such dir heute einen Moment nur zum Staunen.',
        'Setz dich zehn Minuten in die Natur.',
        'Schreib auf, wer du sein willst, wenn niemand zuschaut.',
        'Tu heute etwas, das zu deinem Warum passt.'],
      ['Schau am Abend zwei Minuten auf den Tag zurück.',
        'Schreib auf, worauf du in einem Jahr zurückschauen willst.',
        'Schreib auf, was dir heute Kraft gegeben hat.',
        'Schreib deinem späteren Ich drei Sätze.',
        'Zünde eine Kerze an und sei fünf Minuten still.',
        'Überleg, was du morgen loslassen willst.']
    ]
  };
  // Christlich, aber nicht katholisch: ohne Rosenkranz, Beichte, Messe und Schutzengel. Die Zahl ist der Platz in der Liste (0 bis 17).
  const CHRISTLICH = {
    2: 'Sag Gott heute ehrlich, was dich belastet.', 3: 'Lern einen Bibelvers auswendig.', 4: 'Bitte Gott am Morgen um Hilfe für heute.',
    6: 'Lies die Bibelstelle von heute. Sie steht unter «Heute».', 7: 'Lies ein Kapitel aus einem Evangelium.', 9: 'Geh zum nächsten Gottesdienst, oder plan ihn heute fest ein.',
    10: 'Halte am Mittag kurz inne und danke Gott.', 11: 'Hör ein Loblied, und achte auf den Text.'
  };
  // Ohne das Thema «90 Tage Freiheit» (Modus «glaube») gibt es keinen Plan für schwere Momente
  const NUR_KAMPF = { schutz: { 0: 'Überleg am Morgen: Was könnte dich heute vom Guten ablenken?', 1: 'Räum heute eine App weg, die dir nicht guttut.', 2: 'Leg das Handy für eine Stunde ausser Reichweite.' } };

  // Montag = 0; die Wochen zählen durch, damit an der gleichen Säule jede Woche ein anderer Schritt kommt
  const tagNr = d => Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2024, 0, 1)) / 864e5); // 1.1.2024 war ein Montag
  const mod = (a, n) => ((a % n) + n) % n;
  const saeuleFuer = (d, ausrichtung) => { const s = WOCHE[mod(tagNr(d), 7)]; return s === 'glaube' && ausrichtung === 'ohne' ? 'warum' : s; };
  // Säulen, aus denen man wählen kann: vier und das Fundament
  const auswahl = ausrichtung => ['schutz', 'verzicht', 'gewohnheiten', 'gemeinschaft', ausrichtung === 'ohne' ? 'warum' : 'glaube'];
  function schritte(s, o) {
    o = o || {};
    return SCHRITTE[s].flat().map((t, i) => (s === 'glaube' && o.ausrichtung === 'christlich' && CHRISTLICH[i]) || (o.modus === 'glaube' && NUR_KAMPF[s] && NUR_KAMPF[s][i]) || t);
  }
  // Vorschlag für den Tag: abwechselnd aus den drei Gruppen; der zweite Tag derselben Säule beginnt in der anderen Hälfte
  function vorschlag(d) {
    const n = tagNr(d), w = mod(Math.floor(n / 7), 18), k = mod(w + (WOCHE.indexOf(WOCHE[mod(n, 7)]) !== mod(n, 7) ? 10 : 0), 18);
    return (k % 3) * 6 + Math.floor(k / 3);
  }
  // o: { ausrichtung, modus }; wahl: was man für heute selbst gewählt hat, { s: Säule, i: Platz } oder { s, t: eigener Text }
  function fuerTag(d, o, wahl) {
    o = o || {};
    const gut = wahl && auswahl(o.ausrichtung).includes(wahl.s) && (typeof wahl.t === 'string' && wahl.t || (Number.isInteger(wahl.i) && wahl.i >= 0 && wahl.i < 18));
    const s = gut ? wahl.s : saeuleFuer(d, o.ausrichtung), i = gut ? (wahl.t ? -1 : wahl.i) : vorschlag(d);
    return { saeule: s, name: NAME[s], bild: BILD[s][0], ort: BILD[s][1], i, eigen: i < 0, schritt: i < 0 ? wahl.t : schritte(s, o)[i] };
  }
  // «90 Tage Freiheit»: jede der 13 Wochen steht unter einer Säule und hat einen Schritt für die ganze Woche. Die Tage selbst
  // (inhalte/90-tage) bleiben, wie sie sind. In dieser Zeit ist die Übung des Tages der Schritt auf der Startseite.
  const WEG = [
    ['schutz', 'Das Handy schläft nicht in deinem Zimmer.'],
    ['glaube', 'Steh nach einem Fall noch am selben Tag auf und bitte um Vergebung.', 'Steh nach einem Fall noch am selben Tag wieder auf.'],
    ['gemeinschaft', 'Führ das erste ganz ehrliche Gespräch.'],
    ['verzicht', 'Lass eine App los, die du oft ohne Grund öffnest.'],
    ['schutz', 'Meide den Ort oder die Stunde, wo es meist beginnt.'],
    ['gewohnheiten', 'Üb etwas Gutes ein für die Stunde, die sonst leer ist.'],
    ['schutz', 'Sag jeden Morgen deinen Gegen-Satz.'],
    ['gewohnheiten', 'Atme dreimal am Tag ruhig, auch wenn nichts ist.'],
    ['glaube', 'Halte eine feste Gebetszeit, noch vor dem Handy.', 'Halte eine feste stille Zeit, noch vor dem Handy.'],
    ['gemeinschaft', 'Sag drei Menschen etwas Gutes.'],
    ['gewohnheiten', 'Tu jeden Tag etwas mit den Händen.'],
    ['verzicht', 'Lass die Lockerung, die dich gerade lockt.'],
    ['haus', 'Mach einem anderen Menschen Mut.']
  ];
  function weg(n, ausrichtung) {
    const woche = Math.floor((n - 1) / 7) + 1, w = n <= 90 && WEG[woche - 1]; if (!w) return null;
    const ohne = ausrichtung === 'ohne', b = BILD[w[0] === 'haus' || w[0] === 'glaube' ? (ohne ? 'warum' : 'glaube') : w[0]];
    return { woche, name: w[0] === 'haus' ? 'Das ganze Haus' : NAME[w[0] === 'glaube' && ohne ? 'warum' : w[0]], schritt: ohne && w[2] || w[1], bild: b[0], ort: b[1] };
  }
  // Bild je Kurs, für die Kurskarten (programm.js) und die Kachel «Mein Kurs» auf der Startseite
  const KURSBILD = { erstehilfe: 'himmel-baum-am-weg-bei-sonnenaufgang', frauen: 'blumen-kirschbluete', reinheit: 'berge-schneeberge-bei-sonnenaufgang' };
  const kursBild = p => KURSBILD[p.id] || (p.saison ? 'kirche-adventskranz' : 'himmel-sonnenaufgang');
  const lib = { kursBild, weg, NAME, BILD, WOCHE, GRUPPE, SCHRITTE, saeuleFuer, auswahl, schritte, fuerTag };
  if (typeof window !== 'undefined') window.lumenSaeulen = lib;
  if (typeof module !== 'undefined') module.exports = lib;
})();
