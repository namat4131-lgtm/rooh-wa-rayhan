import React, { useState, useEffect, useMemo, useRef } from 'react';
import { backStack } from '../utils/backStack';
import {
  ArrowRight,
  Bell,
  BellOff,
  Play,
  Square,
  Volume2,
  VolumeX,
  Check,
  MapPin,
  Sunrise,
  Sun,
  CloudSun,
  Sunset,
  MoonStar,
  ChevronDown,
  Smartphone,
} from 'lucide-react';
import {
  ADHAN_COUNTRY_GROUPS,
  FAJR_DEDICATED_VOICES,
  AdhanConfig,
  PrayerKey,
  getAdhanConfig,
  saveAdhanConfig,
  getAdhanVoiceById,
  playAdhanPreview,
  stopAdhanPreview,
} from '../utils/adhanManager';
import {
  calculatePrayerTimes,
  formatTime12HourAr,
} from '../utils/prayerTimes';
import { getSavedPrayerSettings } from '../utils/locationManager';
import { requestAppNotificationPermissionOnce } from '../utils/notificationSettings';

interface AdhanViewProps {
  onBack: () => void;
  prayerSettingsVersion: number;
  onConfigUpdated?: (config: AdhanConfig) => void;
  onPreviewFullScreenAdhan?: (prayerKey: PrayerKey) => void;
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



export const AdhanView: React.FC<AdhanViewProps> = ({
  onBack,
  prayerSettingsVersion,
  onConfigUpdated,
  onPreviewFullScreenAdhan,
}) => {
  const [config, setConfig] = useState<AdhanConfig>(() => getAdhanConfig());
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState<boolean>(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [notificationState, setNotificationState] = useState<
    NotificationPermission | 'unsupported'
  >(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  });

  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return () => {
      stopAdhanPreview();
    };
  }, []);

  useEffect(() => {
    if (!isDropdownOpen) return;
    const unregisterBack = backStack.register(() => {
      setIsDropdownOpen(false);
      return true;
    });
    const handlePointerDown = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsDropdownOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKey);
    return () => {
      unregisterBack();
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKey);
    };
  }, [isDropdownOpen]);

  const prayerSettings = useMemo(
    () => getSavedPrayerSettings(),
    [prayerSettingsVersion]
  );

  const todaySummary = useMemo(
    () =>
      calculatePrayerTimes(prayerSettings.city.lat, prayerSettings.city.lng, new Date(), {
        methodId: prayerSettings.methodId,
        countryCode: prayerSettings.city.countryCode,
        asrMethodId: prayerSettings.asrMethodId,
        timeZone: prayerSettings.city.timezone,
      }),
    [prayerSettings]
  );

  const selectedVoice = getAdhanVoiceById(config.selectedVoiceId);
  const effectiveFajrVoice =
    config.fajrVoiceId && config.fajrVoiceId !== 'same'
      ? getAdhanVoiceById(config.fajrVoiceId)
      : selectedVoice;

  const persistConfig = (next: AdhanConfig) => {
    setConfig(next);
    saveAdhanConfig(next);
    onConfigUpdated?.(next);
    window.dispatchEvent(new Event('rwr-adhan-config-updated'));
  };

  const handleToggleMaster = async () => {
    const nextEnabled = !config.masterEnabled;
    if (!nextEnabled) {
      stopAdhanPreview();
      setPlayingVoiceId(null);
      persistConfig({
        ...config,
        masterEnabled: false,
      });
      return;
    }

    const anyPrayerEnabled = PRAYER_META.some(({ key }) => config[key].enabled);
    const nextConfig: AdhanConfig = {
      ...config,
      masterEnabled: true,
      ...(anyPrayerEnabled
        ? {}
        : {
            fajr: { ...config.fajr, enabled: true },
            dhuhr: { ...config.dhuhr, enabled: true },
            asr: { ...config.asr, enabled: true },
            maghrib: { ...config.maghrib, enabled: true },
            isha: { ...config.isha, enabled: true },
          }),
    };
    persistConfig(nextConfig);

    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
      const result = await requestAppNotificationPermissionOnce();
      setNotificationState(result);
    }
  };

  const handleTogglePrayer = (key: PrayerKey) => {
    persistConfig({
      ...config,
      [key]: {
        ...config[key],
        enabled: !config[key].enabled,
      },
    });
  };

  const handleSelectVoice = (voiceId: string) => {
    const picked = getAdhanVoiceById(voiceId);
    // إذا اختار المستخدم صوت أذان فجر مخصص من القائمة، نعتمد اختياره أيضاً لصلاة الفجر
    const nextFajrVoiceId = picked.isFajrDedicated ? picked.id : config.fajrVoiceId;
    persistConfig({
      ...config,
      selectedVoiceId: picked.id,
      fajrVoiceId: nextFajrVoiceId,
      fajr: {
        ...config.fajr,
        voiceId: nextFajrVoiceId === 'same' ? picked.id : nextFajrVoiceId,
      },
      dhuhr: { ...config.dhuhr, voiceId: picked.id },
      asr: { ...config.asr, voiceId: picked.id },
      maghrib: { ...config.maghrib, voiceId: picked.id },
      isha: { ...config.isha, voiceId: picked.id },
    });
    setIsDropdownOpen(false);
  };

  const handleSelectFajrVoice = (fajrVoiceId: string) => {
    const resolvedFajrId = fajrVoiceId === 'same' ? config.selectedVoiceId : fajrVoiceId;
    persistConfig({
      ...config,
      fajrVoiceId,
      fajr: {
        ...config.fajr,
        voiceId: resolvedFajrId,
      },
    });
  };

  const handleVolumeChange = (volume: number) => {
    persistConfig({
      ...config,
      volume,
    });
  };

  const handlePlayToggle = (voiceId: string, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
    }
    setAudioError(null);

    if (playingVoiceId === voiceId) {
      stopAdhanPreview();
      setPlayingVoiceId(null);
      return;
    }

    setPlayingVoiceId(voiceId);
    playAdhanPreview(
      voiceId,
      false,
      config.volume,
      () => {
        setPlayingVoiceId(null);
      },
      {
        onError: () => {
          setPlayingVoiceId(null);
          setAudioError('تعذّر تشغيل صوت الأذان حالياً، تحقق من اتصال الإنترنت ثم أعد المحاولة.');
        },
      }
    );
  };

  const handleRequestNotifications = async () => {
    const result = await requestAppNotificationPermissionOnce();
    setNotificationState(result);
  };

  const enabledCount = config.masterEnabled
    ? PRAYER_META.filter(({ key }) => config[key].enabled).length
    : 0;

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

      {/* خيار تفعيل الأذان أو إيقافه كلياً */}
      <section
        aria-label="حالة الأذان العامة"
        className="rounded-[24px] border p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 shadow-[0_8px_24px_-16px_rgba(20,30,22,0.12)]"
        style={{
          backgroundColor: 'var(--theme-surface)',
          borderColor: 'var(--theme-border)',
        }}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0"
            style={{
              backgroundColor: config.masterEnabled
                ? 'var(--theme-primary-soft)'
                : 'var(--theme-reading-bg)',
              borderColor: 'var(--theme-border)',
              color: config.masterEnabled ? 'var(--theme-primary)' : 'var(--theme-text-muted)',
            }}
          >
            {config.masterEnabled ? (
              <Volume2 className="w-5 h-5" />
            ) : (
              <VolumeX className="w-5 h-5" />
            )}
          </div>
          <div className="min-w-0">
            <h3
              className="text-sm sm:text-base font-extrabold"
              style={{ color: 'var(--theme-text-heading)' }}
            >
              {config.masterEnabled ? 'تنبيه الأذان مفعّل' : 'الأذان متوقف كلياً'}
            </h3>
            <p className="text-xs font-medium" style={{ color: 'var(--theme-text-muted)' }}>
              {config.masterEnabled
                ? 'يؤذن التطبيق عند دخول وقت الصلوات المفعّلة بالصوت المختار.'
                : 'تم إيقاف الأذان لجميع الصلوات ويمكنك إعادة تفعيله في أي وقت.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          data-testid="adhan-master-toggle"
          onClick={handleToggleMaster}
          aria-pressed={config.masterEnabled}
          className="min-h-[42px] px-4 py-2 rounded-2xl border inline-flex items-center gap-2 text-xs sm:text-sm font-extrabold transition-all active:scale-95 cursor-pointer rwr-focus shrink-0"
          style={{
            backgroundColor: config.masterEnabled
              ? 'var(--theme-surface-alt)'
              : 'var(--theme-primary)',
            borderColor: config.masterEnabled ? 'var(--theme-border)' : 'var(--theme-primary)',
            color: config.masterEnabled ? 'var(--theme-text-heading)' : '#FFFFFF',
          }}
        >
          {config.masterEnabled ? (
            <>
              <BellOff className="w-4 h-4" />
              <span>إيقاف الأذان كلياً</span>
            </>
          ) : (
            <>
              <Bell className="w-4 h-4" />
              <span>تفعيل الأذان</span>
            </>
          )}
        </button>
      </section>

      {/* قائمة منسدلة مرتبة حسب الدولة لاختيار صوت الأذان مع زر تشغيل للتجربة بجانب كل اختيار */}
      <section
        aria-label="اختيار صوت الأذان حسب الدولة"
        className="rounded-[26px] border p-5 space-y-4 shadow-[0_10px_28px_-16px_rgba(20,30,22,0.14)]"
        style={{
          backgroundColor: 'var(--theme-surface)',
          borderColor: 'var(--theme-border)',
        }}
      >
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label
              className="text-sm sm:text-[15px] font-extrabold"
              style={{ color: 'var(--theme-text-heading)' }}
            >
              صوت الأذان (مرتّب حسب الدولة)
            </label>
            <span className="text-xs font-semibold" style={{ color: 'var(--theme-text-muted)' }}>
              {selectedVoice.countryGroup}
            </span>
          </div>

          {/* القائمة المنسدلة التفاعلية المرتبة حسب الدولة */}
          <div className="relative" ref={dropdownRef}>
            <div
              className="w-full rounded-2xl border p-2.5 flex items-center justify-between gap-2"
              style={{
                backgroundColor: 'var(--theme-reading-bg)',
                borderColor: isDropdownOpen ? 'var(--theme-primary)' : 'var(--theme-border)',
              }}
            >
              <button
                type="button"
                data-testid="adhan-voice-dropdown-trigger"
                onClick={() => setIsDropdownOpen((prev) => !prev)}
                aria-expanded={isDropdownOpen}
                aria-haspopup="listbox"
                className="flex-1 min-h-[40px] px-2 text-right flex items-center justify-between gap-2 cursor-pointer focus:outline-none min-w-0"
              >
                <div className="min-w-0">
                  <span
                    className="block text-sm font-extrabold truncate"
                    style={{ color: 'var(--theme-text-heading)' }}
                  >
                    {selectedVoice.name}
                  </span>
                  <span
                    className="block text-[11.5px] font-semibold"
                    style={{ color: 'var(--theme-accent-strong)' }}
                  >
                    {selectedVoice.countryGroup}
                    {selectedVoice.isFajrDedicated ? ' · أذان فجر مخصص' : ''}
                  </span>
                </div>
                <ChevronDown
                  className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                    isDropdownOpen ? 'rotate-180' : ''
                  }`}
                  style={{ color: 'var(--theme-text-muted)' }}
                />
              </button>

              <button
                type="button"
                data-testid="adhan-play-toggle"
                onClick={(e) => handlePlayToggle(selectedVoice.id, e)}
                aria-label={
                  playingVoiceId === selectedVoice.id
                    ? `إيقاف تجربة ${selectedVoice.name}`
                    : `تشغيل تجربة ${selectedVoice.name}`
                }
                className="min-h-[40px] px-3.5 py-2 rounded-xl inline-flex items-center gap-1.5 text-xs font-bold transition-all active:scale-95 cursor-pointer rwr-focus shrink-0"
                style={{
                  backgroundColor:
                    playingVoiceId === selectedVoice.id
                      ? 'var(--theme-accent-strong)'
                      : 'var(--theme-primary)',
                  color: '#FFFFFF',
                }}
              >
                {playingVoiceId === selectedVoice.id ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span>إيقاف</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>تجربة</span>
                  </>
                )}
              </button>
            </div>

            {/* محتوى القائمة المنسدلة المرتبة حسب الدول الست مع زر تشغيل بجانب كل اختيار */}
            {isDropdownOpen && (
              <div
                role="listbox"
                aria-label="قائمة أصوات الأذان حسب الدولة"
                data-testid="adhan-voice-dropdown-menu"
                className="mt-2 rounded-2xl border p-2.5 max-h-[380px] overflow-y-auto space-y-3 shadow-xl animate-fade-in"
                style={{
                  backgroundColor: 'var(--theme-surface)',
                  borderColor: 'var(--theme-border)',
                }}
              >
                {ADHAN_COUNTRY_GROUPS.map((group) => (
                  <div key={group.country} className="space-y-1.5">
                    <div
                      className="px-2.5 py-1 rounded-lg text-xs font-extrabold"
                      style={{
                        backgroundColor: 'var(--theme-surface-alt)',
                        color: 'var(--theme-accent-strong)',
                      }}
                    >
                      {group.country}
                    </div>

                    <div className="space-y-1">
                      {group.voices.map((voice) => {
                        const isSelected = voice.id === config.selectedVoiceId;
                        const isPlaying = playingVoiceId === voice.id;
                        return (
                          <div
                            key={voice.id}
                            role="option"
                            aria-selected={isSelected}
                            className="rounded-xl border px-3 py-2 flex items-center justify-between gap-2 transition-colors"
                            style={{
                              backgroundColor: isSelected
                                ? 'var(--theme-primary-soft)'
                                : 'var(--theme-reading-bg)',
                              borderColor: isSelected
                                ? 'var(--theme-primary)'
                                : 'var(--theme-border)',
                            }}
                          >
                            <button
                              type="button"
                              data-testid={`adhan-option-${voice.id}`}
                              onClick={() => handleSelectVoice(voice.id)}
                              className="flex-1 text-right min-w-0 flex items-center gap-2 cursor-pointer focus:outline-none py-1"
                            >
                              <span
                                className="text-xs sm:text-sm font-bold truncate"
                                style={{ color: 'var(--theme-text-heading)' }}
                              >
                                {voice.name}
                              </span>
                              {voice.isFajrDedicated && (
                                <span
                                  className="text-[10px] font-extrabold px-2 py-0.5 rounded-md shrink-0"
                                  style={{
                                    backgroundColor: 'var(--theme-accent-soft)',
                                    color: 'var(--theme-accent-strong)',
                                  }}
                                >
                                  أذان فجر
                                </span>
                              )}
                              {isSelected && (
                                <Check
                                  className="w-4 h-4 shrink-0 mr-auto"
                                  style={{ color: 'var(--theme-primary)' }}
                                />
                              )}
                            </button>

                            <button
                              type="button"
                              data-testid={`adhan-preview-${voice.id}`}
                              onClick={(e) => handlePlayToggle(voice.id, e)}
                              aria-label={
                                isPlaying
                                  ? `إيقاف تجربة ${voice.name}`
                                  : `تشغيل تجربة ${voice.name}`
                              }
                              className="min-h-[34px] px-2.5 py-1 rounded-lg border inline-flex items-center gap-1 text-xs font-bold transition-colors active:scale-95 cursor-pointer rwr-focus shrink-0"
                              style={{
                                backgroundColor: isPlaying
                                  ? 'var(--theme-accent-strong)'
                                  : 'var(--theme-surface)',
                                borderColor: isPlaying
                                  ? 'var(--theme-accent-strong)'
                                  : 'var(--theme-border)',
                                color: isPlaying ? '#FFFFFF' : 'var(--theme-primary)',
                              }}
                            >
                              {isPlaying ? (
                                <>
                                  <Square className="w-3 h-3 fill-current" />
                                  <span>إيقاف</span>
                                </>
                              ) : (
                                <>
                                  <Play className="w-3 h-3 fill-current" />
                                  <span>تشغيل</span>
                                </>
                              )}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {audioError && (
            <p className="text-xs font-semibold" style={{ color: 'var(--theme-accent-strong)' }}>
              {audioError}
            </p>
          )}
        </div>

        {/* خيار أذان الفجر المخصص لصلاة الفجر */}
        <div
          className="rounded-2xl border p-3.5 space-y-2.5"
          style={{
            backgroundColor: 'var(--theme-surface-alt)',
            borderColor: 'var(--theme-border)',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sunrise className="w-4 h-4 shrink-0" style={{ color: 'var(--theme-accent-strong)' }} />
              <span className="text-xs sm:text-sm font-extrabold" style={{ color: 'var(--theme-text-heading)' }}>
                صوت أذان الفجر المخصص
              </span>
            </div>
            <span className="text-[11px] font-bold" style={{ color: 'var(--theme-primary)' }}>
              المعتمد للفجر: {effectiveFajrVoice.name}
            </span>
          </div>

          <div className="space-y-1.5">
            <label
              className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2 cursor-pointer"
              style={{
                backgroundColor:
                  config.fajrVoiceId === 'same'
                    ? 'var(--theme-primary-soft)'
                    : 'var(--theme-surface)',
                borderColor:
                  config.fajrVoiceId === 'same' ? 'var(--theme-primary)' : 'var(--theme-border)',
              }}
            >
              <span className="flex items-center gap-2 text-xs font-bold" style={{ color: 'var(--theme-text-heading)' }}>
                <input
                  type="radio"
                  name="fajr-adhan-voice"
                  checked={config.fajrVoiceId === 'same'}
                  onChange={() => handleSelectFajrVoice('same')}
                  className="accent-[var(--theme-primary)]"
                />
                <span>استخدام نفس صوت الأذان المختار ({selectedVoice.name})</span>
              </span>
            </label>

            {FAJR_DEDICATED_VOICES.map((fajrVoice) => {
              const isSelectedFajr = config.fajrVoiceId === fajrVoice.id;
              const isPlayingFajr = playingVoiceId === fajrVoice.id;
              return (
                <div
                  key={fajrVoice.id}
                  className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2"
                  style={{
                    backgroundColor: isSelectedFajr
                      ? 'var(--theme-primary-soft)'
                      : 'var(--theme-surface)',
                    borderColor: isSelectedFajr ? 'var(--theme-primary)' : 'var(--theme-border)',
                  }}
                >
                  <label className="flex-1 flex items-center gap-2 text-xs font-bold cursor-pointer min-w-0">
                    <input
                      type="radio"
                      name="fajr-adhan-voice"
                      checked={isSelectedFajr}
                      onChange={() => handleSelectFajrVoice(fajrVoice.id)}
                      className="accent-[var(--theme-primary)]"
                    />
                    <span className="truncate" style={{ color: 'var(--theme-text-heading)' }}>
                      {fajrVoice.name} ({fajrVoice.countryGroup})
                    </span>
                  </label>

                  <button
                    type="button"
                    onClick={(e) => handlePlayToggle(fajrVoice.id, e)}
                    className="min-h-[32px] px-2.5 py-1 rounded-lg border inline-flex items-center gap-1 text-xs font-bold cursor-pointer rwr-focus shrink-0"
                    style={{
                      backgroundColor: isPlayingFajr
                        ? 'var(--theme-accent-strong)'
                        : 'var(--theme-reading-bg)',
                      borderColor: isPlayingFajr
                        ? 'var(--theme-accent-strong)'
                        : 'var(--theme-border)',
                      color: isPlayingFajr ? '#FFFFFF' : 'var(--theme-primary)',
                    }}
                  >
                    {isPlayingFajr ? (
                      <>
                        <Square className="w-3 h-3 fill-current" />
                        <span>إيقاف</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3 h-3 fill-current" />
                        <span>تجربة</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* مستوى الصوت */}
        <div
          className="rounded-2xl border p-3.5"
          style={{
            backgroundColor: 'var(--theme-reading-bg)',
            borderColor: 'var(--theme-border)',
          }}
        >
          <label className="flex items-center gap-3">
            <Volume2 className="w-4 h-4 shrink-0" style={{ color: 'var(--theme-primary)' }} />
            <span className="text-xs font-bold shrink-0" style={{ color: 'var(--theme-text-muted)' }}>
              مستوى الصوت
            </span>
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

        {/* إذن إشعارات الأذان والهاتف مغلق + معاينة شاشة الأذان الكاملة */}
        <div className="space-y-2.5 pt-1">
          {notificationState !== 'unsupported' && (
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div
                  className="flex items-center gap-2 text-xs font-semibold"
                  style={{ color: 'var(--theme-text-muted)' }}
                >
                  <Bell className="w-4 h-4 shrink-0" style={{ color: 'var(--theme-accent-strong)' }} />
                  <span>
                    {notificationState === 'granted'
                      ? 'إشعارات الأذان على شاشة القفل مفعّلة.'
                      : notificationState === 'denied'
                        ? 'إشعارات المتصفح محظورة حالياً من إعدادات المتصفح أو النظام.'
                        : 'فعّل الإشعارات ليصلك تنبيه الأذان والشاشة مطفأة.'}
                  </span>
                </div>
                {notificationState === 'default' && (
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
              {notificationState === 'denied' && (
                <p className="text-[11px] leading-relaxed pr-6" style={{ color: 'var(--theme-text-muted)' }}>
                  لإعادة التفعيل: افتح إعدادات الموقع في المتصفح (أيقونة القفل بجانب العنوان) أو إعدادات إشعارات التطبيق في النظام واختر «السماح بالإشعارات».
                </p>
              )}
            </div>
          )}

          {onPreviewFullScreenAdhan && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div
                className="flex items-center gap-2 text-[11.5px] font-medium"
                style={{ color: 'var(--theme-text-muted)' }}
              >
                <Smartphone className="w-4 h-4 shrink-0" style={{ color: 'var(--theme-primary)' }} />
                <span>لأفضل أداء للأذان والهاتف مقفل، ثبّت التطبيق على الشاشة الرئيسية وفعّل الإشعارات.</span>
              </div>
              <button
                type="button"
                data-testid="preview-fullscreen-adhan-btn"
                onClick={() => onPreviewFullScreenAdhan('maghrib')}
                className="min-h-[36px] px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer rwr-focus shrink-0"
                style={{
                  backgroundColor: 'var(--theme-surface-alt)',
                  borderColor: 'var(--theme-border)',
                  color: 'var(--theme-text-heading)',
                }}
              >
                تجربة شاشة الأذان الكاملة
              </button>
            </div>
          )}
        </div>
      </section>

      {/* تفعيل/إيقاف التنبيه لكل صلاة */}
      <section
        aria-label="تنبيهات الصلوات الخمس"
        className={`rounded-[26px] border p-4 sm:p-5 space-y-3 shadow-[0_8px_24px_-16px_rgba(20,30,22,0.12)] transition-opacity ${
          config.masterEnabled ? 'opacity-100' : 'opacity-55'
        }`}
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
            const isEnabled = config.masterEnabled && config[key].enabled;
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
                    <p
                      className="text-xs font-semibold tabular-nums"
                      style={{ color: 'var(--theme-text-muted)' }}
                    >
                      {prayerItem ? formatTime12HourAr(prayerItem.timeStr) : ''}
                      {key === 'fajr' && config.fajrVoiceId !== 'same'
                        ? ` · ${effectiveFajrVoice.name}`
                        : ''}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!config.masterEnabled}
                  onClick={() => handleTogglePrayer(key)}
                  aria-pressed={isEnabled}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl border inline-flex items-center gap-1.5 text-xs font-bold transition-colors cursor-pointer rwr-focus shrink-0 disabled:cursor-not-allowed"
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
    </div>
  );
};
