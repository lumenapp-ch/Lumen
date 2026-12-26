// Nimmt harmlose Adressen aus den Sperrlisten (26.12.). Die übernommenen Listen enthalten einige Irrtümer: Hilfsangebote, Behörden,
// Schulen, Kinderseiten, Nachrichten, technische Adressen. Nach jeder neuen Fassung der Listen laufen lassen:
//   node mac-app/build/listen-bereinigen.js      (test/filter-harmlos-test.js prüft es)
// Bereinigt Mac und Windows (data/) und iPhone (WebEigen/). Hier steht nur, was sicher harmlos ist. Text- und Bildprüfung laufen dort trotzdem.
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const HARMLOS = `
gmpg.org kinopoisk.ru yandex.by startpagina.nl extremetracking.com extreme-dm.com rtalabel.org findicons.com foliovision.com hwcdn.net indiegamemag.com
gaziantepkultur.com aquoid.com veygo.com dieoff.org okwoodturners.net netlaputa.ne.jp sellics.com
na.org teenshealth.org maggies.org revengepornhelpline.org.uk helpline.org.br exit-deutschland.de blockerx.net kahfguard.com brainbuddyapp.com nakedbiblepodcast.com
peersagainsttobacco.org internetsegura.br benefitscheckup.org ehealthmd.com minded.org.uk unicef.pt bgcottawa.org
eesti.ee poland.pl polska.pl instytutpolski.pl praha6.cz limis.lt meteo.lv meteonovosti.ru unex.es ohiochristian.edu metrostate.edu handong.edu
nickjr.com nick.co.uk noggin.com americangirl.com bubbleshooter.net recipegirl.com amateurgourmet.com
canvas.be breakingnews.ie dailyedge.ie independent.com.mt cambodiadaily.com ticinonews.ch fox46.com surfermag.com caledonenterprise.com insideottawavalley.com
computerworld.dk elperiodico.com.gt wnycstudios.org onthisday.com greatamericaneclipse.com furnituretoday.com
camscanner.com fasthosts.co.uk 101domain.com adcell.de aukro.cz yes24.com hmv.co.jp book.fr crossiety.app desingel.be nia.or.kr freetour.com parkeren-amsterdam.com
starcontrol.com ankama.com design-seeds.com visitvirginiabeach.com republicoftea.com levity.com bigassfans.com heritagesciencejournal.com yurikamome.co.jp
de-academic.com en-academic.com universalmusic.fr shoepalace.com letssingit.com norwex.com libreriaucr.com charivari.de petitpalace.com jmac.co.jp
jackwhiteiii.com davidbowie.com queenonline.com justintimberlake.com nathancummings.org toonopedia.com taxi-link.com abingdonartsdepot.org athleticsreg.ca
asiatischehornisse.ch frelonasiatique.ch grutli.ch remax.ch trashhero.ch riehener-jahrbuch.ch regionyonsport.ch seilsport.ch physitrack.ch microscooter.ch
leerdammer.ch intersport-flo.ch lawandwomen.ch bateau-ecole-globe.ch flickr.ifi.ch musenalp.ch carnaval-de-broc.ch carzaniga-ueker.ch kellertheater-lindenhof.ch
refinery29.com virginradio.fr blogs.icrc.org icrc.org loveshack.org
`.trim().split(/\s+/);
module.exports = { HARMLOS };
if (require.main !== module) return;
const weg = new Set(HARMLOS), wurzel = path.join(__dirname, '../..');
const sauber = text => text.split('\n').filter(z => !weg.has(z.trim())).join('\n');
for (const f of ['mac-app/data/domains.txt', 'mac-app/data/domains_extended.txt', 'iphone-app/WebEigen/domains.txt']) {
  const p = path.join(wurzel, f), alt = fs.readFileSync(p, 'utf8'), neu = sauber(alt);
  if (neu !== alt) fs.writeFileSync(p, neu);
  console.log(f, alt.split('\n').length - neu.split('\n').length, 'Adressen entfernt');
}
// iPhone: dieselbe erweiterte Liste, roh gepackt (NSData.decompressed(using: .zlib) erwartet Deflate ohne Kopf)
const p = path.join(wurzel, 'iphone-app/WebEigen/domains_extended.deflate'), alt = zlib.inflateRawSync(fs.readFileSync(p)).toString(), neu = sauber(alt);
if (neu !== alt) fs.writeFileSync(p, zlib.deflateRawSync(Buffer.from(neu), { level: 9 }));
console.log('iphone-app/WebEigen/domains_extended.deflate', alt.split('\n').length - neu.split('\n').length, 'Adressen entfernt');

// iPhone: die Regeln für eingebettete Inhalte und die für Safari entstehen aus derselben Liste. Nach einer Änderung in BrowserModel.updateRules
// die Nummer der Kennung «lumen-sperrliste-…» erhöhen, sonst nimmt das iPhone die früher übersetzte Liste.
const regeln = JSON.stringify(fs.readFileSync(path.join(wurzel, 'mac-app/data/domains.txt'), 'utf8').split('\n').map(z => z.trim()).filter(Boolean)
  .map(d => ({ trigger: { 'url-filter': '^https?://([a-z0-9.-]+\\.)?' + d.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[:/]' }, action: { type: 'block' } })));
for (const f of ['iphone-app/WebEigen/sperrliste.json', 'iphone-app/LumenSperrliste/blockerList.json']) {
  const p = path.join(wurzel, f); if (fs.readFileSync(p, 'utf8') !== regeln) fs.writeFileSync(p, regeln);
}
