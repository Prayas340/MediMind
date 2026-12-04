import { TIME_OF_DAY_ORDER } from '../theme/colors';
import {
  MedicineItem,
  TimeOfDay,
  TimetableSlot,
  VoiceLanguage,
} from '../types/medical';

const LOCALE_MAP: Record<VoiceLanguage, string> = {
  en: 'en-IN',
  bn: 'bn-IN',
  hi: 'hi-IN',
};

/**
 * Formats the device date for the Today screen editorial header in the selected app language.
 */
export function formatHeaderDate(
  date: Date,
  language: VoiceLanguage = 'en'
): string {
  try {
    return date.toLocaleDateString(LOCALE_MAP[language], {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return date.toDateString();
  }
}

/**
 * Formats a persisted ISO timestamp into a concise clinical record date.
 */
export function formatRecordDate(
  isoDate: string,
  language: VoiceLanguage = 'en'
): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }

  try {
    return parsed.toLocaleDateString(LOCALE_MAP[language], {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return parsed.toDateString();
  }
}

/**
 * Formats an INR currency value or returns the neutral '₹--' placeholder.
 */
export function formatInr(amount: number | null | undefined): string {
  if (typeof amount !== 'number' || Number.isNaN(amount) || amount < 0) {
    return '₹--';
  }
  const hasFraction = Math.abs(amount - Math.round(amount)) > 0.001;
  return `₹${hasFraction ? amount.toFixed(2) : Math.round(amount).toString()}`;
}

/**
 * Formats generic savings percentage or returns 'Save --%' when unavailable.
 */
export function formatSavingsPercent(
  savingsPercent: number | null | undefined,
  brandMrpInr?: number | null,
  genericPriceInr?: number | null
): string {
  if (typeof savingsPercent === 'number' && !Number.isNaN(savingsPercent)) {
    return `Save ${Math.max(0, Math.round(savingsPercent))}%`;
  }

  if (
    typeof brandMrpInr === 'number' &&
    typeof genericPriceInr === 'number' &&
    brandMrpInr > 0 &&
    genericPriceInr >= 0
  ) {
    const computed = ((brandMrpInr - genericPriceInr) / brandMrpInr) * 100;
    return `Save ${Math.max(0, Math.round(computed))}%`;
  }

  return 'Save --%';
}

export interface SavingsSummary {
  totalBrandInr: number;
  totalGenericInr: number;
  totalSavingsInr: number;
  comparableCount: number;
}

/**
 * Calculates aggregate brand vs generic savings strictly from scanned medicines in state.
 */
export function calculateEstimatedSavings(medicines: MedicineItem[]): SavingsSummary {
  let totalBrandInr = 0;
  let totalGenericInr = 0;
  let comparableCount = 0;

  for (const item of medicines) {
    const brandPrice = item.brandMrpInr;
    const genericPrice = item.genericAlternative?.genericPriceInr ?? null;
    if (
      typeof brandPrice === 'number' &&
      typeof genericPrice === 'number' &&
      brandPrice >= genericPrice
    ) {
      totalBrandInr += brandPrice;
      totalGenericInr += genericPrice;
      comparableCount += 1;
    }
  }

  return {
    totalBrandInr,
    totalGenericInr,
    totalSavingsInr: Math.max(0, totalBrandInr - totalGenericInr),
    comparableCount,
  };
}

/**
 * Groups timetable slots cleanly in Morning -> Afternoon -> Evening -> Night order.
 */
export function groupSlotsByTimeOfDay(
  slots: TimetableSlot[]
): Record<TimeOfDay, TimetableSlot[]> {
  const grouped: Record<TimeOfDay, TimetableSlot[]> = {
    Morning: [],
    Afternoon: [],
    Evening: [],
    Night: [],
  };

  for (const slot of slots) {
    if (slot.timeOfDay in grouped) {
      grouped[slot.timeOfDay].push(slot);
    }
  }

  return grouped;
}

/**
 * Formats a clean plain-text caregiver summary from live timetable state
 * for sharing over WhatsApp deep links.
 */
export function buildCaregiverSummaryMessage(
  slots: TimetableSlot[],
  date: Date
): string {
  const headerDate = formatHeaderDate(date);
  const completedCount = slots.filter((slot) => slot.isCompleted).length;
  const totalCount = slots.length;

  const lines: string[] = [
    `MediMind Daily Medication Summary`,
    `Date: ${headerDate}`,
    `Progress: ${completedCount} / ${totalCount} doses taken`,
    '',
  ];

  const grouped = groupSlotsByTimeOfDay(slots);
  for (const section of TIME_OF_DAY_ORDER) {
    const sectionSlots = grouped[section];
    if (sectionSlots.length === 0) {
      continue;
    }
    lines.push(`${section.toUpperCase()}`);
    for (const slot of sectionSlots) {
      const status = slot.isCompleted ? '[TAKEN]' : '[PENDING]';
      lines.push(
        `- ${status} ${slot.scheduledTime} ${slot.medicineName} (${slot.dosagePattern}, ${slot.mealTiming})`
      );
    }
    lines.push('');
  }

  return lines.join('\n').trim();
}
