import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { IconSlot } from '../components/IconSlot';
import { NearbyShopsCard } from '../components/NearbyShopsCard';
import { RemoveMedicineButton } from '../components/RemoveMedicineButton';
import { useMediMind } from '../context/MediMindContext';
import { JAN_AUSHADHI_CATALOG } from '../data/janAushadhiCatalog';
import { TRANSLATIONS } from '../i18n/translations';
import { MEDIMIND_COLORS } from '../theme/colors';
import {
  calculateEstimatedSavings,
  formatInr,
  formatSavingsPercent,
} from '../utils/formatting';
import {
  buildJanAushadhiMedicineUrl,
  openExternalUrlSafe,
} from '../utils/janAushadhiLinks';

const GENERICS_PHONE_PINE = require('../../assets/icons/generics-phone-pine.png');
const GENERICS_PHONE_MINT = require('../../assets/icons/generics-phone-mint.png');

type GenericsFilterMode = 'all' | 'scanned';

export const GenericsScreen: React.FC = () => {
  const {
    medicines,
    voiceLanguage,
    verifyingMedicineId,
    setActiveTab,
    openMedicineDetail,
    handleRemoveMedicine,
    handleVerifyJanAushadhiWithGemini,
  } = useMediMind();
  const t = TRANSLATIONS[voiceLanguage];
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterMode, setFilterMode] = useState<GenericsFilterMode>('all');
  const [linkFeedback, setLinkFeedback] = useState<string | null>(null);

  const handleOpenExternalLink = async (url: string) => {
    setLinkFeedback(await openExternalUrlSafe(url));
  };

  const filteredMedicines = useMemo(() => {
    const trimmed = searchQuery.trim().toLowerCase();
    if (!trimmed) {
      return medicines;
    }

    return medicines.filter((item) => {
      const saltMatch = item.genericSalt.toLowerCase().includes(trimmed);
      const brandMatch = item.brandName.toLowerCase().includes(trimmed);
      const genericMatch =
        item.genericAlternative?.genericName.toLowerCase().includes(trimmed) ??
        false;
      const purposeMatch = item.plainLanguagePurpose
        .toLowerCase()
        .includes(trimmed);
      return saltMatch || brandMatch || genericMatch || purposeMatch;
    });
  }, [medicines, searchQuery]);

  const filteredCatalog = useMemo(() => {
    const trimmed = searchQuery.trim().toLowerCase();
    if (!trimmed) {
      return JAN_AUSHADHI_CATALOG;
    }

    return JAN_AUSHADHI_CATALOG.filter((entry) => {
      const haystack = [
        entry.genericName,
        entry.activeComposition,
        entry.commonBrandExamples,
        entry.therapeuticUse,
        entry.category,
        entry.pmbjpCode,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(trimmed);
    });
  }, [searchQuery]);

  const savingsSummary = useMemo(
    () => calculateEstimatedSavings(filteredMedicines),
    [filteredMedicines]
  );

  return (
    <ScrollView
      className="flex-1 bg-[#DAF1DE]"
      contentContainerClassName="px-5 pt-6 pb-10 gap-6"
      showsVerticalScrollIndicator={false}
    >
      {/* Header, Search Input & Filter Toggle */}
      <View className="gap-4 pb-4 border-b border-[#8EB69B]">
        <View className="gap-1">
          <Text className="font-fraunces-bold text-3xl text-[#235347]">
            {t.genericAlternativesTitle}
          </Text>
          <Text className="font-grotesk text-xs text-[#235347]/75">
            {t.genericAlternativesSub}
          </Text>
        </View>

        <View className="border border-[#8EB69B] rounded-xl px-3.5 py-2.5 bg-[#DAF1DE] flex-row items-center gap-3">
          {/* ICON_SLOT: search_generics */}
          <IconSlot name="search_generics" size="sm" />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={t.searchPlaceholder}
            placeholderTextColor={`${MEDIMIND_COLORS.pine}80`}
            className="flex-1 font-grotesk text-sm text-[#235347] p-0"
            autoCapitalize="none"
            autoCorrect={false}
          />
          {searchQuery.length > 0 ? (
            <Pressable
              onPress={() => setSearchQuery('')}
              accessibilityRole="button"
              className="px-2 py-0.5 rounded-md bg-[#8EB69B]/30"
            >
              <Text className="font-grotesk-medium text-xs text-[#235347]">
                {t.clear}
              </Text>
            </Pressable>
          ) : null}
        </View>

        <View className="flex-row gap-2">
          {(
            [
              {
                key: 'all',
                label: t.allExamplesToggle,
              },
              {
                key: 'scanned',
                label: t.scannedMatchesToggle,
              },
            ] as const
          ).map((option) => {
            const isSelected = filterMode === option.key;
            return (
              <Pressable
                key={option.key}
                onPress={() => setFilterMode(option.key)}
                accessibilityRole="button"
                className={`flex-1 py-2.5 px-3 rounded-xl border items-center justify-center ${
                  isSelected
                    ? 'bg-[#235347] border-[#235347]'
                    : 'bg-[#DAF1DE] border-[#8EB69B]'
                }`}
              >
                <Text
                  className={`font-grotesk-bold text-xs text-center ${
                    isSelected ? 'text-[#DAF1DE]' : 'text-[#235347]'
                  }`}
                >
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Nearest Medical Shop & Jan Aushadhi Gemini+GPS Locator */}
      <NearbyShopsCard />

      {linkFeedback ? (
        <Text className="font-garamond text-sm text-[#235347]">
          {linkFeedback}
        </Text>
      ) : null}

      {/* Scanned Prescription Matches Section */}
      <View className="gap-4">
        {medicines.length === 0 ? (
          <View className="border border-[#8EB69B] bg-[#DAF1DE] rounded-2xl p-6 gap-5">
            <View className="flex-row items-center gap-3">
              {/* ICON_SLOT: generics_empty */}
              <Image
                source={GENERICS_PHONE_PINE}
                style={{ width: 28, height: 28 }}
                resizeMode="contain"
                accessibilityLabel="Phone prescription comparison icon"
              />
              <Text className="font-fraunces text-xl text-[#235347] flex-1">
                {t.saltMatchedSaverTitle}
              </Text>
            </View>

            <Text className="font-garamond text-base leading-6 text-[#235347]/85">
              {t.saltMatchedSaverBody}
            </Text>

            <Pressable
              onPress={() => setActiveTab('Scan')}
              accessibilityRole="button"
              className="bg-[#235347] rounded-xl py-3.5 px-5 flex-row items-center justify-center gap-3"
            >
              {/* ICON_SLOT: generics_scan_cta */}
              <Image
                source={GENERICS_PHONE_MINT}
                style={{ width: 18, height: 18 }}
                resizeMode="contain"
                accessibilityLabel="Scan prescription icon"
              />
              <Text className="font-grotesk-bold text-sm text-[#DAF1DE]">
                {t.scanPrescription}
              </Text>
            </Pressable>
          </View>
        ) : (
          <View className="gap-4">
            {/* Total Estimated Savings Banner */}
            <View className="bg-[#8EB69B]/25 border border-[#8EB69B] rounded-2xl p-4 flex-row items-center justify-between gap-4">
              <View className="flex-1 gap-0.5">
                <Text className="font-grotesk-medium text-xs uppercase tracking-wider text-[#235347]/75">
                  {t.totalEstimatedSavings}
                </Text>
                <Text className="font-grotesk text-xs text-[#235347]/80">
                  {savingsSummary.comparableCount} {t.acrossComparableMeds}
                </Text>
              </View>
              <Text className="font-fraunces-bold text-2xl text-[#235347]">
                {savingsSummary.comparableCount > 0
                  ? formatInr(savingsSummary.totalSavingsInr)
                  : '₹--'}
              </Text>
            </View>

            {filteredMedicines.length === 0 ? (
              <View className="border border-[#8EB69B] rounded-2xl p-5 bg-[#DAF1DE]">
                <Text className="font-garamond text-base text-[#235347]/85 text-center">
                  “{searchQuery.trim()}”
                </Text>
              </View>
            ) : (
              <View className="gap-4">
                <Text className="font-fraunces text-xl text-[#235347]">
                  {t.myScannedRxMatches}
                </Text>
                {filteredMedicines.map((item) => {
                  const generic = item.genericAlternative;
                  const savingsLabel = formatSavingsPercent(
                    generic?.savingsPercent,
                    item.brandMrpInr,
                    generic?.genericPriceInr
                  );
                  const janAushadhiUrl = buildJanAushadhiMedicineUrl({
                    pmbjpCode: generic?.pmbjpCode ?? null,
                    genericName: generic?.genericName ?? item.brandName,
                    activeSalt: item.strengthMg
                      ? `${item.genericSalt} ${item.strengthMg}`
                      : item.genericSalt,
                    officialUrl: generic?.officialUrl ?? null,
                  });
                  const isVerifying = verifyingMedicineId === item.id;

                  return (
                    <View
                      key={item.id}
                      className="border border-[#8EB69B] bg-[#DAF1DE] rounded-2xl p-4 gap-3.5"
                    >
                      {/* Active Salt Header */}
                      <View className="flex-row items-center justify-between gap-3 pb-3 border-b border-[#8EB69B]/60">
                        <View className="flex-1 gap-0.5">
                          <Text className="font-grotesk-medium text-xs uppercase tracking-wider text-[#235347]/70">
                            {t.activeChemicalSalt}
                          </Text>
                          <Text className="font-grotesk-bold text-sm text-[#235347]">
                            {item.genericSalt}
                            {item.strengthMg ? ` • ${item.strengthMg}` : ''}
                          </Text>
                        </View>

                        <View className="flex-row items-center gap-1.5 bg-[#8EB69B]/25 rounded-full px-2.5 py-1">
                          {/* ICON_SLOT: verified_salt */}
                          <IconSlot name="verified_salt" size="sm" />
                          <Text className="font-grotesk-medium text-xs text-[#235347]">
                            {generic?.compoundMatchVerified
                              ? t.saltMatch100
                              : t.matchLabel}
                          </Text>
                        </View>
                      </View>

                      {/* 2-Column Split Row */}
                      <View className="flex-row gap-3">
                        {/* Left Column: Prescribed Brand */}
                        <View className="flex-1 border border-[#8EB69B]/70 rounded-xl p-3 bg-[#DAF1DE] justify-between gap-2">
                          <Text className="font-grotesk-medium text-xs uppercase tracking-wider text-[#235347]/70">
                            {t.prescribedBrand}
                          </Text>
                          <View className="gap-1">
                            <Text className="font-grotesk-bold text-sm text-[#235347]">
                              {item.brandName}
                            </Text>
                            <Text className="font-fraunces-bold text-lg text-[#235347]">
                              {formatInr(item.brandMrpInr)}
                            </Text>
                          </View>
                        </View>

                        {/* Right Column: Generic Equivalent */}
                        <View className="flex-1 bg-[#8EB69B]/20 border border-[#8EB69B] rounded-xl p-3 justify-between gap-2">
                          <Text className="font-grotesk-medium text-xs uppercase tracking-wider text-[#235347]/80">
                            {generic?.isJanAushadhi
                              ? t.janAushadhiGenericCol
                              : t.genericEquivalentCol}
                          </Text>
                          <View className="gap-1.5">
                            <Text className="font-grotesk-bold text-sm text-[#235347]">
                              {generic?.genericName ?? '—'}
                            </Text>
                            {generic?.pmbjpCode ? (
                              <Text className="font-grotesk text-xs text-[#235347]/75">
                                PMBJP Code: {generic.pmbjpCode}
                              </Text>
                            ) : null}
                            <View className="flex-row items-center justify-between gap-1 flex-wrap">
                              <Text className="font-fraunces-bold text-lg text-[#235347]">
                                {formatInr(generic?.genericPriceInr)}
                              </Text>
                              <View className="bg-[#235347] rounded-full px-2 py-0.5">
                                <Text className="font-grotesk-bold text-xs text-[#DAF1DE]">
                                  {savingsLabel}
                                </Text>
                              </View>
                            </View>
                          </View>
                        </View>
                      </View>

                      {/* Attached Jan Aushadhi Official URL + Gemini Verification */}
                      <View className="gap-2">
                        <Pressable
                          onPress={() =>
                            void handleOpenExternalLink(janAushadhiUrl)
                          }
                          accessibilityRole="link"
                          className="border border-[#235347] rounded-xl px-3 py-2 bg-[#8EB69B]/20 flex-row items-center justify-between gap-2"
                        >
                          <View className="flex-1 gap-0.5">
                            <Text className="font-grotesk-bold text-xs text-[#235347]">
                              {t.janAushadhiWebsiteLink}
                              {generic?.pmbjpCode
                                ? ` • Code ${generic.pmbjpCode}`
                                : ''}
                            </Text>
                            <Text
                              numberOfLines={1}
                              className="font-grotesk text-xs text-[#235347]/75"
                            >
                              {janAushadhiUrl}
                            </Text>
                          </View>
                          {/* ICON_SLOT: external_link */}
                          <IconSlot name="external_link" size="sm" />
                        </Pressable>

                        <Pressable
                          onPress={() =>
                            void handleVerifyJanAushadhiWithGemini(item.id)
                          }
                          disabled={isVerifying}
                          accessibilityRole="button"
                          className="border border-[#8EB69B] rounded-xl px-3 py-1.5 bg-[#DAF1DE] flex-row items-center justify-center gap-2"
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
                      </View>

                      <View className="flex-row items-center justify-between gap-2 pt-2 border-t border-[#8EB69B]/50">
                        <Pressable
                          onPress={() =>
                            openMedicineDetail({
                              kind: 'scanned',
                              medicine: item,
                            })
                          }
                          accessibilityRole="button"
                          className="flex-1 flex-row items-center gap-2 py-1"
                        >
                          <Text className="font-grotesk-bold text-xs text-[#235347]">
                            {t.viewCompAndShops}
                          </Text>
                          {/* ICON_SLOT: external_link */}
                          <IconSlot name="external_link" size="sm" />
                        </Pressable>

                        <RemoveMedicineButton
                          medicineName={item.brandName}
                          onConfirm={() => handleRemoveMedicine(item.id)}
                        />
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        )}
      </View>

      {/* 25-Medicine PMBJP Jan Aushadhi Reference Catalog */}
      {filterMode === 'all' ? (
        <View className="gap-4 pt-2 border-t border-[#8EB69B]">
          <View className="gap-1">
            <Text className="font-fraunces text-xl text-[#235347]">
              {t.pmbjpCatalogTitle}
            </Text>
            <Text className="font-garamond text-sm leading-5 text-[#235347]/85">
              {t.pmbjpCatalogSub}
            </Text>
          </View>

          {filteredCatalog.length === 0 ? (
            <View className="border border-[#8EB69B] rounded-2xl p-5 bg-[#DAF1DE]">
              <Text className="font-garamond text-base text-[#235347]/85 text-center">
                “{searchQuery.trim()}”
              </Text>
            </View>
          ) : (
            <View className="gap-3.5">
              {filteredCatalog.map((entry) => {
                const savingsLabel = formatSavingsPercent(
                  null,
                  entry.averageBrandPriceInr,
                  entry.janAushadhiPriceInr
                );
                const catalogUrl = buildJanAushadhiMedicineUrl({
                  pmbjpCode: entry.pmbjpCode,
                  genericName: entry.genericName,
                  activeSalt: entry.activeComposition,
                  officialUrl: entry.officialUrl,
                });
                return (
                  <View
                    key={entry.id}
                    className="border border-[#8EB69B] bg-[#DAF1DE] rounded-2xl p-4 gap-3"
                  >
                    <View className="flex-row items-start justify-between gap-3 pb-2.5 border-b border-[#8EB69B]/60">
                      <View className="flex-1 gap-0.5">
                        <Text className="font-grotesk-medium text-xs uppercase tracking-wider text-[#235347]/70">
                          {entry.category} • Code {entry.pmbjpCode}
                        </Text>
                        <Text className="font-grotesk-bold text-base text-[#235347]">
                          {entry.genericName}
                        </Text>
                        <Text className="font-grotesk text-xs text-[#235347]/80">
                          {entry.activeComposition}
                        </Text>
                      </View>
                      <View className="bg-[#235347] rounded-full px-2.5 py-1">
                        <Text className="font-grotesk-bold text-xs text-[#DAF1DE]">
                          {savingsLabel}
                        </Text>
                      </View>
                    </View>

                    <View className="flex-row gap-3">
                      <View className="flex-1 border border-[#8EB69B]/70 rounded-xl p-3 bg-[#DAF1DE] justify-between gap-1.5">
                        <Text className="font-grotesk-medium text-xs uppercase tracking-wider text-[#235347]/70">
                          {t.typicalBrands}
                        </Text>
                        <Text className="font-grotesk-bold text-xs text-[#235347]">
                          {entry.commonBrandExamples}
                        </Text>
                        <Text className="font-fraunces-bold text-base text-[#235347]">
                          {formatInr(entry.averageBrandPriceInr)}
                        </Text>
                      </View>

                      <View className="flex-1 bg-[#8EB69B]/20 border border-[#8EB69B] rounded-xl p-3 justify-between gap-1.5">
                        <Text className="font-grotesk-medium text-xs uppercase tracking-wider text-[#235347]/80">
                          {t.janAushadhiRate}
                        </Text>
                        <Text className="font-grotesk text-xs text-[#235347]/80">
                          Pack: {entry.packSize}
                        </Text>
                        <Text className="font-fraunces-bold text-base text-[#235347]">
                          {formatInr(entry.janAushadhiPriceInr)}
                        </Text>
                      </View>
                    </View>

                    <Text className="font-garamond text-sm leading-5 text-[#235347]/90">
                      {entry.therapeuticUse}
                    </Text>

                    <Pressable
                      onPress={() => void handleOpenExternalLink(catalogUrl)}
                      accessibilityRole="link"
                      className="border border-[#235347] rounded-xl px-3 py-2 bg-[#8EB69B]/20 flex-row items-center justify-between gap-2"
                    >
                      <View className="flex-1 gap-0.5">
                        <Text className="font-grotesk-bold text-xs text-[#235347]">
                          {t.janAushadhiWebsiteLink} • Code {entry.pmbjpCode}
                        </Text>
                        <Text
                          numberOfLines={1}
                          className="font-grotesk text-xs text-[#235347]/75"
                        >
                          {catalogUrl}
                        </Text>
                      </View>
                      {/* ICON_SLOT: external_link */}
                      <IconSlot name="external_link" size="sm" />
                    </Pressable>

                    <Pressable
                      onPress={() =>
                        openMedicineDetail({ kind: 'catalog', catalogItem: entry })
                      }
                      accessibilityRole="button"
                      className="flex-row items-center justify-between pt-2 border-t border-[#8EB69B]/50"
                    >
                      <Text className="font-grotesk-bold text-xs text-[#235347]">
                        {t.viewCompAndShops}
                      </Text>
                      {/* ICON_SLOT: external_link */}
                      <IconSlot name="external_link" size="sm" />
                    </Pressable>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      ) : null}
    </ScrollView>
  );
};
