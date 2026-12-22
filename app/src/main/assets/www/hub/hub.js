/* Today, the practice hub and the exam modes: question bank, clinical cases, picture questions, viva and short essays.
   Loads after xsearch.js, so its Today page replaces the search launcher while keeping the same search box. */
(function(){
"use strict";
const E=s=>esc(String(s==null?"":s));
const md=s=>E(s).replace(/\*\*(.+?)\*\*/g,"<b>$1</b>");
const GN={ear:"Ear",nose:"Nose & sinuses",mouth:"Mouth & throat",larynx:"Larynx & airway",neck:"Neck, thyroid & salivary",appr:"Approach to",imgl:"Imaging course"};
const GK=Object.keys(GN);
const QT=()=>window.QT||{};
/* topics added most recently, newest first: shown as "New in the app" until opened */
const NEWIN=["oral_ca","paeds_vs","anaes","syndr","ap_dizzy","ap_hoarse","ap_block","ap_dysph","ap_otorr","ap_face","ap_sore","ap_smell","ap_full","ap_rhin","ap_pnd","ap_pain","ap_epiph","ap_crust","ap_ulcer","ap_globus","ap_saliv","oesoph","fbfood","laser","skullbase","cleft","facplast","hnrecon","hncprinc","saltum","vascneck","hnrt","hivent","skinca","jaw"];
Object.assign(ICON,{
 viva:'<path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M9 21h6"/>',
 essay:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>',
 kase:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M12 11v5M9.5 13.5h5"/>',
 cal:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
 bank:'<path d="M4 6h16M4 12h16M4 18h10"/><circle cx="19" cy="18" r="2"/>',
 bars:'<path d="M5 20V10M12 20V4M19 20v-7"/>',
 book:'<path d="M4 5a2 2 0 0 1 2-2h5v18H6a2 2 0 0 0-2 2zM20 5a2 2 0 0 0-2-2h-5v18h5a2 2 0 0 1 2 2z"/>'});

/* ---------- state ---------- */
const HS=()=>{const h=ST.hub=ST.hub||{};h.tq=h.tq||{};h.v=h.v||{};h.e=h.e||{};h.k=h.k||{};h.set=h.set||{};return h};
const CLR=()=>ST.clr=ST.clr||{};const CLO=()=>ST.clo=ST.clo||{};
/* ======================= The map: the JCST Otolaryngology curriculum (August 2021), syllabus in its own order =======================
   Each syllabus topic lists the parts of the app that teach it: r: anatomy region, c: clinical article or lesson, o: operation chapter.
   cc: the curriculum's critical conditions (appendix 3) the topic covers. */
const OPN={1:"Office-based laryngeal procedures",2:"Phonomicrosurgery for benign vocal fold lesions",3:"Recurrent respiratory papillomatosis",4:"Vocal fold injection via microlaryngoscopy",5:"Medialisation laryngoplasty and arytenoid adduction",6:"Medialisation laryngoplasty",9:"Bilateral vocal fold immobility",11:"Transoral laser microsurgery for laryngeal cancer",12:"Horizontal partial laryngectomy",13:"Vertical partial laryngectomy",14:"Supracricoid partial laryngectomy",15:"Supraglottic transoral robotic surgery",16:"Total laryngectomy",17:"Total laryngopharyngectomy",18:"Bronchoscopy",19:"Open tracheostomy",20:"Percutaneous tracheostomy",23:"Tracheocutaneous fistula and depressed scar",25:"Voice restoration after laryngectomy",27:"Excision and reconstruction of lip cancer",28:"Partial glossectomy",29:"Total glossectomy",30:"Excision of floor of mouth cancer",33:"Transoral excision of oropharyngeal cancer",35:"Transoral robotic surgery of the tongue base and pharynx",36:"Transoral robotic surgery, base of tongue",40:"Pharyngectomy",41:"Endoscopic nasopharyngectomy",45:"Oesophagoscopy and hypopharyngoscopy",46:"Upper oesophageal sphincter dysfunction",47:"Penetrating injury of the hypopharynx and cervical oesophagus",49:"Reconstruction of hypopharyngeal defects",52:"Drug-induced sleep endoscopy",53:"Uvulopalatopharyngoplasty",56:"Hypoglossal nerve stimulation",57:"Hyoid suspension",59:"Maxillomandibular advancement",60:"Fine-needle aspiration of a head and neck mass",61:"The unknown primary",63:"Superselective neck dissection",64:"Selective neck dissection",65:"Modified radical neck dissection",66:"Radical neck dissection",67:"Central compartment neck dissection",72:"Parapharyngeal neural tumours",73:"Excision of carotid body tumour",75:"Soft tissue and vascular injuries of the neck",76:"Deep neck abscess",78:"Open thyroidectomy",80:"Robotic-assisted thyroidectomy",81:"Retrosternal goitre",82:"Invasive thyroid cancer",84:"Parathyroidectomy",85:"Parathyroidectomy for secondary hyperparathyroidism",88:"Salivary endoscopy",89:"Ranula",91:"Excision of the submandibular gland",92:"Superficial parotidectomy",93:"Deep lobe parotidectomy",95:"Septoplasty",96:"Nasal septal perforation repair",97:"Surgery of the turbinates",98:"Sphenopalatine artery ligation",99:"Ethmoid artery ligation",100:"Surgery for hereditary haemorrhagic telangiectasia",102:"Balloon sinus dilation",103:"Antral lavage, middle meatal antrostomy and antrochoanal polyp",104:"Caldwell-Luc operation",105:"Oroantral fistula repair",106:"Medial maxillectomy",107:"Complete maxillectomy",108:"Endoscopic ethmoidectomy",109:"External ethmoidectomy",110:"Endoscopic sphenoidotomy",111:"Frontal sinus trephination",112:"Endoscopic frontal sinus surgery",113:"Draf III (endoscopic modified Lothrop)",114:"Osteoplastic frontal sinus obliteration",115:"Frontal sinus cranialisation",116:"Endoscopic repair of CSF leaks",117:"Endonasal approach to the sella",118:"Transcranial and endonasal anterior skull base approaches",119:"Endoscopic transpterygoid approaches",121:"Approaches to the infratemporal fossa",122:"Juvenile angiofibroma",124:"Reconstruction after skull base surgery",125:"Office procedures in otology",126:"Foreign bodies of the ear canal",127:"Exostoses and osteomas of the ear canal",129:"Myringotomy, grommets and balloon dilation",131:"Myringoplasty and tympanoplasty",132:"Ossicular chain reconstruction",133:"Stapes surgery",134:"Mastoid surgery",135:"Bone-anchored hearing devices",136:"Implantable middle ear devices",137:"Cochlear implantation",138:"Facial nerve decompression",139:"Tumours of the facial nerve",140:"Acoustic neuroma surgery",141:"Temporal bone resection",142:"Glomus tumours",145:"Temporal bone trauma",146:"Surgery for vertigo",147:"Superior semicircular canal dehiscence",148:"Stereotactic radiosurgery",149:"Dacryocystorhinostomy",150:"Optic nerve decompression",151:"Orbital decompression",152:"Orbital abscess",153:"Lateral canthotomy",155:"Rhinoplasty and nasal valve surgery",161:"Excision of head and neck skin cancer",162:"Microvascular reconstruction",163:"Nasal reconstruction",165:"Paramedian forehead flap",170:"Pectoralis major flap",171:"Cervicofacial transposition flaps",173:"Skin grafting",178:"Nerve grafting",179:"Eyelid reanimation",180:"Facial reanimation",181:"Marginal mandibulectomy",182:"Segmental mandibulectomy",183:"Mandibular osteotomy approaches",185:"Mandibular fractures",186:"Orbital and midface fractures",187:"Orbital fractures",189:"Choanal atresia and pyriform aperture stenosis",190:"Midline nasal masses",191:"Adenoidectomy",192:"Tonsillectomy",193:"Laryngomalacia",194:"Subglottic stenosis",195:"Laryngeal cleft repair and laryngotracheal separation",197:"EXIT procedure",198:"Paediatric airway endoscopy and foreign bodies",199:"Tracheal stenosis",200:"Thyroglossal duct cyst",201:"Branchial cleft cysts and sinuses",204:"Congenital middle ear malformations",205:"Paediatric cochlear implantation",206:"Cleft palate and velopharyngeal dysfunction",207:"Microtia",208:"Ear canal atresia and stenosis",209:"Otoplasty"};
const CRIT=["Adult airway obstruction","Paediatric airway obstruction","Foreign body and chemical injury of the upper aerodigestive tract, including batteries","Acute infections of the upper aerodigestive tract, including tonsillitis and supraglottitis","Deep neck space abscess and necrotising fasciitis","Tonsillar and other major upper aerodigestive tract haemorrhage","Blunt and penetrating trauma to the neck","Epistaxis, including sphenopalatine artery ligation","Complications of acute and chronic sinusitis, including orbital cellulitis","Complications of ear sepsis, including acute mastoiditis and necrotising otitis externa","Acute balance disorder, including vestibulopathy; brainstem stroke and multiple sclerosis","Sudden onset sensorineural hearing loss"];
const INDEX=[["Mastoid operations","10 as main surgeon",["o:134"]],["Major neck operations","10 as main surgeon",["o:64","o:65","o:66","o:78","o:92"]],["Tracheostomies","10 as main surgeon",["o:19","o:20"]],["Paediatric endoscopies, including flexible","10 as main surgeon",["o:198","o:194","o:3"]],["Septorhinoplasties","10 as main surgeon",["o:155","o:95"]],["Functional endoscopic sinus surgery","10 as only scrubbed surgeon",["o:108","o:110","o:112","o:113"]],["Removal of foreign bodies from the airway, including nasal foreign bodies and fish bones","10 as main surgeon",["o:198","c:nfb","c:fbfood"]]];
const SYL=[
 ["Paediatric otolaryngology",[
  ["Foreign bodies in the ear canal and UADT",[3],"r:extear c:canal c:nfb c:fb c:fbfood c:anaes c:stridor o:126 o:198 o:45"],
  ["Trauma to the ear, upper aerodigestive tract and neck",[7],"c:pinna c:septum c:tmperf c:facefx c:lxtrauma c:earminor c:epistaxis c:stridor o:19 o:75 o:186 o:47"],
  ["Epistaxis in a child",[8],"r:nose c:epistaxis c:juv o:98 o:122"],
  ["Rhinosinusitis; orbital and intracranial complications",[9],"r:sinus r:orbit c:abs c:im_orb c:im_sin o:108 o:152 o:109 o:111 o:115"],
  ["Airway pathology in childhood",[2,4],"r:larynx c:stridor c:croup c:lxcong c:anaes c:fona c:trach o:198 o:195 o:19 o:194 o:3 o:197 o:193"],
  ["The drooling child",[],"r:salivary c:salivary c:paeds_vs o:91 c:mouthminor"],
  ["Acute tonsillitis, diseases of the adenoids and their complications",[4,6],"r:pharynx c:pharanat c:ap_sore c:tonsil c:adenoid c:pharyngitis c:mouthminor c:osa o:192 o:191"],
  ["ENT-related syndromes and cleft palate",[],"c:syndr c:cleft c:im_paeds o:206"],
  ["Congenital and acquired neck masses",[5],"r:embryo r:neck c:im_paeds c:paeds_neck c:deepneck c:neckmass c:stridor o:200 o:76 o:201 o:197"],
  ["Language delay and dysphonia in childhood",[],"c:paeds_vs c:voice c:deaf c:mouthminor c:om c:audio c:tonguetie o:3"],
  ["Head and neck malignancy in childhood",[],"c:im_paeds c:paeds_ca c:neckmass c:thyroid o:60 o:78"],
  ["Congenital abnormalities of the ear",[],"r:extear c:atresia c:pinna c:rehab c:earminor c:audio o:204 o:207 o:208 o:209 o:135"],
  ["Congenital deafness",[],"r:inner c:audio c:deaf c:rehab c:im_paeds o:129 o:137 o:205 o:135"],
  ["The dizzy child",[11],"c:ap_dizzy c:dizzychild c:vest c:vertigo c:om c:audio o:129"],
  ["Otitis media (acute, chronic and with effusion), its complications, and the external auditory canal",[10],"r:midear r:et c:ap_otorr c:om c:mastoiditis c:csom c:chole c:icc c:oe c:et c:audio c:im_tb c:rehab o:129 o:131 o:134"],
  ["Facial palsy in childhood",[],"r:facial c:facial c:mastoiditis o:134 o:138"],
  ["Rhinitis",[],"c:ap_rhin c:rhinitis c:atrophic o:97"],
  ["Nasal obstruction",[],"c:ap_block c:congnose c:crs c:juv o:108 o:189 o:190"],
  ["Obstructive sleep apnoea",[2],"c:osa c:adenoid o:191 o:192 o:52 o:57 o:59"]]],
 ["Head and neck",[
  ["Adenoid and tonsillar pathology in adults",[4,6],"r:pharynx c:pharanat c:tonsil c:pharyngitis c:mouthminor c:ap_sore o:192"],
  ["Airway obstruction in adults",[1],"r:larynx c:stridor c:anaes c:trach o:19 o:18 c:fona o:194 o:20 o:199 o:9"],
  ["Craniocervical trauma in adults",[7],"r:vessels r:neckbones c:im_trauma c:lxtrauma c:facefx c:tbfx o:19 o:75 o:186 o:153 o:47 o:185 o:187"],
  ["Disorders of swallowing",[3],"c:ap_dysph c:ap_globus c:pouch c:oesoph c:fbfood c:aspir o:45 o:46"],
  ["Cervical sepsis",[5],"r:neck c:im_spaces c:deepneck o:76"],
  ["Congenital abnormalities of the head and neck in adults",[],"r:embryo c:paeds_neck c:cleft c:pouch c:im_paeds o:200 o:201"],
  ["Cervical lymphadenopathy in adults",[],"c:im_nodes c:neckmass c:hivent o:60 o:64 o:65 o:66"],
  ["Head and neck malignancy of the upper aerodigestive tract, excluding the oral cavity",[1],"c:im_ca c:hncprinc c:npc c:tonsil_ca c:hypoca c:lxca c:hnrt c:im_post c:hnrecon o:45 o:16 o:12 o:14 o:15 o:36 o:40 o:162 o:170 o:11 o:13 o:17 o:25 o:33 o:35 o:41 o:49 o:61"],
  ["Investigation and management of the neck lump",[],"c:im_test c:im_desc c:neckmass c:vascneck o:60 o:64 o:73 o:61 o:63 o:72"],
  ["Neoplastic salivary gland disease",[],"r:salivary c:im_glands c:saltum c:ap_saliv o:92 o:93 o:91"],
  ["Non-neoplastic salivary gland disease",[],"c:ap_saliv c:salivary c:mouthminor c:im_glands o:88 o:91 o:89"],
  ["Thyroid and parathyroid disease",[],"r:thyroid c:thyroid c:para c:im_glands c:im_test c:vfp o:78 o:80 o:67 o:84 o:81 o:82 o:85 o:60"],
  ["Oral pathology",[],"r:oral r:mandible c:im_oral c:oralanat c:ap_ulcer c:oraldis c:oralbenign c:oral_ca c:jaw o:28 o:29 o:30 o:182 o:183 c:mouthminor o:27 o:89 o:181"],
  ["Sleep-related breathing disorders",[],"c:osa o:53 o:56 o:97 o:95 o:52 o:57 o:59"],
  ["Laryngology and voice disorders",[],"c:lxanat c:im_lx c:ap_hoarse c:benign c:vfp c:laryngitis c:voice c:laser c:lxcong c:lxca c:airwaysten c:neurolx o:1 o:2 o:4 o:5 o:3 o:6 o:9"],
  ["Tracheostomy care (adult)",[1],"c:trach o:19 o:23 o:20"]]],
 ["Otology",[
  ["Non-infective, acquired lesions of the pinna and external ear",[],"r:extear c:pinna c:extca c:ko c:canal c:earminor c:oe o:125 o:126 o:127"],
  ["Infective conditions of the pinna and external ear canal",[10],"c:oe c:perich c:myring c:earminor"],
  ["Trauma",[],"r:temporal c:im_tb c:tmperf c:tbfx c:pinna c:audio c:vest o:131 o:138 o:145"],
  ["Acute otitis media and sequelae",[10],"r:midear c:otalgia c:om c:mastoiditis c:icc c:petrous c:fistula o:129 o:134"],
  ["Chronic suppurative otitis media and sequelae",[10],"c:ap_otorr c:csom c:chole c:tbom c:eponym c:earsurg c:audio c:im_tb o:131 o:132 o:134"],
  ["Adult hearing loss",[12],"r:inner c:hl c:audio c:ap_full c:otosc c:sensori c:ssnhl c:rehab c:deaf c:im_iac o:133 o:137 o:135 o:136 o:132 o:131 o:140"],
  ["Tinnitus",[],"c:tinnitus c:audio"],
  ["Facial palsy",[],"r:facial c:ap_face c:facial c:hnrecon o:138 o:180 o:139 o:178 o:179 o:134"],
  ["Disorders of balance",[11],"c:ap_dizzy c:vest c:vertigo c:meniere c:scd c:fistula o:146 o:147"],
  ["Lateral skull base tumours",[],"c:im_mri c:im_iac c:vs c:tumear c:vascneck o:140 o:141 o:142 o:139 o:148"]]],
 ["Rhinology",[
  ["Epistaxis",[8],"r:nose c:epistaxis c:hht c:fona c:sinussurg o:98 o:99 o:100"],
  ["Nasal trauma and deformity",[],"c:facefx c:septum c:extnose c:ap_block c:epistaxis o:95 o:155 o:96 o:186 o:187"],
  ["Acute and chronic rhinosinusitis",[9],"r:sinus c:im_ct c:im_sin c:abs c:crs c:afs c:sinussurg o:103 o:108 o:110 o:112 o:102 o:104 o:105 o:109 o:111 o:113 o:114"],
  ["Nose and sinus inflammation, including allergy",[],"c:ap_pnd c:ap_crust c:rhinitis c:atrophic c:gpa c:sinussurg o:97 o:108 o:103 o:104"],
  ["Congenital abnormalities of the nose and sinuses",[],"c:congnose c:syndr o:189 o:190"],
  ["Facial pain",[],"r:trigeminal c:ap_pain"],
  ["Pituitary disease",[],"r:sinus c:pituitary c:skullbase o:110 o:117 o:124"],
  ["Disorders of olfaction",[],"c:ap_smell c:nphys"]]],
 ["Advanced rhinology",[
  ["Sinonasal neoplasms, including anterior skull base tumours",[],"c:sinus_ca c:juv c:hncprinc o:106 o:107 o:122 o:118 o:113"],
  ["CSF leaks and skull base defects",[],"r:skullbones c:im_skb c:csf o:124 o:116"],
  ["Extended endonasal skull base procedures",[],"r:itf c:skullbase c:im_skb o:117 o:119 o:121 o:118 o:106 o:116"],
  ["Orbital disorders",[9],"r:orbit c:im_orb c:orbit o:151 o:150 o:152 o:153"],
  ["Surgical management of epiphora",[],"c:ap_epiph o:149"]]],
 ["Facial plastics",[
  ["Septorhinoplasty",[],"c:extnose c:facplast o:95 o:155"],
  ["Congenital abnormalities of the face",[],"c:cleft c:syndr o:206 o:209 o:207"],
  ["Cosmetic surgery",[],"c:facplast c:hnrecon"],
  ["Skin cancer",[],"c:skinca o:171 o:165 o:161 o:173 o:27 o:163"],
  ["Reconstruction",[],"c:hnrecon o:165 o:171 o:170 o:162 o:173 o:180 o:163 o:181 o:178 o:179 o:49"]]]];
const MIN={a:3,l:18,c:14,o:20};
const THR=()=>ST.thr=ST.thr||{};
function stopOf(code){const [k,id]=code.split(":"),q=QT(),r=CLR();
 if(k==="r"){const R=typeof RMAP!=="undefined"&&RMAP[id];if(!R)return null;const n=R.sections.length,d=R.sections.filter(s=>ST.read[s.id]).length;
   return {id:code,k:"Anatomy",t:R.name,go:"region:"+id,done:n&&d===n,part:n?d/n:0,min:Math.max(0,n-d)*MIN.a,tot:n*MIN.a}}
 if(k==="c"){if(!q[id])return null;const im=q[id][0]==="imgl",ap=q[id][0]==="appr",m=im?MIN.l:MIN.c;
   return {id:code,k:im?"Imaging":ap?"Approach":"Clinical",t:q[id][1],go:"cl:t-"+id,done:!!r[id],part:r[id]?1:0,min:r[id]?0:m,tot:m}}
 if(k==="o"){if(!OPN[id])return null;const d=!!THR()[id];return {id:code,k:"Operation",t:OPN[id],go:"th:op-"+id,done:d,part:d?1:0,min:d?0:MIN.o,tot:MIN.o}}
 return null}
function mapStops(){const seen=new Set();
 return SYL.map(([t,tops])=>{const tp=tops.map(([tt,cc,codes])=>{const st=codes.split(" ").map(stopOf).filter(Boolean);
    const fresh=st.filter(s=>!seen.has(s.id));fresh.forEach(s=>seen.add(s.id));return {t:tt,cc,st,fresh}});
  return {t,tp,st:tp.flatMap(x=>x.fresh),all:tp.flatMap(x=>x.st)}})}
function mapSum(){const ch=mapStops(),all=ch.flatMap(c=>c.st),done=all.filter(s=>s.done).length,tot=all.reduce((a,s)=>a+s.tot,0),left=all.reduce((a,s)=>a+s.min,0);
 let next=null,ci=-1,ti=-1;ch.some((c,i)=>c.tp.some((x,j)=>{const s=x.st.find(s=>!s.done);if(s){next=s;ci=i;ti=j;return true}}));
 return {ch,all,done,pct:tot?Math.round(100*(tot-left)/tot):0,left,next,ci,ti}}
const hrs=m=>m<60?m+" min":Math.round(m/60)+" h";
const stopBtn=(s,M)=>`<button class="mps${s.done?" done":""}${M.next&&s.id===M.next.id?" here":""}" data-go="${E(s.go)}"><i></i><span><b>${E(s.t)}</b><small>${E(s.k)}${s.done?"":s.part&&s.part<1?` · ${Math.round(100*s.part)}% read`:` · ${s.tot} min`}</small></span></button>`;
function vMap(){const M=mapSum(),nt=M.ch.reduce((a,c)=>a+c.tp.length,0);
 V().innerHTML=`<div class="mmap"><header class="mhead"><span class="eyebrow">The map</span><h1>The curriculum</h1><p class="msub">The ${nt} topics of the JCST Otolaryngology syllabus (2021), in its own order, each with the parts of the app that teach it. ${M.all.length} stops in all.</p></header>
 ${M.next?`<button class="mhero" data-go="${E(M.next.go)}"><span class="eyebrow">Next stop · ${E(M.ch[M.ci].tp[M.ti].t)}</span><strong>${E(M.next.t)}</strong><span class="mhs">${E(M.next.k)} · about ${hrs(M.next.min||M.next.tot)}</span>
   <span class="mapmeter"><b>${M.pct}<i>%</i></b><small>${M.done} of ${M.all.length} stops · about ${hrs(M.left)} left</small></span><span class="mhbar"><i style="width:${M.pct}%"></i></span></button>`
  :`<div class="mhero"><span class="eyebrow">Complete</span><strong>You have covered the whole syllabus.</strong><span class="mhs">Keep it fresh with cards, questions and the surgical ladder.</span></div>`}
 ${planCard(M,"map")}
 <ol class="mroute">${M.ch.map((c,i)=>{const d=c.st.filter(s=>s.done).length,n=c.st.length,state=d===n?"done":i===M.ci?"now":i<M.ci?"part":"todo";
   const left=c.st.reduce((a,s)=>a+s.min,0);
   return `<li class="mpst ${state}"><span class="mpdot">${state==="done"?ic("check",14):i+1}</span>${fold("map2-"+i,E(c.t),d===n?"Complete":`${c.tp.length} topics · ${d}/${n} · ${hrs(left)}`,
    c.tp.map((x,j)=>{const xd=x.st.filter(s=>s.done).length,gi=M.ch.slice(0,i).reduce((a,c)=>a+c.tp.length,0)+j;return `<div class="mtop${xd===x.st.length?" done":""}"><button class="mtoph" data-go="ctopic:${gi}"><b>${E(x.t)}</b><small>${xd}/${x.st.length}${x.cc.length?` · <span class="mcrit" title="Critical condition">Critical</span>`:""}${curCount(gi,2)?` · <span class="mrev">${curCount(gi,2)} to revise</span>`:""}</small>${ic("chev",14)}</button><div class="mline">${x.st.map(s=>stopBtn(s,M)).join("")}</div></div>`}).join(""),{open:i===M.ci})}</li>`}).join("")}
  <li class="mpst ${CRIT.every((_,k)=>critDone(M,k+1))?"done":"todo"}"><span class="mpdot">!</span>${fold("map2-crit","Critical conditions",`${CRIT.filter((_,k)=>critDone(M,k+1)).length}/${CRIT.length} covered`,
    `<p class="mchsub">The twelve conditions the curriculum requires you to manage safely by certification. Each is complete when every stop of its topics is done.</p><div class="mline">${CRIT.map((t,k)=>{const tps=M.ch.flatMap(c=>c.tp).filter(x=>x.cc.includes(k+1)),dn=critDone(M,k+1);
      return `<div class="mcritrow${dn?" done":""}"><b>${k+1}. ${E(t)}</b><small>${tps.map(x=>E(x.t)).join(" · ")}</small></div>`}).join("")}</div>`)}</li>
  <li class="mpst ${INDEX.every(x=>x[2].every(c=>(stopOf(c)||{}).done))?"done":"todo"}"><span class="mpdot">${ic("ops",14)}</span>${fold("map2-idx","Index procedures","Logbook targets",
    `<p class="mchsub">The seven procedure groups with indicative logbook numbers for certification. Read the chapters, then log your cases in Surgical.</p>${INDEX.map(([t,n,codes])=>`<div class="mtop"><div class="mtoph"><b>${E(t)}</b><small>${E(n)}</small></div><div class="mline">${codes.map(stopOf).filter(Boolean).map(s=>stopBtn(s,M)).join("")}</div></div>`).join("")}`)}</li></ol>
 <p class="mono csrc">Structure from the Joint Committee on Surgical Training, Otolaryngology Curriculum, August 2021 (syllabus, appendix 2; critical conditions, appendix 3; index procedures, appendix 4). A stop that serves several topics is counted once. Times are rough: about ${MIN.a} min per anatomy section, ${MIN.c} min per article, ${MIN.l} min per imaging lesson and ${MIN.o} min per operation chapter.</p></div>`}
/* ======================= one curriculum topic, laid out as the syllabus lays it out =======================
   Data: hub/curr.js (tools/build_curriculum.js), loaded the first time a topic opens. */
const CT={tab:0,obj:false};
const CTOP=()=>SYL.flatMap((c,ci)=>c[1].map(t=>({ch:c[0],t:t[0],cc:t[1],codes:t[2],ci})));
const CTKIND={Anatomy:"an",Clinical:"cl",Approach:"cl",Imaging:"im",Scans:"im","Normal scans":"im",Drug:"dr",Operation:"op","Surgical basics":"op"};
function ctLevels(x,cols){if(!x.lv)return "";const C=cols.slice(0,x.lv.length);
 return `<div class="ct-lv" role="list">${x.lv.map((v,i)=>v?`<span role="listitem" class="${i===1?"me":""}"><small>${E(C[i]||"")}</small>${E(v)}</span>`:"").join("")}</div>`}
/* how well the user knows each syllabus line: ST.cur[topic][part+line] = 1 confident, 2 to revise (synced) */
const CUR=()=>isObj(ST.cur)?ST.cur:(ST.cur={});
const curOf=(ti,key)=>(CUR()[ti]||{})[key]||0;
function curSet(ti,key,v){const C=CUR(),T=isObj(C[ti])?C[ti]:(C[ti]={});if(T[key]===v)delete T[key];else T[key]=v;if(!Object.keys(T).length)delete C[ti];save()}
const curCount=(ti,v)=>Object.values(CUR()[ti]||{}).filter(x=>x===v).length;
const curAll=v=>Object.keys(CUR()).reduce((a,ti)=>a+curCount(ti,v),0);
function ctLine(x,i,cols,key,r){
 if(x.h)return `<li class="ct-h">${E(x.h)}</li>`;
 const n=(x.l||[]).length,open=CT.open===i;
 const meta=x.m==="-"?"Not in the app yet":x.m==="="?"Learnt on the job":(n?n+(n>1?" places":" place")+" in the app":"")+(x.m==="~"?" · covered in part":"");
 const lvs=x.lv?(x.lv[1]?` · P3 level ${x.lv[1]}`:` · ${cols[0]} level ${x.lv[0]}`):"";
 return `<li class="ct-ln ${x.m==="-"?"gap":x.m==="="?"job":x.m==="~"?"part":"ok"}"><button class="ct-q" data-ctl="${i}" aria-expanded="${open}"><i aria-hidden="true"></i><span><b>${E(x.x)}</b><small>${r?`<em class="ct-tag ${r===1?"ok":"rev"}">${r===1?"Confident":"To revise"}</em> · `:""}${E(meta)}${E(lvs)}</small></span>${ic("chev",16)}</button>
  ${open?`<div class="ct-a">${ctLevels(x,cols)}<div class="ct-rate" role="group" aria-label="How well do you know this line?"><button data-ctr="${key}:1" aria-pressed="${r===1}">${ic("check",16)}Confident</button><button data-ctr="${key}:2" aria-pressed="${r===2}">${ic("flag",16)}To revise</button></div>${n?`<div class="ct-links">${x.l.map(l=>`<button class="ct-link ${CTKIND[l.k]||"cl"}" data-go="${E(l.go)}"${l.sec?` data-sec="${E(l.sec)}"`:""}><small>${E(l.k)}</small>${E(l.t)}</button>`).join("")}</div>`:`<p class="ct-none">${x.m==="="?"A hands-on skill: learnt in clinic and theatre rather than from a page.":"Nothing in the app teaches this line yet."}</p>`}</div>`:""}</li>`}
function vCTopic(arg){const v=V();const T=CTOP(),i=Math.max(0,Math.min(T.length-1,parseInt(arg,10)||0)),tp=T[i];
 if(!window.CURR){v.innerHTML=`<div class="ct"><p class="mnote">Opening the topic…</p></div>`;lj("hub/curr.js",()=>window.CURR).then(()=>{if(cur==="ctopic:"+arg)vCTopic(arg)}).catch(()=>{if(cur==="ctopic:"+arg)v.innerHTML=`<div class="ct"><p class="mnote">The topic could not load. Check your connection and try again.</p></div>`});return}
 const D=window.CURR[i];if(CT.i!==i){CT.i=i;CT.tab=0;CT.open=-1;CT.obj=false}
 const chT=T.filter(x=>x.ci===tp.ci),k=chT.indexOf(tp);
 const parts=[["Knowledge",D.k],["Clinical skills",D.c],["Technical",D.s]];
 const lines=a=>a.filter(x=>x.x),linked=a=>lines(a).filter(x=>(x.l||[]).length||x.m==="=").length;
 const all=parts.flatMap(p=>lines(p[1])),gaps=all.filter(x=>x.m==="-").length;
 const st=tp.codes.split(" ").map(stopOf).filter(Boolean),sd=st.filter(s=>s.done).length;
 const P=parts[CT.tab];
 const note=CT.tab===2?"The level the curriculum expects by the end of each phase and in each special interest; phase 3 is highlighted.":"Level 4 by the end of phase 2, unless a level is shown. Tap a line to see where the app teaches it.";
 const tests=QUIZ.filter(q=>q.tp&&st.some(s=>s.go==="cl:t-"+q.tp)).length;
 const cases=st.filter(x=>x.k!=="Anatomy"&&/^cl:t-/.test(x.go)).map(x=>{const id=x.go.slice(5),K=KB(id),n=K?K[0]:((QB[id]||{}).k||[]).length;if(!n)return "";
  const h=K?`data-go="hub:kt-${id}"`:`data-hgo="case|t:${id}"`;return `<button class="ct-case" ${h}><span class="h-ico">${ic("kase",18)}</span><b>${E(x.t)}</b><small>${n} case${n>1?"s":""}${K?` · ${K[1]} decisions`:""}</small>${ic("chev",16)}</button>`}).filter(Boolean);
 v.innerHTML=`<div class="ct"><div class="ct-top"><button class="back" data-go="map" aria-label="Back to the curriculum">${ic("back",20)}</button><span class="ct-crumb">The curriculum</span>
  <span class="ct-nav"><button data-go="ctopic:${i-1}" aria-label="Previous topic"${i?"":" disabled"}>${ic("back",18)}</button><small>${k+1} / ${chT.length}</small><button data-go="ctopic:${i+1}" aria-label="Next topic"${i<T.length-1?"":" disabled"}>${ic("chev",18)}</button></span></div>
 <header class="ct-head"><span class="eyebrow">${E(tp.ch)}</span><h1>${E(tp.t)}</h1>
  <div class="ct-tags">${tp.cc.map(c=>`<span class="crit">Critical · ${E(CRIT[c-1])}</span>`).join("")}<span>${all.length-gaps} of ${all.length} lines in the app</span>${curCount(i,1)?`<span class="ok">${curCount(i,1)} confident</span>`:""}${curCount(i,2)?`<button class="rev" data-go="ctrev">${curCount(i,2)} to revise</button>`:""}</div></header>
 <button class="ct-obj${CT.obj?" open":""}" data-ctobj aria-expanded="${CT.obj}"><span>${E(D.obj)}</span><small>${CT.obj?"Show less":"Read the objective"}</small></button>
 <div class="h-tabs ct-tabs" role="tablist">${parts.map((p,j)=>`<button role="tab" aria-selected="${j===CT.tab}" data-cttab="${j}">${p[0]}<small>${linked(p[1])}/${lines(p[1]).length}</small></button>`).join("")}</div>
 <p class="ct-note">${note}</p>
 <ol class="ct-list">${P[1].map((x,j)=>{const key="kcs"[CT.tab]+j;return ctLine(x,j,D.cols,key,curOf(i,key))}).join("")}</ol>
 ${cases.length?`<section class="ct-cases"><h2 class="ct-sub">Clinical cases</h2><p class="ct-note">Patients from the topic's articles, played decision by decision.</p>${cases.join("")}</section>`:""}
 <p class="mono csrc">Joint Committee on Surgical Training, Otolaryngology Curriculum, August 2021, appendix 2, page ${D.p}. Levels: 1 has observed · 2 can do with assistance · 3 can do the whole but may need assistance · 4 competent without assistance, including complications.</p>
 <div class="ct-bar"><span class="ct-prog"><b>${sd} of ${st.length} stops done</b><i><em style="width:${st.length?Math.round(100*sd/st.length):0}%"></em></i></span>${tests?`<button class="ct-test" data-cttest="${i}">Test this topic<small>${Math.min(10,tests)} of ${tests} questions</small></button>`:`<button class="ct-test" data-go="study">Practise<small>Study hub</small></button>`}</div></div>`}
document.addEventListener("click",e=>{const T=s=>e.target.closest(s);let b;
 if(b=T("[data-cttab]")){CT.tab=+b.dataset.cttab;CT.open=-1;vCTopic(String(CT.i));return}
 if(b=T("[data-ctl]")){const j=+b.dataset.ctl;CT.open=CT.open===j?-1:j;const y=b.getBoundingClientRect().top;vCTopic(String(CT.i));const nb=document.querySelector(`[data-ctl="${j}"]`);if(nb)window.scrollBy(0,nb.getBoundingClientRect().top-y);return}
 if(b=T("[data-ctr]")){const [key,v]=b.dataset.ctr.split(":");curSet(String(CT.i),key,+v);vCTopic(String(CT.i));return}
 if(b=T("[data-ctgo]")){const [ti,tab,j]=b.dataset.ctgo.split(":").map(Number);CT.i=ti;CT.tab=tab;CT.open=j;CT.obj=false;go("ctopic:"+ti);return}
 if(b=T("[data-xpedit]")){XP.edit=!XP.edit;rerender();return}
 if(b=T("[data-xpdel]")){delete ST.plan;XP.edit=false;save();rerender();return}
 if(b=T("[data-xpsave]")){const f=document.getElementById("xpdate"),v=f&&f.value;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(v||"")||v<=today()){toast("Choose a date after today.");return}
  ST.plan={exam:v};XP.edit=false;save();rerender();return}
 if(b=T("[data-cttest]")){const tp=CTOP()[+b.dataset.cttest];const ids=tp.codes.split(" ").filter(c=>c.startsWith("c:")).map(c=>c.slice(2));startRun(QUIZ.filter(q=>ids.includes(q.tp)),tp.t,{n:10});return}});
EXTRA.ctopic=vCTopic;
function vCtRev(){const v=V();
 if(!window.CURR){v.innerHTML=`<div class="ct"><p class="mnote">Opening…</p></div>`;lj("hub/curr.js",()=>window.CURR).then(()=>{if(cur==="ctrev")vCtRev()});return}
 const T=CTOP(),C=CUR(),parts=["k","c","s"],names=["Knowledge","Clinical skills","Technical"];
 const groups=Object.keys(C).map(Number).filter(ti=>window.CURR[ti]).sort((a,b)=>a-b).map(ti=>{const D=window.CURR[ti],arr=[D.k,D.c,D.s];
  const L=Object.entries(C[ti]).filter(([,v])=>v===2).map(([k])=>({p:parts.indexOf(k[0]),j:+k.slice(1)})).filter(x=>x.p>=0&&arr[x.p][x.j]&&arr[x.p][x.j].x).sort((a,b)=>a.p-b.p||a.j-b.j);
  return L.length?`<section class="ctr-g"><button class="ctr-h" data-go="ctopic:${ti}"><small>${E(T[ti].ch)}</small><b>${E(T[ti].t)}</b>${ic("chev",16)}</button>
   ${L.map(x=>`<button class="ctr-l" data-ctgo="${ti}:${x.p}:${x.j}"><small>${names[x.p]}</small>${E(arr[x.p][x.j].x)}</button>`).join("")}</section>`:""}).filter(Boolean);
 v.innerHTML=`<div class="ct"><div class="ct-top"><button class="back" data-go="map" aria-label="Back to the curriculum">${ic("back",20)}</button><span class="ct-crumb">The curriculum</span></div>
 <header class="ct-head"><span class="eyebrow">Your marks</span><h1>Lines to revise</h1><p class="ct-note">Every syllabus line you marked "To revise", by topic. Tap a line to open it; mark it Confident when it is.</p></header>
 ${groups.length?groups.join(""):`<p class="ct-none">Nothing marked yet. Open a topic, tap a line and choose To revise.</p>`}</div>`}
EXTRA.ctrev=vCtRev;
/* ---------- the exam plan: ST.plan = {exam:"YYYY-MM-DD", day:{d, ids}} (synced). What is left is spread over the days
   to the exam, keeping the last week (a quarter of the time if less than four weeks remain) for revision. Each
   day's stops are fixed when the day starts, so they can be ticked off; a missed day spreads over the days left. */
const XP={edit:false};
const rerender=()=>{const y=window.scrollY,[b,a]=cur.split(":");if(EXTRA[b])EXTRA[b](a);else if(b==="home")vToday();window.scrollTo(0,y)};
const dayN=(a,b)=>Math.round((new Date(b+"T12:00")-new Date(a+"T12:00"))/864e5);
function planInfo(M){const P=ST.plan;if(!isObj(P)||!/^\d{4}-\d{2}-\d{2}$/.test(P.exam||""))return null;
 const t=today(),days=dayN(t,P.exam);if(days<0)return {P,past:true,days};
 const rev=days>28?7:Math.floor(days/4),study=days-rev,learn=study>0&&!!M.next,per=learn?Math.max(10,Math.ceil(M.left/study)):0;
 let ids=isObj(P.day)&&P.day.d===t&&Array.isArray(P.day.ids)?P.day.ids:null;
 if(learn&&!ids){ids=[];let m=0;for(const s of M.all){if(s.done)continue;ids.push(s.id);m+=s.min||s.tot;if(m>=per||ids.length>=8)break}
  P.day={d:t,ids};save()}
 const st=learn?(ids||[]).map(id=>M.all.find(s=>s.id===id)).filter(Boolean):[];
 return {P,days,rev,study,learn,per,st}}
const fmtLong=d=>new Date(d+"T12:00").toLocaleDateString(undefined,{day:"numeric",month:"long",year:"numeric"});
function planForm(P){return `<div class="eplan-form"><label for="xpdate">Exam date</label><input id="xpdate" type="date" min="${today()}" value="${P&&P.exam?E(P.exam):""}"><button class="eplan-save" data-xpsave>Save</button>${P?`<button class="eplan-link" data-xpdel>Remove the plan</button>`:""}</div>`}
function planCard(M,where){const I=planInfo(M),rv=curAll(2);
 if(!I){if(where==="today")return "";return `<section class="eplan"><div class="eplan-h"><span class="eplan-ico">${ic("cal",18)}</span><span><b>Plan to an exam</b><small>Set the date and each day shows what to cover.</small></span></div>${XP.edit?planForm(null):`<button class="eplan-go" data-xpedit>Set an exam date</button>`}</section>`}
 const head=`<div class="eplan-h"><span class="eplan-ico">${ic("cal",18)}</span><span><small class="eyebrow">Exam plan · ${E(fmtLong(I.P.exam))}</small><b>${I.past?"The exam date has passed":I.days===0?"Exam day. Good luck.":`${I.days} day${I.days>1?"s":""} to go`}</b></span>${where==="map"?`<button class="eplan-link" data-xpedit>${XP.edit?"Close":"Change"}</button>`:""}</div>`;
 if(XP.edit&&where==="map")return `<section class="eplan">${head}${planForm(I.P)}</section>`;
 if(I.past||I.days===0)return `<section class="eplan">${head}${where==="map"?`<button class="eplan-go" data-xpedit>Set a new date</button>`:""}</section>`;
 const revBtn=rv?`<button class="eplan-row" data-go="ctrev">${ic("flag",16)}<span>${rv} line${rv>1?"s":""} to revise</span>${ic("chev",14)}</button>`:"";
 if(I.learn){const dn=I.st.filter(s=>s.done).length;
  return `<section class="eplan">${head}<p class="eplan-sub">Today: ${I.st.length} stop${I.st.length>1?"s":""}${dn?`, ${dn} done`:""} · about ${hrs(I.per)} a day until ${I.rev?`the revision ${I.rev===7?"week":"days"}`:"the exam"}</p>
   <div class="mline eplan-st">${I.st.map(s=>stopBtn(s,M)).join("")}</div>${dn===I.st.length?`<p class="eplan-done">${ic("check",16)}Today's stops are done.</p>`:""}${revBtn}</section>`}
 const W=weak(3);
 return `<section class="eplan">${head}<p class="eplan-sub">${M.next?"Revision time: the plan has moved to going over what you marked and your weakest areas.":"Every stop is done. Go over what you marked and your weakest areas."}</p>
  ${revBtn}${W.map(w=>`<button class="eplan-row" data-hplan="weak:${E(w.k)}">${ic("quiz",16)}<span>10 questions: ${E(kname(w.k))} <small>${w.pct}%</small></span>${ic("chev",14)}</button>`).join("")}<button class="eplan-row" data-hplan="mix">${ic("quiz",16)}<span>10 mixed questions</span>${ic("chev",14)}</button></section>`}
function critDone(M,k){const tps=M.ch.flatMap(c=>c.tp).filter(x=>x.cc.includes(k));return tps.length&&tps.every(x=>x.st.every(s=>s.done))}
/* an operation chapter counts as read once you reach its end */
window.addEventListener("scroll",()=>{if(typeof cur!=="string"||!/^th:op-\d+$/.test(cur))return;const n=cur.slice(6);if(THR()[n]||!OPN[n])return;
 const de=document.documentElement;if(de.scrollHeight>1.5*innerHeight&&scrollY+innerHeight>=de.scrollHeight*0.9){THR()[n]=Date.now();save()}},{passive:true});
(function(){try{TABOF.map="home"}catch(e){globalThis.logErr?.(e)}})();
const tname=tp=>(QB[tp]&&QB[tp].t)||(QT()[tp]||[])[1]||tp;
const tgroup=tp=>(QB[tp]&&QB[tp].g)||(QT()[tp]||[])[0]||"";
const topics=g=>Object.keys(QT()).filter(id=>!g||QT()[id][0]===g);
const qkey=q=>q.tp?"t:"+q.tp:"r:"+q.r;
const kname=k=>k.startsWith("t:")?tname(k.slice(2)):((RMAP[k.slice(2)]||{}).name||k.slice(2));
function rec(q,ok){const h=HS(),k=qkey(q),a=h.tq[k]=h.tq[k]||[0,0,0];a[1]++;if(ok)a[0]++;a[2]=Date.now();
 if(q.id&&!/-k\d+-\d+$/.test(q.id)){const m=MS();if(ok)delete m.q[q.id];else m.q[q.id]={t:Date.now(),n:((m.q[q.id]||{}).n||0)+1}}}
function weak(n){return Object.entries(HS().tq).filter(([,a])=>a[1]>=3).map(([k,a])=>({k,s:a[0],n:a[1],pct:Math.round(100*a[0]/a[1])})).filter(x=>x.pct<80).sort((x,y)=>x.pct-y.pct||y.n-x.n).slice(0,n)}
const mins=id=>{const i=(window.CLART_IDX||{})[id];return i?Math.max(3,Math.round(i.w/220)):0};
const LJ={};const lj=(src,ok)=>ok()?Promise.resolve():LJ[src]=LJ[src]||new Promise((res,rej)=>{const s=document.createElement("script");s.src=src;s.onload=res;s.onerror=()=>{delete LJ[src];rej()};document.head.appendChild(s)});
const needIdx=()=>lj("clinic/art/index.js",()=>window.CLART_IDX).catch(()=>0);
const needFigs=()=>lj("clinic/art/figs.js",()=>window.CLART_FIGS).catch(()=>0);
window.HUB={rec,tname,qkey,kname,HS};

/* ---------- scopes: all | anat | clin | g:<group> | r:<region> | t:<topic> ---------- */
function inScope(q,s){if(!s||s==="all")return true;const cl=String(q.r||"").startsWith("cl-");if(s==="anat")return !cl;if(s==="clin")return cl;
 const a=s[0],b=s.slice(2);if(a==="g")return q.r==="cl-"+b;if(a==="r")return q.r===b;if(a==="t")return q.tp===b;return true}
function scopeName(s){if(!s||s==="all")return "Everything";if(s==="anat")return "All anatomy";if(s==="clin")return "All clinical";const a=s[0],b=s.slice(2);
 if(a==="g")return GN[b]||b;if(a==="r")return (RMAP[b]||{}).name||b;if(a==="t")return tname(b);return s}
const items=kind=>Object.values(QB).flatMap(B=>(B[kind]||[]).map(x=>({...x,r:"cl-"+B.g})));
const caseQs=()=>items("k").flatMap(c=>c.q);
const set=(m,d)=>{const h=HS().set;h[m]=Object.assign({},d,h[m]||{});return h[m]};
const DEF={mcq:{s:"all",n:10,f:"mix",m:"prac"},viva:{s:"clin",n:5,t:90},essay:{s:"clin",t:15},case:{s:"clin",n:3},pic:{s:"all",n:10}};

/* ---------- small pieces ---------- */
const chip=(on,attr,label,sub)=>`<button type="button" class="h-chip" aria-pressed="${!!on}" ${attr}>${E(label)}${sub!=null?`<small>${E(sub)}</small>`:""}</button>`;
const hrow=(attr,icon,t,s,tag)=>`<button class="h-row" ${attr}><span class="h-ico">${ic(icon,19)}</span><span class="h-rt"><b>${E(t)}</b>${s?`<small>${s}</small>`:""}</span>${tag?`<em class="h-tag">${E(tag)}</em>`:""}${ic("chev",16)}</button>`;
const bar=(label,s,n,attr)=>{const p=n?Math.round(100*s/n):0;return `<button class="h-bar" ${attr||""}><span class="h-bl">${E(label)}</span><span class="h-bt"><i style="width:${p}%" class="${p<50?"lo":p<75?"mid":"hi"}"></i></span><em>${p}%<small>${s}/${n}</small></em></button>`};
const qhead=(i,n)=>`<div class="qhead"><button class="back" data-hend aria-label="End"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button><div class="qbar2"><i style="width:${100*i/Math.max(1,n)}%"></i></div><span class="qcount">${i+1} / ${n}</span></div>`;
const diff=q=>q.d?`<span class="qdiff d-${q.d}">${q.d==="H"?"Hard":"Medium"}</span>`:"";
function ring(p,label,sub,attr){const R=26,C=2*Math.PI*R;p=Math.max(0,Math.min(1,p||0));
 return `<button class="h-ring" ${attr||""}><span class="h-rw"><svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="${R}" fill="none" stroke="var(--soft)" stroke-width="5"/><circle cx="32" cy="32" r="${R}" fill="none" stroke="var(--accent)" stroke-width="5" stroke-linecap="round" transform="rotate(-90 32 32)" stroke-dasharray="${C}" stroke-dashoffset="${C*(1-p)}" class="h-arc" style="--c:${C}"/></svg><span class="h-rv">${Math.round(p*100)}<i>%</i></span></span><b>${E(label)}</b><small>${E(sub)}</small></button>`}
const fmtD=d=>d.toLocaleDateString(undefined,{weekday:"long",day:"numeric",month:"long"});
function examDays(){const d=HS().exam;if(!d)return null;const t=new Date(d+"T00:00:00"),n=new Date();n.setHours(0,0,0,0);return Math.round((t-n)/864e5)}

/* ---------- clinical reading progress ---------- */
const order=()=>Object.keys(QT());
function clinicNext(){const r=CLR(),o=CLO(),last=ST.cll;if(last&&!r[last]&&QT()[last])return last;
 const nw=NEWIN.find(id=>QT()[id]&&!o[id]);if(nw)return nw;return order().find(id=>!r[id])||null}
function clinicDone(){const r=CLR();return order().filter(id=>r[id]).length}

/* ======================= TODAY ======================= */
function plan(){const t=todayCounts(),S=[];
 if(t.due)S.push({i:"study",t:`Review ${t.due} due card${t.due>1?"s":""}`,s:`about ${Math.max(1,Math.round(t.due*.4))} min`,a:"due"});
 else if(t.dd)S.push({i:"drill",t:`Label ${t.dd} due figure${t.dd>1?"s":""}`,s:`about ${Math.max(1,Math.round(t.dd*1.5))} min`,a:"drill"});
 else if(t.fresh)S.push({i:"study",t:"Learn 10 new cards",s:"about 5 min",a:"new"});
 const w=weak(1)[0];S.push(w?{i:"quiz",t:`10 questions: ${kname(w.k)}`,s:`your weakest topic, ${w.pct}% so far`,a:"weak:"+w.k}:{i:"quiz",t:"10 mixed questions",s:"anatomy and clinical, about 8 min",a:"mix"});
 const cn=clinicNext();if(cn)S.push({i:"book",t:`Read ${tname(cn)}`,s:mins(cn)?`about ${mins(cn)} min`:"clinical article",a:"read:"+cn});
 if(t.mc&&S.length<4)S.push({i:"mistakes",t:`Redo ${t.mc} mistake${t.mc>1?"s":""}`,s:"from earlier sessions",a:"miss"});
 return S.slice(0,3)}
function doPlan(a){if(a==="due")return startDeck("all","due");if(a==="drill")return startDrill("all");if(a==="new")return startDeck("all","new");
 if(a==="mix")return startRun(QUIZ,"Mixed questions",{n:10});if(a==="miss")return go("mistakes");
 if(a.startsWith("weak:"))return weakRun(a.slice(5));if(a.startsWith("read:"))return go("cl:t-"+a.slice(5))}
function weakRun(k){const pool=k.startsWith("t:")?QUIZ.filter(q=>q.tp===k.slice(2)):QUIZ.filter(q=>q.r===k.slice(2)&&!q.tp);startRun(pool,kname(k),{n:10})}
function vivaOfDay(){const all=items("v");if(!all.length)return null;const d=today().replace(/-/g,"");let h=0;for(const c of d)h=(h*31+c.charCodeAt(0))>>>0;return all[h%all.length]}
function vToday(){
 const hr=new Date().getHours(),greet=hr<5?"Good evening":hr<12?"Good morning":hr<18?"Good afternoon":"Good evening";
 const sk=streak(),ed=examDays();const sub=[sk?`${sk}-day streak`:"",ed!=null?(ed>0?`${ed} day${ed>1?"s":""} to your exam`:ed===0?"Exam day. Good luck":""):""].filter(Boolean).join(" · ");
 const P=plan();
 const secR=SECTIONS.filter(s=>ST.read[s.id]).length,nArt=order().length||100,artR=clinicDone();
 const learned=CARDS.filter(c=>!isNew(c)).length;
 let qs=0,qn=0;ST.quiz.slice(-60).forEach(x=>{qs+=x.s;qn+=x.n});
 let cont="";try{const s=continueSec();if(s)cont=`<button class="h-cont" data-go="region:${s.r}" data-sec="${s.id}"><span class="eyebrow">Anatomy</span><b>${E((RMAP[s.r]||{}).name||"")}</b><small>${E(s.t)}</small></button>`}catch(e){globalThis.logErr?.(e)}
 const cn=clinicNext();if(cn)cont+=`<button class="h-cont" data-go="cl:t-${cn}"><span class="eyebrow">${ST.cll===cn?"Keep reading":CLO()[cn]?"Clinical":"Start reading"}</span><b>${E(tname(cn))}</b><small>${E(GN[tgroup(cn)]||"Clinical")}${mins(cn)?` · ${mins(cn)} min`:""}</small></button>`;
 const W=weak(6);const vd=vivaOfDay();const nw=NEWIN.filter(id=>QT()[id]&&!CLO()[id]).slice(0,4);
 const pc=(a,b)=>b?Math.round(100*a/b):0;
 const cont1=(()=>{const cn2=clinicNext();if(cn2&&ST.cll===cn2)return `<button class="mrow" data-go="cl:t-${cn2}"><span class="mn">${ic("book",15)}</span><span class="mt">${E(tname(cn2))}<small>Keep reading · ${E(GN[tgroup(cn2)]||"Clinical")}</small></span></button>`;
   try{const s=continueSec();if(s&&ST.lastReg)return `<button class="mrow" data-go="region:${s.r}" data-sec="${s.id}"><span class="mn">${ic("atlas",15)}</span><span class="mt">${E((RMAP[s.r]||{}).name||"")}<small>Continue · ${E(s.t)}</small></span></button>`}catch(e){globalThis.logErr?.(e)}return ""})();
 V().innerHTML=`<div class="h-today mtoday">
 <header class="mhead"><span class="eyebrow">${E(fmtD(new Date()))}</span><h1>${greet}</h1>${sub?`<p class="msub">${E(sub)}</p>`:""}</header>
 <div id="hxrest">
  ${(()=>{const M=mapSum();return M.next?`<button class="mapstrip" data-go="map"><span class="msr"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15.5"/><circle cx="18" cy="18" r="15.5" style="stroke-dasharray:${(M.pct*97.4/100).toFixed(1)} 97.4"/></svg><b>${M.pct}</b></span><span class="mst2"><small>The curriculum · ${M.done} of ${M.all.length} stops</small><b>Next: ${E(M.next.t)}</b></span>${ic("chev",16)}</button>`:""})()}
  ${(()=>{try{return planCard(mapSum(),"today")}catch(e){globalThis.logErr?.(e);return ""}})()}
  <section class="h-plan"><div class="h-planh"><span class="eyebrow">Today</span><small>${P.length} step${P.length>1?"s":""}</small></div>
   <ol>${P.map((p,i)=>`<li><button data-hplan="${E(p.a)}"><span class="h-pn">${i+1}</span><span class="h-pt"><b>${E(p.t)}</b><small>${E(p.s)}</small></span>${ic("chev",16)}</button></li>`).join("")}</ol></section>
  ${cont1?`<div class="mrows mcont">${cont1}</div>`:""}
  <div class="mstats">
   <button data-go="atlas"><b>${pc(secR,SECTIONS.length)}<i>%</i></b><small>Anatomy</small></button>
   <button data-go="cl:home"><b>${pc(artR,nArt)}<i>%</i></b><small>Clinical</small></button>
   <button data-go="cards"><b>${pc(learned,CARDS.length)}<i>%</i></b><small>Cards</small></button>
   <button data-go="hub:mcq"><b>${qn?pc(qs,qn):"–"}${qn?"<i>%</i>":""}</b><small>Questions</small></button></div>
  ${W.length?`<h2 class="msec">Weak spots</h2><div class="h-weak">${W.slice(0,3).map(w=>`<button data-hweak="${E(w.k)}"><b>${E(kname(w.k))}</b><span><i style="width:${w.pct}%"></i></span><small>${w.pct}% of ${w.n}</small></button>`).join("")}</div>`:""}
  ${vd?`<section class="mvod"><span class="eyebrow">Viva of the day</span><p class="h-vq">${E(vd.q)}</p><div class="h-vans" hidden><ul>${vd.p.map(x=>`<li>${md(x)}</li>`).join("")}</ul></div><button class="linkbtn" data-hvod>Show the answer</button></section>`:""}
 </div></div>`;
 if(!window.CLART_IDX)needIdx().then(()=>{if(cur==="home"&&document.querySelector(".h-today")&&!(document.getElementById("hx")||{}).value)vToday()})}
vHome=vToday;

/* ======================= PRACTICE HUB ======================= */
const TABS=[["learn","Learn"],["test","Test"],["exam","Exam"],["fix","Fix"]];
function vHub(arg){const h=HS();if(arg&&TABS.some(t=>t[0]===arg))h.tab=arg;const tab=h.tab||"test";
 const t=todayCounts(),mc=missCounts().total,ed=examDays();
 const nv=items("v").length,ne=items("e").length,nk=kItems().length;
 const P=plan()[0];
 const L={
 learn:[hrow('data-go="cards"',"study","Flashcards",`${t.due} due · ${CARDS.length} cards with spaced repetition`),
  hrow('data-go="drill"',"drill","Label drills",`${DRILLKEYS.length} figures with the labels hidden`),
  hrow('data-go="order"',"order","Build the order",`${ORDERS.length} sequences: layers, branches, steps`),
  hrow('data-go="tracer"',"tracer","Tracer and lesion simulators",`${TRACE.length} nerves and vessels to follow`),
  hrow('data-go="tables"',"tables","Tables","comparisons and classifications"),
  hrow('data-go="cl:home"',"book","Clinical articles",`${clinicDone()} of ${order().length||100} read`)],
 test:[hrow('data-go="hub:mcq"',"bank","Question bank",`${QUIZ.length} single best answers · choose area, topic and mode`),
  hrow('data-go="hub:case"',"kase","Clinical cases",nk?`${nk} cases, each with follow-on questions`:"coming with the next content update"),
  hrow('data-go="hub:pic"',"figures","Picture questions","clinical photos, scans and anatomy figures"),
  hrow('data-go="spot"',"spot","Spot diagnosis",`${CONDS.length} conditions from real scans`),
  hrow('data-go="lab:tf"',"quiz","True or false","judge a proposed answer"),
  hrow('data-go="lab:type"',"essay","Type the answer","recall without options, then mark yourself"),
  hrow('data-go="lab:match"',"tables","Match-up","pair items from the tables")],
 exam:[`<div class="h-exam"><span class="h-ico">${ic("cal",19)}</span><label class="h-rt"><b>${ed==null?"Set your exam date":ed>0?`${ed} day${ed>1?"s":""} to go`:ed===0?"Exam day":"Exam date passed"}</b><small>the countdown shows on Today</small></label><input type="date" id="hexam" value="${E(h.exam||"")}" aria-label="Exam date"></div>`,
  hrow('data-go="lab:mock"',"test","Timed MCQ paper","answers hidden until the end, one minute per question"),
  hrow('data-go="hub:viva"',"viva","Viva simulator",nv?`${nv} examiner questions with marking points`:"coming with the next content update"),
  hrow('data-go="hub:essay"',"essay","Short essays",ne?`${ne} written questions with a marking checklist`:"coming with the next content update"),
  hrow('data-go="hub:case"',"kase","Long and short cases",nk?`${nk} clinical scenarios`:""),
  hrow('data-go="practical"',"bone","Bench exam",`${BENCH.length} timed stations on bones and specimens`)],
 fix:[hrow('data-go="mistakes"',"mistakes","Mistakes",mc?`${mc} to redo`:"nothing to redo yet"),
  hrow('data-go="hub:res"',"bars","Results by topic","every topic you have been tested on, weakest first")]};
 const W=weak(5);
 V().innerHTML=`<div class="hero h-hhead"><span class="eyebrow">Study</span><h1>Practise</h1><p class="lede">Learn it, test it, sit it as the exam would, then fix what went wrong.</p></div>
 <button class="recommend h-rec" data-hplan="${E(P.a)}"><span class="eyebrow">Recommended next</span><strong>${E(P.t)}</strong><span>${E(P.s)}</span></button>
 <div class="h-tabs" role="tablist">${TABS.map(([k,l])=>`<button role="tab" aria-selected="${k===tab}" data-htab="${k}">${l}</button>`).join("")}</div>
 <div class="h-list" role="tabpanel">${L[tab].join("")}</div>
 ${tab==="fix"?(W.length?`<section class="h-sec"><div class="h-sech"><h2>Weakest topics</h2><small>tap for 10 questions</small></div>${W.map(w=>bar(kname(w.k),w.s,w.n,`data-hweak="${E(w.k)}"`)).join("")}</section>`:`<p class="h-empty">Answer a few questions and your weakest topics will gather here.</p>`):""}`}
document.addEventListener("toggle",e=>{const d=e.target;if(d.classList&&d.classList.contains("k-ptop")&&d.open)document.querySelectorAll("details.k-ptop[open]").forEach(x=>{if(x!==d)x.open=false})},true);
EXTRA.study=vHub;EXTRA.map=vMap;

/* ======================= SETUP SHEETS ======================= */
const MODES={mcq:["Question bank","Single best answers from the whole app. Pick an area, narrow it to a topic if you like, and choose practice or timed."],
 viva:["Viva simulator","The examiner asks; you answer aloud against the clock. Then reveal the marking points and tick what you covered."],
 essay:["Short essays","Write a structured answer as you would on the paper, then mark it against the checklist."],
 case:["Clinical cases","A patient, then a run of questions that follow the case from diagnosis to management."],
 pic:["Picture questions","A figure from the clinical articles or the anatomy atlas. Say what it shows."]};
function pool(mode,S){
 if(mode==="mcq"){let p=QUIZ.filter(q=>inScope(q,S.s));const m=MS().q;if(S.f==="new"){const seen=new Set(ST.hub&&ST.hub.seen||[]);p=p.filter(q=>!seen.has(q.id))}if(S.f==="miss")p=p.filter(q=>m[q.id]);return p}
 if(mode==="viva")return items("v").filter(x=>inScope(x,S.s));
 if(mode==="essay")return items("e").filter(x=>inScope(x,S.s));
 if(mode==="case")return kItems().filter(x=>inScope(x,S.s));
 return []}
function scopeRows(mode,S){const clinOnly=mode!=="mcq";const cnt=s=>mode==="pic"?"":pool(mode,Object.assign({},S,{s,f:"mix"})).length;
 const top=clinOnly?[["clin","All clinical"]]:[["all","Everything"],["anat","Anatomy"],["clin","Clinical"]];
 const s=S.s,inG=s.startsWith("g:")||s.startsWith("t:")||s==="clin",inA=s==="anat"||s.startsWith("r:");
 let h=`<div class="h-field"><span class="h-fl">Area</span><div class="h-chips">${top.map(([k,l])=>chip(k===s||(k==="clin"&&inG&&!clinOnly)||(k==="anat"&&inA),`data-hs="${mode}|s|${k}"`,l,cnt(k))).join("")}</div></div>`;
 if(inG||clinOnly){const g=s.startsWith("g:")?s.slice(2):s.startsWith("t:")?tgroup(s.slice(2)):"";
  h+=`<div class="h-field"><span class="h-fl">Specialty</span><div class="h-chips">${GK.map(k=>chip(k===g,`data-hs="${mode}|s|g:${k}"`,GN[k],cnt("g:"+k))).join("")}</div></div>`;
  if(g){const ts=topics(g).map(id=>[id,cnt("t:"+id)]).filter(x=>x[1]);
   h+=`<div class="h-field"><span class="h-fl">Topic</span><div class="h-chips h-tchips">${chip(s==="g:"+g,`data-hs="${mode}|s|g:${g}"`,"Any topic")}${ts.map(([id,n])=>chip(s==="t:"+id,`data-hs="${mode}|s|t:${id}"`,tname(id),n)).join("")}</div></div>`}}
 if(inA&&!clinOnly){h+=`<div class="h-field"><span class="h-fl">Region</span><div class="h-chips h-tchips">${chip(s==="anat",`data-hs="${mode}|s|anat"`,"Any region")}${REGIONS.filter(r=>!r.id.startsWith("cl-")).map(r=>[r,cnt("r:"+r.id)]).filter(x=>x[1]).map(([r,n])=>chip(s==="r:"+r.id,`data-hs="${mode}|s|r:${r.id}"`,r.name,n)).join("")}</div></div>`}
 return h}
const opts=(mode,key,label,list,S)=>`<div class="h-field"><span class="h-fl">${label}</span><div class="h-chips">${list.map(([v,l])=>chip(S[key]===v,`data-hs="${mode}|${key}|${v}"`,l)).join("")}</div></div>`;
/* clinical cases: pick a specialty, then open a topic to see its cases by title, or start a random run */
function caseSheet(S){const s=S.s,g=s.startsWith("g:")?s.slice(2):s.startsWith("t:")?tgroup(s.slice(2)):"";
 const cnt=x=>pool("case",Object.assign({},S,{s:x})).length,I=window.CASEIDX||{},h=HS().k||{};
 let out=`<div class="h-field"><span class="h-fl">Specialty</span><div class="h-chips">${chip(s==="clin","data-hs=\"case|s|clin\"","All",cnt("clin"))}${GK.map(k=>[k,cnt("g:"+k)]).filter(x=>x[1]).map(([k,c])=>chip(k===g,`data-hs="case|s|g:${k}"`,GN[k],c)).join("")}</div></div>`;
 out+=`<div class="h-field"><span class="h-fl">Random run</span><div class="h-chips">${[[1,"1 case"],[3,"3 cases"],[5,"5 cases"]].map(([v,l])=>chip(S.n===v,`data-hs="case|n|${v}"`,l)).join("")}</div><small class="k-hint">${g?"Mixed from "+E(GN[g]):"Mixed from every specialty"}. Use the button at the bottom.</small></div>`;
 const tps=g?topics(g).filter(id=>cnt("t:"+id)):[];
 out+=`<div class="h-field"><span class="h-fl">Choose a case</span>${g?(tps.length?"":`<p class="h-empty">No cases here yet.</p>`):`<p class="k-hint">Pick a specialty above, then open a topic to see its cases by title.</p>`}<div class="k-pick">${tps.map(tp=>{const B=I[tp];
  if(!B){return `<button class="k-ptop k-plain" data-hgo="case|t:${tp}"><b>${E(tname(tp))}</b><small>${cnt("t:"+tp)} short case${cnt("t:"+tp)>1?"s":""}</small></button>`}
  const dn=B[4].filter(c=>h["cb-"+tp+"-"+c[0]]).length;
  return `<details class="k-ptop"><summary><b>${E(tname(tp))}</b><small>${B[0]} cases${dn?` · ${dn} done`:""}</small></summary><div class="k-plist">${B[4].map((c,i)=>{const r=h["cb-"+tp+"-"+c[0]];
   return `<button class="k-pc" data-kpick="${tp}|${i}"><span class="k-pn">${i+1}</span><span class="k-pt"><b>${E(c[1])}</b><small>${E(c[2])} · ${E(c[3])} · ${c[4]} decision${c[4]>1?"s":""}</small></span>${r?`<em class="h-tag">${r.s}/${r.n}</em>`:""}</button>`}).join("")}
   <button class="linkbtn k-pall" data-go="hub:kt-${tp}">Topic page: progress and coverage map</button></div></details>`}).join("")}</div></div>`;
 return out}
function vSetup(mode){const [t,lede]=MODES[mode];const S=set(mode,DEF[mode]);let body="",n=0,label="";
 if(mode==="pic"){body=`<div class="h-field"><span class="h-fl">Figures</span><div class="h-chips">${[["all","Everything"],["clin","Clinical articles"],["anat","Anatomy atlas"]].concat(GK.map(g=>["g:"+g,GN[g]])).map(([k,l])=>chip(S.s===k,`data-hs="pic|s|${k}"`,l)).join("")}</div></div>`+opts(mode,"n","Questions",[[5,"5"],[10,"10"],[20,"20"]],S);label=`Start · ${S.n} pictures`;n=1}
 else{body=scopeRows(mode,S);const P=pool(mode,S);n=P.length;
  if(mode==="mcq"){body+=opts(mode,"n","Questions",[[5,"5"],[10,"10"],[20,"20"],[40,"40"]],S)+opts(mode,"f","Include",[["mix","All"],["new","Not seen yet"],["miss","Got wrong before"]],S)+opts(mode,"m","Mode",[["prac","Practice: answers as you go"],["timed","Timed: answers at the end"]],S);label=n?`Start · ${Math.min(S.n,n)} of ${n} questions`:"No questions match"}
  if(mode==="viva"){body+=opts(mode,"n","Questions",[[5,"5"],[10,"10"],[15,"15"]],S)+opts(mode,"t","Time per question",[[60,"1 min"],[90,"1½ min"],[120,"2 min"],[0,"No timer"]],S);label=n?`Start · ${Math.min(S.n,n)} of ${n} questions`:"No viva questions here yet"}
  if(mode==="essay"){body+=opts(mode,"t","Time",[[10,"10 min"],[15,"15 min"],[20,"20 min"],[0,"No timer"]],S);label=n?`Start · 1 of ${n} essays`:"No essays here yet"}
  if(mode==="case"){body=caseSheet(S);label=n?`Random · ${Math.min(S.n,n)} of ${n} cases`:"No cases here yet"}}
 V().innerHTML=`<div class="hero"><span class="eyebrow"><button class="linkbtn h-up" data-go="study">Practise</button></span><h1>${t}</h1><p class="lede">${lede}</p></div>
 <section class="h-sheet">${body}</section><div class="qfoot2"><button class="btn primary wide" data-hstart="${mode}" ${n?"":"disabled"}>${E(label)}</button></div>`}
function startMode(mode){const S=set(mode,DEF[mode]);
 if(mode==="mcq"){const P=pool(mode,S);return startRun(P,scopeName(S.s),{n:S.n,timed:S.m==="timed"})}
 if(mode==="viva")return startViva(pool(mode,S),S);
 if(mode==="essay")return startEssay(pool(mode,S),S);
 if(mode==="case")return startCase(pool(mode,S),S);
 if(mode==="pic")return startPic(S)}

/* ======================= MCQ RUNNER ======================= */
let RUN=null;
function startRun(P,title,o){o=o||{};const qs=shuffle(P.slice()).slice(0,o.n||P.length).map(q=>({...q,order:shuffle(q.o.map((_,i)=>i))}));
 if(!qs.length)return toast("No questions here yet");
 if(o.timed){LAB.r="all";LAB.s={q:qs,i:0,ans:[],left:qs.length*60,mode:"mock",r:"all"};go("lab:mock");return}
 RUN={title,qs,i:0,ans:[]};go("hub:run")}
window.hubRun=startRun;
function vRun(){const R=RUN;if(!R)return go("study");if(R.i>=R.qs.length)return runResult();
 const q=R.qs[R.i],a=R.ans[R.i],done=a!=null,ok=R.ans.filter((x,i)=>x===R.qs[i].c).length;
 V().innerHTML=`${qhead(R.i,R.qs.length)}<div class="qstage enter"><span class="eyebrow">${E(kname(qkey(q)))}${ok?` · <span class="qscore">${ok} correct</span>`:""}</span><p class="qtext">${diff(q)}${E(q.q)}</p>
 <div class="qopts">${q.order.map((k,j)=>`<button class="qopt ${done?(k===q.c?"ok":k===a?"bad":"mute"):""}" data-hrun="${k}" ${done?"disabled":""}><span class="ql">${"ABCDEF"[j]}</span><span class="qo">${E(q.o[k])}</span></button>`).join("")}</div>
 ${done?`<div class="qexp"><span class="verdict ${a===q.c?"good":"poor"}">${a===q.c?"Correct":"Not quite"}</span>${q.x?`<p>${md(q.x)}</p>`:""}<div>${q.tp?`<button class="linkbtn" data-go="cl:t-${q.tp}">Read the article</button>`:`<button class="linkbtn" data-go="region:${q.r}">Open the notes</button>`}</div></div>`:""}</div>
 ${done?`<div class="qfoot2"><button class="btn primary wide" data-hrunnext>${R.i+1<R.qs.length?"Next question":"See results"}</button></div>`:""}`}
function byTopic(list){const tb={};list.forEach(([q,ok])=>{const k=qkey(q);tb[k]=tb[k]||[0,0];tb[k][1]++;if(ok)tb[k][0]++});return Object.entries(tb).sort((a,b)=>a[1][0]/a[1][1]-b[1][0]/b[1][1]||b[1][1]-a[1][1])}
function runResult(){const R=RUN,res=R.qs.map((q,i)=>[q,R.ans[i]===q.c]),s=res.filter(x=>x[1]).length;
 if(!R.saved){R.saved=1;const by={};res.forEach(([q,ok])=>{by[q.r]=by[q.r]||[0,0];by[q.r][1]++;if(ok)by[q.r][0]++});ST.quiz.push({r:"all",s,n:res.length,t:Date.now(),by});ST.quiz=ST.quiz.slice(-300);studied();save()}
 const tb=byTopic(res),miss=res.filter(x=>!x[1]).map(x=>x[0]);
 V().innerHTML=`${labResult(R.title,s,res.length,`${Math.round(100*s/res.length)}% correct.${miss.length?" Missed questions go to your mistakes list.":""}`)}
 ${tb.length>1?`<section class="h-sec"><div class="h-sech"><h2>By topic</h2></div>${tb.map(([k,a])=>bar(kname(k),a[0],a[1],`data-hweak="${E(k)}"`)).join("")}</section>`:""}
 ${miss.length?`<section class="h-sec"><div class="h-sech"><h2>Review what you missed</h2></div>${miss.map(q=>`<div class="labrev"><span class="eyebrow">${E(kname(qkey(q)))}</span><p class="qtext">${E(q.q)}</p><p><b>Answer:</b> ${E(q.o[q.c])}</p>${q.x?`<p class="h-x">${md(q.x)}</p>`:""}</div>`).join("")}</section>`:""}
 <div class="qfoot2"><button class="btn primary wide" data-hagain>Another ${res.length}</button></div>`;RUN.again=()=>startRun(R.qs,R.title,{n:R.qs.length})}

/* ======================= VIVA ======================= */
let VV=null;
function startViva(P,S){if(!P.length)return toast("No viva questions here yet");VV={q:shuffle(P.slice()).slice(0,S.n||P.length),i:0,show:false,tk:{},res:[],secs:S.t||0,left:S.t||0,title:scopeName(S.s)};go("hub:vivarun")}
function vViva(){const s=VV;if(!s)return go("hub:viva");stopLab();const it=s.q[s.i];
 if(!it){const sc=s.res.reduce((a,x)=>a+x.s,0),mx=s.res.reduce((a,x)=>a+x.n,0);
  V().innerHTML=`${labResult("Viva · "+s.title,sc,mx,"Marking points you covered. Examiners pass a candidate who gives the key points in a safe order, not every detail.")}
  ${s.res.filter(x=>x.s<x.n).map(x=>`<div class="labrev"><span class="eyebrow">${E(tname(x.it.tp))} · ${x.s} of ${x.n}</span><p class="qtext">${E(x.it.q)}</p><ul class="h-pts">${x.it.p.map((p,i)=>`<li class="${x.tk[i]?"ok":""}">${md(p)}</li>`).join("")}</ul></div>`).join("")}
  <div class="qfoot2"><button class="btn primary wide" data-go="hub:viva">Another viva</button></div>`;return}
 V().innerHTML=`${qhead(s.i,s.q.length)}<div class="qstage enter"><div class="labmeta"><span class="eyebrow">The examiner asks · ${E(tname(it.tp))}</span>${s.show||!s.secs?"":`<span class="labtime" id="labtime">${fmtT(s.left)}</span>`}</div>
 <p class="qtext h-vivaq">${E(it.q)}</p>
 ${s.show?`<div class="labpoints">${it.p.map((p,i)=>`<label class="labpoint"><input type="checkbox" data-hvtick="${i}" ${s.tk[i]?"checked":""}><span>${md(p)}</span></label>`).join("")}</div><p class="h-hint">Tick each point you actually said.</p>`:`<p class="h-hint">Answer aloud, in the order you would give it to an examiner: define, classify, then the key facts and your management. Reveal when you have finished.</p>`}</div>
 <div class="qfoot2">${s.show?`<button class="btn primary wide" data-hvnext>${s.i+1<s.q.length?"Next question":"See your score"}</button>`:`<button class="btn primary wide" data-hvshow>Reveal the marking points</button>`}</div>`;
 if(!s.show&&s.secs)startTick(()=>{s.left--;const t=document.getElementById("labtime");if(!t)return;t.textContent=fmtT(Math.max(0,s.left));t.classList.toggle("low",s.left<=15);if(s.left<=0){s.show=true;toast("Time. Reveal and mark");vViva()}})}

/* ======================= SHORT ESSAY ======================= */
let ES=null;
function startEssay(P,S){if(!P.length)return toast("No essays here yet");const done=HS().e;const fresh=P.filter(x=>!done[x.id]);const it=shuffle((fresh.length?fresh:P).slice())[0];
 ES={it,txt:"",secs:(S.t||0)*60,left:(S.t||0)*60,shown:false,tk:{},S};go("hub:essayrun")}
function vEssay(){const s=ES;if(!s)return go("hub:essay");stopLab();const it=s.it;
 if(!s.shown){V().innerHTML=`<div class="qhead"><button class="back" data-hend aria-label="End"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button><span class="eyebrow h-grow">Short essay · ${E(tname(it.tp))}</span>${s.secs?`<span class="labtime" id="labtime">${fmtT(s.left)}</span>`:""}</div>
  <div class="qstage"><p class="qtext">${E(it.q)}</p><textarea id="hessay" class="h-essay" placeholder="Plan in headings: definition, aetiology, features, investigation, management, complications. Then write." aria-label="Your answer">${E(s.txt)}</textarea><small class="h-wc" id="hwc">${wc(s.txt)} words</small></div>
  <div class="qfoot2"><button class="btn primary wide" data-hemark>Finish and mark</button></div>`;
  if(s.secs)startTick(()=>{s.left--;const t=document.getElementById("labtime");if(!t)return;t.textContent=fmtT(Math.max(0,s.left));t.classList.toggle("low",s.left<=60);if(s.left<=0){const a=document.getElementById("hessay");if(a)s.txt=a.value;markEssay();toast("Time. Pens down")}});return}
 const got=it.p.filter((_,i)=>s.tk[i]).length,mark=Math.round(10*got/it.p.length*2)/2;
 V().innerHTML=`<div class="hero"><span class="eyebrow">Short essay · ${E(tname(it.tp))}</span><h1 class="h-mark">${mark}<small>/10</small></h1><p class="lede">${got} of ${it.p.length} marking points. Points your answer seems to mention are ticked for you; adjust them honestly.</p></div>
 <div class="qstage"><p class="qtext">${E(it.q)}</p><div class="labpoints">${it.p.map((p,i)=>`<label class="labpoint"><input type="checkbox" data-hetick="${i}" ${s.tk[i]?"checked":""}><span>${md(p)}</span></label>`).join("")}</div>
 <details class="h-your"><summary>Your answer · ${wc(s.txt)} words</summary><div>${s.txt?E(s.txt).replace(/\n/g,"<br>"):"<i>No answer written.</i>"}</div></details>
 <div><button class="linkbtn" data-go="cl:t-${it.tp}">Read the article</button></div></div>
 <div class="qfoot2"><button class="btn primary wide" data-henext>Save and try another</button></div>`}
const wc=t=>(String(t).trim().match(/\S+/g)||[]).length;
function markEssay(){const s=ES;stopLab();s.shown=true;s.tk={};s.it.p.forEach((p,i)=>{const k=keyHits(p,s.txt);if(k.tot&&k.hit/k.tot>=.5)s.tk[i]=true});vEssay();window.scrollTo(0,0)}

/* ======================= CASES ======================= */
let CS=null;
function startCase(P,S){if(!P.length)return toast("No cases here yet");const pick=shuffle(P.slice()).slice(0,S.n||1);
 const go2=()=>{CS={c:pick.map(x=>x.bank?kFull(x):x).filter(Boolean),ci:0,qi:0,ans:{},title:scopeName(S.s),hide:!!HS().khide};go("hub:caserun")};
 if(pick.some(x=>x.bank)){toast("Opening cases…");kLoad([...new Set(pick.filter(x=>x.bank).map(x=>x.tp))]).then(go2).catch(()=>toast("The cases could not load. Check your connection and try again."))}else go2()}
function vCase(){const s=CS;if(!s)return go("hub:case");const c=s.c[s.ci];if(c&&c.bank)return vKase();
 if(!c){const all=s.c.flatMap(c=>c.q.map(q=>[q,s.ans[q.id]===q.c])),sc=all.filter(x=>x[1]).length;
  V().innerHTML=`${labResult("Cases · "+s.title,sc,all.length,`${s.c.length} case${s.c.length>1?"s":""}, ${all.length} questions.`)}${byTopic(all).length>1?`<section class="h-sec"><div class="h-sech"><h2>By topic</h2></div>${byTopic(all).map(([k,a])=>bar(kname(k),a[0],a[1],`data-go="cl:t-${k.slice(2)}"`)).join("")}</section>`:""}<div class="qfoot2"><button class="btn primary wide" data-go="hub:case">More cases</button></div>`;return}
 const tot=s.c.reduce((a,x)=>a+x.q.length,0),pos=s.c.slice(0,s.ci).reduce((a,x)=>a+x.q.length,0)+s.qi;
 const shown=c.q.slice(0,s.qi+1);const q=c.q[s.qi],a=s.ans[q.id],done=a!=null;
 if(!q.order)c.q.forEach(x=>x.order=shuffle(x.o.map((_,i)=>i)));
 V().innerHTML=`${qhead(pos,tot)}<div class="qstage"><article class="h-case"><span class="eyebrow">Case ${s.ci+1}${s.c.length>1?` of ${s.c.length}`:""}${c.t?` · ${E(c.t)}`:""}</span><p>${md(c.s)}</p></article>
 ${shown.slice(0,-1).map((x,j)=>`<div class="h-caseq done"><span class="h-qn">${j+1}</span><div><p>${E(x.q)}</p><p class="${s.ans[x.id]===x.c?"ok":"bad"}">${E(x.o[x.c])}</p></div></div>`).join("")}
 <div class="h-caseq"><span class="h-qn">${s.qi+1}</span><p class="qtext">${E(q.q)}</p></div>
 <div class="qopts">${q.order.map((k,j)=>`<button class="qopt ${done?(k===q.c?"ok":k===a?"bad":"mute"):""}" data-hcase="${k}" ${done?"disabled":""}><span class="ql">${"ABCDEF"[j]}</span><span class="qo">${E(q.o[k])}</span></button>`).join("")}</div>
 ${done&&q.x?`<div class="qexp"><span class="verdict ${a===q.c?"good":"poor"}">${a===q.c?"Correct":"Not quite"}</span><p>${md(q.x)}</p></div>`:""}</div>
 ${done?`<div class="qfoot2"><button class="btn primary wide" data-hcnext>${s.qi+1<c.q.length?"Next question":s.ci+1<s.c.length?"Next case":"See results"}</button></div>`:""}`}

/* ======================= PICTURE QUESTIONS ======================= */
let PQ=null;
const firstSent=t=>{t=String(t).replace(/^First,\s*/i,"");const m=t.match(/^(.+?[.!?])(\s|$)/);t=m?m[1]:t;t=t.replace(/[.]$/,"");return t.charAt(0).toUpperCase()+t.slice(1)};
async function startPic(S){toast("Choosing pictures…");if(S.s!=="anat")await needFigs();
 const out=[];
 if(S.s!=="anat"&&window.CLART_FIGS){const g=S.s.startsWith("g:")?S.s.slice(2):"";
  const F=CLART_FIGS.filter(f=>((f.f&&f.f.length===1)||(f.k&&f.k.length===1))&&f.t&&!/^First,/i.test(f.t)&&(!g||tgroup(f.a)===g));
  shuffle(F.slice()).forEach(f=>{const cap=firstSent(f.t);if(cap.length<14||cap.length>150)return;
   const others=shuffle(F.filter(o=>o.a!==f.a&&tgroup(o.a)===tgroup(f.a))).map(o=>firstSent(o.t)).filter((x,i,a)=>x!==cap&&x.length<=150&&a.indexOf(x)===i).slice(0,3);if(others.length<3)return;
   out.push({src:f.f?"clinic/fig/"+f.f[0]+".webp":figSrc(f.k[0]),o:[cap,...others],c:0,cap:f.t,cite:f.c,go:"cl:t-"+f.a+"~f"+f.n,gol:"Open it in "+tname(f.a),tag:tname(f.a)})})}
 if(S.s==="all"||S.s==="anat"){const K=ALLFIGS.filter(k=>!k.startsWith("m/")&&FIG[k][3]&&RMAP[FIG[k][3]]);
  shuffle(K.slice()).slice(0,200).forEach(k=>{const cap=FIG[k][0];const others=shuffle(K.filter(o=>o!==k&&FIG[o][3]===FIG[k][3]&&FIG[o][0]!==cap)).map(o=>FIG[o][0]).filter((x,i,a)=>a.indexOf(x)===i).slice(0,3);if(others.length<3)return;
   out.push({src:figSrc(k),o:[cap,...others],c:0,cap,cite:typeof figCite==="function"?figCite(k):"",fig:k,tag:RMAP[FIG[k][3]].name})})}
 const qs=shuffle(out).slice(0,S.n).map(q=>({...q,order:shuffle(q.o.map((_,i)=>i))}));if(!qs.length)return toast("No pictures to use here yet");
 PQ={q:qs,i:0,ans:[],title:S.s==="all"?"Everything":S.s==="anat"?"Anatomy atlas":S.s==="clin"?"Clinical articles":scopeName(S.s)};go("hub:picrun")}
function vPic(){const s=PQ;if(!s)return go("hub:pic");const q=s.q[s.i];
 if(!q){const sc=s.q.filter((q,i)=>s.ans[i]===q.c).length;if(!s.saved){s.saved=1;studied()}V().innerHTML=`${labResult("Pictures · "+s.title,sc,s.q.length,`${Math.round(100*sc/s.q.length)}% recognised.`)}<div class="qfoot2"><button class="btn primary wide" data-go="hub:pic">More pictures</button></div>`;return}
 const a=s.ans[s.i],done=a!=null;
 V().innerHTML=`${qhead(s.i,s.q.length)}<div class="qstage enter"><span class="eyebrow">What does this show?${done?` · ${E(q.tag)}`:""}</span><figure class="h-pic"><img src="${E(q.src)}" alt="Figure to identify" decoding="async"></figure>
 <div class="qopts">${q.order.map((k,j)=>`<button class="qopt ${done?(k===q.c?"ok":k===a?"bad":"mute"):""}" data-hpic="${k}" ${done?"disabled":""}><span class="ql">${"ABCDEF"[j]}</span><span class="qo">${E(q.o[k])}</span></button>`).join("")}</div>
 ${done?`<div class="qexp"><span class="verdict ${a===q.c?"good":"poor"}">${a===q.c?"Correct":"Not quite"}</span><p>${E(q.cap)}${q.cite?` <small class="h-cite">${E(q.cite)}</small>`:""}</p><div>${q.go?`<button class="linkbtn" data-go="${E(q.go)}">${E(q.gol)}</button>`:q.fig?`<button class="linkbtn" data-fig="${E(q.fig)}">Open the full figure</button>`:""}</div></div>`:""}</div>
 ${done?`<div class="qfoot2"><button class="btn primary wide" data-hpnext>${s.i+1<s.q.length?"Next picture":"See results"}</button></div>`:""}`}

/* ======================= RESULTS BY TOPIC ======================= */
function vRes(){const h=HS().tq;const rows=Object.entries(h).map(([k,a])=>({k,s:a[0],n:a[1],p:a[0]/a[1]}));
 const grp=k=>k.startsWith("r:")?"Anatomy":(GN[tgroup(k.slice(2))]||"Clinical");
 const G={};rows.forEach(r=>(G[grp(r.k)]=G[grp(r.k)]||[]).push(r));
 const ks=["Anatomy",...GK.map(g=>GN[g]),"Clinical"].filter(g=>G[g]);
 const tot=rows.reduce((a,r)=>[a[0]+r.s,a[1]+r.n],[0,0]);
 V().innerHTML=`<div class="hero"><span class="eyebrow"><button class="linkbtn h-up" data-go="study">Practise</button></span><h1>Results by topic</h1><p class="lede">${tot[1]?`${tot[1]} answers across ${rows.length} topics, ${Math.round(100*tot[0]/tot[1])}% correct. Weakest first; tap a topic for ten fresh questions.`:"Nothing yet. Every question you answer in the question bank, the cases and the timed papers is counted here by topic."}</p></div>
 ${ks.map(g=>`<section class="h-sec"><div class="h-sech"><h2>${E(g)}</h2><small>${G[g].length} topic${G[g].length>1?"s":""}</small></div>${G[g].sort((a,b)=>a.p-b.p||b.n-a.n).map(r=>bar(kname(r.k),r.s,r.n,`data-hweak="${E(r.k)}"`)).join("")}</section>`).join("")}
 ${tot[1]?"":`<div class="qfoot2"><button class="btn primary wide" data-go="hub:mcq">Open the question bank</button></div>`}`}

/* ======================= ARTICLE PANEL ======================= */
window.hubPrac=function(id){const B=QB[id]||{},nq=QUIZ.filter(q=>q.tp===id).length,nc=CARDS.filter(c=>c.tp===id).length,nv=(B.v||[]).length,ne=(B.e||[]).length,nk=KB(id)?KB(id)[0]:(B.k||[]).length;
 const b=(a,i,t,s)=>`<button class="h-pb" ${a}><span class="h-ico">${ic(i,18)}</span><b>${E(t)}</b><small>${E(s)}</small></button>`;
 const L=[nq&&b(`data-htopic="${id}"`,"quiz","Test me on this",`${nq} question${nq>1?"s":""}`),nk&&(KB(id)?b(`data-go="hub:kt-${id}"`,"kase","Clinical cases",`${nk} cases · ${KB(id)[1]} decisions`):b(`data-hgo="case|t:${id}"`,"kase","Clinical case",`${nk} case${nk>1?"s":""}`)),nv&&b(`data-hgo="viva|t:${id}"`,"viva","Viva questions",`${nv} with marking points`),ne&&b(`data-hgo="essay|t:${id}"`,"essay","Short essay",`${ne} question${ne>1?"s":""}`),nc&&b(`data-hdeck="${id}"`,"study","Flashcards",`${nc} card${nc>1?"s":""}`)].filter(Boolean);
 return L.length?`<div class="h-prac">${L.join("")}</div>`:""};

/* ======================= ROUTES & EVENTS ======================= */
Object.assign(EXTRA,{hub:function(arg){const a=arg||"";
 if(MODES[a])return vSetup(a);if(a==="run")return vRun();if(a==="vivarun")return vViva();if(a==="essayrun")return vEssay();if(a==="caserun")return vCase();if(a.startsWith("kt-"))return vKTopic(a.slice(3));if(a.startsWith("kc-"))return vKCov(a.slice(3));if(a==="picrun")return vPic();if(a==="res")return vRes();return vHub()}});
TABOF.hub="study";
document.addEventListener("click",e=>{const T=x=>e.target.closest(x);let b;
 if(b=T("[data-hplan]")){e.preventDefault();doPlan(b.dataset.hplan);return}
 if(b=T("[data-hweak]")){e.preventDefault();weakRun(b.dataset.hweak);return}
 if(b=T("[data-htab]")){HS().tab=b.dataset.htab;save();vHub();return}
 if(b=T("[data-hs]")){const [m,k,v]=b.dataset.hs.split("|");const S=set(m,DEF[m]);S[k]=/^\d+$/.test(v)?+v:v;save();const y=scrollY;vSetup(m);scrollTo(0,y);return}
 if(b=T("[data-hstart]")){startMode(b.dataset.hstart);return}
 if(b=T("[data-hgo]")){const [m,s]=b.dataset.hgo.split("|");const S=Object.assign({},set(m,DEF[m]),{s});startMode0(m,S);return}
 if(b=T("[data-htopic]")){const id=b.dataset.htopic;startRun(QUIZ.filter(q=>q.tp===id),tname(id));return}
 if(b=T("[data-hdeck]")){const id=b.dataset.hdeck,q=shuffle(CARDS.filter(c=>c.tp===id));if(!q.length)return;FC={r:"cl-"+tgroup(id),mode:"all",q,i:0,flip:false,seen:0};go("cards");return}
 if(b=T("[data-hend]")){stopLab();go("study");return}
 if(b=T("[data-hvod]")){const s=b.closest(".h-vod,.mvod"),a=s.querySelector(".h-vans");a.hidden=!a.hidden;b.textContent=a.hidden?"Show the answer":"Hide the answer";return}
 if(b=T("[data-hagain]")){if(RUN&&RUN.again)RUN.again();return}
 if(RUN&&(b=T("[data-hrun]"))){const q=RUN.qs[RUN.i];if(RUN.ans[RUN.i]!=null)return;RUN.ans[RUN.i]=+b.dataset.hrun;const ok=RUN.ans[RUN.i]===q.c;rec(q,ok);seen(q);save();vRun();return}
 if(RUN&&T("[data-hrunnext]")){RUN.i++;vRun();scrollTo(0,0);return}
 if(VV&&T("[data-hvshow]")){VV.show=true;stopLab();vViva();return}
 if(VV&&(b=T("[data-hvtick]"))){VV.tk[+b.dataset.hvtick]=b.checked;return}
 if(VV&&T("[data-hvnext]")){const it=VV.q[VV.i],got=it.p.filter((_,i)=>VV.tk[i]).length;VV.res.push({it,s:got,n:it.p.length,tk:VV.tk});HS().v[it.id]={s:got,n:it.p.length,t:Date.now()};studied();save();VV.i++;VV.show=false;VV.tk={};VV.left=VV.secs;vViva();scrollTo(0,0);return}
 if(ES&&T("[data-hemark]")){const a=document.getElementById("hessay");if(a)ES.txt=a.value;markEssay();return}
 if(ES&&(b=T("[data-hetick]"))){ES.tk[+b.dataset.hetick]=b.checked;const got=ES.it.p.filter((_,i)=>ES.tk[i]).length,m=document.querySelector(".h-mark");if(m)m.innerHTML=`${Math.round(10*got/ES.it.p.length*2)/2}<small>/10</small>`;return}
 if(ES&&T("[data-henext]")){const it=ES.it,got=it.p.filter((_,i)=>ES.tk[i]).length;HS().e[it.id]={s:got,n:it.p.length,t:Date.now()};studied();save();startEssay(pool("essay",ES.S),ES.S);return}
 if(CS&&(b=T("[data-hcase]"))){const c=CS.c[CS.ci],q=c.q[CS.qi];if(CS.ans[q.id]!=null)return;CS.ans[q.id]=+b.dataset.hcase;rec(q,CS.ans[q.id]===q.c);save();vCase();return}
 if(CS&&T("[data-hcnext]")){const c=CS.c[CS.ci];if(CS.qi+1<c.q.length)CS.qi++;else{HS().k[c.id]={s:c.q.filter(q=>CS.ans[q.id]===q.c).length,n:c.q.length,t:Date.now()};studied();save();CS.ci++;CS.qi=0;scrollTo(0,0)}vCase();return}
 if(PQ&&(b=T("[data-hpic]"))){if(PQ.ans[PQ.i]!=null)return;PQ.ans[PQ.i]=+b.dataset.hpic;vPic();return}
 if(PQ&&T("[data-hpnext]")){PQ.i++;vPic();scrollTo(0,0);return}
},true);
function startMode0(m,S){if(m==="viva")return startViva(pool(m,S),Object.assign({},S,{n:99}));if(m==="essay")return startEssay(pool(m,S),S);if(m==="case")return startCase(pool(m,S),Object.assign({},S,{n:99}))}
function seen(q){const h=ST.hub;h.seen=h.seen||[];if(!h.seen.includes(q.id)){h.seen.push(q.id);if(h.seen.length>4000)h.seen=h.seen.slice(-4000)}}
document.addEventListener("input",e=>{if(e.target.id==="hessay"&&ES){ES.txt=e.target.value;const w=document.getElementById("hwc");if(w)w.textContent=wc(ES.txt)+" words"}});
document.addEventListener("change",e=>{if(e.target.id==="hexam"){HS().exam=e.target.value||"";save();vHub()}});
/* questions answered in the older engines count towards results by topic too */
document.addEventListener("click",e=>{const o=e.target.closest("[data-opt]");if(o&&typeof QZ!=="undefined"&&QZ&&QZ.ans[QZ.i]==null){const q=QZ.qs[QZ.i];if(q)rec(q,+o.dataset.opt===q.c)}
 const t=e.target.closest("[data-labtf]");if(t&&LAB.s&&LAB.s.a==null){const q=LAB.s.q[LAB.s.i];if(q)HUBREC(q,(t.dataset.labtf==="1")===q.truth)}},true);
function HUBREC(q,ok){const h=HS(),k=qkey(q),a=h.tq[k]=h.tq[k]||[0,0,0];a[1]++;if(ok)a[0]++;a[2]=Date.now()}
const _fm=finishMock;finishMock=function(){const s=LAB.s,was=s&&s.saved;_fm.apply(this,arguments);if(s&&!was&&s.saved){s.q.forEach((q,i)=>HUBREC(q,s.ans[i]===q.c));save()}};
/* the article "Quiz this topic" button runs in the new engine */
document.addEventListener("click",e=>{const b=e.target.closest("[data-cltq]");if(b){e.preventDefault();e.stopImmediatePropagation();const id=b.dataset.cltq;startRun(QUIZ.filter(q=>q.tp===id),tname(id))}},true);

/* ======================= WRITTEN CASE BANK (content/cases, tools/build_cases.py) =======================
   Each topic's cases follow one patient through several decisions, with real scans from the imaging library.
   window.CASEIDX (always loaded) lists them; the full text of a topic loads on first use from hub/cases/<id>.js. */
const KB=tp=>(window.CASEIDX||{})[tp];
const KLOAD={};
function kLoad(tps){return Promise.all(tps.map(tp=>KLOAD[tp]=KLOAD[tp]||new Promise((ok,no)=>{if((window.CASEBANK||{})[tp])return ok();const sc=document.createElement("script");sc.src="hub/cases/"+tp+".js";sc.onload=ok;sc.onerror=()=>{delete KLOAD[tp];no()};document.head.appendChild(sc)})))}
/* the pool: a reference per written case, and the older short cases only for topics the bank does not cover yet */
function kItems(){const I=window.CASEIDX||{},out=[];
 Object.keys(I).forEach(tp=>I[tp][4].forEach((c,i)=>out.push({bank:1,tp,i,id:"cb-"+tp+"-"+c[0],t:c[1],r:"cl-"+tgroup(tp)})));
 return out.concat(items("k").filter(x=>!I[x.tp]))}
/* a written case in the runner's shape: q[] are its decisions (ids end in -k<n>-<m>, so they stay out of the mistakes list) */
function kFull(x){const B=(window.CASEBANK||{})[x.tp];if(!B)return null;const c=B.cases[x.i],r="cl-"+tgroup(x.tp);
 return {bank:1,id:"cb-"+x.tp+"-"+c.id,tp:x.tp,t:c.title,kind:c.kind,level:c.level,s:c.stem,take:c.take,
  q:c.steps.map((st,j)=>({id:"cb-"+x.tp+"-"+c.id+"-k"+x.i+"-"+j,tp:x.tp,r,q:st.q,o:st.o,c:st.a,x:st.ex,no:st.no,info:st.info,img:st.img,sec:st.sec}))}}
const kp=t=>String(t||"").split("\n\n").map(p=>`<p>${kmd(p)}</p>`).join("");
const kmd=t=>md(t).replace(/\*(.+?)\*/g,"<i>$1</i>");
const kimg=k=>String(k).startsWith("fig:")?"clinic/fig/"+k.slice(4)+".webp":typeof FIG!=="undefined"&&FIG[k]&&typeof figSrc==="function"?figSrc(k):typeof imSrc==="function"?imSrc(k):"im/"+k+".webp";
function kInfo(st,now){return `<div class="k-info${now?" now":""}"><span class="k-ie">${now?"What happens next":"Earlier"}</span>${kp(st.info)}${st.img?`<button type="button" class="k-fig" data-kzoom="${E(st.img.k)}" aria-label="Enlarge the ${E(st.img.mod)} image"><img src="${kimg(st.img.k)}" alt="${E(st.img.mod)} image for this case" decoding="async"><span class="k-mod">${E(st.img.mod)}</span><span class="k-zm">Tap to enlarge</span></button>`:""}</div>`}
function vKase(){const s=CS,c=s.c[s.ci];
 const tot=s.c.reduce((a,x)=>a+x.q.length,0),pos=s.c.slice(0,s.ci).reduce((a,x)=>a+x.q.length,0)+s.qi;
 const q=c.q[s.qi],a=s.ans[q.id],done=a!=null,last=s.qi+1===c.q.length;
 if(!q.order)c.q.forEach(x=>x.order=shuffle(x.o.map((_,i)=>i)));
 const showOpts=done||!s.hide||s.shown===q.id;
 const prior=c.q.slice(0,s.qi).map((x,j)=>`${x.info?kInfo(x,false):""}<div class="h-caseq done"><span class="h-qn">${j+1}</span><div><p>${E(x.q)}</p><p class="${s.ans[x.id]===x.c?"ok":"bad"}">${E(x.o[x.c])}</p></div></div>`).join("");
 const why=k=>done&&(k===q.c||k===a)?`<span class="k-why">${k===q.c?"The best answer.":kmd(q.no[k])}</span>`:"";
 const others=done?q.order.filter(k=>k!==q.c&&k!==a):[];
 V().innerHTML=`${qhead(pos,tot)}<div class="qstage">
 <article class="h-case k-stem"><span class="eyebrow">Case ${s.ci+1}${s.c.length>1?` of ${s.c.length}`:""} · ${E(tname(c.tp))}</span><h2 class="k-t">${E(c.t)}</h2><div class="k-tags"><span>${E(c.kind)}</span><span class="${c.level==="Hard"?"hard":""}">${E(c.level)}</span><span>${c.q.length} decisions</span></div>
 ${s.qi&&!s.open?`<button type="button" class="k-more" data-kstem>Show the presentation</button>`:kp(c.s)}</article>
 ${prior}${q.info?kInfo(q,true):""}
 <div class="h-caseq"><span class="h-qn">${s.qi+1}</span><p class="qtext">${E(q.q)}</p></div>
 ${done?"":`<button type="button" class="k-sw" data-khide aria-pressed="${!!s.hide}"><i></i>Think first: hide the options</button>`}
 ${showOpts?`<div class="qopts">${q.order.map((k,j)=>`<button class="qopt k-opt ${done?(k===q.c?"ok":k===a?"bad":"mute"):""}" data-hcase="${k}" ${done?"disabled":""}><span class="ql">${"ABCDEF"[j]}</span><span class="qo">${kmd(q.o[k])}${why(k)}</span></button>`).join("")}</div>`
  :`<div class="k-hidden"><p>Decide what you would do, then show the options.</p><button type="button" class="btn primary" data-kshow>Show the options</button></div>`}
 ${done?`<div class="qexp"><span class="verdict ${a===q.c?"good":"poor"}">${a===q.c?"Correct":"Not quite"}</span>${kp(q.x)}
  ${others.length?`<details class="k-oth"><summary>Why the other options are wrong</summary>${others.map(k=>`<p><b>${kmd(q.o[k])}.</b> ${kmd(q.no[k])}</p>`).join("")}</details>`:""}
  ${q.img?`<div class="k-rep"><span class="k-ie">${String(q.img.k).startsWith("fig:")||typeof FIG!=="undefined"&&FIG[q.img.k]?"About the picture":"Radiology report"}</span><p>${E(q.img.cap)}</p><small>${E(q.img.src)}</small></div>`:""}
  <button type="button" class="k-art" data-go="cl:t-${E(c.tp)}">Read in the article · ${E(q.sec)}</button>
  ${last&&c.take?`<div class="k-take"><span class="k-ie">Take-home</span>${kp(c.take)}</div>`:""}</div>`:""}</div>
 ${done?`<div class="qfoot2"><button class="btn primary wide" data-hcnext>${!last?"Next decision":s.ci+1<s.c.length?"Next case":s.back?"Back to the cases":"See results"}</button></div>`:""}`}
/* a topic's cases: list, scores and the coverage map */
function vKTopic(tp){const I=KB(tp);if(!I)return go("hub:case");const h=HS().k;
 const done=I[4].filter(c=>h["cb-"+tp+"-"+c[0]]).length;
 V().innerHTML=`<div class="hero"><span class="eyebrow"><button class="linkbtn h-up" data-go="hub:case">Clinical cases</button></span><h1>${E(tname(tp))}</h1><p class="lede">${I[0]} patients and ${I[1]} decisions, from the first visit to the complications${I[2]?`, with ${I[2]} real scans`:""}. Written from the article, and every teaching point in it is tested.</p></div>
 <section class="h-sec h-rings k-top">${ring(1,"Covers the article",`${I[3]} of ${I[3]} teaching points`,`data-go="hub:kc-${tp}"`)}${ring(I[0]?done/I[0]:0,"Your progress",`${done} of ${I[0]} cases done`,`data-kall="${tp}"`)}</section>
 <section class="h-sec"><div class="h-sech"><h2>Cases</h2></div>${I[4].map((c,i)=>{const r=h["cb-"+tp+"-"+c[0]];return hrow(`data-kone="${tp}|${i}"`,"kase",`${i+1}. ${c[1]}`,`${E(c[2])} · ${E(c[3])} · ${c[4]} decisions`,r?`${r.s}/${r.n}`:"")}).join("")}</section>
 <div class="qfoot2"><button class="btn primary wide" data-kall="${tp}">${done?"Do them all again, in order":"Start with case 1"}</button><button class="btn wide" data-go="cl:t-${E(tp)}">Open the article</button></div>`}
function vKCov(tp){const I=KB(tp);if(!I)return go("hub:case");
 const B=(window.CASEBANK||{})[tp];if(!B){V().innerHTML=`<p class="lede">Opening…</p>`;kLoad([tp]).then(()=>vKCov(tp)).catch(()=>toast("The cases could not load."));return}
 const ids=Object.keys(B.facts);
 V().innerHTML=`<div class="hero"><span class="eyebrow"><button class="linkbtn h-up" data-go="hub:kt-${E(tp)}">${E(tname(tp))} · cases</button></span><h1>Coverage map</h1><p class="lede">The article split into ${ids.length} teaching points. Each shows the case and decision that test it: 5.3 means case 5, decision 3.</p></div>
 <section class="h-sec k-cov">${ids.map(f=>`<div class="k-fact"><span>${kmd(B.facts[f])}</span><em>${(B.cov[f]||[]).join(" · ")}</em></div>`).join("")}</section>`}
function kStart(tp,list,back){kLoad([tp]).then(()=>{CS={c:list.map(i=>kFull({tp,i})).filter(Boolean),ci:0,qi:0,ans:{},title:tname(tp),back:back||"hub:kt-"+tp,hide:!!HS().khide};go("hub:caserun")}).catch(()=>toast("The cases could not load. Check your connection and try again."))}
/* runs before the hub's own click handler (window capture comes first), so a finished case can return to its topic list */
addEventListener("click",e=>{const T=x=>e.target.closest(x);let b;
 if(b=T("[data-kone]")){e.preventDefault();const [tp,i]=b.dataset.kone.split("|");kStart(tp,[+i]);return}
 if(b=T("[data-kpick]")){e.preventDefault();const [tp,i]=b.dataset.kpick.split("|");kStart(tp,[+i],"hub:case");return}
 if(b=T("[data-kall]")){e.preventDefault();const tp=b.dataset.kall;kStart(tp,KB(tp)[4].map((_,i)=>i));return}
 if(!CS)return;
 if(T("[data-kstem]")){CS.open=1;vKase();return}
 if(T("[data-khide]")){CS.hide=!CS.hide;HS().khide=CS.hide;save();vKase();return}
 if(T("[data-kshow]")){const c=CS.c[CS.ci];CS.shown=c.q[CS.qi].id;vKase();return}
 if(b=T("[data-kzoom]")){e.preventDefault();kZoom(b.dataset.kzoom);return}
 if(T("[data-hcnext]")){const c=CS.c[CS.ci];if(c&&c.bank&&CS.qi+1>=c.q.length&&CS.ci+1>=CS.c.length&&CS.back){e.stopImmediatePropagation();HS().k[c.id]={s:c.q.filter(q=>CS.ans[q.id]===q.c).length,n:c.q.length,t:Date.now()};studied();save();const back=CS.back;CS=null;go(back);return}
  if(c&&c.bank){CS.open=0;setTimeout(()=>{const n=document.querySelector(".k-info.now")||document.querySelector(".h-caseq:not(.done)");if(n)n.scrollIntoView({block:"start",behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"})},40)}}
},true);
/* full-screen view of a case's scan: pinch to zoom, Close or Back to leave */
function kZoom(k){let z=document.getElementById("kzoom");if(!z){z=document.createElement("div");z.id="kzoom";z.className="k-zoom";z.innerHTML=`<button type="button" class="k-zx">Close</button><img alt="">`;document.body.appendChild(z);
  z.addEventListener("click",e=>{if(e.target.closest(".k-zx")||e.target===z){z.classList.remove("on");document.body.classList.remove("k-noscroll")}})}
 z.querySelector("img").src=kimg(k);z.querySelector("img").alt="Case image, enlarged";z.classList.add("on");document.body.classList.add("k-noscroll");z.querySelector(".k-zx").focus()}
addEventListener("hashchange",()=>{const z=document.getElementById("kzoom");if(z&&z.classList.contains("on")){z.classList.remove("on");document.body.classList.remove("k-noscroll")}});
if(typeof cur!=="undefined"&&cur==="home")vToday();

})();
