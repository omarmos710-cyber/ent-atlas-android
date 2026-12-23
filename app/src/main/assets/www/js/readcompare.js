/* Two tools on the condition-page scans (buttons added by scanview.js):
   "Compare normal": the patient's scan above a normal slice of the same region and plane from the books, with the
   normal slice's own labels and arrows to step to the same level. Data: NORM in js/normals.js.
   "Step by step": a fixed search pattern for the region and modality, one step at a time, on the scan without the
   book's arrows where the book has a clean copy; at the end the book's findings, to check what was seen. */
(function(){
if(typeof NORM==="undefined"||!globalThis.SVX)return;
const {scan,badge,h}=globalThis.SVX;
const G={extear:"T",midear:"T",inner:"T",facial:"T",temporal:"T",sinus:"S",nose:"S",orbit:"O",neck:"N",salivary:"N",thyroid:"N",oral:"N",vessels:"N",larynx:"L",pharynx:"L",trigeminal:"K",itf:"K"};
const modc=k=>{const m=(IMG[k]&&IMG[k][2])||"";return m==="Ultrasound"?"US":/X-ray|Barium/.test(m)?"XR": m.startsWith("MRI")?"MR":m.startsWith("CT")?"CT":""};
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
/* the reading checklist printed in each lesson, so that the lesson and the tool ask the same questions in the same order */
/*LP*/const LP={"im_tb":["Temporal bone CT",[["External canal","Patency and width","Soft tissue","Bone erosion or new bone (exostoses, osteoma)","Atresia"],["Tympanic membrane and scutum","Thickening, retraction","Scutum sharp or blunted"],["Middle ear spaces","Aeration of attic, mesotympanum, hypotympanum","Prussak's space","Sinus tympani and facial recess"],["Ossicles","Malleus head and incus body (ice-cream cone)","Long process and lenticular process of incus","Stapes","Erosion, dislocation, fixation"],["Walls and covers","Tegmen tympani and tegmen mastoideum","Lateral canal (fistula)","Facial canal (dehiscence)","Sigmoid plate"],["Mastoid","Pneumatisation","Opacification","Septal erosion (coalescence)","Outer cortex"],["Inner ear","Cochlea (two and a half turns)","Vestibule","Three canals and their bony covers","Vestibular aqueduct width","Lucency of the otic capsule"],["Nerves and canals","IAC width and symmetry","Facial nerve course from IAC to stylomastoid foramen"],["Vessels","Carotid canal wall","Jugular bulb (high, dehiscent, eroded)","Sigmoid sinus"],["Petrous apex","Air, marrow or fluid","Expansion or erosion","Compare the two sides"]]],"im_iac":["IAC and CPA MRI",[["Identify sequences","Thin T2","T1 before and after gadolinium","DWI","FLAIR if the brain is included"],["Each IAC on T2","Four nerves visible","Any filling defect in CSF","Fundal cap of fluid","Porus width and symmetry"],["Each labyrinth on T2","Bright fluid in cochlea (all turns), vestibule and three canals","Modiolus","Vestibular aqueduct and sac"],["After gadolinium","Enhancement in IAC, fundus, labyrinth, facial nerve segments","Compare with pre-contrast T1"],["CPA cistern","Mass","Its shape and angle with the petrous bone","Dural tail","Brainstem and fourth ventricle"],["The rest","Brainstem and cerebellum","Venous sinuses","Superficial siderosis","Mastoid and petrous apex"]]],"im_skb":["Skull base study",[["Marrow","Pre-contrast T1: clivus, petrous apex, sphenoid","Dark or asymmetric marrow","Compare sides"],["Foramina","Rotundum, ovale, vidian, stylomastoid, jugular, hypoglossal","Widened, eroded or filled","Fat at their openings"],["Pterygopalatine fossa","Fat present on both sides","Connections","Widening"],["Bone","Remodelled or destroyed","Matrix (chondroid, ground glass, sclerosis)"],["Lesion by site","Anterior: sinonasal, olfactory, meningioma","Clivus midline: chordoma","Petrooccipital fissure: chondrosarcoma","Jugular foramen: paraganglioma, schwannoma, meningioma"],["Intracranial","Dura, cavernous sinus, Meckel's cave, brain","Carotid and venous sinuses"]]],"im_sin":["The pre-operative sinus CT checklist (CLOSE)",[["C, cribriform plate","Keros depth","Asymmetry","Lateral lamella","Any defect"],["L, lamina papyracea","Intact or dehiscent","Orbital fat herniation"],["O, Onodi cell","Present","Optic nerve in its wall"],["S, sphenoid","Optic nerve and carotid dehiscence","Septum onto carotid","Pneumatisation"],["E, ethmoid artery","Anterior ethmoid artery notch","Hanging below skull base","Supraorbital cells"],["Drainage","Uncinate attachment","Infundibulum and maxillary ostium","Frontal recess cells","Sphenoethmoidal recess"],["Disease","Pattern of opacification","Polyps","Osteitis","Hyperdensity","Bone erosion"]]],"im_orb":["Orbit scan",[["Septum","Preseptal or postseptal","Lids and fat"],["Walls","Lamina papyracea, floor, roof","Fracture, erosion, remodelling","Adjacent sinuses"],["Extraconal","Collection, mass, lacrimal gland","Periorbita"],["Muscles","Size, belly or tendon, symmetry","Entrapment"],["Intraconal","Optic nerve and sheath","Superior ophthalmic vein","Mass"],["Globe and apex","Proptosis","Tenting","Optic canal","Superior orbital fissure","Cavernous sinus"]]],"im_spaces":["Deep neck mass",[["Above or below the hyoid","Suprahyoid: find the parapharyngeal fat","Infrahyoid: visceral, carotid, posterior cervical"],["Which way is the fat pushed","Laterally: mucosal","Posteriorly: masticator","Medially: deep parotid","Anteriorly: carotid or retropharyngeal","Surrounded: parapharyngeal itself"],["What normally lives there","Match to the contents table"],["Look at the vessels","Splayed: carotid body","ICA pushed forwards: vagal","Stylomandibular gap widened: deep parotid"],["Character","Cyst, fat, enhancement, flow voids, bone"],["Differential","Two to four diagnoses by space and character"]]],"im_lx":["Laryngeal and hypopharyngeal CT",[["Level each slice","Hyoid and pre-epiglottic fat","False cords and paraglottic fat","True cords and arytenoids","Cricoid ring"],["Mucosal surfaces","Epiglottis, aryepiglottic folds, false and true cords","Commissures ≤1 mm","Subglottis ≤1 mm"],["Deep spaces","Pre-epiglottic and paraglottic fat","Transglottic spread"],["Cartilage","Sclerosis, erosion, lysis","Tumour outside the larynx"],["Hypopharynx","Pyriform sinuses to the apex","Posterior wall","Postcricoid ≤1 cm","Oesophagus below"],["Movement","Cords on the breath-hold images","Signs of paralysis"],["Beyond","Thyroid gland, strap muscles, prevertebral fascia, carotid","Nodes both sides"]]],"im_oral":["Oral cavity or oropharynx scan",[["Site","Which mucosal subsite","Sublingual, submandibular or root of tongue","Oropharyngeal subsite"],["Tongue tumour","Depth of invasion","Lingual septum","Neurovascular bundles","Floor of mouth","Tongue base"],["Bone","Mandible cortex on CT","Marrow on MRI","Inferior alveolar canal","Maxilla and palate"],["Deep spread","Parapharyngeal space","Pterygoids","Pterygomandibular raphe","Skull base","Carotid"],["Infection","Collection","Above or below the mylohyoid","Airway","Source tooth or stone","Mediastinum"],["Nodes","Levels I to III both sides","Cystic or necrotic nodes"]]],"im_nodes":["Nodes on any head and neck scan",[["Every level, both sides","I to VII","Retropharyngeal","Parotid, facial, occipital, supraclavicular"],["Each suspicious node","Level","Short axis","Shape and hilum","Necrosis or cystic change","Calcification","Margins (extranodal extension)"],["Relations","Carotid contact in degrees","Jugular vein","Prevertebral muscles","Skin"],["Pattern","Expected drainage of the primary","Contralateral nodes","Nodes outside the pattern"],["Next step","Ultrasound and FNA","PET-CT for unknown primary or advanced disease"]]],"im_glands":["Gland ultrasound or scan",[["Which gland and where","Thyroid lobe and pole","Parotid superficial or deep to the retromandibular vein","Submandibular gland or node"],["Lesion","Composition","Echogenicity or T2 signal","Shape (taller than wide)","Margins","Calcification","Vascularity"],["Grade","U or TI-RADS for thyroid","Benign versus malignant features for salivary"],["Beyond the gland","Extrathyroidal extension","Trachea, larynx, oesophagus, recurrent nerve","Masseter, skin, facial nerve and stylomastoid foramen"],["Nodes","Levels III, IV, VI for thyroid","Intraparotid and level II for parotid"],["Next step","FNA or core biopsy","CT or MRI for retrosternal, deep or invasive disease"]]],"im_ca":["Head and neck cancer staging scan",[["Primary","Subsite","Size in three planes","Depth (oral cavity)","Crossing the midline"],["Local extent","Site-specific T4 structures","Cartilage, bone, skull base, orbit, dura","Parapharyngeal space and pterygoids"],["Perineural","Nerves at risk for the site","Foramina and fat pads","Denervation"],["Vessels","Carotid contact in degrees","Jugular vein"],["Nodes","Every level both sides and retropharyngeal","Size, necrosis, extranodal extension"],["Beyond the neck","Lung apices and chest CT","Bones","Mediastinum","Second primary"],["Summary","TNM stage","Resectability","What would change the plan (biopsy, PET-CT, MRI)"]]],"im_post":["Post-treatment scan",[["Before you start","What was done and when","The pre-treatment scan","The baseline after treatment"],["Expected change","Symmetric, smooth, diffuse","Oedema early, fibrosis late","Flaps and dissection changes"],["Primary site","Discrete mass or nodular enhancement","Flap margins and anastomoses","DWI and PET"],["Neck","New or enlarging nodes","New necrosis or extranodal extension","The other side"],["Complications","Osteoradionecrosis","Chondronecrosis","Carotid","Temporal lobes"],["Grade","NI-RADS for primary and neck","The action that goes with it"]]],"im_trauma":["Facial or neck trauma CT",[["Airway","Narrowing, haematoma, displaced fragments","Laryngeal cartilages"],["Midface","Buttresses","Pterygoid plates","Le Fort unique fractures","Zygoma","NOE and canthal fragment"],["Orbit","Floor and medial wall","Muscle","Globe","Retrobulbar blood or air","Optic canal"],["Frontal sinus and skull base","Anterior and posterior tables","Frontal recess","Cribriform plate","Pneumocephalus"],["Mandible","Each fracture site","Teeth","Inferior alveolar canal","Condyles and joints"],["Temporal bone","Otic capsule","Ossicles","Facial canal","Tegmen","Carotid canal"],["Vessels","Indications for CT angiography","Carotid and vertebral arteries","Venous sinuses"]]],"im_us":["Neck ultrasound",[["Where is it?","Thyroid","Salivary gland","Node and its level","Vessel","Muscle"],["Solid or cystic?","Black with a bright band behind: cyst","Dark with flow: solid"],["Its shape and edge","Oval or round","Taller than wide","Smooth or ragged"],["What is inside?","Hilum","Microcalcification","Necrosis","Stone with a shadow"],["Where is the flow?","Hilum","Edge","None"],["Next step","Reassure","FNA or core","CT or MRI for the deep part"]]],"im_film":["Neck film or swallow",[["Is the patient safe?","Stridor, drooling: airway first, no film"],["Airway","Epiglottis","Aryepiglottic folds","Subglottic shoulders","Trachea"],["Behind the airway","Soft tissue at C2 and C6","Gas"],["Foreign body","Dense object","Button battery halo","Air trapping on breathing out"],["Swallow","Penetration or aspiration","When","Cough or silent","Residue","Pouch, web, stricture"]]]};/*/LP*/
/* plain films: each kind has its own order */
const XP={
 nose:["Lateral nasal film",[["The view","True side view","Bridge, front of the maxilla and soft tissue all seen"],["The top","Frontonasal suture: a normal line where nose meets forehead"],["The nasal bone","Follow the thin white line down the bridge","Most breaks are in the thin lower half"],["Every dark line","Across the bone: fracture","Along the bone: groove or suture, normal"],["Position","A step or a dropped piece","The small spine at the base of the nose"],["What the film cannot show","Shift to the side","Septal haematoma: look inside the nose"]]],
 sinus:["Sinus film",[["The view","Caldwell shows the frontal and ethmoid sinuses; Waters shows the maxillary","Not turned: both orbits look the same"],["Frontal sinuses","Air on both sides","Scalloped edge kept or lost"],["Ethmoid and orbit","Clear cells between the eyes","Orbital rim and medial wall whole"],["Maxillary sinuses","Compare the two sides","Fluid level, thick lining, full sinus or smooth dome"],["Bone","Destroyed, expanded or very dense area","Fracture lines and steps"],["What next","CT if surgery, a complication or one-sided disease is in question"]]],
 adenoid:["Lateral film of the nasopharynx",[["The view","True side view, mouth closed, breathing in through the nose"],["Adenoid","Soft tissue on the roof and back wall of the nasopharynx"],["Airway","Width of the air strip between adenoid and palate"],["Around it","Palate, tonsils, front of the spine","Sphenoid sinus and sella"]]],
 chest:["Chest film",[["The view","Turned or not","Full breath in"],["Airway","Trachea central, pushed or narrowed","Any dense object in the line of the airway or oesophagus"],["Lungs","Both reach the chest wall: a clear edge with no lung beyond is a pneumothorax","One side larger and darker: think of an inhaled object"],["Mediastinum","Wide, or air in it"],["Neck and above the clavicles","Air in the soft tissues","Mass or lymph nodes"],["Tubes","Where the tip lies"]]],
 abdomen:["Abdominal film for a swallowed object",[["Find it","Position: stomach, small bowel, colon or rectum","How many objects"],["What is it","Sharp, long, battery or magnet: call for advice"],["Harm","Free air under the diaphragm","Blocked bowel"],["Next film","Has it moved since the last one"]]],
 swallow:["Barium swallow",[["Mouth and throat","Bolus goes back in one piece","Barium left in the valleculae or piriform sinuses"],["Airway","Barium above the cords: penetration","Below the cords: aspiration"],["Top of the oesophagus","Pouch, web or a bar from the cricopharyngeus"],["Body of the oesophagus","Narrow part: smooth or ragged, short or long","Filling defect or full stop"],["Lower end","Opens freely, or tapers like a beak"],["Leak","Barium outside the oesophagus"]]],
 opg:["Panoramic dental film",[["Bone outline","Condyle, ramus, angle, body, chin, on both sides","A break: look for a second one"],["Teeth","Missing, buried or loose teeth","Dark area round a root"],["Dark areas in the jaw","One chamber or many","Edge: clear and white, or ragged"],["Canal","Mandibular canal: pushed or destroyed"],["Sinus floor","Roots or a cyst in the maxillary sinus"]]],
 implant:["Cochlear implant film",[["Side","Right or left ear"],["Coil","Smooth curve inside the cochlea","How many contacts are inside"],["Problems","Kink, tip folded over, or lying outside the cochlea"],["Receiver","Position on the skull, lead unbroken"]]],
 sialogram:["Sialogram",[["Main duct","Normal width","Narrow part, wide part or a stone"],["Branches","Taper smoothly, or are cut off"],["Gland","Small pools of contrast through it","A filling defect or branches pushed round a mass"],["After emptying","Contrast that stays behind"]]],
 tract:["Contrast in a neck tract",[["Lower opening","Where on the neck it starts"],["Course","Straight up, in front of the sternomastoid","How far it goes"],["Upper opening","Tonsil region: second branchial","Piriform sinus: third or fourth"],["Leak or side branch","Contrast outside the tract"]]]};
globalThis.RCPAT=(k,c)=>pat(k,c);const xrPat=k=>{const i=(IMG[k][6]||"")+" "+IMG[k][2];return /nasal bone/i.test(i)?XP.nose:/Caldwell|Waters|Frontal skull/i.test(i)?XP.sinus:/Lateral skull/i.test(i)?(/^bk3/.test(k)?XP.implant:XP.adenoid):/Stenvers/i.test(i)?XP.implant:/chest/i.test(i)?XP.chest:/abdom/i.test(i)?XP.abdomen:/barium/i.test(i)?XP.swallow:/panoramic|OPG/i.test(i)?XP.opg:/sialogram/i.test(i)?XP.sialogram:/contrast in the tract/i.test(i)?XP.tract:/neck/i.test(i)?LP.im_film:null};
LP.im_tbd=LP.im_tb;LP.im_sind=LP.im_sin;
const EARR=["extear","midear","et"],SWAP=(les,m,c)=>/^im_tbd?$/.test(les)&&m==="MR"?"im_iac":les==="im_iac"&&m==="CT"?"im_tb":les==="im_paeds"||/^im_sind?$/.test(les)&&m==="MR"?null:les;
function pat(k,c){const g=grp(c),m=modc(k);if(!m)return null;if(m==="US")return LP.im_us;if(m==="XR")return xrPat(k);
  const l=SWAP(c.les,m,c);if(l&&LP[l])return LP[l];return g?P[g+"|"+m]||P[g+"|*"]||null:null}
function normOf(k,c){const n=NORM.img[k];return n&&n[c.id]||null}

const RCX={canCmp:(k,c)=>!!ANNO[k]&&!!normOf(k,c),canRead:(k,c)=>!!pat(k,c)&&!!ANNO[k],compare,read};
globalThis.RCX=RCX;
const tall=()=>{const s=$("#sheet .sheet");if(s)s.classList.add("rcsheet");return s};
const src=k=>`${SRCS[IMG[k][4]]||SRC[IMG[k][4]]||""}${IMG[k][5]?", "+IMG[k][5]:""}`;
const tagOf=k=>IMG[k][2]?`<span class="rctag">${h(IMG[k][2])}</span>`:"";

/* ---------- Compare normal ---------- */
function compare(k,c){const [si,def,exact]=normOf(k,c),set=NORM.sets[si];let i=def,open=-1,openN=-1;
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
    S.querySelector("#rcNi").textContent=`${i+1} / ${set.length}${i===def&&exact?" · closest level":""}`;
    const cap=IMG[nk][3]||"";S.querySelector("#rcNn").textContent=`${exact?"":"Step with the arrows to find the closest level. "}${src(nk)}${cap?": "+cap.slice(0,160)+(cap.length>160?"…":""):"."}`;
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
  /* findings of this scan that belong to the step on show, matched by the words they share */
  const GEN=/^(right|left|both|sides?|normal|abnormal|tissues?|width|walls?|size|shape|signal|density|which|where|there|their|after|before|above|below|behind|front|inside|outside|between|through|without|spread|small|large|centre|lesion|level|levels|enhancement|enhancing|extension|segment|contrast|surface|beyond|involved|invasion|lateral|medial|anterior|posterior|superior|inferior|external|internal|space|spaces|sinus|canal|gland|muscle|muscles|nerve|nerves|artery|bright|thick|thickening|displaced|swollen|eroded|erosion|widened|filled|structure|structures|position|pattern)$/;
  const wd=t=>(t.toLowerCase().match(/[a-zö]{4,}/g)||[]).filter(w=>!GEN.test(w)).map(w=>w.replace(/(ies|es|s|ed|ing|al|ar|oid)$/,"").slice(0,7)).filter(w=>w.length>3);
  const hits=steps.map(st=>{const v=new Set(st.flatMap(wd));return a.f.map((f,j)=>wd(f[1]).some(w=>v.has(w))?j:-1).filter(j=>j>=0)});
  function draw(){const box=S.querySelector("#rcS");
    if(s<steps.length){const st=steps[s];
      box.innerHTML=`<div class="rcdots">${steps.map((_,j)=>`<span class="${j<s?"past":j===s?"on":""}"></span>`).join("")}<span class="rcdone"></span></div>
       <div class="rccard"><div class="rck">Step ${s+1} of ${steps.length}</div><h4>${h(st[0])}</h4><ul>${st.slice(1).map(x=>`<li>${h(x)}</li>`).join("")}</ul>${hits[s].length?`<button class="svtool rchint" data-rh aria-pressed="false">Show me on the scan</button><p class="rchn" aria-live="polite"></p>`:""}</div>
       <div class="rcnav"><button class="svtool" data-rs="-1"${s?"":" disabled"}>Back</button><button class="svtool on" data-rs="1">${s===steps.length-1?"Done, show the book's findings":"Next"}</button></div>`;return}
    const n=seen.filter(x=>x===true).length,m=seen.filter(x=>x!==null).length;
    box.innerHTML=`<div class="rcdots">${steps.map(()=>`<span class="past"></span>`).join("")}<span class="rcdone on"></span></div>
     <div class="svlh"><h3>The book's findings</h3><span>${m?`You saw ${n} of ${a.f.length}`:"Did you see each one?"}</span></div>
     <div class="svrows">${a.f.map((f,j)=>`<div class="svrow rcrow${open===j?" on":""}"><button class="rcname" data-ro="${j}">${badge(a,f)}<span class="svnm">${h(f[1])}</span></button><span class="rcyn"><button class="${seen[j]===true?"y on":"y"}" data-ry="${j}" aria-label="I saw it">✓</button><button class="${seen[j]===false?"n on":"n"}" data-rn="${j}" aria-label="I missed it">✗</button></span></div>`).join("")}</div>
     <p class="rccap">${h(IMG[k][3]||"")}</p>
     <div class="rcnav"><button class="svtool" data-rs="-1">Back to the steps</button><button class="svtool" data-rr>Start again</button></div>`}
  draw();
  S.addEventListener("click",e=>{const hb=e.target.closest("[data-rh]");if(hb){const on=hb.getAttribute("aria-pressed")!=="true",l=hits[s];hb.setAttribute("aria-pressed",on);hb.textContent=on?"Hide it":"Show me on the scan";R.sel(on?l.flatMap(j=>a.f[j][2]):[]);S.querySelector(".rchn").textContent=on?l.map(j=>a.f[j][1]).join(". ")+".":"";return}
    const b=e.target.closest("[data-rs],[data-ro],[data-ry],[data-rn],[data-rr]");if(!b)return;
    if(b.dataset.rs){s=Math.max(0,s+ +b.dataset.rs);if(s===steps.length){R.clean(false)}else if(a.c)R.clean(true);open=-1;R.sel([]);draw();
      S.scrollTo({top:0,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});return}
    if(b.dataset.rr!==undefined){s=0;seen.fill(null);open=-1;R.sel([]);if(a.c)R.clean(true);draw();S.scrollTo({top:0});return}
    if(b.dataset.ro){const j=+b.dataset.ro;open=open===j?-1:j;R.sel(open<0?[]:a.f[open][2]);draw();return}
    if(b.dataset.ry)seen[+b.dataset.ry]=true;if(b.dataset.rn)seen[+b.dataset.rn]=false;draw()});
  R.svg.addEventListener("click",ev=>{const pt=R.at(ev);R.tap(pt);if(s<steps.length)return;const j=R.near(pt);open=j==null?-1:j;R.sel(j==null?[]:a.f[j][2]);draw()})}
})();
