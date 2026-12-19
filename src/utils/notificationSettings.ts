import { getAdhanConfig, saveAdhanConfig } from './adhanManager';

export const APP_NOTIFICATION_ICON = '/logo.png';

const NOTIFICATION_PREFS_KEY = 'rwr_notification_prefs_v1';

export type AzkarReminderKey = 'morning' | 'evening' | 'sleep';

export interface AppNotificationPrefs {
  prayerAdhan: boolean;
  morningAzkar: boolean;
  eveningAzkar: boolean;
  sleepAzkar: boolean;
  morningTime: string; // HH:MM
  eveningTime: string; // HH:MM
  sleepTime: string; // HH:MM
  permissionAskedOnce: boolean;
}

export const DEFAULT_NOTIFICATION_PREFS: AppNotificationPrefs = {
  prayerAdhan: false,
  morningAzkar: false,
  eveningAzkar: false,
  sleepAzkar: false,
  morningTime: '06:00',
  eveningTime: '16:30',
  sleepTime: '22:00',
  permissionAskedOnce: false,
};

function sanitizeHHMM(value: unknown, fallback: string): string {
  if (typeof value === 'string' && /^\d{2}:\d{2}$/.test(value)) {
    const [h, m] = value.split(':').map(Number);
    if (h >= 0 && h <= 23 && m >= 0 && m <= 59) return value;
  }
  return fallback;
}

export function getNotificationPrefs(): AppNotificationPrefs {
  try {
    const raw = localStorage.getItem(NOTIFICATION_PREFS_KEY);
    if (!raw) {
      const adhanCfg = getAdhanConfig();
      return {
        ...DEFAULT_NOTIFICATION_PREFS,
        prayerAdhan: adhanCfg.masterEnabled,
      };
    }
    const parsed = JSON.parse(raw) as Partial<AppNotificationPrefs>;
    return {
      prayerAdhan: Boolean(parsed.prayerAdhan),
      morningAzkar: Boolean(parsed.morningAzkar),
      eveningAzkar: Boolean(parsed.eveningAzkar),
      sleepAzkar: Boolean(parsed.sleepAzkar),
      morningTime: sanitizeHHMM(parsed.morningTime, DEFAULT_NOTIFICATION_PREFS.morningTime),
      eveningTime: sanitizeHHMM(parsed.eveningTime, DEFAULT_NOTIFICATION_PREFS.eveningTime),
      sleepTime: sanitizeHHMM(parsed.sleepTime, DEFAULT_NOTIFICATION_PREFS.sleepTime),
      permissionAskedOnce: Boolean(parsed.permissionAskedOnce),
    };
  } catch {
    return { ...DEFAULT_NOTIFICATION_PREFS };
  }
}

export function saveNotificationPrefs(prefs: AppNotificationPrefs): void {
  try {
    localStorage.setItem(NOTIFICATION_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage errors
  }

  // مزامنة خيار الأذان مع إعدادات الأذان الرئيسية
  try {
    const adhanCfg = getAdhanConfig();
    if (adhanCfg.masterEnabled !== prefs.prayerAdhan) {
      const anyPrayerEnabled =
        adhanCfg.fajr.enabled ||
        adhanCfg.dhuhr.enabled ||
        adhanCfg.asr.enabled ||
        adhanCfg.maghrib.enabled ||
        adhanCfg.isha.enabled;
      const enableAll = prefs.prayerAdhan && !anyPrayerEnabled;
      saveAdhanConfig({
        ...adhanCfg,
        masterEnabled: prefs.prayerAdhan,
        ...(enableAll
          ? {
              fajr: { ...adhanCfg.fajr, enabled: true },
              dhuhr: { ...adhanCfg.dhuhr, enabled: true },
              asr: { ...adhanCfg.asr, enabled: true },
              maghrib: { ...adhanCfg.maghrib, enabled: true },
              isha: { ...adhanCfg.isha, enabled: true },
            }
          : {}),
      });
    }
  } catch {
    // ignore
  }
}

export type PrayerNotificationState = 'enabled' | 'denied' | 'unset';

const PRAYER_NOTIF_STATE_KEY = 'rwr_prayer_notif_state_v1';

export function getBrowserNotificationPermission(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export function getPrayerNotificationState(): PrayerNotificationState {
  const browserPerm = getBrowserNotificationPermission();
  if (browserPerm === 'denied') {
    return 'denied';
  }
  let stored: string | null = null;
  try {
    stored = localStorage.getItem(PRAYER_NOTIF_STATE_KEY);
  } catch {
    stored = null;
  }
  if (stored === 'denied') return 'denied';
  if (stored === 'enabled' && browserPerm === 'granted') return 'enabled';
  if (browserPerm === 'granted' && getNotificationPrefs().prayerAdhan && stored !== 'disabled') {
    return 'enabled';
  }
  return 'unset';
}

export function setPrayerNotificationState(state: PrayerNotificationState): void {
  try {
    localStorage.setItem(PRAYER_NOTIF_STATE_KEY, state);
  } catch {
    // ignore storage errors
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('rwr-prayer-notif-state-changed', { detail: state }));
  }
}

export async function requestAppNotificationPermissionOnce(): Promise<
  NotificationPermission | 'unsupported'
> {
  const current = getNotificationPrefs();
  saveNotificationPrefs({ ...current, permissionAskedOnce: true });

  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  if (Notification.permission === 'denied') {
    setPrayerNotificationState('denied');
    return 'denied';
  }
  try {
    const res = await Notification.requestPermission();
    if (res === 'granted') {
      setPrayerNotificationState('enabled');
      saveNotificationPrefs({ ...current, prayerAdhan: true, permissionAskedOnce: true });
    } else if (res === 'denied') {
      setPrayerNotificationState('denied');
    }
    return res;
  } catch {
    const fallback = Notification.permission as NotificationPermission;
    if (fallback === 'denied') setPrayerNotificationState('denied');
    return fallback;
  }
}

export function disablePrayerNotificationsByUser(): void {
  const current = getNotificationPrefs();
  saveNotificationPrefs({ ...current, prayerAdhan: false, permissionAskedOnce: true });
  try {
    localStorage.setItem(PRAYER_NOTIF_STATE_KEY, 'unset');
  } catch {
    // ignore
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('rwr-prayer-notif-state-changed', { detail: 'unset' }));
  }
}

export interface ScheduledAzkarReminder {
  key: AzkarReminderKey;
  title: string;
  body: string;
  timestamp: number;
  timeStr: string;
  enabled: boolean;
  url: string;
}

const AZKAR_REMINDER_META: Record<
  AzkarReminderKey,
  { title: string; body: string; prefFlag: 'morningAzkar' | 'eveningAzkar' | 'sleepAzkar'; timeField: 'morningTime' | 'eveningTime' | 'sleepTime' }
> = {
  morning: {
    title: 'حان موعد أذكار الصباح',
    body: 'أصبحنا وأصبح الملك لله — افتح أذكار الصباح في تطبيق روح وريحان',
    prefFlag: 'morningAzkar',
    timeField: 'morningTime',
  },
  evening: {
    title: 'حان موعد أذكار المساء',
    body: 'أمسينا وأمسى الملك لله — افتح أذكار المساء في تطبيق روح وريحان',
    prefFlag: 'eveningAzkar',
    timeField: 'eveningTime',
  },
  sleep: {
    title: 'حان موعد أذكار النوم',
    body: 'باسمك ربي وضعت جنبي — افتح أذكار النوم في تطبيق روح وريحان',
    prefFlag: 'sleepAzkar',
    timeField: 'sleepTime',
  },
};

function buildDayTimestamp(baseDate: Date, hhmm: string): number {
  const [hStr, mStr] = hhmm.split(':');
  return new Date(
    baseDate.getFullYear(),
    baseDate.getMonth(),
    baseDate.getDate(),
    Number(hStr) || 0,
    Number(mStr) || 0,
    0,
    0
  ).getTime();
}

export function buildUpcomingAzkarSchedule(prefs: AppNotificationPrefs): ScheduledAzkarReminder[] {
  const today = new Date();
  const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
  const keys: AzkarReminderKey[] = ['morning', 'evening', 'sleep'];
  const items: ScheduledAzkarReminder[] = [];

  for (const dayDate of [today, tomorrow]) {
    for (const key of keys) {
      const meta = AZKAR_REMINDER_META[key];
      const timeStr = prefs[meta.timeField];
      items.push({
        key,
        title: meta.title,
        body: meta.body,
        timestamp: buildDayTimestamp(dayDate, timeStr),
        timeStr,
        enabled: prefs[meta.prefFlag],
        url: `/?open_azkar=${key}`,
      });
    }
  }

  return items;
}
