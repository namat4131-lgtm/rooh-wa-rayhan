import React, { useState, useEffect, useMemo } from 'react';
import { backStack } from '../utils/backStack';
import {
  Calendar,
  ArrowLeftRight,
  ShieldCheck,
  ArrowLeft,
  Clock,
  ChevronLeft,
  ChevronDown,
  Moon,
  BookOpen,
  BookMarked,
  BookText,
  Book,
  Compass,
  Volume2,
  Sunrise,
  SunDim,
  Sun,
  CloudSun,
  Sunset,
  Clapperboard,
  Search,
  X,
  Loader2,
  AlertCircle,
  TreePine,
  BookHeart,
  Info,
  Bell,
  HardDrive,
} from 'lucide-react';
import {
  calculatePrayerTimes,
  calculateNightTimes,
  formatTime12HourAr,
  formatRemainingArabic,
  formatArabicDates,
  getTimeZoneOffsetLabel,
  getDeviceTimeZone,
} from '../utils/prayerTimes';
import { getSavedPrayerSettings } from '../utils/locationManager';
import { HadithBookId } from '../data/canonicalHadiths';
import {
  DownloadedHadithSearchResult,
  LICENSED_HADITH_SPECS,
  HADITH_LICENSED_NOTICE,
  TOTAL_LICENSED_BYTES,
  TOTAL_LICENSED_HADITHS,
  formatBytesArabic,
  getAllDownloadedBookIds,
  searchDownloadedHadithBooks,
} from '../services/licensedHadithService';
import { AppNotificationPrefs } from '../utils/notificationSettings';
import { NotificationPermissionBanner } from './NotificationSettingsModal';
import { CompactCityLocationCard } from './CompactCityLocationCard';

interface DashboardProps {
  currentPage: number;
  prayerSettingsVersion: number;
  notificationPrefs: AppNotificationPrefs;
  onUpdateNotificationPrefs: (next: AppNotificationPrefs) => void;
  onOpenNotificationSettings: () => void;
  onOpenMushaf: () => void;
  onOpenStudio: () => void;
  onOpenAzkar: () => void;
  onOpenSeerah: () => void;
  onOpenQibla: () => void;
  onOpenTasbih: () => void;
  onOpenAdhan: () => void;
  onOpenAsmaAllah: () => void;
  onOpenDuas: () => void;
  onOpenAbout: () => void;
  onOpenHadithBook: (bookId: HadithBookId, hadithNumber?: number | null) => void;
  onOpenPrayerTimes: () => void;
}

const TasbihBeadsIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <circle cx="12" cy="4.2" r="1.4" fill="currentColor" />
    <circle cx="16.5" cy="5.8" r="1.4" fill="currentColor" />
    <circle cx="19" cy="10" r="1.4" fill="currentColor" />
    <circle cx="17.8" cy="14.6" r="1.4" fill="currentColor" />
    <circle cx="14.5" cy="17.5" r="1.4" fill="currentColor" />
    <circle cx="9.5" cy="17.5" r="1.4" fill="currentColor" />
    <circle cx="6.2" cy="14.6" r="1.4" fill="currentColor" />
    <circle cx="5" cy="10" r="1.4" fill="currentColor" />
    <circle cx="7.5" cy="5.8" r="1.4" fill="currentColor" />
    <path d="M12 18.2v3.3" />
    <path d="M10.4 20.8l1.6 1 1.6-1" />
  </svg>
);

const PRAYER_ICONS: Record<string, React.FC<{ className?: string }>> = {
  fajr: Sunrise,
  sunrise: SunDim,
  dhuhr: Sun,
  asr: CloudSun,
  maghrib: Sunset,
  isha: Moon,
};



export const Dashboard: React.FC<DashboardProps> = ({
  currentPage,
  prayerSettingsVersion,
  notificationPrefs,
  onUpdateNotificationPrefs,
  onOpenNotificationSettings,
  onOpenMushaf,
  onOpenStudio,
  onOpenAzkar,
  onOpenSeerah,
  onOpenQibla,
  onOpenTasbih,
  onOpenAdhan,
  onOpenAsmaAllah,
  onOpenDuas,
  onOpenAbout,
  onOpenHadithBook,
  onOpenPrayerTimes,
}) => {
  const [now, setNow] = useState<Date>(() => new Date());
  const [isNightExpanded, setIsNightExpanded] = useState<boolean>(false);
  const [isGregorianPrimary, setIsGregorianPrimary] = useState<boolean>(false);

  // محرك البحث في حزم الحديث المرخّصة المنزَّلة على جهاز المستخدم فقط (دون تنزيل تلقائي)
  const [hadithQuery, setHadithQuery] = useState<string>('');
  const [isSearchingHadith, setIsSearchingHadith] = useState<boolean>(false);
  const [hadithResults, setHadithResults] = useState<DownloadedHadithSearchResult[] | null>(null);
  const [hadithTotalMatches, setHadithTotalMatches] = useState<number>(0);
  const [hadithVisibleCount, setHadithVisibleCount] = useState<number>(12);
  const [hadithSearchError, setHadithSearchError] = useState<string | null>(null);
  const [downloadedHadithIds, setDownloadedHadithIds] = useState<HadithBookId[]>([]);
  const [searchedBookCount, setSearchedBookCount] = useState<number>(0);

  // تحديث الوقت والعد التنازلي للصلاة القادمة كل 15 ثانية
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(timer);
  }, []);

  // فحص محلي فقط لمعرفة أي كتب منزّلة على جهاز المستخدم (لا يجلب شيئاً من الشبكة)
  useEffect(() => {
    let active = true;
    const syncDownloaded = () => {
      getAllDownloadedBookIds()
        .then((ids) => {
          if (active) setDownloadedHadithIds(ids);
        })
        .catch(() => {});
    };
    syncDownloaded();
    window.addEventListener('rwr-licensed-hadith-changed', syncDownloaded);
    return () => {
      active = false;
      window.removeEventListener('rwr-licensed-hadith-changed', syncDownloaded);
    };
  }, []);

  const handleHadithSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = hadithQuery.trim();
    if (!trimmed) {
      setHadithResults(null);
      setHadithTotalMatches(0);
      setHadithSearchError(null);
      setIsSearchingHadith(false);
      setSearchedBookCount(0);
      return;
    }

    setIsSearchingHadith(true);
    setHadithSearchError(null);
    setHadithVisibleCount(12);

    try {
      const { results, totalMatches, searchedBooks } = await searchDownloadedHadithBooks(trimmed, 150);
      setSearchedBookCount(searchedBooks.length);

      if (searchedBooks.length === 0) {
        setHadithResults([]);
        setHadithTotalMatches(0);
        setHadithSearchError(
          'لا توجد حزم حديث منزَّلة على جهازك بعد. افتح أي كتاب أدناه ووافق على تنزيله لتتمكن من البحث فيه دون إنترنت.'
        );
      } else {
        setHadithResults(results);
        setHadithTotalMatches(totalMatches);
      }
    } catch {
      setHadithSearchError('حدث خطأ أثناء البحث في الحزم المحفوظة محلياً. يرجى إعادة المحاولة.');
    } finally {
      setIsSearchingHadith(false);
    }
  };

  const handleClearHadithSearch = () => {
    setHadithQuery('');
    setHadithResults(null);
    setHadithTotalMatches(0);
    setHadithSearchError(null);
    setIsSearchingHadith(false);
    setSearchedBookCount(0);
  };

  useEffect(() => {
    if (hadithResults === null || isSearchingHadith || searchedBookCount === 0) return;
    return backStack.register(() => {
      handleClearHadithSearch();
      return true;
    });
  }, [hadithResults, isSearchingHadith, searchedBookCount]);

  const prayerSettings = useMemo(
    () => getSavedPrayerSettings(),
    [prayerSettingsVersion]
  );

  const cityTz = prayerSettings.city.timezone;
  const tzOffsetLabel = useMemo(
    () => getTimeZoneOffsetLabel(now, cityTz),
    [now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), cityTz]
  );
  const differsFromDeviceTz = useMemo(() => {
    if (!cityTz) return false;
    const deviceTz = getDeviceTimeZone();
    if (cityTz === deviceTz) return false;
    return getTimeZoneOffsetLabel(now, cityTz) !== getTimeZoneOffsetLabel(now, deviceTz);
  }, [now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), cityTz]);

  const dateInfo = useMemo(() => {
    const formatted = formatArabicDates(now, 0, cityTz);
    return {
      shortDay: formatted.dayName.replace(/^يوم\s+/, ''),
      hijriDate: formatted.hijriDate.replace(/هـ$/, ' هـ'),
      gregorianDate: formatted.gregorianDate.replace(/م$/, ' م'),
    };
  }, [now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), cityTz]);

  const prayerSummary = useMemo(
    () =>
      calculatePrayerTimes(prayerSettings.city.lat, prayerSettings.city.lng, now, {
        methodId: prayerSettings.methodId,
        countryCode: prayerSettings.city.countryCode,
        asrMethodId: prayerSettings.asrMethodId,
        timeZone: cityTz,
      }),
    [prayerSettings, now, cityTz]
  );

  // تحديد الصلاة الحالية (آخر وقت دخل بالفعل، أو العشاء بعد منتصف الليل قبل الفجر)
  const currentPrayer = useMemo(() => {
    const lastPastIndex = prayerSummary.prayers.reduce(
      (acc, prayer, idx) => (prayer.isPast ? idx : acc),
      -1
    );
    if (lastPastIndex >= 0) {
      return prayerSummary.prayers[lastPastIndex];
    }
    return prayerSummary.prayers[prayerSummary.prayers.length - 1];
  }, [prayerSummary.prayers]);

  const nightTimes = useMemo(
    () =>
      calculateNightTimes(prayerSettings.city.lat, prayerSettings.city.lng, now, {
        methodId: prayerSettings.methodId,
        countryCode: prayerSettings.city.countryCode,
        asrMethodId: prayerSettings.asrMethodId,
        timeZone: cityTz,
      }),
    [prayerSettings, now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), cityTz]
  );

  return (
    <div
      dir="rtl"
      className="w-full max-w-2xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7 pb-8 flex-1 flex flex-col justify-between"
    >
      <div className="space-y-4">
        {/* ============================================================
            ١. بطاقة التاريخ الهجري والميلادي وتذكير أذكار اليوم والليلة
           ============================================================ */}
        <section
          aria-label="التاريخ وتذكير الأذكار"
          className="rounded-[26px] border p-4 sm:p-5 shadow-[0_8px_28px_-16px_rgba(20,30,22,0.14)] transition-colors"
          style={{
            backgroundColor: 'var(--theme-surface-alt)',
            borderColor: 'var(--theme-border)',
          }}
        >
          {/* شريط التاريخ */}
          <div
            className="rounded-full border px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs sm:text-[13.5px] shadow-[0_2px_10px_-6px_rgba(0,0,0,0.08)]"
            style={{
              backgroundColor: 'var(--theme-surface)',
              borderColor: 'var(--theme-border)',
            }}
          >
            <div className="flex items-center gap-2 min-w-0">
              <Calendar
                className="w-4 h-4 shrink-0"
                style={{ color: 'var(--theme-accent-strong)' }}
              />
              <span
                className="font-bold whitespace-nowrap"
                style={{ color: 'var(--theme-accent-strong)' }}
              >
                {dateInfo.shortDay}
              </span>
              <span
                aria-hidden="true"
                className="opacity-35 select-none"
                style={{ color: 'var(--theme-text-muted)' }}
              >
                |
              </span>
              <span
                className={`truncate tabular-nums ${
                  isGregorianPrimary ? 'font-medium opacity-80' : 'font-extrabold'
                }`}
                style={{ color: 'var(--theme-text-heading)' }}
              >
                {isGregorianPrimary ? dateInfo.gregorianDate : dateInfo.hijriDate}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setIsGregorianPrimary((prev) => !prev)}
              className="w-7 h-7 rounded-full border flex items-center justify-center shrink-0 transition-transform active:scale-95 cursor-pointer rwr-focus"
              style={{
                backgroundColor: 'var(--theme-surface-alt)',
                borderColor: 'var(--theme-border)',
                color: 'var(--theme-accent-strong)',
              }}
              title="تبديل إبراز التاريخ الهجري والميلادي"
              aria-label="تبديل إبراز التاريخ الهجري والميلادي"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
            </button>

            <span
              className={`truncate tabular-nums ${
                isGregorianPrimary ? 'font-extrabold' : 'font-medium'
              }`}
              style={{
                color: isGregorianPrimary
                  ? 'var(--theme-text-heading)'
                  : 'var(--theme-text-muted)',
              }}
            >
              {isGregorianPrimary ? dateInfo.hijriDate : dateInfo.gregorianDate}
            </span>
          </div>

          {/* فاصل ناعم */}
          <div
            className="my-3.5 border-t"
            style={{ borderColor: 'var(--theme-border)', opacity: 0.7 }}
          />

          {/* سطر التذكير بأذكار اليوم والليلة */}
          <div className="flex items-center justify-between gap-3 px-1">
            <div className="flex items-center gap-2 min-w-0">
              <ShieldCheck
                className="w-[18px] h-[18px] shrink-0"
                style={{ color: 'var(--theme-primary)' }}
              />
              <span
                className="text-xs sm:text-sm font-semibold truncate"
                style={{ color: 'var(--theme-text)' }}
              >
                حافظ على أذكار اليوم والليلة
              </span>
            </div>

            <button
              type="button"
              onClick={onOpenAzkar}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold transition-opacity hover:opacity-80 cursor-pointer shrink-0 whitespace-nowrap rwr-focus rounded-lg px-1.5 py-1"
              style={{ color: 'var(--theme-accent-strong)' }}
            >
              <span className="underline underline-offset-4 decoration-[1.5px]">
                الأذكار
              </span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>

        {/* بطاقة طلب إذن التنبيهات مرة واحدة فقط برسالة واضحة */}
        <NotificationPermissionBanner
          prefs={notificationPrefs}
          onUpdatePrefs={onUpdateNotificationPrefs}
        />

        {/* ============================================================
            ٢. بطاقة الصلاة الحالية والقادمة ومواقيت الصلوات الست بأيقوناتها
           ============================================================ */}
        <section
          aria-label="مواقيت الصلاة"
          className="rounded-[26px] border p-5 sm:p-6 shadow-[0_10px_30px_-16px_rgba(20,30,22,0.14)] transition-colors"
          style={{
            backgroundColor: 'var(--theme-surface)',
            borderColor: 'var(--theme-border)',
          }}
        >
          {/* رأس البطاقة: الصلاة القادمة + الحالية + زر المواقيت */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3.5 min-w-0">
              <div
                className="w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 mt-0.5"
                style={{
                  backgroundColor: 'var(--theme-surface-alt)',
                  borderColor: 'var(--theme-border)',
                  color: 'var(--theme-accent-strong)',
                }}
              >
                <Clock className="w-5 h-5" />
              </div>

              <div className="min-w-0 space-y-0.5">
                <p
                  className="text-sm sm:text-[15px] font-extrabold leading-snug"
                  style={{ color: 'var(--theme-text-heading)' }}
                >
                  الصلاة القادمة:
                </p>
                <p className="text-[15px] sm:text-lg font-extrabold leading-snug tabular-nums">
                  <span style={{ color: 'var(--theme-accent-strong)' }}>
                    {prayerSummary.nextPrayer.nameAr}
                  </span>{' '}
                  <span style={{ color: 'var(--theme-text-heading)' }}>
                    ({formatTime12HourAr(prayerSummary.nextPrayer.timeStr)})
                  </span>
                </p>
                <p
                  className="text-xs sm:text-[13px] font-medium leading-relaxed tabular-nums pt-0.5"
                  style={{ color: 'var(--theme-text-muted)' }}
                >
                  متبقي على الأذان: {formatRemainingArabic(prayerSummary.remainingSeconds)}
                </p>
                {currentPrayer && (
                  <p
                    className="text-[11.5px] font-bold pt-0.5"
                    style={{ color: 'var(--theme-primary)' }}
                  >
                    الوقت الحالي: {currentPrayer.nameAr} · {prayerSettings.city.name}
                    {differsFromDeviceTz ? ` (${tzOffsetLabel})` : ''}
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              data-testid="open-prayer-times-btn"
              onClick={onOpenPrayerTimes}
              className="min-h-[38px] px-3.5 py-1.5 rounded-full border flex items-center gap-1 text-xs sm:text-[13px] font-bold transition-colors cursor-pointer shrink-0 whitespace-nowrap active:scale-95 rwr-focus"
              style={{
                backgroundColor: 'var(--theme-surface-alt)',
                borderColor: 'var(--theme-border)',
                color: 'var(--theme-text-heading)',
              }}
            >
              <span>المواقيت</span>
              <ChevronLeft className="w-3.5 h-3.5 shrink-0" />
            </button>
          </div>

          {/* بطاقة المدينة الصغيرة (بحث فوري + GPS الجهاز فقط) */}
          <CompactCityLocationCard prayerSettingsVersion={prayerSettingsVersion} />

          {/* شبكة المواقيت الستة بأيقونة كل وقت وتمييز الصلاة الحالية والقادمة */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3 mt-5">
            {prayerSummary.prayers.map((prayer) => {
              const isNext = prayer.isNext;
              const isCurrent = currentPrayer?.id === prayer.id && !isNext;
              const PrayerIcon = PRAYER_ICONS[prayer.id] || Clock;

              return (
                <div
                  key={prayer.id}
                  className="rounded-2xl border py-3 px-2 text-center transition-colors flex flex-col items-center justify-between gap-1"
                  style={
                    isNext
                      ? {
                          backgroundColor: 'var(--theme-accent-soft)',
                          borderColor: 'var(--theme-accent)',
                        }
                      : isCurrent
                        ? {
                            backgroundColor: 'var(--theme-primary-soft)',
                            borderColor: 'var(--theme-primary)',
                          }
                        : {
                            backgroundColor: 'var(--theme-reading-bg)',
                            borderColor: 'var(--theme-border)',
                          }
                  }
                >
                  <div className="flex items-center justify-center gap-1.5">
                    <span
                      style={{
                        color: isNext
                          ? 'var(--theme-accent-strong)'
                          : isCurrent
                            ? 'var(--theme-primary)'
                            : 'var(--theme-text-muted)',
                      }}
                    >
                      <PrayerIcon className="w-3.5 h-3.5 shrink-0" />
                    </span>
                    <p
                      className={`text-xs sm:text-sm ${
                        isNext || isCurrent ? 'font-extrabold' : 'font-semibold'
                      }`}
                      style={{
                        color:
                          isNext || isCurrent
                            ? 'var(--theme-text-heading)'
                            : 'var(--theme-text-muted)',
                      }}
                    >
                      {prayer.nameAr}
                    </p>
                  </div>

                  <p
                    className={`text-xs sm:text-[14px] tabular-nums ${
                      isNext || isCurrent ? 'font-extrabold' : 'font-bold'
                    }`}
                    style={{
                      color:
                        isNext || isCurrent
                          ? 'var(--theme-text-heading)'
                          : 'var(--theme-text)',
                    }}
                  >
                    {formatTime12HourAr(prayer.timeStr)}
                  </p>

                  {isNext && (
                    <span
                      className="text-[10px] font-extrabold leading-none"
                      style={{ color: 'var(--theme-accent-strong)' }}
                    >
                      القادمة
                    </span>
                  )}
                  {isCurrent && (
                    <span
                      className="text-[10px] font-extrabold leading-none"
                      style={{ color: 'var(--theme-primary)' }}
                    >
                      الحالية
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* ============================================================
            ٣. بطاقة أوقات الليل (الثلث الأخير ومنتصف الليل الشرعي)
           ============================================================ */}
        <section
          aria-label="أوقات الليل"
          className="rounded-[24px] border shadow-[0_8px_24px_-16px_rgba(20,30,22,0.12)] overflow-hidden transition-colors"
          style={{
            backgroundColor: 'var(--theme-surface)',
            borderColor: 'var(--theme-border)',
          }}
        >
          <button
            type="button"
            data-testid="night-times-toggle"
            onClick={() => setIsNightExpanded((prev) => !prev)}
            aria-expanded={isNightExpanded}
            className="w-full min-h-[60px] px-4 sm:px-5 py-3.5 flex items-center justify-between gap-2.5 cursor-pointer rwr-focus"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-10 h-10 rounded-xl border flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: 'var(--theme-surface-alt)',
                  borderColor: 'var(--theme-border)',
                  color: 'var(--theme-accent-strong)',
                }}
              >
                <Moon className="w-4 h-4" />
              </div>
              <span
                className="text-sm sm:text-[15.5px] font-extrabold whitespace-nowrap"
                style={{ color: 'var(--theme-text-heading)' }}
              >
                أوقات الليل
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span
                className="px-3 py-1.5 rounded-xl border text-xs sm:text-[13px] font-bold tabular-nums whitespace-nowrap"
                style={{
                  backgroundColor: 'var(--theme-reading-bg)',
                  borderColor: 'var(--theme-border)',
                  color: 'var(--theme-text-heading)',
                }}
              >
                الثلث الأخير: {nightTimes.lastThirdStartStr}
              </span>
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-200 shrink-0 ${
                  isNightExpanded ? 'rotate-180' : ''
                }`}
                style={{ color: 'var(--theme-text-muted)' }}
              />
            </div>
          </button>

          {isNightExpanded && (
            <div
              className="px-4 sm:px-5 pb-4 pt-3 border-t space-y-3 animate-fade-in"
              style={{ borderColor: 'var(--theme-border)' }}
            >
              <div className="grid grid-cols-3 gap-2.5">
                <div
                  className="rounded-2xl border py-2.5 px-2 text-center"
                  style={{
                    backgroundColor: 'var(--theme-reading-bg)',
                    borderColor: 'var(--theme-border)',
                  }}
                >
                  <p
                    className="text-[11px] sm:text-xs font-semibold"
                    style={{ color: 'var(--theme-text-muted)' }}
                  >
                    بداية الليل
                  </p>
                  <p
                    className="mt-1 text-xs sm:text-sm font-bold tabular-nums"
                    style={{ color: 'var(--theme-text-heading)' }}
                  >
                    {nightTimes.nightStartStr}
                  </p>
                </div>

                <div
                  className="rounded-2xl border py-2.5 px-2 text-center"
                  style={{
                    backgroundColor: 'var(--theme-reading-bg)',
                    borderColor: 'var(--theme-border)',
                  }}
                >
                  <p
                    className="text-[11px] sm:text-xs font-semibold"
                    style={{ color: 'var(--theme-text-muted)' }}
                  >
                    منتصف الليل
                  </p>
                  <p
                    className="mt-1 text-xs sm:text-sm font-bold tabular-nums"
                    style={{ color: 'var(--theme-text-heading)' }}
                  >
                    {nightTimes.midnightStr}
                  </p>
                </div>

                <div
                  className="rounded-2xl border py-2.5 px-2 text-center"
                  style={{
                    backgroundColor: 'var(--theme-accent-soft)',
                    borderColor: 'var(--theme-accent)',
                  }}
                >
                  <p
                    className="text-[11px] sm:text-xs font-bold"
                    style={{ color: 'var(--theme-accent-strong)' }}
                  >
                    الثلث الأخير
                  </p>
                  <p
                    className="mt-1 text-xs sm:text-sm font-extrabold tabular-nums"
                    style={{ color: 'var(--theme-text-heading)' }}
                  >
                    {nightTimes.lastThirdStartStr}
                  </p>
                </div>
              </div>

              <p
                className="text-[11.5px] sm:text-xs text-center tabular-nums"
                style={{ color: 'var(--theme-text-muted)' }}
              >
                مدة الليل: {nightTimes.nightDurationLabel} · ينتهي بأذان الفجر ({nightTimes.nightEndStr})
              </p>
            </div>
          )}
        </section>

        {/* ============================================================
            ٤. الأقسام الرئيسية (فتح المصحف + الأذكار + السيرة + القبلة + السبحة + الأذان)
           ============================================================ */}
        <section aria-label="الأقسام الرئيسية" className="pt-1 space-y-3">
          {/* زر فتح المصحف الرئيسي */}
          <button
            type="button"
            data-testid="open-mushaf-btn"
            onClick={onOpenMushaf}
            className="w-full min-h-[76px] rounded-[24px] px-5 sm:px-6 py-4 flex items-center justify-between gap-4 shadow-[0_12px_28px_-14px_rgba(20,40,28,0.35)] active:scale-[0.99] transition-all cursor-pointer rwr-focus group"
            style={{
              backgroundColor: 'var(--theme-primary)',
              color: '#FFFFFF',
            }}
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div
                className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border"
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.14)',
                  borderColor: 'rgba(255, 255, 255, 0.22)',
                }}
              >
                <BookOpen className="w-6 h-6 text-white" />
              </div>
              <div className="text-right min-w-0">
                <span className="block font-surah-title font-bold text-2xl sm:text-[26px] leading-snug text-white">
                  فتح المصحف
                </span>
                <span className="block text-xs sm:text-[13px] text-white/80 font-medium tabular-nums">
                  متابعة التلاوة · صفحة {currentPage}
                </span>
              </div>
            </div>

            <span
              className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-transform group-hover:-translate-x-0.5"
              style={{ backgroundColor: 'rgba(255, 255, 255, 0.16)' }}
            >
              <ChevronLeft className="w-5 h-5 text-white" />
            </span>
          </button>

          {/* بطاقة مستودع التصميم أسفل فتح المصحف مباشرة (كحلي ليلي بإطار ذهبي دون أي نجمة) */}
          <button
            type="button"
            data-testid="open-studio-btn"
            onClick={onOpenStudio}
            style={{
              background: 'linear-gradient(135deg, #0D2F5E 0%, #092143 55%, #0B2A54 100%)',
              borderColor: '#C9A24B',
            }}
            className="relative overflow-hidden w-full min-h-[82px] rounded-[24px] border-2 px-5 sm:px-6 py-4 flex items-center justify-between gap-4 shadow-[0_12px_28px_-14px_rgba(9,33,67,0.55)] active:scale-[0.99] transition-all cursor-pointer rwr-focus group text-white"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div
                className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border"
                style={{
                  backgroundColor: 'rgba(201, 162, 75, 0.16)',
                  borderColor: 'rgba(201, 162, 75, 0.65)',
                }}
              >
                <Clapperboard className="w-6 h-6 text-[#F5DA8A]" />
              </div>
              <div className="text-right min-w-0">
                <span className="block text-[10.5px] font-bold text-[#F5DA8A] tracking-wide mb-0.5">
                  بطاقة · فيديو · مشاركة
                </span>
                <span className="block font-surah-title font-bold text-2xl sm:text-[25px] leading-snug text-white">
                  مستودع التصميم
                </span>
                <span className="block text-xs text-white/80 font-medium">
                  صمّم آية بصورة أو فيديو وشاركها
                </span>
              </div>
            </div>

            <span
              className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 border border-white/25 transition-transform group-hover:-translate-x-0.5"
              style={{ backgroundColor: 'rgba(255, 255, 255, 0.12)' }}
            >
              <ChevronLeft className="w-5 h-5 text-white" />
            </span>
          </button>

          {/* بطاقتا الأذكار والسيرة النبوية (بأيقونة كتاب للسيرة) */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              data-testid="open-azkar-btn"
              onClick={onOpenAzkar}
              className="rounded-[24px] border p-4 sm:p-5 text-right flex flex-col justify-between gap-3.5 shadow-[0_8px_24px_-16px_rgba(20,30,22,0.12)] active:scale-[0.99] transition-all cursor-pointer rwr-focus group"
              style={{
                backgroundColor: 'var(--theme-surface)',
                borderColor: 'var(--theme-border)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div
                  className="w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: 'var(--theme-primary-soft)',
                    borderColor: 'var(--theme-border)',
                    color: 'var(--theme-primary)',
                  }}
                >
                  <BookMarked className="w-5 h-5" />
                </div>
                <ChevronLeft
                  className="w-4 h-4 shrink-0 transition-transform group-hover:-translate-x-0.5"
                  style={{ color: 'var(--theme-text-muted)' }}
                />
              </div>

              <div className="space-y-1">
                <h2
                  className="font-surah-title font-bold text-lg sm:text-xl leading-snug"
                  style={{ color: 'var(--theme-text-heading)' }}
                >
                  الأذكار
                </h2>
                <p
                  className="text-[11.5px] sm:text-xs leading-relaxed line-clamp-2"
                  style={{ color: 'var(--theme-text-muted)' }}
                >
                  الصباح · المساء · النوم · أذكار مأثورة
                </p>
              </div>
            </button>

            <button
              type="button"
              data-testid="open-seerah-btn"
              onClick={onOpenSeerah}
              className="rounded-[24px] border p-4 sm:p-5 text-right flex flex-col justify-between gap-3.5 shadow-[0_8px_24px_-16px_rgba(20,30,22,0.12)] active:scale-[0.99] transition-all cursor-pointer rwr-focus group"
              style={{
                backgroundColor: 'var(--theme-surface)',
                borderColor: 'var(--theme-border)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div
                  className="w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: 'var(--theme-accent-soft)',
                    borderColor: 'var(--theme-border)',
                    color: 'var(--theme-accent-strong)',
                  }}
                >
                  <BookText className="w-5 h-5" />
                </div>
                <ChevronLeft
                  className="w-4 h-4 shrink-0 transition-transform group-hover:-translate-x-0.5"
                  style={{ color: 'var(--theme-text-muted)' }}
                />
              </div>

              <div className="space-y-1">
                <h2
                  className="font-surah-title font-bold text-lg sm:text-xl leading-snug"
                  style={{ color: 'var(--theme-text-heading)' }}
                >
                  السيرة النبوية
                </h2>
                <p
                  className="text-[11.5px] sm:text-xs leading-relaxed line-clamp-2"
                  style={{ color: 'var(--theme-text-muted)' }}
                >
                  المولد · البعثة · الهجرة · الغزوات · الوفاة
                </p>
              </div>
            </button>
          </div>

          {/* بطاقات القبلة والسبحة والأذان بأيقونات مميزة */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
            <button
              type="button"
              data-testid="open-qibla-btn"
              onClick={onOpenQibla}
              className="rounded-[22px] border p-3.5 sm:p-4 text-center flex flex-col items-center justify-center gap-2.5 shadow-[0_8px_24px_-16px_rgba(20,30,22,0.12)] active:scale-[0.98] transition-all cursor-pointer rwr-focus"
              style={{
                backgroundColor: 'var(--theme-surface)',
                borderColor: 'var(--theme-border)',
              }}
            >
              <div
                className="w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: 'var(--theme-primary-soft)',
                  borderColor: 'var(--theme-border)',
                  color: 'var(--theme-primary)',
                }}
              >
                <Compass className="w-5 h-5" />
              </div>
              <div className="space-y-0.5">
                <h2
                  className="font-surah-title font-bold text-base sm:text-lg leading-snug"
                  style={{ color: 'var(--theme-text-heading)' }}
                >
                  القبلة
                </h2>
                <p
                  className="text-[11px] leading-snug"
                  style={{ color: 'var(--theme-text-muted)' }}
                >
                  البوصلة والمسافة
                </p>
              </div>
            </button>

            <button
              type="button"
              data-testid="open-tasbih-btn"
              onClick={onOpenTasbih}
              className="rounded-[22px] border p-3.5 sm:p-4 text-center flex flex-col items-center justify-center gap-2.5 shadow-[0_8px_24px_-16px_rgba(20,30,22,0.12)] active:scale-[0.98] transition-all cursor-pointer rwr-focus"
              style={{
                backgroundColor: 'var(--theme-surface)',
                borderColor: 'var(--theme-border)',
              }}
            >
              <div
                className="w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: 'var(--theme-accent-soft)',
                  borderColor: 'var(--theme-border)',
                  color: 'var(--theme-accent-strong)',
                }}
              >
                <TasbihBeadsIcon className="w-5 h-5" />
              </div>
              <div className="space-y-0.5">
                <h2
                  className="font-surah-title font-bold text-base sm:text-lg leading-snug"
                  style={{ color: 'var(--theme-text-heading)' }}
                >
                  السبحة
                </h2>
                <p
                  className="text-[11px] leading-snug"
                  style={{ color: 'var(--theme-text-muted)' }}
                >
                  ٣٣ · ١٠٠ · ١٠٠٠
                </p>
              </div>
            </button>

            <button
              type="button"
              data-testid="open-adhan-btn"
              onClick={onOpenAdhan}
              className="rounded-[22px] border p-3.5 sm:p-4 text-center flex flex-col items-center justify-center gap-2.5 shadow-[0_8px_24px_-16px_rgba(20,30,22,0.12)] active:scale-[0.98] transition-all cursor-pointer rwr-focus"
              style={{
                backgroundColor: 'var(--theme-surface)',
                borderColor: 'var(--theme-border)',
              }}
            >
              <div
                className="w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: 'var(--theme-primary-soft)',
                  borderColor: 'var(--theme-border)',
                  color: 'var(--theme-primary)',
                }}
              >
                <Volume2 className="w-5 h-5" />
              </div>
              <div className="space-y-0.5">
                <h2
                  className="font-surah-title font-bold text-base sm:text-lg leading-snug"
                  style={{ color: 'var(--theme-text-heading)' }}
                >
                  الأذان
                </h2>
                <p
                  className="text-[11px] leading-snug"
                  style={{ color: 'var(--theme-text-muted)' }}
                >
                  التنبيه والمؤذنون
                </p>
              </div>
            </button>
          </div>

          {/* بطاقتا أسماء الله الحسنى والأدعية المأثورة */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              data-testid="open-asma-allah-btn"
              onClick={onOpenAsmaAllah}
              className="rounded-[24px] border p-4 sm:p-5 text-right flex flex-col justify-between gap-3.5 shadow-[0_8px_24px_-16px_rgba(20,30,22,0.12)] active:scale-[0.99] transition-all cursor-pointer rwr-focus group"
              style={{
                backgroundColor: 'var(--theme-surface)',
                borderColor: 'var(--theme-border)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div
                  className="w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: 'var(--theme-primary-soft)',
                    borderColor: 'var(--theme-border)',
                    color: 'var(--theme-primary)',
                  }}
                >
                  <TreePine className="w-5 h-5" />
                </div>
                <ChevronLeft
                  className="w-4 h-4 shrink-0 transition-transform group-hover:-translate-x-0.5"
                  style={{ color: 'var(--theme-text-muted)' }}
                />
              </div>

              <div className="space-y-1">
                <h2
                  className="font-surah-title font-bold text-lg sm:text-xl leading-snug"
                  style={{ color: 'var(--theme-text-heading)' }}
                >
                  أسماء الله الحسنى
                </h2>
                <p
                  className="text-[11.5px] sm:text-xs leading-relaxed line-clamp-2"
                  style={{ color: 'var(--theme-text-muted)' }}
                >
                  شجرة مثمرة · ٩٩ اسماً بالمعنى والدليل
                </p>
              </div>
            </button>

            <button
              type="button"
              data-testid="open-duas-btn"
              onClick={onOpenDuas}
              className="rounded-[24px] border p-4 sm:p-5 text-right flex flex-col justify-between gap-3.5 shadow-[0_8px_24px_-16px_rgba(20,30,22,0.12)] active:scale-[0.99] transition-all cursor-pointer rwr-focus group"
              style={{
                backgroundColor: 'var(--theme-surface)',
                borderColor: 'var(--theme-border)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div
                  className="w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: 'var(--theme-accent-soft)',
                    borderColor: 'var(--theme-border)',
                    color: 'var(--theme-accent-strong)',
                  }}
                >
                  <BookHeart className="w-5 h-5" />
                </div>
                <ChevronLeft
                  className="w-4 h-4 shrink-0 transition-transform group-hover:-translate-x-0.5"
                  style={{ color: 'var(--theme-text-muted)' }}
                />
              </div>

              <div className="space-y-1">
                <h2
                  className="font-surah-title font-bold text-lg sm:text-xl leading-snug"
                  style={{ color: 'var(--theme-text-heading)' }}
                >
                  الأدعية المأثورة
                </h2>
                <p
                  className="text-[11.5px] sm:text-xs leading-relaxed line-clamp-2"
                  style={{ color: 'var(--theme-text-muted)' }}
                >
                  ٩٧ دعاءً مصنفاً بالمصدر والعدد والفضل
                </p>
              </div>
            </button>
          </div>
        </section>

        {/* ============================================================
            ٥. كتب الحديث الصحيحة (محرك بحث في الكتب الثمانية + 8 أيقونات مستقلة)
           ============================================================ */}
        <section
          aria-label="كتب الحديث الصحيحة"
          className="rounded-[26px] border p-4 sm:p-5 space-y-4 shadow-[0_8px_24px_-16px_rgba(20,30,22,0.12)]"
          style={{
            backgroundColor: 'var(--theme-surface)',
            borderColor: 'var(--theme-border)',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div
                className="w-9 h-9 rounded-xl border flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: 'var(--theme-surface-alt)',
                  borderColor: 'var(--theme-border)',
                  color: 'var(--theme-primary)',
                }}
              >
                <Book className="w-4 h-4" />
              </div>
              <div>
                <h2
                  className="font-surah-title font-bold text-lg sm:text-xl leading-snug"
                  style={{ color: 'var(--theme-text-heading)' }}
                >
                  كتب الحديث المرخّصة
                </h2>
                <p className="text-[11px] tabular-nums" style={{ color: 'var(--theme-text-muted)' }}>
                  ٨ حزم متون اختيارية للتنزيل بموافقتك ({TOTAL_LICENSED_HADITHS.toLocaleString('en-US')} حديث · {formatBytesArabic(TOTAL_LICENSED_BYTES)})
                </p>
              </div>
            </div>
          </div>

          <div
            className="rounded-xl border px-3 py-2 text-[11px] leading-relaxed flex items-start gap-2"
            style={{
              backgroundColor: 'var(--theme-accent-soft)',
              borderColor: 'var(--theme-accent)',
              color: 'var(--theme-text-heading)',
            }}
          >
            <Info
              className="w-3.5 h-3.5 shrink-0 mt-0.5"
              style={{ color: 'var(--theme-accent-strong)' }}
            />
            <span>{HADITH_LICENSED_NOTICE}</span>
          </div>

          {/* محرك بحث أعلى قسم كتب الحديث الصحيحة يخص الكتب الثمانية فقط */}
          <form onSubmit={handleHadithSearchSubmit} className="space-y-2.5">
            <div className="flex items-center gap-2">
              <div className="relative flex-1 min-w-0">
                <Search
                  className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  style={{ color: 'var(--theme-text-muted)' }}
                />
                <input
                  type="search"
                  data-testid="hadith-books-search-input"
                  value={hadithQuery}
                  onChange={(e) => setHadithQuery(e.target.value)}
                  placeholder="ابحث داخل الحزم المنزَّلة على جهازك (المتن أو رقم المصدر)..."
                  className="w-full min-h-[44px] rounded-2xl border pr-10 pl-9 py-2 text-xs sm:text-sm rwr-focus"
                  style={{
                    backgroundColor: 'var(--theme-reading-bg)',
                    borderColor: 'var(--theme-border)',
                    color: 'var(--theme-text-heading)',
                  }}
                />
                {hadithQuery && (
                  <button
                    type="button"
                    onClick={handleClearHadithSearch}
                    aria-label="مسح البحث"
                    className="w-8 h-8 rounded-lg flex items-center justify-center absolute left-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
                    style={{ color: 'var(--theme-text-muted)' }}
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <button
                type="submit"
                data-testid="hadith-books-search-submit"
                disabled={isSearchingHadith || !hadithQuery.trim()}
                className="min-h-[44px] px-4 rounded-2xl text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer rwr-focus shrink-0 disabled:opacity-55"
                style={{
                  backgroundColor: 'var(--theme-primary)',
                  color: '#FFFFFF',
                }}
              >
                {isSearchingHadith ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Search className="w-4 h-4" />
                )}
                <span>بحث</span>
              </button>
            </div>

            {isSearchingHadith && (
              <div
                className="rounded-xl border px-3 py-2 flex items-center gap-2 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--theme-surface-alt)',
                  borderColor: 'var(--theme-border)',
                  color: 'var(--theme-text-muted)',
                }}
              >
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" style={{ color: 'var(--theme-primary)' }} />
                <span>جاري البحث داخل الحزم المحفوظة على جهازك...</span>
              </div>
            )}

            {hadithSearchError && (
              <div
                className="rounded-xl border px-3 py-2 flex items-start gap-2 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--theme-accent-soft)',
                  borderColor: 'var(--theme-accent)',
                  color: 'var(--theme-text)',
                }}
              >
                <AlertCircle
                  className="w-4 h-4 shrink-0 mt-0.5"
                  style={{ color: 'var(--theme-accent-strong)' }}
                />
                <span>{hadithSearchError}</span>
              </div>
            )}
          </form>

          {/* نتائج البحث عبر الحزم المنزَّلة محلياً فقط */}
          {hadithResults !== null && !isSearchingHadith && searchedBookCount > 0 && (
            <div
              data-testid="hadith-books-search-results"
              className="rounded-2xl border p-3.5 space-y-2.5 animate-fade-in"
              style={{
                backgroundColor: 'var(--theme-surface-alt)',
                borderColor: 'var(--theme-border)',
              }}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-extrabold tabular-nums" style={{ color: 'var(--theme-text-heading)' }}>
                  {hadithTotalMatches === 0
                    ? `لا توجد نتائج مطابقة في الحزم المنزَّلة (${searchedBookCount})`
                    : `عُثر على ${hadithTotalMatches.toLocaleString('en-US')} حديث مطابق في ${searchedBookCount} حزم منزَّلة`}
                </span>
                <button
                  type="button"
                  onClick={handleClearHadithSearch}
                  className="text-xs font-bold underline underline-offset-4 cursor-pointer"
                  style={{ color: 'var(--theme-primary)' }}
                >
                  إغلاق النتائج
                </button>
              </div>

              {hadithResults.length > 0 && (
                <div className="space-y-2 max-h-[420px] overflow-y-auto pl-1">
                  {hadithResults.slice(0, hadithVisibleCount).map((res) => (
                    <button
                      key={`${res.bookId}-${res.hadithNumber}`}
                      type="button"
                      onClick={() => onOpenHadithBook(res.bookId, res.hadithNumber)}
                      className="w-full text-right rounded-2xl border p-3 space-y-1.5 transition-colors cursor-pointer rwr-focus"
                      style={{
                        backgroundColor: 'var(--theme-surface)',
                        borderColor: 'var(--theme-border)',
                      }}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className="text-[11px] font-extrabold px-2 py-0.5 rounded-lg"
                            style={{
                              backgroundColor: 'var(--theme-primary-soft)',
                              color: 'var(--theme-primary)',
                            }}
                          >
                            {res.shortTitleAr}
                          </span>
                          <span
                            className="text-[11px] font-extrabold px-2 py-0.5 rounded-lg border tabular-nums"
                            style={{
                              backgroundColor: 'var(--theme-reading-bg)',
                              borderColor: 'var(--theme-border)',
                              color: 'var(--theme-text-heading)',
                            }}
                          >
                            حديث {res.hadithNumber} (ترقيم المصدر)
                          </span>
                          <span
                            className="text-[10px] font-semibold"
                            style={{ color: 'var(--theme-text-muted)' }}
                          >
                            {res.licenseLabel}
                          </span>
                        </div>
                        <ChevronLeft
                          className="w-4 h-4 shrink-0"
                          style={{ color: 'var(--theme-text-muted)' }}
                        />
                      </div>

                      <p
                        className="font-surah-title text-[15px] leading-relaxed line-clamp-2"
                        style={{ color: 'var(--theme-text-heading)' }}
                      >
                        {res.matn || res.text}
                      </p>
                    </button>
                  ))}

                  {hadithVisibleCount < hadithResults.length && (
                    <button
                      type="button"
                      onClick={() => setHadithVisibleCount((c) => c + 15)}
                      className="w-full min-h-[38px] rounded-xl border text-xs font-bold cursor-pointer rwr-focus"
                      style={{
                        backgroundColor: 'var(--theme-surface)',
                        borderColor: 'var(--theme-border)',
                        color: 'var(--theme-primary)',
                      }}
                    >
                      عرض المزيد من النتائج ({hadithResults.length - hadithVisibleCount} متبقية)
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* أيقونات الكتب الثمانية المرخّصة المستقلة */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {LICENSED_HADITH_SPECS.map((spec, idx) => {
              const useAccentTone = idx % 2 === 1;
              const isDownloaded = downloadedHadithIds.includes(spec.id);
              return (
                <button
                  key={spec.id}
                  type="button"
                  data-testid={`open-hadith-book-${spec.id}`}
                  onClick={() => onOpenHadithBook(spec.id, null)}
                  className="rounded-2xl border px-3 py-3 text-center flex flex-col items-center justify-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer rwr-focus group relative"
                  style={{
                    backgroundColor: 'var(--theme-reading-bg)',
                    borderColor: isDownloaded ? 'var(--theme-primary)' : 'var(--theme-border)',
                  }}
                >
                  <div
                    className="w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 transition-transform group-hover:-translate-y-0.5"
                    style={{
                      backgroundColor: useAccentTone
                        ? 'var(--theme-accent-soft)'
                        : 'var(--theme-primary-soft)',
                      borderColor: 'var(--theme-border)',
                      color: useAccentTone
                        ? 'var(--theme-accent-strong)'
                        : 'var(--theme-primary)',
                    }}
                  >
                    <BookOpen className="w-4 h-4" />
                  </div>
                  <span
                    className="text-xs sm:text-[13px] font-extrabold leading-snug"
                    style={{ color: 'var(--theme-text-heading)' }}
                  >
                    {spec.shortTitleAr}
                  </span>
                  <span
                    className="text-[10px] font-bold inline-flex items-center gap-1 tabular-nums"
                    style={{
                      color: isDownloaded ? 'var(--theme-primary)' : 'var(--theme-text-muted)',
                    }}
                  >
                    {isDownloaded ? (
                      <>
                        <HardDrive className="w-3 h-3 shrink-0" />
                        <span>محفوظ</span>
                      </>
                    ) : (
                      <span>{(spec.sizeBytes / (1024 * 1024)).toFixed(2)} MB</span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* ============================================================
          ٦. خانة «عن التطبيق» وإعدادات التنبيهات أسفل الرئيسية
         ============================================================ */}
      <footer className="mt-auto pt-6 pb-[max(1.5rem,calc(var(--rwr-safe-bottom,0px)+0.75rem))] flex flex-col items-center">
        <div className="w-full grid grid-cols-2 gap-2.5">
          <button
            type="button"
            data-testid="open-about-app-btn"
            onClick={onOpenAbout}
            className="min-h-[48px] px-4 py-2.5 rounded-2xl border flex items-center justify-center gap-2 text-xs sm:text-sm font-extrabold transition-colors active:scale-[0.98] cursor-pointer rwr-focus"
            style={{
              backgroundColor: 'var(--theme-surface)',
              borderColor: 'var(--theme-border)',
              color: 'var(--theme-text-heading)',
            }}
          >
            <Info className="w-4 h-4 shrink-0" style={{ color: 'var(--theme-primary)' }} />
            <span>عن التطبيق</span>
          </button>

          <button
            type="button"
            data-testid="open-notification-settings-btn"
            onClick={onOpenNotificationSettings}
            className="min-h-[48px] px-4 py-2.5 rounded-2xl border flex items-center justify-center gap-2 text-xs sm:text-sm font-extrabold transition-colors active:scale-[0.98] cursor-pointer rwr-focus"
            style={{
              backgroundColor: 'var(--theme-surface)',
              borderColor: 'var(--theme-border)',
              color: 'var(--theme-text-heading)',
            }}
          >
            <Bell className="w-4 h-4 shrink-0" style={{ color: 'var(--theme-accent-strong)' }} />
            <span>التنبيهات</span>
          </button>
        </div>
      </footer>
    </div>
  );
};
