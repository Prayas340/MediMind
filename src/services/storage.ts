import AsyncStorage from '@react-native-async-storage/async-storage';
import { ROUTINE_WINDOW_DEFAULTS } from '../theme/colors';
import { MediMindState, TimetableSlot } from '../types/medical';

const MEDIMIND_STORAGE_PREFIX = '@medimind/app_state_v2';

function getUserStorageKey(userId: string): string {
  return `${MEDIMIND_STORAGE_PREFIX}:${userId}`;
}

export const INITIAL_MEDIMIND_STATE: MediMindState = {
  prescriptions: [],
  medicines: [],
  timetableSlots: [],
  safetyWarnings: [],
  voiceLanguage: 'en',
  geminiApiKey: '',
  lastUpdatedAt: null,
};

/**
 * Returns local calendar key YYYY-MM-DD for daily dose completion rollover.
 */
export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function normalizePersistedSlot(
  raw: Partial<TimetableSlot>,
  todayKey: string
): TimetableSlot | null {
  if (!raw.id || !raw.medicineName) {
    return null;
  }

  const timeOfDay =
    raw.timeOfDay === 'Morning' ||
    raw.timeOfDay === 'Afternoon' ||
    raw.timeOfDay === 'Evening' ||
    raw.timeOfDay === 'Night'
      ? raw.timeOfDay
      : 'Morning';

  const defaults = ROUTINE_WINDOW_DEFAULTS[timeOfDay];
  const hour =
    typeof raw.hour === 'number' && raw.hour >= 0 && raw.hour <= 23
      ? Math.floor(raw.hour)
      : defaults.hour;
  const minute =
    typeof raw.minute === 'number' && raw.minute >= 0 && raw.minute <= 59
      ? Math.floor(raw.minute)
      : defaults.minute;
  const scheduledTime =
    typeof raw.scheduledTime === 'string' && /^\d{2}:\d{2}$/.test(raw.scheduledTime)
      ? raw.scheduledTime
      : `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;

  const lastCompletedDate =
    typeof raw.lastCompletedDate === 'string' ? raw.lastCompletedDate : null;
  const isCompletedToday = Boolean(raw.isCompleted) && lastCompletedDate === todayKey;

  return {
    id: raw.id,
    prescriptionId: raw.prescriptionId ?? '',
    medicineId: raw.medicineId ?? '',
    medicineName: raw.medicineName,
    genericSalt: raw.genericSalt ?? '',
    dosagePattern: raw.dosagePattern ?? 'OD',
    timeOfDay,
    scheduledTime,
    hour,
    minute,
    durationDays: typeof raw.durationDays === 'number' ? raw.durationDays : null,
    startDateIso:
      typeof raw.startDateIso === 'string'
        ? raw.startDateIso
        : new Date().toISOString(),
    mealTiming:
      raw.mealTiming === 'Before Food' ||
      raw.mealTiming === 'After Food' ||
      raw.mealTiming === 'Empty Stomach' ||
      raw.mealTiming === 'With Food' ||
      raw.mealTiming === 'Anytime'
        ? raw.mealTiming
        : 'After Food',
    isCompleted: isCompletedToday,
    completedAt:
      isCompletedToday && typeof raw.completedAt === 'string'
        ? raw.completedAt
        : null,
    lastCompletedDate,
    notificationId:
      typeof raw.notificationId === 'string' ? raw.notificationId : null,
    followUpNotificationId:
      typeof raw.followUpNotificationId === 'string'
        ? raw.followUpNotificationId
        : null,
    voiceInstructionText: raw.voiceInstructionText,
  };
}

/**
 * Loads persisted MediMind state namespaced to the authenticated Firebase user UID.
 * Returns genuine empty collections on fresh install or parse error.
 */
export async function loadMediMindState(userId: string): Promise<MediMindState> {
  try {
    const raw = await AsyncStorage.getItem(getUserStorageKey(userId));
    if (!raw) {
      return INITIAL_MEDIMIND_STATE;
    }

    const parsed = JSON.parse(raw) as Partial<MediMindState>;
    const todayKey = getLocalDateKey(new Date());
    const rawSlots = Array.isArray(parsed.timetableSlots)
      ? parsed.timetableSlots
      : [];

    const normalizedSlots = rawSlots
      .map((slot) => normalizePersistedSlot(slot, todayKey))
      .filter((slot): slot is TimetableSlot => slot !== null);

    return {
      prescriptions: Array.isArray(parsed.prescriptions) ? parsed.prescriptions : [],
      medicines: Array.isArray(parsed.medicines) ? parsed.medicines : [],
      timetableSlots: normalizedSlots,
      safetyWarnings: Array.isArray(parsed.safetyWarnings)
        ? parsed.safetyWarnings
        : [],
      voiceLanguage:
        parsed.voiceLanguage === 'en' ||
        parsed.voiceLanguage === 'bn' ||
        parsed.voiceLanguage === 'hi'
          ? parsed.voiceLanguage
          : 'en',
      geminiApiKey:
        typeof parsed.geminiApiKey === 'string' ? parsed.geminiApiKey : '',
      lastUpdatedAt:
        typeof parsed.lastUpdatedAt === 'string' ? parsed.lastUpdatedAt : null,
    };
  } catch {
    return INITIAL_MEDIMIND_STATE;
  }
}

/**
 * Persists MediMind state for the specified authenticated Firebase user UID.
 */
export async function saveMediMindState(
  userId: string,
  state: MediMindState
): Promise<void> {
  try {
    await AsyncStorage.setItem(
      getUserStorageKey(userId),
      JSON.stringify(state)
    );
  } catch {
    // Storage write failures should not crash UI interaction.
  }
}

/**
 * Wipes locally stored MediMind prescriptions, schedules, and preferences for this user UID.
 */
export async function clearMediMindState(userId: string): Promise<void> {
  try {
    await AsyncStorage.removeItem(getUserStorageKey(userId));
  } catch {
    // Ignore storage removal errors on clean reset.
  }
}
