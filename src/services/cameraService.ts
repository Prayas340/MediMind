import type { RefObject } from 'react';
import type { CameraView } from 'expo-camera';
import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import {
  OptimizedPrescriptionImage,
  ScanInputSource,
} from '../types/medical';

const OPTIMIZED_WIDTH = 1024;
const JPEG_COMPRESS_QUALITY = 0.75;

function stripDataUriPrefix(raw: string): string {
  const commaIndex = raw.indexOf(',');
  return commaIndex >= 0 ? raw.slice(commaIndex + 1) : raw;
}

/**
 * Optimizes any captured or gallery-picked prescription image using expo-image-manipulator
 * (1024px wide JPEG at 0.75 compression + base64 output) for fast mobile prescription analysis.
 */
export async function optimizePrescriptionImage(
  imageUri: string,
  source: ScanInputSource,
  fallbackBase64?: string
): Promise<OptimizedPrescriptionImage> {
  let manipulatedUri = imageUri;
  let manipulatedBase64 = '';
  let manipulatedWidth = OPTIMIZED_WIDTH;
  let manipulatedHeight = OPTIMIZED_WIDTH;

  try {
    const manipulated = await ImageManipulator.manipulateAsync(
      imageUri,
      [{ resize: { width: OPTIMIZED_WIDTH } }],
      {
        compress: JPEG_COMPRESS_QUALITY,
        format: ImageManipulator.SaveFormat.JPEG,
        base64: true,
      }
    );
    manipulatedUri = manipulated.uri;
    manipulatedBase64 = manipulated.base64
      ? stripDataUriPrefix(manipulated.base64)
      : '';
    manipulatedWidth = manipulated.width;
    manipulatedHeight = manipulated.height;
  } catch {
    // Fall back to base64 provided directly by the picker/camera when manipulator cannot decode on web.
  }

  const resolvedBase64 =
    manipulatedBase64 ||
    (fallbackBase64 ? stripDataUriPrefix(fallbackBase64) : '');

  if (!resolvedBase64) {
    throw new Error('Invalid prescription image. Unable to read image data.');
  }

  return {
    uri: manipulatedUri,
    base64: resolvedBase64,
    width: manipulatedWidth,
    height: manipulatedHeight,
    source,
  };
}

/**
 * Captures a high-resolution rear autofocus photo via expo-camera and optimizes it
 * through expo-image-manipulator.
 */
export async function captureAndOptimizePrescription(
  cameraRef: RefObject<CameraView | null>
): Promise<OptimizedPrescriptionImage | null> {
  if (!cameraRef.current) {
    return null;
  }

  const photo = await cameraRef.current.takePictureAsync({
    quality: 0.9,
    base64: false,
  });

  if (!photo?.uri) {
    return null;
  }

  return optimizePrescriptionImage(photo.uri, 'camera');
}

/**
 * Launches the system gallery picker via expo-image-picker and optimizes the selected
 * prescription photo through expo-image-manipulator.
 */
export async function pickAndOptimizePrescription(): Promise<OptimizedPrescriptionImage | null> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    throw new Error('Photo library permission is required to upload a prescription.');
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 1,
    base64: true,
  });

  if (result.canceled || result.assets.length === 0) {
    return null;
  }

  const asset = result.assets[0];
  return optimizePrescriptionImage(asset.uri, 'gallery', asset.base64 ?? undefined);
}
