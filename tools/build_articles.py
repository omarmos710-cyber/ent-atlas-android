#!/usr/bin/env python3
"""Compile Clinical long-form articles from content/clinic/*.txt into
app/src/main/assets/www/clinic/art/<id>.js  (+ art/index.js).

Authoring format (one file per topic, file name = topic id):

  @stand Opening paragraph shown under the title.
  @ask Question|aim ; aim ; aim   (imaging lessons: the question and the aims at the top)
  ## Heading {more}               a section that starts folded, with the tag 'More detail'
  # Chapter title | one-line chapter intro (optional)
  ## Section title                      -> numbered 1.1, 1.2 (collapsible)
  ### Branch title                      -> numbered 1.1.1
  Plain lines form paragraphs (blank line ends a paragraph).
  - item                                -> bullet list
  !fig d13-1 d13-2 | Caption text       -> figure plate (files in clinic/fig/)
  !draw aud-normal | Caption           -> inline SVG drawing (content/clinic/draw/, made by tools/draw_figs.py)
  !pearl Title / !flag / !exam / !update / !note / !ward Title ... !!   -> boxes
  !differ ... !!   lines "Dhingra: ..." "Lee: ..." then a note
  !table Title ... !!   rows "a | b | c", first row is the header
  !tree Root ... !!     rows "Key | Bold | rest"
  !ladder ... !!        rows "Title | text"
  !use ... !!           rows "name | ok:Label | note" (drug pages: fasting, pregnancy, breastfeeding, long-term
                        conditions); the level ok, care, no or info sets the colour of the label
  !path Title ... !!    decision pathway: rows "Step or question | branch: outcome ; branch: outcome"
  Inline: **bold**, *term*, [[4.1]] cross-reference to a numbered heading,
          [[t:thyroid]] or [[t:thyroid|label]] link to another Clinical topic (title by default).
          [[s:iac-nerves-t2~2|label]] link to slice 3 of a normal series, [[c:bell-palsy|label]] to an imaging condition.
"""
import html, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'content', 'clinic')
WWW = os.path.join(ROOT, 'app', 'src', 'main', 'assets', 'www')
OUT = os.path.join(WWW, 'clinic', 'art')
FIGDIR = os.path.join(WWW, 'clinic', 'fig')
DRAWDIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'content', 'clinic', 'draw')
CHEV = '<svg class="arch" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>'
BOXES = {'pearl': 'Pearl', 'flag': 'Red flags', 'exam': 'What the examiner wants', 'update': 'Guideline update',
         'note': 'Note', 'ward': 'On the ward', 'pit': 'Common pitfalls', 'differ': 'Where the books differ',
         'see': 'What you should see', 'danger': 'Danger', 'senior': "Senior's pearl", 'consent': 'Consent',
         'skills': 'Skills to sign off', 'how': 'How to do it', 'evidence': 'Current evidence'}
BASDIR = os.path.join(ROOT, 'content', 'basics')
BASOUT = os.path.join(WWW, 'theatre', 'basics')
LEVELS = {'day': 'Day one', 'junior': 'Junior', 'senior': 'Senior', 'spec': 'Specialist'}
_CRED = [None]
def credits():
    if _CRED[0] is None:
        f = os.path.join(BASDIR, 'credits.json')
        _CRED[0] = json.load(open(f, encoding='utf-8')) if os.path.exists(f) else {}
    return _CRED[0]
OPDIR = os.path.join(ROOT, 'content', 'theatre')
OPOUT = os.path.join(WWW, 'theatre', 'art')
MFIG = os.path.join(WWW, 'fig2', 'm')
OPN = [0]  # Myers chapter number of the operation being compiled (for !mf figures)
WORDS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen']
BOOK = {'d': 'Dhingra', 'l': 'K.J. Lee', 'cu': 'Cummings, 8th ed.'}
AMB = {'on': False, 'rt': {}}  # '@layout amboss' articles: collapsible chapter list, cross-references by title
_FIGKEYS = None


def app_fig_keys():
    """Keys of the app's own anatomy figures (FIG in js/data.js)."""
    global _FIGKEYS
    if _FIGKEYS is None:
        h = open(os.path.join(WWW, 'js', 'data.js'), encoding='utf-8').read()
        i = h.find('const FIG={'); j = h.find('};', i)
        _FIGKEYS = set(re.findall(r'"([^"]+)":\[', h[i:j]))
    return _FIGKEYS



def cells_of(r, maxsplit=-1):
    """Split a table/tree row on '|', ignoring pipes inside [[...]] links."""
    out, buf, depth, n = [], '', 0, 0
    i = 0
    while i < len(r):
        if r.startswith('[[', i): depth += 1; buf += '[['; i += 2; continue
        if r.startswith(']]', i) and depth: depth -= 1; buf += ']]'; i += 2; continue
        c = r[i]
        if c == '|' and not depth and (maxsplit < 0 or n < maxsplit):
            out.append(buf); buf = ''; n += 1
        else:
            buf += c
        i += 1
    out.append(buf)
    return out

def inline(s, refs):
    s = html.escape(s, quote=False)
    s = re.sub(r'\s*(?:\u27e6[\d,]+\u27e7\s*)+', lambda m: '\u00a0' + pic_icon(re.findall(r'\d+', m.group(0))) + ' ', s).rstrip()
    s = re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', s)
    s = re.sub(r'(?<![\w*])\*(?!\s)(.+?)(?<!\s)\*(?![\w*])', r'<em class="term">\1</em>', s)
    def xr(m):
        n, lab = m.group(1), m.group(2)
        if n not in refs:
            raise ValueError('unknown cross-reference [[%s]]' % n)
        return '<button type="button" class="arx" data-artgo="%s">%s</button>' % (refs[n], lab if lab else html.escape(AMB['rt'].get(n, n), quote=False) if AMB['on'] else n)
    s = re.sub(r'\[\[t:([a-z0-9_]+)(?:\|([^\]]+))?\]\]', topic_link, s)
    s = re.sub(r'\[\[([sc]):([^\]|]+)\|([^\]]+)\]\]', scan_link, s)
    def named(m):
        key, lab = m.group(1).strip().lower(), m.group(2)
        n = AMB['by'].get(key)
        if not n:
            raise ValueError('unknown heading reference [[@%s]]' % m.group(1))
        return xr(type('M', (), {'group': lambda self, i: (None, n, lab)[i]})())
    s = re.sub(r'\[\[@([^\]|]+)(?:\|([^\]]+))?\]\]', named, s)
    return re.sub(r'\[\[([\d.]+)(?:\|([^\]]+))?\]\]', xr, s)


_TOPICS = None
def topic_titles():
    """Clinical topic titles from clinic/data.js, for [[t:id]] links between articles."""
    global _TOPICS
    if _TOPICS is None:
        d = open(os.path.join(WWW, 'clinic', 'data.js'), encoding='utf-8').read()
        d = json.loads(d[d.index('{'):d.rstrip().rstrip(';').rindex('}') + 1])
        _TOPICS = {t['id']: t['t'] for t in d['t']}
    return _TOPICS


def topic_link(m):
    tid, label = m.group(1), m.group(2)
    if tid not in topic_titles():
        raise ValueError('unknown topic link [[t:%s]]' % tid)
    return '<button type="button" class="arx arxt" data-go="cl:t-%s">%s</button>' % (tid, label or html.escape(topic_titles()[tid], quote=False))


_SCANS = None
def scan_link(m):
    """[[s:series~slice|label]] and [[c:condition|label]]: links from a lesson to the app's own scans."""
    global _SCANS
    if _SCANS is None:
        h = open(os.path.join(WWW, 'js', 'data.js'), encoding='utf-8').read(); dec = json.JSONDecoder()
        get = lambda n: dec.raw_decode(h[h.index('const %s=' % n) + len(n) + 7:])[0]
        _SCANS = ({x['id']: len(x['slices']) for x in get('SERIES')}, {x['id'] for x in get('CONDS')})
    kind, key, label = m.groups()
    if kind == 's':
        sid, _, n = key.partition('~')
        if sid not in _SCANS[0] or (n and int(n) >= _SCANS[0][sid]): raise ValueError('unknown scan link [[s:%s]]' % key)
        return '<button type="button" class="arx arxs" data-go="series:%s">%s</button>' % (key, label)
    if key not in _SCANS[1]: raise ValueError('unknown condition link [[c:%s]]' % key)
    return '<button type="button" class="arx arxs" data-go="cond:%s">%s</button>' % (key, label)


def plain(s):
    s = re.sub(r'\s*\u27e6[\d,]+\u27e7', '', s)
    s = re.sub(r'\[\[[sc]:[^\]|]+\|([^\]]+)\]\]', r'\1', s)
    s = re.sub(r'\[\[t:([a-z0-9_]+)(?:\|([^\]]+))?\]\]', lambda m: m.group(2) or topic_titles().get(m.group(1), ''), s)
    s = re.sub(r'\[\[[\d.]+\]\]|\s*\{(?:day|junior|senior|spec)\}', '', s)
    return re.sub(r'\s+', ' ', s.replace('**', '').replace('*', '')).strip()


_IMG = None
def img_meta():
    """IMG table of the imaging section (js/data.js), used by !im figures."""
    global _IMG
    if _IMG is None:
        h = open(os.path.join(WWW, 'js', 'data.js'), encoding='utf-8').read(); i = h.index('const IMG='); j = h.index('\n', i)
        _IMG = json.loads(h[i + 10:j].rstrip(';'))
    return _IMG


SRCN = {'B': 'Dunnebier, Imaging for Otolaryngologists', 'E': 'ESR Modern Radiology, Head and Neck Imaging', 'K': 'Koch, Diagnostic Imaging: Head and Neck, 3rd ed.', 'K4': 'Koch, Diagnostic Imaging: Head and Neck, 4th ed.', 'DH': 'Dhingra, Diseases of Ear, Nose and Throat', 'CK': 'Chapman and Koontz, Imaging Anatomy: Head and Neck'}


def fig_cite(name):
    m = re.match(r'(ia|di)(\d+)-(\d+)', name)
    if m:
        # file names carry the PDF page; printed page = PDF page minus the front-matter offset
        off = {'ia': 17, 'di': 27}[m.group(1)]
        return '%s, p. %d' % ({'ia': 'Chapman and Koontz, Imaging Anatomy: Head and Neck', 'di': 'Koch, Hamilton, Hudgins and Harnsberger, Diagnostic Imaging: Head and Neck, 3rd ed.'}[m.group(1)], int(m.group(2)) - off)
    m = re.match(r'(cu|[dl])(\d+)-(\d+)', name)
    return '%s, fig. %s.%s' % (BOOK[m.group(1)], m.group(2), m.group(3)) if m else ''


PIC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4.5" width="18" height="15" rx="2.5"/><circle cx="8.6" cy="9.8" r="1.6"/><path d="M4 17l5-4.4 3.2 2.7 4-4.3L21 15.6"/></svg>'


def pic_icon(ns):
    """The picture icon beside a line; ns = figure numbers. In the PDF it prints as (Fig. 3)."""
    return '<button type="button" class="arpi" data-arpi="%s" aria-label="Show the picture%s for this line">%s<i>Fig. %s</i></button>' % (
        ','.join(map(str, ns)), 's' if len(ns) > 1 else '', PIC, ', '.join(map(str, ns)))


def compile_one(tid, text, pics=False):
    lines = text.split('\n')
    # pass 1: numbering and cross-reference table
    refs, c, s, b = {}, 0, 0, 0
    AMB['on'] = any(ln.strip() == '@layout amboss' for ln in lines); AMB['rt'] = rt = {}
    T = lambda x: re.sub(r'\[\[t:[a-z0-9_]+\|([^\]]+)\]\]', r'\1', x.partition('|')[0].replace('{dz}', '').replace('{more}', '').strip()).replace('*', '')
    for ln in lines:
        if ln.startswith('### '):
            b += 1; refs['%d.%d.%d' % (c, s, b)] = 'a-b%d-%d-%d' % (c, s, b); rt['%d.%d.%d' % (c, s, b)] = T(ln[4:])
        elif ln.startswith('## '):
            s += 1; b = 0; refs['%d.%d' % (c, s)] = 'a-s%d-%d' % (c, s); rt['%d.%d' % (c, s)] = T(ln[3:])
        elif ln.startswith('# '):
            c += 1; s = 0; b = 0; refs[str(c)] = 'a-c%d' % c; rt[str(c)] = T(ln[2:])
    # [[@Title]], [[@Chapter/Section]] or [[@Chapter/Section/Branch]]: reference a heading by its title
    by = AMB['by'] = {}
    for n in sorted(rt, key=lambda k: [int(x) for x in k.split('.')]):
        parts = n.split('.'); path = '/'.join(rt['.'.join(parts[:i + 1])] for i in range(len(parts))).lower()
        by.setdefault(path, n); by.setdefault(rt[n].lower(), n)
    out, meta = [], {'stand': '', 'ch': [], 'figs': [], 'fx': []}
    here = {'c': '', 's': ''}
    where = lambda: ' › '.join(x for x in (here['c'], here['s']) if x)
    c = s = b = 0
    open_sec = open_br = False
    para, lst, olst = [], [], []
    box = None  # (kind, title, rows)
    fign = 0
    words = 0
    meta['st'] = []
    stage = [None]
    # pictures tied to lines (Clinical articles only): numbers first, so that a line can point to a figure further down
    scans, pnum, pmark, strip = {}, {}, {}, []
    if pics:
        import article_pics
        scans, marks, _ = article_pics.plan(tid, lines); k = 0
        for i, l in enumerate(lines):
            for j in range(len(scans.get(i, []))): k += 1; pnum['scan', i, j] = k
            if re.match(r'!(fig|anat|draw|im|ph|dr|mf) ', l): k += 1; pnum['fig', i, 0] = k
        for i, ms in marks.items():
            for w, kind, at, j in ms: pmark.setdefault(i, []).append((w, pnum[kind, at, j]))

    def to_stage(items, num):
        # the Steps and Scrub in views show the stage as plain lines, so the numbered moves and bullets go there too
        if stage[0] is None: return
        rows = []
        keep = lambda t: re.sub(r'\x01(.+?)\x01', r'**\1**', plain(re.sub(r'\*\*(.+?)\*\*', '\x01\\1\x01', t)))  # keep the bold name of the move
        for i, x in enumerate(items):
            rows.append(('%d. ' % (i + 1) if num else '\u2022 ') + keep(x[0]))
            rows += ['\u2013 ' + keep(t) for _, t in x[1]]
        stage[0]['d'] = '\n'.join(y for y in (stage[0]['d'], '\n'.join(rows)) if y)

    def side(kind, key, src, cap):
        # pictures that are not this chapter's own Myers figures: kept for the Steps, Scrub in and Figures screens of an operation
        if not OPN[0]: return
        x = [kind, key, src, plain(cap.strip())]
        if x not in meta.setdefault('px', []): meta['px'].append(x)
        if stage[0] is not None: stage[0].setdefault('g', []).append(x)

    def flush():
        nonlocal para, lst, olst, words
        if para:
            t = ' '.join(para); words += len(t.split())
            if stage[0] is not None: stage[0]['d'] = (stage[0]['d'] + '\n' if stage[0]['d'] else '') + plain(t)
            out.append('<p>%s</p>' % inline(t, refs)); para = []
        def li(x):
            # sub-items: ('-', text) bullet, ('1', text) numbered, ('p', text) plain note
            sub, run = '', []
            def emit(run):
                if not run: return ''
                k = run[0][0]
                if k == 'p': return ''.join('<p class="arli2p">%s</p>' % inline(t, refs) for _, t in run)
                tag = 'ol' if k == '1' else 'ul'
                return '<%s class="arli2%s">%s</%s>' % (tag, ' n' if k == '1' else '', ''.join('<li>%s</li>' % inline(t, refs) for _, t in run), tag)
            for it in x[1]:
                if run and run[-1][0] != it[0]: sub += emit(run); run = []
                run.append(it)
            sub += emit(run)
            return '<li>%s%s</li>' % (inline(x[0], refs), sub)
        if lst:
            words += sum(len((x[0] + ' ' + ' '.join(t for _, t in x[1])).split()) for x in lst)
            to_stage(lst, False)
            out.append('<ul class="arl">%s</ul>' % ''.join(li(x) for x in lst)); lst = []
        if olst:
            words += sum(len((x[0] + ' ' + ' '.join(t for _, t in x[1])).split()) for x in olst)
            to_stage(olst, True)
            out.append('<ol class="arol">%s</ol>' % ''.join(li(x) for x in olst)); olst = []

    def close_br():
        nonlocal open_br
        flush()
        if open_br: out.append('</div>'); open_br = False

    def pic(h):
        # a figure: in place, or in the strip at the end of the section
        (strip if pics else out).append(h)

    def close_sec():
        nonlocal open_sec
        close_br()
        if strip:
            out.append('<div class="arpics">%s</div>' % ''.join(strip)); strip.clear()
        if open_sec: out.append('</div></details>'); open_sec = False

    def render_box(kind, title, rows):
        nonlocal words
        if kind == 'table':
            cells = [[x.strip() for x in cells_of(r)] for r in rows if r.strip()]
            h = '<div class="artw"><table class="artb">%s<thead><tr>%s</tr></thead><tbody>%s</tbody></table></div>' % (
                '<caption>%s</caption>' % inline(title, refs) if title else '',
                ''.join('<th scope="col">%s</th>' % inline(x, refs) for x in cells[0]),
                ''.join('<tr>%s</tr>' % ''.join(('<th scope="row">%s</th>' if i == 0 and cells[0][0] == '' else '<td>%s</td>') % inline(x, refs) for i, x in enumerate(r)) for r in cells[1:]))
            words += sum(len(' '.join(r).split()) for r in cells)
            return h
        if kind == 'use':
            # drug pages, chapter "In practice": rows "name | level:label | note"; level = ok, care, no or info
            items = []
            for r in rows:
                if not r.strip(): continue
                p = [x.strip() for x in cells_of(r, 2)] + ['', '']
                lv, _, lab = p[1].partition(':')
                if lv not in ('ok', 'care', 'no', 'info') or not lab.strip():
                    raise ValueError('%s: "!use" row needs "name | ok:Label | note": %s' % (tid, r[:80]))
                items.append('<li class="u-%s%s"><b>%s</b><span class="uv">%s</span><span class="un">%s</span></li>' % (
                    lv, '' if p[0] else ' solo', inline(p[0], refs), inline(lab.strip(), refs), inline(p[2], refs)))
            words += len(' '.join(rows).split())
            return '<ul class="aruse">%s</ul>' % ''.join(items)
        if kind == 'tree':
            items = []
            for r in rows:
                if not r.strip(): continue
                p = [x.strip() for x in cells_of(r)] + ['', '']
                items.append('<li>%s<b>%s</b> <span>%s</span></li>' % ('<span class="k">%s</span>' % inline(p[0], refs) if p[0] else '', inline(p[1], refs), inline(p[2], refs)))
            return '<div class="artree"><span class="root">%s</span><ul>%s</ul></div>' % (inline(title or '', refs), ''.join(items))
        if kind == 'ladder':
            items = []
            for i, r in enumerate([r for r in rows if r.strip()]):
                p = [x.strip() for x in cells_of(r)] + ['']
                items.append('<li><span class="dot">%d</span><div><b>%s</b><span>%s</span></div></li>' % (i + 1, inline(p[0], refs), inline(p[1], refs)))
            n = len(items)
            return '<ol class="arlad" style="--n:%d">%s</ol>' % (n, ''.join(items))
        if kind == 'path':
            items = []
            for i, r in enumerate([r for r in rows if r.strip()]):
                p = [x.strip() for x in cells_of(r, 1)] + ['']
                br = []
                for b in [x.strip() for x in p[1].split(';') if x.strip()]:
                    m = re.match(r'([^:]{1,60}):\s*(.*)', b)
                    br.append('<li><em>%s</em><span>%s</span></li>' % (inline(m.group(1), refs), inline(m.group(2), refs)) if m else '<li><span>%s</span></li>' % inline(b, refs))
                items.append('<li><span class="n">%d</span><div><b>%s</b>%s</div></li>' % (i + 1, inline(p[0], refs), '<ul>%s</ul>' % ''.join(br) if br else ''))
            words += len(' '.join(rows).split())
            return '<div class="arpath"><h5>%s</h5><ol>%s</ol></div>' % (html.escape(title or 'Pathway'), ''.join(items))
        if kind == 'skills':
            items = [r[2:].strip() if r.startswith('- ') else r.strip() for r in rows if r.strip()]
            meta['sk'] = meta.get('sk', 0)
            lis = []
            for x in items:
                lv = ''
                m = re.search(r'\s*\{(day|junior|senior|spec)\}$', x)
                if m: lv, x = m.group(1), x[:m.start()]
                lis.append('<li><button type="button" class="sk" data-sk="%s:%d" aria-pressed="false"><span class="box"></span><span class="tx">%s</span>%s</button></li>' % (
                    tid, meta['sk'], inline(x, refs), '<span class="lv lv-%s">%s</span>' % (lv, LEVELS[lv]) if lv else ''))
                meta['sk'] += 1
            words += len(' '.join(items).split())
            return '<div class="arbox k-skills"><h5>%s</h5><ul class="sklist">%s</ul></div>' % (html.escape(title or BOXES['skills']), ''.join(lis))
        if kind == 'differ':
            cols, note = [], []
            for r in rows:
                m = re.match(r'(Dhingra|Lee|K\.J\. Lee|[A-Z][\w .-]{1,24}):\s+(.*)', r)
                if m and len(cols) < 3 and not note:
                    cols.append('<div><b>%s</b>%s</div>' % (html.escape(m.group(1)), inline(m.group(2), refs)))
                elif r.strip():
                    note.append(r.strip())
            words += len(' '.join(rows).split())
            return '<div class="arbox k-differ"><h5>%s</h5><div class="cols">%s</div>%s</div>' % (
                BOXES['differ'] + (' · ' + html.escape(title) if title else ''), ''.join(cols), '<p>%s</p>' % inline(' '.join(note), refs) if note else '')
        # prose boxes
        body, ps, ls, ol = [], [], [], []
        def fl():
            nonlocal ps, ls, ol
            if ps: body.append('<p>%s</p>' % inline(' '.join(ps), refs)); ps = []
            if ls: body.append('<ul>%s</ul>' % ''.join('<li>%s</li>' % inline(x, refs) for x in ls)); ls = []
            if ol: body.append('<ol>%s</ol>' % ''.join('<li>%s</li>' % inline(x, refs) for x in ol)); ol = []
        for r in rows:
            if r.startswith('- '): (fl() if ps or ol else None); ls.append(r[2:])
            elif re.match(r'\d+\.\s', r): (fl() if ps or ls else None); ol.append(re.sub(r'^\d+\.\s+', '', r))
            elif not r.strip(): fl()
            else: (fl() if ls or ol else None); ps.append(r.strip())
        fl()
        words += len(' '.join(rows).split())
        return '<div class="arbox k-%s"><h5>%s</h5>%s</div>' % (kind, html.escape(title or BOXES.get(kind, '')), ''.join(body))

    for li_no, raw in enumerate(lines + ['']):
        ln = raw.rstrip()
        for keys in [ks for _, ks in scans.get(li_no, [])]:
            IMGM, NAME, _ = article_pics.data(); fign += 1
            ti = list(dict.fromkeys(NAME[k][2] if k in NAME else '' for k in keys)); pl = list(dict.fromkeys(IMGM[k][6] for k in keys))
            cap = '. '.join(x for x in ('; '.join(x for x in ti if x), '; '.join(x if i == 0 else x[0].lower() + x[1:] for i, x in enumerate(pl) if x)) if x)
            det = [(i + 1, NAME[k][3]) for i, k in enumerate(keys) if k in NAME and len(NAME[k]) > 3 and NAME[k][3]]
            if det: cap += '. ' + ' '.join(('Picture %d: ' % i if len(keys) > 1 else '') + x + '.' for i, x in det)  # read in the PDF; the app shows them as rows
            cite = '; '.join(SRCN.get(x, x) for x in sorted({IMGM[k][4] for k in keys}))
            strip.append('<figure class="arfig arscan" id="a-f%d"><div class="%s">%s</div><figcaption><b>Figure %d</b>%s<cite>%s</cite></figcaption></figure>' % (
                fign, 'pair' if len(keys) > 1 else 'one', ''.join('<button type="button" class="arimg" data-scan data-set="%s" data-i="%d" aria-label="Open scan %d of figure %d"><img src="im/%s.webp" alt="" loading="lazy" decoding="async"></button>' % (','.join(keys), i, i + 1, fign, k) for i, k in enumerate(keys)), fign, html.escape(cap, quote=False), cite))
            meta['figs'] += keys
        hpic = ''
        if li_no in pmark:
            whole = [n for w, n in pmark[li_no] if w is None]; cells = [(w, n) for w, n in pmark[li_no] if w is not None]
            if ln.startswith('#'): hpic = pic_icon(whole)
            elif box is not None and '|' in ln:
                parts = cells_of(ln)
                for w, n in cells:
                    j = next((j for j, x in enumerate(parts) if w in article_pics.bare(x)), 0); parts[j] = parts[j].rstrip() + ' \u27e6%d\u27e7' % n
                ln = ' | '.join(x.strip() for x in parts)
            else: ln += ' \u27e6%s\u27e7' % ','.join(str(n) for n in dict.fromkeys(whole + [n for _, n in cells]))
        if box is not None:
            if ln.strip() == '!!':
                flush(); out.append(render_box(*box))
                if stage[0] is not None and box[0] in ('see', 'danger', 'senior'):
                    stage[0][{'see': 'see', 'danger': 'risk', 'senior': 'pearl'}[box[0]]] = plain(' '.join(r.lstrip('- ') for r in box[2] if r.strip()))
                box = None
            elif re.match(r'#{1,3} |!!|![a-z]|@[a-z]', ln):
                # the box above was never closed (or "!see" was used as a link): without this check it swallows the rest of the page
                raise ValueError('%s: line %d is inside the box "!%s %s", which has no closing "!!": %s' % (tid, li_no + 1, box[0], box[1], ln[:60]))
            else:
                box[2].append(ln.strip())
            continue
        if ln.strip() == '!!':
            raise ValueError('%s: line %d closes a box that is not open' % (tid, li_no + 1))
        if ln.startswith('#!'):
            continue  # comment
        if ln.startswith('@stand '):
            meta['stand'] = re.sub(r'\[\[t:([a-z0-9_]+)(?:\|([^\]]+))?\]\]', lambda m: m.group(2) or topic_titles()[m.group(1)], ln[7:].strip()); words += len(meta['stand'].split()); continue
        if ln.strip() == '@layout amboss':
            meta['lay'] = 'amboss'; continue
        if ln.startswith('@src '):
            meta['src'] = ln[5:].strip(); continue
        if ln.startswith('@ask '):
            q, _, aims = ln[5:].partition('|'); meta['ask'] = [q.strip()] + [x.strip() for x in aims.split(' ; ')]; words += len(ln.split()); continue
        if ln.startswith('# '):
            close_sec()
            if c: out.append('</div></details></section>' if AMB['on'] else '</section>')
            c += 1; s = b = 0
            dz = '{dz}' in ln; ln = ln.replace('{dz}', '').rstrip()
            t, _, intro = ln[2:].partition('|')
            meta['ch'].append(t.strip()); here['c'] = t.strip(); here['s'] = ''; stage[0] = None
            if AMB['on']:
                out.append('<section class="arch-c amc%s" id="a-c%d" data-t="%s"><details class="amch"><summary><h2>%s%s</h2>%s</summary><div class="amchb">%s' % (
                    ' amdz' if dz else '', c, html.escape(t.strip()), '<small>Disease</small>' if dz else '', inline(t.strip(), refs), CHEV,
                    '<p class="arintro">%s</p>' % inline(intro.strip(), refs) if intro.strip() else ''))
                continue
            out.append('<section class="arch-c" id="a-c%d" data-t="%s"><div class="archd"><span class="arnum">%d</span><div class="arkick">Chapter %s</div><h2>%s</h2></div>%s' % (
                c, html.escape(t.strip()), c, WORDS[c - 1] if c <= len(WORDS) else c, inline(t.strip(), refs),
                '<p class="arintro">%s</p>' % inline(intro.strip(), refs) if intro.strip() else ''))
            continue
        if ln.startswith('## '):
            more = ln.endswith(' {more}'); ln = ln[:-7].rstrip() if more else ln
            close_sec(); s += 1; b = 0; here['s'] = plain(ln[3:].strip())
            stage[0] = None
            if OPN[0] and here['c'].lower().startswith('the operation'):
                stage[0] = {'c': re.sub(r'^the operation[:,]?\s*', '', here['c'], flags=re.I), 't': here['s'], 'd': '', 'f': [], 'see': '', 'risk': '', 'pearl': '', 'id': 'a-s%d-%d' % (c, s)}; meta['st'].append(stage[0])
            out.append('<details class="arsub%s" id="a-s%d-%d"%s><summary><span class="arsn">%d.%d</span><h3>%s</h3>%s</summary><div class="arbody">' % (
                ' more' if more else '', c, s, '' if more else ' open', c, s, inline(ln[3:].strip(), refs), hpic + CHEV))
            open_sec = True; continue
        if ln.startswith('### '):
            close_br(); b += 1
            if stage[0] is not None: stage[0]['d'] = '\n'.join(y for y in (stage[0]['d'], '**' + plain(ln[4:]) + '**') if y)
            out.append('<div class="arbr" id="a-b%d-%d-%d"><h4><i>%d.%d.%d</i>%s%s</h4>' % (c, s, b, c, s, b, inline(ln[4:].strip(), refs), '\u00a0' + hpic if hpic else ''))
            open_br = True; continue
        if ln.strip() == '!/':  # end the current branch, continue in the section body
            close_br(); continue
        if ln.startswith('!fig '):
            flush()
            spec, _, cap = ln[5:].partition('|')
            names = spec.split()
            for n in names:
                if not os.path.exists(os.path.join(FIGDIR, n + '.webp')):
                    raise FileNotFoundError('%s: figure %s missing' % (tid, n))
            fign += 1
            if re.match(r'(ia|di)\d', names[0]):
                pages = sorted({fig_cite(n).split(', p. ')[1] for n in names}, key=int)
                cite = '%s, p%s %s' % (fig_cite(names[0]).split(', p. ')[0], 'p.' if len(pages) > 1 else '.', ' and '.join(pages))
            else:
                cites = sorted({fig_cite(n).split(', fig. ')[1] for n in names})
                book = BOOK['cu' if names[0].startswith('cu') else names[0][0]]
                cite = '%s, fig%s %s' % (book, 's' if len(cites) > 1 else '.', ' and '.join(cites))
            meta['figs'] += names
            imgs = ''.join('<button type="button" class="arimg" data-arfig="%s" aria-label="Enlarge figure %d"><img src="clinic/fig/%s.webp" alt="" loading="lazy" decoding="async"></button>' % (n, fign, n) for n in names)
            for n in names: side('ar', n, 'clinic/fig/%s.webp' % n, cap)
            meta['fx'].append({'n': fign, 'f': names, 't': plain(cap.strip()), 'w': where(), 'c': cite})
            pic('<figure class="arfig" id="a-f%d"><div class="%s">%s</div><figcaption><b>Figure %d</b>%s<cite>%s</cite></figcaption></figure>' % (
                fign, 'pair' if len(names) > 1 else 'one', imgs, fign, inline(cap.strip(), refs), html.escape(cite)))
            words += len(cap.split())
            continue
        if ln.startswith('!ph ') or ln.startswith('!dr '):
            # basics: "!ph name name2 | caption" photo (credited), "!dr name | caption" drawing (svg)
            flush(); dr = ln.startswith('!dr ')
            spec, _, cap = ln[4:].partition('|')
            names = spec.split(); cites = []
            for n in names:
                f = os.path.join(BASOUT, 'img', n + ('.svg' if dr else '.webp'))
                if not os.path.exists(f): raise FileNotFoundError('%s: image %s missing' % (tid, n))
                if not dr:
                    c0 = credits().get(n)
                    if not c0: raise KeyError('%s: no credit for %s' % (tid, n))
                    cites.append('%s, %s, via Wikimedia Commons' % (c0['a'], c0['l']))
            cite = 'Drawn for this app' if dr else '; '.join(dict.fromkeys(cites))
            for n in names: side('ar', n, 'theatre/basics/img/%s.%s' % (n, 'svg' if dr else 'webp'), cap)
            fign += 1
            meta['figs'] += names
            imgs = ''.join('<button type="button" class="arimg%s" data-arfig="%s" aria-label="Enlarge figure %d"><img src="theatre/basics/img/%s.%s" alt="" loading="lazy" decoding="async"></button>' % (' dr' if dr else '', n, fign, n, 'svg' if dr else 'webp') for n in names)
            meta['fx'].append({'n': fign, 'b': names, 't': plain(cap.strip()), 'w': where(), 'c': cite})
            out.append('<figure class="arfig%s" id="a-f%d"><div class="%s">%s</div><figcaption><b>Figure %d</b>%s<cite>%s</cite></figcaption></figure>' % (
                ' ardr' if dr else '', fign, 'pair' if len(names) > 1 else 'one', imgs, fign, inline(cap.strip(), refs), html.escape(cite)))
            words += len(cap.split())
            continue
        if ln.startswith('!mf '):
            # Myers figures: "!mf 3 4 | caption" -> fig2/m/<this chapter>_3.webp; "!mf 64:3 | caption" -> a figure of chapter 64
            flush()
            spec, _, cap = ln[4:].partition('|')
            n0 = OPN[0]; nums = []
            for x in spec.split():
                a, _, f0 = x.rpartition(':'); nums.append((int(a) if a else n0, f0))
            for a, x in nums:
                if not os.path.exists(os.path.join(MFIG, '%d_%s.webp' % (a, x))):
                    raise FileNotFoundError('%s: Myers figure %s.%s missing' % (tid, a, x))
            fign += 1
            own = [x for a, x in nums if a == n0]
            if stage[0] is not None: stage[0]['f'] += [int(x) for x in own]
            for a, x in nums:
                if a != n0:
                    meta.setdefault('xf', []).append([a, int(x), plain(cap.strip())]); side('fig', 'm/%d_%s' % (a, x), 'fig2/m/%d_%s.webp' % (a, x), cap)
            cite = 'Myers, Operative Otolaryngology, fig%s %s' % ('s' if len(nums) > 1 else '.', ' and '.join('%d.%s' % x for x in nums))
            meta['fx'].append({'n': fign, 'm': ['%d_%s' % x for x in nums], 't': plain(cap.strip()), 'w': where(), 'c': cite})
            imgs = ''.join('<button type="button" class="arimg" data-fig="m/%d_%s" data-set="thm%d" aria-label="Enlarge figure %d"><img src="fig2/m/%d_%s.webp" alt="" loading="lazy" decoding="async"></button>' % (a, x, n0, fign, a, x) for a, x in nums)
            out.append('<figure class="arfig armf" id="a-f%d"><div class="%s">%s</div><figcaption><b>Figure %d</b>%s<cite>%s</cite></figcaption></figure>' % (
                fign, 'pair' if len(nums) > 1 else 'one', imgs, fign, inline(cap.strip(), refs), html.escape(cite)))
            words += len(cap.split())
            continue
        if ln.startswith('!im '):
            flush()
            spec, _, cap = ln[4:].partition('|')
            keys = spec.split(); IMGM = img_meta()
            for k in keys:
                if k not in IMGM: raise KeyError('%s: imaging image %s missing' % (tid, k))
            src = sorted({IMGM[k][4] for k in keys}); fign += 1
            for k in keys: side('scan', k, 'im/%s.webp' % k, cap)
            cite = '; '.join(SRCN.get(x, x) for x in src)
            meta['fx'].append({'n': fign, 'd': keys, 't': plain(cap.strip()), 'w': where(), 'c': cite})
            out.append('<figure class="arfig" id="a-f%d"><div class="%s">%s</div><figcaption><b>Figure %d</b>%s<cite>%s</cite></figcaption></figure>' % (
                fign, 'pair' if len(keys) > 1 else 'one', ''.join('<button type="button" class="arimg" data-scan data-set="%s" data-i="%d" aria-label="Open the scan full screen"><img src="im/%s.webp" alt="" loading="lazy" decoding="async"></button>' % (','.join(keys), i, k) for i, k in enumerate(keys)), fign, inline(cap.strip(), refs), cite))
            words += len(cap.split())
            continue
        if ln.startswith('!draw '):
            flush()
            spec, _, cap = ln[6:].partition('|')
            names = spec.split(); svgs = []
            for n in names:
                fp = os.path.join(DRAWDIR, n + '.svg')
                if not os.path.exists(fp):
                    raise FileNotFoundError('%s: drawing %s missing' % (tid, n))
                svgs.append('<div class="ardsvg">%s</div>' % open(fp, encoding='utf-8').read())
            fign += 1
            meta['fx'].append({'n': fign, 'd': names, 't': plain(cap.strip()), 'w': where(), 'c': 'Drawn for The ENT Companion'})
            out.append('<figure class="arfig ardraw" id="a-f%d"><div class="%s">%s</div><figcaption><b>Figure %d</b>%s<cite>Drawn for The ENT Companion</cite></figcaption></figure>' % (
                fign, 'pair' if len(names) > 1 else 'one', ''.join(svgs), fign, inline(cap.strip(), refs)))
            words += len(cap.split())
            continue
        if ln.startswith('!anat '):
            flush()
            spec, _, cap = ln[6:].partition('|')
            keys = spec.split()
            for k in keys:
                if k not in app_fig_keys():
                    raise KeyError('%s: app figure %s not found' % (tid, k))
            fign += 1
            imgs = ''.join('<button type="button" class="arimg" data-fig="%s" data-set="%s" aria-label="Enlarge figure %d"><img src="fig2/t/%s.webp" alt="" loading="lazy" decoding="async"></button>' % (k, ','.join(keys), fign, k) for k in keys)
            for k in keys: side('fig', k, 'fig2/t/%s.webp' % k, cap)
            meta['fx'].append({'n': fign, 'k': keys, 't': plain(cap.strip()), 'w': where(), 'c': 'Anatomy atlas'})
            pic('<figure class="arfig arapp" id="a-f%d"><div class="%s">%s</div><figcaption><b>Figure %d</b>%s<cite data-figcite="%s">From the anatomy atlas</cite></figcaption></figure>' % (
                fign, 'pair' if len(keys) > 1 else 'one', imgs, fign, inline(cap.strip(), refs), ','.join(keys)))
            words += len(cap.split())
            continue
        if ln.startswith('!ops'):
            close_br()
            spec, _, lead = ln[4:].partition('|')
            out.append('<div class="arops" data-arops="%s" data-lead="%s"></div>' % (html.escape(' '.join(spec.split())), html.escape(lead.strip())))
            continue
        if ln.startswith('!imaging'):
            flush()
            spec, _, lead = ln[8:].partition('|')
            out.append('<div class="arcases" data-arcases="%s" data-lead="%s"></div>' % (html.escape(' '.join(spec.split())), html.escape(lead.strip())))
            continue
        m = re.match(r'!(\w+)\s*(.*)', ln)
        if m and m.group(1) in ('pearl', 'flag', 'exam', 'update', 'note', 'ward', 'pit', 'differ', 'table', 'tree', 'ladder', 'path', 'see', 'danger', 'senior', 'consent', 'skills', 'how', 'evidence', 'use'):
            flush(); box = (m.group(1), m.group(2).strip(), []); continue
        m = re.match(r'\s{2,}(?:(- )|(\d+\.\s+))?(\S.*)', ln)
        if m and (lst or olst):
            (lst or olst)[-1][1].append(('-' if m.group(1) else '1' if m.group(2) else 'p', m.group(3).strip())); continue
        if ln.startswith('- '):
            if para or olst: flush()
            lst.append([ln[2:].strip(), []]); continue
        m = re.match(r'\d+\.\s+(.*)', ln)
        if m:
            if para or lst: flush()
            olst.append([m.group(1).strip(), []]); continue
        if not ln.strip():
            flush(); continue
        if lst or olst: flush()
        para.append(ln.strip())
    if box is not None:
        raise ValueError('%s: the box "!%s %s" is never closed with "!!"' % (tid, box[0], box[1]))
    close_sec()
    if c: out.append('</div></details></section>' if AMB['on'] else '</section>')
    out = [re.sub(r'\s*\{(day|junior|senior|spec)\}(</h3>)', lambda m: ' <span class="lv lv-%s">%s</span>%s' % (m.group(1), LEVELS[m.group(1)], m.group(2)), x) for x in out]
    meta['w'] = len(re.sub(r'<[^>]+>', ' ', ''.join(out)).split())
    meta['n'] = sum(1 for k in refs if k.count('.') == 1)
    return ''.join(out), meta


def main():
    os.makedirs(OUT, exist_ok=True)
    ids, idx, figs = [], {}, []
    for f in sorted(os.listdir(SRC)):
        if not f.endswith('.txt'): continue
        tid = f[:-4]
        h, meta = compile_one(tid, open(os.path.join(SRC, f), encoding='utf-8').read(), pics=not tid.startswith('im_'))
        rec = {'h': h, 'stand': meta['stand'], 'ch': meta['ch'], 'w': meta['w'], 'n': meta['n']}
        if meta.get('lay'): rec['lay'] = meta['lay']
        if meta.get('ask'): rec['ask'] = meta['ask']
        with open(os.path.join(OUT, tid + '.js'), 'w', encoding='utf-8') as o:
            o.write('(window.CLART=window.CLART||{})[%s]=%s;\n' % (json.dumps(tid), json.dumps(rec, ensure_ascii=False)))
        idx[tid] = {'w': meta['w'], 'n': meta['n'], 'c': len(meta['ch']), 'f': len(meta['figs'])}
        ids.append(tid)
        for x in meta['fx']:
            x['a'] = tid; figs.append(x)
        print('%-10s %5d words  %2d chapters  %2d sections  %2d figures' % (tid, meta['w'], len(meta['ch']), meta['n'], len(meta['figs'])))
    with open(os.path.join(OUT, 'index.js'), 'w') as o:
        o.write('window.CLART_IDX=%s;\n' % json.dumps(idx))
    # every figure in every article, for the app-wide search
    with open(os.path.join(OUT, 'figs.js'), 'w', encoding='utf-8') as o:
        o.write('window.CLART_FIGS=%s;\n' % json.dumps(figs, ensure_ascii=False, separators=(',', ':')))
    print(len(figs), 'figures indexed for search')
    print(len(ids), 'articles')
    import article_pics
    print('conditions linked back to articles: %d of %d' % article_pics.back_links())
    ops = build_ops()
    bas = build_basics()
    build_hub()
    import build_search
    build_search.main()
    import build_smart
    build_smart.main()
    # the answer map for the quick-answer box (needs node; skipped with a warning if node is missing)
    import subprocess, shutil
    if shutil.which('node'):
        subprocess.run(['node', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'build_answers.js')], check=True)
    else:
        print('WARNING: node not found, answer map (search/sm_ans.js) not rebuilt')
    # the curriculum topic pages (hub/curr.js): each syllabus line with its links; fails if a link no longer resolves
    if shutil.which('node'):
        subprocess.run(['node', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'build_curriculum.js')], check=True)
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import build_boards
    boards = build_boards.build()
    import build_maps
    boards += build_maps.build()
    import build_cases
    build_cases.build()
    update_sw(ids, ops, bas, boards)


def build_ops():
    """Compile the operative chapters content/theatre/<myers chapter>.txt into theatre/art/<n>.js."""
    os.makedirs(OPOUT, exist_ok=True)
    idx, ops = {}, []
    if not os.path.isdir(OPDIR): return ops
    for f in sorted(os.listdir(OPDIR), key=lambda x: int(re.sub(r'\D', '', x) or 0)):
        if not f.endswith('.txt'): continue
        n = int(f[:-4]); OPN[0] = n
        h, meta = compile_one('op%d' % n, open(os.path.join(OPDIR, f), encoding='utf-8').read())
        OPN[0] = 0
        rec = {'h': h, 'stand': meta['stand'], 'ch': meta['ch'], 'w': meta['w'], 'n': meta['n'], 'st': meta['st']}
        if meta.get('src'): rec['src'] = meta['src']
        for k in ('xf', 'px'):
            if meta.get(k): rec[k] = meta[k]
        with open(os.path.join(OPOUT, '%d.js' % n), 'w', encoding='utf-8') as o:
            o.write('(window.THART=window.THART||{})[%d]=%s;\n' % (n, json.dumps(rec, ensure_ascii=False)))
        idx[n] = {'w': meta['w'], 's': len(meta['st']), 'f': sum(len(x['f']) for x in meta['st'])}
        ops.append(n)
        print('op %-4d %5d words  %2d stages  %2d figures' % (n, meta['w'], len(meta['st']), len(meta['fx'])))
    with open(os.path.join(OPOUT, 'index.js'), 'w') as o:
        o.write('window.THART_IDX=%s;\n' % json.dumps(idx))
    print(len(ops), 'operative chapters')
    return ops


def build_basics():
    """Compile Surgical basics: content/basics/index.txt (parts and chapter order) and content/basics/<id>.txt."""
    if not os.path.isdir(BASDIR): return []
    os.makedirs(BASOUT, exist_ok=True)
    parts, ids = [], []
    for ln in open(os.path.join(BASDIR, 'index.txt'), encoding='utf-8').read().split('\n'):
        if not ln.strip() or ln.startswith('#!'): continue
        if ln.startswith('= '):
            t, _, d = ln[2:].partition('|'); parts.append({'t': t.strip(), 'd': d.strip(), 'c': []}); continue
        cid, t, lv = [x.strip() for x in ln.split('|')]
        f = os.path.join(BASDIR, cid + '.txt')
        if not os.path.exists(f):
            parts[-1]['c'].append({'id': cid, 't': t, 'lv': lv, 'soon': 1}); continue
        h, meta = compile_one(cid, open(f, encoding='utf-8').read())
        rec = {'h': h, 'stand': meta['stand'], 'ch': meta['ch'], 'w': meta['w'], 'n': meta['n'], 'sk': meta.get('sk', 0), 'src': meta.get('src', '')}
        with open(os.path.join(BASOUT, cid + '.js'), 'w', encoding='utf-8') as o:
            o.write('(window.THB=window.THB||{})[%s]=%s;\n' % (json.dumps(cid), json.dumps(rec, ensure_ascii=False)))
        heads = [html.unescape(re.sub(r'<[^>]+>', '', x)).strip() for x in re.findall(r'<h3>(.*?)(?:<span class="lv|</h3>)', h)]
        parts[-1]['c'].append({'id': cid, 't': t, 'lv': lv, 'w': meta['w'], 'sk': meta.get('sk', 0), 'one': plain(meta['stand']).split('. ')[0] + '.', 'k': ' · '.join(heads)})
        ids.append(cid)
        print('basics %-10s %5d words  %2d chapters  %2d skills  %2d figures' % (cid, meta['w'], len(meta['ch']), meta.get('sk', 0), len(meta['figs'])))
    with open(os.path.join(BASOUT, 'index.js'), 'w', encoding='utf-8') as o:
        o.write('window.THB_IDX=%s;\n' % json.dumps(parts, ensure_ascii=False))
    print(len(ids), 'basics chapters')
    return ids


def hub_files():
    """Practice hub scripts in load order: core, topic list, question banks, then the hub itself."""
    d = os.path.join(WWW, 'hub')
    banks = sorted(f for f in os.listdir(d) if f.startswith('qbank-') and f.endswith('.js'))
    cases = ['hub/cases/index.js'] if os.path.exists(os.path.join(d, 'cases', 'index.js')) else []
    return ['hub/qcore.js', 'hub/topics.js'] + ['hub/' + f for f in banks] + cases, ['hub/hub.js', 'hub/hub.css']


def build_hub():
    """Write hub/topics.js (id -> [group, title], in library order) and wire the hub scripts into index.html."""
    s = open(os.path.join(WWW, 'clinic', 'data.js'), encoding='utf-8').read()
    D = json.loads(s[len('window.CLINIC_DATA='):].rstrip().rstrip(';'))
    qt = {t['id']: [t['g'], t['t']] for t in D['t']}
    with open(os.path.join(WWW, 'hub', 'topics.js'), 'w', encoding='utf-8') as o:
        o.write('window.QT=%s;\n' % json.dumps(qt, ensure_ascii=False, separators=(',', ':')))
    pre, post = hub_files()
    p = os.path.join(WWW, 'index.html'); h = open(p, encoding='utf-8').read()
    h = re.sub(r'<script src="hub/[^"]+"></script>\n?|<link rel="stylesheet" href="hub/[^"]+">\n?', '', h)
    tags = ''.join('<script src="%s"></script>\n' % f for f in pre)
    h = h.replace('<script src="xsearch.js"></script>\n', tags + '<script src="xsearch.js"></script>\n<link rel="stylesheet" href="hub/hub.css">\n<script src="hub/hub.js"></script>\n', 1)
    open(p, 'w', encoding='utf-8').write(h)


def update_sw(ids=(), ops=(), bas=(), boards=()):
    """The offline worker lists every file of the app with a fingerprint of its content (tools/build_sw.py),
    so a release downloads only what changed."""
    import build_sw
    build_sw.main()


if __name__ == '__main__':
    main()
