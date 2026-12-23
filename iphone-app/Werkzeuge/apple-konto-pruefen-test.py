#!/usr/bin/env python3
"""Prüft apple-konto-pruefen.py gegen einen nachgebauten Apple-Server, mit selbst erzeugten Schlüsseln (kein Konto nötig)."""
import base64, http.server, json, os, subprocess, sys, tempfile, threading, urllib.parse
from pathlib import Path

HIER = Path(__file__).resolve().parent
T = Path(tempfile.mkdtemp())
sh = lambda *a: subprocess.run(a, check=True, capture_output=True).stdout
sh('openssl', 'genpkey', '-algorithm', 'EC', '-pkeyopt', 'ec_paramgen_curve:P-256', '-out', f'{T}/k.p8')
sh('openssl', 'pkey', '-in', f'{T}/k.p8', '-pubout', '-out', f'{T}/k.pub')
sh('openssl', 'req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '400', '-keyout', f'{T}/m.key', '-out', f'{T}/m.crt',
   '-subj', '/CN=Developer ID Application: Muster Person (TEAM123456)/OU=TEAM123456')
sh('openssl', 'pkcs12', '-export', '-inkey', f'{T}/m.key', '-in', f'{T}/m.crt', '-out', f'{T}/m.p12', '-passout', 'pass:geheim')
stand = {}


def echt(kopf):
    """Unterschrift des JWT mit dem öffentlichen Schlüssel nachrechnen"""
    text, _, sig = kopf.removeprefix('Bearer ').rpartition('.')
    r = base64.urlsafe_b64decode(sig + '==')
    if len(r) != 64:
        return False
    zahl = lambda b: (lambda z: b'\x02' + bytes([len(z)]) + z)((b'\0' if b[0] & 0x80 else b'') + b)
    kurz = lambda b: b.lstrip(b'\0') or b'\0'
    d = zahl(kurz(r[:32])) + zahl(kurz(r[32:]))
    (T / 's').write_bytes(b'\x30' + bytes([len(d)]) + d)
    return subprocess.run(['openssl', 'dgst', '-sha256', '-verify', f'{T}/k.pub', '-signature', f'{T}/s'], input=text.encode(), capture_output=True).returncode == 0


class Apple(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a): pass

    def do_GET(self):
        pfad = urllib.parse.urlparse(self.path).path
        code, daten = stand.get(pfad, (200, None))
        if not echt(self.headers['Authorization']):
            code, daten = 401, {'errors': [{'code': 'NOT_AUTHORIZED'}]}
        elif daten is None:
            daten = {'data': {
                '/v1/apps': [{'attributes': {'bundleId': 'ch.lumenapp.lumen'}}],
                '/v1/bundleIds': [{'id': str(n), 'attributes': {'identifier': 'ch.lumenapp.lumen' + e, 'seedId': 'TEAM123456'}} for n, e in enumerate(['', '.Sperrliste', '.Widgets'])],
                '/v1/bundleIds/0/bundleIdCapabilities': [{'attributes': {'capabilityType': 'DECLARED_AGE_RANGE'}}, {'attributes': {'capabilityType': 'APP_GROUPS'}}],
                '/v1/bundleIds/2/bundleIdCapabilities': [{'attributes': {'capabilityType': 'APP_GROUPS'}}],
            }.get(pfad, [])}
        self.send_response(code); self.end_headers(); self.wfile.write(json.dumps(daten).encode())


srv = http.server.HTTPServer(('127.0.0.1', 0), Apple)
threading.Thread(target=srv.serve_forever, daemon=True).start()
gut = {'APPSTORE_KEY_ID': 'ABCDE12345', 'APPSTORE_ISSUER_ID': '12345678-1234-1234-1234-123456789abc', 'APPSTORE_KEY_P8': (T / 'k.p8').read_text(),
       'APPLE_TEAM_ID': 'TEAM123456', 'LUMEN_DEVID_P12': base64.b64encode((T / 'm.p12').read_bytes()).decode(), 'LUMEN_DEVID_P12_PASS': 'geheim'}


def lauf(soll, code=1, antworten={}, **anders):
    stand.clear(); stand.update(antworten)
    env = {k: v for k, v in os.environ.items() if k.lower() not in ('http_proxy', 'https_proxy')}
    r = subprocess.run([sys.executable, HIER / 'apple-konto-pruefen.py'], capture_output=True, text=True,
                       env={**env, **gut, 'LUMEN_ASC_BASIS': f'http://127.0.0.1:{srv.server_port}', 'NO_PROXY': '*', **anders})
    aus = r.stdout + r.stderr
    assert r.returncode == code and soll in aus, aus
    assert 'Muster' not in aus and 'BEGIN' not in aus.replace('BEGIN und END', ''), 'Name oder Schlüssel im Protokoll:\n' + aus


for _ in range(20):   # Unterschriften mit führenden Nullen kommen zufällig vor
    lauf('Alles bereit', 0)
lauf('Secret APPSTORE_KEY_ID fehlt', APPSTORE_KEY_ID='')
lauf('APPSTORE_KEY_P8 sieht falsch aus', APPSTORE_KEY_P8='abc')
lauf('lässt sich nicht lesen', APPSTORE_KEY_P8='-----BEGIN PRIVATE KEY-----\nxx\n-----END PRIVATE KEY-----')
lauf('fehlt die App', antworten={'/v1/apps': (200, {'data': []})})
lauf('Safari-Sperrliste fehlt', antworten={'/v1/bundleIds': (200, {'data': []})})
lauf('Widgets fehlt «App Groups»', antworten={'/v1/bundleIds/2/bundleIdCapabilities': (200, {'data': []})})
lauf('Zustimmung zu einem Vertrag', antworten={'/v1/apps': (403, {'errors': [{'code': 'FORBIDDEN.REQUIRED_AGREEMENTS_MISSING_OR_EXPIRED'}]})})
lauf('Apple lehnt den Schlüssel ab', antworten={'/v1/apps': (401, {})})
lauf('keine Zertifikate anlegen', antworten={'/v1/certificates': (403, {})})
lauf('APPLE_TEAM_ID passt nicht', APPLE_TEAM_ID='TEAM999999')
lauf('Passwort im Secret', LUMEN_DEVID_P12_PASS='falsch')
lauf('LUMEN_DEVID_P12 fehlt', LUMEN_DEVID_P12='')
print('ok: Apple-Konto prüfen')
