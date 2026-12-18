#!/usr/bin/env python3
"""Check the clinical case bank (content/cases/*.json) against its articles.

  python3 tools/check_cases.py [topic ...]

1. The format and coverage checks of build_cases.py (5 options, a reason for every wrong option, every teaching
   point tested, pictures in the imaging library, sections that exist).
2. Every number written in an explanation, a wrong-option reason or an option must appear in the article
   (content/clinic/<topic>.txt), or in the caption of the case's own picture. Numbers in the stem and in the
   "info" blocks are the patient's (age, temperature, acuity) and are not checked.
3. The key must not be spottable from its format: in a step whose options have parts separated by "; ", every
   the key must not be the only option with the most parts, and must not win a part-by-part majority vote.
Exit code 1 on any problem.
"""
import json, os, re, sys
from collections import Counter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_cases as B

NUM = re.compile(r'(?<![\w.])(\d+(?:\.\d+)?)(?![\w])')


def parts(s):
    return [x.strip() for x in re.split(r';\s+', s) if x.strip()]


def format_cue(st):
    o, a = st['o'], st['a']
    n = [len(parts(x)) for x in o]
    if max(n) > 1 and n[a] == max(n) and n.count(max(n)) == 1:
        return 'the key is the only option with %d parts (%s)' % (max(n), n)
    if len(set(n)) == 1 and n[0] > 1:
        P = [[p.lower() for p in parts(x)] for x in o]
        for j in range(n[0]):
            mc = Counter(p[j] for p in P).most_common(2)
            if not (mc[0][1] > 1 and mc[0][1] > mc[1][1] and mc[0][0] == P[a][j]):
                return None
        return 'the key wins a part-by-part majority vote'
    return None


def nums(t):
    return set(NUM.findall(re.sub(r'(\d),(\d{3})', r'\1\2', t or '')))


def main(want):
    IMG = B.images()
    probs = []
    topics = sorted(f[:-5] for f in os.listdir(B.SRC) if f.endswith('.json'))
    for topic in topics:
        if want and topic not in want: continue
        d = json.load(open(os.path.join(B.SRC, topic + '.json'), encoding='utf-8'))
        errs, cov = B.validate(topic, d, IMG)
        probs += errs
        art = open(os.path.join(B.CLIN, topic + '.txt'), encoding='utf-8').read()
        have = nums(art)
        for c in d.get('cases', []):
            for i, s in enumerate(c.get('steps', [])):
                ok = have | nums((s.get('img') or {}).get('cap', ''))
                for c2 in c.get('steps', [])[:i + 1]:
                    ok |= nums((c2.get('img') or {}).get('cap', ''))
                cue = format_cue(s)
                if cue:
                    probs.append('%s %s step %d: %s, so the answer gives itself away' % (topic, c['id'], i + 1, cue))
                fields = [('ex', s.get('ex'))] + [('reason %d' % j, x) for j, x in enumerate(s.get('no') or []) if x] + [('option %d' % j, x) for j, x in enumerate(s.get('o') or [])]
                for name, txt in fields:
                    for n in sorted(nums(txt) - ok):
                        probs.append('%s %s step %d %s: number %s is not in the article' % (topic, c['id'], i + 1, name, n))
        if not errs:
            print('%-12s ok  %d cases, %d decisions, %d pictures, %d/%d teaching points' % (topic, len(d['cases']), sum(len(c['steps']) for c in d['cases']), sum(1 for c in d['cases'] for s in c['steps'] if s.get('img')), len(cov), len(d['facts'])))
    if probs:
        print('\n'.join(probs)); sys.exit(1)


if __name__ == '__main__':
    main(set(sys.argv[1:]))
