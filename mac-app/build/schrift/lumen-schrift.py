#!/usr/bin/env python3
"""Baut die Titelschrift «Lumen Schrift» aus Vollkorn (SIL Open Font License 1.1).

Geändert gegenüber Vollkorn:
- Punkte (i, j, ä, ö, ü, ë, ï, . : ; ! ? …) sind stehende Rauten statt Kreise.
- j und J haben einen runden, stumpf endenden Haken; das J steht auf der Grundlinie.
- Ziffern stehen von Haus aus gleich hoch (Uhr, Datum, Beträge).

Aufruf: python3 lumen-schrift.py <vollkorn-latin-wght-normal.woff2> <…-italic.woff2> <zielordner>
Quelle der beiden Dateien: npm-Paket @fontsource-variable/vollkorn. Braucht fonttools und brotli.
"""
import sys
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables.TupleVariation import TupleVariation
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.ttGlyphPen import TTGlyphPen

BUCHSTABEN = 'ijäöüÿëïÄÖÜËÏ¨'   # nur die Punkte oben
SATZZEICHEN = '.:;!?…·¡¿'
MITTE = 0.5555419921875         # Zwischenschnitt von Vollkorn auf der Achse «wght» (normalisiert)


def konturen(gs, name):
    pen = DecomposingRecordingPen(gs)
    gs[name].draw(pen)
    out = []
    for op, a in pen.value:
        if op == 'moveTo':
            out.append([])
        out[-1].append((op, a))
    return out


def rahmen(k):
    p = [q for _, a in k for q in a if q]
    return min(x for x, _ in p), min(y for _, y in p), max(x for x, _ in p), max(y for _, y in p)


def ist_punkt(k, ch):
    x0, y0, x1, y1 = rahmen(k)
    b, h = x1 - x0, y1 - y0
    return b < 230 and h < 230 and .7 < b / max(h, 1) < 1.4 and (ch in SATZZEICHEN or y0 > 470)


def raute(pen, k):
    x0, y0, x1, y1 = rahmen(k)
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    r = (x1 - x0 + y1 - y0) / 4 * 1.3
    ecken = [(cx, cy + r), (cx + r * .8, cy), (cx, cy - r), (cx - r * .8, cy)]
    rund = lambda p: (round(p[0]), round(p[1]))
    pen.moveTo(rund(ecken[0]))
    for a, b in zip(ecken, ecken[1:] + ecken[:1]):
        m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)   # Seiten leicht bauchig, wie mit der Breitfeder gesetzt
        pen.qCurveTo(rund((m[0] + (m[0] - cx) * .12, m[1] + (m[1] - cy) * .12)), rund(b))
    pen.closePath()


# Eigene Füsse für j und J, je für den feinsten und den kräftigsten Schnitt.
# x zählt ab der linken Stammkante, y ab der Grundlinie. Der Haken endet stumpf wie bei y und f.
# Reihenfolge: rechte Stammkante unten, Bogen aussen, Abschluss, Bogen innen, linke Stammkante unten.
FUSS = {
    'j': {'rechts': (40, 60), 'links': (10, 20), 'schub': 22, 'fein': [
            ((90, -100), (30, -249), (-46, -249)), ((-78, -249), (-108, -236), (-120, -226)), ((-124, -204), (-118, -153)),
            ((-102, -157), (-78, -160), (-60, -160)), ((0, -160), (0, -66), (0, 10))],
          'fett': [
            ((190, -80), (122, -249), (-10, -249)), ((-52, -249), (-96, -226), (-118, -202)), ((-122, -170), (-108, -96)),
            ((-90, -102), (-66, -108), (-46, -108)), ((0, -108), (0, -40), (0, 20))]},
    'J': {'rechts': (200, 215), 'links': (205, 225), 'schub': 118, 'fein': [
            ((94, 72), (18, -12), (-98, -12)), ((-146, -12), (-190, 6), (-210, 26)), ((-215, 66), (-200, 142)),
            ((-190, 84), (-146, 46), (-98, 46)), ((0, 48), (0, 120), (0, 205))],
          'fett': [
            ((200, 68), (108, -14), (-46, -14)), ((-100, -14), (-154, 8), (-178, 34)), ((-184, 90), (-164, 200)),
            ((-152, 130), (-116, 92), (-74, 92)), ((0, 92), (0, 150), (0, 225))]},
}


def fuss(pen, k, art, t):
    """Zeichnet den Stamm k neu mit eigenem Fuss; t = 0 (fein) bis 1 (kräftig)."""
    F = FUSS[art]
    # Oberteil: vom Punkt nach der linken Stammkante bis zum Punkt vor der rechten
    linien = [i for i, (op, _) in enumerate(k) if op == 'lineTo']
    pkt = [a[-1] if a else None for _, a in k]
    if art == 'j':        # Fuss, Linie hoch, Kopf, Linie hinunter, Fuss
        lu, lo, ru, ro = pkt[linien[0] - 1], pkt[linien[0]], pkt[linien[1]], pkt[linien[1] - 1]
        kopf = k[linien[0] + 1:linien[1]]
    else:                 # Fuss, Linie hoch, Kopf bis zum Anfangspunkt (schliesst mit einer Linie)
        lu, lo = pkt[linien[0] - 1], pkt[linien[0]]
        if pkt[0][1] < 300:                   # aufrecht: beginnt unten rechts
            ru, ro, kopf = pkt[0], pkt[-2], k[linien[0] + 1:-1]
        else:                                 # kursiv: beginnt oben links
            ru, ro = pkt[linien[0]], pkt[linien[0] - 1]
            lu, lo = pkt[linien[1] - 1], pkt[linien[1]]
            kopf = k[linien[1] + 1:-1] + k[1:linien[0]]
    m = (lo[0] - lu[0]) / (lo[1] - lu[1])     # Neigung des Stamms
    kante = lambda y: lo[0] + (y - lo[1]) * m
    breite = ro[0] - kante(ro[1])
    s = F['schub']
    misch = lambda a, b: a + (b - a) * t
    P = lambda x, y: (round(kante(y) + x + s), round(y))
    yr = misch(*F['rechts'])
    pen.moveTo(P(breite, yr))
    for fein, fett in zip(F['fein'], F['fett']):
        pen.qCurveTo(*(P(misch(a[0], b[0]), misch(a[1], b[1])) for a, b in zip(fein, fett)))
    pen.lineTo((round(lo[0] + s), lo[1]))
    for op, a in kopf:
        getattr(pen, op)(*((x + s, y) for x, y in a))
    pen.closePath()


def zeichnen(gs, name, punkte, art=None, t=0):
    pen = TTGlyphPen(None)
    for i, k in enumerate(konturen(gs, name)):
        if art and i == 0:
            fuss(pen, k, art, t)
        elif art and i in punkte:
            raute(pen, [(op, tuple((x + FUSS[art]['schub'], y) for x, y in a)) for op, a in k])
        elif i in punkte:
            raute(pen, k)
        else:
            for op, a in k:
                getattr(pen, op)(*a)
    return pen.glyph()


def bauen(quelle, ziel, kursiv):
    f = TTFont(quelle)
    cmap, glyf, gvar = f.getBestCmap(), f['glyf'], f['gvar'].variations
    lagen = [f.getGlyphSet(location={'wght': w}, normalized=True) for w in (0, MITTE, 1)]
    neu = {}
    for ch in BUCHSTABEN + SATZZEICHEN + 'J':
        name = cmap.get(ord(ch))
        if not name or name in neu:
            continue
        punkte = {i for i, k in enumerate(konturen(lagen[0], name)) if ist_punkt(k, ch)}
        if not punkte and ch != 'J':
            raise SystemExit(f'Kein Punkt gefunden in {ch}')
        g = [zeichnen(gs, name, punkte, ch if ch in FUSS else None, t) for gs, t in zip(lagen, (0, MITTE, 1))]
        if len({len(x.coordinates) for x in g}) != 1:
            raise SystemExit(f'Schnitte passen nicht zusammen: {ch}')
        schub = FUSS[ch]['schub'] if ch in FUSS else 0
        breite = [gs[name].width for gs in lagen]
        delta = [[(round(a[0] - b[0]), round(a[1] - b[1])) for a, b in zip(g[i].coordinates, g[0].coordinates)]
                 + [(0, 0), (round(breite[i] - breite[0]), 0), (0, 0), (0, 0)] for i in (1, 2)]
        neu[name] = (g[0], schub, [TupleVariation({'wght': (0.0, MITTE, 1.0)}, delta[0]),
                            TupleVariation({'wght': (MITTE, 1.0, 1.0)}, delta[1])])
    for name, (g, schub, var) in neu.items():
        g.recalcBounds(glyf)
        glyf[name], gvar[name] = g, var
        f['hmtx'][name] = (f['hmtx'][name][0] + schub, g.xMin)

    # Gleich hohe Ziffern als Standard
    gsub = f['GSUB'].table
    lnum = {}
    for r in gsub.FeatureList.FeatureRecord:
        if r.FeatureTag == 'lnum':
            for i in r.Feature.LookupListIndex:
                for st in gsub.LookupList.Lookup[i].SubTable:
                    lnum.update(getattr(getattr(st, 'ExtSubTable', st), 'mapping', {}))
    for t in f['cmap'].tables:
        for z in '0123456789':
            if t.cmap.get(ord(z)) in lnum:
                t.cmap[ord(z)] = lnum[t.cmap[ord(z)]]

    schnitt = 'Italic' if kursiv else 'Regular'
    namen = {1: 'Lumen Schrift', 3: f'Lumen Schrift {schnitt} 1.0', 4: f'Lumen Schrift {schnitt}',
             6: f'LumenSchrift-{schnitt}', 16: 'Lumen Schrift', 25: 'LumenSchrift'}
    for r in f['name'].names:
        if r.nameID in namen:
            r.string = namen[r.nameID]
    f.flavor = 'woff2'
    f.save(ziel)
    print(ziel, len(neu), 'Zeichen mit Rauten', len(lnum), 'Ziffernformen')


if __name__ == '__main__':
    normal, italic, ordner = sys.argv[1:4]
    bauen(normal, f'{ordner}/lumen-schrift-normal.woff2', False)
    bauen(italic, f'{ordner}/lumen-schrift-kursiv.woff2', True)
