#!/usr/bin/env python3
"""Crop figures from Cummings Otolaryngology, 8th ed. into clinic/fig/cu<ch>-<n>.webp.

usage:
  python3 tools/cummings_fig.py find 103.4            where is Fig. 103.4 (page, caption, detected box)
  python3 tools/cummings_fig.py crop 103.4 [suffix]   detect and crop -> clinic/fig/cu103-4[suffix].webp
                                                      (+ a PNG preview in /tmp/cufig/ to check by eye)
  python3 tools/cummings_fig.py page 1886             render a PDF page with a 50-pt grid -> /tmp/cufig/page-1886.png
  python3 tools/cummings_fig.py box 103.4 X0 Y0 X1 Y1 [suffix]
                                                      manual crop in PDF points (from the grid) when detection is wrong
Captions use bold Helvetica "Fig."; body text is a serif face. The artwork is everything graphic above
the caption in the same column(s), up to the nearest body text or earlier caption. The PDF is not in book
order: chapter page ranges come from CHAP_PAGES.
"""
import json, os, re, subprocess, sys, tempfile
import pdfplumber
from PIL import Image, ImageDraw

PDF = os.environ.get('CUMMINGS_PDF', '/mnt/user-data/uploads/merge__cummings_compressed_Compressed.pdf')
CHAP_PAGES = os.environ.get('CUMMINGS_PAGES', '/home/claude/cummings/chap_pages.json')
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'app/src/main/assets/www/clinic/fig')
PREV = '/tmp/cufig'
DPI = 200


def is_caption_font(w):
    return 'Helvetica' in w['fontname']


def find(fig):
    ch, n = fig.split('.')
    a, b = json.load(open(CHAP_PAGES))[str(int(ch))]
    pdf = pdfplumber.open(PDF)
    for pg in range(max(1, a - 2), b + 3):
        p = pdf.pages[pg - 1]
        ws = p.extract_words(extra_attrs=['fontname', 'size'])
        for i, w in enumerate(ws[:-1]):
            if w['text'] == 'Fig.' and 'Bd' in w['fontname'] and ws[i + 1]['text'] == '%s.%s' % (ch, n):
                return pdf, p, pg, ws, w
    raise SystemExit('Fig. %s not found' % fig)


def caption_blocks(ws):
    """Every caption on the page: the bold 'Fig.' word and the 8-pt Helvetica lines that follow it."""
    caps = [w for i, w in enumerate(ws[:-1]) if w['text'] == 'Fig.' and 'Bd' in w['fontname'] and re.match(r'\d+\.\d+', ws[i + 1]['text'])]
    blocks = []
    for c in caps:
        sib = [d for d in caps if d is not c and abs(d['top'] - c['top']) < 15]
        right = min([d['x0'] for d in sib if d['x0'] > c['x0']] or [10000]) - 4
        mine = [y for y in ws if is_caption_font(y) and abs(y['size'] - 8) < 0.7 and y['top'] >= c['top'] - 1
                and y['x0'] >= c['x0'] - 3 and y['x1'] <= right]
        mine.sort(key=lambda y: (round(y['top']), y['x0']))
        bot, keep = c['bottom'], [c]
        for y in mine:
            if y['top'] - bot > 4: break
            keep.append(y); bot = max(bot, y['bottom'])
        blocks.append({'cap': c, 'x0': min(y['x0'] for y in keep), 'x1': max(y['x1'] for y in keep), 'top': c['top'], 'bottom': bot,
                       'words': keep, 'sibs': sib})
    return blocks


def detect(p, ws, cap):
    W, H = p.width, p.height
    blocks = caption_blocks(ws)
    me = next(b for b in blocks if b['cap'] is cap)
    left = max([d['x1'] + 4 for d in me['sibs'] if d['x0'] < cap['x0']] or [0])
    if left: left = max(left, me['x0'] - 8)
    else: left = 0 if me['x0'] < W / 2 else W / 2 - 20
    right = min([d['x0'] - 4 for d in me['sibs'] if d['x0'] > cap['x0']] or [W])
    if right == W and me['x1'] < W / 2 + 10: right = W / 2 + 10
    cap_top = me['top']
    inblk = set(id(w) for b in blocks for w in b['words'])
    limit = 55.0
    for x in ws:   # body text and other captions above, overlapping this caption block horizontally
        if x['bottom'] > cap_top - 1 or x['x1'] < me['x0'] + 2 or x['x0'] > me['x1'] - 2: continue
        if (not is_caption_font(x) and x['size'] >= 8.5) or id(x) in inblk:
            limit = max(limit, x['bottom'])
    for b in blocks:
        if b is not me and b['bottom'] < cap_top and b['x1'] > left and b['x0'] < right:
            limit = max(limit, b['bottom'])
    objs = [o for o in (p.images + p.curves + p.rects + p.lines)
            if o['bottom'] <= cap_top + 2 and o['top'] >= limit - 2 and (o['x1'] - o['x0']) * (o['bottom'] - o['top']) > 4
            and not ((o['x0'] < 40 or o['x1'] > W - 40) and (o['x1'] - o['x0']) < 60)]   # coloured margin tabs
    objs += [x for x in ws if is_caption_font(x) and id(x) not in inblk and x['top'] >= limit and x['bottom'] <= cap_top - 1
             and x['x0'] < W - 45 and x['x1'] > 45]   # not the chapter number in the margin tab
    sel = [o for o in objs if left - 2 <= (o['x0'] + o['x1']) / 2 <= right + 2 and (o['x1'] - o['x0']) < W - 20]
    sel = sel or [o for o in objs if left - 2 <= (o['x0'] + o['x1']) / 2 <= right + 2]
    if not sel:
        return None
    box = [min(o['x0'] for o in sel), min(o['top'] for o in sel), max(o['x1'] for o in sel), max(o['bottom'] for o in sel)]
    pad = 4
    return [max(0, box[0] - pad), max(limit, box[1] - pad), min(W, box[2] + pad), min(cap_top - 1, box[3] + pad)]


def render(pg):
    td = tempfile.mkdtemp()
    subprocess.run(['pdftoppm', '-f', str(pg), '-l', str(pg), '-r', str(DPI), '-png', PDF, os.path.join(td, 'p')], check=True)
    return Image.open(os.path.join(td, sorted(os.listdir(td))[0])).convert('RGB')


def save(im, W, box, name):
    sc = im.width / W
    c = im.crop(tuple(int(v * sc) for v in box))
    if c.width > 1100: c = c.resize((1100, int(c.height * 1100 / c.width)), Image.LANCZOS)
    os.makedirs(PREV, exist_ok=True)
    fn = os.path.join(OUT, name + '.webp'); c.save(fn, 'WEBP', quality=82, method=6)
    pv = os.path.join(PREV, name + '.png'); c.save(pv)
    print('%s %dx%d %d KB  preview: %s' % (fn, c.width, c.height, os.path.getsize(fn) // 1024, pv))


def main():
    cmd = sys.argv[1]
    if cmd == 'page':
        pg = int(sys.argv[2]); im = render(pg)
        p = pdfplumber.open(PDF).pages[pg - 1]; sc = im.width / p.width; d = ImageDraw.Draw(im)
        for v in range(0, int(p.width) + 1, 50):
            d.line([(v * sc, 0), (v * sc, im.height)], fill=(255, 0, 0), width=1); d.text((v * sc + 2, 2), str(v), fill=(255, 0, 0))
        for v in range(0, int(p.height) + 1, 50):
            d.line([(0, v * sc), (im.width, v * sc)], fill=(0, 0, 255), width=1); d.text((2, v * sc + 2), str(v), fill=(0, 0, 255))
        os.makedirs(PREV, exist_ok=True); fn = os.path.join(PREV, 'page-%d.png' % pg); im.save(fn); print(fn); return
    fig = sys.argv[2]; ch, n = fig.split('.')
    pdf, p, pg, ws, cap = find(fig)
    if cmd == 'find':
        print('page', pg, 'caption at', round(cap['x0']), round(cap['top']), 'box', detect(p, ws, cap)); return
    if cmd == 'crop':
        box = detect(p, ws, cap); suffix = sys.argv[3] if len(sys.argv) > 3 else ''
        if not box: raise SystemExit('no artwork detected on page %d: use "page" and "box"' % pg)
    elif cmd == 'box':
        box = [float(v) for v in sys.argv[3:7]]; suffix = sys.argv[7] if len(sys.argv) > 7 else ''
    else:
        raise SystemExit(__doc__)
    print('page', pg, 'box', [round(v) for v in box])
    save(render(pg), p.width, box, 'cu%s-%s%s' % (ch, n, suffix))


if __name__ == '__main__':
    main()
