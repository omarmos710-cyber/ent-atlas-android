/* Imaging: three additions on top of js/app.js.
   1. Normal series: tap a name in the list (or the scan) and the spotlight shows where it is; a line under every scan
      gives plane, test and window or sequence. A route such as series:iac-nerves-t2~3 opens that slice (used by lesson links).
   2. Unknown cases: a one-line history and clean scans, the reader writes a report, then compares it with the answer.
   3. Every imaging lesson ends with its own scans: normal series, core conditions and image questions. */
(function(){
if(typeof EXTRA==="undefined"||typeof CONDS==="undefined"||!globalThis.SVX)return;
const {scan,badge}=SVX;TABOF.unk="imaging";
const FULL='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
const fullBtn=(set,i)=>`<button class="svfull" data-scan data-set="${set}" data-i="${i}" aria-label="Open full screen">${FULL}</button>`;

/* ---------- 1. normal series ---------- */
let HL=-1,HK="",VW=null;
window.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-svshow]");if(!b)return;const j=+b.dataset.svshow;HL=HL===j&&!SV.hide?-1:j;if(!SV.hide)show()},true);
function legOf(){const s=SMAP[SV.id];return s?s.slices[SV.i].leg||[]:[]}
function show(){const v=V();v.querySelectorAll("[data-svshow]").forEach(b=>b.classList.toggle("on",+b.dataset.svshow===HL));if(!VW)return;
  const l=legOf()[HL],i=l?legIndex(HK,l[0],l[1]):-1;VW.sel(i<0?[]:VW.a.f[i][2]);
  if(i>=0){const r=VW.svg.getBoundingClientRect();if(r.top<50||r.top>innerHeight*.6)VW.svg.scrollIntoView({behavior:"smooth",block:"center"})}}
const _vs=vSeries;
vSeries=function(arg){let [id,n]=String(arg).split("~");
  if(n!=null){if(ORIGIN["series:"+arg])ORIGIN["series:"+id]=ORIGIN["series:"+arg];SV={id,i:+n||0,hide:false,shown:{}};cur="series:"+id}
  _vs(id);const s=SMAP[id];if(!s)return;const x=s.slices[SV.i],k=x.k,v=V();if(k!==HK){HL=-1;HK=k}VW=null;
  const im=v.querySelector(".svimg");if(!im)return;
  const p=document.createElement("p");p.className="cinfo";p.innerHTML=(x.t&&x.t.length<90&&!/slice/.test(x.t)?`<b>${esc(x.t)}</b> · `:"")+esc(scanInfo(k));im.after(p);
  const h=v.querySelector(".svh h2");if(h)h.textContent="On this scan";
  const a=ANNO[k],pic=im.querySelector(".svpic");
  if(a&&pic){const box=document.createElement("div");box.className="svbox";pic.replaceWith(box);VW=scan(k,box,"sn");box.insertAdjacentHTML("beforeend",fullBtn(s.slices.map(z=>z.k).join(","),SV.i));
    VW.svg.addEventListener("click",ev=>{if(SV.hide)return;const pt=VW.at(ev),j=VW.near(pt);VW.tap(pt);if(j==null){HL=-1;show();return}const f=a.f[j];HL=legOf().findIndex(l=>l[1]===f[1]||(a.s!=="k"&&String(l[0])===String(f[0])));show()});
    if(a.s==="k")v.querySelectorAll(".legend [data-svshow]").forEach(b=>{const l=legOf()[+b.dataset.svshow],i=l?legIndex(k,l[0],l[1]):-1,c=b.querySelector(".lnum");if(i>=0&&c)c.outerHTML=badge(a,a.f[i])})}
  if(!a&&/^ia/.test(k)){const c=v.querySelector(".svcap");if(c)c.insertAdjacentHTML("beforeend",'<p class="lede small">Tap the scan to open it full screen and zoom.</p>')}
  if(HL>=0)show()};
EXTRA.series=vSeries;

/* ---------- 2. unknown cases ---------- */
let U=null;
const pool=a=>CONDS.filter(c=>c.core&&c.hx&&c.kf&&spotImgs(c).length&&(a==="all"||(a==="read"?readLes().some(l=>lesCond(c,l)):isLes(a)?lesCond(c,a):IAREAS[a].regs.includes(c.r))));
function pick(a,not){const S=ST.unk||{},l=pool(a).filter(c=>c.id!==not);if(!l.length)return null;const w=c=>{const s=S[c.id];return !s?0:s[1]===0?1:s[1]===1?2:3};
  const m=Math.min(...l.map(w)),b=l.filter(c=>w(c)===m);return b[Math.floor(Math.random()*b.length)]}
function deal(a,not){const c=pick(a,not);if(!c)return null;const im=isLes(a)&&LESCOND[a]?lesImgs(c,a):spotImgs(c),cl=im.filter(cleanScan);const rp=(globalThis.REPORTS||{})[c.id];let keys=cl.length?cl:im.filter(k=>ANNO[k]).concat(im.filter(k=>!ANNO[k]));if(rp&&im.includes(rp[0]))keys=[rp[0]].concat(keys.filter(k=>k!==rp[0]));keys=keys.slice(0,3);
  return {a,id:c.id,keys,i:0,done:false,open:null,txt:"",dx:""}}
const nm=a=>a==="all"?"":a==="read"?"lessons read":isLes(a)?(ILES.find(x=>x[0]===a)||[])[3]||"":IAREAS[a].t;
function vUnk(arg){const a=arg||"all";if(!U||U.a!==a)U=deal(a);if(!U){V().innerHTML=`<p class="empty">No cases for this area yet.</p>`;return}draw()}
function draw(){const c=CMAP2[U.id],k=U.keys[U.i],an=ANNO[k],S=ST.unk||{},l=pool(U.a),seen=l.filter(x=>S[x.id]).length;
  const back=isLes(U.a)?"cl:t-"+U.a:/^(all|read)$/.test(U.a)?"imaging":"iarea:"+U.a;
  V().innerHTML=`<div class="rhead"><button class="back" data-go="${back}" aria-label="Back">${ic("back",20)}</button><div class="rt"><span class="eyebrow">Unknown case${nm(U.a)?" · "+esc(nm(U.a)):""} · ${seen} of ${l.length} read</span><h1 class="h1s">${U.done?esc(c.t):"What is this?"}</h1></div></div>
   <p class="unkhx">${esc(c.hx)}</p>
   <div class="unkg"><div><div class="unkim"><div class="svbox" id="unkb"></div></div><p class="cinfo">${esc(scanInfo(k))}${!U.done&&!cleanScan(k)?" · the book's own marks are printed on it":""}</p>
   ${U.keys.length>1?`<div class="unkt" role="group" aria-label="Scans">${U.keys.map((z,i)=>`<button data-ui="${i}" aria-pressed="${i===U.i}">Scan ${i+1}</button>`).join("")}</div>`:""}
   ${U.done&&an?`<div class="svlh"><h3>On this image</h3></div><div class="svrows">${an.f.map((f,i)=>`<button class="svrow${U.open===i?" on":""}" data-uf="${i}">${badge(an,f)}<span class="svnm">${esc(f[1])}</span></button>`).join("")}</div>`:""}</div>
   <div>${U.done?answer(c):`<label class="unkl" for="unkr">What do you see?</label><textarea id="unkr" rows="5" placeholder="Site and side. Extent and edge. What it is made of. What it does to its neighbours.">${esc(U.txt)}</textarea>
     <label class="unkl" for="unkd">Your diagnosis</label><input id="unkd" type="text" value="${esc(U.dx)}" autocomplete="off" placeholder="One diagnosis, or two">
     <button class="btn primary wide" data-ushow>Show the answer</button>`}</div></div>`;
  const box=V().querySelector("#unkb");
  if(an){const vw=scan(k,box,"su");U.vw=vw;if(!U.done)vw.clean(true);else if(U.open!=null)vw.sel(an.f[U.open][2]);
    vw.svg.addEventListener("click",ev=>{const pt=vw.at(ev);vw.tap(pt);if(!U.done)return;const j=vw.near(pt);U.open=j;vw.sel(j==null?[]:an.f[j][2]);V().querySelectorAll("[data-uf]").forEach(b=>b.classList.toggle("on",+b.dataset.uf===j))})}
  else box.innerHTML=`<img src="${imSrc(k)}" alt="Scan">`;
  box.insertAdjacentHTML("beforeend",fullOk()?fullBtn(U.keys.join(","),U.i):"")}
/* full screen shows the book's caption, so it is offered only after the answer */
const fullOk=()=>U.done;
/* one report for each scan: the scans of a condition often come from different patients */
const sameP=(k,i)=>i>0&&/\bsame (patient|child|boy|girl|man|woman|infant|case|lesion)\b/i.test(IMG[k][3]||"");
/* the written report for the first scan (js/reports.js), in the order of the lesson on describing */
const RL=["Site and side","Extent and edge","What it is made of","Neighbours"];
const repOf=c=>{const r=(globalThis.REPORTS||{})[c.id];return r&&r[0]===U.keys[0]?r:null};
function model(c,r,ul){const more=U.keys.slice(1);return `<section class="card csec urep"><h2>Model report</h2><p class="cinfo">${U.keys.length>1?"Scan 1: ":""}${esc(scanInfo(r[0]))}</p>
   <dl>${RL.map((l,i)=>`<dt>${l}</dt><dd>${esc(r[i+1])}</dd>`).join("")}<dt>Conclusion</dt><dd><b>${esc(r[5])}</b></dd><dt>Next step</dt><dd>${esc(r[6])}</dd></dl></section>
   ${more.length?`<section class="card csec"><h2>${more.length>1?"The other scans":"The other scan"}</h2>${more.every((k,i)=>sameP(k,i+1))?"":`<p class="lede small">The same disease, but not always the same person.</p>`}${more.map((k,i)=>`<h3>Scan ${i+2}: ${esc(scanInfo(k))}</h3>${ANNO[k]?ul(ANNO[k].f.map(x=>x[1])):`<p>${esc(IMG[k][3]||"")}</p>`}`).join("")}</section>`:""}
   <section class="card csec"><h2>${esc(c.t)}: what to know</h2><h3>It usually looks like this</h3>${ul(c.kf.see)}<h3>Not to be missed</h3>${ul(c.kf.chk,"chk")}</section>`}
function answer(c){const rp=repOf(c);const ul=(x,cl)=>`<ul${cl?` class="${cl}"`:""}>${x.map(y=>`<li>${esc(y)}</li>`).join("")}</ul>`;
  return `${U.txt||U.dx?`<section class="card csec unkme"><h2>Your report</h2>${U.txt?`<p>${esc(U.txt)}</p>`:""}${U.dx?`<p><b>${esc(U.dx)}</b></p>`:""}</section>`:""}
   ${rp?model(c,rp,ul):`<section class="card csec"><h2>Model report</h2>${U.keys.length>1&&!U.keys.every((k,i)=>!i||sameP(k,i))?`<p class="lede small">These scans show the same disease, not always the same person, so each one has its own findings.</p>`:""}${U.keys.map((k,i)=>`<h3>${U.keys.length>1?`Scan ${i+1}: `:"Scan: "}${esc(scanInfo(k))}</h3>${ANNO[k]?ul(ANNO[k].f.map(x=>x[1])):`<p>${esc(IMG[k][3]||"")}</p>`}`).join("")}<h3>Conclusion</h3><p><b>${esc(c.t)}.</b></p><h3>What this disease usually looks like</h3>${ul(c.kf.see)}<h3>Not to be missed</h3>${ul(c.kf.chk,"chk")}</section>`}
   <section class="card csec"><h2>Could it be something else?</h2>${ul(c.kf.dd)}</section>
   <p class="unkq">How did you do?</p><div class="unks"><button data-um="2">Got it</button><button data-um="1">Partly</button><button data-um="0">Missed it</button></div>
   <button class="btn wide" data-go="cond:${c.id}">Open the condition page</button>`}
const keep=()=>{const r=$("#unkr"),d=$("#unkd");if(r)U.txt=r.value;if(d)U.dx=d.value};
document.addEventListener("click",e=>{if(!U||!(cur||"").startsWith("unk"))return;const b=e.target.closest("[data-ui],[data-uf],[data-ushow],[data-um]");if(!b)return;
  if(b.dataset.ui!=null){keep();U.i=+b.dataset.ui;U.open=null;draw();return}
  if(b.dataset.uf!=null){const j=+b.dataset.uf;U.open=U.open===j?null:j;const an=ANNO[U.keys[U.i]];U.vw.sel(U.open==null?[]:an.f[U.open][2]);V().querySelectorAll("[data-uf]").forEach(x=>x.classList.toggle("on",+x.dataset.uf===U.open));
    const r=U.vw.svg.getBoundingClientRect();if(r.top<50||r.bottom>innerHeight)U.vw.svg.scrollIntoView({behavior:"smooth",block:"center"});return}
  if(b.dataset.ushow!=null){keep();U.done=true;U.i=0;U.open=null;draw();window.scrollTo(0,0);return}
  if(b.dataset.um!=null){ST.unk=ST.unk||{};ST.unk[U.id]=[Date.now(),+b.dataset.um];save();U=deal(U.a,U.id);draw();window.scrollTo(0,0)}});
EXTRA.unk=vUnk;

/* ---------- 3. the scans of a lesson, at its end ---------- */
function lessonScans(id){const ss=(LESSER[id]||[]).map(x=>SMAP[x]).filter(Boolean),cs=CONDS.filter(c=>c.core&&(LESCOND[id]?LESCOND[id][0]&&lesCond(c,id):lesCond(c,id))).sort(byCommon),nU=pool(id).length;if(!ss.length&&!cs.length)return "";const own=globalThis.LESQ&&LESQ.bank[id];let st=0;
  return `<div class="imnow"><h2 class="msec">Now do it on the scans</h2>
   ${ss.length?`<h3 class="eyebrow">${++st} · Normal first</h3><div class="mrows">${ss.map(s=>`<button class="mrow crow" data-go="series:${s.id}"><img src="${imSrc(s.slices[0].k)}" alt="" loading="lazy"><span class="mt">${esc(s.t)}<small>${s.slices.length} ${s.slices.length>1?"scans":"scan"}</small></span></button>`).join("")}</div>`:""}
   ${cs.length?`<h3 class="eyebrow">${++st} · Then the conditions</h3><div class="mrows">${cs.slice(0,6).map(c=>condRow(c)).join("")}</div>${cs.length>6?fold("imn-"+id,"More conditions from this lesson",`${cs.length-6}`,`<div class="mrows">${cs.slice(6).map(c=>condRow(c)).join("")}</div>`):""}`:""}
   <h3 class="eyebrow">${++st} · Then test yourself</h3><div class="mrows"><button class="mrow" data-spot="${id}" data-mode="mix"><span class="mn">${ic("quiz",16)}</span><span class="mt">Image questions<small>${own?"Ten scans, only on what this lesson taught":"Scans from this lesson, four choices each"}</small></span></button>
   ${nU?`<button class="mrow" data-go="unk:${id}"><span class="mn">${ic("test",16)}</span><span class="mt">Unknown cases<small>Write your own report, then compare</small></span></button>`:""}</div></div>`}
/* one tap from the end of a lesson to the next one */
function nextLes(id){const L=lessons(),i=L.findIndex(t=>t.id===id);if(i<0)return `<button class="btn primary wide nextles" data-go="imaging">Back to Imaging</button>`;const n=L[i+1];
  return n?`<button class="nextles" data-go="cl:t-${n.id}"><span class="pt"><small>Next lesson</small><strong>${n.les} · ${esc(n.t)}</strong></span>${ic("chev",18)}</button>`:`<button class="btn primary wide nextles" data-go="imaging">That was the last lesson. Back to Imaging</button>`}
new MutationObserver(()=>{const v=V(),d=v&&v.querySelector('[data-clend^="im_"]');if(!d||v.querySelector(".imnow,.nextles"))return;const h=lessonScans(d.dataset.clend);const end=d.closest("#a-end");if(h&&end)end.insertAdjacentHTML("beforebegin",h);
  const N=nextLes(d.dataset.clend);if(N&&end&&!end.querySelector(".nextles"))d.insertAdjacentHTML("afterend",N)}).observe(V(),{childList:true,subtree:true});
/* lesson links use the same history as buttons elsewhere: Back returns to the lesson */
globalThis.IMGPLUS={pool,lessonScans};
})();
