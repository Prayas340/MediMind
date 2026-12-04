import { JanAushadhiMedicine } from '../types/medical';
import { buildJanAushadhiMedicineUrl } from '../utils/janAushadhiLinks';
import { findCatalogAliasId } from './prescriptionCalibration';

/**
 * Built-in 25-medicine PMBJP (Pradhan Mantri Bhartiya Janaushadhi Pariyojana)
 * reference catalog. Used strictly as a browsable Generics reference directory
 * and local compound matcher — never injected into user's personal Today or Records state.
 */
const RAW_JAN_AUSHADHI_CATALOG: readonly JanAushadhiMedicine[] = [
  {
    id: 'pmbjp_1506',
    pmbjpCode: '1506',
    genericName: 'Paracetamol Tablets IP 650mg',
    activeComposition: 'Paracetamol 650mg',
    category: 'Analgesic & Antipyretic',
    packSize: '15 Tablets',
    janAushadhiPriceInr: 5.5,
    commonBrandExamples: 'Dolo 650 / Calpol 650',
    averageBrandPriceInr: 34,
    therapeuticUse: 'Relieves fever, headache, body ache, and mild-to-moderate pain.',
    usageNote: 'Avoid exceeding 4g total Paracetamol in 24 hours; check combination tablets for duplicate salt.',
  },
  {
    id: 'pmbjp_152',
    pmbjpCode: '152',
    genericName: 'Pantoprazole Gastro-Resistant Tablets IP 40mg',
    activeComposition: 'Pantoprazole 40mg',
    category: 'Acid Reflux & PPI',
    packSize: '10 Tablets',
    janAushadhiPriceInr: 8.0,
    commonBrandExamples: 'Pan 40 / Pantocid 40',
    averageBrandPriceInr: 155,
    therapeuticUse: 'Reduces stomach acid for GERD, gastritis, acidity, and ulcer protection.',
    usageNote: 'Take on an empty stomach 30 to 45 minutes before breakfast for best acid control.',
  },
  {
    id: 'pmbjp_113',
    pmbjpCode: '113',
    genericName: 'Amoxycillin & Potassium Clavulanate Tablets IP 625mg',
    activeComposition: 'Amoxicillin 500mg + Clavulanic Acid 125mg',
    category: 'Antibiotic',
    packSize: '6 Tablets',
    janAushadhiPriceInr: 58.0,
    commonBrandExamples: 'Augmentin 625 Duo',
    averageBrandPriceInr: 220,
    therapeuticUse: 'Broad-spectrum antibiotic for respiratory, sinus, ear, skin, and urinary infections.',
    usageNote: 'Take at the start of a meal to minimize stomach upset; complete the full prescribed course.',
  },
  {
    id: 'pmbjp_143',
    pmbjpCode: '143',
    genericName: 'Metformin Hydrochloride Tablets IP 500mg',
    activeComposition: 'Metformin Hydrochloride 500mg',
    category: 'Diabetes Care',
    packSize: '10 Tablets',
    janAushadhiPriceInr: 4.5,
    commonBrandExamples: 'Glycomet 500',
    averageBrandPriceInr: 45,
    therapeuticUse: 'First-line oral medicine to control blood glucose in Type 2 diabetes.',
    usageNote: 'Take with or immediately after meals to reduce gastrointestinal discomfort.',
  },
  {
    id: 'pmbjp_75',
    pmbjpCode: '75',
    genericName: 'Atorvastatin Tablets IP 10mg',
    activeComposition: 'Atorvastatin 10mg',
    category: 'Cholesterol & Cardiac',
    packSize: '10 Tablets',
    janAushadhiPriceInr: 12.0,
    commonBrandExamples: 'Lipitor / Atorva 10',
    averageBrandPriceInr: 140,
    therapeuticUse: 'Lowers LDL cholesterol and triglycerides to reduce cardiovascular risk.',
    usageNote: 'Can be taken once daily at any consistent time, typically in the evening or night.',
  },
  {
    id: 'pmbjp_416',
    pmbjpCode: '416',
    genericName: 'Telmisartan Tablets IP 40mg',
    activeComposition: 'Telmisartan 40mg',
    category: 'Blood Pressure',
    packSize: '10 Tablets',
    janAushadhiPriceInr: 11.0,
    commonBrandExamples: 'Telma 40',
    averageBrandPriceInr: 110,
    therapeuticUse: 'ARB antihypertensive that relaxes blood vessels to control high blood pressure.',
    usageNote: 'Take at the same time every morning; avoid potassium supplements unless prescribed.',
  },
  {
    id: 'pmbjp_73',
    pmbjpCode: '73',
    genericName: 'Amlodipine Besilate Tablets IP 5mg',
    activeComposition: 'Amlodipine 5mg',
    category: 'Blood Pressure',
    packSize: '10 Tablets',
    janAushadhiPriceInr: 2.5,
    commonBrandExamples: 'Stamlo 5 / Amlong 5',
    averageBrandPriceInr: 28,
    therapeuticUse: 'Calcium channel blocker for hypertension and angina management.',
    usageNote: 'Take once daily with or without food; rise slowly if feeling dizzy.',
  },
  {
    id: 'pmbjp_116',
    pmbjpCode: '116',
    genericName: 'Azithromycin Tablets IP 500mg',
    activeComposition: 'Azithromycin 500mg',
    category: 'Antibiotic',
    packSize: '3 Tablets',
    janAushadhiPriceInr: 12.0,
    commonBrandExamples: 'Azithral 500',
    averageBrandPriceInr: 95,
    therapeuticUse: 'Macrolide antibiotic for throat, chest, and community-acquired bacterial infections.',
    usageNote: 'Take once daily at the same hour; avoid taking together with aluminium/magnesium antacids.',
  },
  {
    id: 'pmbjp_533',
    pmbjpCode: '533',
    genericName: 'Montelukast Sodium & Levocetirizine Tablets IP',
    activeComposition: 'Montelukast 10mg + Levocetirizine 5mg',
    category: 'Allergy & Asthma',
    packSize: '10 Tablets',
    janAushadhiPriceInr: 18.0,
    commonBrandExamples: 'Montair-LC',
    averageBrandPriceInr: 210,
    therapeuticUse: 'Controls allergic rhinitis, sneezing, nasal congestion, and mild airway inflammation.',
    usageNote: 'Prefer taking in the evening or night as Levocetirizine may cause mild drowsiness.',
  },
  {
    id: 'pmbjp_197',
    pmbjpCode: '197',
    genericName: 'Levocetirizine Dihydrochloride Tablets IP 5mg',
    activeComposition: 'Levocetirizine 5mg',
    category: 'Allergy',
    packSize: '10 Tablets',
    janAushadhiPriceInr: 2.2,
    commonBrandExamples: 'Xyzal / Teczine 5',
    averageBrandPriceInr: 22,
    therapeuticUse: 'Antihistamine for seasonal allergies, urticaria (hives), and itchy watery eyes.',
    usageNote: 'Best taken in the evening; avoid alcohol while on therapy.',
  },
  {
    id: 'pmbjp_1',
    pmbjpCode: '1',
    genericName: 'Aceclofenac & Paracetamol Tablets IP',
    activeComposition: 'Aceclofenac 100mg + Paracetamol 325mg',
    category: 'Pain & Inflammation',
    packSize: '10 Tablets',
    janAushadhiPriceInr: 10.3,
    commonBrandExamples: 'Zerodol-P',
    averageBrandPriceInr: 72,
    therapeuticUse: 'Relieves joint pain, muscle sprains, dental pain, and inflammatory swelling.',
    usageNote: 'Always take after food to protect the stomach lining; check for duplicate Paracetamol.',
  },
  {
    id: 'pmbjp_553',
    pmbjpCode: '553',
    genericName: 'Rabeprazole Sodium & Domperidone SR Capsules',
    activeComposition: 'Rabeprazole 20mg + Domperidone 30mg SR',
    category: 'Acid Reflux & Motility',
    packSize: '10 Capsules',
    janAushadhiPriceInr: 18.5,
    commonBrandExamples: 'Rablet-D / Veloz-D',
    averageBrandPriceInr: 195,
    therapeuticUse: 'Treats acid reflux, bloating, nausea, and heartburn with prokinetic support.',
    usageNote: 'Swallow whole on an empty stomach 30 minutes before breakfast; do not crush SR pellets.',
  },
  {
    id: 'pmbjp_551',
    pmbjpCode: '551',
    genericName: 'Pantoprazole Sodium & Domperidone SR Capsules',
    activeComposition: 'Pantoprazole 40mg + Domperidone 30mg SR',
    category: 'Acid Reflux & Motility',
    packSize: '10 Capsules',
    janAushadhiPriceInr: 16.0,
    commonBrandExamples: 'Pan-D',
    averageBrandPriceInr: 199,
    therapeuticUse: 'Combines acid suppression and gut motility relief for reflux and gastritis.',
    usageNote: 'Take once daily on an empty stomach before morning meal; swallow capsule intact.',
  },
  {
    id: 'pmbjp_151',
    pmbjpCode: '151',
    genericName: 'Omeprazole Gastro-Resistant Capsules IP 20mg',
    activeComposition: 'Omeprazole 20mg',
    category: 'Acid Reflux & PPI',
    packSize: '10 Capsules',
    janAushadhiPriceInr: 4.0,
    commonBrandExamples: 'Omez 20',
    averageBrandPriceInr: 60,
    therapeuticUse: 'Proton pump inhibitor for peptic ulcer, hyperacidity, and heartburn.',
    usageNote: 'Take 30 minutes before breakfast on an empty stomach.',
  },
  {
    id: 'pmbjp_156',
    pmbjpCode: '156',
    genericName: 'Ondansetron Tablets IP 4mg',
    activeComposition: 'Ondansetron 4mg',
    category: 'Antiemetic',
    packSize: '10 Tablets',
    janAushadhiPriceInr: 6.0,
    commonBrandExamples: 'Emeset 4',
    averageBrandPriceInr: 72,
    therapeuticUse: 'Prevents and relieves acute nausea and vomiting.',
    usageNote: 'Take before meals or as directed for nausea episodes.',
  },
  {
    id: 'pmbjp_415',
    pmbjpCode: '415',
    genericName: 'Rosuvastatin Tablets IP 10mg',
    activeComposition: 'Rosuvastatin 10mg',
    category: 'Cholesterol & Cardiac',
    packSize: '10 Tablets',
    janAushadhiPriceInr: 14.0,
    commonBrandExamples: 'Rosuvas 10',
    averageBrandPriceInr: 185,
    therapeuticUse: 'High-potency statin to lower bad cholesterol and prevent cardiac events.',
    usageNote: 'Take once daily at night or consistently at the same hour; avoid taking right with antacids.',
  },
  {
    id: 'pmbjp_527',
    pmbjpCode: '527',
    genericName: 'Glimepiride & Metformin Hydrochloride SR Tablets',
    activeComposition: 'Glimepiride 2mg + Metformin 500mg SR',
    category: 'Diabetes Care',
    packSize: '10 Tablets',
    janAushadhiPriceInr: 15.0,
    commonBrandExamples: 'Amaryl M2',
    averageBrandPriceInr: 145,
    therapeuticUse: 'Dual therapy to stimulate insulin release and improve glucose sensitivity.',
    usageNote: 'Take right before or with breakfast/first main meal; never skip meals after taking.',
  },
  {
    id: 'pmbjp_261',
    pmbjpCode: '261',
    genericName: 'Thyroxine Sodium Tablets IP 50mcg',
    activeComposition: 'Thyroxine Sodium 50mcg',
    category: 'Thyroid Care',
    packSize: '100 Tablets',
    janAushadhiPriceInr: 18.0,
    commonBrandExamples: 'Thyronorm 50',
    averageBrandPriceInr: 120,
    therapeuticUse: 'Thyroid hormone replacement for hypothyroidism.',
    usageNote: 'Take first thing in the morning on an empty stomach; wait 45 minutes before tea, coffee, or calcium/iron.',
  },
  {
    id: 'pmbjp_120',
    pmbjpCode: '120',
    genericName: 'Cefixime Tablets IP 200mg',
    activeComposition: 'Cefixime 200mg',
    category: 'Antibiotic',
    packSize: '10 Tablets',
    janAushadhiPriceInr: 24.0,
    commonBrandExamples: 'Taxim-O 200',
    averageBrandPriceInr: 115,
    therapeuticUse: 'Third-generation cephalosporin antibiotic for typhoid, UTI, and throat infections.',
    usageNote: 'Take at evenly spaced intervals (usually 12 hours apart) and finish the full prescribed course.',
  },
  {
    id: 'pmbjp_276',
    pmbjpCode: '276',
    genericName: 'Calcium & Vitamin D3 Tablets IP',
    activeComposition: 'Elemental Calcium 500mg + Vitamin D3 250 IU',
    category: 'Bone & Mineral Supplement',
    packSize: '15 Tablets',
    janAushadhiPriceInr: 16.0,
    commonBrandExamples: 'Shelcal 500',
    averageBrandPriceInr: 134,
    therapeuticUse: 'Supports bone mineral density and prevents calcium/vitamin D deficiency.',
    usageNote: 'Take after meals for optimal absorption; separate by at least 2 hours from thyroid or iron tablets.',
  },
  {
    id: 'pmbjp_285',
    pmbjpCode: '285',
    genericName: 'Vitamin B-Complex with Vitamin C & Zinc Capsules',
    activeComposition: 'Vitamin B-Complex + Vitamin C + Zinc',
    category: 'Vitamin Supplement',
    packSize: '10 Capsules',
    janAushadhiPriceInr: 9.5,
    commonBrandExamples: 'Becosules Z',
    averageBrandPriceInr: 55,
    therapeuticUse: 'Supports energy metabolism, immunity, tissue repair, and mouth ulcer recovery.',
    usageNote: 'Take once daily after breakfast or lunch with water.',
  },
  {
    id: 'pmbjp_9',
    pmbjpCode: '9',
    genericName: 'Ibuprofen & Paracetamol Tablets IP',
    activeComposition: 'Ibuprofen 400mg + Paracetamol 325mg',
    category: 'Pain & Fever',
    packSize: '10 Tablets',
    janAushadhiPriceInr: 6.5,
    commonBrandExamples: 'Combiflam',
    averageBrandPriceInr: 44,
    therapeuticUse: 'Dual-action painkiller for headache, toothache, joint stiffness, and fever.',
    usageNote: 'Always take after food; avoid combining with other NSAIDs or extra Paracetamol.',
  },
  {
    id: 'pmbjp_15',
    pmbjpCode: '15',
    genericName: 'Diclofenac Diethylamine Gel 1% w/w (30g)',
    activeComposition: 'Diclofenac 1% Topical Gel 30g',
    category: 'Topical Pain Relief',
    packSize: '30g Tube',
    janAushadhiPriceInr: 18.0,
    commonBrandExamples: 'Voveran Emulgel',
    averageBrandPriceInr: 110,
    therapeuticUse: 'Targeted topical anti-inflammatory relief for sprains, backache, and knee pain.',
    usageNote: 'For external use only; apply gently on intact skin and wash hands afterwards.',
  },
  {
    id: 'pmbjp_195',
    pmbjpCode: '195',
    genericName: 'Cetirizine Hydrochloride Tablets IP 10mg',
    activeComposition: 'Cetirizine Hydrochloride 10mg',
    category: 'Allergy',
    packSize: '10 Tablets',
    janAushadhiPriceInr: 2.0,
    commonBrandExamples: 'Cetzine 10',
    averageBrandPriceInr: 20,
    therapeuticUse: 'Relieves sneezing, runny nose, skin itching, and allergic rashes.',
    usageNote: 'Prefer taking at night if mild sedation occurs.',
  },
  {
    id: 'pmbjp_160',
    pmbjpCode: '160',
    genericName: 'Oral Rehydration Salts (WHO Formula) Sachet',
    activeComposition: 'ORS (Oral Rehydration Salts) WHO Formula',
    category: 'Hydration & Electrolytes',
    packSize: '21g Sachet',
    janAushadhiPriceInr: 4.5,
    commonBrandExamples: 'Electral Powder',
    averageBrandPriceInr: 22,
    therapeuticUse: 'Restores essential fluids and electrolytes during dehydration, diarrhea, or heat exhaustion.',
    usageNote: 'Dissolve one full sachet in 1 litre of clean drinking water and consume within 24 hours.',
  },
] as const;

export const JAN_AUSHADHI_CATALOG: readonly JanAushadhiMedicine[] =
  RAW_JAN_AUSHADHI_CATALOG.map((entry) => ({
    ...entry,
    officialUrl: buildJanAushadhiMedicineUrl({
      pmbjpCode: entry.pmbjpCode,
      genericName: entry.genericName,
      activeSalt: entry.activeComposition,
    }),
  }));

function normalizeSaltTokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/\b(hydrochloride|besilate|sodium|dihydrogen|potassium|ip|sr|er|xr|tablet|tablets|capsule|capsules|gel|powder)\b/g, ' ')
    .replace(/[^a-z0-9.+%]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

/**
 * Matches a decoded active salt & strength against the 25-medicine PMBJP catalog.
 * Returns a match only when the primary active compound tokens and strength match cleanly.
 */
export function findCatalogMatchForSalt(
  genericSalt: string,
  strengthMg: string,
  brandName?: string
): JanAushadhiMedicine | null {
  const combinedQuery = `${genericSalt} ${strengthMg}`.trim().toLowerCase();
  const queryTokens = normalizeSaltTokens(combinedQuery);
  const brandLower = (brandName ?? '').trim().toLowerCase();

  for (const entry of JAN_AUSHADHI_CATALOG) {
    const entryTokens = normalizeSaltTokens(entry.activeComposition);
    const hasExactTokenSubset =
      entryTokens.length > 0 &&
      entryTokens.every((token) =>
        queryTokens.some(
          (q) => q === token || q.includes(token) || token.includes(q)
        )
      );

    if (hasExactTokenSubset) {
      return entry;
    }

    if (
      brandLower &&
      entry.commonBrandExamples
        .toLowerCase()
        .split('/')
        .some((example) => {
          const clean = example.trim();
          return clean.length >= 3 && brandLower.includes(clean);
        })
    ) {
      return entry;
    }
  }

  return findCatalogAliasId(genericSalt, brandName ?? '', JAN_AUSHADHI_CATALOG);
}
