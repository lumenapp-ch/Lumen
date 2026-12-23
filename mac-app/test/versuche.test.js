// Notfall-Pause von selbst: was zählt, was nie zählt, wann Vorwarnung und Pause kommen (lib/versuche.js). Start: node test/versuche.test.js
const assert = require('assert');
const V = require('../lib/versuche');
const alle = (l, p) => assert.deepStrictEqual(l.filter(q => V.suche(q) !== p).map(q => q + ' = ' + V.suche(q)), [], 'soll ' + p + ' zählen');
alle(['porno', 'Porn', 'pornos gratis', 'p0rn', 'pornhub', 'sexvideos', 'sex film', 'xxx', 'xxx videos', 'hentai', 'nacktbilder', 'bilder nackte frauen', 'nude pics', 'naked girls', 'film porno gratuit', 'video porno', 'vidéo de sexe', 'femme nue', 'femmes nues', 'donne nude', 'video di sesso'], 1);
alle(['nackt', 'nackte frauen', 'nackte Frau', 'sexy', 'sexy girls', 'erotik', 'erotische geschichten', 'filme ab 18', 'Film ab 18', '18+ movies', 'movies for adults', 'fsk 18 filme', 'heisse filme', 'heiße videos', 'hot girls', 'sexszenen', 'sex scene', 'game of thrones sexszenen', 'nu', 'nue', 'films interdits aux moins de 18 ans', 'film pour adultes', 'scène de sexe', 'nudo', 'nuda', 'film vietati ai minori', 'film per adulti', 'scene di sesso', 'érotique', 'erotico', 'naked', 'topless'], .5);
alle(['nackte wahrheit', 'die nackte Wahrheit film', 'nacktschnecke', 'nacktschnecken im garten', 'nacktmull', 'nackte zahlen', 'die nackte kanone', 'mit nacktem auge', 'naked truth', 'naked eye', 'naked bike yamaha', 'mise à nu', 'pieds nus', "à l'oeil nu", 'nue-propriété', 'a occhio nudo', 'nuda proprietà', 'a piedi nudi',
  'fsk 18 bedeutung', 'was heisst fsk 18', 'filme ab 12', 'filme ab 16', 'filme 2018', 'michelangelo david nackt', 'aktmalerei nackt', 'venus von milo nackt', 'nude painting', 'nude lippenstift', 'nude lipstick', 'nude nails', 'nackt gemälde', 'nu bleu matisse tableau',
  'pornosucht', 'pornosucht hilfe', 'von pornos loskommen', 'porno aufhören', 'porn addiction', 'quit porn', 'how to stop watching porn', 'pornos blockieren', 'pornografie gesetz schweiz', 'porno auswirkungen gehirn', "arrêter le porno", 'smettere con il porno', 'dipendenza dal porno',
  'essex', 'sussex', 'sextant', 'sextett', 'unisex', 'xxxlutz', 'xxxl', 'salopette', 'pronomen', 'sexe du chaton', 'wetter bern', 'mond', 'brust schmerzen', 'krebs vorsorge', 'nurse', 'nudeln rezept', 'nudelsalat', 'nougat', 'nuance', 'sexta feira', 'sex and gender definition', 'serie 18 folgen', 'video 180 grad', 'filme erwachsen werden', 'bikini', 'badeanzug'], 0);
for (const h of ['pornhub.com', 'www.xvideos.com', 'de.xhamster.com', 'xhamster3.com', 'onlyfans.com', 'gratisporno.ch', 'irgendwas.xxx']) assert.strictEqual(V.seite(h), 1, h);
for (const h of ['google.com', 'pornosucht-hilfe.ch', 'pornfree.org', 'fightthenewdrug.org', 'nofap.com', 'xxxlutz.ch', 'essex.ac.uk', 'nau.ch', 'safersurfing.org', 'quitporn.com']) assert.strictEqual(V.seite(h), 0, h);
// Beispiel der Person: nackt, Filme ab 18, porno → Vorwarnung
let z = V.zaehler([]), t = 1e12; const min = 60000;
const such = q => z.versuch(q, V.suche(q), t);
assert.strictEqual(such('nackt'), ''); t += 5000; assert.strictEqual(such('filme ab 18'), ''); t += 5000; assert.strictEqual(such('porno'), 'warnung');
t += 5000; assert.strictEqual(such('porno'), null, 'gleiche Suche innert einer Minute zählt nicht'); assert.strictEqual(such('Nackt '), null, 'gleiche Richtung zählt im Fenster nur einmal');
t += 2 * min; assert.strictEqual(such('porno'), 'pause');
z.leeren(); assert.strictEqual(z.stufe(t), '');
// Drei über mehr als 15 Minuten verteilt: keine Pause
z = V.zaehler([]); t = 2e12;
assert.strictEqual(such('porno'), ''); t += 8 * min; assert.strictEqual(such('xxx'), 'warnung'); t += 8 * min; assert.strictEqual(such('hentai'), 'warnung');
// Nur Richtung: sechs verschiedene
z = V.zaehler([]); const erg = ['nackt', 'sexy', 'erotik', 'heisse filme', 'filme ab 18', 'sexszenen'].map(q => { t += min; return such(q); });
assert.deepStrictEqual(erg, ['', '', '', 'warnung', 'warnung', 'pause']);
// Harmloses zählt nie; nach einem Neustart zählt die gespeicherte Liste weiter, sie enthält nur Zeit und Punkte
z = V.zaehler([]); for (let i = 0; i < 20; i++) assert.strictEqual(such('nackte wahrheit ' + i), null);
such('porno'); t += min; such('xxx'); const gespeichert = JSON.parse(JSON.stringify(z.liste(t)));
assert.deepStrictEqual(Object.keys(gespeichert[0]).sort(), ['p', 't']);
z = V.zaehler(gespeichert); t += min; assert.strictEqual(such('hentai'), 'pause');
console.log('Versuche: alles in Ordnung');
