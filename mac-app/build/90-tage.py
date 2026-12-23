#!/usr/bin/env python3
"""Baut den 90-Tage-Weg «reinheit» aus inhalte/90-tage/*.yaml in ui/programme[.l].json und ui/wege-ausrichtung[.l].json
(Bewegung je Woche aus bewegung.yaml), dazu die kurzen Kurse aus inhalte/kurse/ (meta.yaml, <kurs>.<fassung>.<l>.yaml).
Aufruf: python3 build/90-tage.py   (braucht PyYAML)"""
import json, os, yaml
H = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
Q = os.path.join(H, 'inhalte', '90-tage')
META = os.path.join(Q, 'meta.yaml')

K = os.path.join(H, 'inhalte', 'kurse')

def lies(name, ordner=Q):
    p = os.path.join(ordner, name)
    return yaml.safe_load(open(p, encoding='utf-8')) if os.path.exists(p) else None

def tag_json(d):
    x = {k: d[k] for k in ('t', 'v', 'i', 'vor', 'a', 'plan', 'apps', 'f', 'g', 'hilfe', 'ls', 'gs') if k in d and d[k] not in (None, {}, '')}
    return x

def baue(l):
    meta = (lies('meta.yaml') or {}).get(l)
    kath = lies(f'kath.{l}.yaml')
    if not meta or not kath: return False
    assert len(kath) == 90 and [d['n'] for d in kath] == list(range(1, 91)), l
    suf = '' if l == 'de' else '.' + l
    bew = (lies('bewegung.yaml') or {}).get(l)
    prog = {'reinheit': {**meta['katholisch'], **({'bewegung': bew} if bew else {}), 'tage': [tag_json(d) for d in kath]}}
    prog['reinheit'].update(kampf=True, rang=2)
    wp = os.path.join(H, 'ui', f'wege-ausrichtung{suf}.json')
    wege = json.load(open(wp, encoding='utf-8'))
    for kurs, km in (lies('meta.yaml', K) or {}).items():
        kt, m = lies(f'{kurs}.kath.{l}.yaml', K), km.get(l)
        if km.get('wartet'): prog.pop(kurs, None); wege.pop(kurs, None); continue
        if km.get('wartet'): prog.pop(kurs, None); wege.pop(kurs, None); continue
        if not kt or not m: continue
        assert [d['n'] for d in kt] == list(range(1, km['tage'] + 1)), (kurs, l)
        prog[kurs] = {**m['katholisch'], 'kampf': True, 'rang': km['rang'], 'tage': [tag_json(d) for d in kt]}
        wege[kurs] = {ar: {**m.get(ar, {}), 'tage': {str(n): tag_json(d) for n, d in (lies(f'{kurs}.{ar}.{l}.yaml', K) or {}).items()}} for ar in ('christlich', 'ohne')}
    with open(os.path.join(H, 'ui', f'programme{suf}.json'), 'w', encoding='utf-8') as f: json.dump(prog, f, ensure_ascii=False, separators=(',', ':'))
    ch, oh = lies(f'christlich.{l}.yaml') or {}, lies(f'ohne.{l}.yaml') or {}
    wege['reinheit'] = {
        'christlich': {**meta['christlich'], 'tage': {str(n): tag_json(d) for n, d in ch.items()}},
        'ohne': {**meta['ohne'], 'tage': {str(n): tag_json(d) for n, d in oh.items()}},
    }
    with open(wp, 'w', encoding='utf-8') as f: json.dump(wege, f, ensure_ascii=False, indent=1)
    return True

if __name__ == '__main__':
    for l in ('de', 'fr', 'it', 'en'): print(l, 'ok' if baue(l) else 'fehlt')
