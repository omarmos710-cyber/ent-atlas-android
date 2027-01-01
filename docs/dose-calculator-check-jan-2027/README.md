# Dose calculator: fact check, 1 January 2027

All 37 rules and the Egyptian product table were read against opened sources. `node verify.js` recomputes 109 results
against values worked out by hand from those sources, and runs every rule at 156 weight and age pairs.

## Corrected
| Rule | Before | Now | Source |
|---|---|---|---|
| Protamine | 1 mg per 100 units for heparin of the last 2 to 3 hours | falls with time: 1 mg within 30 min, 0.5 to 0.75 at 30 to 60 min, 0.375 to 0.5 at 1 to 2 h, 0.25 to 0.375 after 2 h; infusion 25 to 50 mg | Prosulf SmPC (emc 8), Medsafe data sheet, CIUSSS Quebec |
| Tranexamic acid IV, child | 15 mg/kg every 8 hours | 10 mg/kg two or three times daily; 15 mg/kg once in major bleeding | Perth Children's Hospital monograph, RCPCH trauma statement, SmPC (emc 11894: about 20 mg/kg a day) |
| Metronidazole IV | every 8 hours from 1 month | from 2 months; every 12 hours before | SmPC (emc 1842) |
| Ceftazidime | 25 to 50 mg/kg every 8 hours from 1 month | 33 to 50 mg/kg over 2 months; two doses a day before; adults 1 to 2 g | SmPC (emc 101952), Egyptian formulary |
| Paracetamol by mouth, 1 and 2 months | 15 mg/kg every 4 to 6 hours | 30 to 60 mg every 8 hours | Gloucestershire and West of Scotland guidelines; MHRA |
| Co-amoxiclav 228, 312, 457 | from 1 or 2 months | not under 3 months: only 156 or the drops | Egyptian formulary 2023, US label |
| Benzylpenicillin | 25 mg/kg for adults too | child maximum 1 g a dose; 12 years and over 600 mg to 1.2 g | SmPC (emc 102024), Perth Children's Hospital |
| Ceftriaxone, meningitis, 50 kg and over | 4 g once daily shown | 2 g every 12 hours | SmPC (emc 15078), Egyptian formulary, NHS Highland |
| Ceftriaxone, standard | one dose | 50 and 80 mg/kg; 1 to 2 g from 50 kg | SmPC, Egyptian formulary |
| Propranolol | three doses a day | licensed schedule, two doses a day by week | Hemangiol SmPC (EMA) |
| Ondansetron | "may repeat after 8 hours" | single dose | SmPC (emc 101465) |
| Ibuprofen | "three or four times daily" at 10 mg/kg | three full doses a day at most in a child | Nurofen for Children SmPC (emc 397) |
| Dexamethasone, meningitis | 4 days for all | 4 days only for pneumococcus or Hib | NICE NG240, NHS Highland |
| Calcium gluconate | 5 to 10 minutes at any volume | no faster than 1 ml a minute | SmPC (emc 6264) |
| Ciprofloxacin | from 1 month, upper dose only | from 1 year; 10 and 20 mg/kg; adult dose | SmPC (emc 7257), Egyptian formulary |
| Gentamicin | 7 mg/kg at every age | adult 5 to 7 mg/kg; adjusted weight in obesity | Egyptian formulary, SmPC (emc 12877) |
| Clindamycin, tranexamic acid tablets | mg/kg for adults too | adult doses in fixed amounts | SmPC (emc 10645, 14622) |
| Adrenaline IM | | 300 micrograms if over 12 but small or prepubertal | Resuscitation Council UK 2021 |
| Every rule with limits | dose still shown below the minimum age or weight | no dose shown | |

## Confirmed unchanged
Intravenous paracetamol, morphine, amoxicillin, intravenous co-amoxiclav, penicillin V, clarithromycin, cefalexin, flucloxacillin, oral metronidazole,
croup and tonsillectomy dexamethasone, prednisolone, nebulised adrenaline, lipid emulsion, desmopressin, prothrombin complex,
lidocaine, bupivacaine, levobupivacaine, prilocaine, cocaine.

## Limits
- The BNF and BNF for Children could not be opened. Where a rule rests on them, a hospital guideline or NICE table that uses the same dose was read instead.
- Pages were read through a tool that answers questions about a page, not as raw text.
- Maximum 8 mg for dexamethasone at tonsillectomy: sources give 4 to 10 mg.
- Egyptian strengths come from price listings and the Egyptian National Antimicrobial Formulary 2023. Current stock is not known.
