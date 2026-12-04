import { Platform, Vibration } from 'react-native';

const MOBILE_BUZZ_PATTERN = [0, 600, 220, 600, 220, 800];
const WEB_BUZZ_PATTERN = [450, 180, 450, 180, 700];
const AUTO_STOP_MS = 20000;

let activeIntervalId: ReturnType<typeof setInterval> | null = null;
let autoStopTimerId: ReturnType<typeof setTimeout> | null = null;
let webAudioContext: AudioContext | null = null;

function playWebAlarmCycle(): void {
  if (Platform.OS !== 'web' || typeof window === 'undefined') {
    return;
  }

  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) {
      return;
    }

    if (!webAudioContext) {
      webAudioContext = new AudioCtx();
    }
    if (webAudioContext.state === 'suspended') {
      void webAudioContext.resume();
    }

    const ctx = webAudioContext;
    const now = ctx.currentTime;
    const tones = [880, 1174.66, 880, 1174.66];

    tones.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.22);

      gain.gain.setValueAtTime(0.001, now + idx * 0.22);
      gain.gain.exponentialRampToValueAtTime(0.28, now + idx * 0.22 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.22 + 0.19);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.22);
      osc.stop(now + idx * 0.22 + 0.2);
    });
  } catch {
    // Ignore autoplay/WebAudio restrictions when browser hasn't been interacted with yet.
  }

  try {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(WEB_BUZZ_PATTERN);
    }
  } catch {
    // Ignore vibrate unsupported errors.
  }
}

/**
 * Stops any ongoing vibration and repeating chime from an active dose alarm.
 */
export function stopContinuousAlarmBuzz(): void {
  if (activeIntervalId) {
    clearInterval(activeIntervalId);
    activeIntervalId = null;
  }
  if (autoStopTimerId) {
    clearTimeout(autoStopTimerId);
    autoStopTimerId = null;
  }

  try {
    Vibration.cancel();
    if (
      Platform.OS === 'web' &&
      typeof navigator !== 'undefined' &&
      navigator.vibrate
    ) {
      navigator.vibrate(0);
    }
  } catch {
    // Ignore vibration cancel errors.
  }
}

/**
 * Starts real repeating buzzing (device haptic vibration + audible chime)
 * for scheduled medicine intake alarms and the alarm test button.
 */
export function startContinuousAlarmBuzz(): void {
  stopContinuousAlarmBuzz();

  if (Platform.OS === 'web') {
    playWebAlarmCycle();
    activeIntervalId = setInterval(() => {
      playWebAlarmCycle();
    }, 1700);
  } else {
    try {
      Vibration.vibrate(MOBILE_BUZZ_PATTERN, true);
    } catch {
      // Fallback to single vibration if repeating pattern isn't supported.
      Vibration.vibrate(600);
    }
  }

  autoStopTimerId = setTimeout(() => {
    stopContinuousAlarmBuzz();
  }, AUTO_STOP_MS);
}

/**
 * Fires a Web Browser Notification when supported so users receive a desktop/mobile
 * web banner in addition to the in-app alarm chime and overlay.
 */
export async function presentWebAlarmNotification(
  title: string,
  body: string
): Promise<boolean> {
  if (
    Platform.OS !== 'web' ||
    typeof window === 'undefined' ||
    !('Notification' in window)
  ) {
    return false;
  }

  try {
    let perm = Notification.permission;
    if (perm === 'default') {
      perm = await Notification.requestPermission();
    }
    if (perm === 'granted') {
      new Notification(title, { body });
      return true;
    }
  } catch {
    // Ignore browser notification failure.
  }
  return false;
}
