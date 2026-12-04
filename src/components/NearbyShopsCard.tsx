import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useMediMind } from '../context/MediMindContext';
import { TRANSLATIONS } from '../i18n/translations';
import { MEDIMIND_COLORS } from '../theme/colors';
import {
  buildMapsPharmacySearchUrl,
  openExternalUrlSafe,
} from '../utils/janAushadhiLinks';
import { IconSlot } from './IconSlot';

interface NearbyShopsCardProps {
  /** Uses tighter list count inside bottom-sheet modals. */
  compact?: boolean;
}

/**
 * Prompts for user GPS permission and displays the closest real medical shops
 * and Jan Aushadhi Kendras ranked by exact distance with Gemini Search & Maps links.
 */
export const NearbyShopsCard: React.FC<NearbyShopsCardProps> = ({
  compact = false,
}) => {
  const {
    voiceLanguage,
    userCoordinates,
    userLocalityLabel,
    nearbyShops,
    nearbyShopsStatus,
    nearbyShopsError,
    nearbyShopsUsedGemini,
    handleFindNearbyMedicalShops,
  } = useMediMind();
  const [linkFeedback, setLinkFeedback] = useState<string | null>(null);
  const t = TRANSLATIONS[voiceLanguage];

  const isBusy =
    nearbyShopsStatus === 'locating' || nearbyShopsStatus === 'searching';
  const nearestShop = nearbyShops[0] ?? null;

  const nearestJanAushadhi = useMemo(
    () =>
      nearbyShops.find(
        (shop) => shop.isJanAushadhi && shop.id !== nearestShop?.id
      ) ?? null,
    [nearbyShops, nearestShop]
  );

  const secondaryShops = useMemo(() => {
    const maxExtra = compact ? 2 : 4;
    return nearbyShops
      .filter(
        (shop) =>
          shop.id !== nearestShop?.id && shop.id !== nearestJanAushadhi?.id
      )
      .slice(0, maxExtra);
  }, [compact, nearbyShops, nearestJanAushadhi, nearestShop]);

  const handleOpenMap = async (url: string) => {
    const err = await openExternalUrlSafe(url);
    setLinkFeedback(err);
  };

  return (
    <View className="border border-[#8EB69B] rounded-2xl p-4 bg-[#8EB69B]/15 gap-3">
      <View className="flex-row items-start justify-between gap-3">
        <View className="flex-1 gap-0.5">
          <Text className="font-grotesk-medium text-xs uppercase tracking-wider text-[#235347]/75">
            {t.nearestShopHeader}
          </Text>
          <Text className="font-fraunces text-lg text-[#235347]">
            {t.closestPharmacyHeading}
          </Text>
          {userLocalityLabel ? (
            <Text className="font-grotesk text-xs text-[#235347]/80">
              {t.nearLabel}: {userLocalityLabel}
            </Text>
          ) : userCoordinates ? (
            <Text className="font-grotesk text-xs text-[#235347]/80">
              GPS: {userCoordinates.latitude.toFixed(4)},{' '}
              {userCoordinates.longitude.toFixed(4)}
            </Text>
          ) : null}
          {nearbyShopsStatus === 'ready' && nearbyShopsUsedGemini ? (
            <Text className="font-grotesk-bold text-xs text-[#235347]">
              {t.poweredByGeminiGps}
            </Text>
          ) : null}
        </View>

        {nearbyShopsStatus === 'ready' ? (
          <Pressable
            onPress={() => void handleFindNearbyMedicalShops()}
            accessibilityRole="button"
            className="border border-[#235347] rounded-lg px-2.5 py-1.5 bg-[#DAF1DE]"
          >
            <Text className="font-grotesk-bold text-xs text-[#235347]">
              {t.refresh}
            </Text>
          </Pressable>
        ) : null}
      </View>

      {isBusy ? (
        <View className="flex-row items-center gap-3 py-2">
          <ActivityIndicator size="small" color={MEDIMIND_COLORS.pine} />
          <Text className="font-garamond text-sm text-[#235347]">
            {nearbyShopsStatus === 'locating'
              ? t.requestingLocation
              : t.searchingShops}
          </Text>
        </View>
      ) : null}

      {nearbyShopsStatus !== 'ready' && !isBusy ? (
        <View className="gap-2.5">
          <Text className="font-garamond text-sm leading-5 text-[#235347]/90">
            {t.locationPromptBody}
          </Text>

          {nearbyShopsError ? (
            <Text className="font-garamond text-sm text-[#235347]">
              {nearbyShopsError}
            </Text>
          ) : null}

          <Pressable
            onPress={() => void handleFindNearbyMedicalShops()}
            accessibilityRole="button"
            className="bg-[#235347] rounded-xl py-3 px-4 flex-row items-center justify-center gap-2"
          >
            {/* ICON_SLOT: locate_nearest_shop */}
            <IconSlot name="locate_nearest_shop" size="sm" inverted />
            <Text className="font-grotesk-bold text-xs text-[#DAF1DE]">
              {nearbyShopsStatus === 'denied' || nearbyShopsStatus === 'error'
                ? t.retryLocationBtn
                : t.useLocationBtn}
            </Text>
          </Pressable>
        </View>
      ) : null}

      {nearbyShopsStatus === 'ready' && nearestShop ? (
        <View className="gap-2.5">
          {/* Closest Shop Spotlight */}
          <View className="border-2 border-[#235347] rounded-xl p-3.5 bg-[#DAF1DE] gap-2">
            <View className="flex-row items-center justify-between gap-2 flex-wrap">
              <View className="bg-[#235347] rounded-full px-2.5 py-0.5">
                <Text className="font-grotesk-bold text-xs text-[#DAF1DE]">
                  {nearestShop.isJanAushadhi
                    ? t.nearestJanAushadhiMedShopBadge
                    : t.nearestMedShopBadge}
                </Text>
              </View>
              <Text className="font-grotesk-bold text-xs text-[#235347]">
                {nearestShop.distanceLabel}
              </Text>
            </View>

            <View className="gap-0.5">
              <Text className="font-grotesk-bold text-base text-[#235347]">
                {nearestShop.name}
              </Text>
              <Text className="font-garamond text-sm text-[#235347]/85">
                {nearestShop.address}
              </Text>
            </View>

            <Pressable
              onPress={() => void handleOpenMap(nearestShop.directionsUrl)}
              accessibilityRole="link"
              className="bg-[#235347] rounded-xl py-2.5 px-3 flex-row items-center justify-between gap-2"
            >
              <Text className="font-grotesk-bold text-xs text-[#DAF1DE]">
                {t.openDirectionsBtn}
              </Text>
              {/* ICON_SLOT: external_link */}
              <IconSlot name="external_link" size="sm" inverted />
            </Pressable>
          </View>

          {nearestJanAushadhi ? (
            <View className="border border-[#235347] rounded-xl p-3 bg-[#DAF1DE] flex-row items-center justify-between gap-3">
              <View className="flex-1 gap-0.5">
                <Text className="font-grotesk-bold text-xs text-[#235347]">
                  {t.nearestJanAushadhiKendraLabel} •{' '}
                  {nearestJanAushadhi.distanceLabel}
                </Text>
                <Text className="font-grotesk-medium text-xs text-[#235347]">
                  {nearestJanAushadhi.name}
                </Text>
                <Text className="font-garamond text-xs text-[#235347]/80">
                  {nearestJanAushadhi.address}
                </Text>
              </View>
              <Pressable
                onPress={() =>
                  void handleOpenMap(nearestJanAushadhi.directionsUrl)
                }
                accessibilityRole="link"
                className="border border-[#235347] rounded-lg px-2.5 py-1.5 bg-[#8EB69B]/25"
              >
                <Text className="font-grotesk-bold text-xs text-[#235347]">
                  {t.directions}
                </Text>
              </Pressable>
            </View>
          ) : null}

          {secondaryShops.map((shop) => (
            <View
              key={shop.id}
              className="border border-[#8EB69B] rounded-xl p-3 bg-[#DAF1DE] flex-row items-center justify-between gap-3"
            >
              <View className="flex-1 gap-0.5">
                <Text className="font-grotesk-bold text-xs text-[#235347]">
                  {shop.name}
                </Text>
                <Text className="font-garamond text-xs text-[#235347]/80">
                  {shop.address} • {shop.distanceLabel}
                </Text>
              </View>
              <Pressable
                onPress={() => void handleOpenMap(shop.directionsUrl)}
                accessibilityRole="link"
                className="border border-[#8EB69B] rounded-lg px-2.5 py-1.5 bg-[#8EB69B]/20"
              >
                <Text className="font-grotesk-bold text-xs text-[#235347]">
                  {t.map}
                </Text>
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}

      {userCoordinates ? (
        <View className="flex-row gap-2">
          <Pressable
            onPress={() =>
              void handleOpenMap(
                buildMapsPharmacySearchUrl(
                  'medical shop pharmacy',
                  userCoordinates
                )
              )
            }
            accessibilityRole="link"
            className="flex-1 border border-[#8EB69B] rounded-xl py-2 px-3 items-center justify-center bg-[#DAF1DE]"
          >
            <Text className="font-grotesk-bold text-xs text-[#235347] text-center">
              {t.allNearbyMedShopsMaps}
            </Text>
          </Pressable>

          <Pressable
            onPress={() =>
              void handleOpenMap(
                buildMapsPharmacySearchUrl(
                  'Jan Aushadhi Kendra',
                  userCoordinates
                )
              )
            }
            accessibilityRole="link"
            className="flex-1 border border-[#8EB69B] rounded-xl py-2 px-3 items-center justify-center bg-[#DAF1DE]"
          >
            <Text className="font-grotesk-bold text-xs text-[#235347] text-center">
              {t.janAushadhiStoresMaps}
            </Text>
          </Pressable>
        </View>
      ) : null}

      {nearbyShopsStatus === 'ready' && !nearestShop && nearbyShopsError ? (
        <Text className="font-garamond text-sm text-[#235347]">
          {nearbyShopsError}
        </Text>
      ) : null}

      {linkFeedback ? (
        <Text className="font-garamond text-sm text-[#235347]">
          {linkFeedback}
        </Text>
      ) : null}
    </View>
  );
};
