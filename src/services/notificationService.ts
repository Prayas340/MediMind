import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { MEDIMIND_COLORS } from '../theme/colors';
import { TimetableSlot } from '../types/medical';
import { presentWebAlarmNotification } from './alarmAudioService';

export const MEDIMIND_ALARM_CHANNEL_ID = 'medimind-dose-alarms';
export const MEDIMIND_ACTION_CATEGORY_ID = 'medimind_dose_actions';
export const NOTIFICATION_ACTION_MARK_TAKEN = 'MARK_TAKEN';
export const NOTIFICATION_ACTION_SNOOZE_10_MIN = 'SNOOZE_10_MIN';

const BUZZ_VIBRATION_PATTERN = [0, 500, 250, 500, 250, 500];
const REBUZZ_DELAY_SECONDS = 600; // 10 minutes

let handlerRegistered = false;

/**
 * Registers foreground notification behavior once so dose buzz alarms
 * show banners and play sound even when MediMind is active.
 */
export function registerForegroundNotificationHandler(): void {
  if (Platform.OS === 'web' || handlerRegistered) {
    return;
  }

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
      priority: Notifications.AndroidNotificationPriority.MAX,
    }),
  });
  handlerRegistered = true;
}

/**
 * Requests notification permission, configures the high-priority Android alarm channel
 * ('medimind-dose-alarms' with persistent vibration & DND bypass), and registers
 * interactive action buttons (MARK_TAKEN & SNOOZE_10_MIN).
 */
export async function ensureNotificationSetup(): Promise<boolean> {
  if (Platform.OS === 'web') {
    return false;
  }

  registerForegroundNotificationHandler();

  const currentPermissions = await Notifications.getPermissionsAsync();
  let granted = currentPermissions.granted;

  if (!granted && currentPermissions.canAskAgain) {
    const requested = await Notifications.requestPermissionsAsync({
      android: {},
      ios: {
        allowAlert: true,
        allowSound: true,
        allowBadge: false,
      },
    });
    granted = requested.granted;
  }

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(MEDIMIND_ALARM_CHANNEL_ID, {
      name: 'MediMind Dose Alarms',
      description: 'Persistent medication timetable alarms and missed-dose buzz reminders.',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: BUZZ_VIBRATION_PATTERN,
      enableVibrate: true,
      enableLights: true,
      lightColor: MEDIMIND_COLORS.pine,
      sound: 'default',
      bypassDnd: true,
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    });

    try {
      const exactAlarm = await Notifications.getExactAlarmPermissionsAsync();
      if (!exactAlarm.granted && exactAlarm.canAskAgain) {
        await Notifications.requestExactAlarmPermissionsAsync();
      }
    } catch {
      // Exact alarm permission API not available on older Android builds or fallback devices.
    }
  }

  await Notifications.setNotificationCategoryAsync(MEDIMIND_ACTION_CATEGORY_ID, [
    {
      identifier: NOTIFICATION_ACTION_MARK_TAKEN,
      buttonTitle: 'Mark Taken',
      options: {
        opensAppToForeground: true,
      },
    },
    {
      identifier: NOTIFICATION_ACTION_SNOOZE_10_MIN,
      buttonTitle: 'Snooze 10 min',
      options: {
        opensAppToForeground: true,
      },
    },
  ]);

  return granted;
}

/**
 * Computes whether a slot's prescribed durationDays course has completed.
 */
export function isSlotCourseExpired(
  slot: TimetableSlot,
  referenceDate: Date = new Date()
): boolean {
  if (!slot.durationDays || slot.durationDays <= 0) {
    return false;
  }
  const start = new Date(slot.startDateIso);
  if (Number.isNaN(start.getTime())) {
    return false;
  }
  const startDay = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const currentDay = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  const diffDays = Math.floor(
    (currentDay.getTime() - startDay.getTime()) / (1000 * 60 * 60 * 24)
  );
  return diffDays >= slot.durationDays;
}

/**
 * Schedules a 10-minute follow-up re-buzz reminder for an unticked dose.
 */
export async function scheduleFollowUpRebuzz(
  slot: TimetableSlot,
  delaySeconds: number = REBUZZ_DELAY_SECONDS
): Promise<string | null> {
  if (Platform.OS === 'web') {
    return null;
  }

  if (slot.followUpNotificationId) {
    await cancelNotificationById(slot.followUpNotificationId);
  }

  try {
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: `Missed Dose Reminder: ${slot.medicineName}`,
        body: `Scheduled for ${slot.scheduledTime} (${slot.dosagePattern}, ${slot.mealTiming}). Tap Mark Taken once completed.`,
        sound: 'default',
        vibrate: BUZZ_VIBRATION_PATTERN,
        priority: Notifications.AndroidNotificationPriority.MAX,
        color: MEDIMIND_COLORS.pine,
        sticky: true,
        categoryIdentifier: MEDIMIND_ACTION_CATEGORY_ID,
        data: {
          slotId: slot.id,
          isFollowUp: true,
        },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        channelId: MEDIMIND_ALARM_CHANNEL_ID,
        seconds: Math.max(60, delaySeconds),
        repeats: false,
      },
    });
    return id;
  } catch {
    return null;
  }
}

/**
 * Schedules a recurring daily alarm notification at the slot's exact hour & minute
 * (plus a 10-minute follow-up check for today's upcoming dose).
 */
export async function scheduleDoseSlotAlarms(
  slot: TimetableSlot
): Promise<{ notificationId: string | null; followUpNotificationId: string | null }> {
  if (Platform.OS === 'web' || isSlotCourseExpired(slot)) {
    return { notificationId: null, followUpNotificationId: null };
  }

  const permissionGranted = await ensureNotificationSetup();
  if (!permissionGranted) {
    return { notificationId: null, followUpNotificationId: null };
  }

  if (slot.notificationId) {
    await cancelNotificationById(slot.notificationId);
  }
  if (slot.followUpNotificationId) {
    await cancelNotificationById(slot.followUpNotificationId);
  }

  let notificationId: string | null = null;
  let followUpNotificationId: string | null = null;

  try {
    notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title: `Time for ${slot.medicineName}`,
        body: `${slot.scheduledTime} • ${slot.dosagePattern} • ${slot.mealTiming}`,
        sound: 'default',
        vibrate: BUZZ_VIBRATION_PATTERN,
        priority: Notifications.AndroidNotificationPriority.MAX,
        color: MEDIMIND_COLORS.pine,
        categoryIdentifier: MEDIMIND_ACTION_CATEGORY_ID,
        data: {
          slotId: slot.id,
          isFollowUp: false,
        },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        channelId: MEDIMIND_ALARM_CHANNEL_ID,
        hour: slot.hour,
        minute: slot.minute,
        delivery: 'alarmClock',
      },
    });
  } catch {
    notificationId = null;
  }

  // Pre-arm a +10 min persistent re-buzz for today if the scheduled time is still ahead today
  const now = new Date();
  const todayScheduled = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    slot.hour,
    slot.minute,
    0
  );
  const followUpDate = new Date(
    todayScheduled.getTime() + REBUZZ_DELAY_SECONDS * 1000
  );

  if (followUpDate.getTime() > now.getTime() + 5000 && !slot.isCompleted) {
    try {
      followUpNotificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title: `Dose Still Pending: ${slot.medicineName}`,
          body: `Your ${slot.scheduledTime} dose (${slot.mealTiming}) has not been ticked off yet.`,
          sound: 'default',
          vibrate: BUZZ_VIBRATION_PATTERN,
          priority: Notifications.AndroidNotificationPriority.MAX,
          color: MEDIMIND_COLORS.pine,
          sticky: true,
          categoryIdentifier: MEDIMIND_ACTION_CATEGORY_ID,
          data: {
            slotId: slot.id,
            isFollowUp: true,
          },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          channelId: MEDIMIND_ALARM_CHANNEL_ID,
          date: followUpDate,
          delivery: 'alarmClock',
        },
      });
    } catch {
      followUpNotificationId = null;
    }
  }

  return { notificationId, followUpNotificationId };
}

export async function cancelNotificationById(
  notificationId: string | null | undefined
): Promise<void> {
  if (Platform.OS === 'web' || !notificationId) {
    return;
  }
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch {
    // Ignore cancellation of already-delivered or missing triggers.
  }
}

export async function cancelSlotFollowUp(slot: TimetableSlot): Promise<void> {
  await cancelNotificationById(slot.followUpNotificationId);
}

export async function cancelAllSlotNotifications(slot: TimetableSlot): Promise<void> {
  await cancelNotificationById(slot.notificationId);
  await cancelNotificationById(slot.followUpNotificationId);
}

export async function cancelAllMediMindNotifications(): Promise<void> {
  if (Platform.OS === 'web') {
    return;
  }
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch {
    // Ignore cleanup errors on reset.
  }
}

/**
 * Presents an immediate high-priority notification when a scheduled dose time
 * arrives while the app is open, pairing with audio chime & haptic vibration.
 */
export async function presentActiveDoseNotification(
  slot: TimetableSlot
): Promise<void> {
  const title = `Time for ${slot.medicineName}`;
  const body = `${slot.scheduledTime} • ${slot.dosagePattern} • ${slot.mealTiming}`;

  if (Platform.OS === 'web') {
    await presentWebAlarmNotification(title, body);
    return;
  }

  const granted = await ensureNotificationSetup();
  if (!granted) {
    return;
  }

  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: 'default',
        vibrate: BUZZ_VIBRATION_PATTERN,
        priority: Notifications.AndroidNotificationPriority.MAX,
        color: MEDIMIND_COLORS.pine,
        categoryIdentifier: MEDIMIND_ACTION_CATEGORY_ID,
        data: {
          slotId: slot.id,
          isFollowUp: false,
        },
      },
      trigger: null,
    });
  } catch {
    // Ignore foreground notification scheduling failures cleanly.
  }
}

/**
 * Triggers an immediate test dose alarm notification on both Web and Mobile
 * alongside real haptic vibration & audio chime so users can verify the exact intake alarm.
 */
export async function triggerTestAlarmBuzz(): Promise<boolean> {
  if (Platform.OS === 'web') {
    return presentWebAlarmNotification(
      'MediMind Test Dose Alarm',
      'Medicine intake buzz alarm & chime test is active.'
    );
  }

  const granted = await ensureNotificationSetup();
  if (!granted) {
    return false;
  }

  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'MediMind Test Dose Alarm',
      body: 'High-priority buzzing alarm active on medimind-dose-alarms channel.',
      sound: 'default',
      vibrate: BUZZ_VIBRATION_PATTERN,
      priority: Notifications.AndroidNotificationPriority.MAX,
      color: MEDIMIND_COLORS.pine,
      categoryIdentifier: MEDIMIND_ACTION_CATEGORY_ID,
      data: {
        slotId: 'test_alarm_buzz',
        isFollowUp: true,
      },
    },
    trigger: null,
  });

  return true;
}
