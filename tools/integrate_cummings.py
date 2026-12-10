#!/usr/bin/env python3
"""Fold the Cummings writers' reports into the app's registries. Safe to re-run.
- SRC <id>: Cummings ch. N, M      -> appends "Cummings ch. N, M" to the topic's sources (srcs) in clinic/data.js
- NEWTOPIC {json}                  -> registers a new Clinical topic in clinic/data.js (+ empty links.js entry)
usage: python3 tools/integrate_cummings.py /home/claude/cummings/reports/*.md"""
import json, os, re, sys
W = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'app/src/main/assets/www/clinic/')
p = W + 'data.js'; s = open(p, encoding='utf-8').read()
pre = 'window.CLINIC_DATA='; assert s.startswith(pre)
D = json.loads(s[len(pre):].rstrip().rstrip(';'))
byid = {t['id']: t for t in D['t']}
srcs, new = {}, []
for f in sys.argv[1:]:
    for ln in open(f, encoding='utf-8'):
        ln = ln.strip().lstrip('-* ').strip('`')
        m = re.match(r'SRC\s+([a-z0-9_]+)\s*:\s*(.*)', ln)
        if m:
            body = m.group(2); nums = set()
            body = re.sub(r'(\d+)\s+to\s+(\d+)', lambda r: ', '.join(str(x) for x in range(int(r.group(1)), int(r.group(2)) + 1)) if int(r.group(2)) - int(r.group(1)) < 10 else r.group(0), body)
            for g in re.findall(r'\bch(?:apters?|\.)?\s*((?:\d+(?:\s*(?:,|and|\+)\s*)?)+)', body):
                nums.update(int(x) for x in re.findall(r'\d+', g))
            if not nums:
                nums.update(int(x) for x in re.findall(r'\d+', body.split('(')[0]))
            nums = {x for x in nums if 1 <= x <= 215}
            srcs.setdefault(m.group(1), set()).update(nums); continue
        if ln.startswith('NEWTOPIC '):
            try: new.append(json.loads(ln[9:]))
            except Exception as e: print('bad NEWTOPIC in', f, e)
added = []
for t in new:
    if t['id'] in byid: continue
    if not os.path.exists(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'content', 'clinic', t['id'] + '.txt')):
        print('skip', t['id'], '(no article file)'); continue
    rec = dict(id=t['id'], t=t['t'], g=t['g'], src='C' + ','.join(str(x) for x in sorted(srcs.get(t['id'], []))), one=t.get('one', ''),
               call=[], cls=[], why=[], feat=[], dx=[], ddx=t.get('ddx', []), tx=[], ops=t.get('ops', []), cx=[], pearl=[],
               an=t.get('an', []), rel=[r for r in t.get('rel', []) if r in byid], fu=[], tb=[], diff=[], srcs='', sum=t.get('sum', []))
    last = max(i for i, x in enumerate(D['t']) if x['g'] == rec['g'])
    D['t'].insert(last + 1, rec); byid[rec['id']] = rec; added.append(rec['id'])
for tid, nums in srcs.items():
    t = byid.get(tid)
    if not t: print('SRC for unknown topic', tid); continue
    txt = 'Cummings ch. ' + ', '.join(str(x) for x in sorted(nums))
    cur = re.sub(r'(,? and |, )?Cummings ch\. [\d, ]+', '', t.get('srcs', '')).strip()
    t['srcs'] = (cur + ' and ' + txt) if cur else txt
    code = 'C' + ','.join(str(x) for x in sorted(nums))
    parts = [x for x in t.get('src', '').split(';') if x and not x.startswith('C')]
    t['src'] = ';'.join(parts + [code])
open(p, 'w', encoding='utf-8').write(pre + json.dumps(D, ensure_ascii=False, separators=(',', ':')) + ';\n')
p = W + 'links.js'; s = open(p, encoding='utf-8').read()
i = s.find('window.CLINIC_LINKS='); head = s[:i]; L = json.loads(s[i + len('window.CLINIC_LINKS='):].rstrip().rstrip(';'))
for k in added: L.setdefault(k, {'im': [], 'rd': []})
open(p, 'w', encoding='utf-8').write(head + 'window.CLINIC_LINKS=' + json.dumps(L, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('new topics:', added); print('sources updated:', len(srcs))
