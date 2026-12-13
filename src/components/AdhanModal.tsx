import React, { useState, useEffect } from 'react';
import {
  X,
  Volume2,
  VolumeX,
  Play,
  Square,
  MapPin,
  Smartphone,
  Sliders,
  Download,
  Bell,
  BellOff,
  Clock,
  Info,
  Check,
  ArrowRight
} from 'lucide-react';
import {
  MUEZZINS,
  AdhanConfig,
  AdhanMode,
  PrayerKey,
  getAdhanConfig,
  saveAdhanConfig,
  playAdhanPreview,
  stopAdhanPreview
} from '../utils/adhanManager';
import { toArabicDigits } from '../utils/arabicNumbers';
import { RuhCardEmblem } from './RuhCardEmblem';

interface AdhanModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AdhanModal: React.FC<AdhanModalProps> = ({ isOpen, onClose }) => {
  const [config, setConfig] = useState<AdhanConfig>(() => getAdhanConfig());
  const [playingVoiceKey, setPlayingVoiceKey] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'prayers' | 'muezzins' | 'settings'>('prayers');
  const [downloadedVoices, setDownloadedVoices] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('rwr_downloaded_adhans_v1');
      return raw ? JSON.parse(raw) : ['ali-mulla'];
    } catch {
      return ['ali-mulla'];
    }
  });

  useEffect(() => {
    if (isOpen) {
      setConfig(getAdhanConfig());
    } else {
      stopAdhanPreview();
      setPlayingVoiceKey(null);
    }
    return () => {
      stopAdhanPreview();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handlePlayToggle = (voiceId: string, isFajr: boolean = false, customKey?: string) => {
    const key = customKey || `${voiceId}-${isFajr ? 'fajr' : 'reg'}`;
    if (playingVoiceKey === key) {
      stopAdhanPreview();
      setPlayingVoiceKey(null);
    } else {
      setPlayingVoiceKey(key);
      playAdhanPreview(voiceId, isFajr, config.volume, () => {
        setPlayingVoiceKey(null);
      });
    }
  };

  const handleUpdateConfig = (newConfig: AdhanConfig) => {
    setConfig(newConfig);
    saveAdhanConfig(newConfig);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('rwr-adhan-config-updated'));
    }
  };

  // تفعيل أو إلغاء تفعيل تنبيه الأذان لكل صلاة بشكل مستقل تماماً وحفظه محلياً
  const handleTogglePrayerEnabled = (prayerKey: PrayerKey) => {
    setConfig((prev) => {
      const currentPrayer = prev[prayerKey];
      const nextEnabled = !currentPrayer.enabled;

      // إيقاف المعاينة الصوتية لهذه الصلاة إذا تم تعطيل تنبيهها أثناء التشغيل
      if (!nextEnabled && playingVoiceKey === `prayer-${prayerKey}`) {
        stopAdhanPreview();
        setPlayingVoiceKey(null);
      }

      const updated: AdhanConfig = {
        ...prev,
        [prayerKey]: {
          ...currentPrayer,
          enabled: nextEnabled
        }
      };
      saveAdhanConfig(updated);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('rwr-adhan-config-updated'));
      }
      return updated;
    });
  };

  // تغيير صوت المؤذن لصلاة محددة بشكل مستقل وحفظه محلياً
  const handleChangePrayerVoice = (prayerKey: PrayerKey, voiceId: string) => {
    setConfig((prev) => {
      const updated: AdhanConfig = {
        ...prev,
        [prayerKey]: {
          ...prev[prayerKey],
          voiceId
        }
      };
      saveAdhanConfig(updated);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('rwr-adhan-config-updated'));
      }
      return updated;
    });
  };

  // تغيير وضع تنبيه الصلاة (أذان كامل / تكبيرتان / صامت) بشكل مستقل وحفظه محلياً
  const handleChangePrayerMode = (prayerKey: PrayerKey, mode: AdhanMode) => {
    setConfig((prev) => {
      const updated: AdhanConfig = {
        ...prev,
        [prayerKey]: {
          ...prev[prayerKey],
          mode
        }
      };
      saveAdhanConfig(updated);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('rwr-adhan-config-updated'));
      }
      return updated;
    });
  };

  const handleToggleDownload = (voiceId: string) => {
    let updated: string[];
    if (downloadedVoices.includes(voiceId)) {
      updated = downloadedVoices.filter((id) => id !== voiceId);
    } else {
      updated = [...downloadedVoices, voiceId];
    }
    setDownloadedVoices(updated);
    localStorage.setItem('rwr_downloaded_adhans_v1', JSON.stringify(updated));
  };

  const testVibration = () => {
    if ('vibrate' in navigator) {
      navigator.vibrate([200, 100, 200, 100, 300]);
    }
  };

  const prayersList: Array<{
    key: PrayerKey;
    name: string;
    shortName: string;
    isFajr: boolean;
  }> = [
    { key: 'fajr', name: 'أذان الفجر', shortName: 'الفجر', isFajr: true },
    { key: 'dhuhr', name: 'أذان الظهر', shortName: 'الظهر', isFajr: false },
    { key: 'asr', name: 'أذان العصر', shortName: 'العصر', isFajr: false },
    { key: 'maghrib', name: 'أذان المغرب', shortName: 'المغرب', isFajr: false },
    { key: 'isha', name: 'أذان العشاء', shortName: 'العشاء', isFajr: false }
  ];

  const enabledPrayersCount = prayersList.filter(({ key }) => config[key].enabled).length;
  const audiblePrayersCount = prayersList.filter(
    ({ key }) => config[key].enabled && config[key].mode !== 'silent'
  ).length;

  const getModeLabel = (enabled: boolean, mode: AdhanMode): string => {
    if (!enabled) return 'التنبيه معطل';
    if (mode === 'full') return 'صوت مفعل (أذان كامل)';
    if (mode === 'short') return 'صوت مفعل (تكبيرتان)';
    return 'صامت (إشعار بدون صوت)';
  };

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 bg-[#F6F2E9] dark:bg-[#0C1815] text-[#1C1B18] dark:text-[#F6F2E9] overflow-y-auto overflow-x-hidden flex flex-col animate-fade-in font-sans transition-colors"
      role="dialog"
      aria-modal="true"
      aria-labelledby="adhan-studio-title"
    >
      {/* ترويسة الصفحة الثابتة */}
      <header className="sticky top-0 z-30 bg-[#0F2E26]/95 dark:bg-[#051C14]/95 backdrop-blur-md border-b border-[#D8D1C0] px-3 sm:px-6 py-3 shadow-md">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => {
                stopAdhanPreview();
                setPlayingVoiceKey(null);
                onClose();
              }}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-[#F6F2E9] text-xs font-bold flex items-center gap-1.5 border border-[#C59B27]/55 transition shrink-0 rwr-focus"
              title="العودة للرئيسية"
              aria-label="العودة للرئيسية"
            >
              <ArrowRight className="w-4 h-4 text-[#C59B27]" />
              <span>العودة</span>
            </button>

            <RuhCardEmblem variant="adhan-minaret" size="sm" />

            <div className="min-w-0 flex-1">
              <h3
                id="adhan-studio-title"
                className="font-bold text-sm sm:text-base text-[#F6F2E9] font-surah-title truncate"
              >
                استوديو الأذان والمؤذنين والتنبيهات
              </h3>
              <p className="text-[11px] text-[#B8B3A6] font-medium truncate">
                تخصيص مستقل لكل صلاة • الحرمين الشريفين والمسجد الأقصى
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              stopAdhanPreview();
              setPlayingVoiceKey(null);
              onClose();
            }}
            className="w-9 h-9 rounded-xl flex items-center justify-center bg-white/10 text-[#B8B3A6] hover:bg-[#A82A2A]/25 hover:text-red-300 transition rwr-focus shrink-0"
            title="إغلاق النافذة"
            aria-label="إغلاق النافذة"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* محتوى الصفحة الكاملة القابل للتمرير */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-4">
        {/* شريط التبويبات المتجاوب */}
        <div className="p-2 rounded-2xl border border-[#D8D1C0] dark:border-[#243B34] bg-[#FAF7F0] dark:bg-[#0F2E26]/80 grid grid-cols-3 gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('prayers')}
            className={`py-2 px-2 rounded-xl text-[11px] sm:text-xs font-bold transition flex items-center justify-center gap-1.5 rwr-focus min-h-[40px] ${
              activeTab === 'prayers'
                ? 'bg-[#059669] text-[#F6F2E9] shadow-xs ring-1 ring-[#C59B27]/50'
                : 'bg-[#F6F2E9] dark:bg-[#0C1815] text-[#1C1B18] dark:text-[#B8B3A6] hover:text-[#0F2E26] dark:hover:text-[#F6F2E9]'
            }`}
          >
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">تنبيه كل صلاة</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('muezzins')}
            className={`py-2 px-2 rounded-xl text-[11px] sm:text-xs font-bold transition flex items-center justify-center gap-1.5 rwr-focus min-h-[40px] ${
              activeTab === 'muezzins'
                ? 'bg-[#059669] text-[#F6F2E9] shadow-xs ring-1 ring-[#C59B27]/50'
                : 'bg-[#F6F2E9] dark:bg-[#0C1815] text-[#1C1B18] dark:text-[#B8B3A6] hover:text-[#0F2E26] dark:hover:text-[#F6F2E9]'
            }`}
          >
            <Volume2 className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">المؤذنون ({toArabicDigits(MUEZZINS.length)})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`py-2 px-2 rounded-xl text-[11px] sm:text-xs font-bold transition flex items-center justify-center gap-1.5 rwr-focus min-h-[40px] ${
              activeTab === 'settings'
                ? 'bg-[#059669] text-[#F6F2E9] shadow-xs ring-1 ring-[#C59B27]/50'
                : 'bg-[#F6F2E9] dark:bg-[#0C1815] text-[#1C1B18] dark:text-[#B8B3A6] hover:text-[#0F2E26] dark:hover:text-[#F6F2E9]'
            }`}
          >
            <Sliders className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">الصوت والاهتزاز</span>
          </button>
        </div>
          
          {/* بطاقة ملخص حالة الصوت والتنبيهات الحالية مع أزرار التبديل السريع المستقل لكل صلاة */}
          <div className="bg-[#FAF7F0] dark:bg-[#0F2E26]/80 border border-[#D8D1C0] dark:border-[#243B34] rounded-2xl p-3.5 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                {audiblePrayersCount > 0 ? (
                  <Volume2 className="w-4 h-4 text-[#059669] dark:text-[#D4AF47] shrink-0" />
                ) : (
                  <VolumeX className="w-4 h-4 text-[#C59B27] shrink-0" />
                )}
                <div className="min-w-0">
                  <span className="font-bold text-[#0F2E26] dark:text-[#F6F2E9] block">
                    حالة التنبيهات المحفوظة: {toArabicDigits(enabledPrayersCount)} من ٥ فرائض مفعلة ({toArabicDigits(audiblePrayersCount)} بصوت مسموع)
                  </span>
                  <span className="text-[11px] text-[#545149] dark:text-[#B8B3A6]">
                    مستوى الصوت: {toArabicDigits(config.volume)}٪ · الاهتزاز: {config.vibrationEnabled ? 'مفعل' : 'معطل'}
                  </span>
                </div>
              </div>

              {playingVoiceKey && (
                <button
                  type="button"
                  onClick={() => {
                    stopAdhanPreview();
                    setPlayingVoiceKey(null);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-[#A82A2A] text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition rwr-focus"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>إيقاف المعاينة الصوتية</span>
                </button>
              )}
            </div>

            {/* شريط التحكم المستقل السريع في الفرائض الخمس */}
            <div className="grid grid-cols-5 gap-1.5 pt-2 border-t border-[#D8D1C0] dark:border-[#243B34]">
              {prayersList.map(({ key, shortName }) => {
                const isEnabled = config[key].enabled;
                return (
                  <button
                    key={`quick-${key}`}
                    type="button"
                    onClick={() => handleTogglePrayerEnabled(key)}
                    aria-pressed={isEnabled}
                    title={`${isEnabled ? 'إلغاء تفعيل' : 'تفعيل'} تنبيه أذان ${shortName}`}
                    className={`py-1.5 px-1 rounded-xl text-[11px] font-bold border transition flex flex-col items-center justify-center gap-0.5 rwr-focus ${
                      isEnabled
                        ? 'bg-[#059669] text-[#F6F2E9] border-[#059669] dark:border-[#D4AF47]/40 shadow-2xs'
                        : 'bg-[#F6F2E9] dark:bg-[#0C1815] text-[#545149] dark:text-[#B8B3A6] border-[#D8D1C0] dark:border-[#243B34] opacity-75'
                    }`}
                  >
                    <div className="flex items-center gap-1">
                      {isEnabled ? (
                        <Bell className="w-3 h-3 text-[#C59B27] shrink-0" />
                      ) : (
                        <BellOff className="w-3 h-3 opacity-60 shrink-0" />
                      )}
                      <span>{shortName}</span>
                    </div>
                    <span className="text-[9px] opacity-90">
                      {isEnabled ? 'مفعل' : 'معطل'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* التبويب الأول: تخصيص أذان وتنبيه كل صلاة بصورة مستقلة */}
          {activeTab === 'prayers' && (
            <div className="space-y-3">
              <div className="bg-[#FAF7F0]/70 dark:bg-[#0F2E26]/50 border border-[#D8D1C0] dark:border-[#243B34] rounded-2xl p-3 text-xs text-[#545149] dark:text-[#B8B3A6] flex items-start gap-2">
                <Info className="w-4 h-4 text-[#059669] dark:text-[#D4AF47] shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  يمكنك ضبط كل فريضة بصورة مستقلة تماماً (تفعيل أو تعطيل التنبيه، اختيار المؤذن، أو اختيار الوضع الصامت). تُحفظ إعداداتك محلياً كما اخترتها دون أي تغيير تلقائي.
                </p>
              </div>

              {prayersList.map(({ key, name, isFajr }) => {
                const pSetting = config[key];
                const previewKey = `prayer-${key}`;
                const isPreviewingThis = playingVoiceKey === previewKey;

                return (
                  <div
                    key={key}
                    className={`rounded-2xl p-3.5 sm:p-4 border-2 transition space-y-3 ${
                      pSetting.enabled
                        ? 'bg-white dark:bg-[#0F2E26]/70 border-[#D8D1C0] dark:border-[#D4AF47]/40 shadow-xs'
                        : 'bg-[#FAF7F0]/60 dark:bg-[#071D15] border-[#D8D1C0] dark:border-[#4F936C]/20 opacity-85'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                            !pSetting.enabled
                              ? 'bg-[#41574B]/15 text-[#545149] dark:text-[#B8B3A6]'
                              : pSetting.mode === 'silent'
                              ? 'bg-[#C59B27]/15 text-[#C59B27] dark:text-[#D4AF47]'
                              : 'bg-[#059669] text-[#F6F2E9]'
                          }`}
                        >
                          {!pSetting.enabled ? (
                            <BellOff className="w-4 h-4" />
                          ) : pSetting.mode === 'silent' ? (
                            <VolumeX className="w-4 h-4" />
                          ) : (
                            <Volume2 className="w-4 h-4" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-sm sm:text-base text-[#0F2E26] dark:text-[#F6F2E9] font-surah-title">
                              {name}
                            </span>
                            {isFajr && (
                              <span className="text-[10px] text-[#059669] dark:text-[#D4AF47] font-semibold">
                                · يتضمن «الصلاة خير من النوم»
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] font-semibold text-[#545149] dark:text-[#B8B3A6] block">
                            {getModeLabel(pSetting.enabled, pSetting.mode)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={pSetting.enabled}
                          aria-label={`تبديل حالة ${name}`}
                          onClick={() => handleTogglePrayerEnabled(key)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition rwr-focus min-h-[36px] flex items-center gap-1.5 cursor-pointer active:scale-95 ${
                            pSetting.enabled
                              ? 'bg-[#059669] text-[#F6F2E9] border-[#059669]'
                              : 'bg-[#FAF7F0] dark:bg-[#142621] text-[#545149] dark:text-[#B8B3A6] border-[#D8D1C0] dark:border-[#243B34]'
                          }`}
                        >
                          {pSetting.enabled ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>مفعل</span>
                            </>
                          ) : (
                            <>
                              <BellOff className="w-3.5 h-3.5 opacity-75" />
                              <span>معطل (اضغط للتفعيل)</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {pSetting.enabled && (
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-2 border-t border-[#D8D1C0] dark:border-[#243B34] items-end">
                        <div className="sm:col-span-5">
                          <label
                            htmlFor={`muezzin-${key}`}
                            className="block text-[11px] font-bold text-[#545149] dark:text-[#B8B3A6] mb-1"
                          >
                            المؤذن المختار:
                          </label>
                          <select
                            id={`muezzin-${key}`}
                            value={pSetting.voiceId}
                            onChange={(e) => handleChangePrayerVoice(key, e.target.value)}
                            className="w-full px-3 py-2 bg-[#F6F2E9] dark:bg-[#0C1815] border border-[#D8D1C0] dark:border-[#D4AF47]/40 rounded-xl text-xs font-bold text-[#0F2E26] dark:text-[#F6F2E9] focus:outline-none rwr-focus"
                          >
                            {MUEZZINS.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.name} ({m.city})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="sm:col-span-5">
                          <label
                            htmlFor={`mode-${key}`}
                            className="block text-[11px] font-bold text-[#545149] dark:text-[#B8B3A6] mb-1"
                          >
                            خيار الصوت أو الكتم:
                          </label>
                          <select
                            id={`mode-${key}`}
                            value={pSetting.mode}
                            onChange={(e) => handleChangePrayerMode(key, e.target.value as AdhanMode)}
                            className="w-full px-3 py-2 bg-[#F6F2E9] dark:bg-[#0C1815] border border-[#D8D1C0] dark:border-[#D4AF47]/40 rounded-xl text-xs font-bold text-[#0F2E26] dark:text-[#F6F2E9] focus:outline-none rwr-focus"
                          >
                            <option value="full">تفعيل الصوت: أذان كامل بصوت المؤذن</option>
                            <option value="short">تفعيل الصوت: تكبيرتان فقط (مختصر)</option>
                            <option value="silent">تعطيل الصوت: صامت مع إشعار واهتزاز</option>
                          </select>
                        </div>

                        <div className="sm:col-span-2">
                          <button
                            type="button"
                            onClick={() => handlePlayToggle(pSetting.voiceId, isFajr, previewKey)}
                            className={`w-full py-2 px-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition rwr-focus min-h-[36px] ${
                              isPreviewingThis
                                ? 'bg-[#A82A2A] text-white'
                                : 'bg-[#FAF7F0] dark:bg-[#142621] hover:bg-[#059669] hover:text-[#F6F2E9] text-[#0F2E26] dark:text-[#D4AF47] border border-[#D8D1C0] dark:border-[#D4AF47]/40'
                            }`}
                            title="معاينة صوت المؤذن لهذه الصلاة"
                          >
                            {isPreviewingThis ? (
                              <>
                                <Square className="w-3.5 h-3.5 fill-current shrink-0" />
                                <span>إيقاف</span>
                              </>
                            ) : (
                              <>
                                <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                                <span>معاينة</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* التبويب الثاني: مكتبة المؤذنين والاسماع المباشر */}
          {activeTab === 'muezzins' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {MUEZZINS.map((m) => {
                const regKey = `${m.id}-reg`;
                const fajrKey = `${m.id}-fajr`;
                const isPlayingReg = playingVoiceKey === regKey;
                const isPlayingFajr = playingVoiceKey === fajrKey;
                const isDownloaded = downloadedVoices.includes(m.id);

                return (
                  <div
                    key={m.id}
                    className="min-w-0 bg-white dark:bg-[#0F2E26]/70 border-2 border-[#D8D1C0] dark:border-[#D4AF47]/40 rounded-2xl p-4 shadow-xs space-y-3 transition"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <h4 className="font-bold text-base text-[#0F2E26] dark:text-[#F6F2E9] font-surah-title truncate">
                          {m.name}
                        </h4>
                        <div className="flex items-center gap-1 text-xs text-[#059669] dark:text-[#D4AF47] font-semibold mt-0.5">
                          <MapPin className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{m.location} · {m.city}</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleDownload(m.id)}
                        className={`p-2 rounded-xl text-xs border transition shrink-0 rwr-focus ${
                          isDownloaded
                            ? 'bg-[#059669]/15 border-[#059669] text-[#059669] dark:text-[#D4AF47]'
                            : 'bg-[#FAF7F0] dark:bg-[#142621] border-[#D8D1C0] dark:border-[#243B34] text-[#545149] dark:text-[#B8B3A6]'
                        }`}
                        title={isDownloaded ? 'محفوظ في قائمة المفضلة المحلية' : 'حفظ في القائمة المحلية'}
                        aria-label={isDownloaded ? 'محفوظ محلياً' : 'حفظ محلياً'}
                      >
                        <Download className="w-4 h-4" />
                      </button>
                    </div>

                    <p className="text-xs text-[#545149] dark:text-[#B8B3A6] leading-relaxed bg-[#F6F2E9] dark:bg-[#0C1815] p-3 rounded-xl border border-[#D8D1C0] dark:border-[#243B34]">
                      {m.description}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handlePlayToggle(m.id, false, regKey)}
                        className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition rwr-focus min-h-[38px] ${
                          isPlayingReg
                            ? 'bg-[#A82A2A] text-white'
                            : 'bg-[#059669] hover:bg-[#047857] text-[#F6F2E9]'
                        }`}
                      >
                        {isPlayingReg ? (
                          <Square className="w-3.5 h-3.5 fill-current shrink-0" />
                        ) : (
                          <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                        )}
                        <span>{isPlayingReg ? 'إيقاف' : 'الأذان المعتاد'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handlePlayToggle(m.id, true, fajrKey)}
                        className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition rwr-focus min-h-[38px] ${
                          isPlayingFajr
                            ? 'bg-[#A82A2A] text-white border-[#A82A2A]'
                            : 'bg-[#FAF7F0] dark:bg-[#142621] text-[#0F2E26] dark:text-[#D4AF47] border-[#D8D1C0] dark:border-[#D4AF47]/40 hover:border-[#059669]'
                        }`}
                        title="سماع صيغة أذان الفجر"
                      >
                        {isPlayingFajr ? (
                          <Square className="w-3.5 h-3.5 fill-current shrink-0" />
                        ) : (
                          <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                        )}
                        <span>أذان الفجر</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* التبويب الثالث: إعدادات مستوى الصوت والاهتزاز والتنبيه المسبق */}
          {activeTab === 'settings' && (
            <div className="space-y-4">
              
              {/* التحكم بمستوى الصوت */}
              <div className="bg-white dark:bg-[#0F2E26]/70 border border-[#D8D1C0] dark:border-[#243B34] rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="adhan-volume-range" className="font-bold text-[#0F2E26] dark:text-[#F6F2E9] flex items-center gap-1.5">
                    <Volume2 className="w-4 h-4 text-[#059669] dark:text-[#D4AF47]" />
                    <span>مستوى صوت الأذان والمعاينة:</span>
                  </label>
                  <span className="font-mono text-[#059669] dark:text-[#D4AF47] font-bold text-sm">
                    {toArabicDigits(config.volume)}٪
                  </span>
                </div>
                <input
                  id="adhan-volume-range"
                  type="range"
                  min="10"
                  max="100"
                  step="5"
                  value={config.volume}
                  onChange={(e) => {
                    const vol = Number(e.target.value);
                    handleUpdateConfig({ ...config, volume: vol });
                  }}
                  className="w-full accent-[#087A52] dark:accent-[#C5A45E] cursor-pointer touch-none"
                />
              </div>

              {/* الاهتزاز */}
              <div className="bg-white dark:bg-[#0F2E26]/70 border border-[#D8D1C0] dark:border-[#243B34] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5 min-w-0 flex-1">
                  <span className="font-bold text-sm text-[#0F2E26] dark:text-[#F6F2E9] flex items-center gap-1.5">
                    <Smartphone className="w-4 h-4 text-[#059669] dark:text-[#D4AF47] shrink-0" />
                    <span>الاهتزاز عند التنبيه:</span>
                  </span>
                  <p className="text-xs text-[#545149] dark:text-[#B8B3A6]">
                    تفعيل الاهتزاز على الأجهزة الداعمة مع الأذان أو في الوضع الصامت
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={testVibration}
                    className="px-3 py-1.5 rounded-xl bg-[#FAF7F0] dark:bg-[#142621] border border-[#D8D1C0] dark:border-[#D4AF47]/40 text-xs font-semibold text-[#0F2E26] dark:text-[#B8B3A6] hover:text-[#059669] rwr-focus"
                  >
                    تجربة
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateConfig({ ...config, vibrationEnabled: !config.vibrationEnabled })
                    }
                    aria-pressed={config.vibrationEnabled}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition rwr-focus min-h-[36px] ${
                      config.vibrationEnabled
                        ? 'bg-[#059669] text-[#F6F2E9] border-[#059669]'
                        : 'bg-[#FAF7F0] dark:bg-[#142621] text-[#545149] dark:text-[#B8B3A6] border-[#D8D1C0]'
                    }`}
                  >
                    {config.vibrationEnabled ? 'مفعل' : 'معطل'}
                  </button>
                </div>
              </div>

              {/* تنبيه الاستعداد المسبق */}
              <div className="bg-white dark:bg-[#0F2E26]/70 border border-[#D8D1C0] dark:border-[#243B34] rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs text-[#0F2E26] dark:text-[#F6F2E9] font-bold">
                  <Bell className="w-4 h-4 text-[#059669] dark:text-[#D4AF47] shrink-0" />
                  <span>تنبيه الاستعداد المسبق قبل دخول الوقت:</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-xs">
                  {[
                    { value: 0, label: 'معطل' },
                    { value: 5, label: 'قبل ٥ دقائق' },
                    { value: 10, label: 'قبل ١٠ دقائق' },
                    { value: 15, label: 'قبل ١٥ دقيقة' }
                  ].map((item) => (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() =>
                        handleUpdateConfig({ ...config, preAdhanReminderMinutes: item.value })
                      }
                      className={`py-2 px-2 rounded-xl text-center border-2 transition font-bold rwr-focus min-h-[38px] ${
                        config.preAdhanReminderMinutes === item.value
                          ? 'bg-[#059669] text-[#F6F2E9] border-[#059669] dark:border-[#D4AF47]'
                          : 'bg-[#F6F2E9] dark:bg-[#0C1815] border-[#D8D1C0] dark:border-[#243B34] text-[#545149] dark:text-[#B8B3A6]'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* تنويه تقني صادق حول بيئة المتصفح دون ادعاءات خلفية غير محققة */}
              <div className="bg-[#FAF7F0] dark:bg-[#0F2E26]/60 border border-[#D8D1C0] dark:border-[#243B34] rounded-2xl p-3.5 text-xs text-[#545149] dark:text-[#B8B3A6] flex items-start gap-2.5">
                <Info className="w-4 h-4 text-[#059669] dark:text-[#D4AF47] shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  <strong className="text-[#0F2E26] dark:text-[#F6F2E9]">توضيح تقني:</strong> تعمل المعاينة الصوتية والتنبيهات أثناء فتح التطبيق في المتصفح وفق صلاحيات الصوت والإشعارات الممنوحة من جهازك، وتُحفظ تفضيلاتك محلياً في المتصفح دون تغيير تلقائي.
                </p>
              </div>

            </div>
          )}

      </main>

      {/* تذييل الصفحة */}
      <footer className="mt-auto border-t border-[#D8D1C0] dark:border-[#243B34] bg-[#FAF7F0] dark:bg-[#051C14] px-4 py-3">
        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs text-[#545149] dark:text-[#B8B3A6]">
          <span className="text-[11px] sm:text-xs font-medium">
            تُحفظ إعدادات المؤذنين والتنبيهات محلياً في جهازك كما اخترتها
          </span>
          <button
            type="button"
            onClick={() => {
              stopAdhanPreview();
              setPlayingVoiceKey(null);
              onClose();
            }}
            className="px-5 py-2 rounded-xl bg-[#059669] hover:bg-[#047857] text-[#F6F2E9] font-bold text-xs transition shadow-xs rwr-focus min-h-[38px]"
          >
            حفظ والعودة للرئيسية
          </button>
        </div>
      </footer>
    </div>
  );
};
