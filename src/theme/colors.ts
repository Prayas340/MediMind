import { TimeOfDay } from '../types/medical';

/**
 * Exclusive 3-color Swiss-inspired Minimalist Healthcare Palette for MediMind.
 * Strictly restricted to #DAF1DE, #8EB69B, and #235347 (+ opacity variants).
 */

export const MEDIMIND_COLORS = {
  /** Primary Background / Surface Canvas — Soft Mint Mist */
  canvas: '#DAF1DE',
  /** Secondary Accent / Card Borders & Muted Surfaces — Sage Leaf */
  sage: '#8EB69B',
  /** Deep Primary Ink / Primary Buttons & Active States — Deep Forest Pine */
  pine: '#235347',
} as const;

export const MEDIMIND_FONTS = {
  headingRegular: 'Fraunces_600SemiBold',
  headingBold: 'Fraunces_700Bold',
  bodyRegular: 'SpaceGrotesk_400Regular',
  bodyMedium: 'SpaceGrotesk_500Medium',
  bodyBold: 'SpaceGrotesk_700Bold',
  paragraphRegular: 'AppleGaramond',
  paragraphItalic: 'AppleGaramond_Italic',
  paragraphBold: 'AppleGaramond_Bold',
  paragraphLight: 'AppleGaramond_Light',
} as const;

export const TIME_OF_DAY_ORDER = [
  'Morning',
  'Afternoon',
  'Evening',
  'Night',
] as const;

export const ROUTINE_WINDOW_DEFAULTS: Record<
  TimeOfDay,
  { time: string; hour: number; minute: number }
> = {
  Morning: { time: '08:30', hour: 8, minute: 30 },
  Afternoon: { time: '13:30', hour: 13, minute: 30 },
  Evening: { time: '18:30', hour: 18, minute: 30 },
  Night: { time: '21:30', hour: 21, minute: 30 },
};

export const VOICE_LANGUAGE_OPTIONS = [
  {
    code: 'en',
    speechLocale: 'en-IN',
    label: 'English',
    nativeLabel: 'English',
  },
  {
    code: 'bn',
    speechLocale: 'bn-IN',
    label: 'Bengali',
    nativeLabel: 'বাংলা (Bengali)',
  },
  {
    code: 'hi',
    speechLocale: 'hi-IN',
    label: 'Hindi',
    nativeLabel: 'हिन्दी (Hindi)',
  },
] as const;
