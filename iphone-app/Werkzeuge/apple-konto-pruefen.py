#!/usr/bin/env python3
"""Prüft, ob das Apple-Entwicklerkonto für TestFlight und die Mac-Beglaubigung fertig eingerichtet ist. Liest nur, ändert bei Apple nichts.

Umgebung: APPSTORE_KEY_ID, APPSTORE_ISSUER_ID, APPSTORE_KEY_P8, APPLE_TEAM_ID, LUMEN_DEVID_P12, LUMEN_DEVID_P12_PASS
Gibt nie einen Schlüssel und nie den Namen aus dem Zertifikat aus: Die Protokolle auf GitHub sind öffentlich.
"""
import base64, json, os, re, subprocess, sys, tempfile, time, urllib.error, urllib.parse, urllib.request

APP = 'ch.lumenapp.lumen'
IDS = {APP: 'die App', APP + '.Sperrliste': 'die Safari-Sperrliste', APP + '.Widgets': 'die Widgets'}
fehlt = []


def ok(t): print('✓ ' + t)
def nein(t): fehlt.append(t); print('✗ ' + t)
def hinweis(t): print('· ' + t)
def b64(b): return base64.urlsafe_b64encode(b).rstrip(b'=').decode()


def der_zu_roh(d):
    """ECDSA-Unterschrift von openssl (DER) in die 64 Bytes, die JWT verlangt"""
    i = 3 if d[1] & 0x80 else 2
    teile = []
    for _ in range(2):
        n = d[i + 1]
        teile.append(d[i + 2:i + 2 + n].lstrip(b'\0').rjust(32, b'\0'))
        i += 2 + n
    return b''.join(teile)


def token(kid, iss, p8):
    kopf = b64(json.dumps({'alg': 'ES256', 'kid': kid, 'typ': 'JWT'}).encode())
    jetzt = int(time.time())
    text = kopf + '.' + b64(json.dumps({'iss': iss, 'iat': jetzt, 'exp': jetzt + 600, 'aud': 'appstoreconnect-v1'}).encode())
    with tempfile.NamedTemporaryFile('w', suffix='.p8') as f:   # nur für diesen Benutzer lesbar, danach weg
        f.write(p8.strip() + '\n'); f.flush()
        r = subprocess.run(['openssl', 'dgst', '-sha256', '-sign', f.name], input=text.encode(), capture_output=True)
    if r.returncode:
        raise ValueError
    return text + '.' + b64(der_zu_roh(r.stdout))


def holen(tok, pfad, **q):
    basis = os.environ.get('LUMEN_ASC_BASIS', 'https://api.appstoreconnect.apple.com')
    url = basis + pfad + ('?' + urllib.parse.urlencode(q) if q else '')
    with urllib.request.urlopen(urllib.request.Request(url, headers={'Authorization': 'Bearer ' + tok}), timeout=30) as r:
        return json.load(r)


def iphone():
    print('iPhone-App (App Store und TestFlight)')
    w = {k: os.environ.get(k, '').strip() for k in ('APPSTORE_KEY_ID', 'APPSTORE_ISSUER_ID', 'APPSTORE_KEY_P8', 'APPLE_TEAM_ID')}
    muster = {
        'APPSTORE_KEY_ID': (r'[A-Z0-9]{10}', 'zehn Zeichen, steht in der Liste der Schlüssel unter «Schlüssel-ID»'),
        'APPSTORE_ISSUER_ID': (r'[0-9a-fA-F]{8}(-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}', 'lange Kennung mit Bindestrichen, steht über der Liste der Schlüssel'),
        'APPSTORE_KEY_P8': (r'-----BEGIN PRIVATE KEY-----.+-----END PRIVATE KEY-----', 'ganzer Inhalt der .p8-Datei samt der Zeilen mit BEGIN und END'),
        'APPLE_TEAM_ID': (r'[A-Z0-9]{10}', 'zehn Zeichen, steht auf developer.apple.com unter Mitgliedschaft'),
    }
    gut = True
    for k, (m, wo) in muster.items():
        if not w[k]:
            nein(f'Secret {k} fehlt ({wo})'); gut = False
        elif not re.fullmatch(m, w[k], re.S):
            nein(f'Secret {k} sieht falsch aus ({wo})'); gut = False
    if not gut:
        return
    ok('Alle vier Secrets sind da')
    try:
        tok = token(w['APPSTORE_KEY_ID'], w['APPSTORE_ISSUER_ID'], w['APPSTORE_KEY_P8'])
    except ValueError:
        return nein('Secret APPSTORE_KEY_P8 lässt sich nicht lesen: den ganzen Inhalt der .p8-Datei nochmals einfügen')
    try:
        apps = holen(tok, '/v1/apps', **{'filter[bundleId]': APP})['data']
        ok('Apple nimmt den Schlüssel an')
        if any(a['attributes'].get('bundleId') == APP for a in apps):
            ok('Die App ist in App Store Connect angelegt')
        else:
            nein(f'In App Store Connect fehlt die App mit der Bundle-ID {APP}')
        ids = {b['attributes']['identifier']: b for b in holen(tok, '/v1/bundleIds', limit=200)['data']}
        for i, name in IDS.items():
            if i not in ids:
                nein(f'Die Bundle-ID {i} für {name} fehlt (developer.apple.com, Identifiers)')
                continue
            ok(f'Bundle-ID für {name} ist da')
            if ids[i]['attributes'].get('seedId') not in (None, w['APPLE_TEAM_ID']):
                nein('Secret APPLE_TEAM_ID passt nicht zum Konto')
        if APP in ids:
            faehig = [c['attributes'].get('capabilityType', '') for c in holen(tok, f"/v1/bundleIds/{ids[APP]['id']}/bundleIdCapabilities")['data']]
            hinweis('Eingeschaltete Fähigkeiten der App: ' + (', '.join(sorted(faehig)) or 'keine'))
            for i in (APP, APP + '.Widgets'):
                f = faehig if i == APP else [c['attributes'].get('capabilityType', '') for c in holen(tok, f"/v1/bundleIds/{ids[i]['id']}/bundleIdCapabilities")['data']] if i in ids else ['APP_GROUPS']
                if 'APP_GROUPS' not in f:
                    nein(f'Bei der Bundle-ID {i} fehlt «App Groups» (gemeinsamer Speicher für die Widgets)')
            # Wie Apple die Altersabfrage in dieser Liste nennt, ist nicht dokumentiert: darum nur ein Hinweis
            if not any('AGE' in f and 'RANGE' in f for f in faehig):
                hinweis('Bitte nachsehen: Bei der Bundle-ID der App muss «Declared Age Range» angekreuzt sein, sonst scheitert das Hochladen')
        try:
            holen(tok, '/v1/certificates', limit=1)
        except urllib.error.HTTPError as e:
            if e.code != 403:
                raise
            nein('Der Schlüssel darf keine Zertifikate anlegen: In App Store Connect einen neuen Schlüssel mit der Rolle «Admin» machen')
    except urllib.error.HTTPError as e:
        text = e.read().decode('utf-8', 'replace')
        if 'AGREEMENT' in text.upper():
            nein('Apple wartet auf die Zustimmung zu einem Vertrag: auf developer.apple.com und in App Store Connect unter «Geschäftliches» anmelden und zustimmen')
        elif e.code == 401:
            nein('Apple lehnt den Schlüssel ab: Schlüssel-ID, Issuer-ID und .p8-Datei gehören nicht zusammen, oder der Schlüssel wurde widerrufen')
        elif e.code == 403:
            nein('Der Schlüssel hat zu wenig Rechte: In App Store Connect einen neuen Schlüssel mit der Rolle «Admin» machen')
        else:
            nein(f'Apple antwortet mit Fehler {e.code}. Später nochmals versuchen')
    except (urllib.error.URLError, TimeoutError):
        nein('Apple ist gerade nicht erreichbar. Später nochmals versuchen')


def mac():
    print('\nMac-App (Beglaubigung, keine Warnung mehr beim ersten Öffnen)')
    p12, pw = os.environ.get('LUMEN_DEVID_P12', ''), os.environ.get('LUMEN_DEVID_P12_PASS', '')
    if not p12:
        return nein('Secret LUMEN_DEVID_P12 fehlt (Zertifikat «Developer ID Application» als .p12, in Base64)')
    try:
        roh = base64.b64decode(re.sub(r'\s', '', p12), validate=True)
    except ValueError:
        return nein('Secret LUMEN_DEVID_P12 ist kein gültiges Base64')
    with tempfile.NamedTemporaryFile(suffix='.p12') as f:
        f.write(roh); f.flush()
        for alt in ([], ['-legacy']):
            r = subprocess.run(['openssl', 'pkcs12', '-in', f.name, '-passin', 'env:LUMEN_P12_PW', '-nodes', '-clcerts', *alt],
                               capture_output=True, env={**os.environ, 'LUMEN_P12_PW': pw})
            if r.returncode == 0:
                break
        else:
            return nein('Das Mac-Zertifikat lässt sich nicht öffnen: Passwort im Secret LUMEN_DEVID_P12_PASS prüfen')
    x = lambda *a: subprocess.run(['openssl', 'x509', '-noout', *a], input=r.stdout, capture_output=True)
    subj = x('-subject', '-nameopt', 'RFC2253').stdout.decode()
    if 'Developer ID Application' not in subj:
        return nein('Das Mac-Zertifikat ist das falsche: Es braucht «Developer ID Application»')
    if b'PRIVATE KEY' not in r.stdout:
        return nein('Im Mac-Zertifikat fehlt der private Schlüssel: in der Schlüsselbundverwaltung Zertifikat samt Schlüssel exportieren')
    if x('-checkend', str(30 * 86400)).returncode:
        return nein('Das Mac-Zertifikat ist abgelaufen oder läuft in den nächsten 30 Tagen ab')
    team = os.environ.get('APPLE_TEAM_ID', '').strip()
    if team and 'OU=' + team not in subj:
        return nein('Das Mac-Zertifikat gehört nicht zum Team im Secret APPLE_TEAM_ID')
    ok('Das Mac-Zertifikat ist in Ordnung')


if __name__ == '__main__':
    iphone(); mac()
    print()
    if fehlt:
        print(f'::warning::Noch {len(fehlt)} Punkt{"" if len(fehlt) == 1 else "e"} offen, siehe Protokoll')
        sys.exit(1)
    print('::notice::Alles bereit: Als Nächstes «Mac-Beglaubigung testen» und «iPhone an TestFlight senden» starten')
