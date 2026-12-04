import { GenericAlternative, JanAushadhiMedicine } from '../types/medical';
import { buildJanAushadhiMedicineUrl } from '../utils/janAushadhiLinks';

/**
 * Curated clinical handwriting & Indian/Asian shorthand calibration guide derived
 * from real outpatient, hospital, and specialist prescriptions to accelerate
 * Gemini Vision decoding accuracy and prevent hallucination on illegible squiggles.
 */
export const PRESCRIPTION_HANDWRITING_GUIDE = `Handwriting & Shorthand Calibration Reference:
- Cursor & Frequency Symbols:
  * "o---o" or "o—o" (two circles linked by dash) = BD / 1-0-1 (Morning 08:30 + Night 21:30).
  * "o---o---o" = TDS / 1-1-1 (Morning 08:30, Afternoon 13:30, Night 21:30).
  * Single circle "o" beside med = OD (once daily). Vertical left/right bracket spanning multiple meds with "15 d" or "10 days" applies durationDays to every bracketed med.
  * Dash after tablet count (e.g. "1— tds", "1— OD AC", "1— s.o.s", "1— 9am", "1— bedtime"): 1 tablet/capsule per dose.
  * "OD AC" / "ac" / "30 min before breakfast/dinner" -> mealTiming: "Empty Stomach" (or "Before Food"); "pc" -> "After Food".
  * "PRN" / "s.o.s" / "SOS" / "stat" -> dosagePattern: "SOS" (single urgent or as-needed slot).
  * Explicit times ("9am") -> exact scheduledTime ("09:00", hour: 9, minute: 0); "bedtime" / "HS" -> Night ("21:30").
- Handwritten Brand-to-Salt Recognition Anchors:
  * "Zykast" (cursive in parens) -> Levocetirizine 5mg + Montelukast Sodium 10mg.
  * "Pantopure" / "Sompraz D 40" / "Pan-D" -> Proton pump inhibitor + Domperidone (Pantoprazole/Esomeprazole 40mg + Domperidone 30mg).
  * "Vertin 16" -> Betahistine Hydrochloride 16mg (vertigo).
  * "Ondem 4" -> Ondansetron 4mg (nausea/vomiting).
  * "Nexito 5" -> Escitalopram Oxalate 5mg.
  * "Jupiros EZ" -> Rosuvastatin 10mg + Ezetimibe 10mg.
  * "Paramet 650" -> Paracetamol 650mg.
  * "Cobadex CZS" -> Vitamin B-Complex + Vitamin C + Zinc.
  * "Augmentin" / "Amoxicillin 500mg" -> Amoxicillin (+ Clavulanic Acid when 625mg/1gm).
  * "ORS 2 sachets" / "5% Dextrose" -> Oral Rehydration Salts (WHO Formula) / IV Dextrose hydration.
- Invalid/Illegible Scribble Guard:
  * If handwriting consists solely of continuous unreadable loops/squiggles with no recognizable medicine tokens, mark isValidPrescription: false and medicines: [].`;

interface ExtendedGenericEntry {
  readonly keywords: readonly string[];
  readonly saltTokens: readonly string[];
  readonly genericName: string;
  readonly activeSalt: string;
  readonly strengthMg: string;
  readonly pmbjpCode: string | null;
  readonly manufacturer: string;
  readonly packSize: string;
  readonly averageBrandPriceInr: number;
  readonly genericPriceInr: number;
  readonly isJanAushadhi: boolean;
  readonly usageNote: string;
}

const EXTENDED_GENERIC_ALTERNATIVES: readonly ExtendedGenericEntry[] = [
  {
    keywords: ['zykast', 'montair lc', 'levocet', 'montek lc'],
    saltTokens: ['levocetirizine', 'montelukast'],
    genericName: 'Montelukast 10mg + Levocetirizine 5mg Tablets IP',
    activeSalt: 'Montelukast Sodium 10mg + Levocetirizine 5mg',
    strengthMg: '10mg + 5mg',
    pmbjpCode: '234',
    manufacturer: 'PMBJP Jan Aushadhi Kendra',
    packSize: '10 Tablets',
    averageBrandPriceInr: 225,
    genericPriceInr: 22,
    isJanAushadhi: true,
    usageNote: 'Usually taken once daily in the evening/night for allergic rhinitis or asthma.',
  },
  {
    keywords: ['sompraz d', 'esomeprazole', 'nexpro rd'],
    saltTokens: ['esomeprazole', 'domperidone'],
    genericName: 'Esomeprazole 40mg + Domperidone 30mg SR Capsules',
    activeSalt: 'Esomeprazole 40mg + Domperidone 30mg SR',
    strengthMg: '40mg + 30mg',
    pmbjpCode: null,
    manufacturer: 'Zeelab / Standard Indian Generic',
    packSize: '10 Capsules',
    averageBrandPriceInr: 215,
    genericPriceInr: 38,
    isJanAushadhi: false,
    usageNote: 'Take 30 minutes before breakfast on an empty stomach; swallow whole.',
  },
  {
    keywords: ['vertin', 'betahistine'],
    saltTokens: ['betahistine'],
    genericName: 'Betahistine Hydrochloride Tablets IP 16mg',
    activeSalt: 'Betahistine Hydrochloride 16mg',
    strengthMg: '16mg',
    pmbjpCode: '551',
    manufacturer: 'PMBJP Jan Aushadhi Kendra',
    packSize: '10 Tablets',
    averageBrandPriceInr: 185,
    genericPriceInr: 19,
    isJanAushadhi: true,
    usageNote: 'Take with or after meals to reduce mild stomach upset; supports inner-ear balance.',
  },
  {
    keywords: ['ondem', 'emeset', 'ondansetron'],
    saltTokens: ['ondansetron'],
    genericName: 'Ondansetron Tablets IP 4mg',
    activeSalt: 'Ondansetron 4mg',
    strengthMg: '4mg',
    pmbjpCode: '115',
    manufacturer: 'PMBJP Jan Aushadhi Kendra',
    packSize: '10 Tablets',
    averageBrandPriceInr: 55,
    genericPriceInr: 8,
    isJanAushadhi: true,
    usageNote: 'Take before meals or as needed (SOS) for nausea and vomiting.',
  },
  {
    keywords: ['nexito', 'cipralex', 'escitalopram'],
    saltTokens: ['escitalopram'],
    genericName: 'Escitalopram Oxalate Tablets IP 5mg / 10mg',
    activeSalt: 'Escitalopram 5mg',
    strengthMg: '5mg',
    pmbjpCode: '312',
    manufacturer: 'PMBJP Jan Aushadhi Kendra',
    packSize: '10 Tablets',
    averageBrandPriceInr: 98,
    genericPriceInr: 14,
    isJanAushadhi: true,
    usageNote: 'Take at the same morning time every day; do not stop abruptly without physician review.',
  },
  {
    keywords: ['jupiros ez', 'rosuvas ez', 'rosuvastatin', 'ezetimibe'],
    saltTokens: ['rosuvastatin', 'ezetimibe'],
    genericName: 'Rosuvastatin 10mg + Ezetimibe 10mg Tablets',
    activeSalt: 'Rosuvastatin 10mg + Ezetimibe 10mg',
    strengthMg: '10mg + 10mg',
    pmbjpCode: '792',
    manufacturer: 'PMBJP Jan Aushadhi / Generic',
    packSize: '10 Tablets',
    averageBrandPriceInr: 280,
    genericPriceInr: 42,
    isJanAushadhi: true,
    usageNote: 'Take once daily at bedtime for dual lipid and cholesterol management.',
  },
  {
    keywords: ['clotrimazole', 'candid cream', 'canesten'],
    saltTokens: ['clotrimazole'],
    genericName: 'Clotrimazole Cream IP 1% w/w (15g)',
    activeSalt: 'Clotrimazole 1% Topical Cream',
    strengthMg: '1% w/w',
    pmbjpCode: '132',
    manufacturer: 'PMBJP Jan Aushadhi Kendra',
    packSize: '15g Tube',
    averageBrandPriceInr: 95,
    genericPriceInr: 14,
    isJanAushadhi: true,
    usageNote: 'External topical use only; apply thinly to affected dry skin twice daily.',
  },
  {
    keywords: ['amox', 'novamox', 'mox 500', 'amoxicillin'],
    saltTokens: ['amoxicillin'],
    genericName: 'Amoxicillin Capsules IP 500mg',
    activeSalt: 'Amoxicillin 500mg',
    strengthMg: '500mg',
    pmbjpCode: '4',
    manufacturer: 'PMBJP Jan Aushadhi Kendra',
    packSize: '10 Capsules',
    averageBrandPriceInr: 98,
    genericPriceInr: 22,
    isJanAushadhi: true,
    usageNote: 'Complete the full prescribed antibiotic course even if symptoms improve early.',
  },
  {
    keywords: ['ceftriaxone', 'monocef'],
    saltTokens: ['ceftriaxone'],
    genericName: 'Ceftriaxone Injection IP 1g',
    activeSalt: 'Ceftriaxone Sodium 1g',
    strengthMg: '1g',
    pmbjpCode: '31',
    manufacturer: 'PMBJP Jan Aushadhi Kendra',
    packSize: '1 Vial + Sterile Water',
    averageBrandPriceInr: 68,
    genericPriceInr: 24,
    isJanAushadhi: true,
    usageNote: 'Prescription IV/IM antibiotic to be administered only by a qualified healthcare professional.',
  },
];

/**
 * Fast local lookup matching common Indian/dataset brands and chemical salts
 * beyond the 25-entry Jan Aushadhi quick catalog for instant generic savings.
 */
export function findExtendedGenericAlternative(
  medicineId: string,
  genericSalt: string,
  strengthMg: string,
  brandName: string,
  brandMrpInr: number | null
): { alternative: GenericAlternative; referenceBrandMrpInr: number } | null {
  const haystack = `${brandName} ${genericSalt} ${strengthMg}`.toLowerCase();

  for (const entry of EXTENDED_GENERIC_ALTERNATIVES) {
    const keywordHit = entry.keywords.some((kw) => haystack.includes(kw));
    const saltHit = entry.saltTokens.every((tok) => haystack.includes(tok));
    if (!keywordHit && !saltHit) {
      continue;
    }

    const referenceBrandPrice = brandMrpInr ?? entry.averageBrandPriceInr;
    const savingsPercent =
      referenceBrandPrice > 0
        ? Math.max(
            0,
            Math.round(
              ((referenceBrandPrice - entry.genericPriceInr) /
                referenceBrandPrice) *
                100
            )
          )
        : null;

    return {
      referenceBrandMrpInr: referenceBrandPrice,
      alternative: {
        id: `gen_ext_${medicineId}`,
        medicineId,
        genericName: entry.genericName,
        pmbjpCode: entry.pmbjpCode,
        activeSalt: entry.activeSalt,
        strengthMg: strengthMg || entry.strengthMg,
        manufacturer: entry.manufacturer,
        packSize: entry.packSize,
        genericPriceInr: entry.genericPriceInr,
        savingsPercent,
        isJanAushadhi: entry.isJanAushadhi,
        compoundMatchVerified: true,
        usageNote: entry.usageNote,
        officialUrl: buildJanAushadhiMedicineUrl({
          pmbjpCode: entry.pmbjpCode,
          genericName: entry.genericName,
          activeSalt: entry.activeSalt,
        }),
      },
    };
  }

  return null;
}

/**
 * Enriches JanAushadhi catalog brand matching with aliases seen in real clinical Rx datasets
 * without modifying the displayed 25-item catalog count.
 */
export const CATALOG_BRAND_ALIASES: Readonly<Record<string, readonly string[]>> = {
  pmbjp_612: ['dolo 650', 'calpol 650', 'paramet 650', 'paracetamol 500', 'paracetamol 650'],
  pmbjp_121: ['pan-d', 'pantocid-dsr', 'pantopure', 'pantoprazole + domperidone'],
  pmbjp_285: ['becosules z', 'cobadex czs', 'b-complex'],
  pmbjp_160: ['electral', 'ors 2 sachets', 'ors sachet', 'rehydration'],
  pmbjp_41: ['augmentin', 'clavam', 'moxikind-cv', 'amoxicillin + clavulanic', 'clavulanate'],
};

export function findCatalogAliasId(
  genericSalt: string,
  brandName: string,
  catalog: readonly JanAushadhiMedicine[]
): JanAushadhiMedicine | null {
  const combined = `${brandName} ${genericSalt}`.toLowerCase();
  for (const [catalogId, aliases] of Object.entries(CATALOG_BRAND_ALIASES)) {
    if (aliases.some((alias) => combined.includes(alias))) {
      return catalog.find((item) => item.id === catalogId) ?? null;
    }
  }
  return null;
}
