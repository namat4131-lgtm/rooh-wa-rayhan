import React, { useState, useEffect, useRef, useCallback, startTransition } from 'react';
import { Sun, Moon, Palette, Check } from 'lucide-react';
import { backStack } from './utils/backStack';
import { getLastViewedPage, saveLastViewedPage } from './utils/quranStorage';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import {
  COLOR_THEMES,
  ColorThemeId,
  getSavedColorTheme,
  saveColorTheme,
  getSavedNightMode,
  saveNightMode,
  applyThemeToDocument,
} from './utils/themeSystem';
import {
  POPULAR_CITIES,
  LocationCity,
  CalculationMethodId,
  AsrMethodId,
  calculatePrayerTimes,
  formatTime12HourAr,
} from './utils/prayerTimes';
import {
  PrayerKey,
  AdhanConfig,
  getAdhanConfig,
  resolveAdhanVoiceForPrayer,
  playAdhanPreview,
  stopAdhanPreview,
  precacheAdhanVoice,
} from './utils/adhanManager';
import { HadithBookId } from './data/canonicalHadiths';
import {
  AppNotificationPrefs,
  AzkarReminderKey,
  getNotificationPrefs,
  saveNotificationPrefs,
  buildUpcomingAzkarSchedule,
} from './utils/notificationSettings';
import { Dashboard } from './components/Dashboard';
import { AzkarView, AzkarCategoryId } from './components/AzkarView';
import { SeerahView } from './components/SeerahView';
import { QiblaView } from './components/QiblaView';
import { HadithBookView } from './components/HadithBookView';
import { TasbihView } from './components/TasbihView';
import { AdhanView } from './components/AdhanView';
import { AsmaAllahView } from './components/AsmaAllahView';
import { DuasView } from './components/DuasView';
import { AboutAppView } from './components/AboutAppView';
import { SplashScreen } from './components/SplashScreen';
import { ShareCardModal } from './components/ShareCardModal';
import { NotificationSettingsModal } from './components/NotificationSettingsModal';
import { FullScreenAdhanOverlay } from './components/FullScreenAdhanOverlay';
import { PrayerTimesModal } from './components/PrayerTimesModal';
import { MushafView } from './views/MushafView';

type AppView =
  | 'dashboard'
  | 'mushaf'
  | 'azkar'
  | 'seerah'
  | 'qibla'
  | 'hadith'
  | 'tasbih'
  | 'adhan'
  | 'asma'
  | 'duas'
  | 'about';

const APP_LOGO_SRC = '/logo.png';

const ADHAN_PRAYER_KEYS: PrayerKey[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
const AZKAR_REMINDER_KEYS: AzkarReminderKey[] = ['morning', 'evening', 'sleep'];

const PRAYER_NAMES_AR: Record<PrayerKey, string> = {
  fajr: 'الفجر',
  dhuhr: 'الظهر',
  asr: 'العصر',
  maghrib: 'المغرب',
  isha: 'العشاء',
};

interface ActiveAdhanAlert {
  prayerKey: PrayerKey;
  prayerName: string;
  prayerTimeAr: string;
  cityName: string;
  voiceId: string;
  voiceName: string;
  countryGroup: string;
  volume: number;
}

function readCurrentPrayerSettings(): {
  city: LocationCity;
  methodId: CalculationMethodId;
  asrMethodId: AsrMethodId;
} {
  let city = POPULAR_CITIES[0];
  let methodId: CalculationMethodId = 'umm_al_qura';
  let asrMethodId: AsrMethodId = 'standard';

  try {
    const savedCity = localStorage.getItem('rwr_selected_city_v2');
    if (savedCity) {
      const parsed = JSON.parse(savedCity);
      if (parsed && typeof parsed.lat === 'number' && typeof parsed.lng === 'number') {
        city = parsed;
      }
    }
    const savedMethod = localStorage.getItem('rwr_calc_method_v1') as CalculationMethodId | null;
    if (savedMethod) methodId = savedMethod;
    const savedAsr = localStorage.getItem('rwr_asr_method_v1') as AsrMethodId | null;
    if (savedAsr) asrMethodId = savedAsr;
  } catch {
    // ignore storage errors
  }

  return { city, methodId, asrMethodId };
}

function buildPrayerDate(baseDate: Date, timeStr: string): number {
  const [hStr, mStr] = timeStr.split(':');
  const d = new Date(
    baseDate.getFullYear(),
    baseDate.getMonth(),
    baseDate.getDate(),
    Number(hStr) || 0,
    Number(mStr) || 0,
    0,
    0
  );
  return d.getTime();
}

export default function App() {
  const isOnline = useOnlineStatus();
  // شاشة البداية لمدة ثانيتين عند فتح التطبيق
  const [showSplash, setShowSplash] = useState<boolean>(true);
  // بعد شاشة البداية يفتح المصحف مباشرة على أول صفحة (الفاتحة) أو آخر صفحة توقف عندها المستخدم
  const [currentView, setCurrentView] = useState<AppView>('mushaf');
  const [azkarInitialCategory, setAzkarInitialCategory] = useState<AzkarCategoryId>('morning');
  const [selectedHadithBookId, setSelectedHadithBookId] = useState<HadithBookId>('bukhari');
  const [selectedHadithNumber, setSelectedHadithNumber] = useState<number | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(() => getLastViewedPage());
  const [isNightMode, setIsNightMode] = useState<boolean>(() => getSavedNightMode());
  const [colorTheme, setColorTheme] = useState<ColorThemeId>(() => getSavedColorTheme());
  const [isThemeMenuOpen, setIsThemeMenuOpen] = useState<boolean>(false);
  const [isPrayerTimesOpen, setIsPrayerTimesOpen] = useState<boolean>(false);
  const [isNotificationSettingsOpen, setIsNotificationSettingsOpen] = useState<boolean>(false);
  const [notificationPrefs, setNotificationPrefs] = useState<AppNotificationPrefs>(() =>
    getNotificationPrefs()
  );
  const [prayerSettingsVersion, setPrayerSettingsVersion] = useState<number>(0);
  const [adhanConfigVersion, setAdhanConfigVersion] = useState<number>(0);

  // شاشة تنبيه الأذان الكاملة عند دخول وقت الصلاة
  const [activeAdhanAlert, setActiveAdhanAlert] = useState<ActiveAdhanAlert | null>(null);
  const [isAlertAudioPlaying, setIsAlertAudioPlaying] = useState<boolean>(false);
  const [isAutoplayBlocked, setIsAutoplayBlocked] = useState<boolean>(false);

  const themeMenuRef = useRef<HTMLDivElement | null>(null);

  const handleUpdateNotificationPrefs = useCallback((next: AppNotificationPrefs) => {
    setNotificationPrefs(next);
    saveNotificationPrefs(next);
    setAdhanConfigVersion((v) => v + 1);
  }, []);

  const handleFinishSplash = useCallback(() => {
    setShowSplash(false);
  }, []);

  // حفظ الصفحة الحالية في المصحف تلقائياً
  useEffect(() => {
    saveLastViewedPage(currentPage);
  }, [currentPage]);

  // تطبيق السمة المختارة والوضع الليلي/النهاري وحفظهما
  useEffect(() => {
    saveNightMode(isNightMode);
    saveColorTheme(colorTheme);
    applyThemeToDocument(colorTheme, isNightMode);
  }, [colorTheme, isNightMode]);

  // إغلاق قائمة السمات عند الضغط خارجها أو عند الضغط على Escape
  useEffect(() => {
    if (!isThemeMenuOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (themeMenuRef.current && !themeMenuRef.current.contains(e.target as Node)) {
        setIsThemeMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsThemeMenuOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isThemeMenuOpen]);

  // دالة موحدة لفتح شاشة الأذان الكاملة وتشغيل الصوت المختار (بما في ذلك أذان الفجر المخصص)
  const triggerFullScreenAdhan = useCallback(
    (
      prayerKey: PrayerKey,
      options?: {
        prayerTimeAr?: string;
        showOsNotification?: boolean;
        overrideConfig?: AdhanConfig;
      }
    ) => {
      const config = options?.overrideConfig || getAdhanConfig();
      const { city, methodId, asrMethodId } = readCurrentPrayerSettings();
      const now = new Date();
      const summary = calculatePrayerTimes(city.lat, city.lng, now, {
        methodId,
        asrMethodId,
      });
      const matchedPrayer = summary.prayers.find((p) => p.id === prayerKey);
      const prayerName = matchedPrayer?.nameAr || PRAYER_NAMES_AR[prayerKey];
      const prayerTimeAr =
        options?.prayerTimeAr ||
        (matchedPrayer ? formatTime12HourAr(matchedPrayer.timeStr) : formatTime12HourAr(`${now.getHours()}:${now.getMinutes()}`));

      const voice = resolveAdhanVoiceForPrayer(config, prayerKey);
      const volume = config.volume;

      setActiveAdhanAlert({
        prayerKey,
        prayerName,
        prayerTimeAr,
        cityName: city.name,
        voiceId: voice.id,
        voiceName: voice.name,
        countryGroup: voice.countryGroup,
        volume,
      });

      setIsAutoplayBlocked(false);
      setIsAlertAudioPlaying(true);

      playAdhanPreview(
        voice.id,
        prayerKey === 'fajr',
        volume,
        () => {
          setIsAlertAudioPlaying(false);
        },
        {
          mediaTitle: `أذان ${prayerName} — ${prayerTimeAr}`,
          onError: () => {
            setIsAlertAudioPlaying(false);
            setIsAutoplayBlocked(true);
          },
        }
      );

      // اهتزاز تنبيهي إن كان مفعّلاً ومدعوماً
      if (config.vibrationEnabled && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          navigator.vibrate([350, 150, 350]);
        } catch {
          // ignore
        }
      }

      // إشعار شاشة القفل مع زر الإيقاف عبر Service Worker عند منح الإذن
      if (
        options?.showOsNotification &&
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        const title = `حان الآن موعد أذان ${prayerName}`;
        const body = `وقت الصلاة: ${prayerTimeAr} · ${city.name} — ${voice.name}`;

        if ('serviceWorker' in navigator) {
          navigator.serviceWorker.ready
            .then((reg) => {
              return reg.showNotification(title, {
                body,
                icon: APP_LOGO_SRC,
                badge: APP_LOGO_SRC,
                dir: 'rtl',
                lang: 'ar',
                tag: `rooh-adhan-${prayerKey}`,
                requireInteraction: true,
                silent: false,
                actions: [
                  { action: 'stop-adhan', title: 'إيقاف الأذان' },
                  { action: 'open-adhan', title: 'فتح شاشة الأذان' },
                ],
                data: {
                  url: `/?adhan_prayer=${prayerKey}&adhan_time=${encodeURIComponent(prayerTimeAr)}`,
                  prayerKey,
                  prayerName,
                  time12Ar: prayerTimeAr,
                },
              } as NotificationOptions);
            })
            .catch(() => {
              try {
                new Notification(title, { body, icon: APP_LOGO_SRC });
              } catch {
                // ignore
              }
            });
        } else {
          try {
            new Notification(title, { body, icon: APP_LOGO_SRC });
          } catch {
            // ignore
          }
        }
      }
    },
    []
  );

  const handleDismissAdhanAlert = useCallback(() => {
    stopAdhanPreview();
    setIsAlertAudioPlaying(false);
    setIsAutoplayBlocked(false);
    setActiveAdhanAlert(null);

    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.ready
        .then((reg) => {
          reg.active?.postMessage({ type: 'CLEAR_ADHAN_NOTIFICATIONS' });
        })
        .catch(() => {});
    }
  }, []);

  const handleReplayAlertAudio = useCallback(() => {
    if (!activeAdhanAlert) return;
    setIsAutoplayBlocked(false);
    setIsAlertAudioPlaying(true);
    playAdhanPreview(
      activeAdhanAlert.voiceId,
      activeAdhanAlert.prayerKey === 'fajr',
      activeAdhanAlert.volume,
      () => setIsAlertAudioPlaying(false),
      {
        mediaTitle: `أذان ${activeAdhanAlert.prayerName} — ${activeAdhanAlert.prayerTimeAr}`,
        onError: () => {
          setIsAlertAudioPlaying(false);
          setIsAutoplayBlocked(true);
        },
      }
    );
  }, [activeAdhanAlert]);

  // مزامنة جدول الأذان مع Service Worker وتخزين ملف الأذان مؤقتاً ليعمل حتى عند قفل الهاتف
  const syncAdhanScheduleToServiceWorker = useCallback(() => {
    const config = getAdhanConfig();
    if (config.masterEnabled) {
      void precacheAdhanVoice(config.selectedVoiceId);
      if (config.fajrVoiceId && config.fajrVoiceId !== 'same') {
        void precacheAdhanVoice(config.fajrVoiceId);
      }
    }

    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;

    const { city, methodId, asrMethodId } = readCurrentPrayerSettings();
    const today = new Date();
    const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);

    const todaySummary = calculatePrayerTimes(city.lat, city.lng, today, { methodId, asrMethodId });
    const tomorrowSummary = calculatePrayerTimes(city.lat, city.lng, tomorrow, {
      methodId,
      asrMethodId,
    });

    const mapDayPrayers = (dayDate: Date, summary: ReturnType<typeof calculatePrayerTimes>) =>
      ADHAN_PRAYER_KEYS.map((key) => {
        const prayer = summary.prayers.find((p) => p.id === key);
        const voice = resolveAdhanVoiceForPrayer(config, key);
        return {
          key,
          nameAr: prayer?.nameAr || PRAYER_NAMES_AR[key],
          time12Ar: prayer ? formatTime12HourAr(prayer.timeStr) : '',
          timestamp: prayer ? buildPrayerDate(dayDate, prayer.timeStr) : 0,
          enabled: Boolean(config.masterEnabled && config[key]?.enabled),
          voiceName: voice.name,
        };
      });

    const payload = {
      masterEnabled: config.masterEnabled,
      cityName: city.name,
      prayers: [
        ...mapDayPrayers(today, todaySummary),
        ...mapDayPrayers(tomorrow, tomorrowSummary),
      ],
    };

    const azkarSchedulePayload = {
      reminders: buildUpcomingAzkarSchedule(notificationPrefs),
    };

    navigator.serviceWorker.ready
      .then((reg) => {
        reg.active?.postMessage({ type: 'SCHEDULE_ADHAN', payload });
        reg.active?.postMessage({
          type: 'SCHEDULE_AZKAR_REMINDERS',
          payload: azkarSchedulePayload,
        });
        // تسجيل Periodic Background Sync بهدوء إن دعمه المتصفح لمتابعة أوقات الصلاة والأذكار في الخلفية
        const regWithSync = reg as ServiceWorkerRegistration & {
          periodicSync?: { register: (tag: string, opts: { minInterval: number }) => Promise<void> };
        };
        const anyReminderEnabled =
          config.masterEnabled ||
          notificationPrefs.morningAzkar ||
          notificationPrefs.eveningAzkar ||
          notificationPrefs.sleepAzkar;
        if (anyReminderEnabled && regWithSync.periodicSync) {
          regWithSync.periodicSync
            .register('rooh-adhan-check', { minInterval: 15 * 60 * 1000 })
            .catch(() => {});
        }
      })
      .catch(() => {});
  }, [notificationPrefs]);

  // مزامنة الجدول عند التشغيل وتغير إعدادات المدينة أو الأذان أو التنبيهات
  useEffect(() => {
    syncAdhanScheduleToServiceWorker();
  }, [prayerSettingsVersion, adhanConfigVersion, notificationPrefs, syncAdhanScheduleToServiceWorker]);

  // مراقبة مواعيد أذكار الصباح والمساء والنوم في الواجهة أيضاً وإرسال إشعار بشعار التطبيق
  useEffect(() => {
    const checkAzkarReminders = () => {
      if (
        typeof window === 'undefined' ||
        !('Notification' in window) ||
        Notification.permission !== 'granted'
      ) {
        return;
      }

      const now = new Date();
      const nowMs = now.getTime();
      const dateKey = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
      const reminders = buildUpcomingAzkarSchedule(notificationPrefs);

      for (const reminder of reminders) {
        if (!reminder.enabled) continue;
        const diff = nowMs - reminder.timestamp;
        if (diff < 0 || diff > 90 * 1000) continue;

        const firedKey = `rwr_azkar_fired_${dateKey}_${reminder.key}`;
        if (localStorage.getItem(firedKey)) continue;
        localStorage.setItem(firedKey, '1');

        if ('serviceWorker' in navigator) {
          navigator.serviceWorker.ready
            .then((reg) =>
              reg.showNotification(reminder.title, {
                body: reminder.body,
                icon: APP_LOGO_SRC,
                badge: APP_LOGO_SRC,
                dir: 'rtl',
                lang: 'ar',
                tag: `rooh-azkar-${reminder.key}`,
                data: {
                  url: reminder.url,
                  openAzkar: reminder.key,
                },
              } as NotificationOptions)
            )
            .catch(() => {
              try {
                const n = new Notification(reminder.title, {
                  body: reminder.body,
                  icon: APP_LOGO_SRC,
                });
                n.onclick = () => {
                  window.focus();
                  setAzkarInitialCategory(reminder.key);
                  setCurrentView('azkar');
                };
              } catch {
                // ignore
              }
            });
        } else {
          try {
            const n = new Notification(reminder.title, {
              body: reminder.body,
              icon: APP_LOGO_SRC,
            });
            n.onclick = () => {
              window.focus();
              setAzkarInitialCategory(reminder.key);
              setCurrentView('azkar');
            };
          } catch {
            // ignore
          }
        }
      }
    };

    checkAzkarReminders();
    const timer = setInterval(checkAzkarReminders, 15000);
    return () => clearInterval(timer);
  }, [notificationPrefs]);

  // استقبال أوامر Service Worker (إيقاف الأذان، فتح شاشة الأذان، أو فتح قسم الأذكار المناسب)
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;

    const handleSwMessage = (event: MessageEvent) => {
      const data = event.data;
      if (!data || typeof data !== 'object') return;
      if (data.type === 'STOP_ADHAN') {
        handleDismissAdhanAlert();
      } else if (
        (data.type === 'OPEN_ADHAN_SCREEN' || data.type === 'ADHAN_TIME_ENTERED') &&
        ADHAN_PRAYER_KEYS.includes(data.prayerKey)
      ) {
        const config = getAdhanConfig();
        if (!config.masterEnabled) return;
        triggerFullScreenAdhan(data.prayerKey as PrayerKey, {
          prayerTimeAr: typeof data.time12Ar === 'string' && data.time12Ar ? data.time12Ar : undefined,
          showOsNotification: false,
        });
      } else if (
        data.type === 'OPEN_AZKAR_CATEGORY' &&
        AZKAR_REMINDER_KEYS.includes(data.category)
      ) {
        setShowSplash(false);
        setAzkarInitialCategory(data.category as AzkarCategoryId);
        setCurrentView('azkar');
      }
    };

    navigator.serviceWorker.addEventListener('message', handleSwMessage);
    return () => {
      navigator.serviceWorker.removeEventListener('message', handleSwMessage);
    };
  }, [handleDismissAdhanAlert, triggerFullScreenAdhan]);

  // عند فتح التطبيق مباشرة من إشعار الأذان (?adhan_prayer=...) أو الأذكار (?open_azkar=...)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const params = new URLSearchParams(window.location.search);
      const prayerParam = params.get('adhan_prayer') as PrayerKey | null;
      const timeParam = params.get('adhan_time') || undefined;
      const azkarParam = params.get('open_azkar') as AzkarReminderKey | null;
      let changed = false;

      if (prayerParam && ADHAN_PRAYER_KEYS.includes(prayerParam)) {
        setShowSplash(false);
        triggerFullScreenAdhan(prayerParam, {
          prayerTimeAr: timeParam,
          showOsNotification: false,
        });
        params.delete('adhan_prayer');
        params.delete('adhan_time');
        changed = true;
      }

      if (azkarParam && AZKAR_REMINDER_KEYS.includes(azkarParam)) {
        setShowSplash(false);
        setAzkarInitialCategory(azkarParam);
        setCurrentView('azkar');
        params.delete('open_azkar');
        changed = true;
      }

      if (changed) {
        const cleaned = params.toString();
        const nextUrl = `${window.location.pathname}${cleaned ? `?${cleaned}` : ''}${window.location.hash}`;
        window.history.replaceState({}, '', nextUrl);
      }
    } catch {
      // ignore URL parsing errors
    }
  }, [triggerFullScreenAdhan]);

  // مراقبة دخول وقت كل صلاة (كل 15 ثانية مع تخزين حساب اليوم في الذاكرة لتجنّب إعادة الحساب الثقيل)
  const prayerSummaryCacheRef = useRef<{
    key: string;
    summary: ReturnType<typeof calculatePrayerTimes>;
  } | null>(null);

  useEffect(() => {
    const checkPrayerAdhanTrigger = () => {
      try {
        const config = getAdhanConfig();
        if (!config.masterEnabled) return;

        const now = new Date();
        const { city, methodId, asrMethodId } = readCurrentPrayerSettings();
        const dateKey = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
        const cacheKey = `${dateKey}|${city.lat}|${city.lng}|${methodId}|${asrMethodId}`;

        let summary: ReturnType<typeof calculatePrayerTimes>;
        if (prayerSummaryCacheRef.current?.key === cacheKey) {
          summary = prayerSummaryCacheRef.current.summary;
        } else {
          summary = calculatePrayerTimes(city.lat, city.lng, now, {
            methodId,
            asrMethodId,
          });
          prayerSummaryCacheRef.current = { key: cacheKey, summary };
        }

        const nowMs = now.getTime();

        for (const key of ADHAN_PRAYER_KEYS) {
          if (!config[key]?.enabled) continue;
          const prayer = summary.prayers.find((p) => p.id === key);
          if (!prayer) continue;

          const prayerMs = buildPrayerDate(now, prayer.timeStr);
          const diffMs = nowMs - prayerMs;
          // نافذة 75 ثانية لضمان إطلاق الأذان حتى لو استيقظ الهاتف بعد ثوانٍ من دخول الوقت
          if (diffMs < 0 || diffMs > 75 * 1000) continue;

          const firedKey = `rwr_adhan_fired_${dateKey}_${key}`;
          if (localStorage.getItem(firedKey)) continue;

          localStorage.setItem(firedKey, '1');
          triggerFullScreenAdhan(key, {
            prayerTimeAr: formatTime12HourAr(prayer.timeStr),
            showOsNotification: true,
            overrideConfig: config,
          });
          break;
        }
      } catch {
        // ignore periodic check errors
      }
    };

    checkPrayerAdhanTrigger();
    const timer = setInterval(checkPrayerAdhanTrigger, 15000);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkPrayerAdhanTrigger();
        syncAdhanScheduleToServiceWorker();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [prayerSettingsVersion, adhanConfigVersion, triggerFullScreenAdhan, syncAdhanScheduleToServiceWorker]);

  const navigateTo = useCallback((view: AppView) => {
    if (view !== 'dashboard') {
      backStack.ensureSentinel();
    }
    startTransition(() => {
      setCurrentView(view);
    });
  }, []);

  const handlePageChange = useCallback((newPage: number) => {
    if (newPage >= 1 && newPage <= 604) {
      setCurrentPage(newPage);
    }
  }, []);

  const handleSelectColorTheme = useCallback((themeId: ColorThemeId) => {
    setColorTheme(themeId);
    setIsThemeMenuOpen(false);
  }, []);

  const handleClosePrayerTimes = useCallback(() => {
    setIsPrayerTimesOpen(false);
    setPrayerSettingsVersion((v) => v + 1);
  }, []);

  const handleOpenHadithBook = useCallback((bookId: HadithBookId, hadithNumber?: number | null) => {
    setSelectedHadithBookId(bookId);
    setSelectedHadithNumber(typeof hadithNumber === 'number' ? hadithNumber : null);
    navigateTo('hadith');
  }, [navigateTo]);

  // تسجيل منسدل السمات في أعلى المكدّس فقط أثناء فتحه حتى يُغلق قبل القسم النشط
  useEffect(() => {
    if (!isThemeMenuOpen) return;
    return backStack.register(() => {
      setIsThemeMenuOpen(false);
      return true;
    });
  }, [isThemeMenuOpen]);

  // المعالج الأساسي للرجوع بين الأقسام (الطبقات المنبثقة تسجّل نفسها ديناميكياً بأولوية LIFO)
  const appBackViewRef = useRef(currentView);
  appBackViewRef.current = currentView;

  useEffect(() => {
    return backStack.register(() => {
      if (appBackViewRef.current !== 'dashboard' && appBackViewRef.current !== 'mushaf') {
        startTransition(() => setCurrentView('dashboard'));
        return true;
      }
      return false;
    });
  }, []);

  return (
    <div
      dir="rtl"
      className="min-h-[100dvh] w-full max-w-full overflow-x-hidden flex flex-col font-sans transition-colors duration-200"
      style={{
        backgroundColor: 'var(--theme-bg)',
        color: 'var(--theme-text)',
      }}
    >
      {/* الشريط العلوي: الشعار + زر الوضع الليلي/النهاري + زر السمات فقط */}
      {currentView !== 'mushaf' && (
        <header
          className="sticky top-0 z-30 w-full backdrop-blur-md border-b pt-[max(0.625rem,env(safe-area-inset-top,0px))] pb-2.5 pl-[max(1rem,env(safe-area-inset-left,0px))] pr-[max(1rem,env(safe-area-inset-right,0px))] sm:pl-[max(1.5rem,env(safe-area-inset-left,0px))] sm:pr-[max(1.5rem,env(safe-area-inset-right,0px))] transition-colors duration-200"
          style={{
            backgroundColor: 'var(--theme-header)',
            borderColor: 'var(--theme-border)',
            color: 'var(--theme-header-text)',
          }}
        >
          <div className="max-w-2xl mx-auto flex items-center justify-between gap-3">
            {/* الشعار فقط دون نص ظاهر في الشريط العلوي */}
            <button
              type="button"
              onClick={() => navigateTo('dashboard')}
              className="flex items-center shrink-0 cursor-pointer focus:outline-none"
              aria-label="الواجهة الرئيسية"
            >
              <div
                className="w-11 h-11 rounded-full overflow-hidden border shrink-0 shadow-sm"
                style={{
                  borderColor: 'var(--theme-accent)',
                  backgroundColor: 'var(--theme-surface)',
                }}
              >
                <img
                  src={APP_LOGO_SRC}
                  alt="شعار روح وريحان"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover scale-[1.06]"
                />
              </div>
            </button>

            {/* زرا الوضع الليلي/النهاري والسمات فقط */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                data-testid="night-mode-toggle"
                onClick={() => setIsNightMode((prev) => !prev)}
                className="min-w-[42px] min-h-[42px] rounded-xl border flex items-center justify-center transition-colors active:scale-95 cursor-pointer rwr-focus shrink-0"
                style={{
                  backgroundColor: 'var(--theme-surface)',
                  borderColor: 'var(--theme-border)',
                  color: 'var(--theme-accent-strong)',
                }}
                title={isNightMode ? 'التبديل إلى الوضع النهاري' : 'التبديل إلى الوضع الليلي'}
                aria-label={isNightMode ? 'التبديل إلى الوضع النهاري' : 'التبديل إلى الوضع الليلي'}
                aria-pressed={isNightMode}
              >
                {isNightMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              {/* زر السمات مع قائمة السمات الخمس الهادئة */}
              <div className="relative" ref={themeMenuRef}>
                <button
                  type="button"
                  data-testid="themes-menu-btn"
                  onClick={() => setIsThemeMenuOpen((prev) => !prev)}
                  className="min-h-[42px] px-3 sm:px-3.5 rounded-xl border flex items-center justify-center gap-1.5 text-xs sm:text-sm font-semibold transition-colors active:scale-95 cursor-pointer rwr-focus whitespace-nowrap shrink-0"
                  style={{
                    backgroundColor: 'var(--theme-surface)',
                    borderColor: isThemeMenuOpen
                      ? 'var(--theme-primary)'
                      : 'var(--theme-border)',
                    color: 'var(--theme-text)',
                  }}
                  aria-haspopup="menu"
                  aria-expanded={isThemeMenuOpen}
                  aria-label="اختيار السمة اللونية"
                >
                  <Palette
                    className="w-4 h-4 shrink-0"
                    style={{ color: 'var(--theme-primary)' }}
                  />
                  <span>السمات</span>
                </button>

                {isThemeMenuOpen && (
                  <div
                    role="menu"
                    aria-label="قائمة السمات الخمس"
                    className="absolute left-0 mt-2 w-44 rounded-2xl border p-1.5 shadow-lg z-50 animate-fade-in"
                    style={{
                      backgroundColor: 'var(--theme-surface)',
                      borderColor: 'var(--theme-border)',
                    }}
                  >
                    {COLOR_THEMES.map((option) => {
                      const isSelected = option.id === colorTheme;
                      const swatch = isNightMode ? option.swatchDark : option.swatchLight;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          role="menuitemradio"
                          aria-checked={isSelected}
                          data-testid={`theme-option-${option.id}`}
                          onClick={() => handleSelectColorTheme(option.id)}
                          className="w-full min-h-[40px] px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-sm font-semibold transition-colors cursor-pointer"
                          style={{
                            backgroundColor: isSelected
                              ? 'var(--theme-primary-soft)'
                              : 'transparent',
                            color: isSelected
                              ? 'var(--theme-primary)'
                              : 'var(--theme-text)',
                          }}
                        >
                          <span className="flex items-center gap-2.5">
                            <span
                              className="w-4 h-4 rounded-full border shrink-0"
                              style={{
                                backgroundColor: swatch,
                                borderColor: 'rgba(0,0,0,0.12)',
                              }}
                              aria-hidden="true"
                            />
                            <span>{option.label}</span>
                          </span>
                          {isSelected && <Check className="w-4 h-4 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>
      )}

      {/* شاشة البداية لمدة ثانيتين */}
      {showSplash && <SplashScreen onFinish={handleFinishSplash} />}

      {/* شاشة تنبيه الأذان الكاملة عند دخول وقت الصلاة */}
      {activeAdhanAlert && (
        <FullScreenAdhanOverlay
          prayerName={activeAdhanAlert.prayerName}
          prayerTimeAr={activeAdhanAlert.prayerTimeAr}
          cityName={activeAdhanAlert.cityName}
          voiceName={activeAdhanAlert.voiceName}
          countryGroup={activeAdhanAlert.countryGroup}
          isPlaying={isAlertAudioPlaying}
          autoplayBlocked={isAutoplayBlocked}
          onStop={handleDismissAdhanAlert}
          onReplay={handleReplayAlertAudio}
        />
      )}

      {/* العرض النشط */}
      {currentView === 'mushaf' ? (
        <div className="flex-1 flex flex-col relative overflow-hidden">
          <MushafView
            initialPage={currentPage}
            onPageChange={handlePageChange}
            onBackToSurahList={() => setCurrentView('dashboard')}
            theme={isNightMode ? 'dark' : 'light'}
          />
        </div>
      ) : (
        <main className="flex-1 w-full max-w-full flex flex-col pb-[env(safe-area-inset-bottom,0px)]">
          {currentView === 'dashboard' && (
            <Dashboard
              currentPage={currentPage}
              prayerSettingsVersion={prayerSettingsVersion}
              notificationPrefs={notificationPrefs}
              onUpdateNotificationPrefs={handleUpdateNotificationPrefs}
              onOpenNotificationSettings={() => setIsNotificationSettingsOpen(true)}
              onOpenMushaf={() => navigateTo('mushaf')}
              onOpenAzkar={() => {
                setAzkarInitialCategory('morning');
                navigateTo('azkar');
              }}
              onOpenSeerah={() => navigateTo('seerah')}
              onOpenQibla={() => navigateTo('qibla')}
              onOpenTasbih={() => navigateTo('tasbih')}
              onOpenAdhan={() => navigateTo('adhan')}
              onOpenAsmaAllah={() => navigateTo('asma')}
              onOpenDuas={() => navigateTo('duas')}
              onOpenAbout={() => navigateTo('about')}
              onOpenHadithBook={handleOpenHadithBook}
              onOpenPrayerTimes={() => setIsPrayerTimesOpen(true)}
            />
          )}
          {currentView === 'azkar' && (
            <AzkarView
              onBack={() => navigateTo('dashboard')}
              initialCategory={azkarInitialCategory}
            />
          )}
          {currentView === 'seerah' && (
            <SeerahView onBack={() => navigateTo('dashboard')} />
          )}
          {currentView === 'qibla' && (
            <QiblaView
              onBack={() => navigateTo('dashboard')}
              onCitySynced={() => setPrayerSettingsVersion((v) => v + 1)}
            />
          )}
          {currentView === 'hadith' && (
            <HadithBookView
              bookId={selectedHadithBookId}
              initialHadithNumber={selectedHadithNumber}
              onSelectBook={(id) => {
                setSelectedHadithBookId(id);
                setSelectedHadithNumber(null);
              }}
              onBack={() => navigateTo('dashboard')}
            />
          )}
          {currentView === 'tasbih' && (
            <TasbihView onBack={() => navigateTo('dashboard')} />
          )}
          {currentView === 'adhan' && (
            <AdhanView
              onBack={() => navigateTo('dashboard')}
              prayerSettingsVersion={prayerSettingsVersion}
              onConfigUpdated={(cfg) => {
                setAdhanConfigVersion((v) => v + 1);
                setNotificationPrefs((prev) => {
                  if (prev.prayerAdhan === cfg.masterEnabled) return prev;
                  const updated = { ...prev, prayerAdhan: cfg.masterEnabled };
                  saveNotificationPrefs(updated);
                  return updated;
                });
              }}
              onPreviewFullScreenAdhan={(prayerKey) =>
                triggerFullScreenAdhan(prayerKey, { showOsNotification: false })
              }
            />
          )}
          {currentView === 'asma' && (
            <AsmaAllahView onBack={() => navigateTo('dashboard')} />
          )}
          {currentView === 'duas' && (
            <DuasView onBack={() => navigateTo('dashboard')} />
          )}
          {currentView === 'about' && (
            <AboutAppView onBack={() => navigateTo('dashboard')} />
          )}
        </main>
      )}

      {/* نافذة تفاصيل مواقيت الصلاة والمدن */}
      {isPrayerTimesOpen && (
        <PrayerTimesModal
          isOpen={isPrayerTimesOpen}
          onClose={handleClosePrayerTimes}
          isOnline={isOnline}
        />
      )}

      {/* نافذة إعدادات تنبيهات الأذان والأذكار */}
      <NotificationSettingsModal
        isOpen={isNotificationSettingsOpen}
        prefs={notificationPrefs}
        onUpdatePrefs={handleUpdateNotificationPrefs}
        onClose={() => setIsNotificationSettingsOpen(false)}
      />

      {/* نافذة مشاركة البطاقات المصممة والنصوص لجميع أقسام التطبيق */}
      <ShareCardModal />
    </div>
  );
}
