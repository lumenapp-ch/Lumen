// Ein Update, das ein neueres macOS braucht, darf nicht installiert werden: node test/update-macos-test.js
const assert = require('assert');
const { macosReicht } = require('../lib/updater');
assert.equal(macosReicht('13.0', '12.7.6\n'), false);
assert.equal(macosReicht('13.0', '13.0'), true);
assert.equal(macosReicht('13.0\n', '15.2\n'), true);
assert.equal(macosReicht('13.3', '13.2.1'), false);
assert.equal(macosReicht('13', '13.0.1'), true);
assert.equal(macosReicht(undefined, '12.0'), true); // älteres Manifest ohne Angabe
assert.equal(macosReicht('13.0', ''), true); // Version nicht lesbar
console.log('update-macos-test: ok');
