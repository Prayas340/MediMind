import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { IconSlot } from '../components/IconSlot';
import { SafetyAlertBanner } from '../components/SafetyAlertBanner';
import { useMediMind } from '../context/MediMindContext';
import { MEDIMIND_COLORS, VOICE_LANGUAGE_OPTIONS } from '../theme/colors';
import { Prescription } from '../types/medical';
import { formatRecordDate } from '../utils/formatting';

const RECORDS_ARCHIVE_ICON = require('../../assets/icons/records-archive-pine.png');
const MEDIMIND_LOGO = require('../../assets/logo.png');

export const RecordsScreen: React.FC = () => {
  const {
    user,
    prescriptions,
    voiceLanguage,
    geminiApiKey,
    isHydrated,
    isCloudSynced,
    alarmFeedback,
    setVoiceLanguage,
    setGeminiApiKey,
    handleClearAllData,
    handleSignOut,
    handleTestAlarmBuzz,
    openMedicineDetail,
  } = useMediMind();

  const [selectedPrescription, setSelectedPrescription] =
    useState<Prescription | null>(null);
  const [apiKeyDraft, setApiKeyDraft] = useState<string>(geminiApiKey);
  const [apiKeySavedNotice, setApiKeySavedNotice] = useState<string | null>(
    null
  );

  useEffect(() => {
    setApiKeyDraft(geminiApiKey);
  }, [geminiApiKey]);

  const hasEnvApiKey = Boolean(process.env.EXPO_PUBLIC_GEMINI_API_KEY?.trim());

  const onSaveApiKey = async () => {
    await setGeminiApiKey(apiKeyDraft);
    setApiKeySavedNotice(
      apiKeyDraft.trim()
        ? 'Gemini API key saved locally.'
        : 'Local Gemini API key cleared.'
    );
  };

  const sortedPrescriptions = useMemo(() => {
    return [...prescriptions].sort(
      (a, b) => new Date(b.scanDate).getTime() - new Date(a.scanDate).getTime()
    );
  }, [prescriptions]);

  const confirmClearAllData = () => {
    Alert.alert(
      'Clear All Stored Data',
      'This removes all locally saved prescriptions, schedules, and voice preferences from this device.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: () => {
            setSelectedPrescription(null);
            void handleClearAllData();
          },
        },
      ]
    );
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
                  Saved Prescriptions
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
                Sign Out
              </Text>
            </Pressable>
          </View>

          <View className="flex-row items-center gap-2">
            {/* ICON_SLOT: storage_status */}
            <IconSlot name="storage_status" size="sm" />
            <Text className="font-grotesk-medium text-xs text-[#235347]/80">
              {isCloudSynced
                ? 'Cloud Firestore Synced'
                : isHydrated
                  ? 'Local Device Storage Ready'
                  : 'Initializing Local Storage...'}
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
                Prescription Archive
              </Text>
            </View>
            <Text className="font-garamond text-base leading-6 text-[#235347]/85">
              0 prescriptions stored. Scanned prescriptions will appear here
              chronologically.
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
                      {formatRecordDate(rx.scanDate)}
                    </Text>
                  </View>

                  <View className="flex-row items-center gap-2">
                    <View className="bg-[#8EB69B]/30 rounded-full px-2.5 py-0.5">
                      <Text className="font-grotesk-medium text-xs text-[#235347]">
                        {rx.medicines.length}{' '}
                        {rx.medicines.length === 1 ? 'medicine' : 'medicines'}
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
          <View className="gap-3">
            <View className="flex-row items-center gap-2.5">
              {/* ICON_SLOT: voice_language */}
              <IconSlot name="voice_language" size="sm" />
              <Text className="font-fraunces text-lg text-[#235347]">
                Voice Readout Language
              </Text>
            </View>

            <View className="flex-row flex-wrap gap-2">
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

          <View className="gap-2.5 border border-[#8EB69B] rounded-2xl p-4 bg-[#DAF1DE]">
            <View className="flex-row items-center justify-between gap-2">
              <Text className="font-fraunces text-base text-[#235347]">
                Gemini Decoder Key
              </Text>
              <Text className="font-grotesk-medium text-xs text-[#235347]/75">
                {geminiApiKey || hasEnvApiKey ? 'Configured' : 'Required for Scan'}
              </Text>
            </View>
            <Text className="font-garamond text-sm leading-5 text-[#235347]/80">
              Uses EXPO_PUBLIC_GEMINI_API_KEY when set, or enter a Gemini API
              key stored locally on this device.
            </Text>
            <View className="flex-row items-center gap-2">
              <TextInput
                value={apiKeyDraft}
                onChangeText={(text) => {
                  setApiKeyDraft(text);
                  setApiKeySavedNotice(null);
                }}
                placeholder="Paste Gemini API key..."
                placeholderTextColor={`${MEDIMIND_COLORS.pine}80`}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                className="flex-1 border border-[#8EB69B] rounded-xl px-3 py-2 font-grotesk text-xs text-[#235347] bg-[#DAF1DE]"
              />
              <Pressable
                onPress={() => void onSaveApiKey()}
                accessibilityRole="button"
                className="bg-[#235347] rounded-xl px-3.5 py-2.5"
              >
                <Text className="font-grotesk-bold text-xs text-[#DAF1DE]">
                  Save
                </Text>
              </Pressable>
            </View>
            {apiKeySavedNotice ? (
              <Text className="font-garamond text-xs text-[#235347]/80">
                {apiKeySavedNotice}
              </Text>
            ) : null}
          </View>

          <View className="border border-[#8EB69B] bg-[#DAF1DE] rounded-2xl p-4 gap-3">
            <View className="gap-1">
              <Text className="font-grotesk-bold text-sm text-[#235347]">
                Dose Alarm & Vibration Test
              </Text>
              <Text className="font-garamond text-xs text-[#235347]/80">
                Verify immediate notification banner & heavy haptic buzz on
                this device for scheduled medication reminders.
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
                Test Alarm Buzz
              </Text>
            </Pressable>
            {alarmFeedback ? (
              <Text className="font-garamond text-xs text-[#235347]/85">
                {alarmFeedback}
              </Text>
            ) : null}
          </View>

          <Pressable
            onPress={confirmClearAllData}
            accessibilityRole="button"
            className="w-full border border-[#235347] rounded-xl py-3.5 px-4 flex-row items-center justify-center gap-3 bg-[#DAF1DE]"
          >
            {/* ICON_SLOT: clear_storage */}
            <IconSlot name="clear_storage" size="sm" />
            <Text className="font-grotesk-bold text-sm text-[#235347]">
              Clear All Stored Data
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
                      {formatRecordDate(selectedPrescription.scanDate)}
                      {selectedPrescription.clinicName
                        ? ` • ${selectedPrescription.clinicName}`
                        : ''}
                    </Text>
                  </View>

                  <Pressable
                    onPress={() => setSelectedPrescription(null)}
                    accessibilityRole="button"
                    accessibilityLabel="Close prescription details"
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
                      Diagnosis Summary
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
                      Prescribed Medicines ({selectedPrescription.medicines.length})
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
                          {item.mealTiming}
                        </Text>
                        <Text className="font-garamond text-sm text-[#235347]/85 mt-0.5">
                          {item.plainLanguagePurpose}
                        </Text>
                        <View className="flex-row items-center justify-between pt-2 mt-1 border-t border-[#8EB69B]/50">
                          <Text className="font-grotesk-bold text-xs text-[#235347]">
                            View Composition, Generic & Buy Links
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
