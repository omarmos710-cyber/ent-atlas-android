# "In practice" chapter of the drug pages: brief, rules and file format

Reader: an ENT resident in Egypt, reading on a phone. The facts are used for real prescribing decisions, so a wrong line is worse than a missing one.
One JSON file per drug page (`dr_x.json`). `dr_amox.json` is the worked example: copy its shape, tone and length exactly.
Check with `python3 tools/drug_use.py --check dr_x`. Do not run the script without `--check`, and never edit `content/`.

## Method, for each page
1. Read `content/clinic/dr_x.txt` in full. The new chapter must agree with it. If the page is wrong or contradicts a source, add a `fix`.
2. Open the product information for every drug on the page, then the pregnancy, breastfeeding and Egyptian sources.
3. Write the JSON. Every item has `src` numbers that point to `sources`; at least one of them must have been opened in this session and must really say it.
4. A statement you could not confirm is left out and listed in `unsure`. Never fill a gap from memory, and never cite a page you did not open or whose text (search extract or page) did not say it.

## Sources that work here
Use WebSearch first and WebFetch only on addresses that WebSearch or a fetched page returned (guessed addresses are refused or ask the user for permission).
- Product information: UK SmPC on medicines.org.uk/emc (sections 4.2 to 4.7), DailyMed, MHRA, EMA. Prefer the SmPC of the form ENT uses.
- Pregnancy: SmPC 4.6, NHS medicines pages, UKTIS/bumps (medicinesinpregnancy.org), drugs.com/pregnancy/<drug>.html (it gives the Australian TGA category and the old US letter).
- Breastfeeding: LactMed. NCBI Bookshelf often shows a robot check, so use the copy at drugs.com/breastfeeding/<drug>.html or the search extract. Also NHS, SPS (sps.nhs.uk).
- Kidney, liver: SmPC 4.2 and 4.4.
- G6PD: the CPIC 2022 list below, plus the product information.
- Egypt: dwaprices.com (brand, ingredient, company, equivalents list), vademecum.es/egipto (brand, company, form), manufacturers' own pages.
- Not usable: BNF, NICE CKS, shell downloads (curl is blocked).
If WebFetch refuses or fails once, use another source; do not try to get round it.

## Ramadan: agreed rulings (already verified, cite these; do not re-research)
- F1 Dar al-Ifta al-Misriyyah, ear drops (fatwa 14458, https://www.dar-alifta.org/ar/fatwa/details/14458): do not break the fast while the drum is intact, even if a taste is noticed. With a perforation that lets the drops reach the throat directly, they do.
- F2 Dar al-Ifta, nasal drops (13031, https://www.dar-alifta.org/ar/fatwa/details/13031): the day is void and made up if the drops reach the throat. Its officials say the fast is valid if nothing passes beyond the nose.
- F3 Dar al-Ifta, skin, muscle and vein injections (12661, https://www.dar-alifta.org/ar/fatwa/details/12661): do not break the fast.
- F4 Dar al-Ifta, suppositories (20269, https://www.dar-alifta.org/ar/fatwa/details/20269): do not break the fast.
- F5 Dar al-Ifta, gargle (20217, https://www.dar-alifta.org/ar/fatwa/details/20217): allowed if needed, taking care not to swallow; what slips down unintentionally does not break it.
- F6 Dar al-Ifta, mouth spray for local treatment (20058, https://www.dar-alifta.org/ar/fatwa/details/20058): does not break the fast.
- F7 Dar al-Ifta, asthma inhaler (18348, https://www.dar-alifta.org/ar/fatwa/details/18348): does not break the fast. It gives no separate ruling on nebulisers.
- F8 International Islamic Fiqh Academy, resolution 93, 1997 (https://iifa-aifi.org/en/32535.html): ear drops, ear washing, nasal drops and sprays, sublingual tablets, mouthwash, gargle and mouth spray do not break it if nothing reaching the throat is swallowed; nor do injections (except nutritional fluids), oxygen, anaesthetic gases, creams and patches. Doctors should move treatment to after sunset when delay does no harm.
- F9 same Academy, resolution 219, 2018 (https://iifa-aifi.org/en/34472.html): metered-dose inhaler and rectal medicines do not break it; nebulised (humidified) treatment and dry-powder inhalers do; so do nutritional injections.
- F10 Aadil et al., BMJ 2004 (https://pmc.ncbi.nlm.nih.gov/articles/PMC521001): once-daily drugs move to the evening; twice daily at sunset and before dawn is possible but alters the interval; for drugs taken more often use a longer-acting form or another drug.
- F11 NHS SPS, medicines during fasting (https://www.sps.nhs.uk/articles/optimising-medicines-during-fasting/): time-critical drugs (antiseizure, anticoagulants, immunosuppressants), dehydration risk (ACE inhibitors, ARBs, diuretics, lithium, SGLT2 inhibitors, ciclosporin, tacrolimus), low glucose risk (insulin, sulfonylureas), drugs that need food (cefuroxime, metronidazole, prednisolone and others).
Count these as opened sources. Where Dar al-Ifta and the Academy differ (nebuliser), give both.
How to write it:
- Say first whether the route breaks the fast, then how to time the doses in practice, then who should not fast.
- Oral, once daily: Iftar or Suhoor, whichever suits food and side effects (say which and why). Twice daily: Iftar and Suhoor, with the interval caveat if the drug has a narrow margin.
- Three or four times daily: never invent a compressed schedule. Give a licensed twice-daily or longer-acting regimen, a once or twice-daily alternative drug, or advise not to fast while ill.
- Emergency, theatre and inpatient drugs (adrenaline, reversal agents, IV antibiotics for deep infection, chemotherapy): never delay treatment for the fast; the patient is ill and is excused, days are made up later. Local anaesthetic injections and similar do not break the fast themselves.
- Religious points are reported as the ruling of a named body, not as Claude's or the app's own ruling.
- Drops into a perforated ear or a grommet: the fatwa speaks of a perforation. For a grommet say "the same reasoning would apply to a grommet".

## G6PD: CPIC 2022 (Gammal et al., https://pmc.ncbi.nlm.nih.gov/articles/PMC10281211), verified list
- High risk: dapsone, methylene blue, toluidine blue, rasburicase, pegloticase, primaquine (standard dose), tafenoquine.
- Medium: nitrofurantoin, primaquine 0.75 mg/kg weekly.
- Low to no risk: aspirin up to 1 g/day, chloramphenicol, chloroquine, hydroxychloroquine, ciprofloxacin, ofloxacin, norfloxacin, nalidixic acid, sulfamethoxazole and other sulfonamides, dimercaprol, doxorubicin, glyburide, furazolidone, phenazopyridine, quinine, vitamin C, vitamin K, others.
- No recommendation: aspirin above 1 g/day, moxifloxacin, dabrafenib, trametinib, mesalazine, probenecid, gliclazide, others.
- A drug that is not there: "Not in the risk table of the CPIC guideline" (its full drug list is in a supplement that could not be opened) plus what the product information says. If the product information warns (co-trimoxazole, quinolones, prilocaine and so on) while CPIC rates it low, show BOTH and use level care.
- Paracetamol, aspirin, ibuprofen, lidocaine, prilocaine: check the product information carefully; popular lists disagree.

## File format (see dr_amox.json)
- `admin`: 2 to 6 items. Food, how to swallow, dilute, inject, instil or spray, rate, position, handling, what not to mix, missed dose if it matters. ENT technique matters: ear-drop position and tragal pump, spray angled away from the septum, warming drops, injection rate. Not doses or indications (the page has them).
- `ramadan`, `preg`, `lact`: one row, or one row per drug (with `name`) on pages that cover several drugs whose answers differ. `cond`: the five core names exactly as in the example and in that order (G6PD deficiency, High blood pressure, Diabetes, Kidney disease, Liver disease), then at most four others that really matter for this drug (Asthma, Epilepsy, Heart disease, Long QT, Myasthenia gravis, Peptic ulcer, Glaucoma, Enlarged prostate, Thyroid disease, Parkinson's disease, Bleeding disorder ...). On pages with several drugs name them inside the note.
- Row: `v` = ok (green), care (amber), no (red), info (grey: no data, or does not apply). `label` = the answer in 1 to 4 words, 34 characters at most, no colon, no full stop ("Suitable", "Compatible", "Avoid", "Avoid in the third trimester", "Fast not broken", "Take at Iftar", "Iftar and Suhoor", "Do not delay for the fast", "No data"). `note` = why and what to do, 1 to 3 short sentences.
- The colour must match the evidence: ok only when a source positively supports use or shows negligible absorption. No data is info or care, never ok. "The product information gives no caution" is enough for ok in High blood pressure and Diabetes only if you opened that product information and looked. Teratogens, chemotherapy and radioiodine are no.
- `ramadan_more`, `preg_more`, `lact_more`, `cond_more`: optional extra bullets, at most three.
- Pregnancy note ends with the letters when a source gives them: "Australian category B3; old US letter C." Leave out a letter you did not see.
- `egypt`: up to 6 brands per drug, the best known first: `drug` (generic name if the page covers several, else ""), `n` brand, `co` company, `form` forms and strengths. A brand needs a page that shows both the brand and its active ingredient on the Egyptian market. The brand must contain only this drug or this page's combination: watch for look-alike brands, and for strengths that belong to a combination. If none can be confirmed, leave `egypt` empty and say so in `egypt_note` ("No brand on the Egyptian market could be confirmed; it is a hospital or imported item." only if you know that much, else "No brand on the Egyptian market could be confirmed."). No prices.
- `glance`: three short phrases for the table at the top, no full stop, under 150 characters.
- `fix`: `old` = the exact full line of the page, `new` = the corrected line, `why`, `src`. Only for something wrong, unsafe or contradicted by the new chapter.
- `absorb`: exact full lines of the page (outside the glance table) that only state pregnancy, breastfeeding or G6PD facts now covered in the new chapter. Do not absorb a line that carries anything else, and do not lose a fact: everything in an absorbed line must appear in the chapter.
- `sources`: `title`, `url`, `opened`. `unsure`: what could not be confirmed.

## Language
Plain British English, short sentences, generic names, SI units, "to" for ranges. No en or em dashes, no pipes, no double hyphens. Bold label at the start of a bullet ("**Food:** ..."). Paraphrase; never copy a source's sentence. No advice to "consult your doctor": the reader is the doctor.

## Second check (a different reader from the one who wrote the file)
1. Read the JSON, the drug page and, where the page names a disease article, the drug lines of that article. Treat every line as unproven.
2. Open sources again yourself for everything that could hurt a patient or lose an exam mark: every number, every level of colour in pregnancy, breastfeeding, kidney and liver, every contraindication, contraception and breastfeeding intervals, every regimen offered for Ramadan, the active ingredients of every brand, and every `fix`. A second, independent source is better than the same page again.
3. WebFetch has an hourly limit shared by everyone. Order by risk, ask one precise question per fetch that covers several claims at once, and use WebSearch extracts where they settle a point. If the limit stops you, wait with `sleep 580` in Bash and go on; do not skip the high-risk items.
4. Correct the JSON directly: rewrite, change the colour, or delete. A claim that you can neither confirm nor refute, and that matters, is deleted and moved to `unsure`. Do not add new material unless its absence is dangerous. Add the sources you opened.
5. Check the logic: does the Ramadan timing agree with the food rule, the antacid gap, the sleep and glucose advice? Does the glance row say the same as the chapter? Is the colour right for the words? Do two rows contradict each other? Would a tired resident misread it?
6. Record every change in the file as `"checked": [{"was": "...", "now": "...", "why": "...", "src": [n]}]` (an empty list if nothing changed), then run the check script.
