// Öffentliche Endungsliste (Public Suffix List) für die Passwort-Zuordnung: welche Adressen zur selben Seite gehören.
// Gebündelt nach lib/psl-bundle.js (node build/build.mjs), weil die App keine node_modules mitliefert.
const { getDomain } = require('tldts');
module.exports = { registrierbar: host => getDomain(String(host || ''), { allowPrivateDomains: true }) };
