/* Two tools on the condition-page scans (buttons added by scanview.js):
   "Compare normal": the patient's scan above a normal slice of the same region and plane from the books, with the
   normal slice's own labels and arrows to step to the same level. Data: NORM in js/normals.js.
   "Step by step": a fixed search pattern for the region and modality, one step at a time, on the scan without the
   book's arrows where the book has a clean copy; at the end the book's findings, to check what was seen. */
(function(){
if(typeof NORM==="undefined"||!globalThis.SVX)return;
const {scan,badge,h}=globalThis.SVX;
const G={extear:"T",midear:"T",inner:"T",facial:"T",temporal:"T",sinus:"S",nose:"S",orbit:"O",neck:"N",salivary:"N",thyroid:"N",oral:"N",vessels:"N",larynx:"L",pharynx:"L",trigeminal:"K",itf:"K"};
const modc=k=>{const m=(IMG[k]&&IMG[k][2])||"";return m.startsWith("MRI")?"MR":m.startsWith("CT")?"CT":""};
const grp=c=>G[c.r];

/* ---------- search patterns: what to check, in order, for each region and modality ---------- */
const P={
 "T|CT":["Temporal bone CT",[
  ["External ear canal","Canal width and walls","Soft tissue in the canal","Bone erosion, exostoses or osteoma","Tympanic membrane line"],
  ["Middle ear and ossicles","Aeration of the hypo-, meso- and epitympanum","Scutum: sharp or blunted","Malleus, incus and stapes: present, intact, in position","Oval and round window niches","Any soft tissue mass and where it sits"],
  ["Mastoid and its walls","Aeration and septa of the air cells","Tegmen tympani and mastoideum","Sigmoid sinus plate","Outer mastoid cortex"],
  ["Inner ear","Cochlea: turns, modiolus, otic capsule density","Vestibule and the three semicircular canals","Vestibular aqueduct size","Lucent or sclerotic foci in the otic capsule"],
  ["Facial nerve and internal auditory canal","Facial canal: labyrinthine, geniculate, tympanic, mastoid segments","Canal widened, eroded or dehiscent","IAC width and walls","Petrous apex"]]],
 "T|MR":["Temporal bone and IAC MRI",[
  ["Cerebellopontine angle and IAC","Mass in the CPA or IAC: shape, centre, extension","Nerve bundle in the IAC on thin T2","Fundal CSF cap"],
  ["Labyrinth","Normal bright fluid in cochlea, vestibule and canals on T2","Filling defect in the fluid","Enhancement of the labyrinth after contrast"],
  ["Facial nerve","Thickening or enhancement along its course","Labyrinthine segment and geniculate ganglion","Parotid segment"],
  ["Middle ear, mastoid and petrous apex","Fluid or soft tissue","Signal on T1 and T2","Rim or solid enhancement","Restricted diffusion (cholesteatoma, pus)"],
  ["Brain, meninges and venous sinuses","Dural or leptomeningeal enhancement","Abscess, oedema, encephalocele","Sigmoid sinus and jugular vein flow"]]],
 "S|CT":["Sinus CT",[
  ["Which sinuses are opaque","Maxillary, ethmoid, frontal, sphenoid: each side","Mucosal thickening, fluid level, complete opacity","Density of the contents (dense = inspissated or fungal)"],
  ["Drainage pathways","Ostiomeatal unit and infundibulum","Frontal recess","Sphenoethmoidal recess","Pattern of blockage"],
  ["Sinus walls","Expanded and thinned (mucocele, polyp, benign tumour)","Destroyed (malignancy, invasive fungal)","Thickened and sclerotic (chronic osteitis)"],
  ["Orbit and skull base","Lamina papyracea","Orbital fat and muscles","Cribriform plate and fovea ethmoidalis (Keros)","Sphenoid walls: optic nerve and carotid"],
  ["Nasal cavity and anatomy for surgery","Septum and turbinates","Polyps or a mass","Variants: concha bullosa, Haller, Onodi, agger nasi cells","Anterior ethmoidal artery"]]],
 "S|MR":["Sinus MRI",[
  ["What fills the sinus","Fluid: bright on T2","Inspissated secretions: dark on T2, variable T1","Solid tissue: intermediate signal"],
  ["Enhancement","Thin mucosal rim around fluid","Solid enhancing mass","Margin between tumour and retained secretions"],
  ["Orbit","Periorbita and orbital fat","Extraocular muscles and optic nerve","Orbital apex"],
  ["Skull base, dura and brain","Cribriform plate and planum","Dural thickening or enhancement","Brain oedema or invasion"],
  ["Spread along nerves and fossae","Pterygopalatine fossa fat","Foramen rotundum, vidian canal, foramen ovale","Cavernous sinus and Meckel cave"]]],
 "O|*":["Orbit",[
  ["Globe","Shape, size, position (proptosis)","Wall and contents"],
  ["Muscles and optic nerve","Each rectus muscle: belly and tendon","Optic nerve and its sheath","Crowding at the orbital apex"],
  ["Fat, lacrimal gland and eyelids","Stranding or mass in the fat","Lacrimal gland size","Preseptal soft tissue"],
  ["Orbital walls","Fractures, erosion, expansion","Lamina papyracea, floor, roof, lateral wall"],
  ["Neighbours","Sinuses next to the orbit","Cavernous sinus and superior orbital fissure","Intracranial spread"]]],
 "N|*":["Neck",[
  ["Which space","Where the centre of the lesion is","What it pushes and in which direction (fat, vessels, muscles)","Which space that points to"],
  ["What it is made of","Fluid, fat, solid tissue or air","Enhancement: none, rim, solid","Calcification, haemorrhage, flow voids"],
  ["Its edges","Well defined or infiltrating","Fat planes kept or lost","Invasion of muscle, bone, skin"],
  ["Lymph nodes","Levels involved","Size, shape, fatty hilum","Necrosis or extranodal spread"],
  ["Vessels, nerves, airway and bone","Carotid and jugular: displaced, narrowed, encased","Spread along nerves","Airway","Mandible, skull base, spine"]]],
 "L|*":["Pharynx and larynx",[
  ["Mucosal surface","Which subsite","Asymmetry, mass, thickening"],
  ["Deep spaces","Pre-epiglottic fat","Paraglottic fat","Parapharyngeal and retropharyngeal fat"],
  ["Cartilage and bone","Thyroid, cricoid, arytenoid cartilages","Hyoid, skull base, spine"],
  ["Spread beyond","Thyrohyoid membrane and soft tissues of the neck","Prevertebral muscles","Oesophagus and trachea","Across the midline"],
  ["Lymph nodes","Levels II to IV and retropharyngeal","Necrosis and extranodal spread"]]],
 "K|*":["Skull base",[
  ["Bone","Erosion, sclerosis, expansion","Marrow signal or density"],
  ["Foramina and fissures","Widened or eroded foramina (rotundum, ovale, vidian canal)","Fat in the pterygopalatine fossa","Fat below foramen ovale and stylomastoid foramen"],
  ["Nerves","Thickening or enhancement along a nerve","Meckel cave and cavernous sinus"],
  ["Vessels","Internal carotid artery: narrowed or encased","Venous sinuses"],
  ["Spaces below and around","Nasopharynx","Masticator and parapharyngeal spaces","Dura and brain above"]]]};
function pat(k,c){const g=grp(c),m=modc(k);if(!g||!m)return null;return P[g+"|"+m]||P[g+"|*"]||null}
function normOf(k,c){const g=grp(c),n=NORM.img[k];return n&&g&&n[g]?n[g]:null}

const RCX={canCmp:(k,c)=>!!ANNO[k]&&!!normOf(k,c),canRead:(k,c)=>!!pat(k,c)&&!!ANNO[k],compare,read};
globalThis.RCX=RCX;
const tall=()=>{const s=$("#sheet .sheet");if(s)s.classList.add("rcsheet");return s};
const src=k=>`${SRCS[IMG[k][4]]||SRC[IMG[k][4]]||""}${IMG[k][5]?", "+IMG[k][5]:""}`;
const tagOf=k=>IMG[k][2]?`<span class="rctag">${h(IMG[k][2])}</span>`:"";

/* ---------- Compare normal ---------- */
function compare(k,c){const [si,def]=normOf(k,c),set=NORM.sets[si];let i=def,open=-1,openN=-1;
  sheet(`<h3>Compare with normal</h3>
   <div class="rcgrid"><div class="rcph rcpa"><b>This patient</b>${tagOf(k)}</div><div class="svbox rcbox rca1" id="rcA"></div>
   <div class="rcph rcpb"><b>Normal</b><span id="rcNt"></span><button class="rcmir" data-rcm aria-pressed="false" aria-label="Mirror the normal scan left to right">⇋</button><span class="rcstep"><button class="svarrow" data-rcn="-1" aria-label="Previous normal slice">‹</button><span id="rcNi" aria-live="polite"></span><button class="svarrow" data-rcn="1" aria-label="Next normal slice">›</button></span></div><div class="rcbox2 rcb1" id="rcB"></div>
   <section class="rcl rcla"><h4>On the patient's scan</h4><div class="rcrows" id="rcAr"></div></section>
   <section class="rcl rclb"><h4>On the normal scan</h4><p class="rcnote" id="rcNn"></p><div class="rcrows" id="rcBr"></div></section></div>`,"Compare with normal");
  const S=tall();if(!S)return;
  const A=scan(k,S.querySelector("#rcA"),"rca");
  const rows=(a,id,cur)=>a?a.f.map((f,j)=>`<button class="svrow${cur===j?" on":""}" data-${id}="${j}">${badge(a,f)}<span class="svnm">${h(f[1])}</span></button>`).join(""):"";
  function drawA(){S.querySelector("#rcAr").innerHTML=rows(A.a,"rca",open)}
  let B=null;
  const tapOn=(V,which)=>V.svg.addEventListener("click",ev=>{const pt=V.at(ev),j=V.near(pt);V.tap(pt);V.sel(j==null?[]:V.a.f[j][2]);
    if(which==="a")open=j==null?-1:j;else openN=j==null?-1:j;
    S.querySelectorAll(which==="a"?"[data-rca]":"[data-rcb]").forEach(x=>x.classList.toggle("on",+x.dataset[which==="a"?"rca":"rcb"]===j))});
  function drawB(){const nk=set[i],box=S.querySelector("#rcB");openN=-1;const m=box.classList.contains("mir");
    if(ANNO[nk]){box.className="svbox rcbox rcb1";B=scan(nk,box,"rcb");tapOn(B,"b");box.classList.toggle("mir",m)}else{B=null;box.className="rcbox2 rcb1";box.innerHTML=`<img src="${imSrc(nk)}" alt="Normal slice">`;box.classList.toggle("mir",m)}
    S.querySelector("#rcNt").innerHTML=`${tagOf(nk)}`;
    S.querySelector("#rcNi").textContent=`${i+1} / ${set.length}${i===def?" · closest":""}`;
    const diff=modc(nk)!==modc(k);
    const cap=IMG[nk][3]||"";S.querySelector("#rcNn").textContent=`${diff?`The books have no normal ${modc(k)==="MR"?"MRI":"CT"} of this region in this plane, so this is ${modc(nk)==="MR"?"MRI":"CT"}. `:""}${src(nk)}${cap?": "+cap.slice(0,160)+(cap.length>160?"…":""):"."}`;
    S.querySelector("#rcBr").innerHTML=B?rows(B.a,"rcb",-1):"";
    S.querySelectorAll("[data-rcn]").forEach(b=>b.disabled=(+b.dataset.rcn<0?i<=0:i>=set.length-1))}
  drawA();drawB();
  let mir=false;
  S.addEventListener("click",e=>{if(e.target.closest("[data-rcm]")){mir=!mir;S.querySelector("#rcB").classList.toggle("mir",mir);S.querySelector("[data-rcm]").setAttribute("aria-pressed",mir);return}
    const n=e.target.closest("[data-rcn]");if(n){i=Math.max(0,Math.min(set.length-1,i+ +n.dataset.rcn));drawB();return}
    const ra=e.target.closest("[data-rca]");if(ra){const j=+ra.dataset.rca;open=open===j?-1:j;A.sel(open<0?[]:A.a.f[open][2]);drawA();return}
    const rb=e.target.closest("[data-rcb]");if(rb&&B){const j=+rb.dataset.rcb;openN=openN===j?-1:j;B.sel(openN<0?[]:B.a.f[openN][2]);
      S.querySelectorAll("[data-rcb]").forEach(x=>x.classList.toggle("on",+x.dataset.rcb===openN))}});
  tapOn(A,"a")}

/* ---------- Step by step ---------- */
function read(k,c){const p=pat(k,c),steps=p[1],a=ANNO[k];let s=0;const seen=a.f.map(()=>null);let open=-1;
  sheet(`<h3>Read it step by step</h3><p class="rcsub">${h(p[0])}${a.c?" · the book's clean scan, without arrows":""}</p>
   <div class="svbox rcbox" id="rcR"></div><div id="rcS"></div>`,"Read it step by step");
  const S=tall();if(!S)return;const R=scan(k,S.querySelector("#rcR"),"rcr");if(a.c)R.clean(true);
  function draw(){const box=S.querySelector("#rcS");
    if(s<steps.length){const st=steps[s];
      box.innerHTML=`<div class="rcdots">${steps.map((_,j)=>`<span class="${j<s?"past":j===s?"on":""}"></span>`).join("")}<span class="rcdone"></span></div>
       <div class="rccard"><div class="rck">Step ${s+1} of ${steps.length}</div><h4>${h(st[0])}</h4><ul>${st.slice(1).map(x=>`<li>${h(x)}</li>`).join("")}</ul></div>
       <div class="rcnav"><button class="svtool" data-rs="-1"${s?"":" disabled"}>Back</button><button class="svtool on" data-rs="1">${s===steps.length-1?"Done, show the book's findings":"Next"}</button></div>`;return}
    const n=seen.filter(x=>x===true).length,m=seen.filter(x=>x!==null).length;
    box.innerHTML=`<div class="rcdots">${steps.map(()=>`<span class="past"></span>`).join("")}<span class="rcdone on"></span></div>
     <div class="svlh"><h3>The book's findings</h3><span>${m?`You saw ${n} of ${a.f.length}`:"Did you see each one?"}</span></div>
     <div class="svrows">${a.f.map((f,j)=>`<div class="svrow rcrow${open===j?" on":""}"><button class="rcname" data-ro="${j}">${badge(a,f)}<span class="svnm">${h(f[1])}</span></button><span class="rcyn"><button class="${seen[j]===true?"y on":"y"}" data-ry="${j}" aria-label="I saw it">✓</button><button class="${seen[j]===false?"n on":"n"}" data-rn="${j}" aria-label="I missed it">✗</button></span></div>`).join("")}</div>
     <p class="rccap">${h(IMG[k][3]||"")}</p>
     <div class="rcnav"><button class="svtool" data-rs="-1">Back to the steps</button><button class="svtool" data-rr>Start again</button></div>`}
  draw();
  S.addEventListener("click",e=>{const b=e.target.closest("[data-rs],[data-ro],[data-ry],[data-rn],[data-rr]");if(!b)return;
    if(b.dataset.rs){s=Math.max(0,s+ +b.dataset.rs);if(s===steps.length){R.clean(false)}else if(a.c)R.clean(true);open=-1;R.sel([]);draw();
      S.scrollTo({top:0,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});return}
    if(b.dataset.rr!==undefined){s=0;seen.fill(null);open=-1;R.sel([]);if(a.c)R.clean(true);draw();S.scrollTo({top:0});return}
    if(b.dataset.ro){const j=+b.dataset.ro;open=open===j?-1:j;R.sel(open<0?[]:a.f[open][2]);draw();return}
    if(b.dataset.ry)seen[+b.dataset.ry]=true;if(b.dataset.rn)seen[+b.dataset.rn]=false;draw()});
  R.svg.addEventListener("click",ev=>{const pt=R.at(ev);R.tap(pt);if(s<steps.length)return;const j=R.near(pt);open=j==null?-1:j;R.sel(j==null?[]:a.f[j][2]);draw()})}
})();
