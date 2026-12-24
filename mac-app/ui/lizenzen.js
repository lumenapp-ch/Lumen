// Seite «Lizenzen und Quellen»: woher Inhalte, Daten und Programmteile kommen (Prüfung vom 21.12.2026).
// Die Liste der Programmteile erzeugt build/lizenzen.mjs (ui/lizenzen-daten.js), den Rest pflegt diese Datei.
const $ = id => document.getElementById(id);
const IOS = !!window.lumenIOS;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const oeffne = u => { if (window.lumen && window.lumen.ui) window.lumen.ui('openLink', u); };
const LIZ = {
  'CC BY-SA 3.0': 'https://creativecommons.org/licenses/by-sa/3.0/deed.de',
  'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/deed.de',
  'CC BY 4.0': 'https://creativecommons.org/licenses/by/4.0/deed.de',
  'CC0': 'https://creativecommons.org/publicdomain/zero/1.0/deed.de',
  'ODbL': 'https://opendatacommons.org/licenses/odbl/',
  'GFDL': 'https://www.gnu.org/licenses/fdl-1.3.html',
  'OFL': 'https://openfontlicense.org',
  'MIT': 'https://opensource.org/license/mit',
  'Apache-2.0': 'https://www.apache.org/licenses/LICENSE-2.0',
  'Unlicense': 'https://unlicense.org',
  'GPL-3.0': 'https://www.gnu.org/licenses/gpl-3.0.html',
  'MPL-2.0': 'https://www.mozilla.org/MPL/2.0/',
  'Pexels-Lizenz': 'https://www.pexels.com/de-de/lizenz/',
  'Unsplash-Lizenz': 'https://unsplash.com/license'
};
// Eintrag: Titel, Beschreibung, [Lizenz-Schlüssel oder freier Text], [Link-Text, Adresse]
function zeile(box, titel, text, lizenzen, quelle) {
  const z = el('div', 'z'); z.append(el('b', '', titel));
  if (text) z.append(el('p', '', text));
  const l = el('div', 'l');
  for (const [i, x] of (lizenzen || []).entries()) {
    if (i) l.append(document.createTextNode(' · '));
    if (LIZ[x]) { const a = el('a', 'link', x); a.onclick = () => oeffne(LIZ[x]); l.append(a); } else l.append(document.createTextNode(x));
  }
  if (quelle) { if (l.childNodes.length) l.append(document.createTextNode(' · ')); const a = el('a', 'link', quelle[0]); a.onclick = () => oeffne(quelle[1]); l.append(a); }
  if (l.childNodes.length) z.append(l);
  box.append(z);
}

// ---------- Texte ----------
{
  const b = $('texte');
  zeile(b, 'Bibel (Deutsch)', 'Übersetzung aus der Vulgata von Joseph Franz von Allioli, Ausgabe von Augustin Arndt (1914).', ['gemeinfrei']);
  zeile(b, 'Bibel (Französisch, Italienisch, Englisch)', 'Crampon (Ausgabe 1923), Martini (1781), Douay-Rheims (Ausgabe Challoner, 1752).', ['gemeinfrei'], ['Textquelle: latinprayer.org', 'https://latinprayer.org']);
  zeile(b, 'Tageslesungen', 'Leseordnung (nur die Bibelstellen) nach dem Werkzeug catholic-readings-api; der Text kommt aus der eingebauten Bibel.', ['MIT']);
  zeile(b, 'Gebete', 'Überlieferte kirchliche Gebete in den üblichen Fassungen; Morgen-, Abend- und Tischgebet überliefert oder für Lumen geschrieben.', []);
  zeile(b, 'Heilige, Patrone, Kurs, Wege und Impulse', 'Für Lumen geschrieben. Bibelworte aus der Allioli-Bibel, kurze überlieferte Worte der Heiligen mit Angabe.', ['© Lumen App']);
  zeile(b, 'Anlaufstellen und Beichte-Verzeichnis', 'Angaben von den Websites der Stellen, Gemeinschaften und Bistümer (mit Prüfdatum). Ortskoordinaten teils aus OpenStreetMap.', ['ODbL'], ['© OpenStreetMap-Mitwirkende', 'https://www.openstreetmap.org/copyright']);
}

// ---------- Bilder (aus bilder.js: alles ausser Pexels einzeln, Pexels zusammengefasst) ----------
{
  const b = $('bilder'), B = window.LUMEN_BILDER || {};
  const alle = Object.values(B), pexels = alle.filter(x => /Pexels/.test(x.quelle || ''));
  zeile(b, `${pexels.length} Fotos von Pexels`, 'Frei nutzbar nach der Pexels-Lizenz. Fotografin oder Fotograf steht bei jedem Bild unter Darstellung › Hintergrund.', ['Pexels-Lizenz']);
  zeile(b, 'Bilder der Festtagsgrüsse', 'Fotos von Pexels: Georg Manfred Heinlein (Advent, bearbeitet), Frank Cone (Neujahr) und Chen Te (Pfingsten). Fotos von Unsplash: ian borg (Weihnachten, bearbeitet) und Pisit Heng (Ostern).', ['Pexels-Lizenz', 'Unsplash-Lizenz']);
  for (const x of alle.filter(x => !/Pexels/.test(x.quelle || ''))) {
    const q = x.quelle || '';
    const liz = (q.match(/CC BY-SA [34]\.0|CC0/) || [])[0];
    const extra = /GFDL/.test(q) ? ['GFDL'] : [];
    const by = liz && /BY-SA/.test(liz);
    zeile(b, x.titel, q.replace(/,?\s*(CC BY-SA [34]\.0( \/ GFDL)?|CC0 \(gemeinfrei\)|CC0|gemeinfrei)$/, '').replace(/^Gemälde gemeinfrei \(Museumsaufnahme, Public Domain\)$/, 'Museumsaufnahme eines Gemäldes') + (by ? ' (für Lumen verkleinert und zugeschnitten)' : ''),
      liz ? [liz, ...extra] : ['gemeinfrei']);
  }
}

// ---------- Symbole ----------
{
  const b = $('bilder');
  zeile(b, 'Symbole der Werkzeuge', 'Viele weisse Zeichen stammen aus Phosphor Icons, © Phosphor Icons. Farben und übrige Symbole: Lumen.', ['MIT']);
  const d = el('details'), s = el('summary'); s.append(el('span', 'n', 'Lizenztext der Symbole (MIT)')); d.append(s);
  d.addEventListener('toggle', async () => {
    if (!d.open || d.querySelector('pre')) return;
    try { const t = await (await fetch('fonts/MIT-phosphor.txt')).text(); d.append(el('pre', 'notranslate', t)); } catch {}
  });
  b.append(d);
}

// ---------- Schriften ----------
{
  const b = $('schriften');
  zeile(b, 'Lumen Schrift und Source Sans 3', 'Lumen Schrift beruht auf Vollkorn, © The Vollkorn Project Authors, für Lumen verändert. Source Sans 3: © Adobe. SIL Open Font License 1.1.', ['OFL']);
  const d = el('details'), s = el('summary'); s.append(el('span', 'n', 'Lizenztext der Schriften (OFL)')); d.append(s);
  d.addEventListener('toggle', async () => {
    if (!d.open || d.querySelector('pre')) return;
    try { const t = await (await fetch('fonts/OFL.txt')).text(); d.append(el('pre', 'notranslate', t)); } catch {}
  });
  b.append(d);
}

// ---------- Karten und Daten ----------
{
  const b = $('daten');
  zeile(b, 'Karten, Ortssuche und Routen', 'Kartenbilder und Ortssuche (Nominatim) von OpenStreetMap, Routen vom Dienst der FOSSGIS (OSRM).', ['ODbL'], ['© OpenStreetMap-Mitwirkende', 'https://www.openstreetmap.org/copyright']);
  zeile(b, 'Wetter', 'Wetterdaten von Open-Meteo.com.', ['CC BY 4.0'], ['open-meteo.com', 'https://open-meteo.com']);
  zeile(b, 'Fahrplan', 'Fahrplandaten der Schweiz über transport.opendata.ch.', [], ['transport.opendata.ch', 'https://transport.opendata.ch']);
  zeile(b, 'Wechselkurse', 'Referenzkurse der Europäischen Zentralbank.', []);
  zeile(b, 'Logos der Dienste', 'WhatsApp, Telegram, Threema und Zoom sowie eigene Web-Apps zeigen ihr eigenes Symbol. Lumen holt es direkt von der Seite des Dienstes und zeigt es unverändert. Die Marken gehören ihren Inhabern; Lumen ist mit diesen Diensten nicht verbunden.', []);
  zeile(b, 'Nachschlagen', 'Erklärungen aus Wikipedia und Wiktionary, mit Link zum Artikel.', ['CC BY-SA 4.0']);
}

// ---------- Listen ----------
{
  const b = $('listen');
  zeile(b, 'Liste gesperrter Seiten', 'Aus der Erweiterung «porn» der StevenBlack-Hosts (MIT); sie enthält Listen von Sinfonietta, Clefspeare13, brijrajparmar27 (MIT) und Tiuxo (CC BY 4.0).', ['MIT', 'CC BY 4.0'], ['StevenBlack/hosts', 'https://github.com/StevenBlack/hosts']);
  zeile(b, 'Erweiterte Sperrliste', 'Aus der Liste «porn» des Block List Project.', ['Unlicense'], ['Block List Project', 'https://github.com/blocklistproject/Lists']);
  if (!IOS) {
    zeile(b, 'Liste der Betrugsseiten (Mac und Windows)', 'Phishing.Database von Mitchell Krog, Nissar Chababy und Mitwirkenden. Lumen lässt die bekanntesten Seiten nach der Tranco-Liste weg, damit keine davon irrtümlich eine Warnung auslöst.', ['MIT'], ['Phishing.Database', 'https://github.com/Phishing-Database/Phishing.Database']);
    zeile(b, 'Werbeblocker und Cookie-Hinweise (Mac)', 'EasyList, EasyPrivacy, EasyList Germany und EasyList Cookie List (The EasyList authors, CC BY-SA 3.0 oder GPL-3.0); uBlock-Origin-Filterlisten (Raymond Hill und Mitwirkende, GPL-3.0); Peter Lowe\'s Ad and tracking server list (für nicht-kommerzielle Nutzung); Regeln von DuckDuckGo Autoconsent (MPL-2.0).', ['CC BY-SA 3.0', 'GPL-3.0', 'MPL-2.0'], ['easylist.to', 'https://easylist.to']);
  } else {
    zeile(b, 'Werbeblocker und Cookie-Hinweise', 'EasyList, EasyPrivacy, EasyList Germany und EasyList Cookie List (The EasyList authors, CC BY-SA 3.0), für das iPhone in das Format von WebKit umgewandelt; die umgewandelten Listen stehen unter derselben Lizenz. Regeln von DuckDuckGo Autoconsent (MPL-2.0).', ['CC BY-SA 3.0', 'MPL-2.0'], ['easylist.to', 'https://easylist.to']);
  }
  zeile(b, 'DuckDuckGo Autoconsent', 'Regeln, mit denen Lumen Cookie-Hinweise ablehnt. Der Quellcode ist öffentlich.', ['MPL-2.0'], ['github.com/duckduckgo/autoconsent', 'https://github.com/duckduckgo/autoconsent']);
}

// ---------- Erkennung auf dem Gerät ----------
{
  const b = $('ki');
  zeile(b, 'Bilderkennung', 'TinyCLIP von Microsoft mit einer eigenen Entscheidungsstufe von Lumen, angelernt mit Open Images von Google (CC BY 4.0), dazu NSFWJS (Modell MobileNetV2). Läuft mit TensorFlow.js auf dem Gerät.', ['MIT', 'Apache-2.0']);
  if (IOS) {
    zeile(b, 'Texterkennung und Scanner', 'Vision und VisionKit von Apple, auf dem iPhone.', []);
  } else {
    zeile(b, 'Diktieren und Sprachassistent', 'Whisper (Modell «base») von OpenAI in der ONNX-Fassung der onnx-community, mit Transformers.js und ONNX Runtime.', ['MIT', 'Apache-2.0']);
    zeile(b, 'Texterkennung', 'Tesseract und tesseract.js mit den Tesseract-Sprachdaten (Deutsch, Französisch, Italienisch, Englisch).', ['Apache-2.0']);
  }
}

// ---------- Programmteile (erzeugt) ----------
{
  const P = window.LUMEN_LIZENZ_PAKETE || { pakete: [], texte: [] };
  const liste = P.pakete.filter(p => !IOS || p[4] === 'beide');
  const box = $('pakete');
  function zeige(q) {
    box.innerHTML = '';
    const f = String(q || '').trim().toLowerCase();
    for (const [name, version, lizenz, nr, wo] of liste) {
      if (f && !name.toLowerCase().includes(f) && !String(lizenz).toLowerCase().includes(f)) continue;
      const d = el('details', 'notranslate'), s = el('summary');
      s.append(el('span', 'n', name), el('span', 'v', version), el('span', 't', (lizenz || '') + (!IOS && wo === 'mac' ? ' · Mac' : '')));
      d.append(s);
      d.addEventListener('toggle', () => { if (d.open && !d.querySelector('pre')) d.append(el('pre', '', nr >= 0 ? P.texte[nr] : lizenz)); });
      box.append(d);
    }
  }
  zeige('');
  $('such').addEventListener('input', e => zeige(e.target.value));
  if (IOS) $('chromium').remove();
}
