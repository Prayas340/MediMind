import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { IconSlot } from '../components/IconSlot';
import { SafetyAlertBanner } from '../components/SafetyAlertBanner';
import { useMediMind } from '../context/MediMindContext';
import { TRANSLATIONS, translateMealTiming } from '../i18n/translations';
import { VOICE_LANGUAGE_OPTIONS } from '../theme/colors';
import { Prescription } from '../types/medical';
import { formatRecordDate } from '../utils/formatting';

const RECORDS_ARCHIVE_ICON = require('../../assets/icons/records-archive-pine.png');
const MEDIMIND_LOGO = require('../../assets/logo.png');

export const RecordsScreen: React.FC = () => {
  const {
    user,
    prescriptions,
    voiceLanguage,
    isHydrated,
    isCloudSynced,
    alarmFeedback,
    setVoiceLanguage,
    handleClearAllData,
    handleSignOut,
    handleTestAlarmBuzz,
    openMedicineDetail,
  } = useMediMind();

  const t = TRANSLATIONS[voiceLanguage];
  const [selectedPrescription, setSelectedPrescription] =
    useState<Prescription | null>(null);
  const [clearArmed, setClearArmed] = useState<boolean>(false);
  const clearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (clearTimerRef.current) {
        clearTimeout(clearTimerRef.current);
      }
    };
  }, []);

  const sortedPrescriptions = useMemo(() => {
    return [...prescriptions].sort(
      (a, b) => new Date(b.scanDate).getTime() - new Date(a.scanDate).getTime()
    );
  }, [prescriptions]);

  const handleConfirmClearAll = () => {
    if (!clearArmed) {
      setClearArmed(true);
      if (clearTimerRef.current) {
        clearTimeout(clearTimerRef.current);
      }
      clearTimerRef.current = setTimeout(() => {
        setClearArmed(false);
      }, 4000);
      return;
    }

    if (clearTimerRef.current) {
      clearTimeout(clearTimerRef.current);
      clearTimerRef.current = null;
    }
    setClearArmed(false);
    setSelectedPrescription(null);
    void handleClearAllData();
  };

  return (
    <View className="flex-1 bg-[#DAF1DE]">
      <ScrollView
        className="flex-1 bg-[#DAF1DE]"
        contentContainerClassName="px-5 pt-6 pb-10 gap-6"
        showsVerticalScrollIndicator={false}
      >
        {/* Profile Header & Storage Status */}
        <View className="gap-4 pb-4 border-b border-[#8EB69B]">
          <View className="flex-row items-center justify-between gap-3">
            <View className="flex-row items-center gap-3 flex-1">
              <Image
                source={MEDIMIND_LOGO}
                style={{ width: 44, height: 44 }}
                resizeMode="contain"
                accessibilityLabel="MediMind profile logo"
              />
              <View className="flex-1 gap-0.5">
                <Text className="font-fraunces-bold text-2xl text-[#235347]">
                  {t.savedPrescriptionsTitle}
                </Text>
                <Text
                  numberOfLines={1}
                  className="font-grotesk-medium text-xs text-[#235347]/80"
                >
                  {user.displayName || user.email || 'Authenticated Account'}
                </Text>
              </View>
            </View>

            <Pressable
              onPress={() => void handleSignOut()}
              accessibilityRole="button"
              className="border border-[#235347] rounded-xl px-3 py-2 bg-[#DAF1DE]"
            >
              <Text className="font-grotesk-bold text-xs text-[#235347]">
                {t.signOut}
              </Text>
            </Pressable>
          </View>

          <View className="flex-row items-center gap-2">
            {/* ICON_SLOT: storage_status */}
            <IconSlot name="storage_status" size="sm" />
            <Text className="font-grotesk-medium text-xs text-[#235347]/80">
              {isCloudSynced
                ? t.cloudSynced
                : isHydrated
                  ? t.localStorageReady
                  : t.initializingStorage}
            </Text>
          </View>
        </View>

        {/* Empty State vs Chronological History List */}
        {sortedPrescriptions.length === 0 ? (
          <View className="border border-[#8EB69B] bg-[#DAF1DE] rounded-2xl p-6 gap-4">
            <View className="flex-row items-center gap-3">
              {/* ICON_SLOT: records_empty */}
              <Image
                source={RECORDS_ARCHIVE_ICON}
                style={{ width: 28, height: 28 }}
                resizeMode="contain"
                accessibilityLabel="Prescription archive icon"
              />
              <Text className="font-fraunces text-xl text-[#235347] flex-1">
                {t.prescriptionArchiveTitle}
              </Text>
            </View>
            <Text className="font-garamond text-base leading-6 text-[#235347]/85">
              {t.zeroPrescriptionsBody}
            </Text>
          </View>
        ) : (
          <View className="gap-3">
            {sortedPrescriptions.map((rx) => (
              <Pressable
                key={rx.id}
                onPress={() => setSelectedPrescription(rx)}
                accessibilityRole="button"
                className="border border-[#8EB69B] bg-[#DAF1DE] rounded-2xl p-4 gap-2.5"
              >
                <View className="flex-row items-start justify-between gap-3">
                  <View className="flex-1 gap-0.5">
                    <Text className="font-fraunces text-lg text-[#235347]">
                      {rx.doctorName}
                    </Text>
                    <Text className="font-grotesk-medium text-xs text-[#235347]/70">
                      {formatRecordDate(rx.scanDate, voiceLanguage)}
                    </Text>
                  </View>

                  <View className="flex-row items-center gap-2">
                    <View className="bg-[#8EB69B]/30 rounded-full px-2.5 py-0.5">
                      <Text className="font-grotesk-medium text-xs text-[#235347]">
                        {rx.medicines.length}{' '}
                        {rx.medicines.length === 1
                          ? t.medicineSingular
                          : t.medicinePlural}
                      </Text>
                    </View>
                    {/* ICON_SLOT: record_detail_chevron */}
                    <IconSlot name="record_detail_chevron" size="sm" />
                  </View>
                </View>

                <Text className="font-garamond text-sm leading-5 text-[#235347]/85">
                  {rx.diagnosisSummary}
                </Text>
              </Pressable>
            ))}
          </View>
        )}

        {/* Settings Section */}
        <View className="border-t border-[#8EB69B] pt-6 gap-5">
          <View className="gap-2">
            <View className="flex-row items-center gap-2.5">
              {/* ICON_SLOT: voice_language */}
              <IconSlot name="voice_language" size="sm" />
              <Text className="font-fraunces text-lg text-[#235347]">
                {t.appLanguageHeading}
              </Text>
            </View>
            <Text className="font-garamond text-xs text-[#235347]/80">
              {t.appLanguageSub}
            </Text>

            <View className="flex-row flex-wrap gap-2 pt-1">
              {VOICE_LANGUAGE_OPTIONS.map((option) => {
                const isSelected = voiceLanguage === option.code;
                return (
                  <Pressable
                    key={option.code}
                    onPress={() => void setVoiceLanguage(option.code)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: isSelected }}
                    className={`rounded-xl px-3.5 py-2.5 border ${
                      isSelected
                        ? 'bg-[#235347] border-[#235347]'
                        : 'bg-[#8EB69B]/25 border-[#8EB69B]'
                    }`}
                  >
                    <Text
                      className={`font-grotesk-medium text-xs ${
                        isSelected ? 'text-[#DAF1DE]' : 'text-[#235347]'
                      }`}
                    >
                      {option.nativeLabel}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View className="border border-[#8EB69B] bg-[#DAF1DE] rounded-2xl p-4 gap-3">
            <View className="gap-1">
              <Text className="font-grotesk-bold text-sm text-[#235347]">
                {t.doseAlarmTestTitle}
              </Text>
              <Text className="font-garamond text-xs text-[#235347]/80">
                {t.doseAlarmTestBody}
              </Text>
            </View>
            <Pressable
              onPress={() => void handleTestAlarmBuzz()}
              accessibilityRole="button"
              className="w-full bg-[#235347] rounded-xl py-3 px-4 flex-row items-center justify-center gap-3"
            >
              {/* ICON_SLOT: alarm_bell */}
              <IconSlot name="alarm_bell" size="sm" inverted />
              <Text className="font-grotesk-bold text-sm text-[#DAF1DE]">
                {t.testAlarmBuzzBtn}
              </Text>
            </Pressable>
            {alarmFeedback ? (
              <Text className="font-garamond text-xs text-[#235347]/85">
                {alarmFeedback}
              </Text>
            ) : null}
          </View>

          <Pressable
            onPress={handleConfirmClearAll}
            accessibilityRole="button"
            className={`w-full border border-[#235347] rounded-xl py-3.5 px-4 flex-row items-center justify-center gap-3 ${
              clearArmed ? 'bg-[#235347]' : 'bg-[#DAF1DE]'
            }`}
          >
            {/* ICON_SLOT: clear_storage */}
            <IconSlot name="clear_storage" size="sm" inverted={clearArmed} />
            <Text
              className={`font-grotesk-bold text-sm ${
                clearArmed ? 'text-[#DAF1DE]' : 'text-[#235347]'
              }`}
            >
              {clearArmed ? t.clearAllConfirmBtn : t.clearAllDataBtn}
            </Text>
          </Pressable>
        </View>
      </ScrollView>

      {/* Prescription Detail Bottom-Sheet Modal */}
      <Modal
        visible={selectedPrescription !== null}
        animationType="slide"
        transparent
        onRequestClose={() => setSelectedPrescription(null)}
      >
        <View className="flex-1 justify-end bg-[#235347]/40">
          <View className="bg-[#DAF1DE] border-t border-[#8EB69B] rounded-t-3xl px-5 pt-5 pb-8 max-h-[85%] gap-4">
            {selectedPrescription ? (
              <>
                <View className="flex-row items-start justify-between gap-3 pb-3 border-b border-[#8EB69B]">
                  <View className="flex-1 gap-0.5">
                    <Text className="font-fraunces-bold text-2xl text-[#235347]">
                      {selectedPrescription.doctorName}
                    </Text>
                    <Text className="font-grotesk-medium text-xs text-[#235347]/75">
                      {formatRecordDate(
                        selectedPrescription.scanDate,
                        voiceLanguage
                      )}
                      {selectedPrescription.clinicName
                        ? ` • ${selectedPrescription.clinicName}`
                        : ''}
                    </Text>
                  </View>

                  <Pressable
                    onPress={() => setSelectedPrescription(null)}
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
                  <View className="border border-[#8EB69B] rounded-2xl p-4 bg-[#8EB69B]/15 gap-1">
                    <Text className="font-grotesk-medium text-xs uppercase tracking-wider text-[#235347]/70">
                      {t.diagnosisSummaryTitle}
                    </Text>
                    <Text className="font-garamond text-base leading-6 text-[#235347]">
                      {selectedPrescription.diagnosisSummary}
                    </Text>
                  </View>

                  <SafetyAlertBanner
                    warnings={selectedPrescription.safetyWarnings}
                  />

                  <View className="gap-2.5">
                    <Text className="font-fraunces text-lg text-[#235347]">
                      {t.prescribedMedicinesTitle} (
                      {selectedPrescription.medicines.length})
                    </Text>
                    {selectedPrescription.medicines.map((item) => (
                      <Pressable
                        key={item.id}
                        onPress={() => {
                          setSelectedPrescription(null);
                          openMedicineDetail({
                            kind: 'scanned',
                            medicine: item,
                          });
                        }}
                        accessibilityRole="button"
                        className="border border-[#8EB69B] rounded-2xl p-3.5 bg-[#DAF1DE] gap-1.5"
                      >
                        <View className="flex-row items-center justify-between gap-2">
                          <Text className="font-grotesk-bold text-sm text-[#235347] flex-1">
                            {item.brandName}
                          </Text>
                          <Text className="font-grotesk-bold text-xs text-[#235347]">
                            {item.dosagePattern}
                          </Text>
                        </View>
                        <Text className="font-grotesk-medium text-xs text-[#235347]/80">
                          {item.genericSalt}
                          {item.strengthMg ? ` • ${item.strengthMg}` : ''} •{' '}
                          {translateMealTiming(item.mealTiming, voiceLanguage)}
                        </Text>
                        <Text className="font-garamond text-sm text-[#235347]/85 mt-0.5">
                          {item.plainLanguagePurpose}
                        </Text>
                        <View className="flex-row items-center justify-between pt-1.5 mt-1 border-t border-[#8EB69B]/40">
                          <Text className="font-grotesk-bold text-xs text-[#235347]">
                            {t.viewCompAndShops}
                          </Text>
                          {/* ICON_SLOT: external_link */}
                          <IconSlot name="external_link" size="sm" />
                        </View>
                      </Pressable>
                    ))}
                  </View>
                </ScrollView>
              </>
            ) : null}
          </View>
        </View>
      </Modal>
    </View>
  );
};
