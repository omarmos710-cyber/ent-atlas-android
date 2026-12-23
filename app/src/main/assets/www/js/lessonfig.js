/* Imaging lessons: every scan in a lesson is large, with its names below it. Two or more scans in one figure become tabs.
   A tap on a name, or on the scan, shows where it is; the names are the same as on the condition pages (ANNO, js/anno.js).
   The PDF tool sets window.PRINTING: then the pictures stay side by side and the names are printed under the caption. */
(function(){
if(!globalThis.SVX||typeof ANNO==="undefined")return;
const {scan,badge,h}=SVX,MAXN=6;let n=0;
const FULL='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
/* one letter or number may be printed on the scan more than once: name each finding once, in the book's order */
const F=new WeakMap();
function draw(f){const S=F.get(f),k=S.keys[S.i],a=ANNO[k],im=IMG[k],box=f.querySelector(".svbox"),names=f.querySelector(".lfn"),more=a&&a.f.length>MAXN+1&&!S.all;
  f.querySelectorAll("[data-lft]").forEach((b,i)=>b.setAttribute("aria-pressed",String(i===S.i)));
  f.querySelector(".lfi").textContent=scanInfo(k);S.vw=null;S.open=null;
  if(a){S.vw=scan(k,box,"lf"+S.id);S.vw.svg.addEventListener("click",ev=>{const pt=S.vw.at(ev),j=S.vw.near(pt);S.vw.tap(pt);pick(f,j)})}
  else{box.style.aspectRatio=im[0]+" / "+im[1];box.innerHTML=`<img src="${imSrc(k)}" alt="${h((im[3]||"Scan").slice(0,140))}">`}
  box.insertAdjacentHTML("beforeend",`<button type="button" class="svfull" data-scan data-set="${S.keys.join(",")}" data-i="${S.i}" aria-label="Open full screen">${FULL}</button>`);
  names.innerHTML=a?a.f.map((x,j)=>`<button type="button" class="lfc" data-lfj="${j}" aria-pressed="false"${more&&j>=MAXN?" hidden":""}>${badge(a,x)}<span>${h(x[1])}</span></button>`).join("")+(more?`<button type="button" class="lfc lfmore" data-lfall>${a.f.length-MAXN} more names</button>`:""):/arrow\)/.test(im[3]||"")?`<p class="lfb">${SVX.arrows(im[3])}</p>`:""}
function pick(f,j){const S=F.get(f),a=S.vw&&S.vw.a;if(!a)return;S.open=j==null||j===S.open?null:j;
  if(S.open>=MAXN&&!S.all){S.all=true;f.querySelectorAll(".lfc[hidden]").forEach(b=>b.hidden=false);f.querySelector(".lfmore")?.remove()}
  S.vw.sel(S.open==null?[]:a.f[S.open][2]);f.querySelectorAll("[data-lfj]").forEach(b=>b.setAttribute("aria-pressed",String(+b.dataset.lfj===S.open)))}
function build(root){root.querySelectorAll("figure.arfig").forEach(f=>{const bs=f.querySelectorAll(".arimg[data-scan]");if(!bs.length||f.querySelector(".arimg:not([data-scan])"))return;
  const keys=bs[0].dataset.set.split(",").filter(k=>IMG[k]);if(!keys.length)return;F.set(f,{keys,i:0,id:++n,all:false});f.classList.add("lf");
  const w=f.querySelector(".pair,.one"),d=document.createElement("div");d.className="lfw";
  d.innerHTML=`${keys.length>1?`<div class="lft" role="group" aria-label="Scans in this figure">${keys.map((k,i)=>`<button type="button" data-lft="${i}">${keys.length<4?["First","Second","Third"][i]:i+1}</button>`).join("")}</div>`:""}<div class="svbox"></div><p class="lfi"></p><div class="lfn"></div>`;
  w.replaceWith(d);draw(f)})}
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-lft],[data-lfj],[data-lfall]");if(!b)return;const f=b.closest("figure.lf"),S=f&&F.get(f);if(!S)return;
  if(b.dataset.lft!=null){S.i=+b.dataset.lft;S.all=false;draw(f);return}
  if(b.dataset.lfall!=null){S.all=true;f.querySelectorAll(".lfc[hidden]").forEach(x=>x.hidden=false);b.remove();return}
  pick(f,+b.dataset.lfj);if(S.open!=null){const r=S.vw.svg.getBoundingClientRect(),t=110;if(r.top<t||r.top>innerHeight*.6)scrollBy({top:r.top-t,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"})}});
/* a table with three or more columns is shown as cards on a phone (clinic.css): each cell needs its column's name */
function tables(root){root.querySelectorAll(".artw table").forEach(t=>{const r=[...t.rows],hd=r[0];if(!hd||hd.cells.length<3)return;const n=[...hd.cells].map(c=>c.textContent.trim());hd.classList.add("hd");t.closest(".artw").classList.add("cards");
  r.slice(1).forEach(x=>[...x.cells].forEach((c,i)=>c.dataset.l=n[i]||""))})}
const W3=["First","Second","Third"];
function print(root){root.querySelectorAll("figure.arfig").forEach(f=>{const b=f.querySelector(".arimg[data-scan]"),c=f.querySelector("figcaption");if(!b||!c)return;const ks=b.dataset.set.split(",").filter(k=>IMG[k]);
  /* the Chapman scans carry leader lines without letters: draw the numbers of the list on the printed picture */
  f.querySelectorAll(".arimg[data-scan]").forEach((x,i)=>{const k=ks[i],an=ANNO[k];if(!an||!/^ia/.test(k))return;const [w,H]=IMG[k],r=w*.024;
    x.innerHTML=`<svg class="lfpr" viewBox="0 0 ${w} ${H}"><image href="${imSrc(k)}" width="${w}" height="${H}"/>${an.f.map(q=>q[2].map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="${r}" fill="#fff" stroke="#111" stroke-width="${w*.003}"/><text x="${p[0]}" y="${p[1]+r*.45}" font-size="${r*1.3}" font-family="Manrope" font-weight="700" text-anchor="middle" fill="#111">${h(q[0])}</text>`).join("")).join("")}</svg>`});
  c.insertAdjacentHTML("beforeend",ks.map((k,i)=>ANNO[k]?`<span class="lfkey">${ks.length>1?`<b>${ks.length<4?W3[i]:i+1}</b> `:""}${ANNO[k].f.map(x=>badge(ANNO[k],x)+" "+h(x[1])).join("; ")}.</span>`:"").join(""))})}
let last=null;
const run=()=>{const root=document.querySelector("#view .iml .arart");if(!root||root===last)return;last=root;if(window.PRINTING){print(root);return}build(root);tables(root)};
new MutationObserver(run).observe(document.querySelector("#view")||document.body,{childList:true,subtree:true});run();
})();
