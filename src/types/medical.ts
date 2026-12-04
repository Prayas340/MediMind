/**
 * Strict domain models for MediMind.
 * Zero mock patient data: all user collections initialize empty ([])
 * and are populated dynamically from scans, Firestore sync, and AsyncStorage.
 */

export type TabKey = 'Today' | 'Scan' | 'Generics' | 'Records';

export type TimeOfDay = 'Morning' | 'Afternoon' | 'Evening' | 'Night';

export type MealTiming =
  | 'Before Food'
  | 'After Food'
  | 'Empty Stomach'
  | 'With Food'
  | 'Anytime';

export type VoiceLanguage = 'en' | 'bn' | 'hi';

export interface VoiceLanguageOption {
  code: VoiceLanguage;
  speechLocale: string;
  label: string;
  nativeLabel: string;
}

export interface JanAushadhiMedicine {
  id: string;
  pmbjpCode: string;
  genericName: string;
  activeComposition: string;
  category: string;
  packSize: string;
  janAushadhiPriceInr: number;
  commonBrandExamples: string;
  averageBrandPriceInr: number;
  therapeuticUse: string;
  usageNote: string;
  officialUrl?: string;
}

export interface GenericAlternative {
  id: string;
  medicineId: string;
  genericName: string;
  pmbjpCode: string | null;
  activeSalt: string;
  strengthMg: string;
  manufacturer?: string;
  packSize?: string;
  genericPriceInr: number | null;
  savingsPercent: number | null;
  isJanAushadhi: boolean;
  compoundMatchVerified: boolean;
  usageNote?: string;
  officialUrl?: string;
}

export interface MedicineItem {
  id: string;
  prescriptionId: string;
  brandName: string;
  genericSalt: string;
  strengthMg: string;
  dosagePattern: string;
  mealTiming: MealTiming;
  durationDays: number | null;
  plainLanguagePurpose: string;
  brandMrpInr: number | null;
  genericAlternative: GenericAlternative | null;
  voiceInstructions?: Partial<Record<VoiceLanguage, string>>;
}

export interface TimetableSlot {
  id: string;
  prescriptionId: string;
  medicineId: string;
  medicineName: string;
  genericSalt: string;
  dosagePattern: string;
  timeOfDay: TimeOfDay;
  scheduledTime: string;
  hour: number;
  minute: number;
  durationDays: number | null;
  startDateIso: string;
  mealTiming: MealTiming;
  isCompleted: boolean;
  completedAt: string | null;
  lastCompletedDate: string | null;
  notificationId: string | null;
  followUpNotificationId: string | null;
  voiceInstructionText?: string;
}

export interface SafetyWarning {
  id: string;
  severity: 'caution' | 'critical';
  title: string;
  description: string;
  relatedMedicineIds: string[];
}

export interface Prescription {
  id: string;
  doctorName: string;
  clinicName?: string;
  scanDate: string;
  diagnosisSummary: string;
  imageUri: string | null;
  medicines: MedicineItem[];
  safetyWarnings: SafetyWarning[];
}

export interface DecodedPrescriptionResult {
  prescription: Prescription;
  timetableSlots: TimetableSlot[];
  safetyWarnings: SafetyWarning[];
  groundingSources?: string[];
}

export interface MediMindState {
  prescriptions: Prescription[];
  medicines: MedicineItem[];
  timetableSlots: TimetableSlot[];
  safetyWarnings: SafetyWarning[];
  voiceLanguage: VoiceLanguage;
  geminiApiKey: string;
  lastUpdatedAt: string | null;
}

export type ScanInputSource = 'camera' | 'gallery';

export interface OptimizedPrescriptionImage {
  uri: string;
  base64: string;
  width: number;
  height: number;
  source: ScanInputSource;
}

export interface ScanRequestPayload {
  imageUri: string;
  source: ScanInputSource;
  base64Image?: string;
}

export type MedicineModalTarget =
  | { kind: 'scanned'; medicine: MedicineItem }
  | { kind: 'catalog'; catalogItem: JanAushadhiMedicine };

export interface UserCoordinates {
  latitude: number;
  longitude: number;
}

export interface NearbyMedicalShop {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  distanceKm: number;
  distanceLabel: string;
  isJanAushadhi: boolean;
  directionsUrl: string;
  mapsUrl: string;
  source?: 'gemini' | 'gps';
}

export type NearbyShopsStatus =
  | 'idle'
  | 'locating'
  | 'searching'
  | 'ready'
  | 'denied'
  | 'error';
