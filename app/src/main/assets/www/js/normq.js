/* Imaging: "Normal or not?". Ten clean scans, some normal and some not, matched for the kind of scan. The reader decides,
   and when the scan is not normal taps the abnormal spot. A normal answer lists the structures that prove it. */
(function(){
if(typeof EXTRA==="undefined"||!globalThis.SVX)return;const {scan,badge}=SVX;TABOF.normq="imaging";
/* normal-series slices that carry a harmless finding, or a view with nothing comparable */
const NOT=new Set(["dk4_699_6","dk4_700_3","dk4_470_5","dk4_1034_1","dk4_1236_6","dk4_102_2","dk4_148_2","dk4_470_6"]);
const plane=k=>((IMG[k][6]||"").split(" ")[0]),kind=k=>/^MRI/.test(IMG[k][2])?"MR":IMG[k][2],win=k=>/bone window/.test(IMG[k][6]||"")?"b":"s";
const clean=k=>!!(ANNO[k]&&ANNO[k].c),grp=r=>spotGroup(r);
const areaOf=(a,r)=>a==="all"||a==="read"||IAREAS[a].regs.includes(r);
/* "read": only the series and diseases of the lessons already read */
const rdS=(a,s)=>a!=="read"||readLes().some(l=>(LESSER[l]||[]).includes(s.id)),rdC=(a,c)=>a!=="read"||readLes().some(l=>lesCond(c,l));
const normals=a=>SERIES.filter(s=>!s.hide&&s.id!=="pet-normal"&&areaOf(a,s.r)&&rdS(a,s)).flatMap(s=>s.slices.filter(x=>clean(x.k)&&!NOT.has(x.k)).map(x=>({k:x.k,s:s.id,r:s.r})));
const bads=a=>CONDS.filter(c=>c.core&&!SKIP.has(c.id)&&!/After surgery|Variants/.test(c.cat)&&areaOf(a,c.r)&&rdC(a,c)).flatMap(c=>c.imgs.slice(0,6).filter(k=>clean(k)&&!SKIPK.has(k)&&!SERIES.some(s=>s.slices.some(x=>x.k===k))).map(k=>({k,c:c.id,r:c.r})));
/* what proves each normal scan is normal, by series */
const CHECK={"middle-ear-facial-nerve-ct":["The middle ear holds black air, with no soft tissue in it","The ossicles are whole and in line","The bone round the inner ear is dense, with no dark halo or break"],
 "iac-nerves-t2":["Fluid in the inner ear and its canals is evenly white","The nerves cross as thin dark lines, with no lump on them","The space round them holds only fluid"],
 "sinus-drainage-ct":["The sinuses are black with air, and the lining is thin or not seen","The bony walls are whole and in place","The drainage paths are open"],
 "sinus-mri-normal":["Air in the sinuses is black, with no more than a thin grey lining","No mass in the nose or the sinuses","The two sides match"],
 "larynx-levels-ct":["The fat in front of the epiglottis and beside the airway is dark and clean","The two sides match","The airway is open, with no mass"],
 "neck-spaces-normal":["The two sides match","The fat between the spaces is clean and not pushed","The airway is open, with no mass and no large node"],
 "parotid-normal":["The gland looks even, with no mass","The duct is thin","The fat beside the throat is in place on both sides"],
 "mouth-jaws-tmj":["The outer line of the bone is whole","No dark cavity round the roots","The muscles and the fat between them match on the two sides"],
 "airway-films-normal":["Below the cords the airway has two rounded shoulders, not a steeple","The narrowing is the same on both sides","The air column is central"]};
/* labels on an abnormal scan that name a normal part: they do not count as finding the disease */
const PLAIN=/^(normal\b|spared\b|intact\b|submandibular gland|carotid sheath vessels|sternocleidomastoid|mylohyoid( muscle)?$|genioglossus$|internal carotid artery$|internal jugular vein$|common carotid artery$|digastric|vallecula$|hypopharynx$|cervical oesophagus$|cochlea$|facial nerve$|vestibular nerves$|foramen ovale$|crus communis$|petrous apex$|left thyroid lobe$|dental filling|septum between|prominent floor|air in the residual|open internal|left brachiocephalic|well-defined (lateral|medial))|\(not invaded\)|, not invaded$|, spared$|capsule intact|rim intact|buttress intact|free of tumour|opposite|preserved$/i;
const SKIP=new Set(["reactive-node"]),SKIPK=new Set(["dk4_858_5","dk4_858_3"]);
/* only kinds of scan that also exist as a normal one, or the kind would give the answer away */
const same=x=>grp(x.r)+kind(x.k);
const pool=a=>{const t=new Set(normals(a).map(same));return bads(a).filter(x=>t.has(same(x))&&ab(ANNO[x.k]).length)};
let Q=null;
function start(a){const N=shuffle7(normals(a)),B=shuffle7(pool(a)),n=Math.min(4+Math.floor(Math.random()*3),N.length),qs=[],seen=new Set();
  const im=k=>[grp0(k),plane(k),kind(k),win(k)].join();function grp0(k){const x=N.concat(B).find(z=>z.k===k);return grp(x.r)}
  const pickN=N.slice(0,n);pickN.forEach(x=>qs.push({k:x.k,s:x.s,r:x.r,n:1}));
  /* the abnormal scans follow the mix of the normal ones, so the kind of scan gives nothing away */
  const kinds=shuffle7(pickN.map(x=>im(x.k)).concat(shuffle7(N.slice(n)).map(x=>im(x.k))));let i=0;
  while(qs.length<10&&i<400){const t=kinds.length?kinds[i%kinds.length]:null,strict=i<120;i++;
    const x=B.find(b=>!seen.has(b.c)&&!seen.has(b.k)&&(strict?im(b.k)===t:im(b.k).split(",").slice(0,3).join()===(t||"").split(",").slice(0,3).join()||i>260));if(x){seen.add(x.c);seen.add(x.k);qs.push({k:x.k,c:x.c,r:x.r,n:0})}}
  /* too few lessons read to make a fair round */
  if(a==="read"&&(qs.length<6||!qs.some(q=>q.n)||!qs.some(q=>!q.n))){toast("Too few scans from your lessons yet, so this round uses every region");return start("all")}
  Q={a,qs:shuffle7(qs),i:0,st:"ask",ok:0,over:0,miss:0,hit:0,bad:0,tries:0};go("normq"+(a==="all"?"":":"+a))}
const back=()=>/^(all|read)$/.test(Q.a)?"imaging":"iarea:"+Q.a;
function view(arg){if(!Q||!Q.qs.length){start(arg||"all");return}draw()}
function finish(){const m=Q.qs.filter(q=>q.n).length,p=Q.qs.length-m;
  V().innerHTML=`<div class="hero"><span class="eyebrow">Normal or not? · done</span><h1>${Q.ok} of ${Q.qs.length}</h1>
   <p class="lede">${Q.over>Q.miss?"You called normal scans abnormal. Spend an evening on the normal series.":Q.miss>Q.over?"You passed abnormal scans as normal. Use Step by step on each scan until the order is a habit.":Q.ok===Q.qs.length?"Every call was right.":"Your two kinds of mistake are balanced. Keep going."}</p></div>
   <div class="nqsum"><div><b>${m-Q.over}/${m}</b><span>normal scans called normal</span></div><div><b>${p-Q.miss}/${p}</b><span>abnormal scans caught</span></div><div><b>${Q.hit}/${p}</b><span>right spot at the first tap</span></div></div>
   <div class="prows">${Q.qs.map(q=>`<button class="prow" data-go="${q.n?"series:"+q.s:"cond:"+q.c}"><span class="pn ${q.ok?"c3":"c1"}">${q.ok?"✓":"✕"}</span><span class="pt"><strong>${q.n?"Normal":esc(CMAP2[q.c].t)}</strong><small>${esc(scanInfo(q.k))}</small></span>${ic("chev",18)}</button>`).join("")}</div>
   <div class="actions"><button class="btn primary" data-normq="${Q.a}">Ten more</button><button class="btn" data-go="${back()}">Imaging</button></div>`}
function draw(){const q=Q.qs[Q.i];if(!q)return finish();const an=ANNO[q.k],done=Q.st==="done";
  const tap=Q.st==="tap",where=Q.a==="all"?"":Q.a==="read"?" · lessons read":" · "+esc(IAREAS[Q.a].t);
  V().innerHTML=`<div class="spothead"><span class="eyebrow">Normal or not? · ${Q.i+1} of ${Q.qs.length}${where}</span><button class="linkbtn" data-go="${back()}">End</button></div><div class="qbar"><i style="width:${100*Q.i/Q.qs.length}%"></i></div>
   <div class="spotgrid2"><div class="spotimg"><div class="svbox spotsv" id="nqb"></div></div><p class="cinfo">${esc(scanInfo(q.k))}</p><div>
   ${Q.st==="ask"?`<p class="spotq">Is this scan normal?</p><div class="nqbt"><button class="btn" data-nq="1">Normal</button><button class="btn" data-nq="0">Not normal</button></div>`:""}
   ${tap?`<p class="spotq">${Q.msg}</p><p class="lede small" aria-live="polite">${Q.hint||"Tap the abnormal spot on the scan."}</p><button class="btn wide" data-nqshow>Show me</button>`:""}
   ${done?`<div class="card csec explain nqcard"><strong class="${q.ok?"okt":"badt"}">${q.ok?"Correct.":q.n?"This one is normal.":"This one is not normal."} ${q.n?"":esc(CMAP2[q.c].t)+"."}</strong>
     ${q.n?`<p><b>What makes it normal</b></p><ul>${(CHECK[q.s]||[]).map(x=>`<li>${x}</li>`).join("")}</ul><p class="lede small">Tap a name to see where it is.</p>`:`<p>${esc(IMG[q.k][3])}</p>`}</div>
     <div class="svrows">${an.f.map((f,i)=>`<button class="svrow" data-nqf="${i}">${badge(an,f)}<span class="svnm">${esc(f[1])}</span></button>`).join("")}</div>
     <div class="trchips"><button class="chip big ${q.n?"norm":"anat"}" data-go="${q.n?"series:"+q.s:"cond:"+q.c}">${q.n?"Open the normal series":"Open "+esc(CMAP2[q.c].t)}</button></div>
     <button class="btn primary wide" data-nqnext>${Q.i+1<Q.qs.length?"Next scan":"See results"}</button>`:""}</div></div>`;
  const vw=scan(q.k,V().querySelector("#nqb"),"nq");Q.vw=vw;vw.clean(true);
  if(done&&!q.n)vw.sel(ab(an).flatMap(i=>an.f[i][2]));
  vw.svg.addEventListener("click",ev=>{const pt=vw.at(ev);vw.tap(pt);
    if(Q.st==="tap"){const j=vw.near(pt,1.5),good=(j!=null&&ab(an).includes(j))||ab(an).some(i=>inside(an.f[i][2],pt,IMG[q.k][0]));if(good){if(!Q.tries){Q.hit++}Q.st="done";draw();return}
      Q.tries++;if(Q.tries>=2){Q.st="done";draw();return}Q.hint="Not there. Compare the two sides and try once more.";const e=V().querySelector("[aria-live]");if(e)e.textContent=Q.hint;return}
    if(Q.st==="done"){const j=vw.near(pt);pick(j)}})}
/* findings that are the abnormality, not a normal landmark named for comparison */
const ab=an=>{const l=an.f.map((f,i)=>PLAIN.test(f[1])?-1:i).filter(i=>i>=0);return l};
/* arrows often ring the edge of a mass: a tap in the middle of them is right too */
function inside(P,t,w){const far=Math.max(0,...P.map(p=>Math.hypot(p[0]-P[0][0],p[1]-P[0][1])));if(far>w*(P.length<3?.25:.45))return false; /* two separate lesions, not one mass */
  if(P.length<3)return P.length===2&&Math.hypot((P[0][0]+P[1][0])/2-t[0],(P[0][1]+P[1][1])/2-t[1])<=Math.hypot(P[0][0]-P[1][0],P[0][1]-P[1][1])/2;
  const S=P.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]),x=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),h=q=>{const r=[];for(const p of q){while(r.length>1&&x(r[r.length-2],r[r.length-1],p)<=0)r.pop();r.push(p)}r.pop();return r};
  const H=h(S).concat(h(S.reverse()));return H.every((p,i)=>x(p,H[(i+1)%H.length],t)>=0)}
function pick(j){const an=ANNO[Q.qs[Q.i].k];Q.vw.sel(j==null?[]:an.f[j][2]);V().querySelectorAll("[data-nqf]").forEach(b=>b.classList.toggle("on",+b.dataset.nqf===j))}
document.addEventListener("click",e=>{const s=e.target.closest&&e.target.closest("[data-normq]");if(s){Q=null;start(s.dataset.normq);window.scrollTo(0,0);return}
  if(!Q||!(cur||"").startsWith("normq"))return;const b=e.target.closest("[data-nq],[data-nqshow],[data-nqnext],[data-nqf]");if(!b)return;const q=Q.qs[Q.i];
  if(b.dataset.nq!=null){const said=+b.dataset.nq;q.ok=said===q.n;if(q.ok)Q.ok++;else if(q.n)Q.over++;else Q.miss++;
    ST.normq=ST.normq||{n:0,r:0};ST.normq.n++;if(q.ok)ST.normq.r++;save();Q.tries=0;Q.hint="";
    if(q.n)Q.st="done";else if(said===0){Q.st="tap";Q.msg="Right, it is not normal. Where?"}else{Q.st="tap";Q.tries=1;Q.msg="It is not normal. Can you find why?"}draw();return}
  if(b.dataset.nqshow!=null){Q.st="done";draw();return}
  if(b.dataset.nqnext!=null){Q.i++;Q.st="ask";draw();window.scrollTo(0,0);return}
  if(b.dataset.nqf!=null){const on=b.classList.contains("on");pick(on?null:+b.dataset.nqf);const r=Q.vw.svg.getBoundingClientRect();if(!on&&(r.top<50||r.bottom>innerHeight))Q.vw.svg.scrollIntoView({behavior:"smooth",block:"center"})}});
EXTRA.normq=view;globalThis.NORMQ={normals,bads:pool,ab,start,inside,state:()=>Q};
})();
