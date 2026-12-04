import {
  collection,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  Unsubscribe,
  updateDoc,
  doc,
  writeBatch,
} from 'firebase/firestore';
import { Prescription, TimetableSlot } from '../types/medical';
import { getFirestoreDb } from './firebaseConfig';
import { getLocalDateKey } from './storage';

/**
 * Removes undefined properties recursively so Firestore setDoc/writeBatch
 * never rejects optional TypeScript fields.
 */
function sanitizeForFirestore<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeForFirestore(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const cleaned: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (val !== undefined) {
        cleaned[key] = sanitizeForFirestore(val);
      }
    }
    return cleaned as T;
  }
  return value;
}

export function isFirestoreAvailable(): boolean {
  return getFirestoreDb() !== null;
}

/**
 * Subscribes to users/{uid}/prescriptions ordered chronologically (newest first).
 */
export function subscribeUserPrescriptions(
  uid: string,
  onUpdate: (prescriptions: Prescription[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const firestore = getFirestoreDb();
  if (!firestore) {
    return () => {};
  }

  const prescriptionsRef = collection(firestore, 'users', uid, 'prescriptions');
  const q = query(prescriptionsRef, orderBy('scanDate', 'desc'));

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((docSnap) => docSnap.data() as Prescription);
      onUpdate(items);
    },
    (error) => {
      onError?.(error);
    }
  );
}

/**
 * Subscribes to users/{uid}/timetable with real-time calendar-day completion rollover.
 */
export function subscribeUserTimetable(
  uid: string,
  onUpdate: (slots: TimetableSlot[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const firestore = getFirestoreDb();
  if (!firestore) {
    return () => {};
  }

  const timetableRef = collection(firestore, 'users', uid, 'timetable');

  return onSnapshot(
    timetableRef,
    (snapshot) => {
      const todayKey = getLocalDateKey(new Date());
      const items = snapshot.docs.map((docSnap) => {
        const raw = docSnap.data() as TimetableSlot;
        const isCompletedToday =
          Boolean(raw.isCompleted) && raw.lastCompletedDate === todayKey;
        return {
          ...raw,
          isCompleted: isCompletedToday,
          completedAt: isCompletedToday ? raw.completedAt : null,
        };
      });
      onUpdate(items);
    },
    (error) => {
      onError?.(error);
    }
  );
}

/**
 * Atomically saves a decoded prescription and its scheduled daily routine slots
 * under users/{uid}/prescriptions and users/{uid}/timetable in Cloud Firestore.
 */
export async function savePrescriptionAndTimetableToFirestore(
  uid: string,
  prescription: Prescription,
  timetableSlots: TimetableSlot[]
): Promise<void> {
  const firestore = getFirestoreDb();
  if (!firestore) {
    return;
  }

  const batch = writeBatch(firestore);
  const rxDoc = doc(firestore, 'users', uid, 'prescriptions', prescription.id);
  batch.set(rxDoc, sanitizeForFirestore(prescription));

  for (const slot of timetableSlots) {
    const slotDoc = doc(firestore, 'users', uid, 'timetable', slot.id);
    batch.set(slotDoc, sanitizeForFirestore(slot));
  }

  await batch.commit();
}

/**
 * Updates completion state or notification IDs on a single user timetable slot in Firestore.
 */
export async function updateTimetableSlotInFirestore(
  uid: string,
  slotId: string,
  updates: Partial<
    Pick<
      TimetableSlot,
      | 'isCompleted'
      | 'completedAt'
      | 'lastCompletedDate'
      | 'notificationId'
      | 'followUpNotificationId'
    >
  >
): Promise<void> {
  const firestore = getFirestoreDb();
  if (!firestore) {
    return;
  }

  const slotDoc = doc(firestore, 'users', uid, 'timetable', slotId);
  await updateDoc(slotDoc, sanitizeForFirestore(updates));
}

/**
 * Deletes all documents inside users/{uid}/prescriptions and users/{uid}/timetable.
 */
export async function clearUserFirestoreData(uid: string): Promise<void> {
  const firestore = getFirestoreDb();
  if (!firestore) {
    return;
  }

  const batch = writeBatch(firestore);
  const rxSnap = await getDocs(collection(firestore, 'users', uid, 'prescriptions'));
  for (const docSnap of rxSnap.docs) {
    batch.delete(docSnap.ref);
  }

  const slotSnap = await getDocs(collection(firestore, 'users', uid, 'timetable'));
  for (const docSnap of slotSnap.docs) {
    batch.delete(docSnap.ref);
  }

  await batch.commit();
}

/**
 * Removes a discontinued medicine's timetable slots and updates/deletes
 * its parent prescription document atomically in Cloud Firestore.
 */
export async function removeMedicineFromFirestore(
  uid: string,
  slotIds: string[],
  updatedPrescription: Prescription | null,
  shouldDeletePrescription: boolean
): Promise<void> {
  const firestore = getFirestoreDb();
  if (!firestore) {
    return;
  }

  const batch = writeBatch(firestore);
  for (const slotId of slotIds) {
    batch.delete(doc(firestore, 'users', uid, 'timetable', slotId));
  }

  if (updatedPrescription) {
    const rxDoc = doc(
      firestore,
      'users',
      uid,
      'prescriptions',
      updatedPrescription.id
    );
    if (shouldDeletePrescription) {
      batch.delete(rxDoc);
    } else {
      batch.update(rxDoc, {
        medicines: sanitizeForFirestore(updatedPrescription.medicines),
        safetyWarnings: sanitizeForFirestore(updatedPrescription.safetyWarnings),
      });
    }
  }

  await batch.commit();
}

/**
 * Updates a prescription's medicines array in Cloud Firestore after
 * Gemini lookup enriches official Jan Aushadhi portal URLs or pricing.
 */
export async function updatePrescriptionMedicinesInFirestore(
  uid: string,
  prescription: Prescription
): Promise<void> {
  const firestore = getFirestoreDb();
  if (!firestore) {
    return;
  }

  const rxDoc = doc(firestore, 'users', uid, 'prescriptions', prescription.id);
  await updateDoc(rxDoc, {
    medicines: sanitizeForFirestore(prescription.medicines),
  });
}
