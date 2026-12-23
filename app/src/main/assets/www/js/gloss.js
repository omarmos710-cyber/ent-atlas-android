/* Imaging lessons: short explanations for the terms a beginner has not met yet. The first use of each term in a lesson
   is underlined with dots; a tap opens a one or two line explanation. The viva list and the book list start folded. */
(function(){
const G=[
["non-EPI DWI|non-echo-planar DWI|non-echo-planar diffusion-weighted MRI|non-EPI","Non-EPI DWI","A slower kind of diffusion scan that does not distort near air and bone, so a cholesteatoma of about 3 mm can be seen. The older kind is called echo-planar (EPI)."],
["restricted diffusion|restricts diffusion|diffusion restriction","Restricted diffusion","Water cannot move freely, so the area is bright on DWI and dark on the ADC map. Think of cholesteatoma, pus or very cellular tumour."],
["DWI","DWI: diffusion-weighted imaging","An MRI sequence that shows how freely water moves. Always read it with the ADC map."],
["ADC map|ADC","ADC map","The partner of DWI. True restricted diffusion is bright on DWI and dark on ADC. If both are bright, it is only fluid (T2 shine-through)."],
["STIR","STIR","A fat-suppressed MRI sequence that looks like T2: fat is dark, water is bright. It cannot be used after gadolinium."],
["SPIR|SPAIR","SPIR and SPAIR","Two ways of making fat dark on MRI. For the reader they mean the same thing: fat-suppressed."],
["Dixon","Dixon","A way of separating fat from water on MRI. It gives several sets of pictures; read the one called \"water\" as the fat-suppressed scan."],
["FLAIR","FLAIR","A T2-type sequence in which clear fluid is made dark. Swelling and protein-rich fluid stay bright."],
["CISS|FIESTA|DRIVE","CISS, FIESTA, DRIVE","Brand names for very thin T2 slices of the inner ear. Fluid is white, and nerves are dark lines inside it."],
["Hounsfield units|Hounsfield unit|HU","Hounsfield units (HU)","The CT density scale. Air is -1000, fat about -100, water 0, soft tissue 30 to 60, fresh blood 60 to 80, bone several hundred and more."],
["cone-beam CT|cone beam CT|CBCT","Cone-beam CT","A small, low-dose CT for bone and teeth. It does not show soft tissue well enough to judge a tumour or an abscess."],
["partial volume|partial-volume","Partial volume","One picture element averages everything inside it, so thin bone can look missing when it is not."],
["flow voids|flow void","Flow void","Fast blood gives no signal on MRI, so a big vessel is a black dot or line."],
["Koos","Koos grade","Size of a vestibular schwannoma. 1: inside the canal. 2: into the angle. 3: touches the brainstem. 4: pushes it."],
["Shamblin","Shamblin group","How far a carotid body tumour surrounds the carotid. I: beside it. II: partly round it. III: fully round it, so vessel repair may be needed."],
["Jahrsdoerfer","Jahrsdoerfer score","Ten points read from the CT of a child with a closed ear canal. The higher the score, the better the chance that surgery helps hearing."],
["Pöschl","Pöschl plane","An oblique CT slice along the superior semicircular canal, so its whole ring shows on one picture."],
["Stenvers","Stenvers plane","An oblique CT slice across the superior semicircular canal, at right angles to the Pöschl plane."],
["NI-RADS","NI-RADS","A score for scans after treatment of a head and neck cancer. 1: no sign of cancer. 2: low suspicion. 3: high suspicion, biopsy. 4: known recurrence."],
["TI-RADS|ACR TI-RADS","TI-RADS","A points score for a thyroid nodule on ultrasound. The score and the size decide whether to take a needle sample."],
["Lund–Mackay|Lund-Mackay","Lund–Mackay score","Points for how full each sinus is on CT: 0 clear, 1 partly, 2 full. The outflow tract scores 0 or 2. The total is out of 24."],
["Keros","Keros type","Depth of the olfactory groove, which is the height of the thin lateral lamella. 1: 1 to 3 mm. 2: 4 to 7 mm. 3: 8 to 16 mm. Deeper means easier to break during surgery."],
["SUVmax|SUV","SUV","A number for how much tracer an area has taken up. It helps comparison, but no single value proves cancer."],
["FDG","FDG","Sugar with a radioactive label. Active tissue takes it up: cancer, but also infection, muscle in use and brown fat."],
["Deauville","Deauville score","A five-point scale for lymphoma on PET, compared with the liver and the blood in the chest."],
["Hopkins","Hopkins criteria","A five-point scale for PET-CT about 12 weeks after treatment. 1 to 3 count as clear, 4 and 5 as residual disease."],
["extranodal extension","Extranodal extension","Cancer has broken through the wall of a node. On the scan the edge is ragged or the fat and muscle beside it are invaded."],
["perineural spread","Perineural spread","Tumour creeps along a nerve. Look for a thick, bright nerve, a wide foramen, or lost fat at the foramen."]];
const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
function mark(root){for(const [forms,t] of G.map(g=>[g[0],g])){const re=new RegExp("(^|[^\\p{L}\\p{N}-])("+forms.split("|").map(esc).join("|")+")(?![\\p{L}\\p{N}])","u");
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.parentElement.closest("button,a,summary,h1,h2,h3,h4,th,svg,.gl,figcaption,script,style,.artoc,nav")?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});let n;
  while((n=w.nextNode())){const m=re.exec(n.nodeValue);if(!m)continue;const i=m.index+m[1].length,r=n.splitText(i);r.splitText(m[2].length);const b=document.createElement("button");b.type="button";b.className="gl";b.dataset.gl=G.indexOf(t);b.textContent=m[2];r.replaceWith(b);break}}}
let last=null;
const run=()=>{const d=document.querySelector('[data-clend^="im_"]');if(!d)return;const root=document.querySelector("#view .arart");if(!root||root===last||root.querySelector(".gl"))return;last=root;
  root.querySelectorAll("details.arsub").forEach(x=>{const h=x.querySelector("summary h3");if(h&&/^(Viva essentials|Books)/.test(h.textContent.trim()))x.open=false;if(h&&x.classList.contains("more")&&!h.querySelector(".moretag")&&!/^(Viva essentials|Books)/.test(h.textContent.trim()))h.insertAdjacentHTML("beforeend","<small class=\"moretag\">More detail</small>")});mark(root)};
new MutationObserver(run).observe(document.querySelector("#view")||document.body,{childList:true,subtree:true});
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-gl]");if(!b)return;const g=G[+b.dataset.gl];
  sheet(`<h3>${g[1]}</h3><p class="glt">${g[2]}</p>`,g[1])});
globalThis.GLOSS=G;
})();
