import React from 'react';
import { Text, View } from 'react-native';
import { useMediMind } from '../context/MediMindContext';
import { TRANSLATIONS } from '../i18n/translations';
import { SafetyWarning } from '../types/medical';
import { IconSlot } from './IconSlot';

interface SafetyAlertBannerProps {
  warnings: SafetyWarning[];
}

/**
 * High-contrast #235347 safety and interaction alert banner displayed
 * only when decoded safety warnings exist in state.
 */
export const SafetyAlertBanner: React.FC<SafetyAlertBannerProps> = ({
  warnings,
}) => {
  const { voiceLanguage } = useMediMind();
  const t = TRANSLATIONS[voiceLanguage];

  if (warnings.length === 0) {
    return null;
  }

  return (
    <View className="bg-[#235347] rounded-2xl p-4 gap-3">
      <View className="flex-row items-center gap-3">
        {/* ICON_SLOT: safety_warning_alert */}
        <IconSlot name="safety_warning_alert" size="md" inverted />
        <View className="flex-1">
          <Text className="font-grotesk-bold text-xs uppercase tracking-widest text-[#DAF1DE]/80">
            {t.safetyNoticeTitle}
          </Text>
          <Text className="font-fraunces-bold text-base text-[#DAF1DE] mt-0.5">
            {warnings.length}{' '}
            {warnings.length === 1
              ? t.clinicalAlertSingular
              : t.clinicalAlertPlural}
          </Text>
        </View>
      </View>

      <View className="gap-2 pt-2 border-t border-[#8EB69B]/40">
        {warnings.map((warning) => (
          <View key={warning.id} className="gap-0.5">
            <Text className="font-grotesk-bold text-sm text-[#DAF1DE]">
              {warning.title}
            </Text>
            <Text className="font-garamond text-sm leading-5 text-[#DAF1DE]/85">
              {warning.description}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
};
