// Texte von «Meine Routinen» (routinen.html). Jede Sprache hat ihre eigene Datei: routinen-texte.en.js, .fr.js, .it.js mit gleichem Aufbau.
// Jede Zahl aus den Studien ist an der Quelle nachgelesen. Keine davon prüft Routinen direkt gegen Pornografie, darum bleibt der Satz «grenze» stehen.
// ohne: anderer Text für «ohne Glauben». glaube: anderer Text für «Sicher surfen und im Glauben wachsen» (ohne Pornografie und Kampf).
window.LUMEN_ROUTINEN = {
  w: {
    titel: 'Meine Routinen', lead: 'Eine Routine gibt dem Morgen eine Richtung und trägt dich am Abend, wenn du müde bist. Entschieden hast du schon vorher.',
    womit: 'Womit fängst du an?', eine: 'Eine genügt für den Anfang.',
    noch: 'Noch eine?', nochText: 'Lass die erste ruhig ein paar Wochen einwachsen. Du kannst jederzeit eine weitere dazunehmen.',
    ruht: 'Ruht. Lumen zeigt dir dazu nichts und schickt keine Mitteilung.', aendern: 'Ändern', kleinstes: 'Heute nur das Kleinste', alle: 'Doch alle Schritte',
    mitteilungen: 'Mitteilungen und Zeiten', hilft: 'Warum das hilft', warum: 'Warum uns Routinen so wichtig sind', zurueck: 'Zurück',
    beispiele: 'Beispiele zum Übernehmen', beispieleText: 'Tippe eines an und ändere, was nicht passt.',
    beginnt: 'Womit beginnt sie?', beginntText: 'Etwas, das du sowieso jeden Tag tust. Daran hängst du deine Routine.', eigenerMoment: 'Oder ein eigener Moment', nehmen: 'Übernehmen',
    dann: 'Was kommt dann?', dannText: 'Wähle einen bis drei Schritte, in der Reihenfolge, die du willst.', voll: 'Drei genügen. Tippe einen an, um ihn wegzunehmen.', ersterSchritt: 'Hier steht dein erster Schritt',
    eigener: 'Oder etwas Eigenes', dazu: 'Hinzufügen', schwer: 'Und an schweren Tagen?', schwerText: 'Dann genügt dieser eine Schritt. So reisst der Faden nicht ab.',
    beginnen: 'So beginne ich', sichern: 'Sichern', weg: 'Diese Routine entfernen'
  },
  zeiten: {
    morgen: { n: 'Morgen', w: 'Der erste Griff gibt dem Tag die Richtung.', fertig: 'Geschafft. Der Tag kann kommen.', passt: 'Passt zu dir: Am Morgen war es für dich oft schwer.',
      a: ['Nach dem Aufstehen', 'Nach dem Zähneputzen', 'Nach dem ersten Kaffee'],
      s: [{ t: 'Ein Glas Wasser trinken', w: 'Leicht zu tun, auch wenn du noch halb schläfst.' }, { t: 'Ein kurzes Morgengebet', w: 'Noch vor dem Handy, zwei Minuten genügen.', ohne: ['Zwei Minuten still sein', 'Noch vor dem Handy, am offenen Fenster.'] }, { t: 'Zehn Minuten hinausgehen', w: 'Licht und Bewegung machen wach.' }, { t: 'Bett machen', w: 'Eine Sache ist schon erledigt.' }, { t: 'Vorausschauen: Wann wird es heute eng?', w: 'Dann überrascht dich der schwere Moment weniger.' }],
      bsp: [['Wenig Zeit', [0, 1]], ['Mit Bewegung', [3, 2, 4]]],
      t: 'Der Morgen gibt die Richtung', x: 'Wer im Bett zu scrollen beginnt, lässt andere entscheiden, womit der Kopf sich füllt. Zehn Minuten ohne Bildschirm genügen, und der Tag beginnt mit dir. Laut Studien setzen sich neue Gewohnheiten am Morgen auch besser fest.',
      zb: 'Zum Beispiel: Aufstehen, Wasser trinken, kurz beten, hinausgehen.', zbOhne: 'Zum Beispiel: Aufstehen, Wasser trinken, kurz still sein, hinausgehen.' },
    heim: { n: 'Heimkommen', w: 'Die Anspannung fällt ab, und die Hand greift zum Handy.', fertig: 'Geschafft. Jetzt bist du wirklich da.', passt: 'Passt zu dir: In dieser Zeit war es für dich oft schwer.',
      a: ['Wenn die Tür zu ist', 'Nach dem Schuheausziehen', 'Nach dem Umziehen'],
      s: [{ t: 'Handy an seinen Platz im Gang legen', w: 'Was nicht in der Hand liegt, lockt weniger.' }, { t: 'Umziehen und etwas trinken', w: 'Der Arbeitstag ist vorbei.' }, { t: 'Etwas mit den Händen tun', w: 'Kochen, aufräumen oder musizieren füllt die leere Stunde.' }, { t: 'Mit jemandem reden', w: 'Ein Anruf genügt.' }],
      bsp: [['Ich wohne allein', [0, 2, 3]], ['Langer Arbeitstag', [0, 1]]],
      t: 'Das Heimkommen wird unterschätzt', x: 'Die Tür fällt zu, die Anspannung fällt ab, und niemand schaut zu. Genau dann greift die Hand zum Handy. Ein fester Ablauf bringt dich wirklich nach Hause, bevor die leere Stunde beginnt.',
      zb: 'Zum Beispiel: Handy an seinen Platz legen, umziehen, etwas trinken, kochen.', zbOhne: 'Zum Beispiel: Handy an seinen Platz legen, umziehen, etwas trinken, kochen.' },
    abend: { n: 'Abend', w: 'Müde und allein fällt es vielen am schwersten.', fertig: 'Geschafft. Schlaf gut.', passt: 'Passt zu dir: Abends war es für dich oft schwer.',
      a: ['Nach dem Abwasch', 'Nach dem Zähneputzen', 'Nach den Nachrichten'],
      s: [{ t: 'Handy im Gang laden', w: 'So liegt es in der Nacht nicht neben dir.' }, { t: 'Zwei Sätze ins Tagebuch', w: 'Was war gut, was war schwer?' }, { t: 'Ein kurzes Abendgebet', w: 'Den Tag in gute Hände legen.', ohne: ['Eine stille Minute', 'Den Tag in Ruhe loslassen.'] }, { t: 'Kleider für morgen bereitlegen', w: 'Der Morgen beginnt leichter.' }, { t: 'Ein paar Seiten lesen', w: 'Ein Buch hört von selbst auf, ein Feed nicht.' }],
      bsp: [['Ruhig einschlafen', [0, 2, 4]], ['Den Tag abschliessen', [0, 1, 3]]],
      t: 'Der Abend schützt die Nacht', x: 'Du bist müde, vielleicht allein, und für viele ist das die schwerste Zeit. Darum entscheidest du nicht erst um elf Uhr. Was dich in der Nacht lockt, liegt dann schon im Gang.',
      zb: 'Zum Beispiel: Handy im Gang laden, zwei Sätze schreiben, beten, Licht aus.', zbOhne: 'Zum Beispiel: Handy im Gang laden, zwei Sätze schreiben, eine stille Minute, Licht aus.' }
  },
  gruende: [
    { t: 'Der Kampf wird leichter', x: 'Kämpfen musst du trotzdem, aber du musst nicht jeden Tag neu entscheiden.', glaube: ['Du entscheidest nur einmal', 'Danach musst du nicht jeden Tag neu überlegen, womit du beginnst.'] },
    { t: 'Dein Kopf lernt mit', x: 'Was du oft am gleichen Ort tust, läuft mit der Zeit fast von selbst. Auch das Gute.' },
    { t: 'Klein genügt', x: 'Drei Schritte sind genug. Ein ausgelassener Tag wirft dich kaum zurück.' }
  ],
  warum: {
    muede: ['Von früh bis spät trägt dich deine Routine', 'Was am Morgen gut beginnt, hilft dir oft durch den ganzen Tag. Du startest mit etwas, das du selbst gewählt hast, bevor Nachrichten und fremde Wünsche kommen.', 'Auch der Abend wird leichter. Dann bist du müde, vielleicht allein, und jede Entscheidung kostet Kraft. Darum scheitern gute Vorsätze oft genau dann, wenn du sie am meisten brauchst.', 'Eine Routine hilft dir an dieser Stelle. Du hast schon entschieden, als es dir gut ging. Am Abend musst du nur noch den nächsten kleinen Schritt tun.'],
    verzicht: ['Verzicht macht Platz, eine Routine füllt ihn', 'Wenn du etwas weglässt, wird Zeit frei. Das ist schön, aber am Anfang auch leer, und in diese Lücke kommt das Alte gern zurück. Darum gehören Verzicht und Gewohnheiten in Lumen zusammen. An den Platz, der frei wird, legst du etwas Gutes.'],
    kreis: { t: 'So entsteht eine Gewohnheit', x: 'Etwas löst sie aus, du tust etwas, und es bringt dir etwas. Den Auslöser kannst du oft nicht verhindern. Aber du kannst einüben, was danach kommt.',
      teile: ['Auslöser', 'Was du tust', 'Was es dir bringt'],
      alt: { n: 'Eine alte Gewohnheit', l: ['Müde und allein im Bett', 'Das Handy in die Hand nehmen', 'Kurz abgelenkt, danach leer'], x: 'Der Auslöser ist die Müdigkeit. Das Handy verspricht Ruhe, aber es nimmt dir den Schlaf. Und jedes Mal wird der Weg dorthin kürzer.' },
      neu: { n: 'Eine neue Routine', l: ['Der Abwasch ist fertig', 'Das Handy im Gang laden, zwei Sätze schreiben', 'Der Tag ist zu Ende, und du schläfst ein'], x: 'Der Auslöser ist etwas, das sowieso jeden Abend geschieht. Du musst also nicht daran denken. Und jedes Mal wird auch dieser Weg kürzer.' } },
    dreiT: 'Drei Zeiten, die deinen Tag entscheiden',
    forschung: { t: 'Was die Forschung dazu sagt', x: 'Wir verlassen uns nicht nur auf unser Gefühl. Neun Arbeiten stützen, was viele aus dem eigenen Alltag kennen.', glaube: 'Wir verlassen uns nicht nur auf unser Gefühl. Sieben Arbeiten stützen, was viele aus dem eigenen Alltag kennen.',
      luecken: 'Struktur lässt weniger Lücken', tragen: 'Gewohnheiten tragen',
      grenze: 'Die meisten dieser Arbeiten zeigen Zusammenhänge und beweisen keine Ursache. Eine Studie, die Routinen direkt gegen Pornografie prüft, haben wir nicht gefunden. Eine Routine ersetzt keine Beratung oder Therapie.', grenzeGlaube: 'Die meisten dieser Arbeiten zeigen Zusammenhänge und beweisen keine Ursache. Eine Routine ersetzt keine Beratung oder Therapie.' },
    erwarten: { t: 'Was du erwarten darfst', l: [
      ['In den ersten Tagen', 'Es fühlt sich ungewohnt an, und du musst noch daran denken. Das ist normal. Mach die Schritte so klein, dass du sie auch müde schaffst.'],
      ['Nach einigen Wochen', 'Der Anfang geht leichter, weil der Auslöser dich erinnert. Jetzt lohnt es sich, dranzubleiben und noch nichts Neues dazuzunehmen.'],
      ['Nach rund zwei Monaten', 'Bei vielen läuft es nun fast von selbst. Bei manchen geht es viel schneller, bei anderen dauert es fast ein Jahr. Beides ist in Ordnung.'],
      ['Wenn du einen Tag auslässt', 'Ein einzelner Tag ändert kaum etwas. Mach am nächsten Tag einfach den kleinsten Schritt. Wer hinfällt, fängt nicht wieder bei null an.']] },
    leichter: { t: 'Womit es leichter geht', l: [
      ['Häng sie an etwas, das schon da ist', 'Nach dem Zähneputzen, nach dem Abwasch, wenn die Tür zu ist. So brauchst du keinen Wecker und keinen guten Tag.'],
      ['Fang kleiner an, als du möchtest', 'Höchstens drei Schritte. Was du auch an einem schlechten Tag schaffst, bleibt.'],
      ['Mach es dir bequem', 'Leg das Ladekabel in den Gang und das Buch aufs Kissen. Was bereitliegt, tust du eher.'],
      ['Erzähl jemandem davon', 'Deine Vertrauensperson darf wissen, was du einübst, und nachfragen. Du entscheidest, was du erzählst. Lumen schickt ihr nichts dazu.']] },
    anders: { t: 'Und wenn dein Tag anders ist?', l: [
      ['Schichtarbeit', 'Die Uhrzeit ist nicht wichtig, die Reihenfolge schon: heimkommen, herunterfahren, Handy weg, schlafen.'],
      ['Wochenende und Ferien', 'Gerade freie Tage werden leicht lang. Behalte wenigstens den ersten und den letzten Schritt.'],
      ['Unterwegs', 'Im Hotelzimmer fehlt der gewohnte Ort. Leg vorher fest, wo dort das Handy liegt, und ruf am Abend jemanden an.']] },
    glaube: ['Auch der Glaube lebt davon', 'Christen beten seit jeher zu festen Zeiten, am Morgen und am Abend. Das nimmt dem Gebet nichts weg. Es sorgt dafür, dass es auch an den Tagen geschieht, an denen du nichts spürst.'],
    dauerQuelle: 'Zur Dauer und zu ausgelassenen Tagen: Singh und andere, 2024, und Lally und andere, 2010.', los: 'Jetzt eine Routine einrichten'
  },
  // z = Zahl, t = Aussage, x = Erklärung, q = Quelle; die Adressen stehen in routinen.js
  luecken: {
    fernandez: { z: '104 Tagebücher', t: 'Leere Stunden sind schwere Stunden', x: 'Forscher lasen die Tagebücher von Männern, die mit Pornografie aufhören wollten. Einer schrieb, im Bett zu liegen und nichts zu tun zu haben, sei ein starker Auslöser. Um dranzubleiben, setzten sie zum Beispiel auf Bewegung, Freunde, Beschäftigung und geregelten Schlaf.', q: 'Fernandez und andere, 2021' },
    bothe: { z: '2646 Personen', t: 'Langeweile zieht hin', x: 'Langeweile vertreiben gehört zu den Gründen, warum Menschen Pornografie schauen. Wer es deswegen tut, schaut eher öfter und hat eher Mühe, es im Griff zu behalten.', q: 'Bőthe und andere, 2021' },
    kowalczyk: { z: '108 Personen', t: 'Ungeplante Zeit macht es schwerer', x: 'In einer Studie mit Menschen, die von Opioiden loskommen wollten, hielt in der Gruppe ohne Zusatzmittel weniger lang durch, wer viel ungeplante Zeit hatte. Mit Arbeit oder Betreuungsaufgaben ging es länger gut.', q: 'Kowalczyk und andere, 2017' },
    bmc: { z: '910 503 Personen', t: 'Ein geregelter Tag tut gut', x: 'Eine Auswertung aus 32 Ländern zeigt: Wo der gewohnte Tagesablauf durcheinandergeriet, waren Niedergeschlagenheit und Angst etwas häufiger.', q: 'BMC Medicine, 2024' }
  },
  tragen: {
    wood: { z: '35 bis 43 %', t: 'Ein grosser Teil des Tages läuft aus Gewohnheit', x: 'So viel von dem, was Studierende Stunde für Stunde aufschrieben, taten sie fast täglich und meist am gleichen Ort. Was du einübst, prägt also einen grossen Teil deines Tages.', q: 'Wood, Quinn und Kashy, 2002' },
    neal: { z: '5 Studien', t: 'Gewohnheiten halten, wenn die Kraft fehlt', x: 'In strengen Prüfungswochen taten Studierende noch öfter, was sie fest gewohnt waren. Das galt für gute und für schlechte Gewohnheiten. Darum lohnt es sich, die guten vorher einzuüben.', q: 'Neal, Wood und Drolet, 2013' },
    gollwitzer: { z: '94 Tests', t: 'Ein fester Moment hilft', x: 'Wer im Voraus festlegt, wann, wo und wie er etwas tut, erreicht sein Ziel eher. Der Unterschied war mittel bis gross. Genau so ist eine Routine in Lumen gebaut: «Nach dem Abwasch lade ich das Handy im Gang.»', q: 'Gollwitzer und Sheeran, 2006' },
    galla: { z: '2274 Personen', t: 'Selbstbeherrschung hat viel mit Gewohnheit zu tun', x: 'Wer sich gut beherrschen kann, hat oft auch gute Gewohnheiten und muss sich weniger zwingen. Die sechs Studien zeigen einen Zusammenhang. Was davon die Ursache ist, beweisen sie nicht.', q: 'Galla und Duckworth, 2015' },
    singh: { z: 'Rund 2 Monate', t: 'So lange dauert es bei vielen', x: 'In einer Auswertung von 20 Studien lag die mittlere Dauer bei 59 bis 66 Tagen, einzelne brauchten 4 oder 335. Am Morgen und selbst gewählt wurden Gewohnheiten meist stärker.', q: 'Singh und andere, 2024' }
  }
};
