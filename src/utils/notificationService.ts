/**
 * نظام إدارة إشعارات أذكار الصباح والمساء وتذكيراتها التلقائية
 */

export interface AzkarNotificationSettings {
  enabled: boolean;
  morningEnabled: boolean;
  morningTime: string; // صيغة 24 ساعة، مثلاً "06:30"
  eveningEnabled: boolean;
  eveningTime: string; // صيغة 24 ساعة، مثلاً "17:30"
  soundEnabled: boolean;
  lastSentMorningDate?: string;
  lastSentEveningDate?: string;
}

const SETTINGS_STORAGE_KEY = 'ruh_azkar_notifications_settings_v1';

export const DEFAULT_NOTIFICATION_SETTINGS: AzkarNotificationSettings = {
  enabled: false,
  morningEnabled: false,
  morningTime: '06:30',
  eveningEnabled: false,
  eveningTime: '17:30',
  soundEnabled: true,
};

/**
 * التحقق من دعم المتصفح للإشعارات
 */
export function isNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

/**
 * حالة الإذن الحالية للإشعارات
 */
export function getNotificationPermission(): NotificationPermission {
  if (!isNotificationSupported()) return 'denied';
  return Notification.permission;
}

/**
 * طلب الإذن من المستخدم لتفعيل الإشعارات
 */
export async function requestNotificationPermission(): Promise<boolean> {
  if (!isNotificationSupported()) return false;
  try {
    const perm = await Notification.requestPermission();
    return perm === 'granted';
  } catch (err) {
    console.warn('Error requesting notification permission:', err);
    return false;
  }
}

/**
 * استرجاع إعدادات الإشعارات المحفوظة
 */
export function getNotificationSettings(): AzkarNotificationSettings {
  if (typeof window === 'undefined') return DEFAULT_NOTIFICATION_SETTINGS;
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_NOTIFICATION_SETTINGS;
    return { ...DEFAULT_NOTIFICATION_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_NOTIFICATION_SETTINGS;
  }
}

/**
 * حفظ إعدادات الإشعارات
 */
export function saveNotificationSettings(settings: Partial<AzkarNotificationSettings>): AzkarNotificationSettings {
  const current = getNotificationSettings();
  const updated = { ...current, ...settings };
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(updated));
  } catch (e) {
    console.warn('Failed to save notification settings:', e);
  }
  return updated;
}

/**
 * تشغيل نغمة تنبيه روحانية رقيقة باستخدام Web Audio API (بدون الحاجة لملف خارجي)
 */
export function playSpiritualChime() {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();

    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6 (نغمات هادئة صاعدة)
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.15);

      gain.gain.setValueAtTime(0, ctx.currentTime + idx * 0.15);
      gain.gain.linearRampToValueAtTime(0.18, ctx.currentTime + idx * 0.15 + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.15 + 0.8);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(ctx.currentTime + idx * 0.15);
      osc.stop(ctx.currentTime + idx * 0.15 + 0.8);
    });
  } catch (e) {
    console.warn('Audio chime playback error:', e);
  }
}

/**
 * إرسال إشعار فوري (سواء عبر Service Worker أو واجهة الإشعارات المباشرة)
 */
export async function sendPushNotification(title: string, body: string, url: string = '/') {
  if (!isNotificationSupported()) return false;

  const perm = Notification.permission;
  if (perm !== 'granted') return false;

  const settings = getNotificationSettings();
  if (settings.soundEnabled) {
    playSpiritualChime();
  }

  const notificationOptions = {
    body,
    icon: '/icon.svg',
    badge: '/icon.svg',
    dir: 'rtl' as NotificationDirection,
    lang: 'ar',
    tag: 'azkar-reminder',
    vibrate: [200, 100, 200, 100, 200],
    data: { url },
  };

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.ready;
      if (reg && 'showNotification' in reg) {
        await reg.showNotification(title, notificationOptions);
        return true;
      }
    }
    // احتياطي
    new Notification(title, notificationOptions);
    return true;
  } catch (err) {
    console.warn('Notification send failed, falling back:', err);
    try {
      new Notification(title, notificationOptions);
      return true;
    } catch {
      return false;
    }
  }
}

/**
 * إرسال إشعار تجريبي لاختبار التفعيل
 */
export async function sendTestNotification(): Promise<boolean> {
  const perm = await requestNotificationPermission();
  if (!perm) return false;

  return sendPushNotification(
    'روح وريحان: اختبار التنبيهات 🔔',
    'تم تفعيل إشعارات أذكار الصباح والمساء بنجاح! سيتم تذكيرك يومياً في الأوقات المحددة.',
    '/'
  );
}

/**
 * جدولة الفحص الدوري لأوقات أذكار الصباح والمساء
 */
let schedulerInterval: NodeJS.Timeout | null = null;

export function stopNotificationScheduler() {
  if (schedulerInterval) {
    clearInterval(schedulerInterval);
    schedulerInterval = null;
  }
}

export function initNotificationScheduler(
  onTriggerNotification?: (type: 'morning' | 'evening') => void
) {
  if (typeof window === 'undefined') return;

  stopNotificationScheduler();

  const checkSchedule = () => {
    const settings = getNotificationSettings();
    if (!settings.enabled || Notification.permission !== 'granted') return;

    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const currentTimeStr = `${hours}:${minutes}`;

    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')}`;

    // 1. فحص أذكار الصباح
    if (
      settings.morningEnabled &&
      currentTimeStr === settings.morningTime &&
      settings.lastSentMorningDate !== todayStr
    ) {
      sendPushNotification(
        'أذكار الصباح ☀️',
        'أصبَحْنا وأصبَحَ المُلْكُ للهِ، والحمدُ للهِ.. حان وقت أذكار الصباح لتحفظك وتبدأ يومك ببركة.',
        '/'
      );
      saveNotificationSettings({ lastSentMorningDate: todayStr });
      if (onTriggerNotification) onTriggerNotification('morning');
    }

    // 2. فحص أذكار المساء
    if (
      settings.eveningEnabled &&
      currentTimeStr === settings.eveningTime &&
      settings.lastSentEveningDate !== todayStr
    ) {
      sendPushNotification(
        'أذكار المساء 🌙',
        'أمْسَيْنا وأمْسَى المُلْكُ للهِ، والحمدُ للهِ.. حان وقت أذكار المساء لتحصين نفسك وأهلك.',
        '/'
      );
      saveNotificationSettings({ lastSentEveningDate: todayStr });
      if (onTriggerNotification) onTriggerNotification('evening');
    }
  };

  // فحص فوري ثم دوري كل 25 ثانية
  checkSchedule();
  schedulerInterval = setInterval(checkSchedule, 25000);

  return () => {
    stopNotificationScheduler();
  };
}
