/* ENT Atlas dose calculator.
   Every dose rule lives in RULES below. A rule is used only after the user has checked it against
   a formulary and marked it verified (stored in ST.dver with the rule's fingerprint, so a changed
   rule needs re-verifying). The arithmetic is deterministic; the rules are the part to check. */
(function(){
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const r1=x=>x<1?Math.round(x*100)/100:x<10?Math.round(x*10)/10:x<200&&Math.abs(x*2-Math.round(x*2))<1e-6?Math.round(x*2)/2:Math.round(x);
const rm=x=>x<1?Math.round(x*100)/100:Math.round(x*10)/10;
const fmt=(x,u)=>u==="microgram"?(x>=1000?r1(x/1000)+" mg":r1(x)+" micrograms"):u==="units"?Math.round(x)+" units":u==="g"?r1(x)+" g":u==="ml"?rm(x)+" ml":u==="mmol"?r1(x)+" mmol":r1(x)+" mg";

/* kinds:
   kg   : dose = per*kg, capped at max; conc = [[label, amount per ml]]
   band : by age (months) [[from,to,dose,label?]]
   wb   : by weight (kg) [[from,to,{per|dose},maxday?]]
   fn   : custom function returning {lines,warn}
   la   : local anaesthetic maximum dose tool                                                   */
const RULES=[
 {id:"para_po",g:"Analgesia",d:"Paracetamol",art:"dr_para",ind:"Oral, child or adult",k:"fn",minAge:1,below:"Newborn babies have separate dosing.",
  rule:"From 3 months: 15 mg/kg per dose (maximum 1 g), every 4 to 6 hours, maximum 4 doses and 60 mg/kg (maximum 4 g) in 24 hours. At 1 and 2 months: 30 to 60 mg every 8 hours, maximum 60 mg/kg in 24 hours. Not for newborn babies.",
  fn:(kg,m)=>{const q=15*kg,d=Math.min(q,1000),day=["Maximum in 24 hours",fmt(Math.min(60*kg,4000),"mg")];if(m<3){const hi=Math.min(q,60),lo=Math.min(30,hi);return{lines:[["Dose",r1(lo)+" to "+r1(hi)+" mg"],["Frequency","every 8 hours"],day],amt:[["Dose",[lo,hi]]]}}
   return{lines:[["Dose",fmt(d,"mg")+(q>1000?" (capped at the 1000 mg maximum)":"")+" (15 mg/kg)"],["Frequency","every 4 to 6 hours, no more than 4 doses in 24 hours"],day],amt:[["Dose",d]]}}},
 {id:"para_iv",g:"Analgesia",d:"Paracetamol",art:"dr_para",ind:"Intravenous",k:"wb",u:"mg",bands:[[0,10.01,{per:10},30],[10.01,50.01,{per:15},60],[50.01,999,{dose:1000},null,"4 g, or 3 g with risk factors for liver damage"]],freq:"every 4 to 6 hours, over 15 minutes",conc:[["10 mg/ml",10]],minAge:1,below:"Newborn babies have separate dosing.",
  warnf:kg=>kg<=10?["Up to 10 kg the product information gives 7.5 mg/kg. The 10 mg/kg shown is the unlicensed BNF for Children dose: no more than 3 doses in 24 hours."]:[],
  rule:"Up to 10 kg: 10 mg/kg (maximum 30 mg/kg a day). Over 10 and up to 50 kg: 15 mg/kg (maximum 60 mg/kg a day). Over 50 kg: 1 g (maximum 4 g a day, or 3 g a day with risk factors for hepatotoxicity). Interval at least 4 hours."},
 {id:"ibu_po",g:"Analgesia",d:"Ibuprofen",art:"dr_nsaid",ind:"Oral, child or adult",k:"kg",per:10,u:"mg",max:400,freq:"every 6 to 8 hours",maxday:{per:30,max:2400},minAge:3,minWt:5,conc:[["100 mg/5 ml",20]],
  rule:"10 mg/kg per dose (maximum 400 mg) every 6 to 8 hours, maximum 30 mg/kg a day (maximum 2.4 g): in a child that is three full doses a day, not four. From 3 months and 5 kg."},
 {id:"morph_po",g:"Analgesia",d:"Morphine (oral immediate-release)",art:"dr_opioid",ind:"Child 1 to 12 years, severe pain, monitored",k:"fn",minAge:12,maxAge:155,fn:(kg,m)=>{const c=m>=72?10:5,q=0.2*kg,d=Math.min(q,c);return{lines:[["Dose",r1(d)+" mg"+(q>c?" (capped at the "+c+" mg maximum)":"")+" (0.2 mg/kg)"],["Volume of 10 mg/5 ml",rm(d/2)+" ml"],["Frequency","every 4 hours if needed"]]}},
  rule:"200 micrograms/kg per dose (maximum 5 mg at 1 to 5 years, 10 mg at 6 to 12 years), every 4 hours as needed; reduce by about half in obstructive sleep apnoea; monitored setting."},
 {id:"ondan",g:"Analgesia",d:"Ondansetron",art:"dr_ponv",ind:"Post-operative nausea, intravenous",k:"kg",per:0.1,u:"mg",max:4,freq:"single dose, over at least 30 seconds",minAge:1,conc:[["2 mg/ml",2]],
  rule:"100 micrograms/kg (maximum 4 mg) as a single dose."},

 {id:"amox_band",g:"Antibiotics",d:"Amoxicillin",art:"dr_amox",ind:"Oral, standard (age bands)",k:"band",u:"mg",bands:[[1,12,125],[12,60,250],[60,216,500],[216,1800,500]],freq:"three times daily",conc:[["125 mg/5 ml",25],["250 mg/5 ml",50]],minAge:1,warnf:(kg,m)=>m<3?["Under 3 months the Egyptian formulary gives less: 30 mg/kg a day in two doses, about "+r1(15*kg)+" mg twice daily."]:[],
  rule:"1 to 11 months 125 mg; 1 to 4 years 250 mg; 5 years and over 500 mg; three times daily."},
 {id:"amox_kg",g:"Antibiotics",d:"Amoxicillin",art:"dr_amox",ind:"Oral, severe infection",k:"kg",per:30,u:"mg",max:1000,freq:"three times daily",minAge:1,warnf:(kg,m)=>m<3?["Under 3 months the Egyptian formulary gives less: 30 mg/kg a day in two doses, about "+r1(15*kg)+" mg twice daily."]:[],conc:[["125 mg/5 ml",25],["250 mg/5 ml",50]],
  rule:"30 mg/kg per dose (maximum 1 g) three times daily."},
 {id:"coamox_iv",g:"Antibiotics",d:"Co-amoxiclav",art:"dr_coamox",ind:"Intravenous",k:"kg",per:30,u:"mg",max:1200,freq:"every 8 hours, over 3 to 4 minutes or as an infusion",minAge:3,minWt:4,below:"Under 3 months or under 4 kg: 30 mg/kg every 12 hours, by infusion only.",
  rule:"30 mg/kg of co-amoxiclav (combined) per dose (maximum 1.2 g) every 8 hours."},
 {id:"coamox_po",g:"Antibiotics",d:"Co-amoxiclav",art:"dr_coamox",ind:"Oral, every Egyptian strength",k:"fn",minAge:1,
  rule:"Doses count the amoxicillin part. 156 mg/5 ml (125/31), 312 mg/5 ml (250/62) and drops 62.5 mg/ml (50/12.5), three times daily: 1 month to 5 years 0.25 ml/kg of 125/31 (or 0.125 ml/kg of 250/62 or of the drops), 6 to 11 years 5 ml of 250/62 (or 10 ml of 125/31), doubled in severe infection. 228 mg/5 ml (200/28.5) and 457 mg/5 ml (400/57), twice daily, from 3 months and under 40 kg: 25 mg/kg a day, 45 mg/kg a day for ear, sinus or severe infection, at most 70 mg/kg a day and only from 2 years. 642.9 mg/5 ml (ES-600, 600/42.9), twice daily, 3 months to 12 years and up to 40 kg: 90 mg/kg a day. 12 years and over, or 40 kg and over: 625 mg (500/125) three times daily or 1 g (875/125) twice daily; 375 mg (250/125) three times daily only for mild infection and only from 40 kg. The strengths hold different amounts of clavulanate, so one never replaces another by weight. Under 3 months only 156 mg/5 ml or the drops.",
  fn:(kg,m)=>{const f=[],big=m>=144||kg>=40,Y="three times daily",T="twice daily",v=x=>rm(x)+" ml";
   if(kg<40&&m<144){const q=m<72?0.25*kg:10; /* ml of 125/31 */
    const four=(s,sub,k,b)=>f.push({s,sub,freq:Y,b,rows:[["Standard",v(q*k)],["Severe infection",v(2*q*k)]]});
    if(m<24)four("62.5 mg/ml drops","50/12.5 mg in 1 ml",.5,["Augmentin infant drops"]);
    four("156 mg/5 ml","125/31 mg in 5 ml",1,["Augmentin","E-Moxclav"]);
    if(m>=3)four("312 mg/5 ml","250/62 mg in 5 ml",.5,["Augmentin","Hibiotic","E-Moxclav","Curam"])}
   if(kg<40){
    const seven=(s,sub,c,b)=>f.push(m<3?{s,sub,b,no:"Not under 3 months: use the 156 strength."}:{s,sub,freq:T,b,rows:[["Standard",v(25*kg/2/c)],["Ear, sinus or severe",v(45*kg/2/c)],...(m>=24?[["Highest dose",v(70*kg/2/c)]]:[])]});
    seven("228 mg/5 ml","200/28.5 mg in 5 ml",40,["Augmentin Duo","Hibiotic N","Megamox","E-Moxclav","Clavimox","Curam","Augram"]);
    seven("457 mg/5 ml","400/57 mg in 5 ml",80,["Augmentin","Hibiotic N","Megamox","E-Moxclav","Clavimox","Curam","Augram"])}
   if(kg<=40&&m<156)f.push(m<3?{s:"642.9 mg/5 ml (ES-600)",sub:"600/42.9 mg in 5 ml",b:["Augmentin ES-600"],no:"Not under 3 months."}:{s:"642.9 mg/5 ml (ES-600)",sub:"600/42.9 mg in 5 ml",freq:T,b:["Augmentin ES-600","Hibiotic N 600","Megamox ES","E-Moxclav","Clavimox","Curam","Augram"],rows:[["High dose",v(45*kg/120)]],hint:"For otitis media after a recent antibiotic or with resistant pneumococcus."});
   if(big){f.push({s:"625 mg tablet",sub:"500/125 mg",freq:Y,b:["Augmentin","Hibiotic","Megamox","E-Moxclav","Curam","Clavimox"],rows:[["Dose","1 tablet"]]},
     {s:"1 g tablet",sub:"875/125 mg",freq:T,b:["Augmentin","Hibiotic","Megamox","E-Moxclav","Curam","Clavimox","Augram"],rows:[["Dose","1 tablet"]]},
     ...(kg<40?[]:[{s:"375 mg tablet",sub:"250/125 mg",freq:Y,b:["Hibiotic"],rows:[["Mild infection only","1 tablet"]],hint:"Two of these are not one 625 mg tablet: the clavulanate would be doubled."}]));
    if(kg>=40)f.push({s:"312 mg/5 ml",sub:"250/62 mg in 5 ml",freq:Y,b:["Augmentin","Hibiotic","E-Moxclav","Curam"],rows:[["If tablets cannot be swallowed","10 ml"]]})}
   return{lines:[],forms:f,warn:big&&kg<40?["12 years or over but under 40 kg: NICE doses by age (tablets), the product information by weight (suspensions). Both are shown."]:[],
    note:"The number on an Egyptian pack adds the two drugs together. Use the line of the bottle in your hand, and do not swap strengths by weight. Below a creatinine clearance of 30 ml/min use only the 156, 312 or 625 mg strengths, at a reduced dose."}}},
 {id:"penv",g:"Antibiotics",d:"Phenoxymethylpenicillin",art:"dr_penv",ind:"Oral (age bands)",k:"band",u:"mg",bands:[[1,12,62.5],[12,72,125],[72,144,250],[144,1800,500]],freq:"four times daily",conc:[["125 mg/5 ml",25],["250 mg/5 ml",50]],
  rule:"1 to 11 months 62.5 mg; 1 to 5 years 125 mg; 6 to 11 years 250 mg; 12 years and over 500 mg; four times daily."},
 {id:"benpen",g:"Antibiotics",d:"Benzylpenicillin",art:"dr_penv",ind:"Intravenous",k:"kg",u:"mg",rows:[["Standard",25,1000],["Severe infection",50,2400]],freq:"every 6 hours; every 4 to 6 hours in severe infection",minAge:1,
  ad:{when:(kg,m)=>m>=144,rows:[["Standard",[600,1200]],["Severe infection",2400]],freq:"every 6 hours; every 4 hours in severe infection"},
  rule:"1 month to 11 years: 25 mg/kg per dose every 6 hours (maximum 1 g, 4 g a day); 50 mg/kg every 4 to 6 hours in severe infection (maximum 2.4 g). 12 years and over: 600 mg to 1.2 g every 6 hours; 2.4 g every 4 hours in severe infection. Give more than 1.2 g slowly, 300 mg a minute at most."},
 {id:"clari",g:"Antibiotics",d:"Clarithromycin",art:"dr_clari",ind:"Oral (weight bands)",k:"wb",u:"mg",bands:[[0,8,{per:7.5},null],[8,12,{dose:62.5},null],[12,20,{dose:125},null],[20,30,{dose:187.5},null],[30,40.01,{dose:250},null],[40.01,999,{lo:250,dose:500},null]],freq:"twice daily",minAge:1,conc:[["125 mg/5 ml",25],["250 mg/5 ml",50]],
  rule:"Under 8 kg 7.5 mg/kg; 8 to 11 kg 62.5 mg; 12 to 19 kg 125 mg; 20 to 29 kg 187.5 mg; 30 to 40 kg 250 mg; over 40 kg 250 to 500 mg; twice daily."},
 {id:"cefalex",g:"Antibiotics",d:"Cefalexin",art:"dr_cefal",ind:"Oral",k:"kg",u:"mg",rows:[["Standard",12.5,500],["Severe infection",25,1000]],freq:"twice daily",minAge:1,
  rule:"12.5 mg/kg per dose (maximum 500 mg) twice daily; 25 mg/kg (maximum 1 g) in severe infection."},
 {id:"fluclox",g:"Antibiotics",d:"Flucloxacillin",art:"dr_fluclox",ind:"Oral (age bands)",k:"band",u:"mg",bands:[[1,24,"62.5 to 125"],[24,120,"125 to 250"],[120,216,"250 to 500"],[216,1800,"500 to 1000"]],freq:"four times daily, on an empty stomach",conc:[["125 mg/5 ml",25],["250 mg/5 ml",50]],
  rule:"1 month to 1 year 62.5 to 125 mg; 2 to 9 years 125 to 250 mg; 10 to 17 years 250 to 500 mg; adults 500 mg to 1 g; four times daily."},
 {id:"clinda",g:"Antibiotics",d:"Clindamycin",art:"dr_clinda",ind:"Oral",k:"kg",u:"mg",rows:[["Lower dose",3,300],["Upper dose",6,450]],freq:"four times daily",minAge:1,
  ad:{when:(kg,m)=>m>=144,rows:[["Standard",[150,300]],["Severe infection",[300,450]]],freq:"four times daily"},
  rule:"1 month to 11 years: 3 to 6 mg/kg per dose (maximum 450 mg) four times daily. 12 years and over: 150 to 300 mg four times daily, 300 to 450 mg in severe infection."},
 {id:"metro_po",g:"Antibiotics",d:"Metronidazole",art:"dr_metro",ind:"Oral",k:"kg",per:7.5,u:"mg",max:400,freq:"three times daily",minAge:2,below:"Under 2 months: 7.5 mg/kg every 12 hours.",conc:[["200 mg/5 ml",40]],
  rule:"7.5 mg/kg per dose (maximum 400 mg) three times daily from 2 months of age; under 8 weeks every 12 hours only."},
 {id:"metro_iv",g:"Antibiotics",d:"Metronidazole",art:"dr_metro",ind:"Intravenous",k:"kg",per:7.5,u:"mg",max:500,freq:"every 8 hours, over 20 to 60 minutes",minAge:2,below:"Under 2 months: 7.5 mg/kg every 12 hours.",conc:[["5 mg/ml",5]],
  rule:"7.5 mg/kg per dose (maximum 500 mg) every 8 hours from 2 months of age; under 8 weeks every 12 hours only."},
 {id:"ceftri",g:"Antibiotics",d:"Ceftriaxone",art:"dr_ceftri",ind:"Intravenous, standard",k:"kg",u:"mg",rows:[["Standard",50,2000],["Severe infection",80,2000]],freq:"once daily, over at least 30 minutes",minAge:1,below:"Newborn babies need separate dosing, and never with intravenous calcium.",
  ad:{when:kg=>kg>=50,rows:[["Dose",[1000,2000]]],freq:"once daily"},
  rule:"Under 50 kg: 50 to 80 mg/kg once daily (maximum 2 g); 50 kg and over, and adults: 1 to 2 g once daily. Never with intravenous calcium at the same time; contraindicated in newborn babies who need calcium."},
 {id:"ceftri_men",g:"Antibiotics",d:"Ceftriaxone",art:"dr_ceftri",ind:"Intravenous, meningitis and intracranial infection",k:"kg",u:"mg",rows:[["Lower dose",80,4000],["Upper dose",100,4000]],freq:"once daily, over at least 30 minutes",minAge:1,below:"Newborn babies need separate dosing, and never with intravenous calcium.",
  ad:{when:kg=>kg>=50,rows:[["Dose",2000]],freq:"every 12 hours"},
  rule:"Under 50 kg: 80 to 100 mg/kg once daily (maximum 4 g). 50 kg and over, and adults: 2 g every 12 hours."},
 {id:"ceftaz",g:"Antibiotics",d:"Ceftazidime",art:"dr_ceftaz",ind:"Intravenous",k:"kg",u:"mg",rows:[["Lower dose",100/3,2000],["Upper dose",50,2000]],freq:"every 8 hours",minAge:2,below:"Up to 2 months: 25 to 60 mg/kg a day in two doses.",
  ad:{when:kg=>kg>=40,rows:[["Dose",[1000,2000]]],freq:"every 8 hours (not more than 3 g a day over 80 years)"},
  rule:"Over 2 months and under 40 kg: 100 to 150 mg/kg a day in three doses, 33 to 50 mg/kg per dose (maximum 6 g a day). 40 kg and over, and adults: 1 to 2 g every 8 hours. Reduce in renal impairment."},
 {id:"cipro_po",g:"Antibiotics",d:"Ciprofloxacin",art:"dr_cipro",ind:"Oral (child: specialist use)",k:"kg",u:"mg",rows:[["Standard",10,500],["Severe infection",20,750]],freq:"twice daily",minAge:12,below:"The product information reports no trial experience under 1 year: specialist advice only.",
  ad:{when:(kg,m)=>m>=216,rows:[["Dose",[500,750]]],freq:"twice daily (750 mg in necrotising otitis externa)"},
  rule:"1 to 17 years, only where benefit outweighs risk: 10 mg/kg twice daily (maximum 500 mg), 20 mg/kg in severe infection (maximum 750 mg). Adults: 500 to 750 mg twice daily; 750 mg in necrotising otitis externa."},
 {id:"gent",g:"Antibiotics",d:"Gentamicin",art:"dr_gent",ind:"Intravenous once-daily dose",k:"kg",per:7,u:"mg",freq:"once daily; interval and later doses by levels and your local nomogram",minAge:1,
  ad:{when:(kg,m)=>m>=216,rows:[["Lower dose",kg=>5*kg],["Upper dose",kg=>7*kg]],freq:"once daily; interval and later doses by levels and your local nomogram"},
  rule:"Child 7 mg/kg once daily; adult 5 to 7 mg/kg once daily (UK product information: 6 mg/kg at most). In obesity use adjusted body weight: ideal weight plus 0.4 of the excess. Check levels and renal function; no interval or nomogram is calculated here."},

 {id:"dex_croup",g:"Steroids",d:"Dexamethasone",art:"dr_dexa",ind:"Croup, single oral dose",k:"fn",minAge:1,
  rule:"150 micrograms/kg as a single dose; up to 600 micrograms/kg in severe croup (maximum 12 mg).",
  fn:kg=>({lines:[["Standard",r1(Math.min(0.15*kg,12))+" mg"],["Severe croup",r1(Math.min(0.6*kg,12))+" mg"+(0.6*kg>12?" (capped at 12 mg)":"")],["Frequency","single dose"]],amt:[["Standard",Math.min(0.15*kg,12)],["Severe croup",Math.min(0.6*kg,12)]]})},
 {id:"dex_tons",g:"Steroids",d:"Dexamethasone",art:"dr_dexa",ind:"Tonsillectomy, intravenous at induction",k:"kg",per:0.15,u:"mg",max:8,freq:"single dose",minAge:1,
  rule:"150 micrograms/kg intravenously at induction (maximum 8 mg)."},
 {id:"dex_men",g:"Steroids",d:"Dexamethasone",art:"dr_dexa",ind:"Bacterial meningitis, with first antibiotic",k:"kg",per:0.15,u:"mg",max:10,freq:"every 6 hours; for 4 days only if pneumococcal or Haemophilus influenzae type b, otherwise stop",minAge:3,
  rule:"150 micrograms/kg (maximum 10 mg) every 6 hours, started with or just before the first antibiotic dose (up to 12 hours after). Continue for 4 days if pneumococcal or Haemophilus influenzae type b; stop if another cause is proved. From 3 months."},
 {id:"pred",g:"Steroids",d:"Prednisolone",art:"dr_pred",ind:"Sudden hearing loss and similar high-dose courses",k:"kg",per:1,u:"mg",max:60,freq:"once daily in the morning",minAge:1,
  rule:"1 mg/kg once daily (maximum 60 mg)."},

 {id:"adr_im",g:"Emergency",d:"Adrenaline 1:1,000",art:"dr_adren",ind:"Anaphylaxis, intramuscular",k:"band",u:"microgram",bands:[[0,6,"100 to 150"],[6,72,150],[72,144,300],[144,1800,500]],freq:"anterolateral thigh; repeat after 5 minutes if no better",conc:[["1 mg/ml (1:1,000)",1000]],warnf:(kg,m)=>m>=144&&m<216?["300 micrograms if small or prepubertal."]:[],
  rule:"Under 6 months 100 to 150 micrograms; 6 months to 6 years 150 micrograms; 6 to 12 years 300 micrograms; over 12 years and adults 500 micrograms; intramuscular, repeat after 5 minutes. A child over 12 who is small or prepubertal: 300 micrograms."},
 {id:"adr_neb",g:"Emergency",d:"Adrenaline 1:1,000",art:"dr_adren",ind:"Croup or stridor, nebulised",k:"kg",per:400,u:"microgram",max:5000,freq:"repeat after 30 minutes if needed; observe at least 2 to 4 hours",conc:[["1 mg/ml (1:1,000)",1000]],minAge:1,
  rule:"400 micrograms/kg (0.4 ml/kg of 1:1,000), maximum 5 mg (5 ml), nebulised; may repeat after 30 minutes."},
 {id:"lipid",g:"Emergency",d:"Lipid emulsion 20%",art:"dr_lido",ind:"Local anaesthetic toxicity",k:"fn",warnf:kg=>kg>70?["Over 70 kg: in marked obesity use ideal weight. Some hospitals stop at the 70 kg figures: 105 ml bolus, 840 ml in total."]:[],
  rule:"1.5 ml/kg bolus over 1 minute, then 15 ml/kg/hour; up to two further boluses at 5-minute intervals and the rate may be doubled; maximum cumulative 12 ml/kg.",
  fn:kg=>({lines:[["Bolus",rm(1.5*kg)+" ml over 1 minute"],["Infusion",rm(15*kg)+" ml/hour"],["Doubled rate",rm(30*kg)+" ml/hour"],["Cumulative maximum",rm(12*kg)+" ml"]]})},
 {id:"cagluc",g:"Emergency",d:"Calcium gluconate 10%",art:"dr_calc",ind:"Acute symptomatic hypocalcaemia, intravenous",k:"fn",needAge:1,
  rule:"Child: 0.5 ml/kg of 10% (0.11 mmol/kg), maximum 20 ml, over 5 to 10 minutes and no faster than 1 ml a minute, with ECG monitoring. Adult: 10 to 20 ml of 10% diluted in 50 to 100 ml over 10 minutes, then infusion by protocol.",
  fn:(kg,m)=>kg>=40&&m>=216?{lines:[["Bolus","10 to 20 ml of 10% diluted in 50 to 100 ml of 5% glucose or saline over 10 minutes"],["Then","infusion by local protocol (for example 100 ml of 10% in 1 litre, titrated)"]]}:{lines:[["Bolus",rm(Math.min(0.5*kg,20))+" ml of 10%"+(0.5*kg>20?" (capped at 20 ml)":"")],["Calcium",r1(Math.min(0.11*kg,4.4))+" mmol"],["Rate",(Math.min(0.5*kg,20)>10?"over at least "+Math.ceil(Math.min(0.5*kg,20))+" minutes":"over 5 to 10 minutes")+", no faster than 1 ml a minute, ECG monitoring"]]}},
 {id:"txa_iv",g:"Bleeding",d:"Tranexamic acid",art:"dr_txa",ind:"Intravenous",k:"kg",u:"mg",rows:[["Standard",10,1000],["Major bleeding, first dose",15,1000]],freq:"standard dose two or three times daily; the 15 mg/kg dose once, over 10 minutes",minAge:1,
  ad:{when:(kg,m)=>m>=216,rows:[["Dose",[500,1000]]],freq:"two or three times daily, no faster than 1 ml (100 mg) a minute; major bleeding: 1 g over 10 minutes"},
  rule:"Child: 10 mg/kg (maximum 1 g) two or three times daily; in major bleeding 15 mg/kg once (maximum 1 g) over 10 minutes. Adult: 500 mg to 1 g two or three times daily. No faster than 100 mg a minute. Licensed from 1 year. Reduce in renal impairment."},
 {id:"txa_po",g:"Bleeding",d:"Tranexamic acid",art:"dr_txa",ind:"Oral",k:"kg",u:"mg",rows:[["Lower dose",15,1500],["Upper dose",25,1500]],freq:"two or three times daily",minAge:1,
  ad:{when:(kg,m)=>m>=216,rows:[["Dose",[1000,1500]]],freq:"two or three times daily (nosebleeds: 1 g three times daily for 7 days)"},
  rule:"Child: 15 to 25 mg/kg (maximum 1.5 g) two or three times daily. Adult: 1 to 1.5 g two or three times daily; recurrent nosebleeds 1 g three times daily for 7 days. Reduce in renal impairment."},
 {id:"ddavp",g:"Bleeding",d:"Desmopressin",art:"dr_ddavp",ind:"Bleeding disorders, intravenous or subcutaneous",k:"kg",per:0.3,u:"microgram",max:20,freq:"over 20 to 30 minutes; repeat every 12 to 24 hours only with sodium checks",minAge:24,
  rule:"0.3 micrograms/kg (maximum 20 micrograms) over 20 to 30 minutes. Not under 2 years. Fluid restriction and sodium monitoring."},
 {id:"pcc",g:"Bleeding",d:"Prothrombin complex concentrate",art:"dr_rev",ind:"Warfarin reversal, life-threatening bleeding",k:"fn",inr:true,
  rule:"By INR: 2.0 to 3.9: 25 units/kg; 4.0 to 6.0: 35 units/kg; over 6.0: 50 units/kg; maximum 5,000 units (dose weight capped at 100 kg). Give with intravenous vitamin K 5 to 10 mg.",
  fn:(kg,m,x)=>{const i=x.inr;if(!i)return{lines:[["Enter the INR",""]]};if(i<2)return{lines:[["INR below 2.0","PCC dosing by this table does not apply; discuss with haematology"]]};const per=i<4?25:i<=6?35:50;const d=Math.min(per*Math.min(kg,100),5000);return{lines:[["Dose",Math.round(d)+" units ("+per+" units/kg)"],["With","vitamin K 5 to 10 mg intravenously"]]}}},
 {id:"protam",g:"Bleeding",d:"Protamine",art:"dr_rev",ind:"Reversal of unfractionated heparin",k:"fn",hep:true,
  rule:"After one intravenous dose of heparin, per 100 units: 1 mg within 30 minutes, 0.5 to 0.75 mg at 30 to 60 minutes, 0.375 to 0.5 mg at 1 to 2 hours, 0.25 to 0.375 mg after 2 hours. Heparin infusion: stop it and give 25 to 50 mg. Maximum 50 mg per dose, slowly intravenously over about 10 minutes.",
  fn:(kg,m,x)=>{if(!x.hep)return{lines:[["Enter heparin units",""]]};const h=x.hep/100,c=v=>r1(Math.min(v*h,50)),t=(a,b)=>c(a)===c(b)?c(a)+" mg":c(a)+" to "+c(b)+" mg";
   return{lines:[["Within 30 minutes",c(1)+" mg"],["30 to 60 minutes",t(.5,.75)],["1 to 2 hours",t(.375,.5)],["After 2 hours",t(.25,.375)],["Rate","slow intravenous injection over about 10 minutes, never more than 50 mg at once"],["Heparin infusion","stop it; 25 to 50 mg, guided by the APTT"]]}}},

 {id:"propr",g:"Special",d:"Propranolol",art:"dr_propr",ind:"Infantile haemangioma",k:"fn",minAge:1,maxAge:60,minWt:2,
  rule:"As licensed: 0.5 mg/kg twice daily for 1 week, 1 mg/kg twice daily for 1 week, then 1.5 mg/kg twice daily, at least 9 hours apart, with feeds. Some hospitals stay at 2 mg/kg a day or divide the day into three doses. Not in preterm babies before a corrected age of 5 weeks, under 2 kg, or with asthma or previous bronchospasm. Licensed to start from 5 weeks to 5 months of age.",
  warnf:(kg,m)=>m<2?["Not before 5 weeks of age, corrected for prematurity."]:m>5?["Licensed to start from 5 weeks to 5 months of age."]:[],
  fn:kg=>({lines:[["Week 1",r1(0.5*kg)+" mg twice daily (1 mg/kg a day)"],["Week 2",r1(kg)+" mg twice daily (2 mg/kg a day)"],["From week 3",r1(1.5*kg)+" mg twice daily (3 mg/kg a day)"],["With","feeds, at least 9 hours apart; stop if not feeding, unwell or wheezing"],["Do not use","before a corrected age of 5 weeks, under 2 kg, or with asthma or previous bronchospasm"]]})},
 {id:"la",g:"Local anaesthetic",d:"Local anaesthetic maximum dose",art:"dr_lido",ind:"Lidocaine, bupivacaine, levobupivacaine, prilocaine, cocaine; combined use",k:"la",
  rule:"Lidocaine plain 3 mg/kg (maximum 200 mg), with adrenaline 7 mg/kg (maximum 500 mg); bupivacaine 2 mg/kg (maximum 150 mg); levobupivacaine 2 mg/kg (maximum 150 mg); prilocaine 6 mg/kg (maximum 400 mg); cocaine topical 1.5 mg/kg (maximum 100 mg), adults only. Under 6 months give half. Doses of different agents are additive as fractions of each maximum."},
];
/* Egyptian products, by rule. liq: [strength, amount per ml, brands]; sol: [name, amount in one, brands, unit]; vial: [name, amount, brands].
   Strengths were read on Egyptian price listings (Dwaprices, Vezeeta, company lists), October 2026 to January 2027.
   They add volumes to a dose; they are not part of the dose rule, so changing them does not undo a verification. */
const AMOX={liq:[["125 mg/5 ml",25,["E-Mox","Amoxil","Hiconcil"]],["250 mg/5 ml",50,["E-Mox","Amoxil"]],["400 mg/5 ml",80,["Ibiamox"]]],sol:[["500 mg capsule",500,["E-Mox","Amoxil","Ibiamox","Hiconcil"],"capsule"],["1 g tablet",1000,["Amoxicillin Stada"],"tablet"]],note:"The Egyptian formulary 2023 also lists 200 mg/5 ml and drops of 100 mg/ml."};
const CEFT={vial:[["250 mg vial",250,["Epicephin"]],["500 mg vial",500,["Epicephin","Ceftriaxone Sandoz","Cefaxone"]],["1 g vial",1000,["Rocephin","Epicephin","Ceftriaxone Sandoz","Cefaxone"]],["2 g vial",2000,["Epicephin","Cefaxone"]]],note:"Packs for the vein and for the muscle are sold separately: use the one labelled for the vein."};
const DEXA={liq:[["8 mg/2 ml ampoule",4,["Fortecortin","Epidron","Dexamethasone Amriya","Dexamethasone-MUP","Dexamethasone EIPICO"]]],note:"EIPICO and MUP state the 8 mg as dexamethasone phosphate, which is about 6.6 mg of dexamethasone. If your protocol counts dexamethasone, as the BNF does, the volume is about one fifth larger."};
const EG={
 para_po:{liq:[["120 mg/5 ml",24,["Panadol Baby and Infant","Paramol","Cetamol","Pyral"]],["150 mg/5 ml",30,["Abimol"]],["250 mg/5 ml",50,["Cetal","Temporal"]],["100 mg/ml drops",100,["Cetal drops"]]],sol:[["500 mg tablet",500,["Cetal","Panadol Advance","Abimol","Paramol"],"tablet"],["1 g tablet",1000,["Cetal","Temporal"],"tablet"]],note:"The drops are at least twice as strong as any of the syrups: never measure them as syrup. Suppositories (Cetal 120 and 300 mg, Paramol 125 mg, Abimol 300 mg) are not calculated here."},
 para_iv:{liq:[["1 g/100 ml vial",10,["Perfalgan","Paracpimol","Gampyrcetal"]]]},
 ibu_po:{liq:[["100 mg/5 ml",20,["Brufen","Marcofen","Ultrafen","Mafo","Ibucalmin","Nova-profen"]],["200 mg/5 ml",40,["Contafever N"]]],sol:[["400 mg tablet",400,["Brufen"],"tablet"]]},
 morph_po:{note:"No oral morphine could be confirmed on the Egyptian market. The Misr ampoule (10 mg/ml) is for injection: this is an oral dose, so do not inject it."},
 ondan:{liq:[["4 mg/2 ml ampoule",2,["Zofran","Danset"]]]},
 amox_band:AMOX,amox_kg:AMOX,
 coamox_iv:{vial:[["600 mg vial",600,["Augmentin"]],["1.2 g vial",1200,["Augmentin","Curam"]]]},
 penv:{liq:[["400,000 units/5 ml (250 mg)",50,["Ospen"]]],note:"Ospen tablets hold 1 and 1.5 million units (about 625 and 940 mg), so they do not match these doses. The Egyptian formulary 2023 lists only the tablets, so the suspension may be hard to find."},
 benpen:{vial:[["1 million unit vial (600 mg)",600,["Aqua-pen","Solupen","Benzyl penicillin Misr"]]]},
 clari:{liq:[["125 mg/5 ml",25,["Klacid","Klarimix"]],["250 mg/5 ml",50,["Klacid","Klarimix","Clarikan","Bedrevida"]]],sol:[["250 mg tablet",250,["Klacid","Klarimix","Clarithro"],"tablet"],["500 mg tablet",500,["Klacid","Clarithro","Clarimycin"],"tablet"]],note:"SR and XL tablets have their own once-daily dose and are not shown."},
 cefalex:{note:"The Egyptian formulary 2023 also lists 125 mg/5 ml: double the volume shown for 250 mg/5 ml.",liq:[["250 mg/5 ml",50,["Ceporex","Keflex","Neocef"]]],sol:[["250 mg capsule",250,["Keflex"],"capsule"],["500 mg capsule or tablet",500,["Keflex","Neocef","Ceporex"],"capsule or tablet"]]},
 fluclox:{note:"No flucloxacillin alone could be confirmed in Egypt. Flumox, Floxamo and Flucamox also contain amoxicillin: a Flumox 500 mg capsule holds only 250 mg of flucloxacillin, so do not use these doses for them."},
 clinda:{sol:[["150 mg capsule",150,["Dalacin C","Clindam","Clinacyn","Mepaclind"],"capsule"],["300 mg capsule",300,["Dalacin C","Clindam","Clinacyn","Mepaclind"],"capsule"]],note:"No oral liquid could be confirmed in Egypt."},
 metro_po:{liq:[["125 mg/5 ml",25,["Flagyl","Amrizole","Dumozol","Entophar"]],["200 mg/5 ml",40,["Flagellat Forte"]]],sol:[["250 mg tablet",250,["Flagyl","Amrizole"],"tablet"],["500 mg tablet",500,["Flagyl","Amrizole","Dumozol"],"tablet"]],note:"Egyptian tablets are 250 and 500 mg, not the 400 mg of this rule. The Egyptian formulary gives adults 500 mg every 8 hours: one 500 mg tablet."},
 metro_iv:{liq:[["500 mg/100 ml bottle",5,["Flagyl","Amrizole","Flazol"]]]},
 ceftri:CEFT,ceftri_men:CEFT,
 ceftaz:{vial:[["250 mg vial",250,["Cefidime","Fortazedim","Cefzim"]],["500 mg vial",500,["Fortum","Cefidime","Fortazedim","Ceftidin"]],["1 g vial",1000,["Fortum","Cefidime","Fortazedim","Ceftidin"]],["2 g vial",2000,["Cefidime","Cefzim"]]]},
 cipro_po:{sol:[["250 mg tablet",250,["Ciprobay","Ciprofar"],"tablet"],["500 mg tablet",500,["Ciprobay","Ciprofar","Ciprocin"],"tablet"],["750 mg tablet",750,["Ciprobay","Ciprofar","Ciprocin"],"tablet"]],note:"No oral liquid could be confirmed in Egypt."},
 gent:{liq:[["80 mg/2 ml ampoule",40,["Garamycin","Gentamicin Memphis"]]]},
 dex_croup:{note:"Deltasone syrup is half as strong (0.25 mg/5 ml): double the volume.",liq:[["0.5 mg/5 ml syrup",0.1,["Orazone","Dexamethasone Memphis"]]],sol:[["0.5 mg tablet",0.5,["Dexazone","Orazone"],"tablet"]]},
 dex_tons:DEXA,dex_men:DEXA,
 pred:{liq:[["5 mg/5 ml syrup",1,["Predsol","Pedicort"]],["15 mg/5 ml syrup",3,["Predsol Forte"]]],sol:[["5 mg tablet",5,["Hostacortin H","Solupred Oro","Disprelone"],"tablet"],["20 mg tablet",20,["Solupred Oro","Epicopred","Disprelone"],"tablet"]]},
 adr_im:{liq:[["1 mg/ml ampoule",1000,["Adrenaline-CID","Epinephrine-Misr","Adrenamax","Epinephrine-Memphis"]],["0.25 mg/ml ampoule",250,["Epinephrine-Misr"]]],note:"Two strengths are sold under the same Misr name: read the ampoule before drawing up."},
 adr_neb:{liq:[["1 mg/ml ampoule",1000,["Adrenaline-CID","Epinephrine-Misr","Adrenamax","Epinephrine-Memphis"]]],note:"Epinephrine-Misr is also sold as 0.25 mg/ml: do not use that one for this dose."},
 cagluc:{note:"Calcionate and the Misr \"calcium gluconate\" ampoule are listed as mixtures with calcium levulinate. Match the calcium (mmol) printed on the ampoule, not the volume. Never use 10% calcium chloride by this volume: it holds about three times as much calcium."},
 txa_iv:{liq:[["500 mg/5 ml ampoule",100,["Kapron","Hemoxamine","Hemokapron"]]]},
 txa_po:{sol:[["500 mg tablet",500,["Kapron","Hemoxamine","Hemokapron"],"tablet"],["650 mg tablet",650,["Kapron"],"tablet"]]},
 ddavp:{liq:[["4 micrograms/ml ampoule",4,["Minirin"]]],note:"Dilute it and give it as an infusion: this ampoule is too weak to give this dose under the skin. The Egyptian nasal sprays (10 micrograms a dose) are not for bleeding."},
 pcc:{note:"No four-factor product could be confirmed on the Egyptian market: ask the blood bank what is available."},
 protam:{note:"Protam (EIPICO) is listed as 10 mg and 20 mg. Read the volume on the label."},
 propr:{note:"No infant oral solution could be confirmed in Egypt. Inderal, Indolol and Prolol are adult tablets of 10 and 40 mg: a pharmacist has to prepare this dose. The licensed dose counts propranolol base: 10 mg of the hydrochloride in a tablet is 8.8 mg of base."},
 la:{note:"In Egypt: lidocaine 2% (Alexandria) = 20 mg/ml; lidocaine 10% spray (Xylocaine) = 10 mg a puff; bupivacaine 0.5% (Markyrene, Bucain) = 5 mg/ml; levobupivacaine (Chirocaine) 2.5, 5 and 7.5 mg/ml."}
};
const LA=[["lido","Lidocaine plain",3,200],["lidoa","Lidocaine with adrenaline",7,500],["bupi","Bupivacaine",2,150],["levo","Levobupivacaine",2,150],["prilo","Prilocaine",6,400],["coc","Cocaine (topical)",1.5,100]];
const BY={};RULES.forEach(r=>BY[r.id]=r);
const fp=r=>{let h=0;const s=r.rule;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return (h>>>0).toString(36)};
const DV=()=>(ST.dver=ST.dver||{});
const ver=r=>{const v=DV()[r.id];return v&&v.f===fp(r)?v:null};
const P=window.DCSTATE=window.DCSTATE||{kg:"",y:"",mo:"",sel:"",inr:"",hep:"",la:{}};

/* plausibility: APLS weight estimate for children */
function est(m){return m<12?0.5*m+4:m<72?2*(m/12)+8:m<=144?3*(m/12)+7:null}
const ageNeeded=r=>r.k==="band"||r.minAge!=null||r.maxAge!=null||!!r.needAge;
/* outside its age or weight limits a rule gives no dose */
const outside=(r,kg,m)=>(m==null&&ageNeeded(r))||(m!=null&&((r.minAge!=null&&m<r.minAge)||(r.maxAge!=null&&m>r.maxAge)))||(r.minWt&&kg<r.minWt);
function checks(kg,m,r){const w=[];
 if(!(kg>0))return ["Enter a weight."];
 if(kg<0.5||kg>250)w.push("The weight looks wrong. Check it.");
 const e=est(m);if(m!=null&&e&&(kg<0.6*e||kg>1.8*e))w.push("The weight is far from the expected weight for this age (about "+Math.round(e)+" kg). Check both.");
 if(r.minAge!=null&&m!=null&&m<r.minAge)w.push("No dose shown: below the minimum age for this rule ("+(r.minAge<12?r.minAge+(r.minAge>1?" months":" month"):r.minAge/12+(r.minAge>12?" years":" year"))+")."+(r.below?" "+r.below:""));
 if(r.maxAge!=null&&m!=null&&m>r.maxAge)w.push("No dose shown: above the age range this rule is written for.");
 if(r.minWt&&kg<r.minWt)w.push("No dose shown: below the minimum weight for this rule ("+r.minWt+" kg)."+(r.below&&!(m<r.minAge)?" "+r.below:""));
 if(m==null&&ageNeeded(r))w.push("Enter the age.");
 return w}
function vols(dose,r){if(!r.conc||(EG[r.id]&&EG[r.id].liq)||typeof dose!=="number")return [];return r.conc.map(([l,c])=>["Volume of "+l,fmt(dose/c,"ml")])}
function compute(r,kg,m,x){
 const ad=r.ad&&r.ad.when(kg,m)?r.ad:null,val=d=>Array.isArray(d)?fmt(d[0],r.u)+" to "+fmt(d[1],r.u):fmt(d,r.u);
 if(ad){const A=ad.rows.map(([l,d])=>[l,typeof d==="function"?d(kg):d]);return {lines:[...A.map(([l,d])=>[l,val(d)]),["Frequency",ad.freq]],amt:A}}
 if(r.k==="kg"){const A=[],L=(r.rows||[["Dose",r.per,r.max]]).map(([l,per,max])=>{const raw=per*kg,d=max!=null?Math.min(raw,max):raw;A.push([l,d]);return [l,fmt(d,r.u)+(max!=null&&raw>max?" (capped at the "+fmt(max,r.u)+" maximum)":"")+" ("+r1(per)+" "+(r.u==="microgram"?"micrograms":r.u)+"/kg)"]});
  if(!r.rows)L.push(...vols(A[0][1],r));L.push(["Frequency",r.freq]);
  if(r.maxday){const md=Math.min(r.maxday.per*kg,r.maxday.max);L.push(["Maximum in 24 hours",fmt(md,r.u)+", so no more than "+Math.min(4,Math.floor(md/A[0][1]+1e-6))+" doses of this size"])}return {lines:L,amt:A}}
 if(r.k==="band"){if(m==null)return{lines:[]};const b=r.bands.find(b=>m>=b[0]&&m<b[1]);if(!b)return{lines:[["No band","Age is outside the bands of this rule"]]};
  const d=b[2];return {lines:[["Dose",typeof d==="number"?fmt(d,r.u):d+" "+(r.u==="microgram"?"micrograms":r.u)],...(typeof d==="number"?vols(d,r):[]),["Frequency",r.freq],...(r.concTxt?[["Volume",r.concTxt]]:[])],amt:[["Dose",typeof d==="number"?d:d.split(" to ").map(Number)]]}}
 if(r.k==="wb"){const b=r.bands.find(b=>kg>=b[0]&&kg<b[1]);const d=b[2].per?b[2].per*kg:b[2].lo?[b[2].lo,b[2].dose]:b[2].dose;const L=[["Dose",val(d)+(b[2].per?" ("+b[2].per+" mg/kg)":"")],...vols(d,r),["Frequency",r.freq]];if(b[3])L.push(["Maximum in 24 hours",fmt(b[3]*kg,r.u)+" ("+b[3]+" mg/kg)"]);else if(b[4])L.push(["Maximum in 24 hours",b[4]]);return {lines:L,amt:[["Dose",d]]}}
 if(r.k==="fn")return r.fn(kg,m,x);
 return {lines:[]}}

/* Egyptian products for a computed dose: one card per strength */
function forms(r,res){const e=EG[r.id]||{},F=[...(res.forms||[])],A=res.amt||[];
 const each=f=>A.map(([l,d])=>[l,Array.isArray(d)?d.map(f).join(" to "):f(d)]);
 if(A.length){for(const [s,c,b] of e.liq||[])F.push({s,b,rows:each(d=>rm(d/c)).map(([l,v])=>[l,v+" ml"]),hint:e.sol&&A.some(a=>Math.max(...[].concat(a[1]))/c>20.05)?"Large volume: a stronger product is easier to give.":""});
  const whole=(d,n)=>{const q=d/n,k=Math.round(q);return k>=1&&k<=4&&Math.abs(q-k)<0.005?k:0},pl=(k,w)=>w+(k>1&&!/ or /.test(w)?"s":"");
  for(const [s,n,b,w] of e.sol||[]){const rows=A.map(([l,d])=>{if(!Array.isArray(d)){const k=whole(d,n);return k&&[l,k+" "+pl(k,w)]}
    const [x,y]=d.map(v=>whole(v,n));return x&&y?[l,x+" to "+y+" "+pl(y,w)]:x||y?[l,(x||y)+" "+pl(x||y,w)+" = "+fmt(x?d[0]:d[1],r.u)]:0}).filter(Boolean);
   F.push(rows.length?{s,b,rows}:{s,b,no:A.every(a=>Math.max(...[].concat(a[1]))/n<.25)?"Too strong for this dose.":"Not a whole number for this dose."})}
  const open=(d,n)=>{const k=Math.ceil(d/n-1e-9);return k+(k>1?" vials":" vial")+(d<k*n-1e-9?", give "+fmt(d,r.u):"")};
  for(const [s,n,b] of e.vial||[]){const top=Math.max(...A.flatMap(a=>a[1]));if(Math.ceil(top/n-1e-9)>4)continue;F.push({s,b,rows:A.map(([l,d])=>[l,Array.isArray(d)?(d[1]<=n?"1 vial":open(d[0],n).split(",")[0].replace(/ vials?/,"")+" to "+open(d[1],n).split(",")[0]):open(d,n)])})}}
 return {F,note:res.note||e.note||""}}
function formsHTML(r,res){const {F,note}=forms(r,res);if(!F.length&&!note)return "";
 const pick=P.eg&&P.eg.r===r.id&&F.some(f=>f.s===P.eg.s)?P.eg.s:"",S=pick?F.filter(f=>f.s===pick):F;
 const chips=F.length>2?`<div class="dcchips" role="group" aria-label="Product in your hand"><button class="dcchip${pick?"":" on"}" data-dceg="" aria-pressed="${!pick}">All</button>${F.map(f=>`<button class="dcchip${pick===f.s?" on":""}" data-dceg="${esc(f.s)}" aria-pressed="${pick===f.s}">${esc(f.s)}</button>`).join("")}</div>`:"";
 return `<div class="dceg"><span class="cle">Egyptian products</span>${chips}${S.length?`<ul>${S.map(f=>`<li><div class="dcegh"><b>${esc(f.s)}</b>${f.freq?`<i>${esc(f.freq)}</i>`:""}</div>${f.sub?`<small>${esc(f.sub)}</small>`:""}${f.no?`<p class="dcno">${esc(f.no)}</p>`:`<dl>${f.rows.map(([a,b])=>`<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join("")}</dl>`}${f.hint?`<p>${esc(f.hint)}</p>`:""}<p class="dcbr">${f.b.map(esc).join(", ")}</p></li>`).join("")}</ul>`:""}
 ${note?`<p class="dcnote">${esc(note)}</p>`:""}${F.length?`<p class="dcnote">Strengths come from Egyptian price listings. Stock and labels change: read the strength on the pack before you measure.</p>`:""}</div>`}

function inputs(){return `<div class="dcin"><label>Weight<span><input id="dckg" inputmode="decimal" value="${esc(P.kg)}" placeholder="kg"><i>kg</i></span></label>
 <label>Age<span><input id="dcy" inputmode="numeric" value="${esc(P.y)}" placeholder="0"><i>years</i></span></label>
 <label>&nbsp;<span><input id="dcmo" inputmode="numeric" value="${esc(P.mo)}" placeholder="0"><i>months</i></span></label></div>`}
function picker(){const groups=[...new Set(RULES.map(r=>r.g))];
 return `<select id="dcsel" class="dcsel" aria-label="Drug"><option value="">Choose a drug and indication</option>${groups.map(g=>`<optgroup label="${esc(g)}">${RULES.filter(r=>r.g===g).map(r=>`<option value="${r.id}"${P.sel===r.id?" selected":""}>${esc(r.d)}: ${esc(r.ind)}${ver(r)?"":" (not yet verified)"}</option>`).join("")}</optgroup>`).join("")}</select>`}
function laHTML(kg){const used=LA.map(([k,n,per,max])=>{const v=P.la[k]||{pct:"",ml:""};const mg=(parseFloat(v.pct)||0)*10*(parseFloat(v.ml)||0);const lim=Math.min(per*kg,max);return {k,n,per,max,v,mg,lim}});
 const frac=used.reduce((a,u)=>a+(u.mg&&u.lim?u.mg/u.lim:0),0);
 return `<div class="dcla"><table class="cltb"><thead><tr><th>Agent</th><th>Maximum for ${r1(kg)} kg</th><th>%</th><th>ml</th></tr></thead><tbody>${used.map(u=>`<tr><td>${esc(u.n)}</td><td>${fmt(u.lim,"mg")}<br><small>${u.per} mg/kg, max ${u.max} mg</small></td><td><input class="dclap" data-la="${u.k}:pct" inputmode="decimal" value="${esc(u.v.pct)}" placeholder="1"></td><td><input class="dclap" data-la="${u.k}:ml" inputmode="decimal" value="${esc(u.v.ml)}" placeholder="0"></td></tr>`).join("")}</tbody></table>
 <div class="dcres ${frac>1?"bad":frac>0.8?"warn":""}"><div><b>Used so far</b><span>${Math.round(frac*100)}% of the combined maximum</span></div>
 ${used.filter(u=>u.mg).map(u=>`<div><b>${esc(u.n)}</b><span>${r1(u.mg)} mg given</span></div>`).join("")}
 <div><b>Still available</b><span>${frac>=1?"None: the maximum has been reached or exceeded":LA.slice(0,3).map(([k,n,per,max])=>{const lim=Math.min(per*kg,max);const a=(1-frac)*lim;return `${n}: ${r1(a)} mg = `+(k==="bupi"?`${rm(a/2.5)} ml of 0.25% or ${rm(a/5)} ml of 0.5%`:`${rm(a/10)} ml of 1% or ${rm(a/20)} ml of 2%`)}).join("<br>")}</span></div></div>
 <p class="dcnote">1% = 10 mg/ml. Topical doses count. Under 6 months give no more than half. Cocaine is for adults only, and never with adrenaline. Use lean or ideal body weight in obesity. Aspirate before injecting.</p></div>`}

function result(){const kg=parseFloat(P.kg),y=parseFloat(P.y),mo=parseFloat(P.mo);const m=(isNaN(y)&&isNaN(mo))?null:(y||0)*12+(mo||0);
 const r=BY[P.sel];if(!r)return `<p class="dcnote">Enter the weight and age, then choose a drug.</p>`;
 const v=ver(r);
 const head=`<div class="dchd"><span class="cle">${esc(r.g)}</span><h2>${esc(r.d)}</h2><p>${esc(r.ind)}</p></div>`;
 const ruleBox=`<div class="dcrule"><b>Rule used</b><p>${esc(r.rule)}</p>${v?`<small>Verified against ${esc(v.s)} on ${esc(v.d)}</small>`:""}</div>`;
 if(!v)return head+`<div class="dcres lock"><div><b>Not verified yet</b><span>This rule is shown below. Check it against the BNF, BNF for Children or your formulary, then mark it verified to use it.</span></div></div>`+ruleBox+verifyForm(r)+`<button class="btn" data-go="cl:t-${r.art}">Read the drug article</button>`;
 const w=checks(kg,m,r);const block=!(kg>0)||outside(r,kg,m);
 let out="";if(!block){const x={inr:parseFloat(P.inr),hep:parseFloat(P.hep)};
  const c=r.k==="la"?{lines:[]}:compute(r,kg,m||0,x);if(c.warn)w.push(...c.warn);if(r.warnf)w.push(...r.warnf(kg,m||0));
  out=(r.k==="la"?laHTML(kg):c.lines.length?`<div class="dcres">${c.lines.map(([a,b])=>`<div><b>${esc(a)}</b><span>${esc(b)}</span></div>`).join("")}</div>`:"")+formsHTML(r,c)}
 return head+(w.length?`<div class="dcwarn">${w.map(x=>`<p>${esc(x)}</p>`).join("")}</div>`:"")+
  (r.inr?`<div class="dcin one"><label>INR<span><input id="dcinr" inputmode="decimal" value="${esc(P.inr)}"></span></label></div>`:"")+
  (r.hep?`<div class="dcin one"><label>Heparin given as one intravenous dose<span><input id="dchep" inputmode="numeric" value="${esc(P.hep)}"><i>units</i></span></label></div>`:"")+
  out+ruleBox+`<p class="dcnote">Check the result against the patient, the indication and renal and hepatic function. Use the dose your senior or pharmacist confirms.</p><button class="btn" data-go="cl:t-${r.art}">Read the drug article</button>`}
function verifyForm(r){return `<div class="dcver"><label>Checked against<select id="dcsrc"><option>BNF for Children</option><option>BNF</option><option>Local hospital formulary</option><option>Hospital pharmacist</option></select></label>
 <label class="dcchk"><input type="checkbox" id="dcok"> I have checked every number in this rule against that source</label><button class="btn primary" data-dcver="${r.id}">Mark verified</button></div>`}

function vCalc(){const n=RULES.filter(ver).length;
 return `<div class="clw dcw"><span class="cle">Drugs · Calculator</span><h1>Dose calculator</h1>
 <p class="clapl">Weight-based doses for the drugs where calculation matters in ENT. Each rule is used only after you have checked it against a formulary and marked it verified. ${n} of ${RULES.length} rules verified.</p>
 ${inputs()}${picker()}<div id="dcout">${result()}</div>
 <div class="dcfoot"><button class="btn" data-go="cl:calc-rules">Review and verify all rules</button></div></div>`}
function vRules(){return `<div class="clw dcw"><span class="cle">Drugs · Calculator</span><h1>Dose rules</h1>
 <p class="clapl">Every rule the calculator uses. Check each against the BNF, BNF for Children or your local formulary and mark it verified. If a rule is later changed in an update, it returns to unverified.</p>
 ${[...new Set(RULES.map(r=>r.g))].map(g=>`<div class="clgh">${esc(g)}</div>${RULES.filter(r=>r.g===g).map(r=>{const v=ver(r);return `<div class="dcrrow ${v?"ok":""}"><div><b>${esc(r.d)}</b><small>${esc(r.ind)}</small><p>${esc(r.rule)}</p>${v?`<small class="dcok">Verified against ${esc(v.s)} on ${esc(v.d)} <button class="dclink" data-dcun="${r.id}">Undo</button></small>`:`<button class="btn" data-dcpick="${r.id}">Verify</button>`}</div></div>`}).join("")}`).join("")}
 <div class="dcfoot"><button class="btn" data-go="cl:calc">Back to the calculator</button></div></div>`}

function render(arg){const v=document.getElementById("view");v.innerHTML=arg==="rules"?vRules():vCalc();arm(v)}
function redraw(){const o=document.getElementById("dcout");if(o)o.innerHTML=result()}
function arm(v){v.oninput=ev=>{const t=ev.target;if(t.id==="dckg")P.kg=t.value;else if(t.id==="dcy")P.y=t.value;else if(t.id==="dcmo")P.mo=t.value;else if(t.id==="dcinr")P.inr=t.value;else if(t.id==="dchep")P.hep=t.value;
  else if(t.dataset.la){const [k,f]=t.dataset.la.split(":");P.la[k]=P.la[k]||{};P.la[k][f]=t.value}else return;
  const a=document.activeElement,id=a&&a.id,la=a&&a.dataset.la,pos=a&&a.selectionStart;redraw();
  const b=id?document.getElementById(id):la?document.querySelector(`[data-la="${la}"]`):null;if(b&&b!==a){b.focus();try{b.setSelectionRange(pos,pos)}catch(e){globalThis.logErr?.(e)}}};
 v.onchange=ev=>{if(ev.target.id==="dcsel"){P.sel=ev.target.value;redraw()}}}
document.addEventListener("click",ev=>{const b=ev.target.closest("[data-dcver],[data-dcun],[data-dcpick],[data-dceg]");if(!b)return;
 if("dceg" in b.dataset){P.eg=b.dataset.dceg?{r:P.sel,s:b.dataset.dceg}:null;redraw();return}
 if(b.dataset.dcpick){P.sel=b.dataset.dcpick;go("cl:calc");return}
 if(b.dataset.dcun){delete DV()[b.dataset.dcun];(typeof save==="function"&&save());render("rules");return}
 const r=BY[b.dataset.dcver];const ok=document.getElementById("dcok");if(!ok||!ok.checked){ok&&ok.closest("label").classList.add("need");return}
 DV()[r.id]={f:fp(r),s:document.getElementById("dcsrc").value,d:new Date().toISOString().slice(0,10)};(typeof save==="function"&&save());
 const s=document.getElementById("view");s.innerHTML=vCalc();arm(s)});
window.DOSECALC={render,RULES,compute,fp,forms,EG};
})();
