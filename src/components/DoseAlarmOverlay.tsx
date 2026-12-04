import React from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { useMediMind } from '../context/MediMindContext';
import { TRANSLATIONS } from '../i18n/translations';
import { IconSlot } from './IconSlot';

/**
 * High-contrast live medication intake alarm overlay displayed whenever
 * a scheduled medicine intake time arrives or the user runs Test Alarm Buzz.
 */
export const DoseAlarmOverlay: React.FC = () => {
  const {
    activeAlarm,
    voiceLanguage,
    dismissActiveAlarm,
    markActiveAlarmTaken,
  } = useMediMind();

  const t = TRANSLATIONS[voiceLanguage];

  if (!activeAlarm) {
    return null;
  }

  return (
    <Modal
      visible
      animationType="fade"
      transparent
      onRequestClose={dismissActiveAlarm}
    >
      <View className="flex-1 justify-center items-center px-5 bg-[#235347]/70">
        <View className="w-full max-w-md bg-[#235347] border-2 border-[#8EB69B] rounded-3xl p-6 gap-5">
          <View className="flex-row items-center gap-3 pb-3 border-b border-[#8EB69B]/40">
            <View className="p-2.5 rounded-2xl bg-[#8EB69B]/25">
              {/* ICON_SLOT: alarm_bell */}
              <IconSlot name="alarm_bell" size="md" inverted />
            </View>
            <View className="flex-1 gap-0.5">
              <Text className="font-grotesk-bold text-xs uppercase tracking-widest text-[#DAF1DE]/80">
                {t.doseAlarmActiveLabel}
              </Text>
              <Text className="font-fraunces-bold text-xl text-[#DAF1DE]">
                {activeAlarm.isTest ? t.testAlarmTitle : t.intakeTimeTitle}
              </Text>
            </View>
          </View>

          <View className="gap-2">
            {activeAlarm.slots.length > 0 ? (
              activeAlarm.slots.map((slot) => (
                <View
                  key={slot.id}
                  className="border border-[#8EB69B] rounded-2xl p-3.5 bg-[#DAF1DE] gap-1"
                >
                  <View className="flex-row items-center justify-between gap-2">
                    <Text className="font-grotesk-bold text-base text-[#235347] flex-1">
                      {slot.medicineName}
                    </Text>
                    <Text className="font-grotesk-bold text-xs text-[#235347]">
                      {slot.scheduledTime}
                    </Text>
                  </View>
                  <Text className="font-grotesk-medium text-xs text-[#235347]/80">
                    {slot.dosagePattern} • {slot.mealTiming}
                  </Text>
                </View>
              ))
            ) : (
              <View className="border border-[#8EB69B]/60 rounded-2xl p-4 bg-[#8EB69B]/15">
                <Text className="font-garamond text-base leading-6 text-[#DAF1DE]">
                  {t.testAlarmSubtitle}
                </Text>
              </View>
            )}
          </View>

          <View className="gap-2.5">
            {!activeAlarm.isTest && activeAlarm.slots.length > 0 ? (
              <Pressable
                onPress={() => void markActiveAlarmTaken()}
                accessibilityRole="button"
                className="w-full bg-[#DAF1DE] rounded-xl py-3.5 px-4 flex-row items-center justify-center gap-2.5"
              >
                {/* ICON_SLOT: dose_checked */}
                <IconSlot name="dose_checked" size="sm" />
                <Text className="font-grotesk-bold text-sm text-[#235347]">
                  {t.markTakenStopBuzz}
                </Text>
              </Pressable>
            ) : null}

            <Pressable
              onPress={dismissActiveAlarm}
              accessibilityRole="button"
              className="w-full border border-[#DAF1DE] rounded-xl py-3.5 px-4 items-center justify-center bg-[#235347]"
            >
              <Text className="font-grotesk-bold text-sm text-[#DAF1DE]">
                {t.dismissAlarm}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};
