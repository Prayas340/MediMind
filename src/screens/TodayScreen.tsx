import React, { useMemo } from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { IconSlot } from '../components/IconSlot';
import { RemoveMedicineButton } from '../components/RemoveMedicineButton';
import { useMediMind } from '../context/MediMindContext';
import {
  ROUTINE_WINDOW_DEFAULTS,
  TIME_OF_DAY_ORDER,
} from '../theme/colors';
import {
  formatHeaderDate,
  groupSlotsByTimeOfDay,
} from '../utils/formatting';

const TODAY_SCAN_PHONE_ICON = require('../../assets/icons/today-scan-phone-mint.png');
const TODAY_CHECKLIST_ICON = require('../../assets/icons/today-checklist-pine.png');

export const TodayScreen: React.FC = () => {
  const {
    medicines,
    timetableSlots,
    speakingSlotId,
    caregiverFeedback,
    setActiveTab,
    openMedicineDetail,
    handleToggleDose,
    handleRemoveMedicine,
    handlePlayVoiceInstruction,
    handleShareCaregiverSummary,
  } = useMediMind();

  const todayLabel = useMemo(() => formatHeaderDate(new Date()), []);
  const totalCount = timetableSlots.length;
  const completedCount = useMemo(
    () => timetableSlots.filter((slot) => slot.isCompleted).length,
    [timetableSlots]
  );
  const adherencePercent =
    totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const groupedSlots = useMemo(
    () => groupSlotsByTimeOfDay(timetableSlots),
    [timetableSlots]
  );

  return (
    <ScrollView
      className="flex-1 bg-[#DAF1DE]"
      contentContainerClassName="px-5 pt-6 pb-10 gap-6"
      showsVerticalScrollIndicator={false}
    >
      {/* Editorial Swiss Header & Adherence Progress */}
      <View className="gap-4 pb-4 border-b border-[#8EB69B]">
        <View className="gap-1">
          <Text className="font-grotesk-medium text-xs uppercase tracking-widest text-[#235347]/75">
            {todayLabel}
          </Text>
          <Text className="font-fraunces-bold text-4xl text-[#235347] tracking-tight">
            MediMind
          </Text>
        </View>

        <View className="border border-[#8EB69B] rounded-2xl p-4 bg-[#DAF1DE] gap-3">
          <View className="flex-row items-baseline justify-between">
            <View className="gap-0.5">
              <Text className="font-grotesk-medium text-xs uppercase tracking-wider text-[#235347]/75">
                Daily Adherence
              </Text>
              <Text className="font-grotesk-bold text-sm text-[#235347]">
                {completedCount} / {totalCount} doses taken
              </Text>
            </View>
            <Text className="font-fraunces-bold text-2xl text-[#235347]">
              {adherencePercent}%
            </Text>
          </View>

          <View className="h-2.5 w-full rounded-full bg-[#8EB69B]/35 overflow-hidden">
            <View
              className="h-full rounded-full bg-[#235347]"
              style={{ width: `${adherencePercent}%` }}
            />
          </View>
        </View>
      </View>

      {/* Empty State on Fresh Install */}
      {totalCount === 0 ? (
        <View className="border border-[#8EB69B] bg-[#DAF1DE] rounded-2xl p-6 gap-5">
          <View className="flex-row items-center gap-3">
            {/* ICON_SLOT: today_empty_schedule */}
            <Image
              source={TODAY_CHECKLIST_ICON}
              style={{ width: 28, height: 28 }}
              resizeMode="contain"
              accessibilityLabel="Today’s timetable checklist icon"
            />
            <Text className="font-fraunces text-xl text-[#235347] flex-1">
              Today’s Timetable
            </Text>
          </View>

          <Text className="font-garamond text-base leading-6 text-[#235347]/85">
            No active medication schedule yet. Scan a prescription to
            auto-populate your daily timetable.
          </Text>

          <Pressable
            onPress={() => setActiveTab('Scan')}
            accessibilityRole="button"
            className="bg-[#235347] rounded-xl py-3.5 px-5 flex-row items-center justify-center gap-3"
          >
            {/* ICON_SLOT: cta_scan_prescription */}
            <Image
              source={TODAY_SCAN_PHONE_ICON}
              style={{ width: 18, height: 18 }}
              resizeMode="contain"
              accessibilityLabel="Scan prescription icon"
            />
            <Text className="font-grotesk-bold text-sm text-[#DAF1DE]">
              Scan Prescription
            </Text>
          </Pressable>
        </View>
      ) : (
        /* Populated 4-Window Daily Timetable */
        <View className="gap-6">
          {TIME_OF_DAY_ORDER.map((period) => {
            const slots = groupedSlots[period];
            return (
              <View key={period} className="gap-3">
                <View className="flex-row items-center justify-between">
                  <Text className="font-fraunces text-xl text-[#235347]">
                    {period} ({ROUTINE_WINDOW_DEFAULTS[period].time})
                  </Text>
                  <Text className="font-grotesk-medium text-xs text-[#235347]/70">
                    {slots.length} {slots.length === 1 ? 'dose' : 'doses'}
                  </Text>
                </View>

                {slots.length === 0 ? (
                  <View className="border border-[#8EB69B]/70 rounded-2xl px-4 py-3 bg-[#8EB69B]/10">
                    <Text className="font-garamond text-sm text-[#235347]/75">
                      No doses scheduled for {period.toLowerCase()}.
                    </Text>
                  </View>
                ) : (
                  <View className="gap-3">
                    {slots.map((slot) => {
                      const isSpeaking = speakingSlotId === slot.id;
                      const matchedMedicine = medicines.find(
                        (item) => item.id === slot.medicineId
                      );
                      return (
                        <View
                          key={slot.id}
                          className="border border-[#8EB69B] rounded-2xl p-4 bg-[#DAF1DE] flex-row items-center gap-3.5"
                        >
                          {/* Left: Accessible Custom Checkbox */}
                          <Pressable
                            onPress={() => void handleToggleDose(slot.id)}
                            accessibilityRole="checkbox"
                            accessibilityState={{ checked: slot.isCompleted }}
                            accessibilityLabel={`Mark ${slot.medicineName} as taken`}
                            className={`w-7 h-7 rounded-lg border-2 border-[#235347] items-center justify-center ${
                              slot.isCompleted ? 'bg-[#235347]' : 'bg-[#DAF1DE]'
                            }`}
                          >
                            {slot.isCompleted ? (
                              <>
                                {/* ICON_SLOT: dose_checked */}
                                <IconSlot
                                  name="dose_checked"
                                  size="sm"
                                  inverted
                                />
                              </>
                            ) : null}
                          </Pressable>

                          {/* Center: Tappable Medicine Info -> opens MedicineDetailModal */}
                          <Pressable
                            onPress={() => {
                              if (matchedMedicine) {
                                openMedicineDetail({
                                  kind: 'scanned',
                                  medicine: matchedMedicine,
                                });
                              }
                            }}
                            accessibilityRole="button"
                            accessibilityLabel={`View details and alternatives for ${slot.medicineName}`}
                            className="flex-1 gap-1.5"
                          >
                            <Text
                              className={`font-grotesk-bold text-base ${
                                slot.isCompleted
                                  ? 'line-through text-[#235347]/50'
                                  : 'text-[#235347]'
                              }`}
                            >
                              {slot.medicineName}
                            </Text>

                            <View className="flex-row flex-wrap items-center gap-2">
                              <Text className="font-grotesk-bold text-xs text-[#235347]">
                                {slot.scheduledTime}
                              </Text>
                              <Text className="font-grotesk-medium text-xs text-[#235347]/80">
                                • {slot.dosagePattern}
                              </Text>
                              <View className="bg-[#8EB69B]/30 rounded-full px-2.5 py-0.5">
                                <Text className="font-grotesk-medium text-xs text-[#235347]">
                                  {slot.mealTiming}
                                </Text>
                              </View>
                            </View>
                          </Pressable>

                          {/* Right: Voice Readout & Discontinue/Remove Controls */}
                          <View className="items-end gap-1.5">
                            <Pressable
                              onPress={() =>
                                void handlePlayVoiceInstruction(slot)
                              }
                              accessibilityRole="button"
                              accessibilityLabel={`Play voice instruction for ${slot.medicineName}`}
                              className={`p-2 rounded-xl border ${
                                isSpeaking
                                  ? 'border-[#235347] bg-[#8EB69B]/35'
                                  : 'border-[#8EB69B] bg-[#DAF1DE]'
                              }`}
                            >
                              {/* ICON_SLOT: voice_play */}
                              <IconSlot name="voice_play" size="sm" />
                            </Pressable>

                            <RemoveMedicineButton
                              medicineName={slot.medicineName}
                              onConfirm={() =>
                                handleRemoveMedicine(slot.medicineId, slot.id)
                              }
                            />
                          </View>
                        </View>
                      );
                    })}
                  </View>
                )}
              </View>
            );
          })}
        </View>
      )}

      {/* Footer Caregiver Share Action */}
      <View className="gap-2 pt-2">
        <Pressable
          onPress={() => void handleShareCaregiverSummary()}
          accessibilityRole="button"
          className="w-full border border-[#235347] rounded-xl py-3.5 px-4 flex-row items-center justify-center gap-3 bg-[#DAF1DE]"
        >
          {/* ICON_SLOT: share_caregiver */}
          <Image
            source={TODAY_CHECKLIST_ICON}
            style={{ width: 18, height: 18 }}
            resizeMode="contain"
            accessibilityLabel="Share today’s progress icon"
          />
          <Text className="font-grotesk-bold text-sm text-[#235347]">
            Share Today’s Progress
          </Text>
        </Pressable>

        {caregiverFeedback ? (
          <Text className="font-garamond text-sm text-center text-[#235347]/80">
            {caregiverFeedback}
          </Text>
        ) : null}
      </View>
    </ScrollView>
  );
};
