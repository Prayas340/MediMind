import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { IconSlot } from '../components/IconSlot';
import { SafetyAlertBanner } from '../components/SafetyAlertBanner';
import { useMediMind } from '../context/MediMindContext';
import {
  TRANSLATIONS,
  translateMealTiming,
  translateTimeOfDay,
} from '../i18n/translations';
import {
  captureAndOptimizePrescription,
  pickAndOptimizePrescription,
} from '../services/cameraService';
import { formatInr, formatSavingsPercent } from '../utils/formatting';

const CAMERA_SHUTTER_ICON = require('../../assets/icons/camera-shutter.png');
const GALLERY_PICK_ICON = require('../../assets/icons/gallery-pick.png');
const CAMERA_VIEWFINDER_GIF = require('../../assets/icons/camera-viewfinder.gif');
const CAMERA_VIEWFINDER_BASE = require('../../assets/icons/camera-viewfinder-base.png');

export const ScanScreen: React.FC = () => {
  const {
    capturedImageUri,
    isScanning,
    scanStatusMessage,
    scanError,
    decodedDraft,
    safetyWarnings,
    voiceLanguage,
    handlePrescriptionScan,
    handleCommitDecodedPrescription,
    clearTransientScanState,
    openMedicineDetail,
    setActiveTab,
  } = useMediMind();
  const t = TRANSLATIONS[voiceLanguage];

  const [permission, requestPermission] = useCameraPermissions();
  const [isCameraReady, setIsCameraReady] = useState<boolean>(false);
  const cameraRef = useRef<CameraView | null>(null);
  const scanBeamAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (Platform.OS === 'web') {
      return;
    }

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scanBeamAnim, {
          toValue: 1,
          duration: 1100,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(scanBeamAnim, {
          toValue: 0,
          duration: 1100,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [scanBeamAnim]);

  const scanBeamTranslateY = scanBeamAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [8, 52],
  });

  const [pickerError, setPickerError] = useState<string | null>(null);

  const activeWarnings = decodedDraft?.safetyWarnings ?? safetyWarnings;
  const decodedMedicines = decodedDraft?.prescription.medicines ?? [];
  const decodedSlots = decodedDraft?.timetableSlots ?? [];

  const onCapturePhoto = async () => {
    setPickerError(null);
    if (capturedImageUri) {
      clearTransientScanState();
      return;
    }

    if (!permission?.granted) {
      const response = await requestPermission();
      if (!response.granted) {
        return;
      }
    }

    if (cameraRef.current && isCameraReady) {
      try {
        const optimized = await captureAndOptimizePrescription(cameraRef);
        if (optimized) {
          await handlePrescriptionScan(optimized);
        }
      } catch (err) {
        setPickerError(
          err instanceof Error ? err.message : 'Unable to capture photo.'
        );
      }
    }
  };

  const onUploadFromGallery = async () => {
    setPickerError(null);
    try {
      const optimized = await pickAndOptimizePrescription();
      if (optimized) {
        await handlePrescriptionScan(optimized);
      }
    } catch (err) {
      setPickerError(
        err instanceof Error ? err.message : 'Unable to upload prescription image.'
      );
    }
  };

  return (
    <ScrollView
      className="flex-1 bg-[#DAF1DE]"
      contentContainerClassName="px-5 pt-6 pb-10 gap-6"
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View className="gap-1 pb-4 border-b border-[#8EB69B]">
        <Text className="font-fraunces-bold text-3xl text-[#235347]">
          {t.decodePrescription}
        </Text>
        <Text className="font-grotesk text-sm text-[#235347]/80">
          {t.captureClearPhotoSub}
        </Text>
      </View>

      {/* 4:3 Camera Viewfinder / Captured Preview Frame */}
      <View className="gap-4">
        <View className="w-full aspect-[4/3] border-2 border-[#8EB69B] rounded-3xl bg-[#8EB69B]/15 overflow-hidden relative">
          {capturedImageUri ? (
            <View className="flex-1">
              <Image
                source={{ uri: capturedImageUri }}
                className="w-full h-full"
                resizeMode="cover"
              />
              <Pressable
                onPress={clearTransientScanState}
                accessibilityRole="button"
                className="absolute top-3 right-3 bg-[#235347] rounded-xl px-3 py-1.5"
              >
                <Text className="font-grotesk-bold text-xs text-[#DAF1DE]">
                  {t.retake}
                </Text>
              </Pressable>
            </View>
          ) : permission?.granted ? (
            <View className="flex-1">
              <CameraView
                ref={cameraRef}
                facing="back"
                style={{ flex: 1 }}
                onCameraReady={() => setIsCameraReady(true)}
              />
              {/* Minimalist Swiss framing guides */}
              <View
                pointerEvents="none"
                className="absolute inset-4 border border-[#DAF1DE]/60 rounded-2xl"
              />
            </View>
          ) : (
            <View className="flex-1 items-center justify-center p-6 gap-4">
              {/* ICON_SLOT: camera_viewfinder */}
              <View className="border border-[#8EB69B] rounded-xl overflow-hidden relative">
                <Image
                  source={
                    Platform.OS === 'web'
                      ? CAMERA_VIEWFINDER_GIF
                      : CAMERA_VIEWFINDER_BASE
                  }
                  style={{ width: 68, height: 62 }}
                  resizeMode="cover"
                  accessibilityLabel="Animated prescription scanner preview"
                />
                {Platform.OS !== 'web' ? (
                  <Animated.View
                    pointerEvents="none"
                    className="absolute left-1.5 right-1.5 h-0.5 rounded-full bg-[#DAF1DE]"
                    style={{
                      transform: [{ translateY: scanBeamTranslateY }],
                    }}
                  />
                ) : null}
              </View>
              <View className="gap-1 items-center">
                <Text className="font-fraunces text-lg text-[#235347] text-center">
                  {t.cameraPreviewReady}
                </Text>
                <Text className="font-garamond text-sm text-center leading-5 text-[#235347]/85">
                  {t.cameraPermissionBody}
                </Text>
              </View>
              <Pressable
                onPress={() => void requestPermission()}
                accessibilityRole="button"
                className="border border-[#235347] rounded-xl px-4 py-2 bg-[#DAF1DE]"
              >
                <Text className="font-grotesk-bold text-xs text-[#235347]">
                  {t.enableCamera}
                </Text>
              </Pressable>
            </View>
          )}
        </View>

        {/* Primary Capture & Gallery Controls */}
        <View className="gap-3">
          <Pressable
            onPress={() => void onCapturePhoto()}
            disabled={isScanning}
            accessibilityRole="button"
            className="w-full bg-[#235347] rounded-xl py-3.5 px-4 flex-row items-center justify-center gap-3"
          >
            {/* ICON_SLOT: camera_shutter */}
            <Image
              source={CAMERA_SHUTTER_ICON}
              style={{ width: 22, height: 22 }}
              resizeMode="contain"
              accessibilityLabel="Capture photo icon"
            />
            <Text className="font-grotesk-bold text-sm text-[#DAF1DE]">
              {capturedImageUri ? t.captureAnotherPhoto : t.capturePhoto}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => void onUploadFromGallery()}
            disabled={isScanning}
            accessibilityRole="button"
            className="w-full border border-[#235347] rounded-xl py-3.5 px-4 flex-row items-center justify-center gap-3 bg-[#DAF1DE]"
          >
            {/* ICON_SLOT: gallery_pick */}
            <Image
              source={GALLERY_PICK_ICON}
              style={{ width: 22, height: 22 }}
              resizeMode="contain"
              accessibilityLabel="Upload from gallery icon"
            />
            <Text className="font-grotesk-bold text-sm text-[#235347]">
              {t.uploadFromGallery}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Processing Indicator */}
      {isScanning ? (
        <View className="border border-[#8EB69B] rounded-2xl p-4 bg-[#8EB69B]/15 flex-row items-center gap-3">
          {/* ICON_SLOT: scan_processing */}
          <IconSlot name="scan_processing" size="md" />
          <Text className="font-garamond text-base text-[#235347] flex-1">
            {t.analyzingRx}
          </Text>
        </View>
      ) : null}

      {/* Prescription Status & Invalid Image Notice */}
      {!isScanning && (pickerError || scanError || scanStatusMessage) ? (
        <View
          className={`border rounded-2xl p-4 gap-1 ${
            (pickerError || scanError) &&
            /invalid/i.test(pickerError || scanError || '')
              ? 'border-[#235347] bg-[#235347]'
              : 'border-[#8EB69B] bg-[#8EB69B]/20'
          }`}
        >
          <Text
            className={`font-grotesk-bold text-xs uppercase tracking-wider ${
              (pickerError || scanError) &&
              /invalid/i.test(pickerError || scanError || '')
                ? 'text-[#DAF1DE]'
                : 'text-[#235347]'
            }`}
          >
            {(pickerError || scanError) &&
            /invalid/i.test(pickerError || scanError || '')
              ? t.invalidPrescriptionTitle
              : pickerError || scanError
                ? t.scanStatusTitle
                : t.addedToRoutineTitle}
          </Text>
          <Text
            className={`font-garamond text-sm leading-5 ${
              (pickerError || scanError) &&
              /invalid/i.test(pickerError || scanError || '')
                ? 'text-[#DAF1DE]'
                : 'text-[#235347]'
            }`}
          >
            {pickerError ?? scanError ?? scanStatusMessage}
          </Text>
        </View>
      ) : null}

      {/* Safety & Interaction Alert Banner */}
      <SafetyAlertBanner warnings={activeWarnings} />

      {/* Decoded Medicine Output Cards */}
      {decodedMedicines.length > 0 ? (
        <View className="gap-4">
          <View className="flex-row items-baseline justify-between">
            <Text className="font-fraunces text-xl text-[#235347]">
              {t.decodedMedicinesTitle}
            </Text>
            <Text className="font-grotesk-medium text-xs text-[#235347]/75">
              {decodedMedicines.length} {t.itemsExtracted}
            </Text>
          </View>

          <View className="gap-3">
            {decodedMedicines.map((item) => {
              const medSlots = decodedSlots.filter(
                (slot) => slot.medicineId === item.id
              );
              return (
                <View
                  key={item.id}
                  className="border border-[#8EB69B] rounded-2xl p-4 bg-[#DAF1DE] gap-2.5"
                >
                  <View className="flex-row items-start justify-between gap-3">
                    <View className="flex-1 gap-0.5">
                      <Text className="font-grotesk-bold text-base text-[#235347]">
                        {item.brandName}
                      </Text>
                      <Text className="font-grotesk-medium text-xs text-[#235347]/80">
                        {item.genericSalt}
                        {item.strengthMg ? ` • ${item.strengthMg}` : ''}
                      </Text>
                    </View>

                    <View className="bg-[#8EB69B]/30 rounded-full px-2.5 py-1">
                      <Text className="font-grotesk-bold text-xs text-[#235347]">
                        {item.dosagePattern}
                      </Text>
                    </View>
                  </View>

                  <View className="flex-row flex-wrap items-center gap-3">
                    <Text className="font-grotesk-medium text-xs text-[#235347]/75">
                      {t.durationLabel}:{' '}
                      {item.durationDays !== null
                        ? `${item.durationDays} ${t.days}`
                        : t.asDirected}
                    </Text>
                    <Text className="font-grotesk-medium text-xs text-[#235347]/75">
                      • {translateMealTiming(item.mealTiming, voiceLanguage)}
                    </Text>
                  </View>

                  {medSlots.length > 0 ? (
                    <View className="flex-row flex-wrap gap-1.5">
                      {medSlots.map((slot) => (
                        <View
                          key={slot.id}
                          className="border border-[#8EB69B] rounded-lg px-2 py-0.5 bg-[#8EB69B]/15"
                        >
                          <Text className="font-grotesk-medium text-xs text-[#235347]">
                            {translateTimeOfDay(slot.timeOfDay, voiceLanguage)}{' '}
                            {slot.scheduledTime}
                          </Text>
                        </View>
                      ))}
                    </View>
                  ) : null}

                  <Text className="font-garamond text-sm leading-5 text-[#235347]/90 pt-1 border-t border-[#8EB69B]/50">
                    {item.plainLanguagePurpose}
                  </Text>

                  {item.genericAlternative ? (
                    <View className="border border-[#8EB69B] rounded-xl p-3 bg-[#8EB69B]/15 gap-1.5">
                      <View className="flex-row items-center justify-between gap-2">
                        <View className="flex-1 gap-0.5">
                          <Text className="font-grotesk-bold text-xs text-[#235347]">
                            {item.genericAlternative.isJanAushadhi
                              ? t.janAushadhiMatch
                              : t.genericSaltMatch}
                            {item.genericAlternative.pmbjpCode
                              ? ` • Code ${item.genericAlternative.pmbjpCode}`
                              : ''}
                          </Text>
                          <Text className="font-grotesk-medium text-xs text-[#235347]/85">
                            {item.genericAlternative.genericName}
                          </Text>
                        </View>
                        <View className="bg-[#235347] rounded-full px-2.5 py-1">
                          <Text className="font-grotesk-bold text-xs text-[#DAF1DE]">
                            {formatSavingsPercent(
                              item.genericAlternative.savingsPercent,
                              item.brandMrpInr,
                              item.genericAlternative.genericPriceInr
                            )}
                          </Text>
                        </View>
                      </View>
                      <Text className="font-grotesk-medium text-xs text-[#235347]/80">
                        {t.brandLabel}: {formatInr(item.brandMrpInr)} •{' '}
                        {t.genericLabel}:{' '}
                        {formatInr(item.genericAlternative.genericPriceInr)}
                      </Text>
                    </View>
                  ) : null}

                  <Pressable
                    onPress={() =>
                      openMedicineDetail({ kind: 'scanned', medicine: item })
                    }
                    accessibilityRole="button"
                    className="border border-[#235347] rounded-xl py-2.5 px-3 flex-row items-center justify-between bg-[#DAF1DE]"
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

          <View className="gap-2.5">
            <Pressable
              onPress={() => void handleCommitDecodedPrescription()}
              accessibilityRole="button"
              className="w-full bg-[#235347] rounded-xl py-4 px-5 flex-row items-center justify-center gap-3"
            >
              {/* ICON_SLOT: commit_timetable */}
              <IconSlot name="commit_timetable" size="sm" inverted />
              <Text className="font-grotesk-bold text-sm text-[#DAF1DE]">
                {t.openTodaysTimetable}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setActiveTab('Generics')}
              accessibilityRole="button"
              className="w-full border border-[#235347] rounded-xl py-3.5 px-5 flex-row items-center justify-center gap-3 bg-[#DAF1DE]"
            >
              {/* ICON_SLOT: verified_salt */}
              <IconSlot name="verified_salt" size="sm" />
              <Text className="font-grotesk-bold text-sm text-[#235347]">
                {t.compareGenericsBtn}
              </Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </ScrollView>
  );
};
