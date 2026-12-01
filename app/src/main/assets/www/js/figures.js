/* ================= v17 FIGURE NAVIGATOR: tap the head and neck, then narrow down by structure ================= */
(function(){
const SKIN="M190 22C250 20 300 50 314 104C320 126 320 144 322 152C318 158 314 162 314 168C326 186 342 204 352 220C354 228 348 234 338 236L328 238C334 244 334 250 332 254C328 258 324 260 322 262C328 266 332 270 330 276C326 282 322 284 320 288C326 296 330 304 328 312C326 322 318 328 306 330C290 334 274 338 262 342C258 360 262 380 266 394C262 410 262 440 264 520L104 520C106 460 110 400 112 330C96 300 76 262 66 220C56 180 56 130 74 92C96 48 140 24 190 22Z";
const BASE=`<defs>
 <linearGradient id="fmSkin" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--fm-skin1)"/><stop offset="1" stop-color="var(--fm-skin2)"/></linearGradient>
 <linearGradient id="fmBone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--fm-bone1)"/><stop offset="1" stop-color="var(--fm-bone2)"/></linearGradient>
 <radialGradient id="fmShade" cx=".62" cy=".32" r=".75"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></radialGradient></defs>
<path class="fm-skin" d="${SKIN}"/><path d="${SKIN}" fill="url(#fmShade)"/>
<path class="fm-bone" d="M190 34C246 32 292 60 304 108C308 126 308 142 310 152C306 158 304 162 306 168L318 190C312 196 304 198 298 196L296 206C306 210 316 218 318 232L316 246C300 250 276 250 252 248L246 236C236 232 226 230 214 230L196 232C186 234 176 238 168 244C156 250 142 256 128 258C108 252 90 232 80 204C70 172 70 130 86 96C106 56 146 36 190 34Z"/>
<path class="fm-line" d="M226 40C210 70 214 100 232 128M112 82C140 96 168 120 182 150M86 190C110 196 140 194 166 186"/>
<ellipse class="fm-hole" cx="282" cy="166" rx="20" ry="18"/>
<path class="fm-hole" d="M304 198C312 206 316 220 314 230C308 234 300 234 296 230C294 218 298 206 304 198Z"/>
<path class="fm-bone2" d="M178 216C200 208 232 204 254 206L266 214C258 222 244 224 232 224C214 224 196 224 180 226Z"/>
<path class="fm-bone" d="M244 234C262 230 290 230 312 234C318 240 318 248 316 256C296 258 272 258 252 256C246 250 244 242 244 234Z"/>
<path class="fm-teeth" d="M254 260H314M256 268H312"/>
<path class="fm-bone" d="M192 232C200 230 206 236 206 244L210 296C212 308 220 316 232 318L300 318C312 318 320 312 320 300L318 274C300 276 280 276 262 274C252 272 246 264 244 256L240 236C238 230 232 230 230 236L228 256C226 262 218 262 216 256L210 240C206 234 198 230 192 232Z"/>
<path class="fm-bone2" d="M142 252C146 262 152 270 160 274L162 256C156 252 150 250 142 252Z"/>
<path class="fm-ear" d="M166 192C152 194 146 210 148 228C150 246 158 262 168 268C176 272 182 266 180 256C178 250 174 246 176 240C184 234 188 222 186 210C184 198 176 190 166 192Z"/>
<path class="fm-line" d="M168 202C158 206 156 218 160 230C163 238 168 242 170 248"/>
<circle class="fm-hole" cx="175" cy="228" r="3.5"/>
<g class="fm-bone2"><rect x="124" y="266" width="32" height="20" rx="5"/><rect x="124" y="292" width="32" height="20" rx="5"/><rect x="124" y="318" width="32" height="20" rx="5"/><rect x="124" y="344" width="32" height="20" rx="5"/><rect x="124" y="370" width="32" height="20" rx="5"/><rect x="124" y="396" width="32" height="20" rx="5"/><rect x="124" y="422" width="32" height="20" rx="5"/><rect x="124" y="448" width="32" height="20" rx="5"/></g>
<path class="fm-tube" d="M240 206C222 208 206 220 200 240L192 280C188 320 190 360 194 400C198 440 200 480 202 520"/>
<path class="fm-tongue" d="M246 270C262 262 290 262 308 270C312 274 310 280 304 282C286 286 266 288 250 286C244 282 242 274 246 270Z"/>
<path class="fm-gland" d="M180 238C188 234 198 236 202 244L208 276C210 286 204 294 194 294C186 294 180 288 178 280L174 254C174 246 176 240 180 238Z"/>
<path class="fm-gland" d="M238 322C248 316 266 316 274 324C278 330 274 338 266 340C254 342 242 340 236 334C232 330 234 324 238 322Z"/>
<path class="fm-vein" d="M196 520C194 460 192 400 194 350C196 310 196 280 186 252"/>
<path class="fm-artery" d="M212 520C210 460 208 400 210 352C212 340 214 334 218 326M210 352C204 330 202 300 204 270"/>
<path class="fm-bone2" d="M224 340C236 336 252 336 262 340L260 346C250 344 236 344 226 346Z"/>
<path class="fm-cart" d="M228 352C240 350 254 352 266 358L262 392H230Z"/>
<path class="fm-cart" d="M230 396H260L258 408H232Z"/>
<g class="fm-ring"><rect x="232" y="414" width="26" height="7" rx="3"/><rect x="232" y="425" width="26" height="7" rx="3"/><rect x="232" y="436" width="26" height="7" rx="3"/><rect x="232" y="447" width="26" height="7" rx="3"/><rect x="232" y="458" width="26" height="7" rx="3"/><rect x="232" y="469" width="26" height="7" rx="3"/><rect x="232" y="480" width="26" height="7" rx="3"/><rect x="232" y="491" width="26" height="7" rx="3"/></g>
<path class="fm-gland" d="M226 412C218 418 216 434 220 446C224 456 234 460 244 458C254 456 258 446 256 436C254 422 238 406 226 412Z"/>`;
/* one tappable shape per region, in map coordinates */
const REG={
 skullbones:"M190 34C246 32 292 60 304 108C306 120 306 132 306 140L240 150C200 156 150 170 90 196C76 170 72 130 86 96C106 56 146 36 190 34Z",
 temporal:"M136 186C154 176 186 176 202 186C210 194 210 206 206 218L202 244C192 254 172 258 156 254C142 248 134 234 132 218C130 204 130 194 136 186Z",
 extear:"M166 192C152 194 146 210 148 228C150 246 158 262 168 268C176 272 182 266 180 256C178 250 174 246 176 240C184 234 188 222 186 210C184 198 176 190 166 192Z",
 midear:"M186 228A7 7 0 1 0 200 228A7 7 0 1 0 186 228Z",
 inner:"M198 216A7 7 0 1 0 212 216A7 7 0 1 0 198 216Z",
 et:"M198 236L236 222L240 230L202 244Z",
 facial:"M178 246L188 262L214 262L262 236L266 242L224 266L276 262L276 270L224 274L268 296L264 302L214 280L186 278L174 256Z",
 nose:"M296 176C310 190 330 206 346 220C352 228 346 236 336 236L250 236C244 230 244 220 246 212L250 196C262 184 280 176 296 176Z",
 sinus:"M270 126C280 120 294 122 298 132C300 142 292 148 282 148C272 148 266 138 270 126ZM260 202C268 194 288 192 294 202C298 212 294 226 282 228C268 230 258 222 258 212C258 208 258 204 260 202ZM226 184C234 178 246 180 248 188C250 196 244 202 236 202C228 202 222 196 226 184Z",
 orbit:"M262 166A20 18 0 1 0 302 166A20 18 0 1 0 262 166Z",
 oral:"M246 258C266 254 296 254 316 258C320 266 320 278 314 286C292 292 266 292 248 288C242 278 242 266 246 258Z",
 salivary:"M180 238C188 234 198 236 202 244L208 276C210 286 204 294 194 294C186 294 180 288 178 280L174 254C174 246 176 240 180 238ZM238 322C248 316 266 316 274 324C278 330 274 338 266 340C254 342 242 340 236 334C232 330 234 324 238 322Z",
 pharynx:"M240 200C220 204 200 216 194 238L184 280C180 320 182 360 186 400L190 428L208 428L204 400C200 360 198 320 202 282L210 244C214 228 226 216 242 212Z",
 larynx:"M222 336C236 330 256 330 266 338L270 360L264 396L260 410H230L226 396L220 360Z",
 neck:"M112 330C130 330 170 330 196 330C220 334 244 344 262 342C258 360 262 380 266 394C262 410 262 440 264 520H104C106 460 110 400 112 330Z",
 vessels:"M182 250L194 248C204 280 206 320 204 352C202 400 204 460 206 520H222C220 460 218 400 220 352C222 320 214 280 204 246L194 240Z",
 thyroid:"M224 408C214 416 212 434 218 448C224 460 238 464 250 460C262 456 266 444 262 432C258 418 240 402 224 408Z",
 itf:"M204 212C220 208 240 210 248 218L250 254C240 264 224 266 214 260L206 236Z",
 trigeminal:"M212 196L258 168L264 174L224 202L282 206L282 214L226 214L272 246L266 252L214 216Z",
 mandible:"M192 232C200 230 206 236 206 244L210 296C212 308 220 316 232 318L300 318C312 318 320 312 320 300L318 274C300 276 280 276 262 274C252 272 246 264 244 256L240 236C238 230 232 230 230 236L228 256C226 262 218 262 216 256L210 240C206 234 198 230 192 232Z",
 neckbones:"M120 262H160V472H120ZM222 334H264L262 350H224Z"};
/* where a region's name tag sits when its area is open */
const PIN={skullbones:[190,92],temporal:[148,190],extear:[160,244],midear:[184,212],inner:[214,204],et:[222,236],facial:[236,258],
 nose:[318,214],sinus:[284,136],orbit:[282,166],oral:[284,272],salivary:[196,268],pharynx:[200,320],larynx:[246,372],neck:[150,470],
 vessels:[212,420],thyroid:[240,438],itf:[226,236],trigeminal:[256,196],mandible:[270,304],neckbones:[140,360]};
const SHORT={temporal:"Temporal bone",extear:"External ear",midear:"Middle ear",inner:"Inner ear",et:"Eustachian tube",facial:"Facial nerve",nose:"Nose",sinus:"Sinuses",
 orbit:"Orbit",oral:"Mouth & tongue",salivary:"Salivary glands",pharynx:"Pharynx",larynx:"Larynx",neck:"Neck spaces & nodes",vessels:"Vessels & nerves",thyroid:"Thyroid",
 itf:"Infratemporal & TMJ",trigeminal:"Trigeminal nerve",embryo:"Embryology",skullbones:"Skull bones",mandible:"Mandible",neckbones:"Neck bones"};
/* first level: areas (drawn bottom to top so small parts stay tappable over big ones) */
const AREAS=[
 {id:"skull",name:"Skull & skull base",col:"--g-face",regs:["skullbones","temporal"],box:[56,24,290,250],hot:"skullbones",pin:[190,92]},
 {id:"neck",name:"Neck",col:"--g-neck",regs:["neck","vessels","neckbones"],box:[90,240,200,280],hot:"neck",pin:[150,478]},
 {id:"jaw",name:"Jaw, TMJ & face",col:"--g-face",regs:["itf","mandible","trigeminal"],box:[170,156,166,176],hot:"mandible",pin:[262,306]},
 {id:"ear",name:"Ear",col:"--g-ear",regs:["extear","midear","inner","et","facial","temporal"],box:[110,150,180,150],hot:"extear",pin:[160,232]},
 {id:"pharynx",name:"Pharynx",col:"--g-throat",regs:["pharynx"],box:[150,196,130,240],hot:"pharynx",pin:[192,342]},
 {id:"mouth",name:"Mouth & glands",col:"--g-throat",regs:["oral","salivary"],box:[166,222,166,132],hot:"oral",pin:[292,276]},
 {id:"nose",name:"Nose & sinuses",col:"--g-nose",regs:["nose","sinus"],box:[214,108,146,140],hot:"nose",pin:[330,212]},
 {id:"orbit",name:"Orbit",col:"--g-nose",regs:["orbit"],box:[234,120,100,92],hot:"orbit",pin:[290,140]},
 {id:"larynx",name:"Larynx",col:"--g-neck",regs:["larynx"],box:[196,322,104,156],hot:"larynx",pin:[250,372]},
 {id:"thyroid",name:"Thyroid",col:"--g-neck",regs:["thyroid"],box:[196,392,96,86],hot:"thyroid",pin:[244,440]}];
const AMAP={};AREAS.forEach(a=>AMAP[a.id]=a);
const FULL=[0,10,400,505];

/* ---------- structure index: every labelled structure and caption phrase, per figure ---------- */
const NOISE=/\b(view|views|section|figure|fig|plate|schema|schematic|continued|note|key|cut|removed|opened|reflected)\b/;
const GEN1=new Set(["artery","nerve","vein","muscle","branch","branches","gland","bone","sinus","fascia","ligament","membrane","process","cartilage","fossa","canal","node","duct","space","wall","part","body","head","neck","base","root","border","surface","angle","left","right","anterior","posterior","superior","inferior","medial","lateral","deep","superficial","internal","external","upper","lower","middle","greater","lesser","common","main","small","large","level"]);
const ABBR={m:"muscle",mm:"muscles",n:"nerve",nn:"nerves",a:"artery",aa:"arteries",v:"vein",vv:"veins",lig:"ligament",ant:"anterior",post:"posterior",sup:"superior",inf:"inferior",int:"internal",ext:"external"};
const SYN={"pharyngotympanic tube":"eustachian tube","auditory tube":"eustachian tube","pharyngotympanic auditory tube":"eustachian tube","ear drum":"tympanic membrane","eardrum":"tympanic membrane",
  "vidian nerve":"nerve pterygoid canal","sternomastoid":"sternocleidomastoid","sternomastoid muscle":"sternocleidomastoid","sternocleidomastoid muscle":"sternocleidomastoid","incus long process":"long process incus"};
function key(n){if(SYN[n])return SYN[n];const w=n.split(" ");if(w.length>=3&&/^(nerve|artery|vein|muscle|bone|ligament|gland|cartilage)$/.test(w[w.length-1]))return w.slice(0,-1).join(" ");return n}
function clean(t){return String(t).replace(/\b(m|mm|n|nn|a|aa|v|vv|lig|ant|post|sup|inf|int|ext)\.(?=\s|$)|\s(m|n|a|v)$/gi,(x,p1,p2)=>(p2?" ":"")+ABBR[(p1||p2).toLowerCase()]).replace(/\[[^\]]*\]|\([^)]*\)/g," ").replace(/\b(cut|cut edge|removed|opened|reflected|turned up|in situ)\b/gi," ")
  .replace(/^\s*(left|right|the)\s+/i,"").replace(/[^A-Za-z0-9'\- ]+/g," ").replace(/\s+/g," ").trim()}
function okPhrase(n){if(!n||n.length<4||!/[a-z]{3}/.test(n)||NOISE.test(n))return false;const w=n.split(" ");if(w.length>5)return false;
  if(w.length===1&&(GEN1.has(n)||n.length<5))return false;if(w.every(x=>GEN1.has(x)))return false;return true}
function sysOf(n){
  if(/\b(muscle|muscularis|constrictor|belly|tendon|levator|tensor|depressor|orbicularis|buccinator|masseter|temporalis|pterygoid muscle|platysma|digastric|mylohyoid|geniohyoid|hyoglossus|genioglossus|styloglossus|scalene|sternocleidomastoid|trapezius|stapedius|cricothyroid|arytenoid muscle|vocalis|thyroarytenoid)\b/.test(n)&&!/\bnerve\b/.test(n))return "Muscles";
  if(/\b(artery|arteries|vein|veins|venous|vena|jugular|carotid|aorta|plexus of vein|sinus of dura)\b/.test(n)||/\b(sigmoid|cavernous|sagittal|petrosal|transverse|straight|occipital) sinus\b/.test(n))return "Vessels";
  if(/\b(nerve|nerves|ganglion|chorda|ansa|plexus|trunk|nucleus|tract|cord|nervus)\b/.test(n))return "Nerves";
  if(/\b(gland|glands|duct|node|nodes|tonsil|tonsils|lymph|adenoid|papilla|caruncle)\b/.test(n))return "Glands, nodes & tonsils";
  if(/\b(ligament|membrane|fascia|cartilage|joint|capsule|disc|tendon|aponeurosis|raphe|fold|septum|cord)\b/.test(n))return "Cartilage, ligaments & folds";
  return "Bones, spaces & landmarks"}
const SYSORD=["Nerves","Vessels","Muscles","Bones, spaces & landmarks","Cartilage, ligaments & folds","Glands, nodes & tonsils"];
let IX=null,IB=null;
/* built a few figures at a time while the app is idle; opening the page before it is done finishes it */
function build(budget){if(IX)return true;if(!IB)IB={i:0,by:{},ph:new Map()};const by=IB.by,ph=IB.ph,end=budget?performance.now()+budget:Infinity;
  while(IB.i<ALLFIGS.length&&performance.now()<end){const k=ALLFIGS[IB.i++];const m=new Map();
    (typeof OCCT!=="undefined"&&OCCT[k]||[]).forEach((t,i)=>{const d=clean(t),n=key(normT(d));if(okPhrase(n)&&!m.has(n))m.set(n,{i,d})});
    String(FIG[k][0]).split(/[,;:()]|\s[-–]\s|\band\b|\bwith\b/i).forEach(x=>{const d=clean(x),n=key(normT(d));if(okPhrase(n)&&!m.has(n))m.set(n,{i:-1,d})});
    by[k]=m;m.forEach((v,n)=>{let e=ph.get(n);if(!e)ph.set(n,e={n,c:0,d:new Map(),sys:sysOf(n)});e.c++;e.d.set(v.d,(e.d.get(v.d)||0)+1)})}
  if(IB.i<ALLFIGS.length)return false;
  ph.forEach(e=>{let best="",bc=-1;e.d.forEach((c,d)=>{if(c>bc||(c===bc&&d.length>best.length)){best=d;bc=c}});e.name=best.charAt(0).toUpperCase()+best.slice(1)});
  IX={by,ph};IB=null;return true}
function index(){build(0);return IX}
{const rIC=window.requestIdleCallback?f=>requestIdleCallback(f,{timeout:3000}):f=>setTimeout(()=>f({timeRemaining:()=>8}),200);
  const go=d=>{if(!build(Math.max(4,Math.min(10,d.timeRemaining()))))rIC(go)};setTimeout(()=>rIC(go),1500)}

/* ---------- state ---------- */
let FM={a:null,r:null,f:[]},PAGE=24,QY="";
const srcOk=k=>FIGSRC==="all"||FIG[k][1]===FIGSRC;
const regsOf=a=>a?AMAP[a].regs:[];
const areaOfReg=r=>(AREAS.find(a=>a.hot===r)||AREAS.find(a=>a.regs.includes(r))||{}).id||null;
function keysFor(s){const I=s.f.length?index():null;let ks=ALLFIGS.filter(srcOk);
  if(s.r)ks=ks.filter(k=>FIG[k][3]===s.r);else if(s.a){const R=regsOf(s.a);ks=ks.filter(k=>R.includes(FIG[k][3]))}
  if(s.f.length)ks=ks.filter(k=>s.f.every(p=>I.by[k].has(p)));return ks}
const depth=s=>(s.a?1:0)+(s.r&&!(s.a&&regsOf(s.a).length===1)?1:0)+s.f.length;
function facets(ks,chosen){const I=index(),n=ks.length,cnt=new Map();
  for(const k of ks)for(const p of I.by[k].keys())if(!chosen.includes(p))cnt.set(p,(cnt.get(p)||0)+1);
  const min=n>=14?3:2,cand=[];cnt.forEach((c,p)=>{if(c>=min&&c<n)cand.push({p,c,s:c*Math.sqrt(1-c/n)*(p.includes(" ")?1.15:.85)})});
  cand.sort((a,b)=>b.s-a.s);const out=[];
  for(const x of cand){if(out.some(o=>o.c===x.c&&(o.p.includes(x.p)||x.p.includes(o.p))))continue;out.push(x);if(out.length>=30)break}
  return out}

/* ---------- map ---------- */
let VB=FULL.slice(),ANIM=0;
function targetBox(s){if(!s.a)return FULL.slice();const b=AMAP[s.a].box,pad=8;let w=Math.max(190,b[2]+2*pad),h=Math.max(210,b[3]+2*pad);
  const cx=b[0]+b[2]/2,cy=b[1]+b[3]/2;return [cx-w/2,cy-h/2,w,h]}
function mapHTML(){return `<div class="fmmap" data-noswipe><svg class="fmsvg" viewBox="${VB.join(" ")}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Head and neck map">${BASE}<g class="fmhots"></g></svg><div class="fmpins"></div>
  <button class="fmout" type="button" data-fmup="0" hidden><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="M8 11h6M20 20l-4-4"/></svg>Whole head</button></div>`}
function hotsHTML(s,cnt){
  if(!s.a)return AREAS.map(a=>{const n=cnt.a[a.id]||0;return n?`<path class="fmh" style="--c:var(${a.col})" data-fma="${a.id}" d="${REG[a.hot]}"><title>${esc(a.name)}</title></path>`:""}).join("");
  const A=AMAP[s.a];return A.regs.map(r=>{const n=cnt.r[r]||0;if(!n)return "";return `<path class="fmh ${s.r===r?"on":s.r?"dim":""}" style="--c:var(${A.col})" data-fmr="${r}" d="${REG[r]}"><title>${esc(SHORT[r])}</title></path>`}).join("")}
function pinsData(s,cnt){
  if(!s.a)return AREAS.filter(a=>cnt.a[a.id]).map(a=>({x:a.pin[0],y:a.pin[1],t:a.name,n:cnt.a[a.id],col:a.col,attr:`data-fma="${a.id}"`}));
  const A=AMAP[s.a];return A.regs.filter(r=>cnt.r[r]).map(r=>({x:PIN[r][0],y:PIN[r][1],t:SHORT[r],n:cnt.r[r],col:A.col,on:s.r===r,attr:`data-fmr="${r}"`}))}
function placePins(s,cnt){const box=$(".fmmap"),svg=$(".fmsvg"),wrap=$(".fmpins");if(!box||!svg||!wrap)return;
  const W=box.clientWidth,H=box.clientHeight,sc=Math.min(W/VB[2],H/VB[3]),ox=(W-VB[2]*sc)/2,oy=(H-VB[3]*sc)/2;
  const P=pinsData(s,cnt);wrap.innerHTML=P.map(p=>`<button class="fmpin ${p.on?"on":""}" type="button" ${p.attr} style="--c:var(${p.col})"><i></i>${esc(p.t)}<small>${p.n}</small></button>`).join("");
  const els=[...wrap.children],rects=[];
  P.forEach((p,i)=>{const el=els[i],w=el.offsetWidth,h=el.offsetHeight;let x=ox+(p.x-VB[0])*sc-w/2,y=oy+(p.y-VB[1])*sc-h/2;
    x=Math.max(6,Math.min(W-w-6,x));y=Math.max(6,Math.min(H-h-6,y));
    const free=(X,Y)=>!rects.some(r=>X<r.x+r.w+4&&X+w+4>r.x&&Y<r.y+r.h+3&&Y+h+3>r.y);
    if(!free(x,y)){const y0=y,x0=x,d=h+4;let ok=false;
      for(let t=1;t<10&&!ok;t++)for(const [dx,dy] of [[0,t*d],[0,-t*d],[t*24,0],[-t*24,0]]){const X=Math.max(6,Math.min(W-w-6,x0+dx)),Y=Math.max(6,Math.min(H-h-6,y0+dy));if(free(X,Y)){x=X;y=Y;ok=true;break}}}
    rects.push({x,y,w,h});el.style.transform=`translate(${Math.round(x)}px,${Math.round(y)}px)`});
  const out=$(".fmout");if(out)out.hidden=!s.a}
function zoomTo(box,done){const svg=$(".fmsvg");if(!svg){VB=box;done&&done();return}cancelAnimationFrame(ANIM);
  const from=VB.slice(),t0=performance.now(),D=matchMedia("(prefers-reduced-motion: reduce)").matches?0:520,ease=t=>1-Math.pow(1-t,3);
  const pins=$(".fmpins");if(pins)pins.classList.add("hide");
  const step=now=>{const t=D?Math.min(1,(now-t0)/D):1,e=ease(t);VB=from.map((v,i)=>v+(box[i]-v)*e);svg.setAttribute("viewBox",VB.map(v=>v.toFixed(2)).join(" "));
    if(t<1)ANIM=requestAnimationFrame(step);else{VB=box.slice();if(pins)pins.classList.remove("hide");done&&done()}};ANIM=requestAnimationFrame(step)}

/* ---------- panel ---------- */
function counts(){const c={a:{},r:{}};for(const k of ALLFIGS){if(!srcOk(k))continue;const r=FIG[k][3];c.r[r]=(c.r[r]||0)+1}
  AREAS.forEach(a=>{c.a[a.id]=a.regs.reduce((s,r)=>s+(c.r[r]||0),0)});return c}
function crumbs(s){const I=s.f.length?index():null,out=[{t:"Head & neck",s:{a:null,r:null,f:[]}}];
  if(s.a)out.push({t:AMAP[s.a].name,s:{a:s.a,r:regsOf(s.a).length===1?s.a&&regsOf(s.a)[0]:null,f:[]}});
  if(s.r&&regsOf(s.a).length>1)out.push({t:SHORT[s.r]||RMAP[s.r].name,s:{a:s.a,r:s.r,f:[]}});
  s.f.forEach((p,i)=>out.push({t:(I.ph.get(p)||{}).name||p,s:{a:s.a,r:s.r,f:s.f.slice(0,i+1)}}));return out}
function cardsHTML(ks,from,n){return ks.slice(from,from+n).map(k=>figCard(k,ks,"fmcard")).join("")}
function panelHTML(s,cnt){const I=(s.a||s.r||s.f.length)?index():null,ks=keysFor(s),cr=crumbs(s),lvl=cr.length-1;
  const title=s.f.length?I.ph.get(s.f[s.f.length-1]).name:s.r?(RMAP[s.r]||{}).name:s.a?AMAP[s.a].name:"Tap a part of the head and neck";
  const sub=s.f.length?`${ks.length} figure${ks.length===1?"":"s"} label it${s.f.length>1?" together with the structures before it":""}. Opening one zooms onto the label.`
    :s.a||s.r?`${ks.length} figures. Pick a structure below to narrow them down.`:`${ALLFIGS.filter(srcOk).length} figures, filed by region. Or search for any labelled structure.`;
  let h=`<nav class="fmcrumbs" aria-label="Where you are">${cr.map((c,i)=>i<lvl?`<button type="button" data-fmup="${i}">${esc(c.t)}</button><span aria-hidden="true">›</span>`:`<b>${esc(c.t)}</b>`).join("")}</nav>
   <h2 class="fmtitle">${esc(title)}</h2><p class="lede small">${sub}</p>`;
  if(!s.a&&!s.r&&!s.f.length){
    h+=`<div class="fmsearch"><input id="fmq" type="search" aria-label="Find a structure in the figures" placeholder="Find a structure, e.g. stapes, chorda tympani" autocomplete="off" value="${esc(QY)}"><div id="fmsug" class="fmchips"></div></div>
     <div class="fmchips fmareas">${AREAS.filter(a=>cnt.a[a.id]).map(a=>`<button class="chip fmchip" data-fma="${a.id}" style="--c:var(${a.col})"><i></i>${esc(a.name)}<small>${cnt.a[a.id]}</small></button>`).join("")}
       ${cnt.r.embryo?`<button class="chip fmchip" data-fmr="embryo"><i></i>Development<small>${cnt.r.embryo}</small></button>`:""}</div>`}
  else if(s.a&&regsOf(s.a).length>1){const A=AMAP[s.a];
    h+=`<div class="fmchips">${A.regs.filter(r=>cnt.r[r]).map(r=>`<button class="chip fmchip ${s.r===r?"on":""}" data-fmr="${r}" style="--c:var(${A.col})" aria-pressed="${s.r===r}"><i></i>${esc(SHORT[r])}<small>${cnt.r[r]}</small></button>`).join("")}</div>`}
  if(s.a||s.r||s.f.length){const fs=facets(ks,s.f);
    if(fs.length){const g={};fs.forEach(f=>{const e=I.ph.get(f.p);(g[e.sys]=g[e.sys]||[]).push({...f,name:e.name})});
      h+=`<section class="fmfacets"><h3>Narrow down by structure</h3>${SYSORD.filter(x=>g[x]).map(x=>`<div class="fmgrp"><span class="eyebrow">${esc(x)}</span><div class="fmchips">${g[x].slice(0,8).map(f=>`<button class="chip fmchip fmf" data-fmf="${esc(f.p)}">${esc(f.name)}<small>${f.c}</small></button>`).join("")}</div></div>`).join("")}</section>`}}
  h+=`<div class="fmsrc"><label class="fieldlabel" for="fmsrc">Source</label><select id="fmsrc" class="select">${[["all","All sources"],["S","ENT Steps"],["D","Dr. Doss"],["G","Gray's Atlas"],["F","El-Fiky"]].map(([v,t])=>`<option value="${v}" ${FIGSRC===v?"selected":""}>${t}</option>`).join("")}</select></div>
   <div class="figs fmgrid" data-n="${Math.min(PAGE,ks.length)}">${cardsHTML(ks,0,PAGE)}</div>${ks.length>PAGE?`<button class="morebtn fmmore" type="button"><span>Show more</span><small>${ks.length-PAGE} more</small></button>`:""}`;
  return h}

let CNT=null;
function update(anim){const s=FM,cnt=CNT=counts(),p=$(".fmpanel"),g=$(".fmhots");if(!p||!g)return;
  g.innerHTML=hotsHTML(s,cnt);p.innerHTML=panelHTML(s,cnt);
  const box=targetBox(s),same=box.every((v,i)=>Math.abs(v-VB[i])<.5);
  if(anim&&!same)zoomTo(box,()=>placePins(s,cnt));else{VB=box;const svg=$(".fmsvg");svg&&svg.setAttribute("viewBox",VB.join(" "));placePins(s,cnt)}
  if(!s.a&&!s.r&&!s.f.length)suggest()}
function setState(ns,push){const d0=depth(FM),d1=depth(ns);FM=ns;if(push&&d1>d0&&window.pushH)pushH();update(true);
  const t=$(".fmmap");if(t&&t.getBoundingClientRect().top<0)t.scrollIntoView({block:"start",behavior:"smooth"})}

/* search: any labelled structure across every figure */
function suggest(){const box=$("#fmsug");if(!box)return;const q=key(normT(QY));if(q.length<2){box.innerHTML="";return}
  const I=index(),res=[];I.ph.forEach(e=>{if(e.c<1)return;const at=(" "+e.n).indexOf(" "+q);if(at<0)return;res.push({e,s:(at===0?2:1)+Math.min(1,e.c/20)})});
  res.sort((a,b)=>b.s-a.s||b.e.c-a.e.c);
  if(res.filter(x=>x.e.c>=2).length>=6)res.splice(0,res.length,...res.filter(x=>x.e.c>=2));
  box.innerHTML=res.length?res.slice(0,12).map(x=>`<button class="chip fmchip fmf" data-fmf="${esc(x.e.n)}">${esc(x.e.name)}<small>${x.e.c}</small></button>`).join(""):`<p class="lede small">No labelled structure matches.</p>`}

/* ---------- view ---------- */
vFigures=function(arg,opt){
  if(!(opt&&opt.back)){if(FIGF&&FIGF!=="all"){FM={a:areaOfReg(FIGF),r:FIGF,f:[]};FIGF="all"}else FM={a:null,r:null,f:[]};QY=""}
  if(FM.r==="embryo")FM.a=null;VB=targetBox(FM);
  V().innerHTML=`<div class="hero fmhero"><span class="eyebrow">Figures</span><h1>Image atlas</h1></div><div class="fmwrap">${mapHTML()}<div class="fmpanel"></div></div>`;
  update(false);requestAnimationFrame(()=>placePins(FM,CNT))};
{const _vTb=vTables;vTables=function(){_vTb.apply(this,arguments);linkTerms(V(),typeof TBF!=="undefined"&&TBF!=="all"?TBF:"")}}
window.fmBack=function(){if(typeof cur==="undefined"||cur.split(":")[0]!=="figures"||!$(".fmpanel"))return false;
  const s=FM;if(s.f.length){setState({a:s.a,r:s.r,f:s.f.slice(0,-1)});return true}
  if(s.r&&s.a&&regsOf(s.a).length>1){setState({a:s.a,r:null,f:[]});return true}
  if(s.a||s.r){setState({a:null,r:null,f:[]});return true}return false};
function jumpTo(i){const cr=crumbs(FM),d=cr.length-1-i;if(d<=0)return;
  if(!window.Android&&window.history&&history.state&&history.state.entd>=d){history.go(-d);return}
  setState(cr[i].s)}

document.addEventListener("click",e=>{if(typeof cur==="undefined"||cur.split(":")[0]!=="figures")return;const t=e.target;
  let b=t.closest("[data-fma]");if(b){e.preventDefault();const a=b.dataset.fma,R=regsOf(a);setState({a,r:R.length===1?R[0]:null,f:[]},true);return}
  b=t.closest("[data-fmr]");if(b){e.preventDefault();const r=b.dataset.fmr;
    if(FM.r===r&&FM.a&&regsOf(FM.a).length>1){setState({a:FM.a,r:null,f:[]});return}
    const a=r==="embryo"?null:FM.a||areaOfReg(r);const same=depth({a,r,f:[]})===depth(FM)&&FM.a===a;setState({a,r,f:[]},!same);return}
  b=t.closest("[data-fmf]");if(b){e.preventDefault();const p=b.dataset.fmf;if(FM.f.includes(p))return;setState({a:FM.a,r:FM.r,f:FM.f.concat(p)},true);return}
  b=t.closest("[data-fmup]");if(b){e.preventDefault();jumpTo(+b.dataset.fmup);return}
  b=t.closest(".fmmore");if(b){const g=$(".fmgrid"),ks=keysFor(FM),n=+g.dataset.n;g.insertAdjacentHTML("beforeend",cardsHTML(ks,n,PAGE));g.dataset.n=Math.min(ks.length,n+PAGE);
    const left=ks.length-+g.dataset.n;if(left>0)b.querySelector("small").textContent=left+" more";else b.remove();return}
  /* open a figure zoomed onto the structure you narrowed down to */
  const f=t.closest(".fmgrid [data-fig]");if(f&&FM.f.length){e.preventDefault();e.stopImmediatePropagation();const I=index(),ks=keysFor(FM),p=FM.f[FM.f.length-1],k=f.dataset.fig;
    LB={set:ks,i:Math.max(0,ks.indexOf(k)),zoom:true,hl:{},hlt:{}};ks.forEach(x=>{const m=I.by[x].get(p);if(m&&m.i>=0&&OCC[x]&&OCC[x][m.i]){LB.hl[x]=OCC[x][m.i];LB.hlt[x]=OCCT[x][m.i]}});drawLB()}},true);
document.addEventListener("input",e=>{if(e.target.id==="fmq"){QY=e.target.value;suggest()}});
document.addEventListener("change",e=>{if(e.target.id==="fmsrc"){FIGSRC=e.target.value;update(false)}});
addEventListener("resize",()=>{if($(".fmpanel")&&CNT)placePins(FM,CNT)});
})();
/* ================= v17.5 OPERATIONS: surgical anatomy, one operation at a time ================= */
(function(){
const OPS=[
 {id:"tonsil",t:"Tonsillectomy",r:["pharynx","oral"],
  land:["Anterior pillar (**palatoglossus**) and posterior pillar (**palatopharyngeus**)","The **tonsil capsule**: the plane of dissection","Tonsil bed: **superior constrictor**, with the glossopharyngeal nerve deep to it"],
  steps:["Boyle–Davis gag; check the teeth and that the gag does not compress the tongue","Grasp the tonsil and incise the mucosa just inside the anterior pillar at the upper pole","Find the **capsule** and dissect in the plane between capsule and constrictor, from the upper pole downwards","Control the **paratonsillar (external palatine) vein** and the **tonsillar branch of the facial artery** at the lower pole","Preserve both pillars and the uvula"],
  risk:[["Paratonsillar vein","Main source of venous bleeding"],["Tonsillar artery","Arterial bleeding at the lower pole"],["Glossopharyngeal nerve","Lies deep to the constrictor: altered taste, referred otalgia"],["Internal carotid artery","About 2.5 cm posterolateral; closer with a medial loop"],["Lingual nerve","Pressure from the gag: tongue numbness"]]},
 {id:"trache",t:"Tracheostomy",r:["larynx","neck"],
  land:["**Thyroid notch**, **cricoid cartilage** and **sternal notch**","Midline between the strap muscles","**Thyroid isthmus** over rings 2–4"],
  steps:["Neck extended; horizontal incision midway between cricoid and sternal notch","Divide the platysma; ligate or retract the **anterior jugular veins**","Separate the **sternohyoid** and **sternothyroid** in the midline","Retract or divide and suture-ligate the **thyroid isthmus**","Open the trachea at rings 2–3 or 3–4 (never ring 1), insert the tube and confirm with capnography"],
  risk:[["Cricoid cartilage","Injury or a high stoma gives subglottic stenosis"],["Thyroidea ima","Inconstant artery in front of the trachea"],["Brachiocephalic trunk","High in the neck in children; a low tube can erode it"],["Recurrent laryngeal nerve","Stay in the midline"],["Oesophagus","Posterior tracheal wall injury"],["Pleura","Apex rises into the neck in children"]]},
 {id:"thyroid",t:"Thyroidectomy",r:["thyroid","larynx","neck"],
  land:["**Superior pole** and the cricothyroid space","**Tracheo-oesophageal groove**","**Ligament of Berry** where the gland is fixed to the trachea","**Tubercle of Zuckerkandl**: the nerve usually lies deep to it"],
  steps:["Collar incision in a skin crease; raise subplatysmal flaps","Open the midline and retract (or divide high) the strap muscles","Ligate the **middle thyroid vein** and roll the lobe forwards","Ligate superior pole vessels **close to the gland** to spare the external laryngeal nerve","Find the **recurrent laryngeal nerve** low in the tracheo-oesophageal groove and follow it to its entry under the inferior constrictor","Ligate inferior thyroid artery branches on the capsule; keep the **parathyroids** on their blood supply"],
  risk:[["Recurrent laryngeal nerve","Hoarseness; bilateral palsy compromises the airway"],["External laryngeal nerve","Weak high voice (cricothyroid)"],["Parathyroid glands","Hypocalcaemia"],["Non-recurrent laryngeal nerve","Right side with an aberrant subclavian artery"],["Superior thyroid artery","Bleeding from the superior pole"]]},
 {id:"parotid",t:"Superficial parotidectomy",r:["salivary","facial"],
  land:["**Tragal pointer**: the trunk is about 1 cm deep and anteroinferior","**Posterior belly of digastric**: the trunk is at the same depth, just above it","**Tympanomastoid suture**: the trunk is 6–8 mm deep to its lower end","**Styloid process**: the trunk is lateral to it"],
  steps:["Modified Blair incision; raise the skin flap over the parotid fascia","Free the gland from the sternocleidomastoid, mastoid and cartilaginous ear canal","Find the **facial nerve trunk** at the stylomastoid foramen using the landmarks","Follow the branches forwards, lifting the superficial lobe off them","If the trunk cannot be found, trace a peripheral branch back (marginal mandibular over the facial vessels, buccal along the parotid duct)"],
  risk:[["Facial nerve","Palsy of all or part of the face"],["Great auricular nerve","Numb ear lobe"],["Auriculotemporal nerve","Frey's syndrome"],["Retromandibular vein","Deep to the nerve: bleeding near the branches"],["External carotid artery","Deep to the gland"]]},
 {id:"submand",t:"Submandibular gland excision",r:["salivary","oral"],
  land:["Incision about two fingerbreadths below the mandible","**Facial vein** and the marginal mandibular nerve above it","**Mylohyoid**, the **lingual nerve** and the **submandibular ganglion**","**Hypoglossal nerve** on the hyoglossus, below the duct"],
  steps:["Skin-crease incision; divide the platysma and the investing fascia low","Ligate the facial vein low and lift it upwards to protect the **marginal mandibular nerve** (Hayes Martin)","Ligate the **facial artery** where it hooks over the posterior gland and at the mandible","Retract the mylohyoid forwards; pull the gland down to show the lingual nerve","Divide the ganglion branches, keep the **lingual nerve**, then ligate and divide **Wharton's duct**"],
  risk:[["Marginal mandibular nerve","Asymmetric lower lip"],["Lingual nerve","Numb tongue, loss of taste"],["Hypoglossal nerve","Tongue weakness"],["Facial artery","Bleeding"]]},
 {id:"neckdiss",t:"Neck dissection",r:["neck","vessels"],
  land:["**Posterior belly of digastric**: the guide to level II","**Sternocleidomastoid** and the **internal jugular vein**","**Scalenus anterior** under the prevertebral fascia (phrenic nerve)","**Erb's point** on the posterior border of SCM"],
  steps:["Incision and subplatysmal flaps; protect the marginal mandibular nerve at the facial vessels","Level I: clear the submental and submandibular triangles; keep the lingual and hypoglossal nerves","Level II: find the **accessory nerve** crossing the IJV below the digastric","Levels III–IV: clear along the IJV, staying on the prevertebral fascia to keep the **phrenic nerve** and **brachial plexus**","Level V: follow the **accessory nerve** across the posterior triangle","At the root of the neck on the left: ligate lymphatics to avoid a chyle leak from the **thoracic duct**"],
  risk:[["Accessory nerve","Shoulder drop and pain"],["Phrenic nerve","Paralysed hemidiaphragm"],["Vagus nerve","Hoarseness, dysphagia"],["Hypoglossal nerve","Tongue weakness"],["Thoracic duct","Chyle leak"],["Sympathetic trunk","Horner's syndrome"],["Marginal mandibular nerve","Asymmetric lower lip"]]},
 {id:"fess",t:"Endoscopic sinus surgery",r:["sinus","nose","orbit"],
  land:["**Uncinate process**, **ethmoid bulla** and **basal lamella** of the middle turbinate","**Lamina papyracea** laterally, **skull base** above","**Anterior ethmoidal artery** in the ethmoid roof","Natural maxillary ostium; sphenoid ostium medial to the superior turbinate"],
  steps:["Uncinectomy, staying away from the lamina papyracea and the nasolacrimal duct","Maxillary antrostomy that includes the natural ostium","Open the **ethmoid bulla**, then the **basal lamella** into the posterior ethmoid","Sphenoidotomy through the sphenoethmoidal recess, low and medial","Follow the skull base from back to front; open the frontal recess around the agger nasi cell"],
  risk:[["Lamina papyracea","Orbital fat, medial rectus injury, diplopia"],["Lateral lamella of the cribriform plate","Thinnest skull base: CSF leak"],["Anterior ethmoidal artery","Retracts into the orbit: orbital haematoma"],["Optic nerve","In the lateral sphenoid wall or an Onodi cell"],["Internal carotid artery","Lateral sphenoid wall, sometimes dehiscent"],["Nasolacrimal duct","Too far forward in uncinectomy: epiphora"],["Sphenopalatine artery","Bleeding behind a wide antrostomy"]]},
 {id:"mastoid",t:"Mastoidectomy and posterior tympanotomy",r:["midear","temporal","facial"],
  land:["**MacEwen's (suprameatal) triangle** over the antrum","**Temporal line** (level of the middle fossa dura)","**Antrum**, **lateral semicircular canal**, **short process of the incus**","**Digastric ridge** leading to the stylomastoid foramen","**Facial recess** between the facial nerve and the chorda tympani"],
  steps:["Postaural incision; drill the cortex behind the canal along the temporal line","Saucerise, identify the sigmoid sinus and the tegmen, open the **antrum** (about 1.5 cm deep in adults)","Identify the **lateral semicircular canal** and the **incus**","Thin the posterior canal wall; open the facial recess between the **facial nerve** and the **chorda tympani** (posterior tympanotomy)","For a cochlear implant, see the round window niche through the recess"],
  risk:[["Facial nerve","Second genu and mastoid segment"],["Lateral semicircular canal","Fistula: vertigo, hearing loss"],["Sigmoid sinus","Bleeding, air embolism"],["Middle cranial fossa dura","CSF leak through the tegmen"],["Chorda tympani","Altered taste"],["Incus","Conductive loss if touched by the drill"],["Jugular bulb","High bulb in the hypotympanum"]]},
 {id:"septo",t:"Septoplasty",r:["nose"],
  land:["**Quadrilateral cartilage**, **perpendicular plate of ethmoid**, **vomer** and **maxillary crest**","The **L-strut**: at least 1 cm of dorsal and caudal cartilage","Subperichondrial and subperiosteal planes"],
  steps:["Hemitransfixion or Killian incision","Raise a mucoperichondrial flap in the subperichondrial plane, then subperiosteal over bone","Release the cartilage from the bony septum and maxillary crest","Remove or reshape the deviated parts, keeping the **L-strut**","Avoid twisting the perpendicular plate near the cribriform plate; close and splint"],
  risk:[["L-strut","Saddle nose or drooping tip if weakened"],["Cribriform plate","Twisting the perpendicular plate: CSF leak"],["Septal mucosa","Opposing tears: perforation"],["Septal haematoma","Cartilage necrosis if not drained"],["Anterior ethmoidal artery","Bleeding high in the septum"]]}
];
ICON.ops='<path d="M14.5 3.5 20.5 9.5 9 21H3v-6z"/><path d="m12 6 6 6"/>';
const OMAPX={};OPS.forEach(o=>OMAPX[o.id]=o);
const md=s=>esc(s).replace(/\*\*([^*]+)\*\*/g,"<b>$1</b>");
function opFigs(o){const seen=new Map();o.risk.concat(o.land.map(x=>[x.replace(/\*\*|:.*$/g,"")])).forEach(([t])=>{findLabels(String(t).replace(/\*\*/g,""),o.r[0]).slice(0,4).forEach((m,i)=>{seen.set(m.k,(seen.get(m.k)||0)+(4-i)+(FIG[m.k][3]&&o.r.includes(FIG[m.k][3])?3:0))})});
  /* figures from other regions only when they match strongly */
  return [...seen].filter(([k,v])=>o.r.includes(FIG[k][3])||v>=12).sort((a,b)=>b[1]-a[1]).slice(0,8).map(x=>x[0])}
function vOps(arg){const o=arg&&OMAPX[arg];
  if(!o){V().innerHTML=`<div class="hero"><span class="eyebrow">Surgical anatomy</span><h1>Operations</h1><p class="lede">The landmarks, steps and structures at risk for common ENT operations, linked to the figures that show them.</p></div>
    <div class="llist opslist">${OPS.map(x=>`<button class="lrow" data-go="ops:${x.id}"><span class="lt"><span class="rn">${esc(x.t)}</span><small>${x.risk.length} structures at risk · ${x.r.map(r=>esc((RMAP[r]||{}).name||r)).join(", ")}</small></span>${ic("chev",18)}</button>`).join("")}</div>`;return}
  const figs=opFigs(o);
  V().innerHTML=`<div class="rhead"><button class="back" data-go="ops" aria-label="All operations">${ic("back",20)}</button><div class="rt"><span class="eyebrow">Operation</span><h1>${esc(o.t)}</h1></div></div>
   <section class="sec opsec"><h2>Key landmarks</h2><ul>${o.land.map(x=>`<li>${md(x)}</li>`).join("")}</ul></section>
   <section class="sec opsec"><h2>Step by step</h2><ol>${o.steps.map(x=>`<li>${md(x)}</li>`).join("")}</ol></section>
   <section class="sec opsec"><h2>Structures at risk</h2><ul class="oprisk">${o.risk.map(([s,w])=>`<li><b class="lnk" data-lterm="${esc(s)}" data-lreg="${o.r[0]}" tabindex="0" role="button" title="Show in figures">${esc(s)}</b><span>${esc(w)}</span></li>`).join("")}</ul></section>
   ${figs.length?`<section class="sec opsec"><h2>Figures</h2>${figsHTML(figs)}</section>`:""}
   <div class="actions">${o.r.map(r=>`<button class="btn" data-go="region:${r}">${esc((RMAP[r]||{}).name||r)} notes</button>`).join("")}</div>`;
  linkTerms(V(),o.r[0])}
EXTRA.ops=()=>go("th:home");TABOF.ops="atlas";


})();
/* ================= v17.8 SEARCH: compact results by path, expand in place ================= */
(function(){
let PER=5,SF="all",TMR=0;
const chev=`<svg class="srch" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>`;
const strip=s=>String(s||"").replace(/\*\*/g,"");
function find(t){const has=x=>String(x||"").toLowerCase().includes(t);const out=[];
  /* figures that label the structure: the most useful hit for an anatomy search */
  const lb=t.length>=4?findLabels(t):[];
  if(lb.length)out.push({id:"lbl",name:"Labelled on figures",rows:lb.map((m,j)=>({path:"Figure · "+((RMAP[FIG[m.k][3]]||{}).name||""),title:m.t,body:"lbl",m,j,all:lb}))});
  const secs=SECTIONS.filter(s=>has(s.t+" "+s.p.join(" ")+" "+(s.k||"")));
  if(secs.length)out.push({id:"notes",name:"Notes",rows:secs.map(s=>({path:(RMAP[s.r]||{}).name||"",title:s.t,body:"note",s}))});
  const tabs=TABLES.filter(x=>has(x.title+" "+x.rows.flat().join(" ")+" "+(x.note||"")));
  if(tabs.length)out.push({id:"tables",name:"Tables",rows:tabs.map(x=>({path:"Table · "+x.regions.map(r=>(RMAP[r]||{}).name||r).slice(0,2).join(", "),title:x.title,body:"table",x}))});
  const figs=ALLFIGS.filter(k=>has(FIG[k][0]));
  if(figs.length)out.push({id:"figs",name:"Figures",rows:figs.map(k=>({path:"Figure · "+((RMAP[FIG[k][3]]||{}).name||""),title:FIG[k][0],body:"fig",k,all:figs}))});
  const cards=CARDS.filter(c=>has(c.q+" "+c.a));
  if(cards.length)out.push({id:"cards",name:"Flashcards",rows:cards.map(c=>({path:"Flashcard · "+((RMAP[c.r]||{}).name||""),title:c.q,body:"card",c}))});
  const mns=(typeof MNEM!=="undefined"?MNEM:[]).filter(m=>has(m.topic+" "+m.m+" "+m.x));
  if(mns.length)out.push({id:"mnem",name:"Mnemonics",rows:mns.map(m=>({path:"Mnemonic · "+m.topic,title:m.m,body:"mnem",mn:m}))});
  const cs=(typeof CONDS!=="undefined"?CONDS:[]).filter(c=>has(c.t+" "+c.ddx+" "+(c.pts||[]).join(" ")));
  if(cs.length)out.push({id:"conds",name:"Imaging & conditions",rows:cs.map(c=>({path:"Condition · "+c.cat,title:c.t,body:"cond",c}))});
  return out}
let LAST=[],RX=null;
const hl=s=>hlRaw(strip(s),RX,esc);
function bodyHTML(row){
  switch(row.body){
  case "note":{const s=row.s,t=QTXT.trim().toLowerCase();const ps=s.p.filter(p=>p.toLowerCase().includes(t)).slice(0,2);if(!ps.length&&s.k)ps.push(s.k);if(!ps.length)ps.push(s.p[0]||"");
    return ps.map(p=>`<p>${hl(p)}</p>`).join("")+`<div class="sra"><button class="btn" data-go="region:${s.r}" data-sec="${s.id}">Open in notes</button></div>`}
  case "table":return tblHTML(row.x.title,row.x.head,row.x.rows)+`<div class="sra"><button class="btn" data-go="tables" data-sec="tb-${row.x.id}">Open in Tables</button></div>`;
  case "mnem":return `<p>${hl(row.mn.x)}</p>`;
  case "card":return `<p class="sran">${hl(row.c.a)}</p>`;
  case "fig":return `<button class="srfig" data-fig="${row.k}" data-set="${fsetId(row.all)}"><img src="${figThumb(row.k)}" alt="${esc(FIG[row.k][0])}"></button><p class="srcap">${esc(figShort(row.k))} · tap the image to open it</p>`;
  case "lbl":return `<button class="srfig" data-srlbl="${row.j}"><img src="${figThumb(row.m.k)}" alt=""></button><p class="srcap">${esc(FIG[row.m.k][0])} · tap to open it zoomed onto the label</p>`;
  case "cond":{const c=row.c;return `<p>${hl(String(c.ddx||"").slice(0,260))}${String(c.ddx||"").length>260?"…":""}</p><div class="sra"><button class="btn" data-go="cond:${c.id}">Open condition</button></div>`}}
  return ""}
function rowHTML(g,row,i){return `<div class="sr" data-g="${g.id}" data-i="${i}"><button class="srh" type="button" aria-expanded="false">${row.body==="fig"||row.body==="lbl"?`<img class="srth" src="${figThumb(row.body==="fig"?row.k:row.m.k)}" alt="" loading="lazy">`:""}<span class="srtx"><span class="srp">${esc(row.path)}</span><span class="srt">${hl(row.title)}</span></span>${chev}</button><div class="srb" hidden></div></div>`}
function groupHTML(g){const n=g.rows.length;return `<section class="sgrp" data-g="${g.id}"${SF!=="all"&&SF!==g.id?" hidden":""}><div class="sgh"><h2>${esc(g.name)}</h2><span class="eyebrow">${n}</span></div>
  <div class="sgl">${g.rows.slice(0,PER).map((r,i)=>rowHTML(g,r,i)).join("")}</div>${n>PER?`<button class="srmore" type="button" data-g="${g.id}">Show ${Math.min(n-PER,20)} more<small>${n-PER} more</small></button>`:""}</section>`}
function render(){const box=$("#results");if(!box)return;const t=QTXT.trim().toLowerCase();
  if(t.length<2){box.innerHTML=`<p class="lede">Searches ${SECTIONS.length} note sections, ${TABLES.length} tables, ${ALLFIGS.length} figures, ${CARDS.length} flashcards and the labels on every figure.</p>`;return}
  RX=new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"),"gi");LAST=find(t);
  if(!LAST.length){box.innerHTML=`<p class="empty">No matches for “${esc(QTXT)}”. Try a shorter word or a different spelling.</p>`;return}
  PER=LAST.length>3?3:5;   /* many kinds of hit: fewer rows each, so the page stays short */
  if(SF!=="all"&&!LAST.some(g=>g.id===SF))SF="all";const total=LAST.reduce((a,g)=>a+g.rows.length,0);
  box.innerHTML=`<div class="srchips" role="group" aria-label="Show results from">${[{id:"all",name:"All",n:total},...LAST.map(g=>({id:g.id,name:g.name,n:g.rows.length}))].map(c=>`<button class="chip" data-sf="${c.id}" aria-pressed="${SF===c.id}">${esc(c.name)} <small>${c.n}</small></button>`).join("")}</div>${LAST.map(groupHTML).join("")}`}
vSearch=function(){V().innerHTML=`<div class="hero"><span class="eyebrow">Search</span><h1>Find any structure</h1></div>
  <input type="search" id="q" placeholder="Try: Prussak, Keros, Delphian, chorda tympani" autocomplete="off" aria-label="Search notes, tables, figures and cards" value="${esc(QTXT)}"><div id="results"></div>`;
  const q=$("#q");q.addEventListener("input",()=>{QTXT=q.value;clearTimeout(TMR);TMR=setTimeout(render,140)});render();setTimeout(()=>q.focus(),30)};
document.addEventListener("click",e=>{if(!$("#results"))return;const t=e.target;
  let b=t.closest("[data-sf]");if(b&&b.closest("#results")){SF=b.dataset.sf;document.querySelectorAll("#results [data-sf]").forEach(x=>x.setAttribute("aria-pressed",String(x.dataset.sf===SF)));
    document.querySelectorAll("#results .sgrp").forEach(s=>{s.hidden=SF!=="all"&&s.dataset.g!==SF});return}
  b=t.closest(".srh");if(b&&b.closest("#results")){const r=b.closest(".sr"),body=r.querySelector(".srb"),open=b.getAttribute("aria-expanded")==="true";
    if(!open&&!body.dataset.f){const g=LAST.find(x=>x.id===r.dataset.g);body.innerHTML=bodyHTML(g.rows[+r.dataset.i]);body.dataset.f="1";if(typeof linkTerms==="function")linkTerms(body,"")}
    b.setAttribute("aria-expanded",String(!open));body.hidden=open;r.classList.toggle("open",!open);return}
  b=t.closest(".srmore");if(b&&b.closest("#results")){const g=LAST.find(x=>x.id===b.dataset.g),l=b.previousElementSibling,n=l.children.length;
    l.insertAdjacentHTML("beforeend",g.rows.slice(n,n+20).map((r,i)=>rowHTML(g,r,n+i)).join(""));const left=g.rows.length-l.children.length;
    if(left>0)b.innerHTML=`Show ${Math.min(left,20)} more<small>${left} more</small>`;else b.remove();return}
  b=t.closest("[data-srlbl]");if(b&&b.closest("#results")){e.preventDefault();e.stopPropagation();const g=LAST.find(x=>x.id==="lbl");if(g)openLabel(g.rows[0].all,+b.dataset.srlbl);return}},true);
})();
