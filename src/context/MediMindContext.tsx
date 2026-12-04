import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Platform } from 'react-native';
import * as Linking from 'expo-linking';
import * as Notifications from 'expo-notifications';
import * as Speech from 'expo-speech';
import type { User } from 'firebase/auth';
import { VOICE_LANGUAGE_OPTIONS } from '../theme/colors';
import {
  DecodedPrescriptionResult,
  MedicineItem,
  MedicineModalTarget,
  NearbyMedicalShop,
  NearbyShopsStatus,
  OptimizedPrescriptionImage,
  Prescription,
  SafetyWarning,
  ScanRequestPayload,
  TabKey,
  TimetableSlot,
  UserCoordinates,
  VoiceLanguage,
} from '../types/medical';
import { optimizePrescriptionImage } from '../services/cameraService';
import { signOutMediMind } from '../services/firebaseConfig';
import {
  clearUserFirestoreData,
  isFirestoreAvailable,
  removeMedicineFromFirestore,
  savePrescriptionAndTimetableToFirestore,
  subscribeUserPrescriptions,
  subscribeUserTimetable,
  updateTimetableSlotInFirestore,
} from '../services/firestoreService';
import { decodePrescriptionWithGemini } from '../services/geminiService';
import {
  findNearestMedicalShops,
  requestUserCoordinates,
} from '../services/locationPharmacyService';
import {
  cancelAllMediMindNotifications,
  cancelAllSlotNotifications,
  cancelSlotFollowUp,
  ensureNotificationSetup,
  isSlotCourseExpired,
  NOTIFICATION_ACTION_MARK_TAKEN,
  NOTIFICATION_ACTION_SNOOZE_10_MIN,
  registerForegroundNotificationHandler,
  scheduleDoseSlotAlarms,
  scheduleFollowUpRebuzz,
  triggerTestAlarmBuzz,
} from '../services/notificationService';
import {
  clearMediMindState,
  getLocalDateKey,
  INITIAL_MEDIMIND_STATE,
  loadMediMindState,
  saveMediMindState,
} from '../services/storage';
import { buildCaregiverSummaryMessage } from '../utils/formatting';

export interface MediMindContextValue {
  user: User;
  activeTab: TabKey;
  setActiveTab: React.Dispatch<React.SetStateAction<TabKey>>;

  // Core zero-mock-data domain state arrays (all initialize empty [])
  prescriptions: Prescription[];
  setPrescriptions: React.Dispatch<React.SetStateAction<Prescription[]>>;
  medicines: MedicineItem[];
  setMedicines: React.Dispatch<React.SetStateAction<MedicineItem[]>>;
  timetableSlots: TimetableSlot[];
  setTimetableSlots: React.Dispatch<React.SetStateAction<TimetableSlot[]>>;
  safetyWarnings: SafetyWarning[];
  setSafetyWarnings: React.Dispatch<React.SetStateAction<SafetyWarning[]>>;

  // Scan workflow state
  capturedImageUri: string | null;
  setCapturedImageUri: React.Dispatch<React.SetStateAction<string | null>>;
  isScanning: boolean;
  scanStatusMessage: string | null;
  scanError: string | null;
  decodedDraft: DecodedPrescriptionResult | null;
  setDecodedDraft: React.Dispatch<
    React.SetStateAction<DecodedPrescriptionResult | null>
  >;

  // Medicine detail sheet modal target
  selectedMedicineTarget: MedicineModalTarget | null;
  openMedicineDetail: (target: MedicineModalTarget) => void;
  closeMedicineDetail: () => void;

  // Settings, sync & playback state
  voiceLanguage: VoiceLanguage;
  setVoiceLanguage: (language: VoiceLanguage) => Promise<void>;
  geminiApiKey: string;
  setGeminiApiKey: (key: string) => Promise<void>;
  speakingSlotId: string | null;
  caregiverFeedback: string | null;
  alarmFeedback: string | null;
  isHydrated: boolean;
  isCloudSynced: boolean;

  // Device location & nearby pharmacy lookup
  userCoordinates: UserCoordinates | null;
  userLocalityLabel: string | null;
  nearbyShops: NearbyMedicalShop[];
  nearbyShopsStatus: NearbyShopsStatus;
  nearbyShopsError: string | null;
  handleFindNearbyMedicalShops: () => Promise<void>;

  // Required async action handlers
  handlePrescriptionScan: (
    payload: OptimizedPrescriptionImage | ScanRequestPayload
  ) => Promise<void>;
  handleCommitDecodedPrescription: () => Promise<void>;
  handleToggleDose: (slotId: string) => Promise<void>;
  handleRemoveMedicine: (
    medicineId: string,
    fallbackSlotId?: string
  ) => Promise<void>;
  handlePlayVoiceInstruction: (slot: TimetableSlot) => Promise<void>;
  handleShareCaregiverSummary: () => Promise<void>;
  handleTestAlarmBuzz: () => Promise<void>;
  handleClearAllData: () => Promise<void>;
  handleSignOut: () => Promise<void>;
  clearTransientScanState: () => void;
}

const MediMindContext = createContext<MediMindContextValue | null>(null);

registerForegroundNotificationHandler();

function isOptimizedImage(
  payload: OptimizedPrescriptionImage | ScanRequestPayload
): payload is OptimizedPrescriptionImage {
  return (
    'base64' in payload &&
    typeof payload.base64 === 'string' &&
    'width' in payload
  );
}

export const MediMindProvider: React.FC<{
  user: User;
  children: React.ReactNode;
}> = ({ user, children }) => {
  const userId = user.uid;
  const [activeTab, setActiveTab] = useState<TabKey>('Today');

  // Strict fresh-install empty state arrays
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [medicines, setMedicines] = useState<MedicineItem[]>([]);
  const [timetableSlots, setTimetableSlots] = useState<TimetableSlot[]>([]);
  const [safetyWarnings, setSafetyWarnings] = useState<SafetyWarning[]>([]);

  // Scan & UI states
  const [capturedImageUri, setCapturedImageUri] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [scanStatusMessage, setScanStatusMessage] = useState<string | null>(
    null
  );
  const [scanError, setScanError] = useState<string | null>(null);
  const [decodedDraft, setDecodedDraft] =
    useState<DecodedPrescriptionResult | null>(null);
  const [selectedMedicineTarget, setSelectedMedicineTarget] =
    useState<MedicineModalTarget | null>(null);

  // Language, API key, TTS, sync & persistence hydration
  const [voiceLanguage, setVoiceLanguageState] = useState<VoiceLanguage>('en');
  const [geminiApiKey, setGeminiApiKeyState] = useState<string>('');
  const [speakingSlotId, setSpeakingSlotId] = useState<string | null>(null);
  const [caregiverFeedback, setCaregiverFeedback] = useState<string | null>(
    null
  );
  const [alarmFeedback, setAlarmFeedback] = useState<string | null>(null);
  const [isHydrated, setIsHydrated] = useState<boolean>(false);
  const [isCloudSynced, setIsCloudSynced] = useState<boolean>(false);
  const [userCoordinates, setUserCoordinates] =
    useState<UserCoordinates | null>(null);
  const [userLocalityLabel, setUserLocalityLabel] = useState<string | null>(
    null
  );
  const [nearbyShops, setNearbyShops] = useState<NearbyMedicalShop[]>([]);
  const [nearbyShopsStatus, setNearbyShopsStatus] =
    useState<NearbyShopsStatus>('idle');
  const [nearbyShopsError, setNearbyShopsError] = useState<string | null>(null);

  const slotsRef = useRef<TimetableSlot[]>([]);
  const prescriptionsRef = useRef<Prescription[]>([]);
  const medicinesRef = useRef<MedicineItem[]>([]);
  const warningsRef = useRef<SafetyWarning[]>([]);
  const committedPrescriptionIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    slotsRef.current = timetableSlots;
  }, [timetableSlots]);
  useEffect(() => {
    prescriptionsRef.current = prescriptions;
  }, [prescriptions]);
  useEffect(() => {
    medicinesRef.current = medicines;
  }, [medicines]);
  useEffect(() => {
    warningsRef.current = safetyWarnings;
  }, [safetyWarnings]);

  const persistSnapshot = useCallback(
    async (next: {
      prescriptions?: Prescription[];
      medicines?: MedicineItem[];
      timetableSlots?: TimetableSlot[];
      safetyWarnings?: SafetyWarning[];
      voiceLanguage?: VoiceLanguage;
      geminiApiKey?: string;
    }) => {
      await saveMediMindState(userId, {
        prescriptions: next.prescriptions ?? prescriptions,
        medicines: next.medicines ?? medicines,
        timetableSlots: next.timetableSlots ?? timetableSlots,
        safetyWarnings: next.safetyWarnings ?? safetyWarnings,
        voiceLanguage: next.voiceLanguage ?? voiceLanguage,
        geminiApiKey: next.geminiApiKey ?? geminiApiKey,
        lastUpdatedAt: new Date().toISOString(),
      });
    },
    [
      geminiApiKey,
      medicines,
      prescriptions,
      safetyWarnings,
      timetableSlots,
      userId,
      voiceLanguage,
    ]
  );

  // Hydrate UID-scoped AsyncStorage cache and subscribe to real-time Cloud Firestore snapshots
  useEffect(() => {
    let isMounted = true;
    setIsHydrated(false);
    setIsCloudSynced(false);
    setPrescriptions(INITIAL_MEDIMIND_STATE.prescriptions);
    setMedicines(INITIAL_MEDIMIND_STATE.medicines);
    setTimetableSlots(INITIAL_MEDIMIND_STATE.timetableSlots);
    setSafetyWarnings(INITIAL_MEDIMIND_STATE.safetyWarnings);
    setVoiceLanguageState(INITIAL_MEDIMIND_STATE.voiceLanguage);
    setGeminiApiKeyState(INITIAL_MEDIMIND_STATE.geminiApiKey);
    setCapturedImageUri(null);
    setDecodedDraft(null);
    setScanError(null);
    setScanStatusMessage(null);
    setCaregiverFeedback(null);
    setAlarmFeedback(null);
    setSelectedMedicineTarget(null);

    (async () => {
      const persisted = await loadMediMindState(userId);
      if (!isMounted) {
        return;
      }

      const activeSlots: TimetableSlot[] = [];
      for (const slot of persisted.timetableSlots) {
        if (isSlotCourseExpired(slot)) {
          await cancelAllSlotNotifications(slot);
        } else {
          activeSlots.push(slot);
        }
      }

      setPrescriptions(persisted.prescriptions);
      setMedicines(persisted.medicines);
      setTimetableSlots(activeSlots);
      setSafetyWarnings(persisted.safetyWarnings);
      setVoiceLanguageState(persisted.voiceLanguage);
      setGeminiApiKeyState(persisted.geminiApiKey);
      setIsHydrated(true);

      if (activeSlots.length > 0 && Platform.OS !== 'web') {
        void ensureNotificationSetup();
      }
    })();

    let unsubscribeRx: () => void = () => {};
    let unsubscribeTimetable: () => void = () => {};

    if (isFirestoreAvailable()) {
      unsubscribeRx = subscribeUserPrescriptions(
        userId,
        (cloudPrescriptions) => {
          if (!isMounted) {
            return;
          }
          const cloudMedicines = cloudPrescriptions.flatMap(
            (rx) => rx.medicines ?? []
          );
          const cloudWarnings = cloudPrescriptions.flatMap(
            (rx) => rx.safetyWarnings ?? []
          );
          setPrescriptions(cloudPrescriptions);
          setMedicines(cloudMedicines);
          setSafetyWarnings(cloudWarnings);
          setIsCloudSynced(true);
        },
        () => {
          if (isMounted) {
            setIsCloudSynced(false);
          }
        }
      );

      unsubscribeTimetable = subscribeUserTimetable(
        userId,
        (cloudSlots) => {
          if (!isMounted) {
            return;
          }
          const activeCloudSlots = cloudSlots.filter(
            (slot) => !isSlotCourseExpired(slot)
          );
          setTimetableSlots(activeCloudSlots);
          setIsCloudSynced(true);
          if (activeCloudSlots.length > 0 && Platform.OS !== 'web') {
            void ensureNotificationSetup();
          }
        },
        () => {
          if (isMounted) {
            setIsCloudSynced(false);
          }
        }
      );
    }

    return () => {
      isMounted = false;
      unsubscribeRx();
      unsubscribeTimetable();
      void Speech.stop();
    };
  }, [userId]);

  const markSlotCompletedFromAction = useCallback(
    async (slotId: string) => {
      const todayKey = getLocalDateKey(new Date());
      const targetSlot = slotsRef.current.find((s) => s.id === slotId);
      if (!targetSlot) {
        return;
      }

      await cancelSlotFollowUp(targetSlot);
      const completedAt = new Date().toISOString();

      const updatedSlots = slotsRef.current.map((slot) => {
        if (slot.id !== slotId) {
          return slot;
        }
        return {
          ...slot,
          isCompleted: true,
          completedAt,
          lastCompletedDate: todayKey,
          followUpNotificationId: null,
        };
      });

      setTimetableSlots(updatedSlots);
      await persistSnapshot({ timetableSlots: updatedSlots });

      try {
        await updateTimetableSlotInFirestore(userId, slotId, {
          isCompleted: true,
          completedAt,
          lastCompletedDate: todayKey,
          followUpNotificationId: null,
        });
      } catch {
        // Offline cache already persisted; Firestore sync resumes when online.
      }
    },
    [persistSnapshot, userId]
  );

  const scheduleRebuzzForSlot = useCallback(
    async (slotId: string) => {
      const targetSlot = slotsRef.current.find((s) => s.id === slotId);
      if (!targetSlot || targetSlot.isCompleted) {
        return;
      }

      const followUpId = await scheduleFollowUpRebuzz(targetSlot, 600);
      if (!followUpId) {
        return;
      }

      const updatedSlots = slotsRef.current.map((slot) =>
        slot.id === slotId
          ? { ...slot, followUpNotificationId: followUpId }
          : slot
      );
      setTimetableSlots(updatedSlots);
      await persistSnapshot({ timetableSlots: updatedSlots });

      try {
        await updateTimetableSlotInFirestore(userId, slotId, {
          followUpNotificationId: followUpId,
        });
      } catch {
        // Ignore offline Firestore sync errors.
      }
    },
    [persistSnapshot, userId]
  );

  // Listen to incoming dose notifications and action button taps (MARK_TAKEN / SNOOZE_10_MIN)
  useEffect(() => {
    if (Platform.OS === 'web') {
      return;
    }

    const handleResponse = (response: Notifications.NotificationResponse) => {
      const data = response.notification.request.content.data as
        | { slotId?: unknown }
        | undefined;
      const slotId = typeof data?.slotId === 'string' ? data.slotId : null;
      if (!slotId || slotId === 'test_alarm_buzz') {
        return;
      }

      if (response.actionIdentifier === NOTIFICATION_ACTION_MARK_TAKEN) {
        void markSlotCompletedFromAction(slotId);
        return;
      }

      if (response.actionIdentifier === NOTIFICATION_ACTION_SNOOZE_10_MIN) {
        void scheduleRebuzzForSlot(slotId);
        return;
      }

      setActiveTab('Today');
    };

    const receivedSub = Notifications.addNotificationReceivedListener(
      (notification) => {
        const data = notification.request.content.data as
          | { slotId?: unknown; isFollowUp?: unknown }
          | undefined;
        const slotId = typeof data?.slotId === 'string' ? data.slotId : null;
        if (slotId && slotId !== 'test_alarm_buzz' && !data?.isFollowUp) {
          void scheduleRebuzzForSlot(slotId);
        }
      }
    );

    const responseSub =
      Notifications.addNotificationResponseReceivedListener(handleResponse);

    void Notifications.getLastNotificationResponseAsync().then((lastResponse) => {
      if (lastResponse) {
        handleResponse(lastResponse);
      }
    });

    return () => {
      receivedSub.remove();
      responseSub.remove();
    };
  }, [markSlotCompletedFromAction, scheduleRebuzzForSlot]);

  const commitDecodedResult = useCallback(
    async (decoded: DecodedPrescriptionResult) => {
      if (committedPrescriptionIdsRef.current.has(decoded.prescription.id)) {
        return decoded.timetableSlots.length;
      }
      committedPrescriptionIdsRef.current.add(decoded.prescription.id);

      const scheduledSlots: TimetableSlot[] = [];
      for (const slot of decoded.timetableSlots) {
        const { notificationId, followUpNotificationId } =
          await scheduleDoseSlotAlarms(slot);
        scheduledSlots.push({
          ...slot,
          notificationId,
          followUpNotificationId,
        });
      }

      const nextPrescriptions = [
        decoded.prescription,
        ...prescriptionsRef.current,
      ];
      const nextMedicines = [
        ...decoded.prescription.medicines,
        ...medicinesRef.current,
      ];
      const nextSlots = [...slotsRef.current, ...scheduledSlots];
      const nextWarnings = [
        ...decoded.safetyWarnings,
        ...warningsRef.current,
      ];

      prescriptionsRef.current = nextPrescriptions;
      medicinesRef.current = nextMedicines;
      slotsRef.current = nextSlots;
      warningsRef.current = nextWarnings;

      setPrescriptions(nextPrescriptions);
      setMedicines(nextMedicines);
      setTimetableSlots(nextSlots);
      setSafetyWarnings(nextWarnings);

      await persistSnapshot({
        prescriptions: nextPrescriptions,
        medicines: nextMedicines,
        timetableSlots: nextSlots,
        safetyWarnings: nextWarnings,
      });

      try {
        await savePrescriptionAndTimetableToFirestore(
          userId,
          decoded.prescription,
          scheduledSlots
        );
        setIsCloudSynced(true);
      } catch {
        // Saved locally in AsyncStorage; Cloud Firestore sync will retry on reconnect.
      }

      return scheduledSlots.length;
    },
    [persistSnapshot, userId]
  );

  /**
   * Optimizes the prescription image (1024px JPEG, 0.75 compression) via cameraService,
   * validates & decodes medicines, times, and Jan Aushadhi cheap generic alternatives,
   * and immediately commits valid prescriptions into Today’s Timetable, Generics, and Firestore.
   */
  const handlePrescriptionScan = useCallback(
    async (payload: OptimizedPrescriptionImage | ScanRequestPayload) => {
      const previewUri = isOptimizedImage(payload)
        ? payload.uri
        : payload.imageUri;
      setCapturedImageUri(previewUri);
      setIsScanning(true);
      setScanError(null);
      setScanStatusMessage(null);
      setDecodedDraft(null);

      try {
        const optimized = isOptimizedImage(payload)
          ? payload
          : await optimizePrescriptionImage(
              payload.imageUri,
              payload.source,
              payload.base64Image
            );

        setCapturedImageUri(optimized.uri);

        const decoded = await decodePrescriptionWithGemini(
          optimized,
          geminiApiKey
        );
        const committedSlotsCount = await commitDecodedResult(decoded);
        setDecodedDraft(decoded);
        setScanStatusMessage(
          `Decoded ${decoded.prescription.medicines.length} medicines and added ${committedSlotsCount} daily dose times to Today’s Timetable & Generic Alternatives.`
        );
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : 'Invalid prescription. Unable to analyze image right now.';
        setScanError(message);
      } finally {
        setIsScanning(false);
      }
    },
    [commitDecodedResult, geminiApiKey]
  );

  /**
   * Ensures the decoded prescription is saved and navigates straight to Today’s Timetable.
   */
  const handleCommitDecodedPrescription = useCallback(async () => {
    if (decodedDraft) {
      await commitDecodedResult(decodedDraft);
      setDecodedDraft(null);
      setCapturedImageUri(null);
      setScanStatusMessage(null);
    }
    setActiveTab('Today');
  }, [commitDecodedResult, decodedDraft]);

  /**
   * Toggles dose completion state for a timetable row, cancels any pending
   * missed-dose follow-up buzz when ticked, and syncs to Firestore & AsyncStorage.
   */
  const handleToggleDose = useCallback(
    async (slotId: string) => {
      const todayKey = getLocalDateKey(new Date());
      const targetSlot = timetableSlots.find((s) => s.id === slotId);
      const nextCompleted = targetSlot ? !targetSlot.isCompleted : false;

      if (targetSlot && nextCompleted) {
        await cancelSlotFollowUp(targetSlot);
      }

      const completedAt = nextCompleted ? new Date().toISOString() : null;
      const lastCompletedDate = nextCompleted ? todayKey : null;
      const nextFollowUpId = nextCompleted
        ? null
        : targetSlot?.followUpNotificationId ?? null;

      const updatedSlots = timetableSlots.map((slot) => {
        if (slot.id !== slotId) {
          return slot;
        }
        return {
          ...slot,
          isCompleted: nextCompleted,
          completedAt,
          lastCompletedDate,
          followUpNotificationId: nextFollowUpId,
        };
      });

      setTimetableSlots(updatedSlots);
      await persistSnapshot({ timetableSlots: updatedSlots });

      try {
        await updateTimetableSlotInFirestore(userId, slotId, {
          isCompleted: nextCompleted,
          completedAt,
          lastCompletedDate,
          followUpNotificationId: nextFollowUpId,
        });
      } catch {
        // Ignore offline Firestore error; local state is already updated.
      }
    },
    [persistSnapshot, timetableSlots, userId]
  );

  /**
   * Discontinues and removes a medicine from Today's Timetable, Generics,
   * scheduled dose alarms, AsyncStorage, and Cloud Firestore.
   */
  const handleRemoveMedicine = useCallback(
    async (medicineId: string, fallbackSlotId?: string) => {
      const slotsToRemove = slotsRef.current.filter(
        (slot) =>
          slot.medicineId === medicineId ||
          (fallbackSlotId ? slot.id === fallbackSlotId : false)
      );
      const removedSlotIds = slotsToRemove.map((s) => s.id);
      const removedSlotIdSet = new Set(removedSlotIds);

      if (speakingSlotId && removedSlotIdSet.has(speakingSlotId)) {
        await Speech.stop();
        setSpeakingSlotId(null);
      }

      for (const slot of slotsToRemove) {
        await cancelAllSlotNotifications(slot);
      }

      const targetMedicine = medicinesRef.current.find((m) => m.id === medicineId);
      const targetRxId =
        targetMedicine?.prescriptionId ?? slotsToRemove[0]?.prescriptionId;

      const affectedRx =
        prescriptionsRef.current.find(
          (rx) =>
            rx.id === targetRxId || rx.medicines.some((m) => m.id === medicineId)
        ) ?? null;

      let updatedRx: Prescription | null = null;
      let shouldDeleteRx = false;
      let nextPrescriptions = prescriptionsRef.current;

      if (affectedRx) {
        const remainingMeds = affectedRx.medicines.filter(
          (m) => m.id !== medicineId
        );
        const remainingMedIds = new Set(remainingMeds.map((m) => m.id));
        const remainingWarnings = (affectedRx.safetyWarnings ?? []).filter(
          (w) =>
            w.relatedMedicineIds.length === 0 ||
            w.relatedMedicineIds.some((id) => remainingMedIds.has(id))
        );
        updatedRx = {
          ...affectedRx,
          medicines: remainingMeds,
          safetyWarnings: remainingWarnings,
        };
        shouldDeleteRx = remainingMeds.length === 0;
        nextPrescriptions = shouldDeleteRx
          ? prescriptionsRef.current.filter((rx) => rx.id !== affectedRx.id)
          : prescriptionsRef.current.map((rx) =>
              rx.id === affectedRx.id ? updatedRx! : rx
            );
      }

      const nextMedicines = medicinesRef.current.filter(
        (m) => m.id !== medicineId
      );
      const nextSlots = slotsRef.current.filter(
        (s) => !removedSlotIdSet.has(s.id)
      );
      const nextWarnings = nextPrescriptions.flatMap(
        (rx) => rx.safetyWarnings ?? []
      );

      prescriptionsRef.current = nextPrescriptions;
      medicinesRef.current = nextMedicines;
      slotsRef.current = nextSlots;
      warningsRef.current = nextWarnings;

      setPrescriptions(nextPrescriptions);
      setMedicines(nextMedicines);
      setTimetableSlots(nextSlots);
      setSafetyWarnings(nextWarnings);
      setSelectedMedicineTarget((prev) =>
        prev?.kind === 'scanned' && prev.medicine.id === medicineId ? null : prev
      );

      await persistSnapshot({
        prescriptions: nextPrescriptions,
        medicines: nextMedicines,
        timetableSlots: nextSlots,
        safetyWarnings: nextWarnings,
      });

      try {
        await removeMedicineFromFirestore(
          userId,
          removedSlotIds,
          updatedRx,
          shouldDeleteRx
        );
        setIsCloudSynced(true);
      } catch {
        // Removed cleanly in AsyncStorage; Cloud Firestore sync will converge on reconnect.
      }
    },
    [persistSnapshot, speakingSlotId, userId]
  );

  /**
   * Triggers vernacular TTS readout via expo-speech for the selected timetable slot.
   */
  const handlePlayVoiceInstruction = useCallback(
    async (slot: TimetableSlot) => {
      if (speakingSlotId === slot.id) {
        await Speech.stop();
        setSpeakingSlotId(null);
        return;
      }

      await Speech.stop();

      const matchedMedicine = medicines.find(
        (item) => item.id === slot.medicineId
      );
      const localizedText =
        matchedMedicine?.voiceInstructions?.[voiceLanguage] ??
        slot.voiceInstructionText ??
        `${slot.medicineName}. Dosage pattern ${slot.dosagePattern}. Take ${slot.mealTiming} at ${slot.scheduledTime}.`;

      const languageMeta = VOICE_LANGUAGE_OPTIONS.find(
        (option) => option.code === voiceLanguage
      );

      setSpeakingSlotId(slot.id);
      Speech.speak(localizedText, {
        language: languageMeta?.speechLocale ?? 'en-IN',
        rate: 0.92,
        onDone: () => setSpeakingSlotId(null),
        onStopped: () => setSpeakingSlotId(null),
        onError: () => setSpeakingSlotId(null),
      });
    },
    [medicines, speakingSlotId, voiceLanguage]
  );

  /**
   * Formats today's adherence timetable summary and opens WhatsApp via expo-linking.
   */
  const handleShareCaregiverSummary = useCallback(async () => {
    const summaryText = buildCaregiverSummaryMessage(timetableSlots, new Date());
    const encoded = encodeURIComponent(summaryText);
    const nativeUrl = `whatsapp://send?text=${encoded}`;
    const webFallbackUrl = `https://wa.me/?text=${encoded}`;

    try {
      const canOpenNative = await Linking.canOpenURL(nativeUrl);
      if (canOpenNative) {
        await Linking.openURL(nativeUrl);
        setCaregiverFeedback('Opened WhatsApp with today’s caregiver summary.');
        return;
      }

      const canOpenFallback = await Linking.canOpenURL(webFallbackUrl);
      if (canOpenFallback) {
        await Linking.openURL(webFallbackUrl);
        setCaregiverFeedback('Opened WhatsApp share link.');
        return;
      }

      setCaregiverFeedback(
        'WhatsApp is not installed on this device. Summary prepared from active timetable.'
      );
    } catch {
      setCaregiverFeedback('Unable to launch WhatsApp share sheet right now.');
    }
  }, [timetableSlots]);

  const handleTestAlarmBuzz = useCallback(async () => {
    if (Platform.OS === 'web') {
      setAlarmFeedback(
        'Android buzzing alarms require an Android device or Expo dev build.'
      );
      return;
    }

    const scheduled = await triggerTestAlarmBuzz();
    setAlarmFeedback(
      scheduled
        ? 'Test alarm buzz scheduled for 2 seconds on channel medimind-dose-alarms.'
        : 'Enable notification permissions on your Android device to test alarm buzz.'
    );
  }, []);

  const setVoiceLanguage = useCallback(
    async (language: VoiceLanguage) => {
      setVoiceLanguageState(language);
      await persistSnapshot({ voiceLanguage: language });
    },
    [persistSnapshot]
  );

  const setGeminiApiKey = useCallback(
    async (key: string) => {
      const cleaned = key.trim();
      setGeminiApiKeyState(cleaned);
      await persistSnapshot({ geminiApiKey: cleaned });
    },
    [persistSnapshot]
  );

  const handleClearAllData = useCallback(async () => {
    await Speech.stop();
    await cancelAllMediMindNotifications();
    await clearMediMindState(userId);
    try {
      await clearUserFirestoreData(userId);
    } catch {
      // Proceed cleanly even if offline.
    }
    setPrescriptions([]);
    setMedicines([]);
    setTimetableSlots([]);
    setSafetyWarnings([]);
    setCapturedImageUri(null);
    setDecodedDraft(null);
    setScanError(null);
    setScanStatusMessage(null);
    setCaregiverFeedback(null);
    setAlarmFeedback(null);
    setSpeakingSlotId(null);
    setSelectedMedicineTarget(null);
    setGeminiApiKeyState('');
  }, [userId]);

  const handleSignOut = useCallback(async () => {
    await Speech.stop();
    await signOutMediMind();
  }, []);

  const openMedicineDetail = useCallback((target: MedicineModalTarget) => {
    setSelectedMedicineTarget(target);
  }, []);

  const closeMedicineDetail = useCallback(() => {
    setSelectedMedicineTarget(null);
  }, []);

  const clearTransientScanState = useCallback(() => {
    setCapturedImageUri(null);
    setDecodedDraft(null);
    setScanError(null);
    setScanStatusMessage(null);
  }, []);

  const handleFindNearbyMedicalShops = useCallback(async () => {
    setNearbyShopsStatus('locating');
    setNearbyShopsError(null);

    const locResult = await requestUserCoordinates();
    if (locResult.status !== 'granted' || !locResult.coordinates) {
      setNearbyShopsStatus(
        locResult.status === 'denied' ? 'denied' : 'error'
      );
      setNearbyShopsError(
        locResult.errorMessage ?? 'Unable to read device location.'
      );
      return;
    }

    const coords = locResult.coordinates;
    setUserCoordinates(coords);
    setNearbyShopsStatus('searching');

    try {
      const result = await findNearestMedicalShops(
        coords.latitude,
        coords.longitude
      );
      setUserLocalityLabel(result.localityLabel);
      setNearbyShops(result.shops);
      setNearbyShopsStatus('ready');
      if (result.shops.length === 0) {
        setNearbyShopsError(
          'No mapped medical shops returned for this exact spot. Use the GPS Maps links below to view nearby stores.'
        );
      }
    } catch {
      setNearbyShopsStatus('error');
      setNearbyShopsError(
        'Location captured, but nearby medical shop lookup timed out. Use the GPS Maps link below.'
      );
    }
  }, []);

  const value = useMemo<MediMindContextValue>(
    () => ({
      user,
      activeTab,
      setActiveTab,
      prescriptions,
      setPrescriptions,
      medicines,
      setMedicines,
      timetableSlots,
      setTimetableSlots,
      safetyWarnings,
      setSafetyWarnings,
      capturedImageUri,
      setCapturedImageUri,
      isScanning,
      scanStatusMessage,
      scanError,
      decodedDraft,
      setDecodedDraft,
      selectedMedicineTarget,
      openMedicineDetail,
      closeMedicineDetail,
      voiceLanguage,
      setVoiceLanguage,
      geminiApiKey,
      setGeminiApiKey,
      speakingSlotId,
      caregiverFeedback,
      alarmFeedback,
      isHydrated,
      isCloudSynced,
      userCoordinates,
      userLocalityLabel,
      nearbyShops,
      nearbyShopsStatus,
      nearbyShopsError,
      handleFindNearbyMedicalShops,
      handlePrescriptionScan,
      handleCommitDecodedPrescription,
      handleToggleDose,
      handleRemoveMedicine,
      handlePlayVoiceInstruction,
      handleShareCaregiverSummary,
      handleTestAlarmBuzz,
      handleClearAllData,
      handleSignOut,
      clearTransientScanState,
    }),
    [
      user,
      activeTab,
      prescriptions,
      medicines,
      timetableSlots,
      safetyWarnings,
      capturedImageUri,
      isScanning,
      scanStatusMessage,
      scanError,
      decodedDraft,
      selectedMedicineTarget,
      openMedicineDetail,
      closeMedicineDetail,
      voiceLanguage,
      setVoiceLanguage,
      geminiApiKey,
      setGeminiApiKey,
      speakingSlotId,
      caregiverFeedback,
      alarmFeedback,
      isHydrated,
      isCloudSynced,
      userCoordinates,
      userLocalityLabel,
      nearbyShops,
      nearbyShopsStatus,
      nearbyShopsError,
      handleFindNearbyMedicalShops,
      handlePrescriptionScan,
      handleCommitDecodedPrescription,
      handleToggleDose,
      handleRemoveMedicine,
      handlePlayVoiceInstruction,
      handleShareCaregiverSummary,
      handleTestAlarmBuzz,
      handleClearAllData,
      handleSignOut,
      clearTransientScanState,
    ]
  );

  return (
    <MediMindContext.Provider value={value}>
      {children}
    </MediMindContext.Provider>
  );
};

export function useMediMind(): MediMindContextValue {
  const ctx = useContext(MediMindContext);
  if (!ctx) {
    throw new Error('useMediMind must be used inside a MediMindProvider.');
  }
  return ctx;
}
