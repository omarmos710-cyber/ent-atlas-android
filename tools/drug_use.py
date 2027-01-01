#!/usr/bin/env python3
"""Write the chapter "In practice" into the drug pages (content/clinic/dr_*.txt).

Input: docs/drug-use-dec-2026/<id>.json, one file per drug page, with a source for every statement (schema: README.md there).
The chapter goes before "# Safety" (before "# For the examination" on the two pages without it). It replaces an earlier copy,
so the script can be run again. It also fills the rows Pregnancy, Breastfeeding and Ramadan of the "At a glance" table.
Existing lines are touched only by the entries "fix" (old -> new) and "absorb" (moved into the new chapter), each matched exactly.

  python3 tools/drug_use.py --check          validate every file, write nothing
  python3 tools/drug_use.py [id ...]         apply
After applying, edit the .txt files directly: they are the source of the app. Running this again would overwrite the chapter, and
--check then reports the corrected lines as missing, because it compares with the pages as they were before.
"""
import json, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'content', 'clinic')
DAT = os.path.join(ROOT, 'docs', 'drug-use-dec-2026')
LEVELS = ('ok', 'care', 'no', 'info')
CORE = ['G6PD deficiency', 'High blood pressure', 'Diabetes', 'Kidney disease', 'Liver disease']
NOBRAND = ('dr_ototox', 'dr_rhinmed')
# pages whose short "## Pregnancy" section (one or two lines under Safety) is fully covered by the new chapter: compared by hand
DROP_PREG = ('dr_carbi', 'dr_dexa', 'dr_dupi', 'dr_eaf', 'dr_fluc', 'dr_ins', 'dr_mepo', 'dr_montel', 'dr_omal', 'dr_tb')
BAD = re.compile(r'[\u2013\u2014]|\s;|\|')


def check(j, tid):
    e = []
    n = len(j.get('sources', []))
    def src(x, where):
        s = x.get('src')
        if not s: e.append(where + ': no source')
        elif any(not isinstance(i, int) or i < 0 or i >= n for i in s): e.append(where + ': source number out of range')
        elif not any(j['sources'][i].get('opened') for i in s): e.append(where + ': no opened source')
    def txt(t, where):
        if BAD.search(t): e.append('%s: dash, pipe or stray space in "%s"' % (where, t[:60]))
        if t.count('**') % 2: e.append('%s: unbalanced bold in "%s"' % (where, t[:60]))
        if not re.search(r'[.!?)]$', t.replace('**', '')): e.append('%s: no full stop in "%s"' % (where, t[-40:]))
    if j.get('id') != tid: e.append('id does not match the file name')
    if not j.get('admin'): e.append('admin is empty')
    for i, x in enumerate(j.get('admin', [])):
        txt(x['t'], 'admin %d' % i); src(x, 'admin %d' % i)
    for k in ('ramadan', 'preg', 'lact', 'cond'):
        v = j.get(k) or []
        if not v: e.append(k + ' is empty')
        for i, x in enumerate(v):
            w = '%s %d (%s)' % (k, i, x.get('name', ''))
            if x.get('v') not in LEVELS: e.append(w + ': level')
            if not x.get('label') or len(x['label']) > 34 or re.search(r'[|:]|\.$', x['label']): e.append(w + ': label "%s"' % x.get('label'))
            txt(x['note'], w); src(x, w)
            if len(v) > 1 and not x.get('name'): e.append(w + ': name needed when there are several rows')
            if '|' in x.get('name', ''): e.append(w + ': pipe in name')
        for i, x in enumerate(j.get(k + '_more') or []):
            txt(x['t'], '%s_more %d' % (k, i)); src(x, '%s_more %d' % (k, i))
    names = [x['name'] for x in j.get('cond', [])]
    miss = [c for c in CORE if c not in names]
    if miss: e.append('cond: missing ' + ', '.join(miss))
    elif names[:5] != CORE: e.append('cond: the five core conditions come first, in order')
    if tid not in NOBRAND:
        if not j.get('egypt') and not j.get('egypt_note'): e.append('egypt: neither brands nor a note')
    for i, x in enumerate(j.get('egypt') or []):
        if not x.get('n') or not x.get('form'): e.append('egypt %d: name or form missing' % i)
        for f in ('drug', 'n', 'co', 'form'):
            if BAD.search(x.get(f) or ''): e.append('egypt %d: dash or pipe in %s' % (i, f))
        src(x, 'egypt %d (%s)' % (i, x.get('n')))
    if j.get('egypt_note'): txt(j['egypt_note'], 'egypt_note')
    for k in ('Pregnancy', 'Breastfeeding', 'Ramadan'):
        g = (j.get('glance') or {}).get(k)
        if not g: e.append('glance: %s missing' % k)
        elif BAD.search(g) or g.endswith('.') or len(g) > 150: e.append('glance %s: "%s"' % (k, g[:80]))
    old = strip(open(os.path.join(SRC, tid + '.txt'), encoding='utf-8').read())
    ls = old.split('\n')
    for x in j.get('fix') or []:
        if ls.count(x['old']) != 1: e.append('fix: line found %d times: %s' % (ls.count(x['old']), x['old'][:70]))
        if not x.get('why'): e.append('fix: no reason')
        src(x, 'fix')
    for x in j.get('absorb') or []:
        if ls.count(x) != 1: e.append('absorb: line found %d times: %s' % (ls.count(x), x[:70]))
        if not re.search(r'pregnan|breast|lactat|G6PD|food|meal|empty stomach', x, re.I): e.append('absorb: not about these subjects: ' + x[:70])
    return e


def strip(t):
    """The page without an earlier copy of the chapter."""
    return re.sub(r'(?ms)^# In practice \|.*?(?=^# )', '', t)


def chapter(j):
    o = ['# In practice | Giving it, fasting, pregnancy, breastfeeding and long-term conditions.']
    def rows(k):
        o.append('!use')
        for x in j[k]: o.append('%s | %s:%s | %s' % (x.get('name', ''), x['v'], x['label'], x['note']))
        o.append('!!')
        for x in j.get(k + '_more') or []: o.append('- ' + x['t'])
    o.append('## Administration')
    for x in j['admin']: o.append('- ' + x['t'])
    o.append('## Ramadan fasting'); rows('ramadan')
    o.append('## Pregnancy'); rows('preg')
    o.append('## Breastfeeding'); rows('lact')
    o.append('## Long-term conditions'); rows('cond')
    if j.get('egypt') or j.get('egypt_note'):
        o.append('## Trade names in Egypt')
        E = j.get('egypt') or []; drugs = list(dict.fromkeys(x.get('drug', '') for x in E))
        one = lambda x: '**%s**%s: %s.' % (x['n'], ' (%s)' % x['co'] if x.get('co') else '', x['form'].rstrip('.'))
        if len(drugs) > 1:
            for d in drugs:
                o.append('- **%s:**' % d)
                o += ['  - *%s*%s: %s.' % (x['n'], ' (%s)' % x['co'] if x.get('co') else '', x['form'].rstrip('.')) for x in E if x.get('drug', '') == d]
        else: o += ['- ' + one(x) for x in E]
        if j.get('egypt_note'): o += ['', j['egypt_note']]
        elif E: o += ['', 'Stock changes from month to month: confirm the name and strength with the pharmacy.']
    return '\n'.join(o) + '\n\n'


def apply(j, tid):
    p = os.path.join(SRC, tid + '.txt')
    t = strip(open(p, encoding='utf-8').read())
    ls = t.split('\n')
    for x in j.get('fix') or []:
        i = ls.index(x['old']) if x['old'] in ls else -1
        if i >= 0: ls[i] = x['new']
    ls = [l for l in ls if l not in set(j.get('absorb') or [])]
    if tid in DROP_PREG:
        a = ls.index('## Pregnancy'); b = next(i for i in range(a + 1, len(ls)) if ls[i].startswith(('#', '!')))
        if b - a > 4: raise SystemExit(tid + ': the Pregnancy section is longer than expected')
        del ls[a:b]
    # a heading left with nothing under it goes too
    out = []
    for i, l in enumerate(ls):
        if l.startswith('## '):
            k = i + 1
            while k < len(ls) and not ls[k].strip(): k += 1
            if k >= len(ls) or ls[k].startswith(('# ', '## ')): continue
        if l.startswith('## Contraindications and pregnancy') and not re.search('pregnan', '\n'.join(ls[i + 1:i + 8]).split('\n## ')[0], re.I): l = '## Contraindications'
        out.append(l)
    # rows of the glance table
    if ' | Summary' in out:
        a = out.index(' | Summary'); b = next(i for i in range(a, len(out)) if out[i] == '!!')
        body = [r for r in out[a + 1:b] if not re.match(r'(Pregnancy|Breastfeeding|Ramadan)\b[^|]*\|', r)]
        out[a + 1:b] = body + ['%s | %s' % (k, j['glance'][k]) for k in ('Pregnancy', 'Breastfeeding', 'Ramadan')]
    t = '\n'.join(out)
    m = re.search(r'(?m)^# Safety\b', t) or re.search(r'(?m)^# For the examination', t)
    t = t[:m.start()] + chapter(j) + t[m.start():]
    open(p, 'w', encoding='utf-8').write(t)


if __name__ == '__main__':
    a = sys.argv[1:]; ck = '--check' in a; ids = [x for x in a if not x.startswith('-')]
    ids = ids or sorted(f[:-5] for f in os.listdir(DAT) if re.match(r'dr_\w+\.json$', f))
    bad = 0
    for tid in ids:
        try: j = json.load(open(os.path.join(DAT, tid + '.json'), encoding='utf-8'))
        except Exception as x: print(tid, 'cannot be read:', x); bad += 1; continue
        e = check(j, tid)
        if e: bad += 1; print(tid); print('\n'.join('  ' + x for x in e))
        elif not ck: apply(j, tid)
    print('%d pages, %d with problems' % (len(ids), bad)); sys.exit(1 if bad else 0)
