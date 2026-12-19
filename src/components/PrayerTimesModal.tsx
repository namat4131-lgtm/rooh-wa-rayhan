import React, { useState, useEffect, useRef, useMemo } from 'react';
import { backStack } from '../utils/backStack';
import {
  X,
  Clock,
  MapPin,
  Volume2,
  Compass,
  Check,
  Navigation,
  Sliders,
  ArrowLeft,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Search,
  Loader2,
  Bell,
  BellOff,
  RotateCcw,
} from 'lucide-react';
import {
  POPULAR_CITIES,
  CALCULATION_METHODS,
  LocationCity,
  CalculationMethodId,
  AsrMethodId,
  calculatePrayerTimes,
  calculateQibla,
  formatRemainingTime,
  formatClockInTimeZone,
  getCalculationMethodMeta,
  getDefaultCalculationMethodForCountry,
  getDeviceTimeZone,
} from '../utils/prayerTimes';
import { toArabicDigits } from '../utils/arabicNumbers';
import { RuhCardEmblem } from './RuhCardEmblem';
import {
  SavedLocationChoice,
  LocationErrorGuidance,
  getLocationErrorGuidance,
  getSavedLocationChoice,
  getSavedPrayerSettings,
  requestLocalBrowserGeolocation,
  resolveAndSaveGpsLocation,
  saveManualGlobalLocationLocally,
  setManualCalculationMethod,
  resetCalculationMethodToAuto,
  saveAsrMethod,
} from '../utils/locationManager';
import {
  CitySearchResult,
  searchCitiesGlobally,
} from '../utils/globalLocationService';
import { resolveTimezoneForCoords } from '../utils/timezoneResolver';
import {
  PrayerNotificationState,
  getBrowserNotificationPermission,
  getPrayerNotificationState,
  requestAppNotificationPermissionOnce,
  disablePrayerNotificationsByUser,
} from '../utils/notificationSettings';
import { GlobalLocationPicker } from './GlobalLocationPicker';

interface PrayerTimesModalProps {
  isOpen: boolean;
  onClose: () => void;
  isOnline: boolean;
  onOpenAdhanStudio?: () => void;
}

export const PrayerTimesModal: React.FC<PrayerTimesModalProps> = ({
  isOpen,
  onClose,
  onOpenAdhanStudio,
}) => {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;
    return backStack.register(() => {
      onCloseRef.current();
      return true;
    });
  }, [isOpen]);

  const initialSettings = useMemo(() => getSavedPrayerSettings(), []);
  const [selectedCity, setSelectedCity] = useState<LocationCity>(initialSettings.city);
  const [savedChoice, setSavedChoice] = useState<SavedLocationChoice | null>(initialSettings.choice);
  const [calcMethod, setCalcMethod] = useState<CalculationMethodId>(initialSettings.methodId);
  const [isMethodManual, setIsMethodManual] = useState<boolean>(initialSettings.isMethodManual);
  const [asrMethod, setAsrMethod] = useState<AsrMethodId>(initialSettings.asrMethodId);

  const [citySearchQuery, setCitySearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<CitySearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isLocatingGps, setIsLocatingGps] = useState(false);
  const [gpsStatusMessage, setGpsStatusMessage] = useState<{ type: 'info' | 'warning'; text: string } | null>(null);
  const [gpsGuidance, setGpsGuidance] = useState<LocationErrorGuidance | null>(null);
  const [showGlobalPicker, setShowGlobalPicker] = useState(false);
  const [activeTab, setActiveTab] = useState<'schedule' | 'qibla' | 'settings'>('schedule');

  const [notifState, setNotifState] = useState<PrayerNotificationState>(() =>
    getPrayerNotificationState()
  );
  const [browserNotifPerm, setBrowserNotifPerm] = useState<NotificationPermission | 'unsupported'>(() =>
    getBrowserNotificationPermission()
  );
  const [isRequestingNotif, setIsRequestingNotif] = useState(false);

  const [now, setNow] = useState<Date>(() => new Date());

  const syncFromStorage = () => {
    const latest = getSavedPrayerSettings();
    setSelectedCity(latest.city);
    setSavedChoice(latest.choice);
    setCalcMethod(latest.methodId);
    setIsMethodManual(latest.isMethodManual);
    setAsrMethod(latest.asrMethodId);
    setNotifState(getPrayerNotificationState());
    setBrowserNotifPerm(getBrowserNotificationPermission());
  };

  useEffect(() => {
    if (!isOpen) return;
    setNow(new Date());
    syncFromStorage();
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, [isOpen]);

  useEffect(() => {
    const onNotifChange = () => {
      setNotifState(getPrayerNotificationState());
      setBrowserNotifPerm(getBrowserNotificationPermission());
    };
    window.addEventListener('rwr-prayer-notif-state-changed', onNotifChange);
    return () => window.removeEventListener('rwr-prayer-notif-state-changed', onNotifChange);
  }, []);

  // بحث فوري محلي عبر المدن والعواصم ودول العالم دون طلبات مكررة
  useEffect(() => {
    if (!isOpen) return;
    const trimmed = citySearchQuery.trim();
    if (!trimmed) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    let cancelled = false;
    setIsSearching(true);
    const debounceId = window.setTimeout(async () => {
      try {
        const res = await searchCitiesGlobally(trimmed, {
          popularCities: POPULAR_CITIES,
          preferredCountryCode: selectedCity.countryCode,
          resolveTz: resolveTimezoneForCoords,
          limit: 20,
        });
        if (!cancelled) {
          setSearchResults(res);
          setIsSearching(false);
        }
      } catch {
        if (!cancelled) {
          setSearchResults([]);
          setIsSearching(false);
        }
      }
    }, 150);

    return () => {
      cancelled = true;
      window.clearTimeout(debounceId);
    };
  }, [citySearchQuery, isOpen, selectedCity.countryCode]);

  if (!isOpen) return null;

  const isUsingGPS = savedChoice?.mode === 'gps';
  const lat = selectedCity.lat;
  const lng = selectedCity.lng;
  const activeTimezone =
    selectedCity.timezone ||
    savedChoice?.timezone ||
    resolveTimezoneForCoords(selectedCity.countryCode, lat, lng);

  const { prayers, nextPrayer, remainingSeconds } = calculatePrayerTimes(lat, lng, now, {
    methodId: calcMethod,
    countryCode: selectedCity.countryCode,
    asrMethodId: asrMethod,
    timeZone: activeTimezone,
  });

  const cityClock = formatClockInTimeZone(now, activeTimezone);
  const deviceTz = getDeviceTimeZone();
  const qiblaInfo = calculateQibla(lat, lng);
  const currentMethodMeta = getCalculationMethodMeta(calcMethod);
  const autoMethodForCountry = getDefaultCalculationMethodForCountry(selectedCity.countryCode);
  const autoMethodMeta = getCalculationMethodMeta(autoMethodForCountry);

  const applyChoiceToState = (choice: SavedLocationChoice, statusText?: string) => {
    const latest = getSavedPrayerSettings();
    setSavedChoice(choice);
    setSelectedCity(latest.city);
    setCalcMethod(latest.methodId);
    setIsMethodManual(latest.isMethodManual);
    setAsrMethod(latest.asrMethodId);
    setGpsGuidance(null);
    if (statusText) {
      setGpsStatusMessage({ type: 'info', text: statusText });
    }
  };

  const handleSelectSearchResult = (item: CitySearchResult) => {
    const saved = saveManualGlobalLocationLocally({
      countryCode: item.countryCode,
      countryName: item.country,
      stateName: item.region,
      cityId: item.id,
      cityName: item.name,
      lat: item.lat,
      lng: item.lng,
      timezone: item.timezone,
      source: 'search',
    });
    setCitySearchQuery('');
    setSearchResults([]);
    setShowGlobalPicker(false);
    applyChoiceToState(
      saved,
      `تم اعتماد مدينة ${item.name} (${item.country}) — المنطقة الزمنية: ${saved.timezone || 'UTC'}.`
    );
  };

  const handleGlobalPickerResolved = (choice: SavedLocationChoice) => {
    setShowGlobalPicker(false);
    setCitySearchQuery('');
    setSearchResults([]);
    applyChoiceToState(
      choice,
      `تم حفظ موقعك: ${choice.label}`
    );
  };

  const handleRequestGPS = async () => {
    setIsLocatingGps(true);
    setGpsGuidance(null);
    setGpsStatusMessage({
      type: 'info',
      text: 'جاري تحديد موقعك بدقة عالية عبر GPS...',
    });

    const res = await requestLocalBrowserGeolocation();
    if (res.ok) {
      const saved = await resolveAndSaveGpsLocation(res.lat, res.lng, res.accuracyMeters);
      setIsLocatingGps(false);
      setShowGlobalPicker(false);
      setCitySearchQuery('');
      setSearchResults([]);
      const nearestMsg = saved.nearestCityName
        ? `أقرب مدينة: ${saved.nearestCityName}${saved.countryName ? ` (${saved.countryName})` : ''}${
            typeof saved.nearestCityDistanceKm === 'number' && saved.nearestCityDistanceKm > 0.5
              ? ` · على بُعد ${saved.nearestCityDistanceKm} كم`
              : ''
          }`
        : `الإحداثيات: ${saved.lat.toFixed(4)}, ${saved.lng.toFixed(4)}`;
      applyChoiceToState(
        saved,
        `تم تحديث المواقيت حسب موقع GPS (${nearestMsg})${
          saved.accuracyMeters ? ` · الدقة ~${Math.round(saved.accuracyMeters)} م` : ''
        }.`
      );
      return;
    }

    setIsLocatingGps(false);
    setGpsStatusMessage(null);
    setGpsGuidance(getLocationErrorGuidance(res.reason));
  };

  const handleSaveMethod = (method: CalculationMethodId) => {
    setManualCalculationMethod(method);
    setCalcMethod(method);
    setIsMethodManual(true);
  };

  const handleResetMethodToAuto = () => {
    const autoId = resetCalculationMethodToAuto(selectedCity.countryCode);
    setCalcMethod(autoId);
    setIsMethodManual(false);
  };

  const handleSaveAsr = (asr: AsrMethodId) => {
    saveAsrMethod(asr);
    setAsrMethod(asr);
  };

  const handleEnablePrayerNotifications = async () => {
    setIsRequestingNotif(true);
    try {
      const res = await requestAppNotificationPermissionOnce();
      setBrowserNotifPerm(res);
      setNotifState(getPrayerNotificationState());
    } finally {
      setIsRequestingNotif(false);
    }
  };

  const handleDisablePrayerNotifications = () => {
    disablePrayerNotificationsByUser();
    setNotifState(getPrayerNotificationState());
  };

  const sourceLabel =
    savedChoice?.source === 'gps' || isUsingGPS
      ? 'GPS'
      : savedChoice?.source === 'search'
        ? 'بحث'
        : 'يدوي';

  return (
    <div
      dir="rtl"
      data-safe-area-managed="true"
      className="fixed inset-0 z-50 bg-[#F6F2E9] dark:bg-[#0C1815] text-[#1C1B18] dark:text-[#F6F2E9] overflow-y-auto overflow-x-hidden flex flex-col animate-fade-in font-sans transition-colors"
      role="dialog"
      aria-modal="true"
      aria-labelledby="prayer-times-title"
      data-testid="prayer-times-modal"
    >
      {/* ترويسة الصفحة الثابتة */}
      <header
        className="sticky top-0 z-30 backdrop-blur-md border-b pt-[max(0.75rem,var(--rwr-safe-top,0px))] pb-3 pl-[max(0.75rem,var(--rwr-safe-left,0px))] pr-[max(0.75rem,var(--rwr-safe-right,0px))] sm:pl-[max(1.5rem,var(--rwr-safe-left,0px))] sm:pr-[max(1.5rem,var(--rwr-safe-right,0px))] shadow-sm transition-colors"
        style={{
          backgroundColor: 'var(--theme-header)',
          borderColor: 'var(--theme-border)',
          color: 'var(--theme-header-text)',
        }}
      >
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-[#F6F2E9] text-xs font-bold flex items-center gap-1.5 border border-[#C59B27]/55 transition shrink-0 rwr-focus"
              title="العودة للرئيسية"
              aria-label="العودة للرئيسية"
            >
              <ArrowRight className="w-4 h-4 text-[#C59B27]" />
              <span>العودة</span>
            </button>

            <RuhCardEmblem variant="prayer-qibla" size="sm" />

            <div className="min-w-0 flex-1">
              <h3
                id="prayer-times-title"
                className="font-bold text-sm sm:text-base font-surah-title truncate"
                style={{ color: 'var(--theme-text-heading)' }}
              >
                مواقيت الصلوات الخمس والقبلة
              </h3>
              <p
                className="text-[11px] font-medium truncate"
                style={{ color: 'var(--theme-text-muted)' }}
              >
                حساب فلكي محلي دقيق • حسب المدينة والمنطقة الزمنية
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl border flex items-center justify-center hover:bg-[#A82A2A]/15 hover:text-[#A82A2A] transition rwr-focus shrink-0"
            style={{
              backgroundColor: 'var(--theme-surface)',
              borderColor: 'var(--theme-border)',
              color: 'var(--theme-text-muted)',
            }}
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
            onClick={() => setActiveTab('schedule')}
            className={`py-2 px-2 rounded-xl text-[11px] sm:text-xs font-bold transition flex items-center justify-center gap-1.5 rwr-focus min-h-[40px] ${
              activeTab === 'schedule'
                ? 'bg-[#059669] text-[#F6F2E9] shadow-xs ring-1 ring-[#C59B27]/50'
                : 'bg-[#F6F2E9] dark:bg-[#0C1815] text-[#1C1B18] dark:text-[#B8B3A6] hover:text-[#0F2E26] dark:hover:text-[#F6F2E9]'
            }`}
          >
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">المواقيت</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('qibla')}
            className={`py-2 px-2 rounded-xl text-[11px] sm:text-xs font-bold transition flex items-center justify-center gap-1.5 rwr-focus min-h-[40px] ${
              activeTab === 'qibla'
                ? 'bg-[#059669] text-[#F6F2E9] shadow-xs ring-1 ring-[#C59B27]/50'
                : 'bg-[#F6F2E9] dark:bg-[#0C1815] text-[#1C1B18] dark:text-[#B8B3A6] hover:text-[#0F2E26] dark:hover:text-[#F6F2E9]'
            }`}
          >
            <Compass className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">بوصلة القبلة</span>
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
            <span className="truncate">طرق الحساب</span>
          </button>
        </div>

        {/* بطاقة المدينة الصغيرة + البحث الفوري عن مدينة + زر GPS عالي الدقة */}
        <section
          aria-label="المدينة المختارة والبحث وتحديد الموقع"
          data-testid="compact-city-card"
          className="bg-[#FAF7F0] dark:bg-[#0F2E26]/80 border border-[#D8D1C0] dark:border-[#243B34] rounded-2xl p-3.5 space-y-3"
        >
          {/* السطر الأول: بطاقة المدينة الحالية + زر GPS */}
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-start gap-2.5 min-w-0 flex-1">
              <div className="w-9 h-9 rounded-xl bg-[#059669]/12 dark:bg-[#059669]/25 border border-[#059669]/30 flex items-center justify-center shrink-0 mt-0.5">
                <MapPin className="w-4 h-4 text-[#059669] dark:text-[#D4AF47]" />
              </div>
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    data-testid="selected-city-name"
                    className="text-sm font-extrabold text-[#0F2E26] dark:text-[#F6F2E9]"
                  >
                    {selectedCity.name}
                  </span>
                  {selectedCity.country && (
                    <span
                      data-testid="selected-city-country"
                      className="text-xs font-semibold text-[#545149] dark:text-[#B8B3A6]"
                    >
                      — {selectedCity.country}
                    </span>
                  )}
                  <span
                    data-testid="selected-city-source"
                    className="text-[10px] font-bold px-2 py-0.5 rounded-md border border-[#C59B27]/45 bg-[#C59B27]/12 text-[#0F2E26] dark:text-[#F6F2E9]"
                  >
                    {sourceLabel}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#545149] dark:text-[#B8B3A6]">
                  <span data-testid="selected-city-timezone" className="font-mono">
                    {activeTimezone || deviceTz} ({cityClock.offsetLabel})
                  </span>
                  <span aria-hidden="true">·</span>
                  <span data-testid="selected-city-clock" className="font-bold text-[#0F2E26] dark:text-[#D4AF47]">
                    الآن في المدينة: {cityClock.time12Ar}
                  </span>
                  {isUsingGPS && typeof savedChoice?.nearestCityDistanceKm === 'number' && savedChoice.nearestCityDistanceKm > 0.5 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>
                        أقرب مدينة على بُعد {savedChoice.nearestCityDistanceKm} كم ({lat.toFixed(3)}, {lng.toFixed(3)})
                      </span>
                    </>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#545149] dark:text-[#B8B3A6]">
                  <span data-testid="active-calc-method">
                    الطريقة: <strong className="text-[#0F2E26] dark:text-[#F6F2E9]">{currentMethodMeta.nameAr}</strong>{' '}
                    ({isMethodManual ? 'يدوية' : 'تلقائية حسب الدولة'})
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              data-testid="gps-locate-btn"
              onClick={handleRequestGPS}
              disabled={isLocatingGps}
              className="px-3 py-2 rounded-xl bg-[#059669] hover:bg-[#047857] text-[#F6F2E9] text-xs font-bold flex items-center gap-1.5 transition active:scale-95 shrink-0 rwr-focus min-h-[40px] cursor-pointer disabled:opacity-70"
            >
              {isLocatingGps ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              ) : (
                <Navigation className="w-3.5 h-3.5 text-[#C59B27] shrink-0" />
              )}
              <span>{isLocatingGps ? 'جاري...' : 'موقعي GPS'}</span>
            </button>
          </div>

          {/* تنبيه واضح عند اختلاف المنطقة الزمنية للمدينة عن توقيت الجهاز */}
          {cityClock.differsFromDevice && (
            <div
              data-testid="timezone-diff-notice"
              className="rounded-xl border border-[#C59B27]/45 bg-[#C59B27]/12 px-3 py-2 text-[11.5px] text-[#0F2E26] dark:text-[#F6F2E9] flex items-center gap-2"
            >
              <Clock className="w-3.5 h-3.5 text-[#C59B27] shrink-0" />
              <span>
                جميع المواقيت أدناه معروضة بتوقيت <strong>{selectedCity.name}</strong> ({cityClock.timeZone} · {cityClock.offsetLabel}) وليس بتوقيت جهازك ({deviceTz}).
              </span>
            </div>
          )}

          {/* شريط البحث عن مدينة بأي بلد */}
          <div className="space-y-2">
            <div className="relative">
              <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-[#545149] dark:text-[#B8B3A6] pointer-events-none" />
              <input
                type="text"
                data-testid="city-search-input"
                value={citySearchQuery}
                onChange={(e) => setCitySearchQuery(e.target.value)}
                placeholder="ابحث عن مدينة (مثلاً: بغداد، القاهرة، لندن، نيويورك، مكة)..."
                aria-label="البحث عن مدينة"
                className="w-full rounded-xl border border-[#D8D1C0] dark:border-[#243B34] bg-[#F6F2E9] dark:bg-[#0C1815] text-[#0F2E26] dark:text-[#F6F2E9] pr-9 pl-9 py-2.5 text-xs sm:text-sm outline-none focus:border-[#059669]"
              />
              {citySearchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setCitySearchQuery('');
                    setSearchResults([]);
                  }}
                  aria-label="مسح البحث"
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center text-[#545149] hover:text-[#0F2E26] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {citySearchQuery.trim() && (
              <div
                data-testid="city-search-results"
                className="max-h-60 overflow-y-auto overscroll-contain rounded-xl border border-[#D8D1C0] dark:border-[#243B34] bg-[#F6F2E9] dark:bg-[#0C1815] divide-y divide-[#D8D1C0]/60 dark:divide-[#243B34]"
              >
                {isSearching ? (
                  <div className="p-3 flex items-center justify-center gap-2 text-xs text-[#545149] dark:text-[#B8B3A6]">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>جاري البحث في المدن...</span>
                  </div>
                ) : searchResults.length > 0 ? (
                  searchResults.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      data-testid="city-search-result-item"
                      onClick={() => handleSelectSearchResult(item)}
                      className="w-full text-right px-3 py-2.5 hover:bg-[#059669]/10 dark:hover:bg-[#059669]/20 transition flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="text-xs sm:text-sm font-bold text-[#0F2E26] dark:text-[#F6F2E9] truncate">
                          {item.name}
                          {item.country ? (
                            <span className="font-medium text-[#545149] dark:text-[#B8B3A6]">
                              {' '}— {item.country}
                            </span>
                          ) : null}
                        </div>
                        <div className="text-[10.5px] text-[#545149] dark:text-[#B8B3A6] truncate font-mono">
                          {item.timezone} · {item.lat.toFixed(2)}, {item.lng.toFixed(2)}
                        </div>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#059669]/12 text-[#059669] dark:text-[#D4AF47] shrink-0">
                        اختيار
                      </span>
                    </button>
                  ))
                ) : (
                  <p className="p-3 text-xs text-center text-[#545149] dark:text-[#B8B3A6]">
                    لا توجد مدينة مطابقة — يمكنك استخدام المتصفح الكامل لجميع دول العالم أدناه.
                  </p>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGlobalPicker((prev) => !prev)}
              className="w-full py-2 px-3 rounded-xl border border-[#D8D1C0] dark:border-[#D4AF47]/35 bg-[#F6F2E9] dark:bg-[#0C1815] text-[#0F2E26] dark:text-[#F6F2E9] text-[11.5px] font-bold text-center cursor-pointer rwr-focus"
            >
              {showGlobalPicker
                ? 'إخفاء قائمة الدول والمحافظات'
                : 'تصفح جميع الدول والمحافظات والمدن (٢٥٠ دولة)'}
            </button>
          </div>

          {showGlobalPicker && (
            <div className="pt-1 border-t border-[#D8D1C0]/70 dark:border-[#243B34]">
              <GlobalLocationPicker
                initialCountryCode={selectedCity.countryCode || savedChoice?.countryCode || 'SA'}
                showGpsButton={false}
                saveButtonLabel="حفظ هذا الموقع لمواقيت الصلاة والقبلة"
                onResolved={handleGlobalPickerResolved}
              />
            </div>
          )}

          {gpsGuidance && (
            <div
              data-testid="gps-error-guidance"
              className="rounded-xl border border-[#C59B27]/50 bg-[#C59B27]/12 p-3 space-y-2 text-xs text-[#0F2E26] dark:text-[#F6F2E9]"
            >
              <div className="flex items-start gap-2 font-bold">
                <AlertCircle className="w-4 h-4 text-[#C59B27] shrink-0 mt-0.5" />
                <div>
                  <p>{gpsGuidance.title}</p>
                  <p className="font-normal opacity-90 mt-0.5">{gpsGuidance.summary}</p>
                </div>
              </div>
              <ol className="list-decimal list-inside space-y-1 pr-1 text-[11.5px] leading-relaxed">
                {gpsGuidance.steps.map((s, idx) => (
                  <li key={idx}>{s}</li>
                ))}
              </ol>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleRequestGPS}
                  className="px-3 py-1.5 rounded-lg bg-[#059669] text-white text-xs font-bold cursor-pointer"
                >
                  إعادة طلب الموقع
                </button>
                <button
                  type="button"
                  onClick={() => setGpsGuidance(null)}
                  className="px-3 py-1.5 rounded-lg border border-[#D8D1C0] dark:border-[#243B34] text-xs font-bold cursor-pointer"
                >
                  استخدام البحث اليدوي أعلاه
                </button>
              </div>
            </div>
          )}

          {gpsStatusMessage && (
            <div
              data-testid="gps-status-message"
              className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium ${
                gpsStatusMessage.type === 'warning'
                  ? 'bg-[#C59B27]/15 text-[#0F2E26] dark:text-[#F6F2E9] border border-[#C59B27]/40'
                  : 'bg-[#059669]/15 text-[#0F2E26] dark:text-[#F6F2E9] border border-[#059669]/45'
              }`}
            >
              {gpsStatusMessage.type === 'warning' ? (
                <AlertCircle className="w-4 h-4 text-[#C59B27] shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-[#059669] dark:text-[#D4AF47] shrink-0" />
              )}
              <span className="leading-relaxed">{gpsStatusMessage.text}</span>
            </div>
          )}
        </section>

        {/* التبويب الأول: جدول المواقيت والصلاة القادمة */}
        {activeTab === 'schedule' && (
          <div className="space-y-4">
            {/* بطاقة الصلاة القادمة والعد التنازلي البارز */}
            <div className="bg-gradient-to-r from-[#0F2E26] via-[#0F2E26] to-[#0F2E26] border-2 border-[#C59B27]/55 rounded-3xl p-4 sm:p-5 text-center shadow-xl relative overflow-hidden text-[#F6F2E9]">
              <div className="text-xs text-[#B8B3A6] font-semibold mb-1 flex items-center justify-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#C59B27] shrink-0" />
                <span>الصلاة القادمة في {selectedCity.name}</span>
              </div>

              <h2
                data-testid="next-prayer-name"
                className="text-2xl sm:text-4xl font-bold font-surah-title text-[#F6F2E9] mb-3"
              >
                صلاة {nextPrayer?.nameAr}
              </h2>

              <div className="inline-block bg-black/30 border border-[#C59B27]/55 px-5 sm:px-7 py-2.5 rounded-2xl shadow-inner max-w-full">
                <div className="text-[11px] text-[#B8B3A6] mb-0.5 font-medium">
                  الوقت المتبقي لرفع الأذان:
                </div>
                <div
                  data-testid="next-prayer-countdown"
                  className="text-2xl sm:text-4xl font-mono font-bold text-[#C59B27] tracking-wider"
                >
                  {formatRemainingTime(remainingSeconds)}
                </div>
              </div>

              <div className="text-xs text-[#B8B3A6] mt-3 flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
                <span>
                  موعد الأذان:{' '}
                  <strong data-testid="next-prayer-time" className="text-[#F6F2E9] text-sm font-mono">
                    {nextPrayer?.timeStr}
                  </strong>
                  <span className="text-[10.5px] opacity-80"> ({cityClock.offsetLabel})</span>
                </span>
                <span aria-hidden="true">·</span>
                <span>{currentMethodMeta.nameAr}</span>
                <span aria-hidden="true">·</span>
                <span>العصر: {asrMethod === 'standard' ? 'الجمهور' : 'الحنفي'}</span>
              </div>
            </div>

            {/* شبكة مواقيت الصلوات الست (الفجر، الشروق، الظهر، العصر، المغرب، العشاء) */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-1 text-xs px-1">
                <span className="font-bold text-[#0F2E26] dark:text-[#D4AF47]">
                  مواقيت اليوم في {selectedCity.name} ({cityClock.timeZone}):
                </span>
                <button
                  type="button"
                  onClick={() => setActiveTab('settings')}
                  className="text-[11px] text-[#059669] dark:text-[#B8B3A6] hover:underline font-semibold cursor-pointer"
                >
                  تعديل طريقة الحساب أو المذهب
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5" data-testid="prayer-times-grid">
                {prayers.map((p) => {
                  const isNext = p.isNext;
                  return (
                    <div
                      key={p.id}
                      data-testid={`prayer-card-${p.id}`}
                      className={`min-w-0 p-3.5 rounded-2xl border-2 transition flex flex-col items-center justify-center text-center ${
                        isNext
                          ? 'bg-[#0F2E26] text-[#F6F2E9] border-[#C59B27] shadow-md ring-2 ring-[#C59B27]/30'
                          : 'bg-[#FAF7F0] dark:bg-[#0F2E26]/50 border-[#D8D1C0] dark:border-[#4F936C]/30 text-[#1C1B18] dark:text-[#F6F2E9]'
                      }`}
                    >
                      <span
                        className={`text-xs font-bold ${
                          isNext ? 'text-[#C59B27]' : 'text-[#545149] dark:text-[#B8B3A6]'
                        }`}
                      >
                        {p.nameAr}
                      </span>
                      <span
                        data-testid={`prayer-time-${p.id}`}
                        className={`text-xl font-bold font-mono mt-1 ${
                          isNext ? 'text-[#F6F2E9]' : 'text-[#0F2E26] dark:text-[#F6F2E9]'
                        }`}
                      >
                        {p.timeStr}
                      </span>
                      <span
                        className={`text-[11px] font-semibold mt-1 ${
                          isNext ? 'text-[#C59B27]' : 'text-[#545149] dark:text-[#B8B3A6]'
                        }`}
                      >
                        {isNext ? 'الصلاة القادمة' : p.isPast ? 'انقضت' : 'قادمة'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* بطاقة تفعيل تنبيهات الصلاة الاختيارية بالكامل (لا تطلب إذناً إلا بضغطة المستخدم) */}
            <section
              aria-label="تنبيهات الصلاة الاختيارية"
              data-testid="prayer-notifications-card"
              className="rounded-2xl border border-[#D8D1C0] dark:border-[#243B34] bg-[#FAF7F0] dark:bg-[#0F2E26]/70 p-3.5 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                  <div className="w-9 h-9 rounded-xl bg-[#059669]/12 dark:bg-[#059669]/25 border border-[#059669]/30 flex items-center justify-center shrink-0">
                    {notifState === 'enabled' ? (
                      <Bell className="w-4 h-4 text-[#059669] dark:text-[#D4AF47]" />
                    ) : (
                      <BellOff className="w-4 h-4 text-[#545149] dark:text-[#B8B3A6]" />
                    )}
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs sm:text-sm font-bold text-[#0F2E26] dark:text-[#F6F2E9]">
                        تنبيهات الصلاة
                      </span>
                      <span
                        data-testid="prayer-notif-status-badge"
                        className={`text-[10.5px] font-bold px-2 py-0.5 rounded-md border ${
                          notifState === 'enabled'
                            ? 'bg-[#059669]/15 border-[#059669]/40 text-[#059669] dark:text-[#D4AF47]'
                            : notifState === 'denied'
                              ? 'bg-[#C59B27]/15 border-[#C59B27]/45 text-[#0F2E26] dark:text-[#F6F2E9]'
                              : 'bg-[#F6F2E9] dark:bg-[#0C1815] border-[#D8D1C0] dark:border-[#243B34] text-[#545149] dark:text-[#B8B3A6]'
                        }`}
                      >
                        {notifState === 'enabled'
                          ? 'مفعّلة'
                          : notifState === 'denied'
                            ? 'مرفوضة'
                            : 'غير مفعّلة'}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#545149] dark:text-[#B8B3A6] leading-relaxed">
                      اختيارية بالكامل؛ ترتبط تلقائياً بمواقيت {selectedCity.name} وطريقة الحساب المختارة.
                    </p>
                  </div>
                </div>

                {notifState === 'enabled' ? (
                  <button
                    type="button"
                    data-testid="disable-prayer-notif-btn"
                    onClick={handleDisablePrayerNotifications}
                    className="px-3 py-2 rounded-xl border border-[#D8D1C0] dark:border-[#243B34] bg-[#F6F2E9] dark:bg-[#0C1815] text-[#0F2E26] dark:text-[#F6F2E9] text-xs font-bold cursor-pointer shrink-0 min-h-[38px]"
                  >
                    إيقاف التنبيهات
                  </button>
                ) : browserNotifPerm !== 'unsupported' ? (
                  <button
                    type="button"
                    data-testid="enable-prayer-notif-btn"
                    onClick={() => void handleEnablePrayerNotifications()}
                    disabled={isRequestingNotif}
                    className="px-3.5 py-2 rounded-xl bg-[#059669] hover:bg-[#047857] text-[#F6F2E9] text-xs font-bold cursor-pointer shrink-0 min-h-[38px] disabled:opacity-70"
                  >
                    {isRequestingNotif ? 'جاري...' : 'تفعيل تنبيهات الصلاة'}
                  </button>
                ) : null}
              </div>

              {notifState === 'denied' && (
                <p
                  data-testid="prayer-notif-denied-guide"
                  className="text-[11.5px] leading-relaxed text-[#545149] dark:text-[#B8B3A6] border-t border-[#D8D1C0]/70 dark:border-[#243B34] pt-2"
                >
                  الإشعارات محظورة حالياً في المتصفح أو النظام. لتفعيلها لاحقاً: افتح إعدادات الموقع (أيقونة القفل بجانب العنوان) أو إعدادات الهاتف ← التطبيقات ← الإشعارات، ثم اسمح بها. لن يكرّر التطبيق طلب الإذن تلقائياً.
                </p>
              )}

              {browserNotifPerm === 'unsupported' && (
                <p className="text-[11px] text-[#545149] dark:text-[#B8B3A6] border-t border-[#D8D1C0]/70 dark:border-[#243B34] pt-2">
                  هذا المتصفح لا يدعم إشعارات الويب.
                </p>
              )}
            </section>

            {/* رابط الانتقال السريع لاستوديو الأذان والمؤذنين */}
            {onOpenAdhanStudio && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAdhanStudio();
                }}
                className="w-full text-right bg-[#FAF7F0] dark:bg-[#0F2E26]/70 border border-[#D8D1C0] dark:border-[#D4AF47]/40 hover:border-[#059669] dark:hover:border-[#D4AF47] rounded-2xl p-3.5 flex items-center justify-between gap-3 cursor-pointer transition group shadow-xs rwr-focus"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-10 h-10 rounded-xl bg-[#059669] text-[#F6F2E9] flex items-center justify-center shrink-0">
                    <Volume2 className="w-5 h-5 text-[#C59B27]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="font-bold text-sm text-[#0F2E26] dark:text-[#F6F2E9] truncate">
                      تخصيص أصوات الأذان والمؤذنين والتنبيهات
                    </h4>
                    <p className="text-xs text-[#545149] dark:text-[#B8B3A6] truncate">
                      ضبط صوت المؤذن وتفعيل أو كتم التنبيه لكل صلاة بصورة مستقلة
                    </p>
                  </div>
                </div>
                <ArrowLeft className="w-4 h-4 text-[#059669] dark:text-[#D4AF47] group-hover:-translate-x-1 transition shrink-0" />
              </button>
            )}
          </div>
        )}

        {/* التبويب الثاني: بوصلة القبلة */}
        {activeTab === 'qibla' && (
          <div className="space-y-4 text-center">
            <div className="bg-[#FAF7F0] dark:bg-[#0F2E26]/70 border border-[#D8D1C0] dark:border-[#243B34] rounded-2xl p-3.5 text-xs text-[#1C1B18] dark:text-[#B8B3A6]">
              <span className="font-bold text-[#0F2E26] dark:text-[#F6F2E9] block mb-1 text-sm">
                🕋 اتجاه القبلة نحو الكعبة المشرفة بمكة المكرمة
              </span>
              <p className="leading-relaxed">
                محسوبة فلكياً وهندسياً استناداً لإحداثيات {selectedCity.name}. وجّه أعلى الهاتف نحو المؤشر الذهبي.
              </p>
            </div>

            {/* قرص البوصلة */}
            <div className="relative w-60 h-60 sm:w-72 sm:h-72 mx-auto rounded-full bg-gradient-to-tr from-[#0F2E26] to-[#059669] border-4 border-[#C59B27] shadow-2xl flex items-center justify-center overflow-hidden">
              <span className="absolute top-3 font-bold text-[#C59B27] text-xs sm:text-sm">شمال (N)</span>
              <span className="absolute bottom-3 font-bold text-[#B8B3A6] text-xs">جنوب (S)</span>
              <span className="absolute right-3 font-bold text-[#B8B3A6] text-xs">شرق (E)</span>
              <span className="absolute left-3 font-bold text-[#B8B3A6] text-xs">غرب (W)</span>

              <div className="w-44 h-44 sm:w-48 sm:h-48 rounded-full border border-[#D8D1C0] absolute" />
              <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full border border-[#D8D1C0] absolute" />

              <div
                className="w-full h-full absolute transition-transform duration-700 ease-out flex items-center justify-center"
                style={{ transform: `rotate(${qiblaInfo.bearingDegrees}deg)` }}
              >
                <div className="w-1.5 h-24 sm:h-28 bg-gradient-to-t from-transparent via-[#C59B27] to-[#F6F2E9] rounded-full shadow-lg -translate-y-10 sm:-translate-y-12 relative">
                  <div className="w-6 h-6 rounded-full bg-[#C59B27] border-2 border-[#0F2E26] absolute -top-3 -left-[9px] flex items-center justify-center text-[10px] font-bold text-[#0F2E26] shadow-md">
                    🕋
                  </div>
                </div>
              </div>

              <div className="w-10 h-10 rounded-full bg-[#0F2E26] border-2 border-[#C59B27] flex items-center justify-center shadow-md z-10">
                <Compass className="w-5 h-5 text-[#C59B27]" />
              </div>
            </div>

            {/* بيانات القبلة */}
            <div className="grid grid-cols-3 gap-2 max-w-md mx-auto pt-1">
              <div className="bg-[#FAF7F0] dark:bg-[#0F2E26]/70 border border-[#D8D1C0] dark:border-[#243B34] rounded-2xl p-2.5 min-w-0">
                <span className="block text-[#545149] dark:text-[#B8B3A6] text-[11px]">زاوية القبلة</span>
                <span className="font-bold text-base text-[#0F2E26] dark:text-[#D4AF47] font-mono">
                  {toArabicDigits(qiblaInfo.bearingDegrees)}°
                </span>
              </div>

              <div className="bg-[#FAF7F0] dark:bg-[#0F2E26]/70 border border-[#D8D1C0] dark:border-[#243B34] rounded-2xl p-2.5 min-w-0">
                <span className="block text-[#545149] dark:text-[#B8B3A6] text-[11px]">الاتجاه العام</span>
                <span className="font-bold text-xs sm:text-sm text-[#059669] dark:text-[#F6F2E9] block truncate">
                  {qiblaInfo.directionLabel}
                </span>
              </div>

              <div className="bg-[#FAF7F0] dark:bg-[#0F2E26]/70 border border-[#D8D1C0] dark:border-[#243B34] rounded-2xl p-2.5 min-w-0">
                <span className="block text-[#545149] dark:text-[#B8B3A6] text-[11px]">المسافة لمكة</span>
                <span className="font-bold text-xs sm:text-sm text-[#0F2E26] dark:text-[#F6F2E9] font-mono">
                  {toArabicDigits(qiblaInfo.distanceKm)} <span className="text-[10px]">كم</span>
                </span>
              </div>
            </div>
          </div>
        )}

        {/* التبويب الثالث: إعدادات طرق الحساب الفلكي والمذهب الفقهي */}
        {activeTab === 'settings' && (
          <div className="space-y-4">
            {/* حالة الاختيار التلقائي أو اليدوي */}
            <div className="rounded-2xl border border-[#D8D1C0] dark:border-[#243B34] bg-[#FAF7F0] dark:bg-[#0F2E26]/70 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="space-y-0.5 min-w-0 flex-1">
                <p className="font-bold text-[#0F2E26] dark:text-[#F6F2E9]">
                  {isMethodManual
                    ? 'تم اختيار طريقة الحساب يدوياً'
                    : 'طريقة الحساب محددة تلقائياً حسب الدولة المختارة'}
                </p>
                <p className="text-[11px] text-[#545149] dark:text-[#B8B3A6]">
                  الافتراضية لـ {selectedCity.country || 'هذا الموقع'}: {autoMethodMeta.nameAr}
                </p>
              </div>
              {isMethodManual && (
                <button
                  type="button"
                  data-testid="reset-method-auto-btn"
                  onClick={handleResetMethodToAuto}
                  className="px-3 py-1.5 rounded-xl border border-[#059669]/40 bg-[#059669]/10 text-[#059669] dark:text-[#D4AF47] font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>العودة للتلقائي</span>
                </button>
              )}
            </div>

            {/* اختيار هيئة الحساب */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-[#0F2E26] dark:text-[#D4AF47]">
                هيئة الحساب الفلكي المعتمدة (تُحفظ تلقائياً):
              </label>
              <div className="space-y-2">
                {CALCULATION_METHODS.map((m) => {
                  const isSelected = calcMethod === m.id;
                  const isCountryDefault = m.id === autoMethodForCountry;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      data-testid={`calc-method-${m.id}`}
                      onClick={() => handleSaveMethod(m.id)}
                      className={`w-full text-right p-3.5 rounded-2xl border-2 transition cursor-pointer flex items-center justify-between gap-2 rwr-focus ${
                        isSelected
                          ? 'bg-[#059669]/15 dark:bg-[#0F2E26] border-[#059669] dark:border-[#D4AF47] shadow-xs'
                          : 'bg-[#FAF7F0] dark:bg-[#0F2E26]/40 border-[#D8D1C0] dark:border-[#4F936C]/25 hover:border-[#059669]/45'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5 font-bold text-xs sm:text-sm text-[#0F2E26] dark:text-[#F6F2E9]">
                          <span>{m.nameAr}</span>
                          {isCountryDefault && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#C59B27]/15 text-[#0F2E26] dark:text-[#D4AF47]">
                              مقترحة للدولة
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#545149] dark:text-[#B8B3A6] mt-0.5">
                          {m.subnameAr}
                        </div>
                      </div>
                      {isSelected && (
                        <span className="w-6 h-6 rounded-full bg-[#059669] text-[#F6F2E9] flex items-center justify-center shrink-0">
                          <Check className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* اختيار مذهب حساب صلاة العصر */}
            <div className="space-y-2 pt-3 border-t border-[#D8D1C0] dark:border-[#243B34]">
              <label className="block text-xs font-bold text-[#0F2E26] dark:text-[#D4AF47]">
                المذهب الفقهي لحساب وقت صلاة العصر:
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleSaveAsr('standard')}
                  className={`p-3.5 rounded-2xl border-2 text-right transition rwr-focus cursor-pointer ${
                    asrMethod === 'standard'
                      ? 'bg-[#059669]/15 dark:bg-[#0F2E26] border-[#059669] dark:border-[#D4AF47]'
                      : 'bg-[#FAF7F0] dark:bg-[#0F2E26]/40 border-[#D8D1C0] dark:border-[#4F936C]/25'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#0F2E26] dark:text-[#F6F2E9]">
                      الجمهور (الشافعي والمالكي والحنبلي)
                    </span>
                    {asrMethod === 'standard' && <Check className="w-4 h-4 text-[#059669] dark:text-[#D4AF47] shrink-0" />}
                  </div>
                  <div className="text-[11px] text-[#545149] dark:text-[#B8B3A6] mt-1">
                    يدخل وقت العصر إذا صار ظل كل شيء مثله (ظل واحد)
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleSaveAsr('hanafi')}
                  className={`p-3.5 rounded-2xl border-2 text-right transition rwr-focus cursor-pointer ${
                    asrMethod === 'hanafi'
                      ? 'bg-[#059669]/15 dark:bg-[#0F2E26] border-[#059669] dark:border-[#D4AF47]'
                      : 'bg-[#FAF7F0] dark:bg-[#0F2E26]/40 border-[#D8D1C0] dark:border-[#4F936C]/25'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#0F2E26] dark:text-[#F6F2E9]">
                      المذهب الحنفي
                    </span>
                    {asrMethod === 'hanafi' && <Check className="w-4 h-4 text-[#059669] dark:text-[#D4AF47] shrink-0" />}
                  </div>
                  <div className="text-[11px] text-[#545149] dark:text-[#B8B3A6] mt-1">
                    يدخل وقت العصر إذا صار ظل كل شيء مثليه (ظلان)
                  </div>
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* تذييل الصفحة */}
      <footer className="mt-auto border-t border-[#D8D1C0] dark:border-[#243B34] bg-[#FAF7F0] dark:bg-[#10201C] px-4 py-3 pb-[max(0.75rem,var(--rwr-safe-bottom,0px))]">
        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs text-[#545149] dark:text-[#B8B3A6]">
          <span className="text-[11px] sm:text-xs font-medium">
            حساب فلكي محلي ١٠٠٪ دون حاجة للاتصال بالإنترنت
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-[#059669] hover:bg-[#047857] text-[#F6F2E9] font-bold text-xs transition shadow-xs rwr-focus min-h-[38px] cursor-pointer"
          >
            العودة للرئيسية
          </button>
        </div>
      </footer>
    </div>
  );
};
