import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { useMediMind } from '../context/MediMindContext';
import { TRANSLATIONS } from '../i18n/translations';
import { MEDIMIND_COLORS } from '../theme/colors';
import { MedicineModalTarget } from '../types/medical';
import { formatInr, formatSavingsPercent } from '../utils/formatting';
import {
  buildJanAushadhiMedicineUrl,
  buildMapsPharmacySearchUrl,
  openExternalUrlSafe,
  PMBJP_LOCATE_KENDRA_URL,
} from '../utils/janAushadhiLinks';
import { IconSlot } from './IconSlot';
import { NearbyShopsCard } from './NearbyShopsCard';
import { RemoveMedicineButton } from './RemoveMedicineButton';

interface MedicineDetailModalProps {
  target: MedicineModalTarget | null;
  onClose: () => void;
  onRemoveMedicine?: (medicineId: string) => Promise<void>;
}

interface PharmacyLinkItem {
  id: string;
  label: string;
  subtitle: string;
  url: string;
}

/**
 * Tactile Swiss-minimalist bottom-sheet modal displaying exact chemical composition,
 * bioequivalence, brand vs. Jan Aushadhi price savings, attached Jan Aushadhi links,
 * and Gemini + GPS nearest medical shop directions.
 */
export const MedicineDetailModal: React.FC<MedicineDetailModalProps> = ({
  target,
  onClose,
  onRemoveMedicine,
}) => {
  const {
    voiceLanguage,
    userCoordinates,
    verifyingMedicineId,
    handleVerifyJanAushadhiWithGemini,
  } = useMediMind();
  const [linkError, setLinkError] = useState<string | null>(null);
  const t = TRANSLATIONS[voiceLanguage];

  const normalized = useMemo(() => {
    if (!target) {
      return null;
    }

    if (target.kind === 'catalog') {
      const item = target.catalogItem;
      const savingsLabel = formatSavingsPercent(
        null,
        item.averageBrandPriceInr,
        item.janAushadhiPriceInr
      );

      return {
        title: item.genericName,
        subtitle: `${t.typicalBrands}: ${item.commonBrandExamples}`,
        activeComposition: item.activeComposition,
        pmbjpCode: item.pmbjpCode,
        packSize: item.packSize,
        category: item.category,
        therapeuticUse: item.therapeuticUse,
        usageNote: item.usageNote,
        dosageSummary: null as string | null,
        brandName: item.commonBrandExamples,
        brandPrice: item.averageBrandPriceInr,
        genericName: item.genericName,
        genericPrice: item.janAushadhiPriceInr,
        savingsLabel,
        compoundVerified: true,
        isJanAushadhi: true,
        janAushadhiUrl: buildJanAushadhiMedicineUrl({
          pmbjpCode: item.pmbjpCode,
          genericName: item.genericName,
          activeSalt: item.activeComposition,
          officialUrl: item.officialUrl,
        }),
      };
    }

    const med = target.medicine;
    const alt = med.genericAlternative;
    const activeComposition = med.strengthMg
      ? `${med.genericSalt} ${med.strengthMg}`
      : med.genericSalt;
    const savingsLabel = formatSavingsPercent(
      alt?.savingsPercent,
      med.brandMrpInr,
      alt?.genericPriceInr
    );

    return {
      title: med.brandName,
      subtitle: alt?.genericName ?? med.genericSalt,
      activeComposition,
      pmbjpCode: alt?.pmbjpCode ?? null,
      packSize: alt?.packSize ?? null,
      category: alt?.isJanAushadhi
        ? t.janAushadhiMatch
        : t.genericSaltMatch,
      therapeuticUse: med.plainLanguagePurpose,
      usageNote:
        alt?.usageNote ??
        `${med.dosagePattern} (${med.mealTiming})${
          med.durationDays ? ` • ${med.durationDays} ${t.days}` : ''
        }.`,
      dosageSummary: `${med.dosagePattern} • ${med.mealTiming}${
        med.durationDays ? ` • ${med.durationDays} ${t.days}` : ''
      }`,
      brandName: med.brandName,
      brandPrice: med.brandMrpInr,
      genericName: alt?.genericName ?? '—',
      genericPrice: alt?.genericPriceInr ?? null,
      savingsLabel,
      compoundVerified: alt?.compoundMatchVerified ?? false,
      isJanAushadhi: alt?.isJanAushadhi ?? false,
      janAushadhiUrl: buildJanAushadhiMedicineUrl({
        pmbjpCode: alt?.pmbjpCode ?? null,
        genericName: alt?.genericName ?? med.brandName,
        activeSalt: activeComposition,
        officialUrl: alt?.officialUrl ?? null,
      }),
    };
  }, [target, t]);

  const pharmacyLinks = useMemo<PharmacyLinkItem[]>(() => {
    if (!normalized) {
      return [];
    }
    const encodedSalt = encodeURIComponent(normalized.activeComposition);
    return [
      {
        id: 'pmbjp_medicine_link',
        label: normalized.pmbjpCode
          ? `${t.janAushadhiWebsiteLink} — Code ${normalized.pmbjpCode}`
          : t.janAushadhiWebsiteLink,
        subtitle: normalized.janAushadhiUrl,
        url: normalized.janAushadhiUrl,
      },
      {
        id: 'pmbjp_kendra_locator',
        label: t.locateOfficialPmbjpPortal,
        subtitle: PMBJP_LOCATE_KENDRA_URL,
        url: PMBJP_LOCATE_KENDRA_URL,
      },
      {
        id: 'maps_kendra',
        label: t.janAushadhiStoresMaps,
        subtitle: buildMapsPharmacySearchUrl(
          'Jan Aushadhi Kendra',
          userCoordinates
        ),
        url: buildMapsPharmacySearchUrl('Jan Aushadhi Kendra', userCoordinates),
      },
      {
        id: 'apollo_buy',
        label: t.buyApollo,
        subtitle: normalized.activeComposition,
        url: `https://www.apollopharmacy.in/search-medicines/${encodedSalt}`,
      },
      {
        id: 'tata_1mg_buy',
        label: t.buyTata1mg,
        subtitle: normalized.activeComposition,
        url: `https://www.1mg.com/search/all?name=${encodedSalt}`,
      },
    ];
  }, [normalized, t, userCoordinates]);

  const handleOpenStoreLink = async (url: string) => {
    setLinkError(null);
    const err = await openExternalUrlSafe(url);
    if (err) {
      setLinkError(err);
    }
  };

  const scannedId = target?.kind === 'scanned' ? target.medicine.id : null;
  const isVerifying = scannedId !== null && verifyingMedicineId === scannedId;

  return (
    <Modal
      visible={target !== null && normalized !== null}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end bg-[#235347]/45">
        <View className="bg-[#DAF1DE] border-t-2 border-[#8EB69B] rounded-t-3xl px-5 pt-5 pb-8 max-h-[88%] gap-4">
          {normalized ? (
            <>
              {/* Header */}
              <View className="flex-row items-start justify-between gap-3 pb-3 border-b border-[#8EB69B]">
                <View className="flex-1 gap-1">
                  <Text className="font-grotesk-medium text-xs uppercase tracking-wider text-[#235347]/70">
                    {normalized.category}
                  </Text>
                  <Text className="font-fraunces-bold text-2xl text-[#235347]">
                    {normalized.title}
                  </Text>
                  <Text className="font-grotesk-medium text-xs text-[#235347]/80">
                    {normalized.subtitle}
                  </Text>
                </View>

                <Pressable
                  onPress={() => {
                    setLinkError(null);
                    onClose();
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={t.close}
                  className="p-2 border border-[#8EB69B] rounded-xl bg-[#DAF1DE]"
                >
                  {/* ICON_SLOT: modal_close */}
                  <IconSlot name="modal_close" size="sm" />
                </Pressable>
              </View>

              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerClassName="gap-4 pb-4"
              >
                {/* 1. Full Chemical Composition Breakdown */}
                <View className="border border-[#8EB69B] rounded-2xl p-4 bg-[#DAF1DE] gap-3">
                  <View className="flex-row items-center justify-between gap-2 flex-wrap">
                    <Text className="font-grotesk-medium text-xs uppercase tracking-wider text-[#235347]/70">
                      {t.exactCompositionTitle}
                    </Text>
                    <View className="flex-row items-center gap-1.5 bg-[#8EB69B]/30 rounded-full px-2.5 py-1">
                      {/* ICON_SLOT: verified_salt */}
                      <IconSlot name="verified_salt" size="sm" />
                      <Text className="font-grotesk-bold text-xs text-[#235347]">
                        {normalized.compoundVerified
                          ? t.verifiedSaltBadge
                          : t.saltCompositionBadge}
                      </Text>
                    </View>
                  </View>

                  <Text className="font-grotesk-bold text-base text-[#235347]">
                    {normalized.activeComposition}
                  </Text>

                  {(normalized.pmbjpCode ||
                    normalized.packSize ||
                    normalized.dosageSummary) ? (
                    <View className="flex-row flex-wrap gap-2">
                      {normalized.pmbjpCode ? (
                        <View className="border border-[#8EB69B] rounded-lg px-2.5 py-1 bg-[#8EB69B]/15">
                          <Text className="font-grotesk-medium text-xs text-[#235347]">
                            PMBJP Code: {normalized.pmbjpCode}
                          </Text>
                        </View>
                      ) : null}
                      {normalized.packSize ? (
                        <View className="border border-[#8EB69B] rounded-lg px-2.5 py-1 bg-[#8EB69B]/15">
                          <Text className="font-grotesk-medium text-xs text-[#235347]">
                            Pack: {normalized.packSize}
                          </Text>
                        </View>
                      ) : null}
                      {normalized.dosageSummary ? (
                        <View className="border border-[#8EB69B] rounded-lg px-2.5 py-1 bg-[#8EB69B]/15">
                          <Text className="font-grotesk-medium text-xs text-[#235347]">
                            {normalized.dosageSummary}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                  ) : null}

                  <View className="gap-1 pt-2 border-t border-[#8EB69B]/50">
                    <Text className="font-grotesk-bold text-xs uppercase tracking-wider text-[#235347]/75">
                      {t.therapeuticUseTitle}
                    </Text>
                    <Text className="font-garamond text-base leading-6 text-[#235347]">
                      {normalized.therapeuticUse}
                    </Text>
                  </View>

                  <View className="gap-1 pt-2 border-t border-[#8EB69B]/50">
                    <Text className="font-grotesk-bold text-xs uppercase tracking-wider text-[#235347]/75">
                      {t.dosageSafetyNoteTitle}
                    </Text>
                    <Text className="font-garamond text-base leading-6 text-[#235347]/90">
                      {normalized.usageNote}
                    </Text>
                  </View>
                </View>

                {/* 2. Price Comparison Box */}
                <View className="border border-[#8EB69B] rounded-2xl p-4 bg-[#8EB69B]/15 gap-3">
                  <View className="flex-row items-center justify-between">
                    <Text className="font-grotesk-medium text-xs uppercase tracking-wider text-[#235347]/80">
                      {t.priceComparisonTitle}
                    </Text>
                    <View className="bg-[#235347] rounded-full px-2.5 py-0.5">
                      <Text className="font-grotesk-bold text-xs text-[#DAF1DE]">
                        {normalized.savingsLabel}
                      </Text>
                    </View>
                  </View>

                  <View className="flex-row gap-3">
                    <View className="flex-1 border border-[#8EB69B] rounded-xl p-3 bg-[#DAF1DE] gap-1">
                      <Text className="font-grotesk-medium text-xs text-[#235347]/70">
                        {t.brandedMrpLabel}
                      </Text>
                      <Text className="font-grotesk-bold text-xs text-[#235347]">
                        {normalized.brandName}
                      </Text>
                      <Text className="font-fraunces-bold text-xl text-[#235347]">
                        {formatInr(normalized.brandPrice)}
                      </Text>
                    </View>

                    <View className="flex-1 border border-[#235347] rounded-xl p-3 bg-[#DAF1DE] gap-1">
                      <Text className="font-grotesk-medium text-xs text-[#235347]/80">
                        {normalized.isJanAushadhi
                          ? t.janAushadhiPriceLabel
                          : t.genericEquivalentCol}
                      </Text>
                      <Text className="font-grotesk-bold text-xs text-[#235347]">
                        {normalized.genericName}
                      </Text>
                      <Text className="font-fraunces-bold text-xl text-[#235347]">
                        {formatInr(normalized.genericPrice)}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* 3. Nearest Medical Shop Locator & Direct Store Links */}
                <View className="gap-2.5">
                  <Text className="font-fraunces text-lg text-[#235347]">
                    {t.whereToBuyTitle}
                  </Text>

                  <NearbyShopsCard compact />

                  {scannedId ? (
                    <Pressable
                      onPress={() =>
                        void handleVerifyJanAushadhiWithGemini(scannedId)
                      }
                      disabled={isVerifying}
                      accessibilityRole="button"
                      className="border border-[#8EB69B] rounded-xl px-3.5 py-2.5 bg-[#8EB69B]/15 flex-row items-center justify-center gap-2"
                    >
                      {isVerifying ? (
                        <ActivityIndicator
                          size="small"
                          color={MEDIMIND_COLORS.pine}
                        />
                      ) : (
                        <IconSlot name="verified_salt" size="sm" />
                      )}
                      <Text className="font-grotesk-bold text-xs text-[#235347]">
                        {isVerifying
                          ? t.verifyingWithGemini
                          : t.verifyWithGemini}
                      </Text>
                    </Pressable>
                  ) : null}

                  {pharmacyLinks.map((item) => (
                    <Pressable
                      key={item.id}
                      onPress={() => void handleOpenStoreLink(item.url)}
                      accessibilityRole="link"
                      className="border border-[#235347] rounded-xl p-3.5 bg-[#DAF1DE] flex-row items-center justify-between gap-3"
                    >
                      <View className="flex-1 gap-0.5">
                        <Text className="font-grotesk-bold text-sm text-[#235347]">
                          {item.label}
                        </Text>
                        <Text
                          numberOfLines={1}
                          className="font-garamond text-sm text-[#235347]/80"
                        >
                          {item.subtitle}
                        </Text>
                      </View>
                      {/* ICON_SLOT: external_link */}
                      <IconSlot name="external_link" size="sm" />
                    </Pressable>
                  ))}

                  {linkError ? (
                    <Text className="font-garamond text-sm text-[#235347]">
                      {linkError}
                    </Text>
                  ) : null}
                </View>

                {target?.kind === 'scanned' && onRemoveMedicine ? (
                  <View className="border-t border-[#8EB69B] pt-4 gap-2">
                    <Text className="font-grotesk-medium text-xs text-[#235347]/75">
                      {t.noLongerTaking} {target.medicine.brandName}?
                    </Text>
                    <RemoveMedicineButton
                      medicineName={target.medicine.brandName}
                      fullWidth
                      onConfirm={async () => {
                        await onRemoveMedicine(target.medicine.id);
                        onClose();
                      }}
                    />
                  </View>
                ) : null}
              </ScrollView>
            </>
          ) : null}
        </View>
      </View>
    </Modal>
  );
};
