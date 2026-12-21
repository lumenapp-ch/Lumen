// Mail-Ausgang: Lumen meldet sich nur über eine verschlüsselte Verbindung an (lokale Test-Server).
// node test/mail-ausgang-test.js
const net = require('net'), tls = require('tls'), fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync, spawnSync } = require('child_process');

if (!process.env.LUMEN_MAIL_TEST) { // eigenes Zertifikat für «localhost», dem nur dieser Test vertraut
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-mail-'));
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-subj', '/CN=localhost', '-addext', 'subjectAltName=DNS:localhost', '-keyout', dir + '/key.pem', '-out', dir + '/cert.pem'], { stdio: 'ignore' });
  const r = spawnSync(process.execPath, [__filename], { stdio: 'inherit', env: { ...process.env, LUMEN_MAIL_TEST: dir, NODE_EXTRA_CA_CERTS: dir + '/cert.pem' } });
  fs.rmSync(dir, { recursive: true, force: true });
  process.exit(r.status === null ? 1 : r.status);
}

const mail = require('../lib/mail-bundle');
const dir = process.env.LUMEN_MAIL_TEST;
const ctx = tls.createSecureContext({ key: fs.readFileSync(dir + '/key.pem'), cert: fs.readFileSync(dir + '/cert.pem') });

// Kleiner SMTP-Server; merkt sich, ob eine Anmeldung offen oder verschlüsselt ankam
function server(mitTls) {
  const st = { offen: 0, sicher: 0, mails: 0 };
  const bedienen = (s, sicher) => {
    let daten = false;
    s.on('error', () => {});
    s.on('data', function lesen(d) {
      const t = d.toString();
      if (daten) { if (t.endsWith('\r\n.\r\n')) { daten = false; st.mails++; s.write('250 ok\r\n'); } return; }
      if (/^EHLO/i.test(t)) s.write('250-localhost\r\n' + (mitTls && !sicher ? '250-STARTTLS\r\n' : '') + '250 AUTH PLAIN LOGIN\r\n');
      else if (/^STARTTLS/i.test(t)) {
        if (!mitTls) return s.write('502 nein\r\n');
        s.removeListener('data', lesen);
        s.write('220 los\r\n', () => bedienen(new tls.TLSSocket(s, { isServer: true, secureContext: ctx }), true));
      } else if (/^AUTH/i.test(t)) { st[sicher ? 'sicher' : 'offen']++; s.write('235 ok\r\n'); }
      else if (/^DATA/i.test(t)) { daten = true; s.write('354 los\r\n'); }
      else s.write('250 ok\r\n');
    });
  };
  const srv = net.createServer(s => { s.write('220 localhost\r\n'); bedienen(s, false); });
  return new Promise(r => srv.listen(0, 'localhost', () => r({ st, srv, port: srv.address().port })));
}

(async () => {
  let fehler = 0;
  const pruefe = (name, ok) => { if (!ok) { fehler++; console.log('FEHLER', name); } };
  const m = { to: 'b@example.ch', subject: 'Test', text: 'Hallo' };
  for (const mitTls of [false, true]) {
    const { st, srv, port } = await server(mitTls);
    let geschickt = false, grund = '';
    try { await mail.send({ user: 'a@example.ch', pass: 'test', smtpHost: 'localhost', smtpPort: port }, m); geschickt = true; } catch (e) { grund = e.message; }
    srv.close();
    pruefe('nie offen angemeldet', st.offen === 0);
    if (mitTls) pruefe('verschlüsselt gesendet ' + grund, geschickt && st.sicher === 1 && st.mails === 1);
    else pruefe('ohne Verschlüsselung nicht gesendet', !geschickt && st.mails === 0);
  }
  console.log(fehler ? fehler + ' Fehler' : 'mail-ausgang-test: ok');
  process.exit(fehler ? 1 : 0);
})();
