// Überlieferte Messe (Messbuch von 1962): Kalender, Farben und Lesungen, für jedes Jahr gerechnet, offline.
// Fakten (Feste, Klassen, Schriftstellen) nach Datenpaketen aus Divinum Officium und Missale Meum (beide MIT-Lizenz), von Hand berichtigt und ergänzt.
// Texte aus der eingebauten Bibel.
// lumenMesse() -> 'neu' | '1962' (Wahl auf der Seite «Heute», bleibt auf dem Gerät)
// lumenLesungen(date) -> { r: [[art, stelle, buch, bereiche, messe?], …] }, lumenHeiliger(date) -> [name, text]
(function () {
  const STANDARD = '1962', SP = 'lumen-messe';
  const D = (y, m, d) => new Date(y, m - 1, d, 12);
  const add = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const tage = (a, b) => Math.round((a - b) / 864e5);
  const schluessel = d => (d.getMonth() + 1) + '-' + d.getDate();
  const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const advent = y => { const x = D(y, 12, 25); return add(x, -((x.getDay() || 7) + 21)); };

  // ---------- Schriftstellen: Lesungen und Evangelium mit «/» getrennt, das Evangelium steht zuletzt ----------
  // Gemeinsame Messen (Commune)
  const STATUIT = 'Sir 44,16-17.20.22.25-27; 45,3.8.19-20';
  const COMMUNE = {
    P: '1 Petr 5,1-4.10-11/Mt 16,13-19', DOC: '2 Tim 4,1-8/Mt 5,13-19', OS: 'Sir 31,8-11/Lk 12,35-40', OSD: '2 Tim 4,1-8/Lk 12,35-40', JU: '1 Kor 4,9-14/Lk 12,32-34',
    AB: 'Sir 45,1-6/Mt 19,27-29', S1: STATUIT + '/Mt 25,14-23', S2: 'Hebr 7,23-27/Mt 24,42-47', V: '2 Kor 10,17-18; 11,1-2/Mt 25,1-13', VM1: 'Sir 51,1-8.12/Mt 25,1-13',
    W: 'Spr 31,10-31/Mt 13,44-52', M1: 'Jak 1,12-18/Lk 14,26-33', M2: '2 Kor 1,3-7/Mt 16,24-27', M3: 'Weish 10,10-14/Mt 10,34-42', MO: 'Weish 5,1-5/Joh 15,1-7',
    MM1: 'Weish 3,1-8/Lk 21,9-19', MM2: 'Weish 5,16-20/Lk 6,17-23', DED: 'Offb 21,2-5/Lk 19,1-10', BV: 'Sir 24,14-16/Lk 11,27-28'
  };
  const ADVENT = ['Röm 13,11-14/Lk 21,25-33', 'Röm 15,4-13/Mt 11,2-10', 'Phil 4,4-7/Joh 1,19-28', '1 Kor 4,1-5/Lk 3,1-6'];
  const ERSCHEINUNG = ['Röm 12,1-5/Lk 2,42-52', 'Röm 12,6-16/Joh 2,1-11', 'Röm 12,16-21/Mt 8,1-13', 'Röm 13,8-10/Mt 8,23-27', 'Kol 3,12-17/Mt 13,24-30', '1 Thess 1,2-10/Mt 13,31-35'];
  const PFINGSTEN = ['1 Joh 4,8-21/Lk 6,36-42', '1 Joh 3,13-18/Lk 14,16-24', '1 Petr 5,6-11/Lk 15,1-10', 'Röm 8,18-23/Lk 5,1-11', '1 Petr 3,8-15/Mt 5,20-24', 'Röm 6,3-11/Mk 8,1-9', 'Röm 6,19-23/Mt 7,15-21',
    'Röm 8,12-17/Lk 16,1-9', '1 Kor 10,6-13/Lk 19,41-47', '1 Kor 12,2-11/Lk 18,9-14', '1 Kor 15,1-10/Mk 7,31-37', '2 Kor 3,4-9/Lk 10,23-37', 'Gal 3,16-22/Lk 17,11-19', 'Gal 5,16-24/Mt 6,24-33',
    'Gal 5,25-26; 6,1-10/Lk 7,11-16', 'Eph 3,13-21/Lk 14,1-11', 'Eph 4,1-6/Mt 22,34-46', '1 Kor 1,4-8/Mt 9,1-8', 'Eph 4,23-28/Mt 22,1-14', 'Eph 5,15-21/Joh 4,46-53', 'Eph 6,10-17/Mt 18,23-35',
    'Phil 1,6-11/Mt 22,15-21', 'Phil 3,17-21; 4,1-3/Mt 9,18-26'];
  const LETZTER = 'Kol 1,9-14/Mt 24,15-35', HIMMELFAHRT = 'Apg 1,1-11/Mk 16,14-20', BESCHNEIDUNG = 'Tit 2,11-15/Lk 2,21', EPIPHANIE = 'Jes 60,1-6/Mt 2,1-12', OKTAV = 'Tit 3,4-7/Lk 2,15-20', BITTAG = 'Jak 5,16-20/Lk 11,5-13';
  const WEIHNACHT = 'Tit 2,11-15/Lk 2,1-14//Tit 3,4-7/Lk 2,15-20//Hebr 1,1-12/Joh 1,1-14';
  const SEELEN = '1 Kor 15,51-57/Joh 5,25-29//2 Makk 12,43-46/Joh 6,37-40//Offb 14,13/Joh 6,51-55';
  const MESSEN = { [WEIHNACHT]: ['In der Nacht', 'Am frühen Morgen', 'Am Tag'], [SEELEN]: ['Erste Messe', 'Zweite Messe', 'Dritte Messe'] };
  // Tage nach ihrem Abstand vom Ostersonntag: [Stellen, Name, Klasse, Farbe]
  const OSTERN = {
    '-63': ['1 Kor 9,24-27; 10,1-5/Mt 20,1-16', 'Septuagesima', 2], '-56': ['2 Kor 11,19-33; 12,1-9/Lk 8,4-15', 'Sexagesima', 2], '-49': ['1 Kor 13,1-13/Lk 18,31-43', 'Quinquagesima', 2],
    '-46': ['Joel 2,12-19/Mt 6,16-21', 'Aschermittwoch', 1], '-45': ['Jes 38,1-6/Mt 8,5-13'], '-44': ['Jes 58,1-9/Mt 5,43-48; 6,1-4'], '-43': ['Jes 58,9-14/Mk 6,47-56'],
    '-42': ['2 Kor 6,1-10/Mt 4,1-11', '1. Fastensonntag', 1], '-41': ['Ez 34,11-16/Mt 25,31-46'], '-40': ['Jes 55,6-11/Mt 21,10-17'], '-39': ['Ex 24,12-18/1 Kön 19,3-8/Mt 12,38-50', 'Quatembermittwoch in der Fastenzeit', 2],
    '-38': ['Ez 18,1-9/Mt 15,21-28'], '-37': ['Ez 18,20-28/Joh 5,1-15', 'Quatemberfreitag in der Fastenzeit', 2],
    '-36': ['Dtn 26,12-19/Dtn 11,22-25/2 Makk 1,23-27/Sir 36,1-10/Dan 3,47-51/1 Thess 5,14-23/Mt 17,1-9', 'Quatembersamstag in der Fastenzeit', 2],
    '-35': ['1 Thess 4,1-7/Mt 17,1-9', '2. Fastensonntag', 1], '-34': ['Dan 9,15-19/Joh 8,21-29'], '-33': ['1 Kön 17,8-16/Mt 23,1-12'], '-32': ['Est 13,8-11.15-17/Mt 20,17-28'], '-31': ['Jer 17,5-10/Lk 16,19-31'],
    '-30': ['Gen 37,6-22/Mt 21,33-46'], '-29': ['Gen 27,6-40/Lk 15,11-32'],
    '-28': ['Eph 5,1-9/Lk 11,14-28', '3. Fastensonntag', 1], '-27': ['2 Kön 5,1-15/Lk 4,23-30'], '-26': ['2 Kön 4,1-7/Mt 18,15-22'], '-25': ['Ex 20,12-24/Mt 15,1-20'], '-24': ['Jer 7,1-7/Lk 4,38-44'],
    '-23': ['Num 20,1.3.6-13/Joh 4,5-42'], '-22': ['Dan 13,1-9.15-17.19-30.33-62/Joh 8,1-11'],
    '-21': ['Gal 4,22-31/Joh 6,1-15', '4. Fastensonntag (Laetare)', 1, 'ro'], '-20': ['1 Kön 3,16-28/Joh 2,13-25'], '-19': ['Ex 32,7-14/Joh 7,14-31'], '-18': ['Ez 36,23-28/Jes 1,16-19/Joh 9,1-38'], '-17': ['2 Kön 4,25-38/Lk 7,11-16'],
    '-16': ['1 Kön 17,17-24/Joh 11,1-45'], '-15': ['Jes 49,8-15/Joh 8,12-20'],
    '-14': ['Hebr 9,11-15/Joh 8,46-59', 'Passionssonntag', 1], '-13': ['Jona 3,1-10/Joh 7,32-39'], '-12': ['Dan 14,27.28-42/Joh 7,1-13'], '-11': ['Lev 19,1-2.11-19.25/Joh 10,22-38'], '-10': ['Dan 3,25.34-45/Lk 7,36-50'],
    '-9': ['Jer 17,13-18/Joh 11,47-54'], '-8': ['Jer 18,18-23/Joh 12,10-36'],
    '-7': ['Phil 2,5-11/Mt 26,36-75; 27,1-60', 'Palmsonntag', 1], '-6': ['Jes 50,5-10/Joh 12,1-9', 'Montag der Karwoche', 1], '-5': ['Jer 11,18-20/Mk 14,32-72; 15,1-46', 'Dienstag der Karwoche', 1],
    '-4': ['Jes 62,11; 63,1-7/Jes 53,1-12/Lk 22,39-71; 23,1-53', 'Mittwoch der Karwoche', 1], '-3': ['1 Kor 11,20-32/Joh 13,1-15', 'Gründonnerstag', 1, 'w'], '-2': ['Hos 6,1-6/Ex 12,1-11/Joh 18,1-40; 19,1-42', 'Karfreitag', 1, 's'],
    '-1': ['Gen 1,1-31; 2,1-2/Ex 14,24-31; 15,1/Jes 4,2-6/Dtn 31,22-30/Kol 3,1-4/Mt 28,1-7', 'Karsamstag, Osternacht', 1],
    0: ['1 Kor 5,7-8/Mk 16,1-7', 'Ostersonntag', 1], 1: ['Apg 10,37-43/Lk 24,13-35', 'Ostermontag', 1], 2: ['Apg 13,16.26-33/Lk 24,36-47', 'Tag in der Osteroktav', 1], 3: ['Apg 3,13-15.17-19/Joh 21,1-14', 'Tag in der Osteroktav', 1],
    4: ['Apg 8,26-40/Joh 20,11-18', 'Tag in der Osteroktav', 1], 5: ['1 Petr 3,18-22/Mt 28,16-20', 'Tag in der Osteroktav', 1], 6: ['1 Petr 2,1-10/Joh 20,1-9', 'Tag in der Osteroktav', 1],
    7: ['1 Joh 5,4-10/Joh 20,19-31', 'Weisser Sonntag', 1], 14: ['1 Petr 2,21-25/Joh 10,11-16', '2. Sonntag nach Ostern', 2], 21: ['1 Petr 2,11-19/Joh 16,16-22', '3. Sonntag nach Ostern', 2], 28: ['Jak 1,17-21/Joh 16,5-14', '4. Sonntag nach Ostern', 2],
    35: ['Jak 1,22-27/Joh 16,23-30', '5. Sonntag nach Ostern', 2], 36: [BITTAG, 'Bitttag vor Christi Himmelfahrt', 4, 'v'], 37: [BITTAG, 'Bitttag vor Christi Himmelfahrt', 4, 'v'], 38: ['Eph 4,7-13/Joh 17,1-11', 'Vigil von Christi Himmelfahrt', 2],
    39: [HIMMELFAHRT, 'Christi Himmelfahrt', 1], 40: [HIMMELFAHRT], 41: [HIMMELFAHRT], 42: ['1 Petr 4,7-11/Joh 15,26-27; 16,1-4', 'Sonntag nach Christi Himmelfahrt', 2], 48: ['Apg 19,1-8/Joh 14,15-21', 'Vigil von Pfingsten', 1, 'r'],
    49: ['Apg 2,1-11/Joh 14,23-31', 'Pfingsten', 1], 50: ['Apg 10,34.42-48/Joh 3,16-21', 'Pfingstmontag', 1], 51: ['Apg 8,14-17/Joh 10,1-10', 'Tag in der Pfingstoktav', 1], 52: ['Apg 2,14-21/Apg 5,12-16/Joh 6,44-52', 'Quatembermittwoch in der Pfingstoktav', 1],
    53: ['Apg 8,5-8/Lk 9,1-6', 'Tag in der Pfingstoktav', 1], 54: ['Joel 2,23-24.26-27/Lk 5,17-26', 'Quatemberfreitag in der Pfingstoktav', 1],
    55: ['Joel 2,28-32/Lev 23,9-11.15-17.21/Dtn 26,1-11/Lev 26,3-12/Dan 3,47-51/Röm 5,1-5/Lk 4,38-44', 'Quatembersamstag in der Pfingstoktav', 1],
    56: ['Röm 11,33-36/Mt 28,18-20', 'Heiligste Dreifaltigkeit', 1, 'w'], 60: ['1 Kor 11,23-29/Joh 6,56-59', 'Fronleichnam', 1, 'w'], 68: ['Eph 3,8-12.14-19/Joh 19,31-37', 'Heiligstes Herz Jesu', 1, 'w']
  };
  // Feste mit festem Tag: [Klasse+Farbe (L = Herrenfest, M = Marienfest mit Vorrang vor dem Adventssonntag, - = Vigil), Stellen, Name, Tag des Heiligentextes (0 = keiner)]
  const FESTE = {
    "1-1": ["1w", "Tit 2,11-15/Lk 2,21", "Oktavtag von Weihnachten", 0],
    "1-5": ["4r", "", "Hl. Telesphorus", 0],
    "1-6": ["1w", "Jes 60,1-6/Mt 2,1-12", "Erscheinung des Herrn"],
    "1-11": ["4r", "", "Hl. Hyginus", 0],
    "1-13": ["2w", "Jes 60,1-6/Joh 1,29-34", "Gedächtnis der Taufe des Herrn", 0],
    "1-14": ["3w", "DOC", "Hl. Hilarius", "1-13"],
    "1-15": ["3w", "Phil 3,7-12/Mt 11,25-30", "Hl. Paulus, erster Einsiedler", 0],
    "1-16": ["3r", "P", "Hl. Marcellus I."],
    "1-17": ["3w", "Sir 45,1-6/Lk 12,35-40", "Hl. Antonius, Abt"],
    "1-18": ["4r", "", "Hl. Priska"],
    "1-19": ["4r", "", "Hl. Marius und Gefährten, hl. Knut", 0],
    "1-20": ["3r", "Hebr 11,33-39/Lk 6,17-23", "Hl. Fabian und hl. Sebastian"],
    "1-21": ["3r", "VM1", "Hl. Agnes"],
    "1-22": ["3r", "MM1", "Hl. Vinzenz und hl. Anastasius"],
    "1-23": ["3w", "OS", "Hl. Raimund von Peñafort", "1-7"],
    "1-24": ["3r", "1 Tim 6,11-16/Lk 14,26-33", "Hl. Timotheus", "1-26"],
    "1-25": ["3w", "Apg 9,1-22/Mt 19,27-29", "Bekehrung des hl. Apostels Paulus"],
    "1-26": ["3r", "1 Joh 3,10-16/Mt 10,26-32", "Hl. Polykarp", "2-23"],
    "1-27": ["3w", "DOC", "Hl. Johannes Chrysostomus", "9-13"],
    "1-28": ["3w", "JU", "Hl. Petrus Nolascus", 0],
    "1-29": ["3w", "DOC", "Hl. Franz von Sales", "1-24"],
    "1-30": ["3r", "VM1", "Hl. Martina"],
    "1-31": ["3w", "Phil 4,4-9/Mt 18,1-5", "Hl. Johannes Bosco"],
    "2-1": ["3r", "Röm 8,35-39/Joh 12,24-26", "Hl. Ignatius von Antiochien", "10-17"],
    "2-2": ["2wL", "Mal 3,1-4/Lk 2,22-32", "Mariä Reinigung (Lichtmess)"],
    "2-3": ["4r", "", "Hl. Blasius"],
    "2-4": ["3w", "S1", "Hl. Andreas Corsini", 0],
    "2-5": ["3r", "1 Kor 1,26-31/Mt 19,3-12", "Hl. Agatha"],
    "2-6": ["3w", "S:/Lk 10,1-9", "Hl. Titus", "1-26"],
    "2-7": ["3w", "AB", "Hl. Romuald", "6-19"],
    "2-8": ["3w", "OS", "Hl. Johannes von Matha", 0],
    "2-9": ["3w", "DOC", "Hl. Cyrill von Alexandria", "6-27"],
    "2-10": ["3w", "V", "Hl. Scholastika"],
    "2-11": ["3w", "Offb 11,19; 12,1.10/Lk 1,26-31", "Erscheinung der Unbefleckten Jungfrau in Lourdes"],
    "2-12": ["3w", "Sir 44,1-15/Mt 19,27-29", "Hl. sieben Gründer des Servitenordens", "2-17"],
    "2-14": ["4r", "", "Hl. Valentin", 0],
    "2-15": ["4r", "", "Hl. Faustinus und hl. Jovita", 0],
    "2-18": ["4r", "", "Hl. Simeon", 0],
    "2-22": ["2w", "1 Petr 1,1-7/Mt 16,13-19", "Kathedra Petri"],
    "2-23": ["3w", "DOC", "Hl. Petrus Damiani", "2-21"],
    "2-24": ["2r", "Apg 1,15-26/Mt 11,25-30", "Hl. Matthias, Apostel"],
    "2-27": ["3w", "1 Joh 2,14-17/Mk 10,13-21", "Hl. Gabriel von der Schmerzhaften Muttergottes", 0],
    "3-4": ["3w", "OS", "Hl. Kasimir"],
    "3-6": ["3r", "Sir 51,1-8.12/Mt 13,44-52", "Hl. Perpetua und hl. Felizitas", "3-7"],
    "3-7": ["3w", "Weish 7,7-14/Mt 5,13-19", "Hl. Thomas von Aquin", "1-28"],
    "3-8": ["3w", "Sir 31,8-11/Mt 22,34-46", "Hl. Johannes von Gott"],
    "3-9": ["3w", "W", "Hl. Franziska von Rom"],
    "3-10": ["3r", "Hebr 11,33-39/Lk 6,17-23", "Vierzig hl. Märtyrer", 0],
    "3-12": ["3w", "P", "Hl. Gregor der Grosse", "9-3"],
    "3-17": ["3w", "S1", "Hl. Patrick"],
    "3-18": ["3w", "Sir 39,6-14/Mt 10,23-28", "Hl. Cyrill von Jerusalem"],
    "3-19": ["1w", "Sir 45,1-6/Mt 1,18-21", "Hl. Josef, Bräutigam der Gottesmutter"],
    "3-21": ["3w", "AB", "Hl. Benedikt", "7-11"],
    "3-24": ["3w", "Dan 9,21-26/Lk 1,26-38", "Hl. Erzengel Gabriel", "9-29"],
    "3-25": ["1w", "Jes 7,10-15/Lk 1,26-38", "Mariä Verkündigung"],
    "3-27": ["3w", "Weish 10,10-14/Lk 6,6-11", "Hl. Johannes von Damaskus", 0],
    "3-28": ["3w", "Weish 10,10-14/Lk 9,1-6", "Hl. Johannes von Capestrano", "10-23"],
    "4-2": ["3w", "Phil 3,7-12/Lk 12,32-34", "Hl. Franz von Paola"],
    "4-4": ["3w", "DOC", "Hl. Isidor von Sevilla"],
    "4-5": ["3w", "OS", "Hl. Vinzenz Ferrer"],
    "4-11": ["3w", "P", "Hl. Leo der Grosse", "11-10"],
    "4-13": ["3r", "Weish 5,1-5/Lk 14,26-33", "Hl. Hermenegild", 0],
    "4-14": ["3r", "1 Kor 1,18-25.30/Lk 12,2-8", "Hl. Justin", "6-1"],
    "4-17": ["4r", "", "Hl. Anicetus", 0],
    "4-21": ["3w", "DOC", "Hl. Anselm"],
    "4-22": ["3r", "P", "Hl. Soter und hl. Kajus"],
    "4-23": ["4r", "", "Hl. Georg"],
    "4-24": ["3r", "M3o", "Hl. Fidelis von Sigmaringen"],
    "4-25": ["2r", "Ez 1,10-14/Lk 10,1-9", "Hl. Markus, Evangelist"],
    "4-26": ["3r", "P", "Hl. Kletus und hl. Marcellinus", 0],
    "4-27": ["3w", "DOC", "Hl. Petrus Canisius"],
    "4-28": ["3w", "1 Kor 1,17-25/Lk 10,1-9", "Hl. Paul vom Kreuz", "10-19"],
    "4-29": ["3r", "2 Tim 2,8-10; 3,10-12/Joh 15,1-7", "Hl. Petrus von Verona", 0],
    "4-30": ["3w", "V", "Hl. Katharina von Siena", "4-29"],
    "5-1": ["1w", "Kol 3,14-15.17.23-24/Mt 13,54-58", "Hl. Josef der Arbeiter"],
    "5-2": ["3w", "2 Kor 4,5-14/Mt 10,23-28", "Hl. Athanasius"],
    "5-3": ["4r", "", "Hl. Alexander und Gefährten", 0],
    "5-4": ["3w", "1 Tim 5,3-10/Lk 7,11-16", "Hl. Monika", "8-27"],
    "5-5": ["3w", "P", "Hl. Pius V.", "4-30"],
    "5-7": ["3r", "M2o", "Hl. Stanislaus", "4-11"],
    "5-9": ["3w", "Sir 39,6-14/Mt 5,13-19", "Hl. Gregor von Nazianz", "1-2"],
    "5-10": ["3w", "S1", "Hl. Antoninus", 0],
    "5-11": ["2r", "Weish 5,1-5/Joh 14,1-13", "Hl. Philippus und hl. Jakobus, Apostel", "5-3"],
    "5-12": ["3r", "Weish 5,1-5/Joh 4,46-53", "Hl. Nereus, Achilleus, Domitilla und Pankratius"],
    "5-13": ["3w", "Weish 7,7-14/Mt 5,13-19", "Hl. Robert Bellarmin", 0],
    "5-14": ["4r", "", "Hl. Bonifatius, Märtyrer", 0],
    "5-15": ["3w", "Sir 31,8-11/Mt 18,1-5", "Hl. Johannes Baptist de La Salle", "4-7"],
    "5-16": ["3w", "S1", "Hl. Ubaldus", 0],
    "5-17": ["3w", "OS", "Hl. Paschalis Baylon"],
    "5-18": ["3r", "M3o", "Hl. Venantius", 0],
    "5-19": ["3w", "P", "Hl. Petrus Cölestinus", 0],
    "5-20": ["3w", "Sir 31,8-11/Mt 19,27-29", "Hl. Bernhardin von Siena"],
    "5-25": ["3w", "P", "Hl. Gregor VII.", 0],
    "5-26": ["3w", "Weish 7,7-14/Lk 12,35-40", "Hl. Philipp Neri"],
    "5-27": ["3w", "DOC", "Hl. Beda der Ehrwürdige", "5-25"],
    "5-28": ["3w", "1 Thess 2,2-9/Lk 10,1-9", "Hl. Augustinus von Canterbury", "5-27"],
    "5-29": ["3w", "V", "Hl. Maria Magdalena von Pazzi", 0],
    "5-30": ["4r", "", "Hl. Felix I.", 0],
    "5-31": ["2w", "Sir 24,5.7.9-11.30-31/Lk 1,26-33", "Maria Königin", "8-22"],
    "6-1": ["3w", "V", "Hl. Angela Merici", "1-27"],
    "6-2": ["4r", "", "Hl. Marcellinus, Petrus und Erasmus"],
    "6-4": ["3w", "Weish 4,7-14/Lk 12,35-40", "Hl. Franz Caracciolo", 0],
    "6-5": ["3r", "Sir 44,1-15/Mt 5,1-12", "Hl. Bonifatius"],
    "6-6": ["3w", "S1", "Hl. Norbert"],
    "6-9": ["4r", "", "Hl. Primus und hl. Felizian", 0],
    "6-10": ["3w", "W", "Hl. Margareta von Schottland", "11-16"],
    "6-11": ["3r", "Apg 11,21-26; 13,1-3/Mt 10,16-22", "Hl. Barnabas"],
    "6-12": ["3w", "OS", "Hl. Johannes von San Facundo", 0],
    "6-13": ["3w", "DOC", "Hl. Antonius von Padua"],
    "6-14": ["3w", "2 Tim 4,1-8/Lk 14,26-35", "Hl. Basilius der Grosse", "1-2"],
    "6-15": ["4r", "", "Hl. Vitus, Modestus und Kreszentia"],
    "6-17": ["3w", "S1", "Hl. Gregor Barbarigo", "6-18"],
    "6-18": ["3w", "DOC", "Hl. Ephräm der Syrer", "6-9"],
    "6-19": ["3w", "V", "Hl. Juliana von Falconieri", 0],
    "6-20": ["4r", "", "Hl. Silverius", 0],
    "6-21": ["3w", "Sir 31,8-11/Mt 22,29-40", "Hl. Aloisius Gonzaga"],
    "6-22": ["3w", "2 Kor 8,9-15/Lk 12,32-34", "Hl. Paulinus von Nola", 0],
    "6-23": ["2v-", "Jer 1,4-10/Lk 1,5-17", "Vigil der Geburt des hl. Johannes des Täufers", 0],
    "6-24": ["1w", "Jes 49,1-3.5-7/Lk 1,57-68", "Geburt des hl. Johannes des Täufers"],
    "6-25": ["3w", "AB", "Hl. Wilhelm, Abt", 0],
    "6-26": ["3r", "Sir 44,10-15/Lk 12,1-8", "Hl. Johannes und hl. Paulus, Märtyrer", 0],
    "6-28": ["2v-", "Apg 3,1-10/Joh 21,15-19", "Vigil der hl. Apostel Petrus und Paulus", 0],
    "6-29": ["1r", "Apg 12,1-11/Mt 16,13-19", "Hl. Petrus und hl. Paulus, Apostel"],
    "6-30": ["3r", "Gal 1,11-20/Mt 10,16-22", "Gedächtnis des hl. Apostels Paulus", "6-29"],
    "7-1": ["1r", "Hebr 9,11-15/Joh 19,30-35", "Kostbares Blut unseres Herrn Jesus Christus", 0],
    "7-2": ["2w", "Hld 2,8-14/Lk 1,39-47", "Mariä Heimsuchung"],
    "7-3": ["3r", "2 Tim 3,14-17; 4,1-5/Mt 10,28-33", "Hl. Irenäus", "6-28"],
    "7-5": ["3w", "1 Tim 4,8-16/Mk 10,15-21", "Hl. Antonius Maria Zaccaria"],
    "7-7": ["3w", "Hebr 7,23-27/Lk 10,1-9", "Hl. Cyrill und hl. Methodius", "2-14"],
    "7-8": ["3w", "W", "Hl. Elisabeth von Portugal", 0],
    "7-10": ["3r", "Spr 31,10-31/Mt 12,46-50", "Sieben hl. Brüder, hl. Rufina und hl. Secunda", 0],
    "7-11": ["4r", "", "Hl. Pius I.", 0],
    "7-12": ["3w", "Sir 31,8-11/Mt 5,43-48", "Hl. Johannes Gualbertus", 0],
    "7-14": ["3w", "DOC", "Hl. Bonaventura", "7-15"],
    "7-15": ["3w", "OS", "Hl. Heinrich, Kaiser", "7-13"],
    "7-16": ["4w", "", "Unsere Liebe Frau vom Berge Karmel"],
    "7-17": ["4w", "", "Hl. Alexius", 0],
    "7-18": ["3w", "1 Joh 3,13-18/Joh 15,12-16", "Hl. Kamillus von Lellis", "7-14"],
    "7-19": ["3w", "1 Kor 4,9-14/Lk 10,1-9", "Hl. Vinzenz von Paul", "9-27"],
    "7-20": ["3w", "Jes 58,7-11/Mt 19,13-21", "Hl. Hieronymus Ämiliani", 0],
    "7-21": ["3w", "DOC", "Hl. Laurentius von Brindisi"],
    "7-22": ["3w", "Hld 3,2-5; 8,6-7/Lk 7,36-50", "Hl. Maria Magdalena"],
    "7-23": ["3r", "1 Petr 5,1-11/Lk 22,24-30", "Hl. Apollinaris", 0],
    "7-24": ["4r", "", "Hl. Christina", 0],
    "7-25": ["2r", "1 Kor 4,9-15/Mt 20,20-23", "Hl. Jakobus, Apostel"],
    "7-26": ["2w", "W", "Hl. Anna, Mutter der Jungfrau Maria"],
    "7-27": ["4r", "", "Hl. Pantaleon"],
    "7-28": ["3r", "Weish 10,17-20/Lk 21,9-19", "Hl. Nazarius und Celsus, Viktor I. und Innozenz I.", 0],
    "7-29": ["3w", "2 Kor 10,17-18; 11,1-2/Lk 10,38-42", "Hl. Martha"],
    "7-30": ["4r", "", "Hl. Abdon und hl. Sennen", 0],
    "7-31": ["3w", "2 Tim 2,8-10; 3,10-12/Lk 10,1-9", "Hl. Ignatius von Loyola"],
    "8-1": ["4r", "", "Hl. Makkabäische Brüder", 0],
    "8-2": ["3w", "2 Tim 2,1-7/Lk 10,1-9", "Hl. Alfons Maria von Liguori", "8-1"],
    "8-4": ["3w", "2 Tim 4,1-8/Lk 12,35-40", "Hl. Dominikus", "8-8"],
    "8-5": ["3w", "BV", "Weihe der Basilika Maria Schnee"],
    "8-6": ["2wL", "2 Petr 1,16-19/Mt 17,1-9", "Verklärung des Herrn"],
    "8-7": ["3w", "Sir 31,8-11/Mt 6,24-33", "Hl. Kajetan"],
    "8-8": ["3w", "OS", "Hl. Johannes Maria Vianney", "8-4"],
    "8-9": ["3v-", "Sir 51,1-8.12/Mt 16,24-27", "Vigil des hl. Laurentius", 0],
    "8-10": ["2r", "2 Kor 9,6-10/Joh 12,24-26", "Hl. Laurentius"],
    "8-11": ["4r", "", "Hl. Tiburtius und hl. Susanna", 0],
    "8-12": ["3w", "V", "Hl. Klara von Assisi", "8-11"],
    "8-13": ["4r", "", "Hl. Hippolyt und hl. Kassian"],
    "8-14": ["2v-", "Sir 24,23-31/Lk 11,27-28", "Vigil von Mariä Himmelfahrt", 0],
    "8-15": ["1wM", "Jdt 13,22-25; 15,10/Lk 1,41-50", "Mariä Himmelfahrt"],
    "8-16": ["2w", "Sir 31,8-11/Mt 1,1-16", "Hl. Joachim, Vater der Jungfrau Maria", "7-26"],
    "8-17": ["3w", "OS", "Hl. Hyazinth"],
    "8-18": ["4r", "", "Hl. Agapitus", 0],
    "8-19": ["3w", "OS", "Hl. Johannes Eudes"],
    "8-20": ["3w", "Sir 39,6-14/Mt 5,13-19", "Hl. Bernhard von Clairvaux"],
    "8-21": ["3w", "W", "Hl. Johanna Franziska von Chantal", "8-12"],
    "8-22": ["2w", "Sir 24,23-31/Joh 19,25-27", "Unbeflecktes Herz Mariä", 0],
    "8-23": ["3w", "JU", "Hl. Philippus Benitius", 0],
    "8-24": ["2r", "1 Kor 12,27-31/Lk 6,12-19", "Hl. Bartholomäus, Apostel"],
    "8-25": ["3w", "Weish 10,10-14/Lk 19,12-26", "Hl. Ludwig, König"],
    "8-26": ["4r", "", "Hl. Zephyrinus", 0],
    "8-27": ["3w", "Weish 10,10-14/Mt 18,1-5", "Hl. Josef von Calasanz", 0],
    "8-28": ["3w", "DOC", "Hl. Augustinus"],
    "8-29": ["3r", "Jer 1,17-19/Mk 6,17-29", "Enthauptung Johannes des Täufers"],
    "8-30": ["3w", "V", "Hl. Rosa von Lima", "8-23"],
    "8-31": ["3w", "OS", "Hl. Raimund Nonnatus", 0],
    "9-1": ["4w", "", "Hl. Ägidius", 0],
    "9-2": ["3w", "Sir 31,8-11/Lk 19,12-26", "Hl. Stephan von Ungarn", "8-16"],
    "9-3": ["3w", "1 Thess 2,2-8/Joh 21,15-17", "Hl. Pius X.", "8-21"],
    "9-5": ["3w", "S1", "Hl. Laurentius Justiniani", 0],
    "9-8": ["2w", "Spr 8,22-35/Mt 1,1-16", "Mariä Geburt"],
    "9-9": ["4r", "", "Hl. Gorgonius", 0],
    "9-10": ["3w", "JU", "Hl. Nikolaus von Tolentino"],
    "9-11": ["4r", "", "Hl. Protus und hl. Hyazinth", 0],
    "9-12": ["3w", "Sir 24,23-31/Lk 1,26-38", "Mariä Namen"],
    "9-14": ["2rL", "Phil 2,5-11/Joh 12,31-36", "Kreuzerhöhung"],
    "9-15": ["2w", "Jdt 13,22.23-25/Joh 19,25-27", "Sieben Schmerzen Mariens"],
    "9-16": ["3r", "MM1", "Hl. Kornelius und hl. Cyprian"],
    "9-17": ["4w", "", "Wundmale des hl. Franziskus", "10-4"],
    "9-18": ["3w", "1 Kor 13,1-8/Mt 22,1-14", "Hl. Josef von Copertino", 0],
    "9-19": ["3r", "Hebr 10,32-38/Mt 24,3-13", "Hl. Januarius und Gefährten"],
    "9-20": ["4r", "", "Hl. Eustachius und Gefährten", 0],
    "9-21": ["2r", "Ez 1,10-14/Mt 9,9-13", "Hl. Matthäus, Apostel und Evangelist"],
    "9-22": ["3w", "S1", "Hl. Thomas von Villanova", 0],
    "9-23": ["3r", "P", "Hl. Linus", 0],
    "9-24": ["4w", "", "Maria vom Loskauf der Gefangenen", 0],
    "9-26": ["4r", "", "Hl. Cyprian und hl. Justina", 0],
    "9-27": ["3r", "MM2", "Hl. Kosmas und hl. Damian", "9-26"],
    "9-28": ["3r", "M3", "Hl. Wenzel"],
    "9-29": ["1w", "Offb 1,1-5/Mt 18,1-10", "Weihe der Kirche des hl. Erzengels Michael"],
    "9-30": ["3w", "DOC", "Hl. Hieronymus"],
    "10-1": ["4w", "", "Hl. Remigius", 0],
    "10-2": ["3w", "Ex 23,20-23/Mt 18,1-10", "Heilige Schutzengel"],
    "10-3": ["3w", "Jes 66,12-14/Mt 18,1-4", "Hl. Theresia vom Kinde Jesus", "10-1"],
    "10-4": ["3w", "Gal 6,14-18/Mt 11,25-30", "Hl. Franz von Assisi"],
    "10-5": ["4r", "", "Hl. Placidus und Gefährten", 0],
    "10-6": ["3w", "OS", "Hl. Bruno"],
    "10-7": ["2w", "Spr 8,22-24.32-35/Lk 1,26-38", "Unsere Liebe Frau vom Rosenkranz"],
    "10-8": ["3w", "1 Tim 5,3-10/Mt 13,44-52", "Hl. Birgitta von Schweden", "7-23"],
    "10-9": ["3w", "2 Kor 4,1-6.15-18/Lk 10,1-9", "Hl. Johannes Leonardi", 0],
    "10-10": ["3w", "AB", "Hl. Franz Borgia", 0],
    "10-11": ["2w", "Sir 24,23-31/Lk 2,43-51", "Mutterschaft Mariens", 0],
    "10-13": ["3w", "OS", "Hl. Eduard, König"],
    "10-14": ["3r", "P", "Hl. Kallistus I."],
    "10-15": ["3w", "V", "Hl. Teresa von Ávila"],
    "10-16": ["3w", "W", "Hl. Hedwig"],
    "10-17": ["3w", "Eph 3,8-9.14-19/Mt 11,25-30", "Hl. Margareta Maria Alacoque", 0],
    "10-18": ["2r", "2 Kor 8,16-24/Lk 10,1-9", "Hl. Lukas, Evangelist"],
    "10-19": ["3w", "Phil 3,7-12/Lk 12,32-34", "Hl. Petrus von Alcántara", 0],
    "10-20": ["3w", "Jak 2,12-17/Lk 12,35-40", "Hl. Johannes von Krakau", "12-23"],
    "10-21": ["4w", "", "Hl. Hilarion, hl. Ursula und Gefährtinnen"],
    "10-23": ["3w", "S2", "Hl. Antonius Maria Claret", "10-24"],
    "10-24": ["3w", "Tob 12,7-15/Joh 5,1-4", "Hl. Erzengel Raphael", "9-29"],
    "10-25": ["4r", "", "Hl. Chrysanthus und hl. Daria", 0],
    "10-26": ["4r", "", "Hl. Evaristus", 0],
    "10-28": ["2r", "Eph 4,7-13/Joh 15,17-25", "Hl. Simon und hl. Judas, Apostel"],
    "11-1": ["1w", "Offb 7,2-12/Mt 5,1-12", "Allerheiligen"],
    "11-4": ["3w", "S1", "Hl. Karl Borromäus"],
    "11-8": ["4r", "", "Vier gekrönte Märtyrer", 0],
    "11-9": ["2wL", "DED", "Weihe der Erzbasilika des Allerheiligsten Erlösers"],
    "11-10": ["3w", "OS", "Hl. Andreas Avellino", 0],
    "11-11": ["3w", "S:/Lk 11,33-36", "Hl. Martin von Tours"],
    "11-12": ["3r", "P", "Hl. Martin I.", "4-13"],
    "11-13": ["3w", "JU", "Hl. Didakus", 0],
    "11-14": ["3r", "Hebr 5,1-6/Joh 10,11-16", "Hl. Josaphat", "11-12"],
    "11-15": ["3w", "DOC", "Hl. Albert der Grosse"],
    "11-16": ["3w", "V", "Hl. Gertrud die Grosse", "11-17"],
    "11-17": ["3w", "S:/Mk 11,22-24", "Hl. Gregor der Wundertäter", 0],
    "11-18": ["3w", "DED", "Weihe der Basiliken der hl. Petrus und Paulus"],
    "11-19": ["3w", "W", "Hl. Elisabeth von Thüringen"],
    "11-20": ["3w", "JU", "Hl. Felix von Valois", 0],
    "11-21": ["3w", "BV", "Mariä Opferung"],
    "11-22": ["3r", "Sir 51,13-17/Mt 25,1-13", "Hl. Cäcilia"],
    "11-23": ["3r", "Phil 3,17-21; 4,1-3/Mt 16,13-19", "Hl. Klemens I.", 0],
    "11-24": ["3w", "DOC", "Hl. Johannes vom Kreuz", "12-14"],
    "11-25": ["3r", "VM1", "Hl. Katharina von Alexandrien"],
    "11-26": ["3w", "AB", "Hl. Silvester, Abt", 0],
    "11-29": ["4r", "", "Hl. Saturninus", 0],
    "11-30": ["2r", "Röm 10,10-18/Mt 4,18-22", "Hl. Andreas, Apostel"],
    "12-2": ["3r", "Sir 51,13-17/Mt 13,44-52", "Hl. Bibiana", 0],
    "12-3": ["3w", "Röm 10,10-18/Mk 16,15-18", "Hl. Franz Xaver"],
    "12-4": ["3w", "DOC", "Hl. Petrus Chrysologus", "7-30"],
    "12-5": ["4w", "", "Hl. Sabbas", 0],
    "12-6": ["3w", "Hebr 13,7-17/Mt 25,14-23", "Hl. Nikolaus"],
    "12-7": ["3w", "DOC", "Hl. Ambrosius"],
    "12-8": ["1wM", "Spr 8,22-35/Lk 1,26-28", "Unbefleckte Empfängnis der Jungfrau Maria"],
    "12-10": ["4r", "", "Hl. Melchiades", 0],
    "12-11": ["3w", "P", "Hl. Damasus I."],
    "12-13": ["3r", "2 Kor 10,17-18; 11,1-2/Mt 13,44-52", "Hl. Luzia"],
    "12-16": ["3r", "M2", "Hl. Eusebius von Vercelli", "8-2"],
    "12-21": ["2r", "Eph 2,19-22/Joh 20,24-29", "Hl. Thomas, Apostel", "7-3"],
    "12-26": ["2r", "Apg 6,8-10; 7,54-59/Mt 23,34-39", "Hl. Stephanus, erster Märtyrer"],
    "12-27": ["2w", "Sir 15,1-6/Joh 21,19-24", "Hl. Johannes, Apostel und Evangelist"],
    "12-28": ["2r", "Offb 14,1-5/Mt 2,13-18", "Unschuldige Kinder"],
    "12-29": ["4r", "", "Hl. Thomas Becket"],
    "12-31": ["4w", "", "Hl. Silvester I."]
  };

  const N = (p, k, f, n, m, art) => ({ p, k, f, n, m, art }); // p = Rang nach der Vorrangtafel von 1960 (kleiner geht vor)
  // Der Tag im Jahreslauf (Temporale), ohne die Heiligenfeste
  function temporale(d) {
    const y = d.getFullYear(), wt = d.getDay(), E = add(window.lumenOstern(y), 0); E.setHours(12);
    const o = tage(d, E), adv = advent(y), tm = d.getDate(), mo = d.getMonth() + 1;
    if (mo === 12 && tm >= 24) {
      if (tm === 24) return [N(5, 1, 'v', 'Vigil von Weihnachten', 'Röm 1,1-6/Mt 1,18-21', 'vigil'), 'Advent'];
      if (tm === 25) return [N(1, 1, 'w', 'Weihnachten', WEIHNACHT), 'Weihnachtszeit'];
      if (wt === 0) return [N(14, 2, 'w', 'Sonntag in der Weihnachtsoktav', 'Gal 4,1-7/Lk 2,33-40', 'sonntag'), 'Weihnachtszeit'];
      return [N(16, 2, 'w', 'Tag in der Weihnachtsoktav', OKTAV), 'Weihnachtszeit'];
    }
    if (d >= adv) {
      const w = Math.floor(tage(d, adv) / 7), z = 'Advent';
      if (wt === 0) return [N(6, 1, w === 2 ? 'ro' : 'v', (w + 1) + '. Adventssonntag' + (w === 2 ? ' (Gaudete)' : ''), ADVENT[w], 'sonntag'), z];
      if (w === 2 && wt === 3) return [N(17, 2, 'v', 'Quatembermittwoch im Advent', 'Jes 2,2-5/Jes 7,10-15/Lk 1,26-38', 'feria'), z];
      if (w === 2 && wt === 5) return [N(17, 2, 'v', 'Quatemberfreitag im Advent', 'Jes 11,1-5/Lk 1,39-47', 'feria'), z];
      if (w === 2 && wt === 6) return [N(17, 2, 'v', 'Quatembersamstag im Advent', 'Jes 19,20-22/Jes 35,1-7/Jes 40,9-11/Jes 45,1-8/Dan 3,47-51/2 Thess 2,1-8/Lk 3,1-6', 'feria'), z];
      return [N(tm >= 17 ? 17 : 26, tm >= 17 ? 2 : 3, 'v', null, ADVENT[w], 'feria'), z];
    }
    const samstag = (f, m, z) => wt === 6 ? [N(28, 4, 'w', 'Mariensamstag', m, 'maria'), z] : null;
    if (mo === 1 && tm <= 13) {
      const z = 'Weihnachtszeit';
      if (tm === 1 || tm === 6 || tm === 13 && wt !== 0) return [N(29, 4, 'w', null, tm === 13 ? EPIPHANIE : BESCHNEIDUNG, 'feria'), z]; // eigene Feste stehen in FESTE
      if (tm < 6) {
        const so = [2, 3, 4, 5].find(t => D(y, 1, t).getDay() === 0) || 2;
        if (tm === so) return [N(13, 2, 'w', 'Heiligster Name Jesu', 'Apg 4,8-12/Lk 2,21'), z];
        return samstag('w', OKTAV, z) || [N(29, 4, 'w', null, BESCHNEIDUNG, 'feria'), z];
      }
      if (wt === 0) return [N(13, 2, 'w', 'Heilige Familie', 'Kol 3,12-17/Lk 2,42-52'), z];
      const nachFamilie = tm > 7 + (7 - D(y, 1, 7).getDay()) % 7;
      return samstag('w', OKTAV, z) || [N(29, 4, 'w', null, nachFamilie ? ERSCHEINUNG[0] : EPIPHANIE, 'feria'), z];
    }
    const familie = add(D(y, 1, 7), (7 - D(y, 1, 7).getDay()) % 7);
    if (o < -63) {
      const w = Math.floor(tage(d, familie) / 7), z = 'Zeit nach Erscheinung', lichtmess = d < D(y, 2, 2);
      if (wt === 0) return [N(14, 2, 'g', (w + 1) + '. Sonntag nach Erscheinung', ERSCHEINUNG[w], 'sonntag'), z];
      return samstag('g', lichtmess ? OKTAV : COMMUNE.BV, z) || [N(29, 4, 'g', null, ERSCHEINUNG[w], 'feria'), z];
    }
    if (o <= 55 || o === 56 || o === 60 || o === 68) {
      const z = o < -46 ? 'Vorfastenzeit' : o < -14 ? 'Fastenzeit' : o < -7 ? 'Passionszeit' : o < 0 ? 'Karwoche' : o <= 55 ? 'Osterzeit' : 'Zeit nach Pfingsten', e = OSTERN[o];
      const f = (e && e[3]) || (o < 0 ? 'v' : o >= 49 && o <= 55 ? 'r' : 'w');
      if (o === 0 || o === 49) return [N(1, 1, f, e[1], e[0], 'sonntag'), z];
      if (o >= -3 && o < 0) return [N(2, 1, f, e[1], e[0]), z];
      if (o === 39 || o >= 56) return [N(3, 1, f, e[1], e[0], o === 56 ? 'sonntag' : ''), z];
      if (wt === 0) return [N(e[2] === 1 ? 6 : 14, e[2], f, e[1], e[0], 'sonntag'), z];
      if (e && e[2] === 1) return [N(o === 48 ? 9 : o > 0 ? 10 : 7, 1, f, e[1], e[0], o === 48 ? 'vigil' : 'feria'), z];
      if (e && e[2] === 2) return [N(o === 38 ? 21 : 17, 2, f, e[1], e[0], 'feria'), z];
      if (o >= -46 && o < 0) return [N(22, 3, f, null, e[0], 'feria'), z];
      const sonntag = OSTERN[Math.floor(o / 7) * 7];
      return samstag(f, o < 0 ? COMMUNE.BV : 'Sir 24,14-16/Joh 19,25-27', z) || [N(29, 4, f, e ? e[1] || null : null, (e || sonntag)[0], 'feria'), z];
    }
    // Zeit nach Pfingsten: Der letzte Sonntag hat immer die letzte Messe, davor füllen die übrigen Sonntage nach Erscheinung auf
    const z = 'Zeit nach Pfingsten', w = Math.floor((o - 49) / 7), letzter = tage(add(adv, -7), E) / 7 - 7;
    const so = w === letzter ? LETZTER : w <= 23 ? PFINGSTEN[w - 1] : ERSCHEINUNG[5 - (letzter - 1 - w)];
    if (mo === 10 && wt === 0 && tm >= 25) return [N(3, 1, 'w', 'Christkönig', 'Kol 1,12-20/Joh 18,33-37'), z];
    if (wt === 0) return [N(14, 2, 'g', w === letzter ? 'Letzter Sonntag nach Pfingsten' : w + '. Sonntag nach Pfingsten', so, 'sonntag'), z];
    const quatember = add(D(y, 9, 15), (7 - D(y, 9, 15).getDay()) % 7), q = tage(d, quatember);
    if (q === 3) return [N(17, 2, 'v', 'Quatembermittwoch im September', 'Am 9,13-15/Neh 8,1-10/Mk 9,16-28', 'feria'), z];
    if (q === 5) return [N(17, 2, 'v', 'Quatemberfreitag im September', 'Hos 14,2-10/Lk 7,36-50', 'feria'), z];
    if (q === 6) return [N(17, 2, 'v', 'Quatembersamstag im September', 'Lev 23,26-32/Lev 23,39-43/Mi 7,14.16.18-20/Sach 8,14-19/Dan 3,47-51/Hebr 9,2-12/Lk 13,6-17', 'feria'), z];
    return samstag('g', COMMUNE.BV, z) || [N(29, 4, 'g', null, so, 'feria'), z];
  }
  function festAm(d) {
    let k = schluessel(d); const y = d.getFullYear(), schalt = new Date(y, 1, 29).getMonth() === 1;
    if (schalt && d.getMonth() === 1 && d.getDate() >= 24) { const t = d.getDate(); if (t === 24) return null; k = '2-' + (t - 1); }
    const f = FESTE[k]; if (!f) return null;
    const kl = +f[0][0], vigil = f[0].includes('-'), art = f[0].slice(1).replace(/[^LM]/g, '');
    const p = kl === 1 ? (art === 'M' ? 4 : k === '1-1' ? 5 : k === '1-6' ? 3 : 11) : kl === 2 ? (vigil ? 21 : art === 'L' || k === '1-13' ? 13 : 15) : kl === 3 ? (vigil ? 27 : 23) : 40;
    return { p, k: kl, f: f[0].slice(1).replace(/[^a-z]/g, ''), n: f[2], m: f[1], art: vigil ? 'vigil' : 'fest', text: f[3] === undefined ? k : f[3] };
  }
  // Feste erster Klasse, die an ihrem Tag weichen müssen, rücken auf den nächsten freien Tag
  const verlegtImJahr = {};
  function verlegt(y) {
    if (verlegtImJahr[y]) return verlegtImJahr[y];
    const r = {}, E = add(window.lumenOstern(y), 0); E.setHours(12);
    const frei = d => !r[iso(d)] && Math.min(temporale(d)[0].p, (festAm(d) || { p: 99 }).p) > 21;
    for (const [mo, tg] of [[3, 25], [3, 19], [5, 1], [6, 24], [6, 29], [7, 1], [9, 29], [11, 1]]) {
      let d = D(y, mo, tg); const f = festAm(d);
      if (temporale(d)[0].p > f.p) continue;
      if (mo === 3 && tg === 25 && tage(d, E) >= -7) d = add(E, 8);
      do { if (frei(d)) break; d = add(d, 1); } while (true);
      r[iso(d)] = f;
    }
    let s = D(y, 11, 2); if (s.getDay() === 0) s = add(s, 1);
    r[iso(s)] = { p: 8, k: 1, f: 's', n: 'Allerseelen', m: SEELEN, art: 'fest', text: '11-2' };
    return verlegtImJahr[y] = r;
  }
  function tag(date) {
    const d = D(date.getFullYear(), date.getMonth() + 1, date.getDate()), [t, zeit] = temporale(d), v = verlegt(d.getFullYear())[iso(d)], f = festAm(d);
    const eigen = f && (f.p !== 11 || t.p > 11) ? f : null; // ein verlegtes Fest zählt an seinem alten Tag nicht
    const [a, b] = [t, eigen, v].filter(Boolean).sort((x, y) => x.p - y.p), sieger = a.p === 40 ? t : a;
    const neben = [eigen, v].filter(x => x && x !== sieger && x.art !== 'vigil').sort((x, y) => x.p - y.p)[0] || null;
    return { d, zeit, t, sieger, neben };
  }
  function stellen(m, d) {
    let s = COMMUNE[m] || m;
    if (/^M\do$/.test(m)) { const o = tage(d, add(window.lumenOstern(d.getFullYear()), 0)); s = o >= 0 && o <= 55 ? COMMUNE.MO : COMMUNE[m.slice(0, 2)]; }
    return s.replace(/^S:/, STATUIT);
  }
  const BUCH = { Gen: 1, Ex: 2, Lev: 3, Num: 4, Dtn: 5, '1 Kön': 11, '2 Kön': 12, Neh: 16, Tob: 17, Jdt: 18, Est: 19, Spr: 22, Hld: 24, Weish: 25, Sir: 26, Jes: 27, Jer: 28, Ez: 31, Dan: 32, Hos: 33, Joel: 34, Am: 35, Jona: 37, Mi: 38, Sach: 43, Mal: 44, '2 Makk': 46,
    Mt: 47, Mk: 48, Lk: 49, Joh: 50, Apg: 51, 'Röm': 52, '1 Kor': 53, '2 Kor': 54, Gal: 55, Eph: 56, Phil: 57, Kol: 58, '1 Thess': 59, '2 Thess': 60, '1 Tim': 61, '2 Tim': 62, Tit: 63, Hebr: 65, Jak: 66, '1 Petr': 67, '2 Petr': 68, '1 Joh': 69, Offb: 73 };
  function bereiche(s) {
    const [, buch, rest] = /^((?:\d )?\S+) (.+)$/.exec(s), l = [];
    for (const teil of rest.split('; ')) { const [k, vs] = teil.split(','); for (const v of vs.split('.')) { const [a, z] = v.split('-'); l.push([+k, +a, +k, +(z || a)]); } }
    return [BUCH[buch], l];
  }
  const FARBE = { w: 'weiss', r: 'rot', g: 'grün', v: 'violett', ro: 'rosa', s: 'schwarz' };
  function kirchenjahr1962(date) {
    const { d, zeit, sieger: s, neben } = tag(date), fest = s.k <= 2 || s !== undefined && s.art !== 'fest' ? s.n || null : null;
    const heilige = !fest && s.art === 'fest' ? s.n : neben ? neben.n : '';
    return { zeit, farbe: FARBE[s.f], farbCode: s.f, fest, rang: !fest ? '' : s.art === 'sonntag' ? 'S' : s.k === 1 ? 'H' : s.k === 2 ? 'F' : 'G', heilige, gedenken: !!heilige && !!neben && heilige === neben.n,
      fasten: neues(date).fasten, sonntag: d.getDay() === 0 };
  }
  function lesungen1962(date) {
    const { d, sieger } = tag(date), m = stellen(sieger.m, d), namen = MESSEN[m], r = [];
    m.split('//').forEach((messe, i) => {
      const l = messe.split('/');
      l.forEach((s, j) => { const [b, v] = bereiche(s); r.push([j === l.length - 1 ? 'ev' : j === l.length - 2 ? 'l1' : 'l0', s, b, v, namen ? namen[i] : '']); });
    });
    return { r };
  }

  // ---------- Wahl der Messordnung und gemeinsamer Zugang für alle Seiten ----------
  const neues = window.lumenKirchenjahr;
  window.lumenMesse = ar => { // gilt nur in der Ausrichtung «Katholisch»
    if ((ar || window.lumenAusrichtung || 'katholisch') !== 'katholisch') return 'neu';
    try { const w = localStorage.getItem(SP); return w === '1962' || w === 'neu' ? w : STANDARD; } catch { return STANDARD; }
  };
  window.lumenMesseWaehlen = w => { try { localStorage.setItem(SP, w); } catch {} };
  window.lumenKirchenjahrNeu = neues;
  window.lumenKirchenjahr = date => window.lumenMesse() === '1962' ? kirchenjahr1962(date) : neues(date);
  window.lumenLesungen = (date, ar) => window.lumenMesse(ar) === '1962' ? lesungen1962(date) : (window.LUMEN_LESUNGEN || {})[iso(date)];
  // Überschrift einer Lesung, z. B. «Epistel»: Briefe heissen in der überlieferten Messe Epistel, alles andere Lesung
  window.lumenLesungsname = r => {
    if (window.lumenMesse() !== '1962') return { l1: 'Erste Lesung', ps: 'Antwortpsalm', l2: 'Zweite Lesung', ev: 'Evangelium' }[r[0]] || 'Lesung';
    return r[0] === 'ev' ? 'Evangelium' : r[2] >= 52 && r[2] <= 72 ? 'Epistel' : 'Lesung';
  };
  // Heilige des neuen Kalenders, die 1962 an einem anderen Tag stehen oder erst später heiliggesprochen wurden
  const NICHT_1962 = ['1-2', '1-3', '1-4', '1-7', '2-17', '2-20', '2-21', '3-2', '4-7', '4-10', '4-15', '6-3', '6-27', '7-9', '7-13', '9-13', '10-12', '10-22', '12-1', '12-9', '12-14', '12-30'];
  window.lumenHeiliger = date => {
    const H = window.LUMEN_HEILIGE || {}, h = H[schluessel(date)] || null;
    if (window.lumenMesse() !== '1962') return h;
    const { sieger, neben } = tag(date), s = sieger.text !== undefined ? sieger : neben;
    if (!s) return NICHT_1962.includes(schluessel(date)) ? null : h;
    return s.text && H[s.text] ? [s.n, H[s.text][1]] : [s.n, ''];
  };
  window.lumenMesse1962 = { kirchenjahr: kirchenjahr1962, lesungen: lesungen1962 };
})();
