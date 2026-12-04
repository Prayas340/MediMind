import React, { useEffect, useRef, useState } from 'react';
import { Pressable, Text } from 'react-native';
import { useMediMind } from '../context/MediMindContext';
import { TRANSLATIONS } from '../i18n/translations';

interface RemoveMedicineButtonProps {
  medicineName: string;
  onConfirm: () => Promise<void> | void;
  fullWidth?: boolean;
}

/**
 * Cross-platform two-tap confirmation button for discontinuing a medication
 * across mobile and web without relying on platform-inconsistent alert dialogs.
 */
export const RemoveMedicineButton: React.FC<RemoveMedicineButtonProps> = ({
  medicineName,
  onConfirm,
  fullWidth = false,
}) => {
  const { voiceLanguage } = useMediMind();
  const t = TRANSLATIONS[voiceLanguage];
  const [isArmed, setIsArmed] = useState<boolean>(false);
  const [isRemoving, setIsRemoving] = useState<boolean>(false);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) {
        clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const handlePress = async () => {
    if (isRemoving) {
      return;
    }

    if (!isArmed) {
      setIsArmed(true);
      if (resetTimerRef.current) {
        clearTimeout(resetTimerRef.current);
      }
      resetTimerRef.current = setTimeout(() => {
        setIsArmed(false);
      }, 4000);
      return;
    }

    if (resetTimerRef.current) {
      clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }
    setIsRemoving(true);
    try {
      await onConfirm();
    } finally {
      setIsRemoving(false);
      setIsArmed(false);
    }
  };

  const label = isRemoving
    ? '...'
    : isArmed
      ? fullWidth
        ? t.tapAgainConfirmRemoval
        : t.confirm
      : fullWidth
        ? t.stopRemoveMedicine
        : t.remove;

  return (
    <Pressable
      onPress={() => void handlePress()}
      disabled={isRemoving}
      accessibilityRole="button"
      accessibilityLabel={`Remove ${medicineName}`}
      className={
        fullWidth
          ? `w-full rounded-xl py-3 px-4 border items-center justify-center ${
              isArmed
                ? 'bg-[#235347] border-[#235347]'
                : 'bg-[#DAF1DE] border-[#235347]'
            }`
          : `rounded-lg px-2.5 py-1 border items-center justify-center ${
              isArmed
                ? 'bg-[#235347] border-[#235347]'
                : 'bg-[#DAF1DE] border-[#8EB69B]'
            }`
      }
    >
      <Text
        className={`font-grotesk-bold ${
          fullWidth ? 'text-xs' : 'text-[11px]'
        } ${isArmed ? 'text-[#DAF1DE]' : 'text-[#235347]'}`}
      >
        {label}
      </Text>
    </Pressable>
  );
};
