// In echtem Electron (21.12.): Menschen-Prüfungen bleiben unverändert, Bilder dort trotzdem ausgeblendet; Passkey anlegen und damit anmelden.
// xvfb-run -a node test/pruefung-passkeys-electron-test.js   (braucht Playwright und openssl; alle Adressen zeigen auf einen Testserver)
const assert = require('assert'), crypto = require('crypto'), fs = require('fs'), os = require('os'), path = require('path'), https = require('https');
const { _electron } = require('playwright');
const w = ms => new Promise(r => setTimeout(r, ms));
const MESSEN = `const nat=f=>/\\[native code\\]/.test(Function.prototype.toString.call(f)),g=(o,k)=>{const d=Object.getOwnPropertyDescriptor(o,k);return d.get||d.value};
window.erg={schatten:nat(Element.prototype.attachShadow),marken:nat(g(NavigatorUAData.prototype,'brands')),rechte:nat(Permissions.prototype.query),sprache:nat(window.SpeechRecognition),passkey:nat(navigator.credentials.get),
chrome:navigator.userAgentData.brands.some(b=>b.brand==='Google Chrome')};`;
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
(async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-pruef-')), k = path.join(home, 'k.pem'), c = path.join(home, 'c.pem');
  require('child_process').execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', k, '-out', c, '-days', '2', '-subj', '/CN=test'], { stdio: 'ignore' });
  fs.mkdirSync(path.join(home, '.config'), { recursive: true });
  let geladen = 0;
  const srv = https.createServer({ key: fs.readFileSync(k), cert: fs.readFileSync(c) }, (q, r) => {
    const h = q.headers.host.split(':')[0];
    if (q.url.endsWith('.png')) { r.setHeader('content-type', 'image/png'); return r.end(PNG); }
    if (q.url.endsWith('api.js')) { r.setHeader('content-type', 'application/javascript'); return r.end("{const e=document.createElement('div');document.body.append(e);const s=e.attachShadow({mode:'closed'});window.tsZu=e.shadowRoot===null;const i=new Image();i.src='/t.png';s.append(i);window.tsBild=i}"); }
    r.setHeader('content-type', 'text/html; charset=utf-8');
    if (h === 'challenges.cloudflare.com') return r.end(`<body><script>${MESSEN}</script>`);
    if (q.url === '/pruefung') { geladen++; r.statusCode = 403; r.setHeader('cf-mitigated', 'challenge'); }
    r.end(`<title>T</title><body><h1>Seite</h1><div id=h></div><script>${MESSEN}const s=document.getElementById('h').attachShadow({mode:'closed'});window.zu=document.getElementById('h').shadowRoot===null;window.bild=new Image();bild.src='/b.png';s.append(bild)</script><script src="https://challenges.cloudflare.com/turnstile/v0/api.js"></script><iframe src="https://challenges.cloudflare.com/cdn-cgi/x"></iframe>`);
  }).listen(0);
  const app = await _electron.launch({ executablePath: require('electron'), args: ['--no-sandbox', '--password-store=basic', '--ignore-certificate-errors', '--no-proxy-server', '--host-resolver-rules=MAP * 127.0.0.1:' + srv.address().port, path.join(__dirname, '..')], env: { ...process.env, HOME: home, XDG_CONFIG_HOME: path.join(home, '.config'), LUMEN_TEST: '1' } });
  const oeffnen = async u => { if (process.env.LAUT) console.log('öffnen', u); await app.evaluate((_, u) => { global.__lumenTest.newTab(u); }, u); await w(3500); };
  const js = (u, code, rahmen) => app.evaluate(({ webContents }, [u, code, rahmen]) => { const wc = webContents.getAllWebContents().find(x => x.getURL() === u); const f = rahmen ? wc.mainFrame.framesInSubtree.find(x => x.url.startsWith(rahmen)) : wc.mainFrame; return f.executeJavaScript(code); }, [u, code, rahmen]);
  const klick = u => app.evaluate(({ webContents }, u) => { const wc = webContents.getAllWebContents().find(x => x.getURL() === u); for (const type of ['mouseDown', 'mouseUp']) wc.sendInputEvent({ type, x: 5, y: 5, button: 'left', clickCount: 1 }); }, u);
  try {
    await w(6000);
    await app.evaluate(({ BrowserWindow }) => { for (const x of BrowserWindow.getAllWindows()) if (/wizard/.test(x.webContents.getURL())) x.close(); });
    await app.evaluate(({ dialog, safeStorage }) => { if (process.platform === 'linux') safeStorage.setUsePlainTextEncryption(true); global.__dialoge = []; global.__antwort = 0; dialog.showMessageBox = async (...a) => { global.__dialoge.push(a[a.length - 1].message); return { response: global.__antwort }; }; });
    const natuerlich = { schatten: true, marken: true, rechte: true, sprache: true, passkey: true, chrome: false };
    // 1. Prüfseite und Prüffeld: nichts verändert, Bilder auch im geschlossenen Bereich unsichtbar, einmal frisch geladen
    const P = 'https://geschuetzt.example/pruefung', N = 'https://www.shop.example/konto', CF = 'https://challenges.cloudflare.com/';
    await oeffnen(P);
    assert.deepStrictEqual(await js(P, 'erg'), natuerlich, 'Prüfseite unverändert'); assert.strictEqual(await js(P, 'zu'), true);
    assert.deepStrictEqual(await js(P, 'erg', CF), natuerlich, 'Prüffeld unverändert');
    assert.strictEqual(await js(P, 'bild.style.setProperty("opacity","1","important"),bild.style.setProperty("filter","none","important"),getComputedStyle(bild).opacity+getComputedStyle(bild).filter'), '0blur(40px)', 'Seite kann Bilder nicht sichtbar machen');
    assert.strictEqual(geladen, 2, 'genau einmal neu geladen');
    // 2. Normale Seite: Schutz wie bisher, eingebettetes Prüffeld unverändert, dessen geschlossener Bereich bleibt unscharf
    await oeffnen(N);
    assert.deepStrictEqual(await js(N, 'erg', CF), natuerlich, 'eingebettetes Prüffeld unverändert');
    assert.strictEqual(await js(N, 'zu'), false, 'Schattenbereiche normaler Seiten bleiben prüfbar'); assert.strictEqual(await js(N, 'tsZu'), true);
    assert.strictEqual(await js(N, 'getComputedStyle(tsBild).filter'), 'blur(28px)', 'Ungeprüftes bleibt unscharf');
    // 3. Passkeys
    await app.evaluate(() => { global.__lumenBio = { da: () => true, pruefen: async t => { global.__dialoge.push('bio: ' + t); return global.__bioOk !== false; } }; });
    const neu = "navigator.credentials.create({publicKey:{challenge:new Uint8Array([1,2,3]),rp:{name:'Shop',id:'shop.example'},user:{id:new Uint8Array([7]),name:'lukas',displayName:'Lukas'},pubKeyCredParams:[{type:'public-key',alg:-7}],extensions:{credProps:true}}}).then(c=>({art:c instanceof PublicKeyCredential&&c.response instanceof AuthenticatorAttestationResponse,j:c.toJSON(),n:c.rawId.byteLength,z:c.getClientExtensionResults()}),e=>e.name)";
    const holen = "navigator.credentials.get({publicKey:{challenge:new Uint8Array([4,5,6]),rpId:RP}}).then(c=>({j:c.toJSON(),art:c.response instanceof AuthenticatorAssertionResponse}),e=>e.name)";
    const N2 = N + '2', F = 'https://fremd.example/x', E = 'https://www.shop.example/ohne-klick';
    await oeffnen(E); assert.strictEqual(await js(E, neu), 'NotAllowedError', 'nie ohne Klick'); assert.strictEqual((await app.evaluate(() => global.__dialoge)).length, 0);
    await oeffnen(N2); await klick(N2); await w(200);
    assert.strictEqual(await js(N2, 'PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()'), true, 'Touch ID gemeldet');
    const a = await js(N2, neu); assert.ok(a.art && a.n === 32 && a.z.credProps.rk, JSON.stringify(a));
    const g = await js(N2, holen.replace('RP', "'shop.example'")); assert.ok(g.art);
    const B = s => Buffer.from(s, 'base64url'), pub = crypto.createPublicKey({ key: B(a.j.response.publicKey), format: 'der', type: 'spki' });
    assert.ok(crypto.verify('sha256', Buffer.concat([B(g.j.response.authenticatorData), crypto.createHash('sha256').update(B(g.j.response.clientDataJSON)).digest()]), pub, B(g.j.response.signature)), 'Anmeldung gültig');
    assert.strictEqual(JSON.parse(B(g.j.response.clientDataJSON)).origin, 'https://www.shop.example');
    await oeffnen(F); await klick(F); await w(200);
    assert.strictEqual(await js(F, holen.replace('RP', "'shop.example'")), 'SecurityError', 'fremde Seite');
    assert.strictEqual(await js(F, holen.replace('RP', "'fremd.example'")), 'NotAllowedError'); assert.ok((await app.evaluate(() => global.__dialoge)).some(x => /noch kein Passkey für fremd\.example/.test(x)));
    const vorher = (await app.evaluate(() => global.__dialoge)).length;
    assert.strictEqual(await js(F, holen.replace('RP', "'fremd.example'")), 'NotAllowedError'); assert.strictEqual((await app.evaluate(() => global.__dialoge)).length, vorher, 'nach Absage keine Fragen-Flut');
    await app.evaluate(() => { global.__bioOk = false; }); await klick(N2); await w(200);
    assert.strictEqual(await js(N2, holen.replace('RP', "'shop.example'")), 'NotAllowedError', 'ohne Finger keine Anmeldung');
    // Seite bricht ihre Anfrage ab und fragt sofort neu (zweiter Klick): Die neue wartet auf das alte Fenster von Touch ID, statt still abgelehnt zu werden
    await app.evaluate(() => { global.__bioOk = true; global.__lumenBio.pruefen = async t => { global.__dialoge.push('bio: ' + t); await new Promise(r => setTimeout(r, 1200)); return global.__bioOk; }; }); await klick(N2); await w(200);
    const zweimal = "(async()=>{const c=new AbortController(),q={challenge:new Uint8Array([4,5,6]),rpId:'shop.example'};const a=navigator.credentials.get({signal:c.signal,publicKey:q}).then(()=>'ok',e=>e.name);await new Promise(r=>setTimeout(r,300));c.abort();return [await a,await navigator.credentials.get({publicKey:q}).then(()=>'ok',e=>e.name)]})()";
    assert.deepStrictEqual(await js(N2, zweimal), ['AbortError', 'ok'], 'nach Abbruch gleich nochmals');
    await app.evaluate(() => { global.__bioOk = false; }); await klick(N2); await w(200);
    assert.deepStrictEqual(await js(N2, zweimal), ['AbortError', 'NotAllowedError'], 'Nein beim alten Fenster gilt auch für die neue Anfrage');
    console.log('pruefung-passkeys-electron-test: ok');
  } finally { await app.close().catch(() => {}); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
