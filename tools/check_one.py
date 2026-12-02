#!/usr/bin/env python3
"""Compile individual source files without writing anything, to catch format errors early.
usage: python3 tools/check_one.py content/clinic/otosc.txt content/theatre/133.txt ...
Prints words / figures per file, or the error. Safe to run in parallel (read-only)."""
import os, sys, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_articles as B

bad = 0
for f in sys.argv[1:]:
    tid = os.path.basename(f)[:-4]
    try:
        text = open(f, encoding='utf-8').read()
        if '/theatre/' in f:
            B.OPN[0] = int(tid); tid = 'op' + tid
        h, meta = B.compile_one(tid, text)
        B.OPN[0] = 0
        print('OK   %-28s %6d words %3d figures' % (f, meta.get('w', 0), len(meta.get('fx', []))))
    except Exception as e:
        bad += 1
        print('FAIL %-28s %s: %s' % (f, type(e).__name__, e))
sys.exit(1 if bad else 0)
