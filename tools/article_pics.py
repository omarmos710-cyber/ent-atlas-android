"""Pictures of the Clinical articles, tied to their lines (used by build_articles.py).

Every picture of a section is collected in a strip of thumbnails at the end of the section, and the line it belongs to
gets a small picture icon. Two sources:
  1. scans:   content/scan_links.txt    article | words from the line | keys from IMG in js/data.js
  2. figures: the !fig and !anat lines of the article itself. The line is the one in the same section that shares most
     words with the caption, or else the heading of the section; content/fig_links.txt overrides the choice
     (article | first name on the figure line | words from the line).
"""
import json, math, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CON = os.path.join(ROOT, 'content')
WWW = os.path.join(ROOT, 'app', 'src', 'main', 'assets', 'www')
STOP = set('the and with for from that this into over under after before both side sides left right first second third shows show seen are was were has have its their then than which when where while through onto also only not but two three one near above below behind front view views normal arrow arrows'.split())


def bare(s):
    s = re.sub(r'\[\[(?:[a-z]:)?@?([^\]|]+)(?:\|([^\]]+))?\]\]', '', s)
    return s.replace('**', '').replace('*', '')


def toks(s):
    s = re.sub(r'\[\[(?:[a-z]:)?@?([^\]|]+)(?:\|([^\]]+))?\]\]', lambda m: m.group(2) or m.group(1), s)
    out = []
    for w in re.findall(r'[a-z]{3,}', s.lower()):
        w = re.sub(r'(ies)$', 'y', w)
        w = re.sub(r'(?<=[a-z]{4})(es|s|al|ic|ed|ing|ous)$', '', w)
        if w not in STOP: out.append(w[:9])
    return out


def _table(name):
    T, p = {}, os.path.join(CON, name)
    for ln in open(p, encoding='utf-8'):
        ln = ln.rstrip('\n')
        if not ln.strip() or ln.startswith('#'): continue
        a, w, k = [x.strip() for x in ln.split(' | ')]
        T.setdefault(a, []).append((w, k))
    return T


_S = _F = _D = None


def data():
    global _D
    if _D is None:
        h = open(os.path.join(WWW, 'js', 'data.js'), encoding='utf-8').read(); dec = json.JSONDecoder()
        g = lambda n: dec.raw_decode(h[h.index('const %s=' % n) + len(n) + 7:])[0]
        img, con, ser = g('IMG'), g('CONDS'), g('SERIES')
        name = {}
        for s in ser:
            for x in s['slices']: name.setdefault(x['k'], ('s', s['id'], s['t']))
        for c in con:
            for k in c['imgs']:
                if k not in name: name[k] = ('c', c['id'], c['t'])
        an = open(os.path.join(WWW, 'js', 'anno.js'), encoding='utf-8').read(); an = dec.raw_decode(an[an.index('const ANNO=') + 11:])[0]
        GL = {'A': 'white arrow', 'B': 'black arrow', 'O': 'open arrow', 'X': 'black open arrow', 'C': 'curved arrow', '9': 'black curved arrow'}
        for k, v in an.items():
            if k in name: name[k] += ('; '.join('%s%s' % (f[1], ' (%s)' % GL[f[0]] if v['s'] == 'k' and f[0] in GL else ' (%s)' % f[0] if v['s'] == 'n' and f[0] != 'm' else '') for f in v['f']),)
        _D = (img, name, {c['id']: c for c in con})
    return _D


def find(tid, lines, words):
    """The one line that holds these words. '#2 words' takes the second of several."""
    m = re.match(r'#(\d+) ', words); nth = int(m.group(1)) if m else 0
    if m: words = words[m.end():]
    hit = [i for i, l in enumerate(lines) if l.strip() and l[0] not in '#@' and not l.startswith('!') and words in bare(l)]
    if nth: hit = hit[nth - 1:nth]
    if len(hit) != 1: raise ValueError('%s: "%s" is in %d lines' % (tid, words, len(hit)))
    return hit[0], words


def plan(tid, lines):
    """-> (scans, marks, report): scans[i] = keys shown by line i; marks[i] = [(cell words or None, line of the picture)]"""
    global _S, _F
    if _S is None: _S, _F = _table('scan_links.txt'), _table('fig_links.txt')
    img = data()[0]
    scans, marks, report = {}, {}, []
    for w, ks in _S.get(tid, []):
        i, w = find(tid, lines, w); ks = ks.split()
        for k in ks:
            if k not in img: raise KeyError('%s: no scan %s' % (tid, k))
        scans.setdefault(i, []).append((w, ks))
        marks.setdefault(i, []).append((w, 'scan', i, len(scans[i]) - 1))
    # figures: lines of the same section outside boxes
    sec, box, cand, figs, cap = 0, False, {}, [], None
    for i, l in enumerate(lines):
        if box:
            if l.strip() == '!!': box = False
            continue
        if l.startswith('# ') or l.startswith('## '): sec += 1; continue
        if re.match(r'!(fig|anat) ', l): figs.append((i, sec)); continue
        if re.match(r'!(pearl|flag|exam|update|note|ward|pit|differ|table|tree|ladder|path)\b', l): box = True; continue
        if l.strip() and l[0] not in '#@!': cand.setdefault(sec, []).append(i)
    df, n = {}, 0
    for v in cand.values():
        for i in v:
            n += 1
            for t in set(toks(lines[i])): df[t] = df.get(t, 0) + 1
    over = dict(_F.get(tid, []))
    for i, s in figs:
        body = lines[i].split(' ', 1)[1]; first = body.split()[0]; ct = set(toks(body.partition('|')[2]))
        best, bs = None, 0
        for j in cand.get(s, []):
            lt = set(toks(lines[j])); sc = sum(math.log(1 + n / df[t]) for t in ct & lt) / (4 + len(lt)) ** .35
            if j < i: sc *= 1.05 + .15 / (i - j)
            if sc > bs: best, bs = j, sc
        if first in over:
            if over[first] == '^': best = None
            else: best = find(tid, lines, over[first])[0]
        elif bs < 3: best = None
        if best is None:
            # straight under a chapter title, with no section heading: the line just above
            h = i
            while h >= 0 and not re.match(r'##+ |# ', lines[h]): h -= 1
            pv = [j for j in cand.get(s, []) if h < j < i]
            if h >= 0 and lines[h].startswith('# ') and pv: best = pv[-1]
        if best is None:
            # no single line: the icon goes beside the nearest heading above it
            h = i
            while h >= 0 and not re.match(r'##+ |# ', lines[h]): h -= 1
            if h >= 0: marks.setdefault(h, []).append((None, 'fig', i, 0))
            report.append((tid, first, 0, body.partition('|')[2].strip(), 'HEADING ' + (lines[h] if h >= 0 else '')))
            continue
        marks.setdefault(best, []).append((None, 'fig', i, 0))
        report.append((tid, first, bs, body.partition('|')[2].strip(), bare(lines[best])))
    return scans, marks, report


def back_links():
    """js/condart.js: for each imaging condition, the Clinical articles that show it (most pictures first, at most three)."""
    global _S
    if _S is None: _S = _table('scan_links.txt')
    _, name, con = data(); n = {}
    ls = open(os.path.join(WWW, 'clinic', 'links.js'), encoding='utf-8').read(); L = json.loads(ls[ls.index('{'):ls.rindex('}') + 1])
    own = {}
    for c in con.values():
        for k in c['imgs']: own.setdefault(k, []).append(c['id'])
    for art, rows in _S.items():
        for _, ks in rows:
            for k in ks.split():
                for c in own.get(k, []): n.setdefault(c, {}).setdefault(art, 0); n[c][art] += 1
    for art, v in L.items():
        for i, c in enumerate(v.get('im', [])):
            if c in con: n.setdefault(c, {}).setdefault(art, 0); n[c][art] += 2 if i == 0 else 1
    d = open(os.path.join(WWW, 'clinic', 'data.js'), encoding='utf-8').read(); d = json.loads(d[d.index('{'):d.rstrip().rstrip(';').rindex('}') + 1])
    T = {t['id']: t['t'] for t in d['t']}
    out = {c: [[a, T[a]] for a, _ in sorted(v.items(), key=lambda x: (x[0].startswith('ap_'), -x[1]))[:3] if a in T] for c, v in n.items()}
    with open(os.path.join(WWW, 'js', 'condart.js'), 'w', encoding='utf-8') as o:
        o.write('/* Generated by tools/article_pics.py: imaging condition -> Clinical articles. */\nconst CONDART=%s;\n' % json.dumps(out, ensure_ascii=False, separators=(',', ':')))
    return len(out), len(con)


if __name__ == '__main__':
    import glob
    R = []
    for f in sorted(glob.glob(os.path.join(CON, 'clinic', '*.txt'))):
        t = os.path.basename(f)[:-4]
        if t.startswith('im_'): continue
        R += plan(t, open(f, encoding='utf-8').read().split('\n'))[2]
    for r in R: print('%s|%s|%.1f|%s => %s' % (r[0], r[1], r[2], r[3][:110], r[4].strip()[:110]))
