import React, { useState, useEffect, useRef } from 'react';
import { Sun, Moon, Palette, Check, Volume2, Square, Play, X } from 'lucide-react';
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
  CalculationMethodId,
  AsrMethodId,
  calculatePrayerTimes,
} from './utils/prayerTimes';
import {
  PrayerKey,
  getAdhanConfig,
  playAdhanPreview,
  stopAdhanPreview,
} from './utils/adhanManager';
import { HadithBookId } from './data/canonicalHadiths';
import { Dashboard } from './components/Dashboard';
import { AzkarView } from './components/AzkarView';
import { SeerahView } from './components/SeerahView';
import { QiblaView } from './components/QiblaView';
import { HadithBookView } from './components/HadithBookView';
import { TasbihView } from './components/TasbihView';
import { AdhanView } from './components/AdhanView';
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
  | 'adhan';

const APP_LOGO_SRC = '/assets/aistudio/file_0000000017648210b60467c829f100db_a14db709.png';

const ADHAN_PRAYER_KEYS: PrayerKey[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

interface ActiveAdhanAlert {
  prayerKey: PrayerKey;
  prayerName: string;
  voiceId: string;
  volume: number;
}

export default function App() {
  const isOnline = useOnlineStatus();
  const [currentView, setCurrentView] = useState<AppView>('dashboard');
  const [selectedHadithBookId, setSelectedHadithBookId] = useState<HadithBookId>('bukhari');
  const [currentPage, setCurrentPage] = useState<number>(() => getLastViewedPage());
  const [isNightMode, setIsNightMode] = useState<boolean>(() => getSavedNightMode());
  const [colorTheme, setColorTheme] = useState<ColorThemeId>(() => getSavedColorTheme());
  const [isThemeMenuOpen, setIsThemeMenuOpen] = useState<boolean>(false);
  const [isPrayerTimesOpen, setIsPrayerTimesOpen] = useState<boolean>(false);
  const [prayerSettingsVersion, setPrayerSettingsVersion] = useState<number>(0);

  // تنبيه الأذان الحي عند دخول وقت الصلاة
  const [activeAdhanAlert, setActiveAdhanAlert] = useState<ActiveAdhanAlert | null>(null);
  const [isAlertAudioPlaying, setIsAlertAudioPlaying] = useState<boolean>(false);

  const themeMenuRef = useRef<HTMLDivElement | null>(null);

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

  // مراقبة دخول وقت كل صلاة للتنبيه بالأذان وتشغيله حسب إعدادات المستخدم
  useEffect(() => {
    const checkPrayerAdhanTrigger = () => {
      try {
        const now = new Date();
        let city = POPULAR_CITIES[0];
        let methodId: CalculationMethodId = 'umm_al_qura';
        let asrMethodId: AsrMethodId = 'standard';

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

        const config = getAdhanConfig();
        const summary = calculatePrayerTimes(city.lat, city.lng, now, {
          methodId,
          asrMethodId,
        });

        const currentHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(
          now.getMinutes()
        ).padStart(2, '0')}`;
        const dateKey = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;

        for (const key of ADHAN_PRAYER_KEYS) {
          if (!config[key]?.enabled) continue;
          const prayer = summary.prayers.find((p) => p.id === key);
          if (!prayer || prayer.timeStr !== currentHHMM) continue;

          const firedKey = `rwr_adhan_fired_${dateKey}_${key}`;
          if (localStorage.getItem(firedKey)) continue;

          localStorage.setItem(firedKey, '1');
          const voiceId = config[key].voiceId;
          const volume = config.volume;

          setActiveAdhanAlert({
            prayerKey: key,
            prayerName: prayer.nameAr,
            voiceId,
            volume,
          });

          const audio = playAdhanPreview(voiceId, key === 'fajr', volume, () => {
            setIsAlertAudioPlaying(false);
          });
          setIsAlertAudioPlaying(true);
          audio.addEventListener(
            'error',
            () => {
              setIsAlertAudioPlaying(false);
            },
            { once: true }
          );

          if (
            typeof window !== 'undefined' &&
            'Notification' in window &&
            Notification.permission === 'granted'
          ) {
            new Notification(`حان الآن موعد أذان ${prayer.nameAr}`, {
              body: `بتوقيت ${city.name} — تطبيق روح وريحان`,
              icon: APP_LOGO_SRC,
            });
          }
          break;
        }
      } catch {
        // ignore periodic check errors
      }
    };

    checkPrayerAdhanTrigger();
    const timer = setInterval(checkPrayerAdhanTrigger, 15000);
    return () => clearInterval(timer);
  }, [prayerSettingsVersion]);

  const handleToggleAlertAudio = () => {
    if (!activeAdhanAlert) return;
    if (isAlertAudioPlaying) {
      stopAdhanPreview();
      setIsAlertAudioPlaying(false);
    } else {
      playAdhanPreview(
        activeAdhanAlert.voiceId,
        activeAdhanAlert.prayerKey === 'fajr',
        activeAdhanAlert.volume,
        () => setIsAlertAudioPlaying(false)
      );
      setIsAlertAudioPlaying(true);
    }
  };

  const handleDismissAdhanAlert = () => {
    stopAdhanPreview();
    setIsAlertAudioPlaying(false);
    setActiveAdhanAlert(null);
  };

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= 604) {
      setCurrentPage(newPage);
    }
  };

  const handleSelectColorTheme = (themeId: ColorThemeId) => {
    setColorTheme(themeId);
    setIsThemeMenuOpen(false);
  };

  const handleClosePrayerTimes = () => {
    setIsPrayerTimesOpen(false);
    setPrayerSettingsVersion((v) => v + 1);
  };

  const handleOpenHadithBook = (bookId: HadithBookId) => {
    setSelectedHadithBookId(bookId);
    setCurrentView('hadith');
  };

  return (
    <div
      dir="rtl"
      className="min-h-screen w-full max-w-full overflow-x-hidden flex flex-col font-sans transition-colors duration-200"
      style={{
        backgroundColor: 'var(--theme-bg)',
        color: 'var(--theme-text)',
      }}
    >
      {/* الشريط العلوي: الشعار واسم «روح وريحان» + زر الوضع الليلي/النهاري + زر السمات الخمس فقط */}
      {currentView !== 'mushaf' && (
        <header
          className="sticky top-0 z-30 w-full backdrop-blur-md border-b px-4 sm:px-6 py-2.5 transition-colors duration-200"
          style={{
            backgroundColor: 'var(--theme-header)',
            borderColor: 'var(--theme-border)',
            color: 'var(--theme-header-text)',
          }}
        >
          <div className="max-w-2xl mx-auto flex items-center justify-between gap-3">
            {/* الشعار واسم التطبيق */}
            <button
              type="button"
              onClick={() => setCurrentView('dashboard')}
              className="flex items-center gap-2.5 min-w-0 cursor-pointer focus:outline-none"
              aria-label="روح وريحان — الواجهة الرئيسية"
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
              <h1
                className="font-surah-title font-bold text-lg sm:text-xl tracking-wide whitespace-nowrap leading-[1.6]"
                style={{ color: 'var(--theme-header-text)' }}
              >
                روح وريحان
              </h1>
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

      {/* شريط تنبيه الأذان عند دخول وقت الصلاة */}
      {activeAdhanAlert && (
        <div
          role="alert"
          className="w-full border-b px-4 py-2.5 z-40 animate-fade-in"
          style={{
            backgroundColor: 'var(--theme-primary-soft)',
            borderColor: 'var(--theme-primary)',
          }}
        >
          <div className="max-w-2xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold" style={{ color: 'var(--theme-primary)' }}>
              <Volume2 className="w-4 h-4 shrink-0" />
              <span>حان الآن موعد أذان {activeAdhanAlert.prayerName}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleToggleAlertAudio}
                className="min-h-[34px] px-3 py-1 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                style={{
                  backgroundColor: 'var(--theme-primary)',
                  color: '#FFFFFF',
                }}
              >
                {isAlertAudioPlaying ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span>إيقاف الأذان</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>تشغيل الأذان</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleDismissAdhanAlert}
                aria-label="إغلاق تنبيه الأذان"
                className="w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer"
                style={{
                  backgroundColor: 'var(--theme-surface)',
                  borderColor: 'var(--theme-border)',
                  color: 'var(--theme-text-muted)',
                }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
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
        <main className="flex-1 w-full max-w-full flex flex-col">
          {currentView === 'dashboard' && (
            <Dashboard
              currentPage={currentPage}
              prayerSettingsVersion={prayerSettingsVersion}
              onOpenMushaf={() => setCurrentView('mushaf')}
              onOpenAzkar={() => setCurrentView('azkar')}
              onOpenSeerah={() => setCurrentView('seerah')}
              onOpenQibla={() => setCurrentView('qibla')}
              onOpenTasbih={() => setCurrentView('tasbih')}
              onOpenAdhan={() => setCurrentView('adhan')}
              onOpenHadithBook={handleOpenHadithBook}
              onOpenPrayerTimes={() => setIsPrayerTimesOpen(true)}
            />
          )}
          {currentView === 'azkar' && (
            <AzkarView onBack={() => setCurrentView('dashboard')} />
          )}
          {currentView === 'seerah' && (
            <SeerahView onBack={() => setCurrentView('dashboard')} />
          )}
          {currentView === 'qibla' && (
            <QiblaView
              onBack={() => setCurrentView('dashboard')}
              onCitySynced={() => setPrayerSettingsVersion((v) => v + 1)}
            />
          )}
          {currentView === 'hadith' && (
            <HadithBookView
              bookId={selectedHadithBookId}
              onSelectBook={(id) => setSelectedHadithBookId(id)}
              onBack={() => setCurrentView('dashboard')}
            />
          )}
          {currentView === 'tasbih' && (
            <TasbihView onBack={() => setCurrentView('dashboard')} />
          )}
          {currentView === 'adhan' && (
            <AdhanView
              onBack={() => setCurrentView('dashboard')}
              prayerSettingsVersion={prayerSettingsVersion}
            />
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
    </div>
  );
}
