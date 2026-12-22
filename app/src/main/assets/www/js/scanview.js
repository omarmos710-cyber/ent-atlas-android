/* Scan viewer on the imaging condition pages.
   Each finding the book marks (Dunnebier's numbers, Koch's arrows, the ESR atlas marks) can be shown on the scan
   with a soft spotlight and a thin ring that fades. "Find it yourself" hides the names (and, for Koch, shows the
   book's clean scan without arrows) and asks where each finding is. Data: ANNO in js/anno.js. */
(function(){
if(typeof ANNO==="undefined"||typeof EXTRA==="undefined"||!EXTRA.cond)return;
const NS="http://www.w3.org/2000/svg";
const RM=matchMedia("(prefers-reduced-motion: reduce)").matches;
const GL={A:["\u279D","w","white arrow"],B:["\u279D","b","black arrow"],O:["\u21E8","w","open arrow"],X:["\u21E8","b","black open arrow"],C:["\u21B7","w","curved arrow"],"9":["\u21B7","b","black curved arrow"]};
const SPOT=24;   /* spotlight radius on screen, in CSS pixels */
const el=(t,a,p)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e};
const h=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const badge=(a,f)=>f[0]==="m"?`<span class="svb n e" aria-label="marked for this app">◎</span>`:a.s==="k"?`<span class="svb ar ${GL[f[0]]?GL[f[0]][1]:"w"}" aria-label="${GL[f[0]]?GL[f[0]][2]:"arrow"}">${GL[f[0]]?GL[f[0]][0]:"\u279D"}</span>`
  :`<span class="svb n${a.s==="e"?" e":""}">${h(f[0])}</span>`;
const lc=s=>s&&s[0]===s[0].toUpperCase()&&s[1]&&s[1]!==s[1].toUpperCase()?s[0].toLowerCase()+s.slice(1):s;

/* one scan: an SVG with the image, a dimming layer with holes, and rings */
function scan(key,host,uid){const a=ANNO[key],im=IMG[key],w=im[0],H=im[1];
  host.innerHTML="";host.style.aspectRatio=w+" / "+H;
  const svg=el("svg",{viewBox:`0 0 ${w} ${H}`,preserveAspectRatio:"xMidYMid meet",class:"svsvg",role:"img","aria-label":(im[3]||im[5]||"Scan").slice(0,140)},host);
  const defs=el("defs",{},svg);
  const f=el("filter",{id:uid+"f",x:"-50%",y:"-50%",width:"200%",height:"200%"},defs);const blur=el("feGaussianBlur",{stdDeviation:4},f);
  const m=el("mask",{id:uid+"m",maskUnits:"userSpaceOnUse",x:-20,y:-20,width:w+40,height:H+40},defs);
  el("rect",{x:-20,y:-20,width:w+40,height:H+40,fill:"#fff"},m);const holes=el("g",{filter:`url(#${uid}f)`},m);
  const img=el("image",{href:imSrc(key),x:0,y:0,width:w,height:H},svg);
  let clean=null;if(a.c){clean=el("image",{href:"im/kc/"+key+".webp",x:0,y:0,width:w,height:H,class:"svclean"},svg)}
  const dim=el("rect",{x:-20,y:-20,width:w+40,height:H+40,class:"svdim",mask:`url(#${uid}m)`},svg);
  const rings=el("g",{},svg);
  const unit=()=>{const r=svg.getBoundingClientRect();return r.width?Math.max(w/r.width,H/r.height):1};
  return {svg,a,key,
    clean(on){if(clean)clean.classList.toggle("on",!!on)},
    sel(pts,tone,z){holes.innerHTML="";rings.innerHTML="";const u=unit(),r=SPOT*u*(z||1);blur.setAttribute("stdDeviation",r*.16);
      dim.classList.toggle("on",pts.length>0);
      pts.forEach(p=>{el("circle",{cx:p[0],cy:p[1],r:r+3*u,fill:"#000"},holes);
        const c=el("circle",{cx:p[0],cy:p[1],r:r,class:"svring"+(tone?" "+tone:""),"stroke-width":1.4*u},rings);
        if(RM)c.classList.add("still");else requestAnimationFrame(()=>c.classList.add("show"))})},
    tap(pt,ev){const u=unit(),c=el("circle",{cx:pt[0],cy:pt[1],r:7*u,class:"svtap","stroke-width":1.4*u},rings);setTimeout(()=>c.remove(),1100)},
    at(ev){const p=svg.createSVGPoint();p.x=ev.clientX;p.y=ev.clientY;const q=p.matrixTransform(svg.getScreenCTM().inverse());return [q.x,q.y]},
    near(pt,z){const lim=SPOT*unit()*(z||1.6);let best=null,bd=1e9;
      a.f.forEach((f,i)=>f[2].forEach(p=>{const d=Math.hypot(p[0]-pt[0],p[1]-pt[1]);if(d<bd){bd=d;best=i}}));return bd<=lim?best:null}}}

/* scans whose arrows are only printed: the caption, with the arrow drawn beside the thing it points to */
const AR={"white arrow":"A","black arrow":"B","open arrow":"O","black open arrow":"X","curved arrow":"C","black curved arrow":"9"};
const arrows=t=>h(t).replace(/\((white arrow|black arrow|open arrow|black open arrow|curved arrow|black curved arrow)\)/g,(m,n)=>`<span class="svin" role="img" aria-label="${n}">${badge({s:"k"},[AR[n]])}</span>`);

function enhance(id){const c=CMAP2[id];if(!c)return;const v=V(),car=v.querySelector(".ccar");if(!car)return;
  const keys=c.imgs,slides=[...car.querySelectorAll("figure.cslide")];
  const views=[];
  slides.forEach((s,i)=>{const k=keys[i],btn=s.querySelector(".cpic");if(!ANNO[k]||!btn)return;
    const box=document.createElement("div");box.className="cpic svbox";btn.replaceWith(box);
    views[i]=scan(k,box,"sv"+i);
    const ex=document.createElement("button");ex.className="svfull";ex.setAttribute("aria-label","Open full screen");ex.dataset.scan="";ex.dataset.set=keys.join(",");ex.dataset.i=i;
    ex.innerHTML='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';box.appendChild(ex)});
  const panel=document.createElement("div");panel.className="svpanel";
  (v.querySelector(".cdots")||car).after(panel);
  let cur=0,open=null,mode="learn",queue=[],target=null,miss=0,right=0,asked=0,hint="";
  const V_=()=>views[cur],A_=()=>V_()&&V_().a;
  function draw(){const vw=V_();
    if(!vw){const t=IMG[keys[cur]]&&IMG[keys[cur]][3];panel.innerHTML=t?`<div class="svlh"><h3>On this image</h3><span>${/arrow\)/.test(t)?"What each arrow shows":"From the book"}</span></div><p class="svtext">${arrows(t)}</p>`:"";return}
    const a=vw.a;
    const X=globalThis.RCX,k=vw.key,cmp=mode!=="quiz"&&X&&X.canCmp(k,c),rd=mode!=="quiz"&&X&&X.canRead(k,c);
    const tool=`<div class="svtools${cmp||rd?" three":""}"><button class="svtool${mode==="quiz"?" on":""}" data-scq="quiz"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/></svg>${mode==="quiz"?"Back to the answers":"Find it yourself"}</button>${cmp?`<button class="svtool" data-scx="cmp"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="7.5" height="16" rx="2"/><rect x="13.5" y="4" width="7.5" height="16" rx="2"/></svg>Compare normal</button>`:""}${rd?`<button class="svtool" data-scx="read"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6h.01M4 12h.01M4 18h.01" stroke-width="3"/></svg>Step by step</button>`:""}</div>`;
    let rows;
    if(mode==="quiz"){const t=target!=null?a.f[target]:null;
      rows=`<div class="svq"><span>${t?`Tap the <b>${h(lc(t[1]))}</b>`:queue.length?"Right":`Done: ${right} of ${asked} at the first try`}</span><span class="svsc">${right}/${asked}</span></div>`+
        a.f.map((f,i)=>{const done=!queue.includes(i)&&i!==target;return `<div class="svrow${done?" good":""}${i===target?" tgt":""}">${done||a.s==="k"?badge(a,f):`<span class="svb n q">?</span>`}<span class="svnm">${done?h(f[1]):i===target?"Find this one":"?"}</span></div>`}).join("")}
    else rows=a.f.map((f,i)=>`<button class="svrow${open===i?" on":""}" data-svi="${i}">${badge(a,f)}<span class="svnm">${h(f[1])}</span></button>`).join("");
    const how=a.s==="k"?"From the book's arrows":a.s==="n"?"From the book's numbers":a.s==="h"?"Marked for this app":"From the atlas's marks";
    panel.innerHTML=`${tool}<div class="svlh"><h3>${mode==="quiz"?"Find it":"On this image"}</h3><span>${how}</span></div><div class="svrows">${rows}</div><p class="svhint" aria-live="polite">${h(hint||(mode==="quiz"?(a.c?"The arrows are gone. Tap where each finding is.":a.s==="h"&&!/^dk/.test(vw.key)?"Tap where each finding is.":"The book has no copy of this scan without its marks, so work out which mark is which."):"Tap a finding, or tap the scan."))}</p>`}
  function selF(i,tone){const vw=V_();if(!vw)return;vw.sel(i==null?[]:vw.a.f[i][2],tone)}
  /* the nearest scan of this condition that has a copy without marks; otherwise the numbers or marks stay and only the names are hidden */
  const okQ=i=>views[i]&&(views[i].a.c||views[i].a.s==="h"&&!/^dk/.test(keys[i]));
  const findOn=()=>{if(okQ(cur))return cur;let b=-1;views.forEach((_,i)=>{if(okQ(i)&&(b<0||Math.abs(i-cur)<Math.abs(b-cur)))b=i});return b<0?cur:b};
  function startQ(){const vw=V_();mode="quiz";vw.clean(true);queue=vw.a.f.map((_,i)=>i);right=0;asked=0;open=null;next()}
  function setSlide(i){if(i===cur)return;const old=V_();if(old){old.sel([]);old.clean(false)}cur=i;open=null;mode="learn";target=null;hint="";draw()}
  function next(){target=queue.length?queue.shift():null;miss=0;selF(null);hint="";draw()}
  panel.addEventListener("click",e=>{const b=e.target.closest("[data-scq],[data-svi],[data-scx]");if(!b)return;const vw=V_();if(!vw)return;
    if(b.dataset.scx){vw.sel([]);open=null;draw();globalThis.RCX[b.dataset.scx==="cmp"?"compare":"read"](vw.key,c);return}
    if(b.dataset.scq==="quiz"&&mode!=="quiz"&&findOn()!==cur){const t=findOn();setSlide(t);car.scrollTo({left:car.children[t].offsetLeft-car.children[0].offsetLeft,behavior:"instant"});startQ();toast(`Moved to scan ${t+1}, which has no printed marks`);return}
    if(b.dataset.scq==="quiz"){if(mode==="quiz"){mode="learn";vw.clean(false);selF(null);hint="";draw();return}
      startQ();return}
    const i=+b.dataset.svi;open=open===i?null:i;selF(open);hint="";draw();
    if(open!=null){const r=vw.svg.getBoundingClientRect();if(r.top<60||r.bottom>innerHeight)vw.svg.scrollIntoView({behavior:RM?"auto":"smooth",block:"center"})}});
  views.forEach((vw,i)=>{if(!vw)return;vw.svg.addEventListener("click",ev=>{if(i!==cur)setSlide(i);const pt=vw.at(ev),j=vw.near(pt,mode==="quiz"?1.15:0);vw.tap(pt);
    if(mode==="learn"){open=j;selF(j);hint=j==null?"Nothing marked there. Tap a finding in the list to see where it is.":"";draw();
      if(j!=null){const r=panel.querySelector(`[data-svi="${j}"]`);if(r)r.scrollIntoView({block:"nearest",behavior:RM?"auto":"smooth"})}return}
    if(target==null)return;const t=vw.a.f[target];
    if(j===target){if(!miss)right++;asked++;selF(target,"good");hint="";const done=target;target=null;draw();setTimeout(()=>{if(mode==="quiz"&&target==null&&V_()===vw)next()},1500)}
    else{if(!miss)asked++;miss++;
      if(j!=null){selF(j,"bad");hint=`That is the ${lc(vw.a.f[j][1])}. Try again.`}else hint=miss>=2?"Here it is. Tap it to go on.":"Not there. Try again.";
      if(miss>=2)setTimeout(()=>{if(target!=null)selF(target)},j!=null?900:0);draw()}})});
  car.addEventListener("scroll",()=>{const i=Math.round(car.scrollLeft/Math.max(1,car.clientWidth));if(i!==cur)setSlide(i)},{passive:true});
  v.querySelectorAll(".cdots [data-cjump]").forEach(b=>b.addEventListener("click",()=>setSlide(+b.dataset.cjump)));
  draw()}

globalThis.SVX={scan,badge,arrows,h,lc,GL};
const prev=EXTRA.cond;
EXTRA.cond=function(id,opt){prev.apply(this,arguments);try{enhance(id)}catch(e){globalThis.logErr?.(e)}};
})();
