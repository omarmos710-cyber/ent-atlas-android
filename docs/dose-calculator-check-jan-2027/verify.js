const fs=require('fs');global.window={};global.document={addEventListener(){},getElementById(){}};global.ST={};
(0,eval)(fs.readFileSync(process.argv[2]||require('path').join(__dirname,'../../app/src/main/assets/www/clinic/calc.js'),'utf8'));
const D=window.DOSECALC,B=Object.fromEntries(D.RULES.map(r=>[r.id,r]));let ok=0,bad=0;
const line=(id,kg,m,l,x={})=>{const c=D.compute(B[id],kg,m,x);const a=c.lines.find(z=>z[0]===l);return a?a[1]:'(none: '+c.lines.map(z=>z[0])+')'};
const prod=(id,kg,m,s,l)=>{const c=D.compute(B[id],kg,m,{}),f=D.forms(B[id],c).F.find(f=>f.s.startsWith(s));if(!f)return '(none)';if(f.no)return f.no;return l?(f.rows.find(r=>r[0]===l)||[])[1]:f.rows.map(r=>r[1]).join(' | ')};
const T=(n,got,want)=>{if(String(got).startsWith(want)||got===want)ok++;else{bad++;console.log('FAIL',n,'got:',got,'want:',want)}};
// expected values worked by hand from the sources
T('para 20kg',line('para_po',20,72,'Dose'),'300 mg');T('para 70',line('para_po',70,400,'Dose'),'1000 mg');T('para 4kg 1mo',line('para_po',4,1,'Dose'),'30 to 60 mg');T('para 1mo ml',prod('para_po',4,1,'120 mg/5'),'1.3 to 2.5 ml');
T('pIV 8',line('para_iv',8,8,'Dose'),'80 mg');T('pIV 8 max',line('para_iv',8,8,'Maximum in 24 hours'),'240 mg');T('pIV 20 ml',prod('para_iv',20,72,'1 g'),'30 ml');T('pIV 60 max',line('para_iv',60,400,'Maximum in 24 hours'),'4 g, or 3 g');
T('ibu 15',line('ibu_po',15,36,'Maximum in 24 hours'),'450 mg, so no more than 3');T('ibu 15 ml',prod('ibu_po',15,36,'100 mg/5'),'7.5 ml');T('ibu 70',line('ibu_po',70,400,'Dose'),'400 mg');T('ibu70max',line('ibu_po',70,400,'Maximum in 24 hours'),'2100 mg, so no more than 4');
T('ondan 20',prod('ondan',20,72,'4 mg/2 ml'),'1 ml');T('morph 20 5y',line('morph_po',20,60,'Dose'),'4 mg');T('morph 30 5y',line('morph_po',30,60,'Dose'),'5 mg (capped');
T('amox 11mo',line('amox_band',9,11,'Dose'),'125 mg');T('amox 12mo',line('amox_band',10,12,'Dose'),'250 mg');T('amox 5y',line('amox_band',18,60,'Dose'),'500 mg');
T('coIV 20',line('coamox_iv',20,72,'Dose'),'600 mg');
// Augmentin tables: 457 twice daily at 25/45/70 mg/kg/day
for(const [kg,a,b,c] of [[10,1.6,2.8],[15,2.3,4.2,6.6],[20,3.1,5.6,8.8],[30,4.7,8.4,13.1]])T('457 '+kg,prod('coamox_po',kg,kg<15?18:72,'457'),[a,b,c].filter(Boolean).map(x=>x+' ml').join(' | '));
for(const [kg,v] of [[8,3],[12,4.5],[16,6],[20,7.5],[24,9],[28,10.5],[32,12],[36,13.5],[40,15]])T('ES '+kg,prod('coamox_po',kg,100,'642.9'),v+' ml');
T('156 10kg 1y',prod('coamox_po',10,12,'156'),'2.5 ml | 5 ml');T('312 7y',prod('coamox_po',22,84,'312'),'5 ml | 10 ml');T('312 2mo',prod('coamox_po',5,2,'312'),'(none)');T('457 2mo',prod('coamox_po',5,2,'457'),'Not under 3 months');
T('penv 6y',line('penv',20,72,'Dose'),'250 mg');T('penv ml',prod('penv',20,72,'400,000'),'5 ml');
T('benpen 20',line('benpen',20,72,'Standard'),'500 mg');T('benpen 20s',line('benpen',20,72,'Severe infection'),'1000 mg');T('benpen 45 11y',line('benpen',45,140,'Standard'),'1000 mg (capped');T('benpen ad',line('benpen',70,400,'Standard'),'600 mg to 1200 mg');T('benpen vial',prod('benpen',70,400,'1 million','Standard'),'1 to 2 vials');T('benpen vial s',prod('benpen',70,400,'1 million','Severe infection'),'4 vials');
for(const [kg,d] of [[7,'52.5 mg'],[8,'62.5 mg'],[11,'62.5 mg'],[12,'125 mg'],[19,'125 mg'],[20,'187.5 mg'],[29,'187.5 mg'],[30,'250 mg'],[40,'250 mg'],[41,'250 mg to 500 mg']])T('clari '+kg,line('clari',kg,60,'Dose'),d);
T('clari 8kg ml',prod('clari',8,12,'125 mg/5'),'2.5 ml');T('clari 25kg ml',prod('clari',25,90,'125 mg/5'),'7.5 ml');
T('cefalex 20',line('cefalex',20,72,'Standard'),'250 mg');T('cefalex s',line('cefalex',20,72,'Severe infection'),'500 mg');
T('fluclox 3y',line('fluclox',14,36,'Dose'),'125 to 250 mg');T('clinda 20',line('clinda',20,72,'Upper dose'),'120 mg');T('clinda ad',prod('clinda',70,400,'150 mg','Standard'),'1 to 2 capsules');T('clinda ad s',prod('clinda',70,400,'150 mg','Severe infection'),'2 to 3 capsules');T('clinda300',prod('clinda',70,400,'300 mg','Severe infection'),'1 capsule = 300 mg');
T('metro 20',prod('metro_po',20,72,'125 mg/5'),'6 ml');T('metroIV 20',prod('metro_iv',20,72,'500 mg'),'30 ml');
T('ceftri 20',line('ceftri',20,72,'Standard'),'1000 mg');T('ceftri 20s',line('ceftri',20,72,'Severe infection'),'1600 mg');T('ceftri ad',line('ceftri',70,400,'Dose'),'1000 mg to 2000 mg');
T('men 20',line('ceftri_men',20,72,'Upper dose'),'2000 mg');T('men 45',line('ceftri_men',45,140,'Upper dose'),'4000 mg (capped');T('men ad',line('ceftri_men',70,400,'Dose'),'2000 mg');T('men ad f',line('ceftri_men',70,400,'Frequency'),'every 12 hours');
T('ceftaz 15',line('ceftaz',15,36,'Lower dose'),'500 mg');T('ceftaz 15u',line('ceftaz',15,36,'Upper dose'),'750 mg');T('ceftaz ad',line('ceftaz',70,400,'Dose'),'1000 mg to 2000 mg');
T('cipro 20',line('cipro_po',20,72,'Severe infection'),'400 mg');T('cipro ad',prod('cipro_po',70,400,'250 mg'),'2 to 3 tablets');T('gent 20',line('gent',20,72,'Dose'),'140 mg');T('gent ad',line('gent',70,400,'Lower dose'),'350 mg');T('gent ad u',line('gent',70,400,'Upper dose'),'490 mg');
T('croup 10',line('dex_croup',10,12,'Standard'),'1.5 mg');T('croup 10s',line('dex_croup',10,12,'Severe croup'),'6 mg');T('tons 20',prod('dex_tons',20,72,'8 mg/2'),'0.75 ml');T('men dex 20',line('dex_men',20,72,'Dose'),'3 mg');T('pred 70',line('pred',70,400,'Dose'),'60 mg (capped');
T('adr 5mo',prod('adr_im',7,5,'1 mg/ml'),'0.1 to 0.15 ml');T('adr 5y',prod('adr_im',18,60,'1 mg/ml'),'0.15 ml');T('adr 8y',prod('adr_im',25,96,'1 mg/ml'),'0.3 ml');T('adr ad',prod('adr_im',70,400,'0.25'),'2 ml');T('neb 10',prod('adr_neb',10,12,'1 mg/ml'),'4 ml');T('neb 15',prod('adr_neb',15,36,'1 mg/ml'),'5 ml');
T('lipid 70',line('lipid',70,400,'Bolus'),'105 ml');T('lipid max',line('lipid',70,400,'Cumulative maximum'),'840 ml');T('ca 10',line('cagluc',10,12,'Bolus'),'5 ml');T('ca 10 mmol',line('cagluc',10,12,'Calcium'),'1.1 mmol');T('ca 40',line('cagluc',40,150,'Rate'),'over at least 20 minutes');
T('txa 20',prod('txa_iv',20,72,'500 mg/5','Standard'),'2 ml');T('txa ad',line('txa_iv',70,400,'Dose'),'500 mg to 1000 mg');T('txapo ad',prod('txa_po',70,400,'500 mg'),'2 to 3 tablets');T('ddavp 20',prod('ddavp',20,72,'4 micro'),'1.5 ml');T('ddavp 80',line('ddavp',80,400,'Dose'),'20 micrograms (capped');
T('pcc 3',line('pcc',70,400,'Dose',{inr:3}),'1750 units');T('pcc 4',line('pcc',70,400,'Dose',{inr:4}),'2450 units');T('pcc 7 120kg',line('pcc',120,400,'Dose',{inr:7}),'5000 units');
T('prot 5000',line('protam',70,400,'Within 30 minutes',{hep:5000}),'50 mg');T('prot 2000 1h',line('protam',70,400,'30 to 60 minutes',{hep:2000}),'10 to 15 mg');T('prot 2000 3h',line('protam',70,400,'After 2 hours',{hep:2000}),'5 to 7.5 mg');
T('prop 5',line('propr',5,2,'Week 1'),'2.5 mg twice');T('prop 5w3',line('propr',5,2,'From week 3'),'7.5 mg twice');
// nothing broken at any weight and age
let n=0;for(const r of D.RULES){if(r.k==='la')continue;for(const kg of [3,5,8,12,18,25,39,40,49,50,70,110])for(const m of [1,2,3,6,12,24,60,72,143,144,215,216,500]){const c=D.compute(r,kg,m,{inr:5,hep:3000}),t=JSON.stringify([c,D.forms(r,c)]);n++;if(/NaN|undefined|null|Infinity/.test(t)){bad++;console.log('BROKEN',r.id,kg,m,t.slice(0,200))}}}
console.log(ok,'values match,',bad,'wrong;',n,'combinations run');
