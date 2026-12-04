import { GoogleGenAI, Schema, Type } from '@google/genai';
import { findCatalogMatchForSalt } from '../data/janAushadhiCatalog';
import { buildJanAushadhiMedicineUrl } from '../utils/janAushadhiLinks';
import {
  PRESCRIPTION_HANDWRITING_GUIDE,
  findExtendedGenericAlternative,
} from '../data/prescriptionCalibration';
import { ROUTINE_WINDOW_DEFAULTS } from '../theme/colors';
import {
  DecodedPrescriptionResult,
  GenericAlternative,
  MealTiming,
  MedicineItem,
  OptimizedPrescriptionImage,
  Prescription,
  SafetyWarning,
  TimeOfDay,
  TimetableSlot,
} from '../types/medical';

const PRIMARY_GEMINI_MODEL =
  process.env.EXPO_PUBLIC_GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';

const PRESCRIPTION_DECODER_PROMPT = `You are MediMind's clinical pharmacist and Indian prescription decoder.
Analyze the attached image carefully and perform ALL tasks in one grounded JSON response:

0. Prescription Validity Check (CRITICAL):
   - First determine whether the image actually shows a readable medical prescription, doctor's Rx note, hospital discharge summary, or medication strip/label with legible prescribed medicines.
   - If the image is blank, severely blurry/unreadable, random non-medical content, or you cannot confidently decipher any medicine names, set isValidPrescription: false, invalidReason: "Invalid prescription — unable to read legible prescribed medicines.", and medicines: []. Do NOT guess or fabricate medicines.

1. Decode messy doctor handwriting and Indian medical shorthand (OD, BD, TDS, QID, HS, SOS, AC, PC, 1-0-1, 1-1-1, 0-0-1, Tab, Cap, Syr):
   - Extract doctorName, clinicName, diagnosisSummary, and every prescribed medicine's brandName, exact active chemical composition/salt with mg strength (INN name, e.g. "Amoxicillin 500mg + Clavulanic Acid 125mg"), dosagePattern, mealTiming ("Before Food" | "After Food" | "Empty Stomach" | "With Food" | "Anytime"), durationDays (integer or null), and a clear plainLanguagePurpose.

2. Map doctor instructions to structured 24-hour routine slots:
   - Use standard Indian routine windows unless the doctor specifies exact clock hours (e.g., "every 6 hours" or "7 AM"):
     * Morning -> "08:30" (hour: 8, minute: 30)
     * Afternoon -> "13:30" (hour: 13, minute: 30)
     * Evening -> "18:30" (hour: 18, minute: 30)
     * Night -> "21:30" (hour: 21, minute: 30)
   - If explicit clock times are written, set timeOfDay to the closest window and provide exact 24-hour scheduledTime ("HH:mm"), hour, and minute.

3. Affordable & Jan Aushadhi Indian generic comparison:
   - Compare the exact chemical salt and mg strength against PMBJP (Pradhan Mantri Bhartiya Janaushadhi Pariyojana) and reputable affordable Indian generic equivalents (e.g., Zeelab, DavaIndia, Cipla Generic).
   - Return genericName, pmbjpCode (official PMBJP drug code if known, else null), manufacturer, brandMrpInr (estimated strip/unit MRP in INR or null), genericPriceInr (estimated INR price or null), savingsPercent, isJanAushadhi, and compoundMatchVerified (set true ONLY if active chemical salt AND strength match 100%).

4. Safety & duplicate salt audit:
   - Check across all medicines in this prescription for duplicate active compounds (e.g., two brands both containing Paracetamol or Aceclofenac), drug interactions, or alcohol/food cautions. Populate safetyWarnings[].

5. Vernacular spoken patient guidance:
   - Write concise, clear spoken dosage instructions for each medicine in English ("en"), Bengali ("bn", Bengali script for bn-IN TTS), and Hindi ("hi", Devanagari script for hi-IN TTS).

${PRESCRIPTION_HANDWRITING_GUIDE}`;

const PRESCRIPTION_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    isValidPrescription: {
      type: Type.BOOLEAN,
      description: 'True only if the image is a readable medical prescription containing identifiable medicines.',
    },
    invalidReason: {
      type: Type.STRING,
      nullable: true,
      description: 'Reason when isValidPrescription is false.',
    },
    doctorName: {
      type: Type.STRING,
      description: 'Prescribing doctor name or "Prescribing Physician" if illegible.',
    },
    clinicName: {
      type: Type.STRING,
      nullable: true,
      description: 'Clinic or hospital name if printed on prescription.',
    },
    diagnosisSummary: {
      type: Type.STRING,
      description: 'Concise plain-language summary of clinical diagnosis or symptoms.',
    },
    medicines: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          brandName: { type: Type.STRING },
          genericSalt: {
            type: Type.STRING,
            description: 'Exact INN chemical salt(s), e.g., Amoxicillin + Clavulanic Acid',
          },
          strengthMg: {
            type: Type.STRING,
            description: 'Strength with units, e.g., 500mg + 125mg',
          },
          dosagePattern: {
            type: Type.STRING,
            description: 'Normalized pattern such as 1-0-1, OD, BD, TDS, or SOS',
          },
          mealTiming: {
            type: Type.STRING,
            enum: ['Before Food', 'After Food', 'Empty Stomach', 'With Food', 'Anytime'],
          },
          durationDays: {
            type: Type.INTEGER,
            nullable: true,
          },
          plainLanguagePurpose: { type: Type.STRING },
          brandMrpInr: { type: Type.NUMBER, nullable: true },
          genericAlternative: {
            type: Type.OBJECT,
            nullable: true,
            properties: {
              genericName: { type: Type.STRING },
              pmbjpCode: { type: Type.STRING, nullable: true },
              activeSalt: { type: Type.STRING },
              strengthMg: { type: Type.STRING },
              manufacturer: { type: Type.STRING, nullable: true },
              genericPriceInr: { type: Type.NUMBER, nullable: true },
              savingsPercent: { type: Type.NUMBER, nullable: true },
              isJanAushadhi: { type: Type.BOOLEAN },
              compoundMatchVerified: { type: Type.BOOLEAN },
            },
            required: [
              'genericName',
              'activeSalt',
              'strengthMg',
              'isJanAushadhi',
              'compoundMatchVerified',
            ],
          },
          scheduleSlots: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                timeOfDay: {
                  type: Type.STRING,
                  enum: ['Morning', 'Afternoon', 'Evening', 'Night'],
                },
                scheduledTime: {
                  type: Type.STRING,
                  description: '24-hour HH:mm format e.g. 08:30, 13:30, 18:30, 21:30',
                },
                hour: { type: Type.INTEGER },
                minute: { type: Type.INTEGER },
              },
              required: ['timeOfDay', 'scheduledTime', 'hour', 'minute'],
            },
          },
          voiceInstructions: {
            type: Type.OBJECT,
            properties: {
              en: { type: Type.STRING },
              bn: { type: Type.STRING },
              hi: { type: Type.STRING },
            },
            required: ['en', 'bn', 'hi'],
          },
        },
        required: [
          'brandName',
          'genericSalt',
          'strengthMg',
          'dosagePattern',
          'mealTiming',
          'plainLanguagePurpose',
          'scheduleSlots',
          'voiceInstructions',
        ],
      },
    },
    safetyWarnings: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          severity: {
            type: Type.STRING,
            enum: ['caution', 'critical'],
          },
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          relatedMedicineBrands: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: ['severity', 'title', 'description', 'relatedMedicineBrands'],
      },
    },
  },
  required: ['isValidPrescription', 'doctorName', 'diagnosisSummary', 'medicines', 'safetyWarnings'],
};

interface RawGeminiSlot {
  timeOfDay?: string;
  scheduledTime?: string;
  hour?: number;
  minute?: number;
}

interface RawGeminiMedicine {
  brandName?: string;
  genericSalt?: string;
  strengthMg?: string;
  dosagePattern?: string;
  mealTiming?: string;
  durationDays?: number | null;
  plainLanguagePurpose?: string;
  brandMrpInr?: number | null;
  genericAlternative?: {
    genericName?: string;
    pmbjpCode?: string | null;
    activeSalt?: string;
    strengthMg?: string;
    manufacturer?: string | null;
    genericPriceInr?: number | null;
    savingsPercent?: number | null;
    isJanAushadhi?: boolean;
    compoundMatchVerified?: boolean;
  } | null;
  scheduleSlots?: RawGeminiSlot[];
  voiceInstructions?: {
    en?: string;
    bn?: string;
    hi?: string;
  };
}

interface RawGeminiWarning {
  severity?: string;
  title?: string;
  description?: string;
  relatedMedicineBrands?: string[];
}

interface RawGeminiPrescription {
  isValidPrescription?: boolean;
  invalidReason?: string | null;
  doctorName?: string;
  clinicName?: string | null;
  diagnosisSummary?: string;
  medicines?: RawGeminiMedicine[];
  safetyWarnings?: RawGeminiWarning[];
}

function createId(prefix: string, index: number): string {
  return `${prefix}_${Date.now()}_${index}_${Math.random().toString(36).slice(2, 7)}`;
}

function normalizeMealTiming(raw?: string): MealTiming {
  switch (raw) {
    case 'Before Food':
    case 'After Food':
    case 'Empty Stomach':
    case 'With Food':
    case 'Anytime':
      return raw;
    default:
      return 'After Food';
  }
}

function normalizeTimeOfDay(raw?: string): TimeOfDay {
  switch (raw) {
    case 'Morning':
    case 'Afternoon':
    case 'Evening':
    case 'Night':
      return raw;
    default:
      return 'Morning';
  }
}

function inferSlotsFromDosagePattern(dosagePattern: string): RawGeminiSlot[] {
  const normalized = dosagePattern.trim().toUpperCase();
  const numericTriple = normalized.match(/^(\d+)-(\d+)-(\d+)(?:-(\d+))?$/);
  if (numericTriple) {
    const slots: RawGeminiSlot[] = [];
    if (Number(numericTriple[1]) > 0) {
      slots.push({ timeOfDay: 'Morning', ...ROUTINE_WINDOW_DEFAULTS.Morning, scheduledTime: ROUTINE_WINDOW_DEFAULTS.Morning.time });
    }
    if (Number(numericTriple[2]) > 0) {
      slots.push({ timeOfDay: 'Afternoon', ...ROUTINE_WINDOW_DEFAULTS.Afternoon, scheduledTime: ROUTINE_WINDOW_DEFAULTS.Afternoon.time });
    }
    if (numericTriple[3]) {
      const targetPeriod: TimeOfDay = numericTriple[4] ? 'Evening' : 'Night';
      if (Number(numericTriple[3]) > 0) {
        slots.push({
          timeOfDay: targetPeriod,
          ...ROUTINE_WINDOW_DEFAULTS[targetPeriod],
          scheduledTime: ROUTINE_WINDOW_DEFAULTS[targetPeriod].time,
        });
      }
      if (numericTriple[4] && Number(numericTriple[4]) > 0) {
        slots.push({ timeOfDay: 'Night', ...ROUTINE_WINDOW_DEFAULTS.Night, scheduledTime: ROUTINE_WINDOW_DEFAULTS.Night.time });
      }
    }
    if (slots.length > 0) {
      return slots;
    }
  }

  if (normalized.includes('TDS') || normalized.includes('TID')) {
    return (['Morning', 'Afternoon', 'Night'] as const).map((period) => ({
      timeOfDay: period,
      ...ROUTINE_WINDOW_DEFAULTS[period],
      scheduledTime: ROUTINE_WINDOW_DEFAULTS[period].time,
    }));
  }

  if (
    normalized.includes('BD') ||
    normalized.includes('BID') ||
    /O[-—]+O/.test(normalized)
  ) {
    return (['Morning', 'Night'] as const).map((period) => ({
      timeOfDay: period,
      ...ROUTINE_WINDOW_DEFAULTS[period],
      scheduledTime: ROUTINE_WINDOW_DEFAULTS[period].time,
    }));
  }

  if (normalized.includes('HS') || normalized.includes('BEDTIME')) {
    return [{ timeOfDay: 'Night', ...ROUTINE_WINDOW_DEFAULTS.Night, scheduledTime: ROUTINE_WINDOW_DEFAULTS.Night.time }];
  }

  if (
    normalized.includes('SOS') ||
    normalized.includes('PRN') ||
    normalized.includes('STAT')
  ) {
    return [{ timeOfDay: 'Morning', ...ROUTINE_WINDOW_DEFAULTS.Morning, scheduledTime: ROUTINE_WINDOW_DEFAULTS.Morning.time }];
  }

  return [{ timeOfDay: 'Morning', ...ROUTINE_WINDOW_DEFAULTS.Morning, scheduledTime: ROUTINE_WINDOW_DEFAULTS.Morning.time }];
}

function normalizeSlotTime(raw: RawGeminiSlot): {
  timeOfDay: TimeOfDay;
  scheduledTime: string;
  hour: number;
  minute: number;
} {
  const timeOfDay = normalizeTimeOfDay(raw.timeOfDay);
  const defaults = ROUTINE_WINDOW_DEFAULTS[timeOfDay];

  let hour =
    typeof raw.hour === 'number' && Number.isFinite(raw.hour) && raw.hour >= 0 && raw.hour <= 23
      ? Math.floor(raw.hour)
      : defaults.hour;
  let minute =
    typeof raw.minute === 'number' && Number.isFinite(raw.minute) && raw.minute >= 0 && raw.minute <= 59
      ? Math.floor(raw.minute)
      : defaults.minute;

  if (typeof raw.scheduledTime === 'string') {
    const match = raw.scheduledTime.trim().match(/^(\d{1,2}):(\d{2})$/);
    if (match) {
      const parsedHour = Number(match[1]);
      const parsedMinute = Number(match[2]);
      if (parsedHour >= 0 && parsedHour <= 23 && parsedMinute >= 0 && parsedMinute <= 59) {
        hour = parsedHour;
        minute = parsedMinute;
      }
    }
  }

  const scheduledTime = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  return { timeOfDay, scheduledTime, hour, minute };
}

function extractJsonText(rawText: string): string {
  const trimmed = rawText.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  return fenced ? fenced[1].trim() : trimmed;
}

const GEMINI_FALLBACK_MODELS = [
  PRIMARY_GEMINI_MODEL,
  'gemini-3.5-flash-lite',
  'gemini-3.5-flash',
  'gemini-3.8-flash',
];

function getCandidateModels(): string[] {
  return Array.from(new Set(GEMINI_FALLBACK_MODELS));
}

function resolveApiKey(apiKeyOverride?: string): string {
  const key =
    apiKeyOverride?.trim() ||
    process.env.EXPO_PUBLIC_GEMINI_API_KEY?.trim() ||
    '';

  if (!key) {
    throw new Error(
      'Prescription scanner service is currently unavailable. Please try again later.'
    );
  }
  return key;
}

async function runGeminiJsonAttempts(
  ai: GoogleGenAI,
  parts: Array<
    | { inlineData: { mimeType: string; data: string } }
    | { text: string }
  >,
  schema: Schema,
  attempts: Array<{ model: string; useSearch: boolean }>,
  timeoutMs: number
) {
  let lastError: unknown = null;

  for (const attempt of attempts) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await ai.models.generateContent({
        model: attempt.model,
        contents: [
          {
            role: 'user',
            parts,
          },
        ],
        config: {
          responseMimeType: 'application/json',
          responseSchema: schema,
          ...(attempt.useSearch ? { tools: [{ googleSearch: {} }] } : {}),
          temperature: 0.1,
          abortSignal: controller.signal,
        },
      });
    } catch (error) {
      lastError = error;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  throw lastError;
}

async function generatePrescriptionJsonWithFallback(
  ai: GoogleGenAI,
  optimizedImage: OptimizedPrescriptionImage
) {
  const baseParts = [
    {
      inlineData: {
        mimeType: 'image/jpeg',
        data: optimizedImage.base64,
      },
    },
    { text: PRESCRIPTION_DECODER_PROMPT },
  ];

  const candidateModels = getCandidateModels();
  const attempts: Array<{ model: string; useSearch: boolean }> = [
    ...candidateModels.map((model) => ({ model, useSearch: false })),
    { model: candidateModels[0], useSearch: true },
  ];

  try {
    return await runGeminiJsonAttempts(
      ai,
      baseParts,
      PRESCRIPTION_RESPONSE_SCHEMA,
      attempts,
      18000
    );
  } catch (error) {
    throw error instanceof Error
      ? new Error(
          'Unable to process prescription right now. Check your connection and capture a clear photo to retry.'
        )
      : new Error('Unable to process prescription right now. Please retry.');
  }
}

/**
 * Decodes a compressed prescription JPEG silently behind the scenes into structured medicines,
 * 24-hour routine timetable slots, compound-matched Jan Aushadhi generics,
 * duplicate-salt safety alerts, and vernacular voice guidance.
 */
export async function decodePrescriptionWithGemini(
  optimizedImage: OptimizedPrescriptionImage,
  apiKeyOverride?: string
): Promise<DecodedPrescriptionResult> {
  const apiKey = resolveApiKey(apiKeyOverride);
  const ai = new GoogleGenAI({ apiKey });

  const response = await generatePrescriptionJsonWithFallback(ai, optimizedImage);
  const responseText = response.text;
  if (!responseText) {
    throw new Error('Invalid prescription — unable to extract legible medicines.');
  }

  let parsed: RawGeminiPrescription;
  try {
    parsed = JSON.parse(extractJsonText(responseText)) as RawGeminiPrescription;
  } catch {
    throw new Error(
      'Invalid prescription — unable to understand the prescription text cleanly.'
    );
  }

  const prescriptionId = createId('rx', 0);
  const scanIso = new Date().toISOString();

  const rawMedicines = Array.isArray(parsed.medicines) ? parsed.medicines : [];
  if (parsed.isValidPrescription === false || rawMedicines.length === 0) {
    throw new Error(
      parsed.invalidReason?.trim() ||
        'Invalid prescription. This image does not contain readable prescribed medicines.'
    );
  }

  const medicines: MedicineItem[] = [];
  const timetableSlots: TimetableSlot[] = [];

  rawMedicines.forEach((rawMed, medIndex) => {
    const medicineId = createId('med', medIndex);
    const brandName = rawMed.brandName?.trim() || `Prescribed Item ${medIndex + 1}`;
    const genericSalt = rawMed.genericSalt?.trim() || 'Active salt pending verification';
    const strengthMg = rawMed.strengthMg?.trim() || '';
    const dosagePattern = rawMed.dosagePattern?.trim() || 'OD';
    const mealTiming = normalizeMealTiming(rawMed.mealTiming);
    const durationDays =
      typeof rawMed.durationDays === 'number' && rawMed.durationDays > 0
        ? Math.round(rawMed.durationDays)
        : null;
    const brandMrpInr =
      typeof rawMed.brandMrpInr === 'number' && rawMed.brandMrpInr >= 0
        ? rawMed.brandMrpInr
        : null;

    // Cross-match against the 25-medicine PMBJP Jan Aushadhi reference catalog and
    // fast dataset-calibrated generic dictionary first before falling back to AI alternatives.
    const catalogMatch = findCatalogMatchForSalt(
      genericSalt,
      strengthMg,
      brandName
    );
    const extendedMatch = catalogMatch
      ? null
      : findExtendedGenericAlternative(
          medicineId,
          genericSalt,
          strengthMg,
          brandName,
          brandMrpInr
        );

    const resolvedBrandMrp =
      brandMrpInr ??
      (catalogMatch
        ? catalogMatch.averageBrandPriceInr
        : extendedMatch?.referenceBrandMrpInr ?? null);

    let genericAlternative: GenericAlternative | null = null;
    const alt = rawMed.genericAlternative;
    if (catalogMatch) {
      const catalogSavings =
        resolvedBrandMrp !== null && resolvedBrandMrp > 0
          ? Math.max(
              0,
              Math.round(
                ((resolvedBrandMrp - catalogMatch.janAushadhiPriceInr) /
                  resolvedBrandMrp) *
                  100
              )
            )
          : null;

      genericAlternative = {
        id: createId('gen', medIndex),
        medicineId,
        genericName: catalogMatch.genericName,
        pmbjpCode: catalogMatch.pmbjpCode,
        activeSalt: catalogMatch.activeComposition,
        strengthMg: strengthMg || '',
        manufacturer: 'PMBJP Jan Aushadhi Kendra',
        packSize: catalogMatch.packSize,
        genericPriceInr: catalogMatch.janAushadhiPriceInr,
        savingsPercent: catalogSavings,
        isJanAushadhi: true,
        compoundMatchVerified: true,
        usageNote: catalogMatch.usageNote,
        officialUrl:
          catalogMatch.officialUrl ??
          buildJanAushadhiMedicineUrl({
            pmbjpCode: catalogMatch.pmbjpCode,
            genericName: catalogMatch.genericName,
            activeSalt: catalogMatch.activeComposition,
          }),
      };
    } else if (extendedMatch) {
      genericAlternative = extendedMatch.alternative;
    } else if (alt?.genericName) {
      const genericPriceInr =
        typeof alt.genericPriceInr === 'number' && alt.genericPriceInr >= 0
          ? alt.genericPriceInr
          : null;
      const computedSavings =
        typeof alt.savingsPercent === 'number'
          ? Math.max(0, Math.round(alt.savingsPercent))
          : resolvedBrandMrp !== null &&
              genericPriceInr !== null &&
              resolvedBrandMrp > 0
            ? Math.max(
                0,
                Math.round(
                  ((resolvedBrandMrp - genericPriceInr) / resolvedBrandMrp) * 100
                )
              )
            : null;

      genericAlternative = {
        id: createId('gen', medIndex),
        medicineId,
        genericName: alt.genericName.trim(),
        pmbjpCode: alt.pmbjpCode?.trim() || null,
        activeSalt: alt.activeSalt?.trim() || genericSalt,
        strengthMg: alt.strengthMg?.trim() || strengthMg,
        manufacturer: alt.manufacturer?.trim() || undefined,
        genericPriceInr,
        savingsPercent: computedSavings,
        isJanAushadhi: Boolean(alt.isJanAushadhi),
        compoundMatchVerified: Boolean(alt.compoundMatchVerified),
        officialUrl: buildJanAushadhiMedicineUrl({
          pmbjpCode: alt.pmbjpCode?.trim() || null,
          genericName: alt.genericName.trim(),
          activeSalt: alt.activeSalt?.trim() || genericSalt,
        }),
      };
    }

    const voiceInstructions = {
      en:
        rawMed.voiceInstructions?.en?.trim() ||
        `Take ${brandName} (${dosagePattern}), ${mealTiming}.`,
      bn:
        rawMed.voiceInstructions?.bn?.trim() ||
        `${brandName} (${dosagePattern}), ${mealTiming} সেবন করুন।`,
      hi:
        rawMed.voiceInstructions?.hi?.trim() ||
        `${brandName} (${dosagePattern}), ${mealTiming} लें।`,
    };

    const medicineItem: MedicineItem = {
      id: medicineId,
      prescriptionId,
      brandName,
      genericSalt,
      strengthMg,
      dosagePattern,
      mealTiming,
      durationDays,
      plainLanguagePurpose:
        rawMed.plainLanguagePurpose?.trim() ||
        catalogMatch?.therapeuticUse ||
        'Take as directed by your prescribing doctor.',
      brandMrpInr: resolvedBrandMrp,
      genericAlternative,
      voiceInstructions,
    };

    medicines.push(medicineItem);

    const rawSlots =
      Array.isArray(rawMed.scheduleSlots) && rawMed.scheduleSlots.length > 0
        ? rawMed.scheduleSlots
        : inferSlotsFromDosagePattern(dosagePattern);

    rawSlots.forEach((rawSlot, slotIndex) => {
      const normalizedTime = normalizeSlotTime(rawSlot);
      timetableSlots.push({
        id: createId(`slot_${medIndex}`, slotIndex),
        prescriptionId,
        medicineId,
        medicineName: brandName,
        genericSalt: strengthMg ? `${genericSalt} ${strengthMg}` : genericSalt,
        dosagePattern,
        timeOfDay: normalizedTime.timeOfDay,
        scheduledTime: normalizedTime.scheduledTime,
        hour: normalizedTime.hour,
        minute: normalizedTime.minute,
        durationDays,
        startDateIso: scanIso,
        mealTiming,
        isCompleted: false,
        completedAt: null,
        lastCompletedDate: null,
        notificationId: null,
        followUpNotificationId: null,
        voiceInstructionText: voiceInstructions.en,
      });
    });
  });

  const rawWarnings = Array.isArray(parsed.safetyWarnings)
    ? parsed.safetyWarnings
    : [];
  const safetyWarnings: SafetyWarning[] = rawWarnings.map((warning, warnIndex) => {
    const relatedBrands = Array.isArray(warning.relatedMedicineBrands)
      ? warning.relatedMedicineBrands.map((b) => b.toLowerCase())
      : [];
    const relatedMedicineIds = medicines
      .filter((med) =>
        relatedBrands.some((brand) =>
          med.brandName.toLowerCase().includes(brand)
        )
      )
      .map((med) => med.id);

    return {
      id: createId('warn', warnIndex),
      severity: warning.severity === 'critical' ? 'critical' : 'caution',
      title: warning.title?.trim() || 'Medication Safety Alert',
      description:
        warning.description?.trim() ||
        'Verify dosage and active composition with your pharmacist.',
      relatedMedicineIds,
    };
  });

  const groundingChunks =
    response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  const groundingSources = groundingChunks
    .map((chunk) => chunk.web?.uri)
    .filter((uri): uri is string => typeof uri === 'string' && uri.length > 0);

  const prescription: Prescription = {
    id: prescriptionId,
    doctorName: parsed.doctorName?.trim() || 'Prescribing Physician',
    clinicName: parsed.clinicName?.trim() || undefined,
    scanDate: scanIso,
    diagnosisSummary:
      parsed.diagnosisSummary?.trim() ||
      'Decoded prescription medications and schedule.',
    imageUri: optimizedImage.uri,
    medicines,
    safetyWarnings,
  };

  return {
    prescription,
    timetableSlots,
    safetyWarnings,
    groundingSources,
  };
}

export interface GeminiJanAushadhiLookupInput {
  brandName: string;
  genericSalt: string;
  strengthMg?: string;
  genericName?: string | null;
  pmbjpCode?: string | null;
}

export interface GeminiJanAushadhiLookupResult {
  officialUrl: string;
  pmbjpCode: string | null;
  genericName: string | null;
  genericPriceInr: number | null;
  usedGemini: boolean;
}

const JAN_AUSHADHI_LOOKUP_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    officialUrl: {
      type: Type.STRING,
      nullable: true,
      description: 'Official janaushadhi.gov.in URL or verified PMBJP medicine reference link.',
    },
    pmbjpCode: {
      type: Type.STRING,
      nullable: true,
      description: 'Official PMBJP drug code number if known.',
    },
    genericName: {
      type: Type.STRING,
      nullable: true,
      description: 'Official Jan Aushadhi / IP generic formulation title.',
    },
    genericPriceInr: {
      type: Type.NUMBER,
      nullable: true,
      description: 'Official PMBJP MRP price in INR if verified.',
    },
  },
  required: ['officialUrl', 'pmbjpCode', 'genericName', 'genericPriceInr'],
};

/**
 * Queries Gemini API (with Google Search grounding) for a specific medicine's official
 * PMBJP Jan Aushadhi website link, drug code, and generic formulation price,
 * cleanly falling back to the structured official PMBJP catalog URL when unavailable.
 */
export async function lookupJanAushadhiMedicineWithGemini(
  input: GeminiJanAushadhiLookupInput,
  apiKeyOverride?: string
): Promise<GeminiJanAushadhiLookupResult> {
  const activeSalt = input.strengthMg
    ? `${input.genericSalt} ${input.strengthMg}`.trim()
    : input.genericSalt;
  const fallbackUrl = buildJanAushadhiMedicineUrl({
    pmbjpCode: input.pmbjpCode,
    genericName: input.genericName || input.brandName,
    activeSalt,
  });

  try {
    const apiKey = resolveApiKey(apiKeyOverride);
    const ai = new GoogleGenAI({ apiKey });
    const attempts = getCandidateModels().map((model) => ({
      model,
      useSearch: true,
    }));

    const response = await runGeminiJsonAttempts(
      ai,
      [
        {
          text: `Find the exact Pradhan Mantri Bhartiya Janaushadhi Pariyojana (PMBJP / janaushadhi.gov.in) medicine record for:
Brand: ${input.brandName}
Active chemical salt: ${activeSalt}
Known generic equivalent: ${input.genericName ?? 'unknown'}
Known PMBJP code: ${input.pmbjpCode ?? 'unknown'}

Return:
1. officialUrl: exact HTTPS URL on janaushadhi.gov.in for this medicine's PMBJP listing or official product portfolio (never invent fake 404 slugs).
2. pmbjpCode: exact PMBJP drug code if found, else null.
3. genericName: exact PMBJP / IP generic name matching identical chemical salt parity.
4. genericPriceInr: official Jan Aushadhi MRP in INR if verified, else null.`,
        },
      ],
      JAN_AUSHADHI_LOOKUP_SCHEMA,
      attempts,
      8500
    );

    const parsed = JSON.parse(extractJsonText(response.text || '{}')) as {
      officialUrl?: string | null;
      pmbjpCode?: string | null;
      genericName?: string | null;
      genericPriceInr?: number | null;
    };

    const chunks =
      response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
    const groundedJanUrl = chunks
      .map((chunk) => chunk.web?.uri)
      .find(
        (uri): uri is string =>
          typeof uri === 'string' &&
          /^https:\/\/([a-z0-9-]+\.)?janaushadhi\.gov\.in/i.test(uri)
      );

    const resolvedCode = parsed.pmbjpCode?.trim() || input.pmbjpCode || null;
    const resolvedName =
      parsed.genericName?.trim() || input.genericName || input.brandName;
    const rawCandidate = parsed.officialUrl?.trim() || groundedJanUrl || '';
    const isSafeJanUrl = /^https:\/\/([a-z0-9-]+\.)?janaushadhi\.gov\.in\/product-portfolio/i.test(
      rawCandidate
    );

    const officialUrl = isSafeJanUrl
      ? rawCandidate
      : buildJanAushadhiMedicineUrl({
          pmbjpCode: resolvedCode,
          genericName: resolvedName,
          activeSalt,
        });

    return {
      officialUrl,
      pmbjpCode: resolvedCode,
      genericName: resolvedName,
      genericPriceInr:
        typeof parsed.genericPriceInr === 'number' && parsed.genericPriceInr >= 0
          ? parsed.genericPriceInr
          : null,
      usedGemini: true,
    };
  } catch {
    return {
      officialUrl: fallbackUrl,
      pmbjpCode: input.pmbjpCode ?? null,
      genericName: input.genericName ?? null,
      genericPriceInr: null,
      usedGemini: false,
    };
  }
}

export interface GeminiNearbyShopCandidate {
  name: string;
  address: string;
  isJanAushadhi: boolean;
  latitude: number | null;
  longitude: number | null;
  estimatedDistanceKm: number | null;
}

const NEARBY_SHOPS_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    shops: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          address: { type: Type.STRING },
          isJanAushadhi: { type: Type.BOOLEAN },
          latitude: { type: Type.NUMBER, nullable: true },
          longitude: { type: Type.NUMBER, nullable: true },
          estimatedDistanceKm: { type: Type.NUMBER, nullable: true },
        },
        required: ['name', 'address', 'isJanAushadhi'],
      },
    },
  },
  required: ['shops'],
};

/**
 * Uses Gemini API with Google Search grounding to find real nearby medical shops,
 * pharmacies, and PMBJP Jan Aushadhi Kendras near the user's GPS coordinates.
 */
export async function findNearestMedicalShopsWithGemini(
  params: {
    latitude: number;
    longitude: number;
    localityLabel?: string | null;
    medicineNames?: string[];
  },
  apiKeyOverride?: string
): Promise<GeminiNearbyShopCandidate[]> {
  try {
    const apiKey = resolveApiKey(apiKeyOverride);
    const ai = new GoogleGenAI({ apiKey });
    const attempts = getCandidateModels().map((model) => ({
      model,
      useSearch: true,
    }));

    const areaHint = params.localityLabel
      ? `Area name: ${params.localityLabel}`
      : 'Area name: near these exact coordinates';
    const medHint =
      params.medicineNames && params.medicineNames.length > 0
        ? `User needs medicines such as: ${params.medicineNames.slice(0, 4).join(', ')}.`
        : '';

    const response = await runGeminiJsonAttempts(
      ai,
      [
        {
          text: `Find up to 5 closest real pharmacies, medical shops, and Pradhan Mantri Bhartiya Jan Aushadhi Kendras near user GPS location:
Latitude: ${params.latitude}
Longitude: ${params.longitude}
${areaHint}
${medHint}

Only list genuine physical medical shops/chemists/Jan Aushadhi Kendras near this location sorted closest-first. Provide shop name, street address/area, isJanAushadhi boolean, coordinates if verified, and estimatedDistanceKm.`,
        },
      ],
      NEARBY_SHOPS_SCHEMA,
      attempts,
      8500
    );

    const parsed = JSON.parse(extractJsonText(response.text || '{}')) as {
      shops?: Array<{
        name?: string;
        address?: string;
        isJanAushadhi?: boolean;
        latitude?: number | null;
        longitude?: number | null;
        estimatedDistanceKm?: number | null;
      }>;
    };

    if (!Array.isArray(parsed.shops)) {
      return [];
    }

    return parsed.shops
      .filter((s) => Boolean(s?.name?.trim()) && Boolean(s?.address?.trim()))
      .map((s) => ({
        name: s.name!.trim(),
        address: s.address!.trim(),
        isJanAushadhi: Boolean(s.isJanAushadhi),
        latitude:
          typeof s.latitude === 'number' && Number.isFinite(s.latitude)
            ? s.latitude
            : null,
        longitude:
          typeof s.longitude === 'number' && Number.isFinite(s.longitude)
            ? s.longitude
            : null,
        estimatedDistanceKm:
          typeof s.estimatedDistanceKm === 'number' &&
          Number.isFinite(s.estimatedDistanceKm) &&
          s.estimatedDistanceKm >= 0
            ? s.estimatedDistanceKm
            : null,
      }));
  } catch {
    return [];
  }
}
