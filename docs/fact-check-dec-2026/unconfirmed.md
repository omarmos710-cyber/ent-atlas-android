# Fact check, December 2026: claims that could not be confirmed

Left as they were unless the text says otherwise. Line numbers are those of the version before the corrections (d18c2e2). Some points under "needs a web page" were settled afterwards: see the project doc.

## Batch basics01

### Could not be confirmed
- BNF, CPOC, emc, NHS England and APAGBI pages could not be read. Plain lidocaine, bupivacaine, prilocaine and cocaine maximum doses, the lipid emulsion regimen and the dantrolene regimen match my knowledge of UK guidance and are left alone, but no source page was seen.
- crises line 34: "head down" in carotid blowout: no source found; it may worsen soiling of an unprotected airway. Left alone.
- preop line 48: ticagrelor stopped 5 to 7 days before: some guidelines accept 3 to 5 days. Left alone.
- human line 14: 17 hours awake compared with "the drink-drive limit": the study says 0.05%, the limit in Scotland and much of Europe; England uses 0.08%. Left alone.
- wounds line 47: early excision and grafting of deep facial burns: many units wait 10 to 14 days. Left alone.

### Needs a web page or a book
- NHS England Never Events list: is the wording in never.txt line 11 (intravenous drug given intrathecally or into an ear, topical drug injected) within the current "wrong route" definition, and has the framework been revised since 2021?
- APAGBI: is breast milk still 4 hours in the current UK advice, or now 3 as in Europe?
- SIGN 104 (cited as a source in prophylaxis.txt): has it been withdrawn?
- BNF for Children: confirm ibuprofen dose per kg and the 30 mg/kg daily maximum.

## Batch drug01

### Could not be confirmed
- calc.js line 21: IV paracetamol 10 mg/kg up to 10 kg. One UK SmPC (emc 13649) gives 7.5 mg/kg (same 30 mg/kg a day maximum); 10 mg/kg is believed to be the BNFC figure. Left as is.
- dr_agno line 16: "Naseptin, if no nut allergy". Old formula contained arachis oil; a newer peanut-free formula is believed to exist. Advice is still safe.
- dr_ddavp line 25: fraction of maintenance fluid (proposal unchecked; settled only by internal consistency).
- dr_coamox line 44: proposal unchecked; LiverTox page could not be opened.
- dr_fluclox line 45: "regulators warned in 2022" about paracetamol. The interaction is well supported; the year and an MHRA notice were not found.
- dr_5fu line 10: cream for 2 to 4 weeks; superficial basal cell carcinoma often needs longer (3 to 6 weeks). Efudix SmPC not found.
- dr_azel line 22 (Carr, JACI 2012), dr_cis line 42 (Pignon 2009), dr_diur line 27 (NORDIC, JAMA 2014): consistent with knowledge, but the exact records did not come up in the searches run. Most other named trials were confirmed to exist from the record title only, not read in full.
- dr_ahist line 34: MHRA 2009 advice and FDA 2025 cetirizine warning not opened (also dr_decon line 33, MHRA 2009).
- Packs with 0 lookups (azi, carbo, ceftaz, cido, clinda, cromo, eaf, ester, fluor, budir, bupi, ahist): read in full and judged from knowledge; no fault suspected.
- Section 4.2 child doses not opened: clindamycin, cefuroxime, fluconazole, cromoglicate spray (Rynacrom).

### Needs a web page or a book
- BNFC: IV paracetamol up to 10 kg (10 or 7.5 mg/kg); oral metronidazole at 1 month (every 12 hours); ceftriaxone standard dose at 50 kg and over.
- BNF: is the current Naseptin free of peanut oil?
- Date and issuer of the flucloxacillin with paracetamol acidosis warning.

## Batch drug02

### Could not be confirmed
- dr_naseptin (lines 1, 7, 11, 22, 24): "contains arachis oil". A peanut-free Naseptin is believed to exist, but no current product page was found on emc. NHS.uk still tells patients to check the ingredients if they have a peanut or soya allergy. Left as is (safe).
- dr_lido line 44: 8.2 mg/kg as the British Thoracic Society limit. Believed to come from the 2001 guideline, and the 2013 update may differ; the text could not be opened. Line 27 (about 9 mg/kg for awake intubation) was not confirmed either.
- dr_levo line 32 and dr_rai line 28: cite the 2015 ATA guideline (Haugen 2016). The 2025 ATA guideline (Ringel et al., Thyroid 2025, PMID 40844370) has replaced it, but its text could not be opened, so its TSH and radioiodine figures were not compared.
- dr_para line 11: IV paracetamol 10 mg/kg under 10 kg (same question as drug01).
- dr_ici proposal: marked unchecked; no source opened ranks skin effects above hypothyroidism.
- dr_mpred child dose: proposal rests on the hydrocortisone product information; the BSPED consensus itself was not opened.
- dr_rev: UK supply of andexanet. NICE TA697 and a UK product page are still online; only the US withdrawal is sourced.
- dr_metro line 35 (neuropathy after about 10 days) and line 40 (over about four weeks): the product information asks for monitoring beyond 10 days, so both can stand.
- dr_immuno line 22: 60 minutes of observation after injections; some guidance uses 30 minutes. Left (safer).

### Needs a web page or a book
- Is the Naseptin now supplied in the UK free of arachis oil?
- ATA 2025: TSH targets and radioiodine indications by risk group.
- BTS bronchoscopy guideline 2013: maximum topical lidocaine dose.
- BSPED: child hydrocortisone dose in adrenal crisis.
- Is andexanet alfa still supplied in the UK?

## Batch ear01

### Could not be confirmed
- om.txt 87, cases/om.json cases[1].steps[2] and facts.n1: cochlear implant is shown inside the NICE high-risk list. The immediate antibiotic is sound practice, but the NICE NG91 recommendation text I read does not name implants.
- om.txt 148, facts.c1, board: "IV antibiotics alone succeed in about three-quarters" sits beside 96% medical cure (Loh 2018) in the mastoiditis article. Source of the 75% not found; probably unselected series.
- om.txt 192: type C as "the commonest trace" in effusion; proposal made with checked false.
- om.txt 217: 63% at three months and 88% at a year for screen-detected effusion: source not found.
- om.txt 134: Dhingra grommet thresholds (4 in 6 months, 6 in a year); textbook, not checked.
- csom.txt 199: graft failure 14.2% v 16.4%; line 198 series of 375; line 225 labyrinthitis 18%: papers not found.
- csom.txt 6: "at least 3 months" for the definition. Other bodies use shorter limits (2 to 6 weeks); left as an accepted range.
- mastoiditis.txt 199 to 201: levofloxacin, ampicillin-sulbactam and piperacillin-tazobactam doses look standard, but the US hospital pathways and the BNFc (403) could not be opened.
- mastoiditis.txt 245: every facial palsy as an indication for cortical mastoidectomy is the classic textbook rule; many units first use IV antibiotics and myringotomy when there is no coalescence. Left.

### Needs a web page or a book
- csom.txt 211 and 217, facts.m9, cases[5].steps[1] (keyed answer) and its board: "quinolone drops three times daily for two weeks" is credited to the WHO pocket book. I recall that the IMCI chart booklet says three times daily and the 2013 pocket book says once a day for 2 weeks. Check both; if so, credit IMCI. WHO files would not open.
- csom.txt 161 to 166: exact ENT UK wording on aminoglycoside drops (two-week limit, baseline hearing test); page not found.
- NICE IPG665: confirm "standard arrangements" and whether it has been renumbered.

## Batch ear02

### Could not be confirmed
- icc.txt 23: 5.6% of cholesteatomas, 0.5% of acute and 0.06% of other chronic otitis media: series not found. Rates in published series differ (Osma 2000: 3.2% of chronic ears).
- icc.txt 166: posterior fossa empyema "always" with neck stiffness and papilloedema: source not found, "always" is doubtful.
- icc.txt 260: anticoagulation "associated with recanalisation". Kaufmann 2021 (PMID 33777638) gives 81% against 63%, but from only 8 untreated patients.
- icc.txt 133: ESCMID paediatric abscess doses (ceftriaxone 100 mg/kg/day, metronidazole 30 mg/kg/day): full text not open.
- chole.txt 128: 30 to 70% for the fistula test. One recent series had only 3.3% positive (Misale 2019, PMID 31223596).
- chole.txt 20: children's disease from the pars tensa twice as often as the flaccida: not looked up, source not known.
- fistula.txt 149 and 150: vertigo settles over "three to six weeks" and compensation over "2 to 3 weeks" in the same section; left as book ranges.
- fistula.txt 176: steroids and pneumococcal deafness. Cochrane 2015 found less severe hearing loss in children with H. influenzae but not other organisms; NICE still advises dexamethasone, so left.
- fistula.txt 215: American Academy of Pediatrics position on isolated hearing loss in congenital CMV: Red Book not open. The European half is confirmed.

### Needs a web page or a book
- BNF and BNFC pages refuse the tool (403): chloramphenicol 25 mg/kg every 6 hours, ceftriaxone 80 mg/kg (maximum 4 g), prochlorperazine age limits.
- BASHH 2024 neurosyphilis doses (fistula.txt 61): they match what I recall, but the guideline text was not open.

## Batch ear03

### Could not be confirmed
- myring.txt 36: hearing loss in over 70%, sensorineural recovery about 60% (Cummings): source not seen. "Usually recovers" is not in the Drendel abstract.
- myring.txt 86, 87: Neilson 2008 confirms the 80% figure for excision; 94 patients and the five-patient acid series not found.
- tbom.txt 15, 32, 95: share of chronic otitis media in the early twentieth century, facial palsy about 10%, hearing loss in nearly 80% of symptomatic neurosyphilis: not found (0.04 to 0.9% in recent series is confirmed).
- tbom.txt 78, 81: adult and child TB doses match what I know of the BNF and WHO bands; pages not opened.
- earsurg.txt 141, 169 to 176, 195, 206: tensor fold 73%, endoscopic comparison table, adult closure 89%, Hinohira 15%: not found. 83% closure in children is confirmed (Hardman 2015).
- oe.txt 127, 372: neomycin sensitivity under 20% and gallium 71% v technetium 85%: not found. Another meta-analysis (Kim 2023, PMID 34799270) gives 94% and 97%.
- ear-drum-facial cards[12]: facial palsy in "about a quarter of fractures" is the classic figure; tbfx.txt 61 gives 7% in the largest series.
- ear-drum-facial cards[2]: balloon 52% v 14% at six weeks fits my memory of Poe 2018; paper not retrieved.
- oe.txt 421: six weeks of ciprofloxacin in older patients carries no MHRA fluoroquinolone warning (tendon, aorta, nerve). Missing detail, so not proposed.

### Needs a web page or a book
- tbom.txt 106, facts.sy2, cases[2].steps[0] (keyed answer includes lumbar puncture): CDC 2021 does not recommend CSF examination before treatment for isolated auditory symptoms with a normal neurological examination. Check what BASHH 2024 (PMID 39270129) says; full text would not open. Its neurosyphilis doses and the prednisolone course (tbom.txt 114 to 117) also need checking there.
- oe.txt 235 and card cl-ear-87: confirm "at least 14 days after clearing" for clotrimazole on the BNF or CKS page.

## Batch ear04

### Could not be confirmed
- extca.txt 104, facts.cg1, board, case 3: malignant ceruminous gland tumours outnumber benign two to one; proportions vary by series, no source found.
- extca.txt 76 to 78: BAD margins (4 mm and 5 mm for BCC; 6 mm and 10 mm for SCC) match what I know, but the full guidelines were not open.
- extca.txt 114: that UICC 9th edition has no temporal bone stage; not opened.
- atresia.txt 62: "about 1 in 5" and "50% by age 20"; series not traced (the 2 mm wording is corrected in a proposal).
- atresia.txt 119: 89% v 45% for Jahrsdoerfer 7 or more; Shonka 2008 supports the direction, the abstract text I saw did not show the figures.
- atresia.txt 130 and 170: learning curve of 32 and 48 cases; 6% transient facial palsy, recovery 16 weeks: not traced.
- atresia.txt 24 v 33: conductive loss 60 to 70 dB v maximal 55 to 65 dB; overlapping book ranges, left.
- perich.txt 137: Ramsay Hunt recovery about 60% treated, 20% untreated; commonly quoted, no source opened.
- pinna.txt 13: ear height "about 5 cm in infants" seems large for a newborn; probably means about 1 year.
- canal.txt 38: softening for 15 to 30 minutes, docusate ototoxic in animals: not traced.
- earminor: "do not excise during infection" is accepted teaching, though one series (Han 2020, PMID 32474190) argues that delay is not needed. Left.

### Needs a web page or a book
- perich.txt 73 to 75, facts.p4 and board: check the NHS Fife adult ciprofloxacin dose and the Royal Victorian child dose (10 to 15 mg/kg, maximum 500 mg). The BNFc range for severe infection may be higher (20 mg/kg, maximum 750 mg).

## Batch ear05

### Could not be confirmed
- facial.txt 205: no recovery at 6 months predicts permanent palsy with 97% sensitivity and specificity. I believe this comes from vestibular schwannoma surgery with an intact nerve; paper not found. If so, say so here, in facts.cu_pl and cases[12].
- facial.txt 332: 85 to 90% full recovery is the usual book figure, but the untreated series gives 71%. Left.
- facial.txt 367: about 60% recovery in treated Ramsay Hunt. Murakami 1997 gives 75% if treated within 3 days and 30% after 7 days. Left.
- facial.txt 317: 3.3 times commoner in pregnancy, pre-eclampsia six times; source not opened.
- facial.txt 447: newborn palsy 0.23%, 78% from birth trauma; source not found.
- facial.txt 432 to 434: neither the third nor the 20% was traced to a paper.
- tbfx.txt 12: temporal bone involved in 30 to 70% of head injuries, true fracture in 14 to 22%. I recall the 14 to 22% as a share of skull fractures, not of head injuries. Source not found.
- tbfx.txt 110: fluorescein 0.5 ml of 5% intrathecally (25 mg). Many units use 10 mg (0.1 ml of 10%). Source not checked.
- tumear.txt 125, board and cases[1]: "fewer new cranial neuropathies than surgery" credited to Guss 2011; the abstract does not show it and the full text would not open.
- tumear.txt 193: poor outlook once the middle ear is involved. The UK 2016 guideline gives over 70% disease-specific survival for T3 and 30 to 50% for T4; another series (Smit 2021) gives 53% and 0%. Left.
- tumear.txt 171: facial palsy as T4 follows the revised Pittsburgh system; the table in the UK 2016 guideline puts it in T3.
- tumear.txt 175: sleeve resection for superficial cartilaginous canal tumours. The UK guideline makes lateral temporal bone resection the minimum. Left there, but taken out of the T1 rows.
- tumear.txt 213: MRI every one to three years for VHL. The 2022 consensus (PMC9272323) prefers yearly clinical review and an audiogram every other year, with baseline MRI at 15 to 20 years.
- tumear.txt 252 and 253: chondrosarcoma survival and recurrence figures; papers not found.

### Needs a web page or a book
- UK National Multidisciplinary Guidelines, 6th edition (Homer and Winter, J Laryngol Otol 2024, PMID 38482835): does the lateral skull base advice (parotidectomy and neck dissection for all, T1 included) still stand? The article cites the 2016 edition. Only the 2016 text could be read.
- NICE CKS Bell's palsy (HTTP 403): referral timing (I recall 3 weeks without improvement) and the current wording on antivirals and on decompression (facial.txt 314 says NICE does not recommend it).

## Batch ear06

### Could not be confirmed
- otosc.txt 24, cases[0]: loss worse in pregnancy. Classic exam teaching, left; the Brazilian Society of Otology task force (2023, PMID 37647735) says pregnancy does not raise the risk.
- otosc.txt 252 and 257: no flying for two to four weeks. Accepted cautious advice, left; a 2023 review (PMID 37476535) found commercial flight safe even soon after surgery.
- otosc.txt 47: 20 of the first 57 US cochlear implant recipients deafened by otosclerosis: source not found.
- otosc.txt 306: the exact 53%, 26% and 14%: source series not found (similar series exist).
- ssnhl.txt 195, facts.st2, board, cases[0] step 4: more hyperglycaemia and hypertension in HODOKORT. The abstract confirms more side effects, but does not name these two.
- ssnhl.txt 45: lower risk in metformin users: paper not found.
- ssnhl.txt 151: Wilson 1980 figures 78% v 38%: abstract confirms benefit in moderate losses only, no figures.
- ssnhl.txt 167: round window distance 3.4 mm and angle 113 degrees not found.
- sensori.txt 39: erythromycin 16% at 2 g v 53% at 4 g and the 1.5 g limit: papers not found.
- sensori.txt 239, 246 v board, facts.p2, cases[3] step 2: cochlear conductive presbycusis has "preserved" discrimination in the article and "moderate" elsewhere. No source settled it; pick one wording.

## Missing, not wrong
- ssnhl.txt does not give the British referral rule (NICE NG98 1.1.2): sudden loss within the past 30 days, refer immediately, to be seen within 24 hours; older than 30 days, within 2 weeks. Worth adding for a UK reader.

### Needs a web page or a book
- HODOKORT full paper: rates of hyperglycaemia and hypertension by arm.

## Batch ear07

### Could not be confirmed
- deaf.txt 246 (0.21%) and rehab.txt 219 (6 per 1000): Jervell and Lange-Nielsen frequency; no primary source opened.
- deaf.txt 89 to 95: the risk table looks like the JCIH 2007 list. JCIH 2019 adds asphyxia and may treat loop diuretics differently; full table not seen.
- deaf.txt 258: streptomycin affected 35 of 72 exposed infants; source not found. A 2025 meta-analysis (PMC11940907) shows only a modest pooled aminoglycoside risk (OR 1.2).
- deaf.txt 47: why the ValEAR trial closed; not found.
- deaf.txt 151 to 162, 230 to 251: gene and syndrome percentages look standard; only some were looked up.
- rehab.txt 31: 25 to 42% of volunteers unsuitable for over-the-counter aids; source not looked up.
- rehab.txt 108: UK bone-conduction criteria (4 weeks, 14 days, 15 dB over two years); NHS England policy is a PDF, not read.
- rehab.txt 114 to 117, 164 to 170, 308 to 316, 341 to 351, 355 to 366: series results look plausible; not looked up.
- rehab.txt 133: "deep well" for Bonebridge applies mainly to the older model; left.
- audio.txt 122 (also board, cases): "20 dB at one frequency" as an MRI trigger is not in NICE NG98, which says 15 dB at two adjacent frequencies. Accepted elsewhere, so left.
- audio.txt 146 and 147: masking levels differ slightly from the British rules as I recall them (40 dB headphones, 55 dB inserts); left.

### Needs a web page or a book
- Green Book chapter 25 (updated 3 November 2026, PDF): current UK vaccine for cochlear implant recipients. boards/tbfx.html says PCV20 has replaced PPV23; if so, name PCV20 in rehab.txt 304 and the flashcard.
- FDA age limits: has Osia been cleared from 5 years (rehab.txt 120 says 12 in the USA), and has any cochlear implant been approved below 9 months (a MED-EL 7 to 11 month trial is published, PMC13873268)?
- British Society of Audiology pure-tone procedure (PDF): unmasked bone symbol and masking rules.
- JCIH 2019 table 1: full risk indicator list and timing for each. The 9 month figure is confirmed only through a 2024 paper quoting it for exchange transfusion.

## Batch ear08

### Could not be confirmed
- hl.txt 51: drum 85 mm2 over footplate 3.2 mm2 is about 26.6 to 1, not 20.8 to 1. The 20.8 ratio may use a smaller effective drum area; textbook needed. Also in the viva list, line 279.
- hl.txt 123 (myringoplasty and type 1 tympanoplasty the same in almost 10 000 ears), 141 (82% PORP, 63% TORP, 5% extrusion at 5 years), 149 to 150 (84% fewer discharges, complication ranges): papers not found.
- tinnitus.txt 9: American survey figure of 10.6% "at least moderate" sits badly beside "one in thirty" in line 8; source not found.
- tinnitus.txt 10 (28% settle within 6 months) and 139 (542 schwannomas, 4 with tinnitus alone): sources not found.
- vertigo.txt 255: recurrence "up to a third within four years"; other series report more over longer follow-up. Left.
- vertigo.txt 488: rizatriptan with propranolol is 5 mg a dose; the daily maximum is then lower than the 20 mg shown (US label 15 mg; UK SmPC not opened).
- cases/vertigo.json cases[10]: venlafaxine is keyed for a woman planning pregnancy. The reasons say to review all preventives before conception; no propranolol option is offered. Left.
- BNF pages were not opened: prochlorperazine, cyclizine, metoclopramide, amitriptyline, sumatriptan and mometasone doses look right from knowledge only.

### Needs a web page or a book
- Lancet Commission 2024: confirm that hearing loss and high LDL cholesterol are each about 7% (hl.txt 242, cases/hl.json, cases/sensori.json).
- UK SmPC for rizatriptan: maximum in 24 hours when taken with propranolol.

## Batch ear09

### Could not be confirmed
- ap_dizzy line 86: the stroke share depends on the definition (3 to 59% in single studies; 22% with nystagmus; 5% in isolated AVS). "One in five" fits the patient described.
- meniere line 189: "a trial [of grommets] against placebo is under way": trial not found. Cochrane 2023 (PMC9955726) rates the grommet evidence as very low certainty.
- meniere lines 109, 203 and 248 (head impulse abnormal in 29%; 58% profound loss after ablative gentamicin; 98% better quality of life after labyrinthectomy): sources not found.
- meniere lines 258 and 259: prochlorperazine and cinnarizine doses for vestibular disease fit usual UK practice, but BNF and CKS refused access (HTTP 403). The SmPCs seen cover other indications only.
- meniere line 174: DVLA has a separate rule for sudden disabling dizziness. The article only says avoid driving in active periods. Missing detail, not proposed.
- vs line 24: growth "can exceed 2 cm a year": no source found.
- vs line 226: CSF leak under 5% after translabyrinthine surgery: no source found; may be low.

### Needs a web page or a book
- AAO-HNS Ménière's guideline 2020, full text: is MRI an option (not a recommendation) for asymmetric loss? This settles ear09-6 (checked: false).
- BNF or NICE CKS: cinnarizine 15 to 30 mg and prochlorperazine (oral, buccal, 12.5 mg IM) for vestibular disorders.

## Batch ear10

### Could not be confirmed
- scd.txt 97, 104: one line says transmastoid plugging failed more often in one comparison, the other that a review favours it. Both exist in the literature (Rodgers 2016 used capping; Schwartz 2019 found fewer recurrences by the transmastoid route). Left.
- scd.txt 99 and 106: round window plugging "not appropriate for most" beside round window reinforcement "in some centres". Different operations, small series; left.
- scd.txt 51, 109: 4 kHz ocular VEMP as the most specific test: source not opened.
- dizzychild.txt 20 to 24 (clinic percentages) and 72 (14% on screening): exact figures not found in the abstracts seen.
- dizzychild.txt 80: congenital CMV in 0.4 to 2.3% of US births; a meta-analysis gives 0.64% overall (PMID 17579921). Range left.
- dizzychild.txt 85: about 2% total bilateral loss after simultaneous implants: source not found.
- dizzychild.txt 96: vision problems in about 10% of dizzy children over 5: source not found.
- dizzychild.txt 122 to 126, 137 to 144: "crawling after 12 months" as a red flag, and the one-foot cut-offs: source not found. Some healthy children never crawl.
- ap_full.txt 64: tube dysfunction in about 1% of adults; a US survey (Shan 2019) exists but its abstract was not available. Left.

### Needs a web page or a book
- British Society for Rheumatology 2020 guideline, full text: exact wording on starting dose and referral time for suspected giant cell arteritis (I used a UK review and a paper quoting the guideline; NICE CKS refused access).
- STARFISH trial (steroid route in sudden hearing loss): only the protocol was found. Have results been published?

## Batch img01

### Could not be confirmed
- content/clinic/im_test.txt line 86: cricopharyngeal bar at C6, "no taller than about 1 cm", and stroke and other neurological disease as "the commonest causes". Reviews say a bar is often incidental; no source found for the causes or the height.
- content/clinic/im_test.txt line 89: stomach injured in "about a quarter" after lye. No source found; stricture timing (weeks to months) is supported.
- content/clinic/im_iac.txt line 92, the board line and qb-im_iac-m4: facial nerve enhancement in the IAC is "always abnormal". This is the classic textbook and exam answer, so left. On 3D T1 fast spin echo, faint fundal enhancement was seen in 16% of normal nerves and labyrinthine in 1% (Warne 2021, PMC8173676).
- content/clinic/im_desc.txt line 54 and qb-im_desc-m3 (270 degrees for carotid encasement), and im_iac line 15 (under 5% positive, 90% of them schwannoma): accepted textbook figures, primary papers not retrieved.
- FDA 2017 page itself returned 404; proposal rests on the US label class text and a review.
- content/clinic/im_desc.txt line 99: NI-RADS 2018 ACR white paper exists (cited in AJR 2021, PMID 32876470); the J Am Coll Radiol record itself was not retrieved.

## FOR OTHER BATCHES
- app/src/main/assets/www/js/data.js line 985 and the question at line 1803 (pack i_inner): "Cincinnati criteria: midpoint >=0.9 mm or operculum >=1.9 mm". Published: 0.9 and 1.9 are the upper limits of normal; enlarged is >=1.0 and >=2.0 mm (PMID 17547990, 17569973). The option "0.9 mm" as "at least" should be "1.0 mm".
- Same flash card is in pack j_qbank-imaging: my proposal img01-4 already covers it.

### Needs a web page or a book
- none essential

## Batch img02

### Could not be confirmed
- content/clinic/im_skb.txt line 13: spheno-occipital synchondrosis "stays open until about 20 years". CT studies differ: complete by 17 in 666 Australians (Bassed 2010, PMID 20451338); an Indian CT series still had partial fusion at a mean of 19 to 20 (PMID 39244763). Left, as the usual textbook figure.
- content/clinic/im_skb.txt line 85 (apex pneumatised in about a third) and line 100 (chondrosarcoma destroys bone in over half, commonest primary apex tumour): accepted figures, no primary paper retrieved.
- content/clinic/im_sind.txt line 45: cancer with inverted papilloma "roughly 5% to 15%". A 2026 meta-analysis gives 5.6% overall (PMID 43025857), so the true figure is at the low end. Left, inside the accepted range.
- content/clinic/im_sind.txt lines 49, 69, 70 (ADC 1.5, retention cysts 13% to 35%, small maxillary sinus about 10%): accepted figures, not confirmed.
- js/data.js, vestibular schwannoma after radiotherapy (swelling for 6 to 18 months, failure judged over 2 to 3 years): fits usual practice, no paper retrieved that states these exact limits.

## FOR THE COORDINATOR
- js/condart.js (made by tools/article_pics.py) links the "via falsa" page to "Nose and sinus operations: principles" (sinussurg). It is a mastoid case, so the link should go to "Ear and mastoid operations: terms and principles" (earsurg). Not proposed, because the file is generated.
- content/clinic/im_sin.txt line 43 keeps "Sphenoethmoidal recess: posterior ethmoid and sphenoid" on purpose: that is the standard radiology name for the pattern of blockage, not the drainage opening.

### Needs a web page or a book
- none essential

## Batch img03

### Could not be confirmed
- content/clinic/im_glands.txt line 60: "sestamibi may beat it for small glands", and thyroid disease found in "30% to 51%". One review (PMC7847726) says small hyperplastic glands can give a false-negative SPECT and that ultrasound is also weak for slightly enlarged glands. No source settles it.
- content/clinic/im_glands.txt lines 31 and 32: features together carry "70% to 90%" risk; ultrasound detects "about 80%" of cancers. Not looked up, source unknown.
- content/clinic/im_spaces.txt line 100: rim-enhancing collection is pus in "about four out of five". Fits what I know; paper not found in Europe PMC.
- content/clinic/im_nodes.txt line 27: the scan ia449_3 for level VII is at the aortic arch, while the table ends level VII above the brachiocephalic vein. The book labels it level VII, so left.
- data.js bk7_24a label says "bone window"; its caption says intermediate setting. Left.
- data.js bk9_30a and b call mucoepidermoid and adenoid cystic carcinoma "malignant mixed tumor", a loose term in the book caption. Left.

### Needs a web page or a book
- none essential

## Batch img04

### Could not be confirmed
- content/clinic/im_ca.txt line 61: PET finds the primary "slightly more often than CT or MRI, and about as often as panendoscopy". No source searched out.
- content/clinic/im_lx.txt line 27 (postcricoid tissue no more than about 1 cm): accepted textbook figure. Schmalfuss 2000 (PMID 10644131) exists, but its abstract does not give this number.
- content/clinic/im_lx.txt line 91 (residual mass over half the volume predicts failure): Pameijer 1999 (PMID 10487556) is the right paper; local control was 10% in its worst CT group, but the abstract as returned was cut where that group is defined.
- content/clinic/im_lx.txt line 93 (periosteal reaction after irradiation suggests infection): no source found.
- content/clinic/im_film.txt line 38: septal haematoma drained "the same day". Accepted, though many units say at once; facefx.txt gives no time.

## FOR THE COORDINATOR
- Caption of dk514_2 (js/data.js, nasopharyngeal carcinoma): "T1N2, stage III" is eighth edition; it is stage II in version 9 (Pan 2024, PMID 39388190). Left alone as a book caption; consider adding "(eighth edition)".
- content/clinic/im_post.txt line 88: NI-RADS now also has an MRI version (2025, PMC12805746). Extra detail, not an error.
- The sixth edition UK guideline (PMID 38482835) is not open access, so its chest CT advice was not read; the 2016 text and NICE NG36 were used.

### Needs a web page or a book
- none essential

## Batch img05

### Could not be confirmed
- js/data.js and js/anno.js, bk2_15 label 6 "Hypoglossal nerve canal": the number is in soft tissue beside the occipital bone, below the petro-occipital fissure. The same place on bk4_8b is called the jugular foramen, and the canal itself is clear only on bk2_17. It could be the outer opening of the canal, so left.
- bk8_16 label 2 "Sublingual gland": the printed number is in soft tissue just above the hyoid, far back for this gland. Only the tip was corrected.
- bk6_14 label 4 "Inferior orbital fissure": the tip is at the low front end of the fissure, behind the maxillary sinus. Left.
- bk8_19e label 20 "Hypopharynx": the number is near the tongue base, perhaps still oropharynx. Left.
- bk4_7 label 7: certainly not the foramen rotundum at this level; it may be the back end of the vidian canal or the foramen of Vesalius, so the new name is neutral.
- bk4_10a and bk4_11 a to c: the large vessel comes from the basilar artery; AICA or a shared AICA and PICA trunk cannot be told apart on these slices.
- HOWTO newer-signs: facial nerve enhancement "beyond about 3 months" needs explanation: accepted figure, not looked up.

### Needs a web page or a book
- none essential

## Batch larynx01

### Could not be confirmed
- content/clinic/lxca.txt 220 and 222: T2 65 Gy in 30 or 63 Gy in 28 is credited to Jones 2016. The searches of its open text found only 50-52 Gy in 16 and 53-55 Gy in 20 (early glottic). The doses are plausible; the citation may belong to the Royal College of Radiologists dose document.
- lxca.txt 861: glottic T3 lists the pre-epiglottic space; the TNM glottic T3 definition (and the app's own table) does not. Left alone.
- lxca.txt 24 and facts.et1: tobacco "linked most strongly to glottic cancer"; no usable source found either way.
- Hypothyroidism after radiotherapy: "about 20%" (652) and "up to 30% to 40%" (254) stand side by side; both within published ranges.
- lxca.txt 251: haemoglobin 13 g/dL effect (Fein 1995) was not found for local control by Canaday 1999 (PMID 10030623, T1 only). Left, as Fein says what is quoted.
- cases[3].s0: evidence "favours surgery" for T2b rests on one systematic review; Jones 2016 says most T2b-T3 suit non-surgical preservation. Key left; NICE choice added to the explanation.

### Needs a web page or a book
- KEYNOTE-689 (perioperative pembrolizumab, resectable locally advanced disease, CPS 1 or more; FDA approval June 2025): is it approved and NICE-recommended in the UK? If so, the "Current evidence" box and the T4a regimen row need a line.
- Royal College of Radiologists dose fractionation, 4th edition: T2 glottic schedules.

## Batch larynx03

### Could not be confirmed
- neurolx.txt 125, facts.dy2, cases[1]: adductor respiratory dystonia is "self-limiting, no hypoxia, a surgical airway is not needed". A 2026 paper (PMID 42347526) calls it persistent, and a 2010 series (PMID 21140633) operated on one patient, who kept stridor. No source found that settles the need for a tracheostomy. "Rarely needed" would be safer wording.
- neurolx.txt 148: nerve section 36% lasting, 3% normal voice at three years. Paper not found in the search.
- neurolx.txt 143 and 144: toxin side-effect rates (45% and 22%) and 90% of normal function. Paper not found.
- neurolx.txt 118: dystonia onset peaks at 8 and 42 years, 10% family history, 16% spread. Not looked up.
- aspir.txt 97: fistula 11 to 38% after separation. One series gives 23% (PMID 17011419), another report up to 1 in 3; the exact range was not traced.
- aspir.txt 116: stenosis in over half after reversal. Not traced; PMID 17011419 gives 58% complications of all kinds after reversal.
- croup.txt 138: about 15 hours shorter stay. In the 2018 review; not seen in the parts of the 2023 text I read. Left.
- larynx-voice map: papillomas about 80% of benign laryngeal neoplasms. Not looked up.

### Needs a web page or a book
- WHO Clinical management of diphtheria guideline (February 2024) and UKHSA diphtheria guidance (July 2025, PDF): exact antitoxin bands for laryngeal disease, and whether UKHSA uses the same ones. The Bookshelf copy showed a robot check and the PDF could not be read with the tool.
- NICE CKS Croup and BNFC: current adrenaline, budesonide and dexamethasone wording. Not opened; the app's doses match what I know.

## Batch larynx04

### Could not be confirmed
- laryngitis.txt 187: scleroma series, 22 patients, 13 laryngeal, 3 tracheostomies: paper not found.
- laryngitis.txt 181: more than a third of disseminated leprosy cases in an Indian series had laryngeal disease: paper not found.
- laryngitis.txt 222, 224, 230: ANCA 95%/75%, polychondritis 25 to 50%, pemphigus 80%/40%: sources not opened.
- fb.txt 59: ultra-low-dose CT 0.09 mSv, specificity 66.7%: paper not found. Another study (Gordon 2020, PMC7343722) gives 0.04 mSv, sensitivity 100%, specificity 98%, so 66.7% is one study only.
- fb.txt 103, 113: ventilation study and flexible bronchoscopy 91.3%: papers not found.
- fb.txt 12: "almost 40% of unintentional injuries" in infants: the Canadian statement (PMID 23372401) was seen only as an abstract without this figure.
- stridor.txt 168: icatibant or C1 inhibitor for ACE inhibitor angioedema: worded as "consider", left.

### Needs a web page or a book
- Difficult Airway Society 2025 guideline (PMID 41203471), full text: wording for front-of-neck access. Only the abstract was open.
- UK advice on popcorn and grapes under five: the NHS page read names whole nuts under five only; popcorn and grapes were aligned to the same age.

## Batch larynx05

### Could not be confirmed
- lxcong.txt 113, facts.lm5, case 0: neonatal omeprazole up to 2.8 mg/kg and 3 mg/kg from 1 month (BNFc not open; matches what I know).
- lxcong.txt 137: laryngeal ultrasound 0.84/0.95 in 46 children, and portable 92%/100%: papers not found.
- lxcong.txt 183, 209 to 216, 282: source series for elliptical cricoid, CHAOS and tube sizes not looked up; they fit standard teaching.
- lxcong.txt 334, facts.cy1: subglottic as "the commonest site" of laryngeal cysts; the 105-child review was not found.
- lxcong.txt 462: bifid epiglottis in 40% of Pallister-Hall; lxcong.txt 477: "about 100 cases" of tracheal agenesis (probably more by now).
- lxcong.txt 297: beard-distribution airway risk "about 50%"; Orlow 1997 (PMID 9386676) found 10 of 16 (63%). Left as an accepted range.
- paeds_vs.txt 152: asthma "about 5% of children" looks low for the UK.
- paeds_vs.txt 167: "table foods by 3 years" is much later than UK advice on family foods; may mean mastery of all textures.
- paeds_vs.txt 237: half of 202 stridulous infants with laryngopharyngeal reflux: paper not found.
- paeds_vs.txt 283: baclofen maximum 30 mg a day; NASPGHAN/ESPGHAN 2018 lists 80 mg. The lower figure is safer, left.
- paeds_vs.txt 285, 287, 288: pantoprazole and fluticasone doses for eosinophilic oesophagitis not confirmed; the dupilumab weight bands were not seen in the label extract but match what I know.

### Needs a web page or a book
- UK propranolol (Hemangiol) SmPC and BNFc: exact contraindications (asthma, bronchospasm) and the advice to stop with wheeze.
- BNFc: omeprazole neonatal maximum; whether famotidine is listed for children in the UK.

## Batch larynx06

### Could not be confirmed
- content/clinic/trach.txt 42 and trach.json facts.tm1, cases[0]: TracMan sedation fell "by 2.6 days"; the abstract confirms the design and mortality but the sedation figure was not seen.
- content/clinic/airwaysten.txt 88: 30% fall in home peak flow over 90 days as the trigger for a procedure; no source found.
- content/clinic/airwaysten.txt 165: trial of adjuvant drugs with no effect and 29% reacting to co-trimoxazole; no source found.
- content/cases/lxtrauma.json cases[3].steps[0].no[2]: "A palsied fold stays at the same level". A paralysed fold can sit at a different height, so "usually" may be safer; no source found.
- content/clinic/lxtrauma.txt 183 to 184: fold lower in anterior, higher in posterior arytenoid dislocation; agrees with usual teaching, no source found.
- content/clinic/trach.txt 48: no less pneumonia with early tracheostomy (true of Hosokawa 2015); a 2026 umbrella review (PMID 42739690) reports less pneumonia in randomised trials (OR 0.66). The line is a fair report of the older paper, so left alone.

### Needs a web page or a book
- Difficult Airway Society 2025 guideline (Ahmad et al., Br J Anaesth 2026, PMID 41203471) exists, but the full text is closed (403). Check fona.txt 52 and fona.json cases[1]: is the 8 to 10 cm vertical incision the default only when the membrane is impalpable or unassessed, or for everyone? Is the transverse stab still first when it can be felt?
- UK paediatric CICV algorithm (APA/DAS, 1 to 8 years): only the landing page opened. The surgeon-first step rests on Huang 2019, AIDAA 2025 and ESAIC/BJA 2024.

## Batch larynx07

### Could not be confirmed
- cases/trachtum.json cases[4].steps[2] and clinic/trachtum.txt line 49: cricoid chondroma "radical resection", simple excision keyed wrong; clinic/benign.txt says preserve as much cricoid as possible. The two topics pull in different directions; no source settled it.
- clinic/laser.txt lines 136 and 241, boards/laser.html, clinic/anaes.txt: ASA 2013 advisory quoted as "ideally under 30%". The paper exists (PMID 23287706) but its text was not reachable; the figure itself is accepted practice.
- clinic/anaes.txt line 96: video laryngoscopy "recommended first in the American guidelines": wording of the ASA 2022 guideline not confirmed.
- cases/trachtum.json and clinic/trachtum.txt: SEER, node and survival percentages, and the 21% to 3% mortality figures: source papers not found.
- Lidocaine, bupivacaine and propranolol doses match my knowledge of the BNF; the BNF site refused access.

### Needs a web page or a book
- Does the ASA 2013 operating room fire advisory state a 30% oxygen figure?
- Does DAS 2025 change anything else in the anaes topic (video laryngoscopy as first choice, cricoid pressure)? Only the abstract was readable.
- RCUK or Association of Anaesthetists: adult IV adrenaline dose for perioperative anaphylaxis (left out of the new text because not confirmed).

## Batch mouth01

### Could not be confirmed
- content/clinic/pharyngitis.txt line 42 (also board, facts.ap4, cases[0].steps[1].ex): "about 16 hours" shorter, credited to Spinks 2021. Not in the 2021 abstract; full text was not open. It may come from the earlier version of the review.
- content/clinic/tonsil.txt line 286 (also board, facts.qa5, case 0): quinsy recurrence about 17%; no single source found. Within the reported range.
- content/clinic/deepneck.txt line 144 (also board, facts.cx2, case 3): Lemierre, two to three weeks IV. Recent reports give 3 to 6 weeks in total. The text does not state the total; left alone.
- content/clinic/deepneck.txt line 126: co-amoxiclav 30 mg/kg every 8 hours for "children". I believe infants under 3 months have it every 12 hours, but the BNF for Children refused access (403).
- content/clinic/tonsil.txt lines 193 to 203: antitoxin bands, clarithromycin 14 days, azithromycin 7 to 10 days and two swab sets were not checked against the UKHSA document (PDF only, not opened).
- Parapharyngeal abscess: the short "never through the mouth" lines (board line 128, article lines 275 and 281, cases[2] take) were left as the exam rule. The exception is proposed in the article, facts.pp3 and one explanation. Evidence for it is case reports only.

### Needs a web page or a book
- UKHSA diphtheria guideline: the app cites the 2024 edition (tonsil.txt lines 208 and 338). GOV.UK now carries "2025 guidelines", updated 17 July 2025: https://assets.publishing.service.gov.uk/media/68778311f5eb08157f3637d8/National_diphtheria_guidance_July2025.pdf . Have the antibiotic choice and course, antitoxin dose or clearance swabs changed? Then update the year.
- BNF for Children: co-amoxiclav IV interval under 3 months.

## Batch mouth02

### Could not be confirmed
- content/clinic/osa.txt 2, content/boards/osa.html 3, cases[0]: "every patient with OSA snores". A few do not (and snoring can stop after palatal surgery). Classic teaching line, no good source found.
- content/clinic/osa.txt 47, facts.df1, board: AHI "also called" respiratory disturbance index. Strictly RDI also counts effort-related arousals (AASM); older textbooks equate them.
- content/clinic/oraldis.txt 57 and board: aciclovir 400 mg five times a day for the immunocompromised gives no smaller dose for under 2 years (I believe BNFC gives 200 mg). Not confirmed.
- content/clinic/oraldis.txt 55: benzydamine spray "6 years and over"; the spray also has weight-based dosing under 6, as I recall.
- content/clinic/oraldis.txt 199 and 203: rituximab as first line fits EADV 2020 (Joly et al.); I could not read the cited BAD 2017 text to see whether it says the same.
- content/clinic/oraldis.txt 282: oral mucosal melanoma 5-year survival 12 to 15% looks like an older series.
- content/clinic/oralanat.txt 186: "about 7,900 receptor cells" with 2,000 to 5,000 buds of 50 to 150 cells each does not add up; source not found.
- content/clinic/pharanat.txt 115: posterior wall ends at the cricoarytenoid joints (textbook); TNM takes it to the lower border of the cricoid.
- content/maps/throat-sore.json: Lemierre "two to three weeks IV"; many reports give three to six weeks in total. The ap_sore article only says "prolonged".
- content/cases/ap_sore.json cases[2].steps[3]: the question opens "Biopsy is benign", which belongs to no patient in that case (editing slip, not a medical error).

### Needs a web page or a book
- BNFC: oral aciclovir dose for an immunocompromised child under 2 years.
- BAD 2017 pemphigus guideline: is rituximab with prednisolone listed as first line?

## Batch mouth04

### Could not be confirmed
- content/clinic/hypoca.txt line 9 (also board, facts.sm1, and pharanat.txt line 115): posterior pharyngeal wall "to the cricoarytenoid joints". NCI PDQ takes the hypopharynx to the inferior border of the cricoid, and I believe UICC gives the same limit for the posterior wall, but no source for the subsite wording could be opened.
- content/clinic/oral_ca.txt line 66: greater palatine foramen "medial to the second molar". The third molar is the usual landmark; no source giving the position was opened.
- content/clinic/tonsil_ca.txt line 298 (ECOG 2008): the abstract gives 95% v 62% overall survival for all sites. The 94% v 58% figures may be the oropharynx subset, and "disease-free" should probably read "progression-free".
- content/clinic/tonsil_ca.txt line 280: oropharyngeal cancer in US men rising 3.8% a year (1992 to 2015).
- content/clinic/tonsil_ca.txt line 299: 63% HPV-positive in the combined RTOG analysis (published: 39.5% in 9003, 68.0% in 0129).
- Lip repair: oral_ca.txt uses lip switch for a third to two-thirds and Karapandzic above two-thirds; tonsil_ca.txt uses a half as the change-over. Both ranges are in use (hnrecon.txt records this), so left alone.
- Sites that refused access: NHS England NDRS staging sheets (403), NCBI Bookshelf (robot check). TNM 9 was checked from the UICC committee's paper instead.

### Needs a web page or a book
- Has NICE issued guidance on perioperative pembrolizumab for resectable disease (KEYNOTE-689)? Only the US label was confirmed.
- UICC TNM 9 wording for the lower limit of the posterior pharyngeal wall subsite.

## Batch mouth06

### Could not be confirmed
- fbfood.txt 61, board line 31, facts.cf2, cases[1].steps[2].ex: "Jackson's sign" is used for tenderness beside the trachea. Elsewhere the name is often given to pooling of saliva in the pyriform fossa. No openable source found.
- fbfood.txt 180 and 181: "over 90% of major morbidity and death" and "0% to 0.6%": the poison centre page shows these only as charts.
- fbfood.txt 187: "musical greeting cards are now largely safe": no source found.
- fbfood.txt 245: powder detergents, lethargy, seizures or coma "up to 7.9%": no source found.
- tonguetie.txt 17, facts.bf1, cases[0].steps[0].ex: a breastfeed "over 20 minutes needs assessment". This looks too short; UK teaching, from memory, is 5 to 40 minutes. Not proposed, because no source could be opened.
- tonguetie.txt 78: AAO-HNS "no agreement on any statement about posterior tongue-tie": the abstract does not settle it.
- tonguetie.txt 83: "better milk transfer and supply" is stated as an effect, while Cochrane found no consistent breastfeeding gain. FROSTTIE (PMID 37839892) is missing: 169 of 870 infants, stopped early, no difference at 3 months, inconclusive.
- tmj.txt 57 and 84: splints are advised first. The BMJ 2023 guideline on chronic TMD pain (PMID 38101929) is conditionally against reversible splints and strongly for CBT, supervised jaw exercise and education. Not proposed: UK dental practice may still use splints (not checked).
- tmj.txt 129 to 133: success rates (70 to 95%, 97%, 94%, over 80%, 90% at 14 years): not checked.
- syndr.txt 114 to 149: most 22q11.2 percentages not checked individually (GeneReviews blocked the tool).

### Needs a web page or a book
- UNICEF UK Baby Friendly breastfeeding assessment tool: normal length of a feed.
- Meaning of "Jackson's sign" in a standard ENT source.
- UK guidance on splints for TMD (Royal College of Surgeons, 2024) against BMJ 2023.
- GeneReviews 22q11.2 deletion: figures in syndr.txt 114 to 149.

## Batch neck01

### Could not be confirmed
- para.txt 124 and its copies: "cannot be followed up" as a Fifth Workshop criterion. The review table I read (PMID 43088981) does not list it; the full guideline is not open. Harmless, left.
- thyroid.txt 514: "High risk (tumour over 4 cm ...)" for radioiodine. This fits NICE (T3) but not the ATA 2025 tiers, where T3a alone is not high risk. Left.
- thyroid.txt 184: about 90% of Graves patients hypothyroid a year after radioiodine; 236: cold nodule in a Graves gland malignant in about 45%. Sources not found, both look high.
- thyroid.txt 505: Bethesda IV malignant in about 58% of children; source not found.
- thyroid.txt 472: microcarcinoma radiofrequency ablation 79% complete disappearance; a newer meta-analysis (PMID 42849890) gives 87.2%. Both are "a meta-analysis", left.
- para.txt 84 and 86: 4D CT 10 to 28 mSv and fluorocholine 96% not traced to a paper.
- UICC TNM 9 "thyroid unchanged" and the new parathyroid table: no open source found.
- Thyroid storm doses: ATA 2016 full text not opened; they match the doses I know.
- Hypercalcaemia doses: the Society for Endocrinology 2016 text could not be opened (robot check, not retried); they match what I know.

### Needs a web page or a book
- MHRA: is pralsetinib (Gavreto) still licensed in Great Britain?
- NHS England or NICE: is dabrafenib with trametinib funded for BRAF V600E anaplastic thyroid cancer?
- BNF: current IV levothyroxine and liothyronine doses for myxoedema coma, against the 2026 joint consensus.

## Batch neck02

### Could not be confirmed
- content/clinic/salivary.txt 25, board, facts.an3: facial artery "grooves the deep part". I believe it grooves the back of the superficial part. No open source found.
- content/clinic/salivary.txt 136, facts.su1, cases[1]: postoperative parotitis "1.7 per 100,000 operations". Source not found; older books give far higher figures.
- content/clinic/salivary.txt 137: a quarter of medically ill patients with parotitis have a cancer. Source not found.
- content/clinic/salivary.txt 195, facts.st1, cases[0]: stones commonest in the fifth to eighth decades. Saleem 2025 (PMC12156194) says fourth to sixth.
- content/clinic/salivary.txt 284, board, facts.ns1, cases[9]: necrotising sialometaplasia heals in five to six weeks. Reports give 4 to 8 or 4 to 10 weeks (PMC9884392); inside the range, so left.
- content/clinic/salivary.txt 155: about 20% of children with HIV have parotid disease; content/clinic/ap_saliv.txt 62: over half have head and neck masses. Not settled.
- content/clinic/salivary.txt 323: glycopyrronium doses match my memory of the BNF for Children, but the site refused access. Doses in the licensed solution are given as glycopyrronium base, so brands are not interchangeable.
- content/clinic/salivary.txt 129 to 131: co-amoxiclav, flucloxacillin and clindamycin doses checked from memory only (BNF site refused).
- content/clinic/saltum.txt 135: definitive radiotherapy controls about 36% at 10 years. Not found.
- content/clinic/saltum.txt 89: pN0 "requires at least 6 nodes examined" under TNM 9. Not confirmed.

### Needs a web page or a book
- content/clinic/saltum.txt 143, facts.mg4, cases[14]: RTOG 1008 "results awaited". Has it reported in 2025 or 2026? None found in Europe PMC.
- content/clinic/saltum.txt 152 and 380: Sood 2016 comes from the fifth edition. The sixth edition (Homer and Winter, J Laryngol Otol 2024, PMID 38482835) replaces it; does its salivary chapter change neck or radiotherapy advice?
- BNF and BNF for Children: glycopyrronium, hyoscine patch and parotitis antibiotic doses.

## Batch neck03

### Could not be confirmed
- neckmass.txt 344: Novoa, Head Neck 2012, core biopsy 96% accuracy and 87% specific diagnosis: paper not found by search.
- vascneck.txt 55: SSTR2 "expressed in about half". A 2026 series (PMC13653817) found the strongest expression in head and neck paragangliomas, so half may be low; it gives no contradicting percentage in the abstract.
- paeds_neck.txt 135: IV co-amoxiclav 30 mg/kg every 8 hours is the dose from about 3 months; younger babies may need 12-hourly dosing. BNFC refused access. The row already points to BNFC.
- paeds_neck.txt 202: whether the Nicoucar review itself advises "open over 8, cautery if younger": the abstract seen is cut off.
- paeds_neck.txt 203: 21 of 23 children (91%) and the 84-patient review: sources not found.
- vascneck.txt 157-159, 165: carotid injury (1,181 cases), nerve injury and 96.8% control figures: not looked up.
- vascneck.txt 78 (5-year survival 78% regional, 12% distant), 93 and 123 (doubling times), 335 (sirolimus 82%): searches did not return the source papers.
- vascneck.txt 23 and board "proliferates for about a year" against "mostly complete by 5 months" (Krowchuk 2019): left as an accepted range.

### Needs a web page or a book
- BNFC: IV co-amoxiclav interval under 3 months.

## Batch neck05

### Could not be confirmed
- hnrt.txt 64: 72% hypoxic at baseline on FMISO-PET. The trial abstract (PMID 38241600) confirms 94% and 100% but not 72%.
- hnrt.txt 132: hazard ratio 0.69 with multi-agent regimens.
- hnrt.txt 133: only 77% completed radiotherapy after TPF.
- hnrt.txt 134 and 258: treatment deaths 10% v 4% in DeCIDE, four induction deaths in PARADIGM. Not in the abstracts.
- hnrt.txt 140: larynx preservation 88% v 80% with cetuximab.
- hnrt.txt 143: HN004 locoregional failure 32% v 15%. The part of the paper I read gives crude rates of 31% v 19%; the 2-year rate was not seen.
- hnrt.txt 150: MC1675 progression-free survival 42.9% v 100% in pN2 with extranodal extension.
- hnrt.txt 205: chemotherapy added in T2N0 glottic cancer raised disease-specific mortality. Registry paper not found.
- hnrt.txt 211: 41% with a functioning larynx at 2 years (VA study); the abstract gives only 64% preserved.
- hnrt.txt 215: neutropenia 57% v 35% (GORTEC 2000-01); not in the abstract.
- hnrecon.txt 187: "peroneal arteries often atherosclerotic". Many authors call the peroneal the least affected leg artery. No source found.
- Facial reanimation: 18 to 24 months is kept as the classic answer; no open source could be read (one proposal is checked false).
- hnrecon flap figures (coupler over 3 mm, supraclavicular partial loss 8 to 14%, fistula 7% to 0%): not traced.

### Needs a web page or a book
- MC1675 and HN004 full-text figures above.
- Current NICE position on perioperative pembrolizumab (KEYNOTE-689); the app says only "approved".

## Batch neck06

### Could not be confirmed
- content/clinic/jaw.txt 153, cases/jaw.json cases[14].steps[1].ex: recurrence 19.6% in Fowler's 46 cases; the abstract gives no figure. A review of 169 cases gives 21.6% (PMID 28744957), so the message holds.
- content/clinic/jaw.txt 72: enucleate a lucency that persists more than 6 months after root treatment; seems early, no source opened.
- content/clinic/skinca.txt 18: tanning bed figures (SCC 83%, BCC 29%, melanoma 11%).
- content/clinic/skinca.txt 219: UICC TNM 9 staging the lip vermilion as skin; NDRS page refused access.
- content/clinic/paeds_ca.txt 410: interferon-beta survival 96.7%; the 2012 abstract was cut off before the figure. Pembrolizumab response 22% not checked.
- content/boards/paeds_ca.html 105: rhabdomyosarcoma "~90% resected, ~40% metastatic" kept. For metastatic disease one review gives 5-year survival 58% fusion-negative and 19% fusion-positive (PMC12524314); 90% not sourced.

### Needs a web page or a book
- BAD 2020 cutaneous SCC guideline (Keohane, PMID 33150585): is the high-risk thickness over 4 mm (very high over 6 mm)? neck06-14 rests on this and is marked unchecked.
- TNM 9: is the lip vermilion staged with skin carcinoma of the head and neck?

## Batch nose02

### Could not be confirmed
- crs.txt 183 and facts.cu_ch1: adenoid biofilm 80 to 99% v under 7%. The abstract (PMID 17309976) gives means of 94.9% v 1.9%; I recall a range of 88 to 99% but could not see it.
- crs.txt 204: "American consensus supports 21 days"; I recall 20 consecutive days (Brietzke 2014). Not looked up.
- crs.txt 196: caption says T2 MRI shows an "enhancing" rim; T2 shows bright signal, not enhancement. Check against the figure.
- crs.txt 272 to 286: ICAR:RS 2021 grades (oral steroid as option, biologics B); full text not open.
- crs.txt 247 and 268: NHS access to biologics for polyps; NICE position not checked.
- afs.txt 92: Aspergillus as about 70% of acute invasive cases; other series put the Mucorales first.
- nphys.txt 117: methacholine cut-off of 4 mg/mL; British practice has used 8 mg/mL. NG245 gives no figure in the recommendation.
- nphys.txt 90: nasal nitric oxide sensitivity 97.5%, specificity 96.4%; recent cohorts are reported as slightly lower (PMID 41928691).
- nphys.json cases[5].steps[0]: the nasopulmonary reflex as the cause of hypoxia after packing is the classic textbook answer; left.
- rhinitis.txt 157 v 213: cromoglicate four to six times a day v two to four. ICAR 2018 says 3 to 6; the UK label was not checked. Left.
- rhinitis.txt 180: MHRA 2016 advice to use beclometasone with boosted protease inhibitors; page not found.

### Needs a web page or a book
- MHRA Drug Safety Update, December 2016, on cobicistat, ritonavir and steroids: confirm the beclometasone advice.
- NICE position on dupilumab and mepolizumab for nasal polyps.
- Local or national advice on empirical antibiotics for cavernous sinus thrombosis (map card, proposal nose02-13).

## Batch nose03

### Could not be confirmed
- clinic/gpa.txt 171: untreated GPA, "over 80% dead within 3 years". The often-quoted older figure is about 80% within 1 year; no readable source found.
- clinic/gpa.txt 168: rhinology figures for GPA (crusting 69%, perforation 33%, saddle 23% and others); also ap_crust.txt 54. Source paper not found.
- clinic/gpa.txt 139: blastomycosis site percentages (skin 70%, larynx 22%, nose 9%). Not checked.
- clinic/gpa.txt 270: septal perforation in 4.8% of habitual cocaine users. Source not found.
- clinic/septum.txt 14: nasobuccal membrane "ruptures by the tenth week"; most embryology puts it earlier (about weeks 6 to 7), but no readable source gave the week.
- clinic/septum.txt 139: "in a randomised trial" steroids did not help a deviated septum: trial not identified.
- clinic/septum.txt 149: 20 to 35% dissatisfied, and valve narrowing in up to 95% after failed septoplasty: not checked.
- clinic/atrophic.txt 21: aspirin increases viral shedding (classic textbook claim): original trial not found.
- clinic/atrophic.txt 110: hypertonic 3% saline in atrophic and elderly rhinitis: trial not found.

### Needs a web page or a book
- BASHH syphilis guideline 2024: confirm benzathine penicillin dosing for early and late disease (site not reachable; CDC used).
- BNF: wording of the methotrexate and co-trimoxazole interaction (site refused).

## Batch nose04

### Could not be confirmed
- sinus_ca.txt 184, facts.cu_bo, cases[8].steps[0]: permanent visual loss in 43% after prophylactic optic canal decompression. The meta-analysis I could read (Amit 2011, PMC3179490) gives stable vision in 75.6% of operated and 95.1% of observed nerves, so about 24% worse. The advice (observe) is right; the source of the 43% was not found.
- sinus_ca.txt 282, facts.cu_mx2, cases[10]: 5-year disease-free survival 53% v 6%, overall 60% v 9%: paper not found.
- sinus_ca.txt 247 to 279: UICC 9th edition stage groups and the imaging ENE rule for the nose and sinuses: only the older T tables could be checked.
- ap_smell.txt 160: Kaiteki angles (the abstract confirms the position, not the degrees).
- ap_smell.txt 92 (64, 56 and 47% of 2178 patients), 105 (bulb volumes 70 and 64 mm3), 114 (27.5% judged correctly), 122 (children 3.2% and 1.2%): papers not found or figures not in the abstract.
- ap_smell map card and board: full recovery "about 10%" after head injury is the older figure; the article explains this, so the map card was left.
- csf.txt 73: upper limit of pressure "4 cm in infants to 14 cm in adults": source not found.
- csf.txt 173: 92.8% v 81.8% repair success with and without pressure treatment: paper not found by search.
- juv.txt 91: a meta-analysis showing less recurrence after embolisation. The 2026 one (PMID 42087760) confirms less blood loss; its abstract does not mention recurrence.

### Needs a web page or a book
- UICC TNM 9th edition: nasal cavity and sinus chapter, N categories and stage groups.
- UKHSA Green Book chapter 25 (updated November 2026): the PDF did not open; confirm CSF leak as a risk group and the vaccine now used.

## Batch nose05

### Could not be confirmed
- skullbase.txt 144: hyperventilate to PCO2 25 to 30 mmHg. Many neuroanaesthetists now aim for 30 to 35 and use lower levels only briefly; the only trial found (Gelb 2008, PMID 18227320) used 25 and it did reduce brain bulk. No guideline text found.
- pituitary.txt 97, board, facts.dr2, case 2 step 3: hydrocortisone 50 to 100 mg IV at induction "and every 6 hours", with no repeat dose stated. From memory, UK guidance (Woodcock 2020, PMID 32017012) is 100 mg at induction, then 200 mg a day by infusion or 50 mg every 6 hours; full text not reachable.
- pituitary.txt 99, board, facts.dr4, case 5: lanreotide 120 mg every 4 weeks. The US label starts acromegaly at 90 mg then titrates; the UK SPC starting dose was not reachable.
- pituitary.txt 31: stalk effect "usually under about 200 ng/ml". True, but in Karavitaki 2006 (PMID 16984247) the highest of 226 was 3257 mU/l (about 150 ng/ml) and the median 386 mU/l.
- facefx.txt 242, facts.cu_no, case 10: "about 45 mm is clear telecanthus". Many texts use over 35 mm as suggestive and over 40 mm as diagnostic; no open source found.
- facefx.txt 110, case 4: CRASH studied head injury, not optic neuropathy, so it supports the statement only indirectly.

### Needs a web page or a book
- Woodcock 2020 table: perioperative hydrocortisone dose for major surgery.
- UK SPC, Somatuline Autogel: starting dose in acromegaly.

## Batch nose06

### Could not be confirmed
- content/clinic/sinussurg.txt line 185 (also facts.cu_mt and cases[10]): randomised trial of a medialisation suture, lateralisation 19 to 6 of 120 sides, adhesions 13 to 4. Paper not found.
- content/clinic/sinussurg.txt line 146: sources disagree on phenylephrine. A 2011 American review advises against it; a 2021 UK review recommends it. The proposed wording gives both.
- content/clinic/orbit.txt line 201 calls dermoid the commonest benign orbital tumour of children, while question qb-orbit-m4 keys haemangioma as the commonest orbital tumour. Dermoid is not an option there, so the key stands; left alone.
- Doses quoted from the BNF and BNF for Children (ceftriaxone, metronidazole, co-amoxiclav) and from NICE CKS (prednisolone for Bell's palsy) match what I know, but both sites refused the lookup tool.

- Papers the lookup did not return, so the figures quoted are unchecked: Levin 1999 (optic nerve trauma study), the US 63,000-patient complication series, the UK audit complication paper (0.4% and 6.6%; the main audit paper does confirm 3,128 patients and 5% bleeding), and the main NAIROS paper (20-point SNOT-22 difference).

### Needs a web page or a book
- NICE CKS Bell's palsy: does it advise specialist referral when there is no improvement after 3 weeks of treatment? The app (ap_face lines 13, 90, 106, 123) waits for 3 to 4 months.
- Teprotumumab: orbit.txt line 147 mentions only the 2020 US approval. Salvi 2026 (PMC12921392) says approved in the UK in its text but "UK pending" in its table. Check the MHRA and NICE position.

## Batch nose07

### Could not be confirmed
- facplast.txt 108: long nasal bones (over 2 cm) said to narrow the internal valve after osteotomies. The papers I found name SHORT nasal bones as the risk for middle vault collapse (PMID 30429944, 35070920). They are different mechanisms, so left.
- extnose.txt 36 and cases[0].steps[3].ex: in suspected cavernous sinus thrombosis from a furuncle the regimen "broaden to a third-generation cephalosporin with metronidazole" does not say to keep specific staphylococcal cover (flucloxacillin). No open guideline found. Worth a senior or microbiology view.
- extnose.txt 105: spreader graft length 10 to 15 mm looks short against the lengths I know (often 15 to 25 mm or more); no source found.
- extnose.txt 148: 87% BCC and 11% SCC, source not found.
- extnose BCC age: no age table opened; the proposals rest on the article and are marked checked false.
- congnose.txt lines on glioma split 60/30/10 and stalk 15 to 20%, and encephalocele 1 in 6000: standard figures, primary source not opened.
- ap_pain.txt 95, 119, 121: TMD percentages, NNT and NNH, and MVD complication rates not traced to their papers.
- nfb.txt 69: ivermectin 200 micrograms/kg for nasal myiasis, no source opened.
- "Obligate nasal breathers" also stands in js/data.js (three cards or questions, near characters 81437, 301322 and 312095), outside my packs. Change them together with nose07 proposals on the same phrase, or leave all.

### Needs a web page or a book
- BAD 2021 BCC guideline (PMID 34050920, text not open): margins for a high-risk facial BCC. The app gives 3 to 5 mm for the nose; skinca.txt gives about 4 mm for low-risk lesions. If the guideline asks for 5 mm or more at high-risk sites, change extnose.txt 151, its board, facts.tu2, cases[2] and the map card.
- NICE CKS Boils: first-line antibiotic for a furuncle on the face.
- BNF: ivermectin in pregnancy and under 15 kg.

## Batch op01

### Could not be confirmed
- 1 line 139 and 158: EMG needle 25 or 26 gauge in one place, 27 gauge in the other. Both are in use.
- 1 auth.js, no[2]: "Anticoagulation that cannot be paused" as a reason not to inject, while line 16 says many patients continue it. No source found.
- 2 line 21: voice no better or worse in 1 to 2%; line 156: series of 148 patients. Papers not found.
- 4 line 96: bevel medial or anterior, against the Cummings figure (away from the free edge). The proposal only says that the books differ.
- 8 line 168: Bent 1993 (PMID 8414560). The abstract says early repair (within 48 hours) does better and injury type roughly predicts outcome. "Airway outcome usually does not" correlate is not in the abstract.
- 8 line 135: high-flow nasal oxygen as a bridge in laryngeal trauma. Possible risk of worse surgical emphysema; no source found.
- 8 line 38: group 4 as "two or more" fracture lines; some texts say more than two.
- 11 line 57: "choose the narrowest laryngoscope" against the largest scope taught in chapter 2. Could be a deliberate TLM teaching; not changed.
- 12 line 13: clindamycin alone in penicillin allergy has no Gram-negative cover; no source retrieved.
- 12 line 142: tube feeding only after bowel sounds return looks dated; ERAS 2017 (PMID 27737447) exists but its text on this was not seen.
- 12 line 174: Dufour 2004 local control 91.4% confirmed; survival 84% and 74% and preservation 89.8% are not in the abstract.
- 12 auth.js, no[3]: FEV1 under about 50%, while line 41 says no threshold defines suitability.

### Needs a web page or a book
- 5 line 54: tetracaine 0.5 mg/kg nebulised (35 mg in 70 kg) with lidocaine 2 mg/kg, plus nasal and injected lidocaine. Is this within the maximum topical tetracaine dose? This is the most important open point.
- 8 line 135: is high-flow nasal oxygen acceptable in a suspected laryngeal fracture?
- 11 line 57: laryngoscope width advised for transoral laser surgery.
- 12 line 13: UK advice on prophylaxis in penicillin allergy for clean-contaminated neck surgery.

## Batch op02

### Could not be confirmed
- 13 line 9 against the brief: subglottic limit 5 mm for primary cancer (chapter) or 10 mm in front and 5 mm behind (brief). Both figures are in the literature, for different operations. Left alone.
- 16 lines 72 and 157: carotid bradycardia drill gives lidocaine but not telling the anaesthetist or atropine. An omission, no source found.
- 16 line 180: contrast swallow at 5 to 7 days for everyone; many wait longer after radiotherapy, and many use water-soluble contrast first. No source settled it.
- 16 line 130 (1 to 1.5 cm below the edge) and 25 line 32 (not more than 10 mm): the puncture level differs between the two chapters; treated as a difference between books.
- 14 line 161: 10-year control of 95% against 69% for T2N0; 14 line 163: 457 patients: papers not found.
- 15 line 142: French series of 84 tumours, laser feasible in 30%: paper not found.
- 18 line 88: rigid bronchoscopy success of 99.9%: not found.
- 20 line 86: stenosis 3.4 times commoner after percutaneous tracheostomy: not found.
- 25 line 68: ActiValve median life from 21 to 336 days: that paper was not found; Graville 2011 (PMID 21381042) shows a similar rise, 1.9 to 10.3 months.
- Halum 2012 rates (1.4%, 5.6%, 7.1%): paper exists, but these numbers were cut from the abstract seen.

### Needs a web page or a book
- BTS bronchoscopy guideline 2013 (Thorax 68 Suppl 1): what maximum topical lidocaine dose does it give, if any? Settles op02-10 and dr_lido line 44.
- UK advice on timing and type of contrast swallow after salvage laryngectomy.

## Batch op03

### Could not be confirmed
- 30 line 44: half the postoperative deaths in Shaha's 320 patients were from the airway: the series exists (Am J Surg 1984, PMID 6486312) but the abstract does not give this.
- 30 line 64: pull-through against lip-split in T4a disease, interincisal opening of 15 mm: paper not found.
- 30 line 158: node risk 13%, 46% and 65% by depth: source not found.
- 45 lines 90 to 100: transnasal oesophagoscopy figures (sensitivity 89%, success 83 to 99%, oesophagitis 63%): not found in the searches made.
- 46 line 88: Howell et al., Laryngoscope 2024, 147 patients, 7.9% against 3.7%: the POUCH group exists, but this paper with these figures was not found.
- 57 line 46: tongue base suspension with palatal surgery succeeds in 20% to 57%: not looked up.
- 59 line 67: mandibular advancement alone, about 75% cure when over 16 mm: source not found.
- 40 line 13: ciprofloxacin with metronidazole in penicillin allergy: acceptable only when other agents are unsuitable (MHRA). Left alone.
- 35 brief q[1]: Dingman is also a possible gag for this surgery, so the options are loose. Left alone.

### Needs a web page or a book
- Howell et al. 2024 (Zenker, open against endoscopic, 147 patients): does it exist with these figures?
- Current manufacturer MRI conditions for the Inspire device sold in the UK (op03 proposals for chapter 56 rest on a 2021 review).
- NCCN or UK 6th edition wording on definitive chemoradiotherapy for unresectable (T4b) hypopharyngeal cancer.

## Batch op04

### Could not be confirmed
- 60 line 46 and 78 line 47 (Bethesda I), and II and VI: the averages 4% and 97% rest on the app's thyroid topic, not on an open copy of the 2023 paper.
- 64 lines 12 and 208, 65 line 13, 66 line 13: whether an isolated clean neck dissection needs prophylaxis ("not needed", "24 hours helps cheaply", "no clear benefit", "first-generation cephalosporin"). SIGN 104 could not be opened.
- 64 line 207 (seroma, 25 mL in 24 hours), 65 line 154 (20 mL in 8 hours), 80 line 137 (20 mL in 24 hours): drain criteria differ by chapter. Accepted ranges vary, so not changed.
- 64 line 212: elective against emergency carotid ligation, 14% against 64% mortality: source not found.
- 64 line 217: accessory nerve in front of the vein in 70%, behind in 27%: PMC11014881 gives lateral in 67 to 96%, so acceptable.
- 72 line 35: a prestyloid tumour "displaces the fat backwards": many radiology texts say medially (deep lobe of parotid). No open source settled it.
- 73 line 148: "Litle and colleagues found no benefit under 5 cm" and "Moore and colleagues": not checked.
- 76 line 187: delay beyond two days "more than doubled" morbidity and mortality: paper not found.
- 80 line 149: Lang meta-analysis with more temporary nerve palsy: the 2014 paper itself was not found (Son 2015, PMID 25634780, confirmed).
- 80 line 11: brachial neuropathy about 2% with the transaxillary route: not checked.

### Needs a web page or a book
- SIGN 104 or the current UK advice on antibiotic prophylaxis for clean neck dissection.
- Direction of parapharyngeal fat displacement in prestyloid tumours (Radiopaedia or a radiology text).
- American Thyroid Association 2025 guideline: wording on prophylactic central dissection, for 67 line 154 and 78 line 187.

## Batch op05

### Could not be confirmed
- 82 line 53: "a fifth needed a laryngectomy" in one series: paper not named, not found.
- 84 line 53: carcinoma "under 5%" of primary hyperparathyroidism: usually quoted as under 1%, not looked up.
- 88 line 170: juvenile recurrent parotitis 69% and stones 15% of paediatric cases: not found. The 73% without further attacks is confirmed (Ramakrishna 2015, PMID 25393103).
- 88 line 184: stable or increased flow in up to 66% after hilar stone removal: not looked up.
- 91 line 126: tongue numbness 81% and reduced movement 68%: Hong 2008 (PMID 18922339) gives 74.0% and 70.1%; the older Hong 2000 paper gives no figures in its abstract.
- 92 line 53 and 178: FNA about 10% false positives and 52% sensitivity: single-series figures; the Schmidt 2011 meta-analysis (PMID 21685031) shows higher overall accuracy (area under the curve 0.96) but varied results.
- 92 line 50: Warthin tumour "high T2 signal": the solid part is often dark or intermediate on T2; not looked up.
- 96 line 73: oral antibiotics while splints are in after perforation repair: left alone because this is graft surgery.
- 98 line 161: 97% against 62% in 537 patients: paper not found.
- 98 line 169: greater palatine canal needle bent at 1.5 cm: many descriptions use about 2.5 cm in adults; no source settled it.

### Needs a web page or a book
- Packiri 2017 full text: does it say marsupialisation first, gland excision for recurrence? The abstract does not (proposal on 89 line 73).
- Greater palatine canal injection: accepted needle depth in adults.
- Current UK guidance on antibiotic prophylaxis for septoplasty and septorhinoplasty (SIGN 104 link is dead).

## Batch op06

### Could not be confirmed
- 100 line 41: sclerotherapy cohort of 67 patients: not found (Boyer 2015 has 17, Hanks 2014 has 36).
- 102 line 82, 83, 87: the 24-month randomised trial, 157 dilations in children, 81% and 12%: not checked.
- 102 line 81: sham-controlled trial for headache: paper not found.
- 103 line 189: 6% of chronic rhinosinusitis is dental in origin: other sources often give higher figures; not settled.
- 106 line 88: epiphora 12%, numbness 24% and 29%: source not found.
- 107 line 155: residual disease 30% open and 24% endoscopic: source not checked.
- 108 line 134: suture trial, 19 to 6 of 120 sides: paper not found.
- 108 lines 220 to 224: audit figures match what I know, but were not looked up.
- 109 brief (auth.js, cx): double vision "on looking up and in" fits an acquired Brown syndrome; superior oblique weakness is worse looking down. Left alone.
- 110 line 42: ostium in the inferior and medial quadrant: recent CT studies place it in the middle or upper third of the face (PMID 32511007, 41801353). Left alone.
- 110 line 175: superior turbinate histology, 16% and 12%: paper not found.
- 114 line 92: infection 18% in a 1970s series: not in the abstract of Hardy and Montgomery 1976 (PMID 949159), which gives 6% revision for infection.

### Needs a web page or a book
- Piccirillo 2018 full text: do the outcome statements number 31 with 2 reaching consensus? The abstract gives only 13 agreed and 45 not.
- Hardy and Montgomery 1976 full text: infection rate after fat obliteration.

## Batch op07

### Could not be confirmed
- 116.txt 30 (and content/clinic/csf.txt 139): intrathecal fluorescein sensitivity 66%. Other sources are higher: Raza 2016 92.9%, Xie 2022 median 96%, Seth 2010 about 74%. Specificity 100% agrees.
- 116.txt 31: MR cisternography specificity 0.57. Xie 2022 (PMC8972957) gives a median of 0.77.
- 117.txt 47: 14 mm and 20 mm between the carotids: not looked up; matches what I know.
- 119.txt 23, 27: 15% nerve pain, 6% CSF leak, under 2% infection: attributed to the textbook, not found.
- 122.txt 136: residue 6 to 39% (0 to 17% planned endoscopic): not checked.
- 124.txt 153: lumbar drain complications 5% minor and 3% major: not in the abstract of Tien 2016.
- 124.txt 155: Soudry 94% against 82% in high-flow leaks: abstract supports the direction, not the figures.
- 125.txt 127: 13% of facial nerve schwannomas present as a canal mass: not found.
- 127.txt 75: nerve 2 to 5 mm from the annulus: Adad 1999 supports the 70% and the posteroinferior site; distance not in the abstract.
- 129.txt 126: ETDQ-7 improvement 90.6% against 45.1%: not in the abstract of Poe 2018 (the 51.8% against 13.9% is).
- op07-19: the AAO-HNS advice against pressure devices is not in the abstract; taken from content/clinic/meniere.txt, supported by the 2023 Cochrane review.

### Needs a web page or a book
- None that changes safety. If access allows: full text of Poe 2018 and Tien 2016 for the figures above.

## Batch op08

### Could not be confirmed
- 131 line 115: traumatic perforation meta-analysis, closure 84 to 95% (patch) against 77 to 85% (watching): paper not found.
- 131 line 54: blast injury, 40 to 90% rupture and 38 to 78% heal by 6 months: not checked against a source.
- 133 line 33: "Pregnancy can bring it on": classic teaching, also in clinic/otosc.txt line 24, but the Brazilian task force 2023 (PMC10474207) finds no evidence. Left alone.
- 133 line 33: "Most cases are familial": reported family history is about 50 to 60% (PMC10474207). Left alone.
- 133 line 271: revision causes 53%, 26%, 14%: source not found; a 2025 series of 308 (PMC12180555) gives similar figures (56% displaced, 17% incus erosion).
- 134 line 208: obliteration review of 13 studies, 1534 patients, 5.9% and 5.8%: paper not found.
- 134 line 210: 4.9% intraoperative CSF leak after canal wall reconstruction: not in the abstract of Walker 2014 (5.6% infection is).
- 136 line 84: Schraven et al., Otol Neurotol 2016 (83 patients, 15.6% revision): this paper was not found in Europe PMC.
- 138 line 181: Iowa 23 of 26: not found.
- 138 lines 12 and 73: hyperventilation to PaCO2 about 25 mmHg is lower than many anaesthetists now accept (often 30 to 35); no source settled it.

### Needs a web page or a book
- Schraven et al., Otol Neurotol 2016, Vibrant Soundbridge revision rate: does it exist with these figures?
- AAO-HNS Bell's palsy guideline 2013 full text: confirm steroid doses and the 3-month referral rule behind op08 proposals for chapter 138 (American Family Physician 2023 confirms both).
- Current neuroanaesthesia advice on PaCO2 for brain relaxation in middle fossa surgery.

## Batch op09

### Could not be confirmed
- 140 line 135 and 145 line 54: geniculate roof dehiscent in "up to 15%" against "about 25%" (clinic/tbfx.txt line 72 also says a quarter). Both circulate; no source found. Left alone.
- 140 line 44: Danish series 17% and 28.9% growth: the 2006 paper was not retrieved. The 2021 update (PMID 33068429) gives 21% and 37% at 5 years.
- 142 line 219: "fewer new cranial neuropathies than surgery" is not in the Guss abstract.
- 142 line 224: "Martin and colleagues" radiosurgery series (20%, 77%, 97%, 94%): not found.
- 142 line 187: radiosurgery controls over 94% of jugular foramen schwannomas. Kano 2018 (PMID 29125412) gives 87% at 5 years and 82% at 10.
- 145 line 40: pooled 75% and 60% recovery: source not found.
- 145 line 123: Abbaszadeh-Kasbi 2019 not found in Europe PMC. Gür 2021 and Gordin 2015 are confirmed.
- 145 line 108: meningitis 5 to 11% rising to 55 to 88% with a leak: not looked up; these are high figures.
- 146 line 274: whether the 2020 American guideline itself lists sac surgery as a recommended step (full text not open).
- 149 line 59: "minimum of 3 weeks" of treatment for acute dacryocystitis is long; no source found.
- 149 line 207: external DCR as best for acute infection; endoscopic DCR is now used in acute dacryocystitis too.
- 152 line 76: Sciarretta et al. 2017 (surgery in about 16%): not found in Europe PMC.
- 161 line 9: 4, 6 and 9 mm margins for squamous carcinoma are the book scheme. The British Association of Dermatologists guideline (Keohane 2021, PMID 33150585) has its own margins; no abstract or full text was available.

### Needs a web page or a book
- British Association of Dermatologists 2020 squamous carcinoma guideline: margins for low, high and very high risk tumours.
- Duration of antibiotics in acute dacryocystitis before DCR (UK advice).
- Do Abbaszadeh-Kasbi 2019 (Craniomaxillofac Trauma Reconstr) and Sciarretta 2017 (Int J Pediatr Otorhinolaryngol) exist with the figures given?

## Batch op10

### Could not be confirmed
- 162 line 121: salvage usually fails after about 12 hours of ischaemia. Not looked up.
- 165 line 128: a three-stage forehead flap gives better contour than two stages. No comparison found.
- 170 line 36: the lateral thoracic pectoral branch enters the "upper border" of the muscle; lateral border expected.
- 170 line 132: partial necrosis 10 to 15%, more in women and the obese. No series found.
- 180 line 93: masseteric 10 mm and cross-facial 6.8 mm are not in the Roy 2019 abstract; the full text is not open.
- 182 line 37: 60 to 70% mineral loss before radiographs change (30 to 50% is the figure I know). No source found.
- 182 line 165: "12 to 13% better locoregional control and about 3% fewer distant metastases" is not in the MACH-NC abstract.
- 183 line 134: Ferris 2022 (JCO) not looked up; as I know it, it is a trial of reduced radiotherapy after transoral surgery, so weak support for "avoids mandibulotomy".
- 185 line 70: infection 3.1% against 26.3% for two plates and one; original paper not found.
- 185 line 13: antibiotics from admission in open mandible fractures. The Surgical Infection Society advises none before surgery; Dawoud 2021 (PMID 34711441) found the evidence inconclusive. Only the duration was changed.
- 189 line 60: oxymetazoline in a newborn; dose and safety not checked.

### Needs a web page or a book
- 162 line 12, 182 line 14, 183 line 14: UK choice of prophylaxis in true penicillin allergy for surgery open to the mouth.
- 189 line 60: is oxymetazoline acceptable in neonates, and at what strength?
- 182 line 165: MACH-NC 2009 full text for the locoregional and distant figures.

## Batch op11

### Could not be confirmed
- 193 line 28: FEES penetration 88% and aspiration 72% in severe laryngomalacia: Simons 2016 (PMID 26152504) is the likely source, but the abstract does not give them.
- 195 line 78: 4% topical lidocaine in small children with no maximum dose stated. No figure in the text is wrong, but a weight-based limit would be safer. Settle with the BTS lidocaine question (sweep item 20).
- 199 line 85: mortality 14% before 2010 and 5.6% after, and the 2012 review (149 slide, 122 other): not in the abstracts found.
- 199 lines 99, 106 and 108: aortopexy 80% of 581, polydioxanone stent 91% and 35%, stent mortality 12%: papers not found.
- 200 line 62: the cricoid mistaken for the hyoid in a small child: no source found. Left alone.
- 206 line 172: Robison and Otteson, 37.5% of 459 cleft patients: this paper was not found in Europe PMC.
- 206 line 30 (VPD in up to 1 in 1000 after adenoidectomy) and 191 line 125 (about 1 in 1500): treated as a range between books.
- 208 lines 20 and 100: facial nerve injury up to 7% after atresiaplasty is higher than I expected; no source settled it.
- 209 line 73: absorbable cartilage sutures "cause abscesses and are avoided": several published series use PDS or Monocryl (review PMC12818857). Book opinion, left alone.

### Needs a web page or a book
- Facial nerve injury rate in primary atresiaplasty by experienced surgeons (208).
- Maximum topical lidocaine dose for paediatric airway endoscopy in UK practice (195).

## Batch op12

### Could not be confirmed
- 21 steps[5]: positive pressure breaths to test the upper stump (op12-13).
- 159 no[1]: isotretinoin within 6 to 12 months given for all resurfacing. facplast.txt says recent consensus allows superficial procedures sooner. Classic exam answer, left alone.
- 172: transverse cervical artery as the pedicle of the lower island trapezius flap; many books give the dorsal scapular artery. Not looked up, left as a textbook variation.
- 55 risk[0]: lingual artery about 1.5 cm from the midline: published means run from about 1.0 to 1.9 cm (less with the tongue pulled out). Left alone.
- 51 no[2]: BMI limit of about 32 for office palate procedures: no source found, marked relative.
- 79: nodule under 3 cm and gland under 25 mL for video-assisted thyroidectomy: usual published limits, not found in the abstracts seen.

### Needs a web page or a book
- None essential.
