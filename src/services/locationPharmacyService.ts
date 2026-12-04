import * as Location from 'expo-location';
import { Platform } from 'react-native';
import { NearbyMedicalShop, UserCoordinates } from '../types/medical';
import {
  findNearestMedicalShopsWithGemini,
  GeminiNearbyShopCandidate,
} from './geminiService';

interface PhotonFeatureProperties {
  osm_id?: number;
  osm_key?: string;
  osm_value?: string;
  name?: string;
  housenumber?: string;
  street?: string;
  suburb?: string;
  district?: string;
  city?: string;
  town?: string;
  village?: string;
  state?: string;
  postcode?: string;
}

interface PhotonFeature {
  geometry?: { coordinates?: [number, number] };
  properties?: PhotonFeatureProperties;
}

interface PhotonResponse {
  features?: PhotonFeature[];
}

export interface LocationAcquisitionResult {
  status: 'granted' | 'denied' | 'error';
  coordinates?: UserCoordinates;
  errorMessage?: string;
}

export interface NearbyShopsLookupResult {
  localityLabel: string | null;
  shops: NearbyMedicalShop[];
  usedGemini: boolean;
}

const PHOTON_BASE = 'https://photon.komoot.io';
const PHARMACY_NAME_RE =
  /\b(pharmacy|pharmacies|chemist|medical|medicos|drug|apollo|medplus|frank\s*ross|wellness|health|jan\s*aushadhi|janaushadhi|pmbjp|aushadhi)\b/i;
const JAN_AUSHADHI_RE = /\b(jan\s*aushadhi|janaushadhi|pmbjp)\b/i;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * Calculates great-circle distance in kilometers between two GPS points.
 */
export function calculateHaversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const earthRadiusKm = 6371;
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) ** 2;
  return 2 * earthRadiusKm * Math.asin(Math.sqrt(a));
}

function formatDistanceLabel(km: number): string {
  if (km < 1) {
    const meters = Math.max(10, Math.round(km * 1000));
    return `${meters} m away`;
  }
  return `${km.toFixed(km < 10 ? 2 : 1)} km away`;
}

function formatFeatureAddress(props: PhotonFeatureProperties): string {
  const parts = [
    props.housenumber,
    props.street,
    props.suburb || props.district,
    props.city || props.town || props.village,
    props.postcode,
  ]
    .map((part) => part?.trim())
    .filter((part): part is string => Boolean(part));

  if (parts.length > 0) {
    return Array.from(new Set(parts)).join(', ');
  }

  return props.state?.trim() || 'Nearby medical shop';
}

function getBrowserPositionFallback(): Promise<UserCoordinates> {
  return new Promise((resolve, reject) => {
    if (
      typeof navigator === 'undefined' ||
      !navigator.geolocation?.getCurrentPosition
    ) {
      reject(new Error('Browser geolocation unavailable.'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        });
      },
      (err) => {
        reject(err);
      },
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 60000 }
    );
  });
}

/**
 * Prompts for location permission on Web or Mobile and returns the user's coordinates.
 */
export async function requestUserCoordinates(): Promise<LocationAcquisitionResult> {
  try {
    const permission = await Location.requestForegroundPermissionsAsync();
    if (permission.status !== Location.PermissionStatus.GRANTED) {
      return {
        status: 'denied',
        errorMessage:
          'Location access was denied. Enable location permission to detect your nearest medical shop.',
      };
    }

    try {
      const position = await Promise.race([
        Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('Location timeout')), 12000)
        ),
      ]);
      return {
        status: 'granted',
        coordinates: {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        },
      };
    } catch {
      if (Platform.OS === 'web') {
        const coords = await getBrowserPositionFallback();
        return { status: 'granted', coordinates: coords };
      }
      const lastKnown = await Location.getLastKnownPositionAsync();
      if (lastKnown) {
        return {
          status: 'granted',
          coordinates: {
            latitude: lastKnown.coords.latitude,
            longitude: lastKnown.coords.longitude,
          },
        };
      }
      throw new Error('Unable to acquire GPS fix.');
    }
  } catch (error) {
    const code = (error as { code?: number })?.code;
    if (code === 1) {
      return {
        status: 'denied',
        errorMessage:
          'Location permission is blocked in your browser. Allow location access for this site and retry.',
      };
    }
    return {
      status: 'error',
      errorMessage:
        'Could not read your GPS coordinates right now. Ensure device location/GPS is turned on and try again.',
    };
  }
}

async function fetchPhotonFeatures(url: string): Promise<PhotonFeature[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7500);
  try {
    const response = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!response.ok) {
      return [];
    }
    const payload = (await response.json()) as PhotonResponse;
    return Array.isArray(payload.features) ? payload.features : [];
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

function buildPhotonQueries(
  lat: number,
  lon: number,
  deltaDeg: number,
  includeWideJanAushadhi: boolean
): string[] {
  const bbox = `${lon - deltaDeg},${lat - deltaDeg},${lon + deltaDeg},${lat + deltaDeg}`;
  const queries = [
    `${PHOTON_BASE}/api/?q=pharmacy&osm_tag=amenity:pharmacy&bbox=${bbox}&lat=${lat}&lon=${lon}&limit=20`,
    `${PHOTON_BASE}/api/?q=medical&osm_tag=amenity:pharmacy&bbox=${bbox}&lat=${lat}&lon=${lon}&limit=15`,
    `${PHOTON_BASE}/api/?q=chemist&osm_tag=shop:chemist&bbox=${bbox}&lat=${lat}&lon=${lon}&limit=15`,
    `${PHOTON_BASE}/api/?q=medicos&osm_tag=amenity:pharmacy&bbox=${bbox}&lat=${lat}&lon=${lon}&limit=15`,
  ];

  if (includeWideJanAushadhi) {
    const wide = 0.16;
    const wideBox = `${lon - wide},${lat - wide},${lon + wide},${lat + wide}`;
    queries.push(
      `${PHOTON_BASE}/api/?q=Jan+Aushadhi&bbox=${wideBox}&lat=${lat}&lon=${lon}&limit=10`,
      `${PHOTON_BASE}/api/?q=Janaushadhi&bbox=${wideBox}&lat=${lat}&lon=${lon}&limit=10`
    );
  }

  return queries;
}

function isLikelyMedicalShop(props: PhotonFeatureProperties): boolean {
  const name = props.name?.trim() ?? '';
  if (props.osm_value === 'pharmacy' || props.osm_value === 'chemist') {
    return true;
  }
  if (props.osm_key === 'highway' || props.osm_value === 'hospital') {
    return JAN_AUSHADHI_RE.test(name);
  }
  return PHARMACY_NAME_RE.test(name);
}

function normalizeAndSortShops(
  features: PhotonFeature[],
  userLat: number,
  userLon: number
): NearbyMedicalShop[] {
  const deduped = new Map<string, NearbyMedicalShop>();

  for (const feature of features) {
    const coords = feature.geometry?.coordinates;
    const props = feature.properties;
    if (!coords || coords.length < 2 || !props || !isLikelyMedicalShop(props)) {
      continue;
    }

    const [shopLon, shopLat] = coords;
    const rawName = props.name?.trim() || 'Local Pharmacy / Medical Store';
    const address = formatFeatureAddress(props);
    const dedupKey = `${rawName.toLowerCase()}_${shopLat.toFixed(3)}_${shopLon.toFixed(3)}`;
    if (deduped.has(dedupKey)) {
      continue;
    }

    const distanceKm = calculateHaversineKm(userLat, userLon, shopLat, shopLon);
    const isJanAushadhi = JAN_AUSHADHI_RE.test(rawName);
    const destination = `${shopLat},${shopLon}`;
    const origin = `${userLat},${userLon}`;

    deduped.set(dedupKey, {
      id: `${props.osm_id ?? dedupKey}`,
      name: rawName,
      address,
      latitude: shopLat,
      longitude: shopLon,
      distanceKm,
      distanceLabel: formatDistanceLabel(distanceKm),
      isJanAushadhi,
      directionsUrl: `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${destination}`,
      mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${rawName} ${address}`)}`,
      source: 'gps',
    });
  }

  return Array.from(deduped.values()).sort(
    (a, b) => a.distanceKm - b.distanceKm
  );
}

function convertGeminiCandidates(
  candidates: GeminiNearbyShopCandidate[],
  userLat: number,
  userLon: number
): NearbyMedicalShop[] {
  const origin = `${userLat},${userLon}`;
  return candidates.map((candidate, index) => {
    const hasCoords =
      candidate.latitude !== null && candidate.longitude !== null;
    const distanceKm = hasCoords
      ? calculateHaversineKm(
          userLat,
          userLon,
          candidate.latitude!,
          candidate.longitude!
        )
      : candidate.estimatedDistanceKm ?? 1.5 + index * 0.4;
    const destination = hasCoords
      ? `${candidate.latitude},${candidate.longitude}`
      : encodeURIComponent(`${candidate.name} ${candidate.address}`);

    return {
      id: `gemini_${index}_${candidate.name.toLowerCase().replace(/[^a-z0-9]/g, '')}`,
      name: candidate.name,
      address: candidate.address,
      latitude: candidate.latitude ?? userLat,
      longitude: candidate.longitude ?? userLon,
      distanceKm,
      distanceLabel: hasCoords
        ? formatDistanceLabel(distanceKm)
        : candidate.estimatedDistanceKm !== null
          ? `~${formatDistanceLabel(distanceKm)}`
          : 'Nearby',
      isJanAushadhi:
        candidate.isJanAushadhi || JAN_AUSHADHI_RE.test(candidate.name),
      directionsUrl: `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${destination}`,
      mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${candidate.name} ${candidate.address}`)}`,
      source: 'gemini',
    };
  });
}

function mergeNearbyShops(
  geminiShops: NearbyMedicalShop[],
  gpsShops: NearbyMedicalShop[]
): NearbyMedicalShop[] {
  const seenNames = new Set<string>();
  const merged: NearbyMedicalShop[] = [];

  for (const shop of [...gpsShops, ...geminiShops]) {
    const normalized = shop.name.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (seenNames.has(normalized)) {
      continue;
    }
    seenNames.add(normalized);
    merged.push(shop);
  }

  return merged.sort((a, b) => a.distanceKm - b.distanceKm);
}

/**
 * Resolves the user's locality label and finds nearest medical shops / pharmacies
 * using both Gemini Search grounding and real-time GPS geospatial lookup,
 * sorted strictly by ascending distance from the user.
 */
export async function findNearestMedicalShops(
  latitude: number,
  longitude: number,
  options?: { medicineNames?: string[]; apiKeyOverride?: string }
): Promise<NearbyShopsLookupResult> {
  const reverseUrl = `${PHOTON_BASE}/reverse?lat=${latitude}&lon=${longitude}&limit=1`;
  const primaryQueries = buildPhotonQueries(latitude, longitude, 0.06, true);

  const [reverseFeatures, ...primaryBatches] = await Promise.all([
    fetchPhotonFeatures(reverseUrl),
    ...primaryQueries.map((queryUrl) => fetchPhotonFeatures(queryUrl)),
  ]);

  const revProps = reverseFeatures[0]?.properties;
  const localityLabel = revProps
    ? [
        revProps.suburb || revProps.district || revProps.street,
        revProps.city || revProps.town || revProps.village,
        revProps.state,
      ]
        .filter((part): part is string => Boolean(part?.trim()))
        .join(', ') || null
    : null;

  let combinedFeatures = primaryBatches.flat();
  let gpsShops = normalizeAndSortShops(combinedFeatures, latitude, longitude);

  const widerPromise =
    gpsShops.length < 2
      ? Promise.all(
          buildPhotonQueries(latitude, longitude, 0.18, false).map((q) =>
            fetchPhotonFeatures(q)
          )
        )
      : Promise.resolve([] as PhotonFeature[][]);

  const geminiPromise = findNearestMedicalShopsWithGemini(
    {
      latitude,
      longitude,
      localityLabel,
      medicineNames: options?.medicineNames,
    },
    options?.apiKeyOverride
  );

  const [widerBatches, geminiCandidates] = await Promise.all([
    widerPromise,
    geminiPromise,
  ]);

  if (widerBatches.length > 0) {
    combinedFeatures = [...combinedFeatures, ...widerBatches.flat()];
    gpsShops = normalizeAndSortShops(combinedFeatures, latitude, longitude);
  }

  const geminiShops = convertGeminiCandidates(
    geminiCandidates,
    latitude,
    longitude
  );

  return {
    localityLabel,
    shops: mergeNearbyShops(geminiShops, gpsShops),
    usedGemini: geminiShops.length > 0,
  };
}
