import sys,re
BOX=('pearl','flag','exam','update','note','ward','pit','differ','table','tree','ladder','path','see','danger','senior','consent','skills','how','evidence')
def longs(art,th=380):
  L=open(f'/home/claude/ent-atlas-android/content/clinic/{art}.txt').read().split('\n');box=False;res=[];h=''
  for i,l in enumerate(L,1):
    if box:
      if l.strip()=='!!': box=False
      continue
    m=re.match(r'!(\w+)',l)
    if m and m.group(1) in BOX: box=True; continue
    if l.startswith('#'): h=l
    if l.startswith(('#','!','@')): continue
    if len(l)>th: res.append((i,h,l))
  return res
if __name__=='__main__':
  for a in sys.argv[1:]:
    print('=====',a)
    ph=None
    for i,h,l in longs(a):
      if h!=ph: print('  ['+h+']'); ph=h
      print(f'@@ {i}\n{l}')
