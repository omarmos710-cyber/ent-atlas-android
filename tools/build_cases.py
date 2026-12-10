#!/usr/bin/env python3
"""Build the clinical case bank: content/cases/<topic>.json -> www/hub/cases/<topic>.js and www/hub/cases/index.js.

A case file is written from one Clinical article (content/clinic/<topic>.txt), read in full:
  facts : the article split into numbered teaching points {"id": "short statement"}; every one must be tested
  cases : [{id, title, kind (Clinic / On call / Paediatric / ...), level (Medium / Hard), stem,
            steps: [{info?, img?, q, o[5], a, ex, no[5] (null at a), f[fact ids], sec}], take}]
  img   : {k: key of an imaging-library picture (www/im/<k>.webp), or "fig:<key>" for a figure of the article itself
           (www/clinic/fig/<key>.webp), mod, cap (the book's caption, shown after answering), src}
The build refuses a file that breaks the format, leaves a teaching point untested or names a missing picture or an
article section that does not exist. tools/check_cases.py runs the same checks and also compares the numbers in the
explanations with the article.
Run on its own or from build_articles.py (which runs it before the offline list).
"""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'content', 'cases')
CLIN = os.path.join(ROOT, 'content', 'clinic')
WWW = os.path.join(ROOT, 'app', 'src', 'main', 'assets', 'www')
OUT = os.path.join(WWW, 'hub', 'cases')


def sections(topic):
    """Top-level section titles of the article ('# Title | strap')."""
    t = open(os.path.join(CLIN, topic + '.txt'), encoding='utf-8').read()
    return [re.sub(r'\s*\{\w+\}', '', m.group(1)).strip() for m in re.finditer(r'^# ([^|\n]+)', t, re.M)]


def images():
    s = open(os.path.join(WWW, 'js', 'data.js'), encoding='utf-8').read()
    m = re.search(r'IMG=(\{.*?\});\n', s, re.S)
    return json.loads(m.group(1)) if m else {}


_LG = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cases_legacy.txt')
# Topics written before the option-length rule; each is removed from this file once rewritten.
LEGACY = set(open(_LG).read().split()) if os.path.exists(_LG) else set()

def validate(topic, d, IMG):
    """Return a list of problems (empty = fine) and the coverage map {fact: [case.step, ...]}."""
    errs, cov = [], {}
    F = d.get('facts') or {}
    secs = sections(topic) if os.path.exists(os.path.join(CLIN, topic + '.txt')) else None
    if secs is None:
        errs.append('no article content/clinic/%s.txt' % topic)
    ids = set()
    for c in d.get('cases') or []:
        where = '%s %s' % (topic, c.get('id'))
        for k in ('id', 'title', 'kind', 'level', 'stem', 'steps', 'take'):
            if not c.get(k): errs.append('%s: missing %s' % (where, k))
        if c.get('id') in ids: errs.append('%s: duplicate case id' % where)
        ids.add(c.get('id'))
        for i, s in enumerate(c.get('steps') or []):
            w = '%s step %d' % (where, i + 1)
            o, no, a = s.get('o') or [], s.get('no') or [], s.get('a')
            if len(o) != 5: errs.append('%s: needs 5 options' % w)
            if len(no) != len(o): errs.append('%s: "no" must match the options' % w)
            if not isinstance(a, int) or not 0 <= a < len(o): errs.append('%s: bad answer index' % w)
            elif len(no) == len(o):
                if no[a] is not None: errs.append('%s: "no" must be null at the answer' % w)
                if any(x is None or not str(x).strip() for j, x in enumerate(no) if j != a):
                    errs.append('%s: every wrong option needs its reason' % w)
            if len(set(o)) != len(o): errs.append('%s: repeated option' % w)
            if topic not in LEGACY and len(o) == 5 and isinstance(a, int) and 0 <= a < 5:
                oth = [len(x) for j, x in enumerate(o) if j != a]
                if len(o[a]) > max(oth) * 1.35 + 12:
                    errs.append('%s: the answer is much longer than every other option (%d vs %d chars), so it gives itself away' % (w, len(o[a]), max(oth)))
                if sum(oth) / 4.0 < len(o[a]) * 0.45:
                    errs.append('%s: the wrong options are much shorter than the answer on average' % w)
            for k in ('q', 'ex', 'sec'):
                if not s.get(k): errs.append('%s: missing %s' % (w, k))
            if secs is not None and s.get('sec') and s['sec'] not in secs:
                errs.append('%s: section "%s" is not in the article' % (w, s['sec']))
            if not s.get('f'): errs.append('%s: tests no teaching point' % w)
            for f in s.get('f') or []:
                if f not in F: errs.append('%s: unknown teaching point %s' % (w, f))
                cov.setdefault(f, []).append('%d.%d' % (d['cases'].index(c) + 1, i + 1))
            im = s.get('img')
            if im:
                if str(im.get('k', '')).startswith('fig:'):
                    if not os.path.exists(os.path.join(WWW, 'clinic', 'fig', im['k'][4:] + '.webp')): errs.append('%s: article figure %s missing' % (w, im['k']))
                elif im.get('k') not in IMG and not os.path.exists(os.path.join(WWW, 'fig2', str(im.get('k')) + '.webp')): errs.append('%s: picture %s is not in the imaging library' % (w, im.get('k')))
                elif im['k'] in IMG and not os.path.exists(os.path.join(WWW, 'im', im['k'] + '.webp')): errs.append('%s: picture file im/%s.webp missing' % (w, im['k']))
                for k in ('mod', 'cap', 'src'):
                    if not im.get(k): errs.append('%s: picture needs %s' % (w, k))
                if not s.get('info'): errs.append('%s: a picture belongs in an "info" block' % w)
    miss = [f for f in F if f not in cov]
    if miss: errs.append('%s: teaching points not tested: %s' % (topic, ', '.join(miss)))
    if not d.get('cases'): errs.append('%s: no cases' % topic)
    return errs, cov


def build():
    os.makedirs(OUT, exist_ok=True)
    IMG = images()
    idx, bad = {}, []
    names = sorted(f[:-5] for f in os.listdir(SRC) if f.endswith('.json')) if os.path.isdir(SRC) else []
    for topic in names:
        d = json.load(open(os.path.join(SRC, topic + '.json'), encoding='utf-8'))
        errs, cov = validate(topic, d, IMG)
        if errs:
            bad += errs; continue
        rec = {'facts': d['facts'], 'cov': cov, 'cases': d['cases']}
        with open(os.path.join(OUT, topic + '.js'), 'w', encoding='utf-8') as o:
            o.write('(window.CASEBANK=window.CASEBANK||{})[%s]=%s;\n' % (json.dumps(topic), json.dumps(rec, ensure_ascii=False, separators=(',', ':'))))
        cs = d['cases']
        idx[topic] = [len(cs), sum(len(c['steps']) for c in cs), sum(1 for c in cs for s in c['steps'] if s.get('img')), len(d['facts']),
                      [[c['id'], c['title'], c['kind'], c['level'], len(c['steps'])] for c in cs]]
    for f in os.listdir(OUT):
        if f.endswith('.js') and f != 'index.js' and f[:-3] not in idx:
            os.remove(os.path.join(OUT, f))
    with open(os.path.join(OUT, 'index.js'), 'w', encoding='utf-8') as o:
        o.write('/* clinical case bank: per topic [cases, decisions, pictures, teaching points, [[id,title,kind,level,steps]]] (tools/build_cases.py) */\n')
        o.write('window.CASEIDX=%s;\n' % json.dumps(idx, ensure_ascii=False, separators=(',', ':')))
    if bad:
        print('cases: PROBLEMS\n  ' + '\n  '.join(bad))
        if __name__ == '__main__': sys.exit(1)
    print('cases: %d topics, %d cases, %d decisions, %d pictures' % (len(idx), sum(v[0] for v in idx.values()), sum(v[1] for v in idx.values()), sum(v[2] for v in idx.values())))
    return idx


if __name__ == '__main__':
    build()
