// Passwort des Mac-Kontos prüfen, nur auf einem Mac: node test/mac-passwort-test.js <Testkonto> <Passwort>
const { pruefen } = require('../lib/mac-passwort');
const [name, pw] = process.argv.slice(2);
(async () => {
  const ist = [await pruefen(name, pw), await pruefen(name, pw + 'x'), await pruefen(name, ''), await pruefen('gibtsnicht-lumen', pw)];
  const ok = JSON.stringify(ist) === JSON.stringify([true, false, false, false]);
  console.log(ok ? 'mac-passwort-test: ok' : 'FEHLER ' + JSON.stringify(ist));
  process.exit(ok ? 0 : 1);
})();
