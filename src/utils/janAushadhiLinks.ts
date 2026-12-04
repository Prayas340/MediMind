import * as Linking from 'expo-linking';
import { Platform } from 'react-native';

export const PMBJP_MRP_LIST_URL =
  'https://janaushadhi.gov.in/product-portfolio/product-mrp-list';

export const PMBJP_LOCATE_KENDRA_URL =
  'https://janaushadhi.gov.in/locate-kendra';

export interface JanAushadhiLinkInput {
  pmbjpCode?: string | null;
  genericName?: string | null;
  activeSalt?: string | null;
  officialUrl?: string | null;
}

/**
 * Builds an official janaushadhi.gov.in Product & MRP List URL tagged with the
 * medicine's PMBJP drug code and formulation query so each medicine links directly
 * to its official Jan Aushadhi catalog reference.
 */
export function buildJanAushadhiMedicineUrl(
  input: JanAushadhiLinkInput
): string {
  const existing = input.officialUrl?.trim();
  if (
    existing &&
    existing.startsWith('https://janaushadhi.gov.in/product-portfolio/')
  ) {
    return existing;
  }

  const params: string[] = [];
  const code = input.pmbjpCode?.trim();
  const medQuery = (input.genericName || input.activeSalt || '').trim();

  if (code) {
    params.push(`code=${encodeURIComponent(code)}`);
  }
  if (medQuery) {
    params.push(`medicine=${encodeURIComponent(medQuery)}`);
  }

  return params.length > 0
    ? `${PMBJP_MRP_LIST_URL}?${params.join('&')}`
    : PMBJP_MRP_LIST_URL;
}

/**
 * Resolves the Maps search URL anchored to the user's coordinates when granted,
 * or falls back to a standard Google Maps search query when location is not yet shared.
 */
export function buildMapsPharmacySearchUrl(
  query: string,
  coords?: { latitude: number; longitude: number } | null
): string {
  const encodedQuery = encodeURIComponent(query);
  if (coords) {
    return `https://www.google.com/maps/search/${encodedQuery}/@${coords.latitude},${coords.longitude},15z`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodedQuery}`;
}

/**
 * Opens an external HTTP(S) URL cleanly on both Web and native Android/iOS,
 * returning an optional human-readable error message if blocked or unsupported.
 */
export async function openExternalUrlSafe(url: string): Promise<string | null> {
  try {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const opened = window.open(url, '_blank', 'noopener,noreferrer');
      if (opened) {
        return null;
      }
    }

    const supported = await Linking.canOpenURL(url);
    if (!supported) {
      return 'Unable to open browser link on this device.';
    }
    await Linking.openURL(url);
    return null;
  } catch {
    return 'Failed to open link. Please try again.';
  }
}
