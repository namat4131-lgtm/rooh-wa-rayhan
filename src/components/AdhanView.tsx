import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowRight,
  Bell,
  BellOff,
  Play,
  Square,
  Volume2,
  Check,
  MapPin,
  Sunrise,
  Sun,
  CloudSun,
  Sunset,
  MoonStar,
} from 'lucide-react';
import {
  MUEZZINS,
  AdhanConfig,
  PrayerKey,
  getAdhanConfig,
  saveAdhanConfig,
  playAdhanPreview,
  stopAdhanPreview,
} from '../utils/adhanManager';
import {
  POPULAR_CITIES,
  LocationCity,
  CalculationMethodId,
  AsrMethodId,
  calculatePrayerTimes,
  formatTime12HourAr,
} from '../utils/prayerTimes';

interface AdhanViewProps {
  onBack: () => void;
  prayerSettingsVersion: number;
  onConfigUpdated?: (config: AdhanConfig) => void;
}

const PRAYER_META: {
  key: PrayerKey;
  label: string;
  Icon: React.FC<{ className?: string }>;
}[] = [
  { key: 'fajr', label: 'الفجر', Icon: Sunrise },
  { key: 'dhuhr', label: 'الظهر', Icon: Sun },
  { key: 'asr', label: 'العصر', Icon: CloudSun },
  { key: 'maghrib', label: 'المغرب', Icon: Sunset },
  { key: 'isha', label: 'العشاء', Icon: MoonStar },
];

function readSavedPrayerSettings(): {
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
    // defaults
  }

  return { city, methodId, asrMethodId };
}

export const AdhanView: React.FC<AdhanViewProps> = ({
  onBack,
  prayerSettingsVersion,
  onConfigUpdated,
}) => {
  const [config, setConfig] = useState<AdhanConfig>(() => getAdhanConfig());
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);
  const [previewFajrAdhan, setPreviewFajrAdhan] = useState<boolean>(false);
  const [notificationState, setNotificationState] = useState<NotificationPermission | 'unsupported'>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  });

  useEffect(() => {
    return () => {
      stopAdhanPreview();
    };
  }, []);

  const prayerSettings = useMemo(
    () => readSavedPrayerSettings(),
    [prayerSettingsVersion]
  );

  const todaySummary = useMemo(
    () =>
      calculatePrayerTimes(prayerSettings.city.lat, prayerSettings.city.lng, new Date(), {
        methodId: prayerSettings.methodId,
        asrMethodId: prayerSettings.asrMethodId,
      }),
    [prayerSettings]
  );

  const activeVoiceId = config.dhuhr.voiceId || MUEZZINS[0].id;
  const activeMuezzin = MUEZZINS.find((m) => m.id === activeVoiceId) || MUEZZINS[0];

  const persistConfig = (next: AdhanConfig) => {
    setConfig(next);
    saveAdhanConfig(next);
    onConfigUpdated?.(next);
    window.dispatchEvent(new Event('rwr-adhan-config-updated'));
  };

  const handleTogglePrayer = (key: PrayerKey) => {
    const next: AdhanConfig = {
      ...config,
      [key]: {
        ...config[key],
        enabled: !config[key].enabled,
      },
    };
    persistConfig(next);
  };

  const handleSelectMuezzin = (voiceId: string) => {
    const next: AdhanConfig = {
      ...config,
      fajr: { ...config.fajr, voiceId },
      dhuhr: { ...config.dhuhr, voiceId },
      asr: { ...config.asr, voiceId },
      maghrib: { ...config.maghrib, voiceId },
      isha: { ...config.isha, voiceId },
    };
    persistConfig(next);
  };

  const handleVolumeChange = (volume: number) => {
    const next: AdhanConfig = {
      ...config,
      volume,
    };
    persistConfig(next);
  };

  const handlePlayToggle = (voiceId: string) => {
    if (playingVoiceId === voiceId) {
      stopAdhanPreview();
      setPlayingVoiceId(null);
      return;
    }

    setPlayingVoiceId(voiceId);
    playAdhanPreview(voiceId, previewFajrAdhan, config.volume, () => {
      setPlayingVoiceId(null);
    });
  };

  const handleRequestNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    try {
      const result = await Notification.requestPermission();
      setNotificationState(result);
    } catch {
      // ignore permission errors
    }
  };

  const enabledCount = PRAYER_META.filter(({ key }) => config[key].enabled).length;

  return (
    <div dir="rtl" className="w-full max-w-2xl mx-auto px-4 sm:px-6 pt-5 pb-10 space-y-4">
      {/* شريط العنوان والرجوع */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[42px] px-3.5 rounded-xl border inline-flex items-center gap-2 text-sm font-bold transition-colors active:scale-95 cursor-pointer rwr-focus"
          style={{
            backgroundColor: 'var(--theme-surface)',
            borderColor: 'var(--theme-border)',
            color: 'var(--theme-text-heading)',
          }}
        >
          <ArrowRight className="w-4 h-4" />
          <span>الرئيسية</span>
        </button>

        <div className="flex items-center gap-2">
          <Volume2 className="w-5 h-5" style={{ color: 'var(--theme-primary)' }} />
          <h2
            className="font-surah-title font-bold text-xl sm:text-2xl"
            style={{ color: 'var(--theme-text-heading)' }}
          >
            الأذان والتنبيهات
          </h2>
        </div>

        <div className="w-[76px]" aria-hidden="true" />
      </div>

      {/* بطاقة تشغيل/إيقاف الأذان ومستوى الصوت */}
      <section
        aria-label="التحكم في تشغيل الأذان"
        className="rounded-[26px] border p-5 space-y-4 shadow-[0_10px_28px_-16px_rgba(20,30,22,0.14)]"
        style={{
          backgroundColor: 'var(--theme-surface)',
          borderColor: 'var(--theme-border)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <p className="text-xs font-bold" style={{ color: 'var(--theme-text-muted)' }}>
              المؤذن المختار حالياً
            </p>
            <h3
              className="text-base sm:text-lg font-extrabold truncate"
              style={{ color: 'var(--theme-text-heading)' }}
            >
              {activeMuezzin.name}
            </h3>
            <p className="text-xs font-semibold" style={{ color: 'var(--theme-accent-strong)' }}>
              {activeMuezzin.location} · {activeMuezzin.city}
            </p>
          </div>

          <button
            type="button"
            data-testid="adhan-play-toggle"
            onClick={() => handlePlayToggle(activeMuezzin.id)}
            className="min-h-[44px] px-4 py-2 rounded-2xl inline-flex items-center gap-2 text-sm font-bold transition-all active:scale-95 cursor-pointer rwr-focus shrink-0"
            style={{
              backgroundColor:
                playingVoiceId === activeMuezzin.id
                  ? 'var(--theme-accent-strong)'
                  : 'var(--theme-primary)',
              color: '#FFFFFF',
            }}
          >
            {playingVoiceId === activeMuezzin.id ? (
              <>
                <Square className="w-4 h-4 fill-current" />
                <span>إيقاف الأذان</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                <span>تشغيل الأذان</span>
              </>
            )}
          </button>
        </div>

        {/* نوع المعاينة ومستوى الصوت */}
        <div
          className="rounded-2xl border p-3.5 space-y-3"
          style={{
            backgroundColor: 'var(--theme-reading-bg)',
            borderColor: 'var(--theme-border)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold" style={{ color: 'var(--theme-text-muted)' }}>
              نوع الصوت عند التجربة:
            </span>
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPreviewFajrAdhan(false)}
                className="px-3 py-1 rounded-lg text-xs font-bold border cursor-pointer"
                style={{
                  backgroundColor: !previewFajrAdhan
                    ? 'var(--theme-primary)'
                    : 'var(--theme-surface)',
                  borderColor: !previewFajrAdhan
                    ? 'var(--theme-primary)'
                    : 'var(--theme-border)',
                  color: !previewFajrAdhan ? '#FFFFFF' : 'var(--theme-text)',
                }}
              >
                الأذان العادي
              </button>
              <button
                type="button"
                onClick={() => setPreviewFajrAdhan(true)}
                className="px-3 py-1 rounded-lg text-xs font-bold border cursor-pointer"
                style={{
                  backgroundColor: previewFajrAdhan
                    ? 'var(--theme-primary)'
                    : 'var(--theme-surface)',
                  borderColor: previewFajrAdhan
                    ? 'var(--theme-primary)'
                    : 'var(--theme-border)',
                  color: previewFajrAdhan ? '#FFFFFF' : 'var(--theme-text)',
                }}
              >
                أذان الفجر
              </button>
            </div>
          </div>

          <label className="flex items-center gap-3">
            <Volume2 className="w-4 h-4 shrink-0" style={{ color: 'var(--theme-primary)' }} />
            <input
              type="range"
              min={10}
              max={100}
              step={5}
              value={config.volume}
              onChange={(e) => handleVolumeChange(Number(e.target.value))}
              className="flex-1 accent-[var(--theme-primary)] cursor-pointer"
              aria-label="مستوى صوت الأذان"
            />
            <span
              className="text-xs font-bold tabular-nums w-10 text-left"
              style={{ color: 'var(--theme-text-heading)' }}
            >
              {config.volume}%
            </span>
          </label>
        </div>

        {/* إذن إشعارات المتصفح */}
        {notificationState !== 'unsupported' && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--theme-text-muted)' }}>
              <Bell className="w-4 h-4 shrink-0" style={{ color: 'var(--theme-accent-strong)' }} />
              <span>
                {notificationState === 'granted'
                  ? 'إشعارات دخول وقت الصلاة مفعّلة في المتصفح.'
                  : 'فعّل إشعارات المتصفح للتنبيه فور دخول وقت كل صلاة.'}
              </span>
            </div>
            {notificationState !== 'granted' && (
              <button
                type="button"
                onClick={handleRequestNotifications}
                className="min-h-[36px] px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer rwr-focus"
                style={{
                  backgroundColor: 'var(--theme-primary-soft)',
                  borderColor: 'var(--theme-primary)',
                  color: 'var(--theme-primary)',
                }}
              >
                تفعيل الإشعارات
              </button>
            )}
          </div>
        )}
      </section>

      {/* تفعيل/إيقاف التنبيه لكل صلاة */}
      <section
        aria-label="تنبيهات الصلوات الخمس"
        className="rounded-[26px] border p-4 sm:p-5 space-y-3 shadow-[0_8px_24px_-16px_rgba(20,30,22,0.12)]"
        style={{
          backgroundColor: 'var(--theme-surface)',
          borderColor: 'var(--theme-border)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3
            className="text-sm sm:text-[15px] font-extrabold"
            style={{ color: 'var(--theme-text-heading)' }}
          >
            تنبيهات الأذان للصلوات الخمس ({enabledCount}/5 مفعّلة)
          </h3>
          <span
            className="inline-flex items-center gap-1 text-xs font-semibold"
            style={{ color: 'var(--theme-text-muted)' }}
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>{prayerSettings.city.name}</span>
          </span>
        </div>

        <div className="space-y-2">
          {PRAYER_META.map(({ key, label, Icon }) => {
            const isEnabled = config[key].enabled;
            const prayerItem = todaySummary.prayers.find((p) => p.id === key);
            return (
              <div
                key={key}
                className="rounded-2xl border px-3.5 py-3 flex items-center justify-between gap-3 transition-colors"
                style={{
                  backgroundColor: isEnabled
                    ? 'var(--theme-surface-alt)'
                    : 'var(--theme-reading-bg)',
                  borderColor: 'var(--theme-border)',
                }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-9 h-9 rounded-xl border flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: isEnabled
                        ? 'var(--theme-primary-soft)'
                        : 'var(--theme-surface)',
                      borderColor: 'var(--theme-border)',
                      color: isEnabled ? 'var(--theme-primary)' : 'var(--theme-text-muted)',
                    }}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <p
                      className="text-sm font-extrabold"
                      style={{ color: 'var(--theme-text-heading)' }}
                    >
                      صلاة {label}
                    </p>
                    {prayerItem && (
                      <p
                        className="text-xs font-semibold tabular-nums"
                        style={{ color: 'var(--theme-text-muted)' }}
                      >
                        {formatTime12HourAr(prayerItem.timeStr)}
                      </p>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleTogglePrayer(key)}
                  aria-pressed={isEnabled}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl border inline-flex items-center gap-1.5 text-xs font-bold transition-colors cursor-pointer rwr-focus shrink-0"
                  style={{
                    backgroundColor: isEnabled ? 'var(--theme-primary)' : 'var(--theme-surface)',
                    borderColor: isEnabled ? 'var(--theme-primary)' : 'var(--theme-border)',
                    color: isEnabled ? '#FFFFFF' : 'var(--theme-text-muted)',
                  }}
                >
                  {isEnabled ? (
                    <>
                      <Bell className="w-3.5 h-3.5" />
                      <span>مفعّل</span>
                    </>
                  ) : (
                    <>
                      <BellOff className="w-3.5 h-3.5" />
                      <span>متوقف</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* قائمة اختيار المؤذن */}
      <section
        aria-label="اختيار صوت المؤذن"
        className="rounded-[26px] border p-4 sm:p-5 space-y-3 shadow-[0_8px_24px_-16px_rgba(20,30,22,0.12)]"
        style={{
          backgroundColor: 'var(--theme-surface)',
          borderColor: 'var(--theme-border)',
        }}
      >
        <h3
          className="text-sm sm:text-[15px] font-extrabold"
          style={{ color: 'var(--theme-text-heading)' }}
        >
          اختيار صوت المؤذن
        </h3>

        <div className="space-y-2.5">
          {MUEZZINS.map((muezzin) => {
            const isSelected = activeVoiceId === muezzin.id;
            const isPlaying = playingVoiceId === muezzin.id;

            return (
              <div
                key={muezzin.id}
                className="rounded-2xl border p-3.5 flex items-center justify-between gap-3 transition-colors"
                style={{
                  backgroundColor: isSelected
                    ? 'var(--theme-primary-soft)'
                    : 'var(--theme-reading-bg)',
                  borderColor: isSelected ? 'var(--theme-primary)' : 'var(--theme-border)',
                }}
              >
                <button
                  type="button"
                  onClick={() => handleSelectMuezzin(muezzin.id)}
                  className="flex-1 text-right min-w-0 cursor-pointer focus:outline-none"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="text-sm font-extrabold truncate"
                      style={{ color: 'var(--theme-text-heading)' }}
                    >
                      {muezzin.name}
                    </span>
                    {isSelected && (
                      <Check className="w-4 h-4 shrink-0" style={{ color: 'var(--theme-primary)' }} />
                    )}
                  </div>
                  <p className="text-xs font-semibold mt-0.5" style={{ color: 'var(--theme-text-muted)' }}>
                    {muezzin.location} · {muezzin.city}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => handlePlayToggle(muezzin.id)}
                  aria-label={isPlaying ? `إيقاف أذان ${muezzin.name}` : `سماع أذان ${muezzin.name}`}
                  className="w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 transition-colors active:scale-95 cursor-pointer rwr-focus"
                  style={{
                    backgroundColor: isPlaying
                      ? 'var(--theme-accent-strong)'
                      : 'var(--theme-surface)',
                    borderColor: isPlaying ? 'var(--theme-accent-strong)' : 'var(--theme-border)',
                    color: isPlaying ? '#FFFFFF' : 'var(--theme-primary)',
                  }}
                >
                  {isPlaying ? (
                    <Square className="w-4 h-4 fill-current" />
                  ) : (
                    <Play className="w-4 h-4 fill-current" />
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
