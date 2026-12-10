import sys,re,collections
art,fn=sys.argv[1],sys.argv[2]
p=f'/home/claude/ent-atlas-android/content/clinic/{art}.txt'
L=open(p).read().split('\n')
blocks={};cur=None
for l in open(fn).read().split('\n'):
  m=re.match(r'@@ (\d+)\s*$',l)
  if m: cur=int(m.group(1)); blocks[cur]=[]; continue
  if cur is not None: blocks[cur].append(l)
def nums(s): return collections.Counter(re.findall(r'\d+(?:\.\d+)?',s))
def links(s): return collections.Counter(re.findall(r'\[\[[^\]]+\]\]',s))
def words(s): return len(re.findall(r'[A-Za-z]+',s))
bad=0
for n in blocks:
  if len(L[n-1])<=380: print('LINE',n,'is not a long line: stale line numbers? aborting'); sys.exit(2)
for n,new in blocks.items():
  while new and not new[-1].strip(): new.pop()
  old=L[n-1]; nt='\n'.join(new)
  if not new: print('EMPTY',n); bad=1; continue
  if any(x.startswith('@@') for x in new): print('BAD',n); bad=1
  d1=nums(old)-nums(nt); d2=links(old)-links(nt); d3=nums(nt)-nums(old)
  if d1 or d2: print(f'L{n} MISSING nums {dict(d1)} links {dict(d2)}'); bad=1
  if d3: print(f'L{n} extra nums {dict(d3)}')
  wo,wn=words(old),words(nt)
  if wn<wo*0.85: print(f'L{n} words {wo}->{wn}'); bad=1
  for x in new:
    if x.startswith('  ') and not x.startswith('  - ') and not re.match(r'  \d+\. ',x): print('indent?',n,x[:40])
if bad and '-f' not in sys.argv: print('NOT APPLIED'); sys.exit(1)
for n in sorted(blocks,reverse=True):
  L[n-1:n]=blocks[n]
open(p,'w').write('\n'.join(L)); print('applied',len(blocks))
