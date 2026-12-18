import React, { useState, useEffect, useRef } from 'react';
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
  CheckCircle2
} from 'lucide-react';
import {
  POPULAR_CITIES,
  CALCULATION_METHODS,
  LocationCity,
  CalculationMethodId,
  AsrMethodId,
  calculatePrayerTimes,
  calculateQibla,
  formatRemainingTime
} from '../utils/prayerTimes';
import { toArabicDigits } from '../utils/arabicNumbers';
import { RuhCardEmblem } from './RuhCardEmblem';
import { ARAB_COUNTRIES } from '../data/arabLocations';
import {
  SavedLocationChoice,
  LocationErrorGuidance,
  getLocationErrorGuidance,
  getSavedLocationChoice,
  hasUserDecidedLocation,
  requestLocalBrowserGeolocation,
  saveGpsLocationLocally,
  saveManualArabLocationLocally,
} from '../utils/locationManager';
import { LocationPermissionPrompt } from './LocationPermissionPrompt';

interface PrayerTimesModalProps {
  isOpen: boolean;
  onClose: () => void;
  isOnline: boolean;
  onOpenAdhanStudio?: () => void;
}

export const PrayerTimesModal: React.FC<PrayerTimesModalProps> = ({
  isOpen,
  onClose,
  onOpenAdhanStudio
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
  const [selectedCity, setSelectedCity] = useState<LocationCity>(() => {
    try {
      const saved = localStorage.getItem('rwr_selected_city_v2');
      if (saved) return JSON.parse(saved);
    } catch {}
    return POPULAR_CITIES[0]; // مكة المكرمة
  });

  const [calcMethod, setCalcMethod] = useState<CalculationMethodId>(() => {
    return (localStorage.getItem('rwr_calc_method_v1') as CalculationMethodId) || 'umm_al_qura';
  });

  const [asrMethod, setAsrMethod] = useState<AsrMethodId>(() => {
    return (localStorage.getItem('rwr_asr_method_v1') as AsrMethodId) || 'standard';
  });

  const [showLocationPrompt, setShowLocationPrompt] = useState<boolean>(
    () => !hasUserDecidedLocation()
  );
  const [isUsingGPS, setIsUsingGPS] = useState<boolean>(() => {
    const saved = getSavedLocationChoice();
    return saved?.mode === 'gps';
  });
  const [customCoords, setCustomCoords] = useState<{ lat: number; lng: number } | null>(() => {
    const saved = getSavedLocationChoice();
    if (saved?.mode === 'gps') {
      return { lat: saved.lat, lng: saved.lng };
    }
    return null;
  });
  const [arabCountryId, setArabCountryId] = useState<string>(() => {
    const saved = getSavedLocationChoice();
    return saved?.countryId || ARAB_COUNTRIES[0].id;
  });
  const [arabGovernorateId, setArabGovernorateId] = useState<string>(() => {
    const saved = getSavedLocationChoice();
    const country = ARAB_COUNTRIES.find((c) => c.id === saved?.countryId) || ARAB_COUNTRIES[0];
    const gov = country.governorates.find((g) => g.id === saved?.governorateId) || country.governorates[0];
    return gov.id;
  });
  const [arabCityId, setArabCityId] = useState<string>(() => {
    const saved = getSavedLocationChoice();
    const country = ARAB_COUNTRIES.find((c) => c.id === saved?.countryId) || ARAB_COUNTRIES[0];
    const gov = country.governorates.find((g) => g.id === saved?.governorateId) || country.governorates[0];
    const city = gov.cities.find((ct) => ct.id === saved?.cityId) || gov.cities[0];
    return city.id;
  });
  const [gpsStatusMessage, setGpsStatusMessage] = useState<{ type: 'info' | 'warning'; text: string } | null>(null);
  const [gpsGuidance, setGpsGuidance] = useState<LocationErrorGuidance | null>(null);
  const [activeTab, setActiveTab] = useState<'schedule' | 'qibla' | 'settings'>('schedule');

  const [now, setNow] = useState<Date>(new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    if (!hasUserDecidedLocation()) {
      setShowLocationPrompt(true);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const activeArabCountry =
    ARAB_COUNTRIES.find((c) => c.id === arabCountryId) || ARAB_COUNTRIES[0];
  const activeArabGov =
    activeArabCountry.governorates.find((g) => g.id === arabGovernorateId) ||
    activeArabCountry.governorates[0];

  const lat = customCoords ? customCoords.lat : selectedCity.lat;
  const lng = customCoords ? customCoords.lng : selectedCity.lng;

  const { prayers, nextPrayer, remainingSeconds } = calculatePrayerTimes(lat, lng, now, {
    methodId: calcMethod,
    asrMethodId: asrMethod
  });

  const qiblaInfo = calculateQibla(lat, lng);
  const currentMethodMeta = CALCULATION_METHODS.find((m) => m.id === calcMethod) || CALCULATION_METHODS[0];

  const handlePromptResolved = (choice: SavedLocationChoice) => {
    setShowLocationPrompt(false);
    if (choice.mode === 'gps') {
      setCustomCoords({ lat: choice.lat, lng: choice.lng });
      setIsUsingGPS(true);
      setGpsStatusMessage({
        type: 'info',
        text: 'تم تحديث المواقيت واتجاه القبلة وفق موقعك الجغرافي الحالي (محلياً على جهازك فقط).'
      });
    } else {
      setIsUsingGPS(false);
      setCustomCoords(null);
      if (choice.countryId) setArabCountryId(choice.countryId);
      if (choice.governorateId) setArabGovernorateId(choice.governorateId);
      if (choice.cityId) setArabCityId(choice.cityId);
      setSelectedCity({
        id: choice.cityId || 'manual-city',
        name: choice.cityName || selectedCity.name,
        country: choice.countryName || selectedCity.country,
        region: choice.governorateName || selectedCity.region,
        lat: choice.lat,
        lng: choice.lng,
      });
      setGpsStatusMessage({
        type: 'info',
        text: `تم حفظ موقعك: ${choice.label}`
      });
    }
  };

  const handleSelectArabManual = (cId: string, gId: string, ctId: string) => {
    const saved = saveManualArabLocationLocally(cId, gId, ctId);
    setArabCountryId(saved.countryId || cId);
    setArabGovernorateId(saved.governorateId || gId);
    setArabCityId(saved.cityId || ctId);
    setIsUsingGPS(false);
    setCustomCoords(null);
    setSelectedCity({
      id: saved.cityId || ctId,
      name: saved.cityName || '',
      country: saved.countryName || '',
      region: saved.governorateName || '',
      lat: saved.lat,
      lng: saved.lng,
    });
    setGpsStatusMessage(null);
    setGpsGuidance(null);
  };

  const handleRequestGPS = async () => {
    setGpsGuidance(null);
    setGpsStatusMessage({
      type: 'info',
      text: 'جاري تحديد الإحداثيات الجغرافية لموقعك الحالي محلياً...'
    });

    const res = await requestLocalBrowserGeolocation();
    if (res.ok) {
      const saved = saveGpsLocationLocally(res.lat, res.lng);
      setCustomCoords({ lat: saved.lat, lng: saved.lng });
      setIsUsingGPS(true);
      setGpsStatusMessage({
        type: 'info',
        text: 'تم تحديث المواقيت واتجاه القبلة وفق موقعك الجغرافي الحالي (GPS).'
      });
    } else {
      setGpsStatusMessage(null);
      setGpsGuidance(getLocationErrorGuidance(res.reason));
    }
  };

  const handleSaveMethod = (method: CalculationMethodId) => {
    setCalcMethod(method);
    localStorage.setItem('rwr_calc_method_v1', method);
  };

  const handleSaveAsr = (asr: AsrMethodId) => {
    setAsrMethod(asr);
    localStorage.setItem('rwr_asr_method_v1', asr);
  };

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 bg-[#F6F2E9] dark:bg-[#0C1815] text-[#1C1B18] dark:text-[#F6F2E9] overflow-y-auto overflow-x-hidden flex flex-col animate-fade-in font-sans transition-colors"
      role="dialog"
      aria-modal="true"
      aria-labelledby="prayer-times-title"
    >
      {/* ترويسة الصفحة الثابتة */}
      <header
        className="sticky top-0 z-30 backdrop-blur-md border-b pt-[max(0.75rem,env(safe-area-inset-top,0px))] pb-3 pl-[max(0.75rem,env(safe-area-inset-left,0px))] pr-[max(0.75rem,env(safe-area-inset-right,0px))] sm:pl-[max(1.5rem,env(safe-area-inset-left,0px))] sm:pr-[max(1.5rem,env(safe-area-inset-right,0px))] shadow-sm transition-colors"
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
                حساب فلكي محلي دقيق دون إنترنت • اتجاه القبلة لكافة مدن العالم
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
          
          {/* شريط اختيار الدولة والمحافظة والمدينة وتحديد الموقع الجغرافي */}
          <div className="bg-[#FAF7F0] dark:bg-[#0F2E26]/80 border border-[#D8D1C0] dark:border-[#243B34] rounded-2xl p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-[#1C1B18] dark:text-[#F6F2E9] font-bold">
                <MapPin className="w-4 h-4 text-[#059669] dark:text-[#D4AF47] shrink-0" />
                <span>
                  الموقع الحالي: {isUsingGPS ? 'موقعي الجغرافي (GPS)' : `${selectedCity.name} (${selectedCity.country})`}
                </span>
              </div>

              <button
                type="button"
                onClick={handleRequestGPS}
                className="px-3 py-1.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-[#F6F2E9] text-xs font-bold flex items-center gap-1.5 transition active:scale-95 shrink-0 rwr-focus min-h-[36px] cursor-pointer"
              >
                <Navigation className="w-3.5 h-3.5 text-[#C59B27] shrink-0" />
                <span>تحديد الموقع (GPS)</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select
                aria-label="اختيار الدولة العربية"
                value={arabCountryId}
                onChange={(e) => {
                  const nextCountry = ARAB_COUNTRIES.find((c) => c.id === e.target.value);
                  if (!nextCountry) return;
                  const firstGov = nextCountry.governorates[0];
                  const firstCity = firstGov.cities[0];
                  handleSelectArabManual(nextCountry.id, firstGov.id, firstCity.id);
                }}
                className="bg-[#F6F2E9] dark:bg-[#0C1815] text-[#0F2E26] dark:text-[#F6F2E9] border border-[#D8D1C0] dark:border-[#D4AF47]/40 rounded-xl px-2.5 py-2 text-xs font-bold focus:outline-none cursor-pointer rwr-focus"
              >
                {ARAB_COUNTRIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="اختيار المحافظة أو المنطقة"
                value={activeArabGov.id}
                onChange={(e) => {
                  const nextGov = activeArabCountry.governorates.find((g) => g.id === e.target.value);
                  if (!nextGov) return;
                  handleSelectArabManual(activeArabCountry.id, nextGov.id, nextGov.cities[0].id);
                }}
                className="bg-[#F6F2E9] dark:bg-[#0C1815] text-[#0F2E26] dark:text-[#F6F2E9] border border-[#D8D1C0] dark:border-[#D4AF47]/40 rounded-xl px-2.5 py-2 text-xs font-bold focus:outline-none cursor-pointer rwr-focus"
              >
                {activeArabCountry.governorates.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="اختيار المدينة"
                value={arabCityId}
                onChange={(e) => {
                  handleSelectArabManual(activeArabCountry.id, activeArabGov.id, e.target.value);
                }}
                className="bg-[#F6F2E9] dark:bg-[#0C1815] text-[#0F2E26] dark:text-[#F6F2E9] border border-[#D8D1C0] dark:border-[#D4AF47]/40 rounded-xl px-2.5 py-2 text-xs font-bold focus:outline-none cursor-pointer rwr-focus"
              >
                {activeArabGov.cities.map((ct) => (
                  <option key={ct.id} value={ct.id}>
                    {ct.name}
                  </option>
                ))}
              </select>
            </div>

            {gpsGuidance && (
              <div className="rounded-xl border border-[#C59B27]/50 bg-[#C59B27]/12 p-3 space-y-2 text-xs text-[#0F2E26] dark:text-[#F6F2E9]">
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
                    الاختيار اليدوي أعلاه
                  </button>
                </div>
              </div>
            )}

            {gpsStatusMessage && (
              <div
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
          </div>

          {/* التبويب الأول: جدول المواقيت والصلاة القادمة */}
          {activeTab === 'schedule' && (
            <div className="space-y-4">
              
              {/* بطاقة الصلاة القادمة والعد التنازلي البارز */}
              <div className="bg-gradient-to-r from-[#0F2E26] via-[#0F2E26] to-[#0F2E26] border-2 border-[#C59B27]/55 rounded-3xl p-4 sm:p-5 text-center shadow-xl relative overflow-hidden text-[#F6F2E9]">
                <div className="text-xs text-[#B8B3A6] font-semibold mb-1 flex items-center justify-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#C59B27] shrink-0" />
                  <span>الصلاة القادمة بإذن الله تعالى</span>
                </div>
                
                <h2 className="text-2xl sm:text-4xl font-bold font-surah-title text-[#F6F2E9] mb-3">
                  صلاة {nextPrayer?.nameAr}
                </h2>

                <div className="inline-block bg-black/30 border border-[#C59B27]/55 px-5 sm:px-7 py-2.5 rounded-2xl shadow-inner max-w-full">
                  <div className="text-[11px] text-[#B8B3A6] mb-0.5 font-medium">
                    الوقت المتبقي لرفع الأذان:
                  </div>
                  <div className="text-2xl sm:text-4xl font-mono font-bold text-[#C59B27] tracking-wider">
                    {formatRemainingTime(remainingSeconds)}
                  </div>
                </div>

                <div className="text-xs text-[#B8B3A6] mt-3 flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
                  <span>
                    موعد الأذان: <strong className="text-[#F6F2E9] text-sm font-mono">{nextPrayer?.timeStr}</strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{currentMethodMeta.nameAr}</span>
                  <span aria-hidden="true">·</span>
                  <span>العصر: {asrMethod === 'standard' ? 'الجمهور (ظل مثل)' : 'الحنفي (ظلان)'}</span>
                </div>
              </div>

              {/* شبكة مواقيت الصلوات الست (الفجر، الشروق، الظهر، العصر، المغرب، العشاء) */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-1 text-xs px-1">
                  <span className="font-bold text-[#0F2E26] dark:text-[#D4AF47]">
                    مواقيت اليوم في {isUsingGPS ? 'موقعك الحالي' : selectedCity.name}:
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('settings')}
                    className="text-[11px] text-[#059669] dark:text-[#B8B3A6] hover:underline font-semibold"
                  >
                    تعديل طريقة الحساب أو المذهب
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {prayers.map((p) => {
                    const isNext = p.isNext;

                    return (
                      <div
                        key={p.id}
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
                          className={`text-xl font-bold font-mono mt-1 ${
                            isNext ? 'text-[#F6F2E9]' : 'text-[#0F2E26] dark:text-[#F6F2E9]'
                          }`}
                        >
                          {p.timeStr}
                        </span>
                        <span
                          className={`text-[11px] font-semibold mt-1 ${
                            isNext
                              ? 'text-[#C59B27]'
                              : 'text-[#545149] dark:text-[#B8B3A6]'
                          }`}
                        >
                          {isNext ? 'الصلاة القادمة' : p.isPast ? 'انقضت' : 'قادمة'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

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
                  محسوبة فلكياً وهندسياً استناداً لإحداثيات {isUsingGPS ? 'موقعك الجغرافي الحالي' : selectedCity.name}. وجّه أعلى الهاتف نحو المؤشر الذهبي.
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
              
              {/* اختيار هيئة الحساب */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-[#0F2E26] dark:text-[#D4AF47]">
                  هيئة الحساب الفلكي المعتمدة (تُحفظ تلقائياً):
                </label>
                <div className="space-y-2">
                  {CALCULATION_METHODS.map((m) => {
                    const isSelected = calcMethod === m.id;

                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => handleSaveMethod(m.id)}
                        className={`w-full text-right p-3.5 rounded-2xl border-2 transition cursor-pointer flex items-center justify-between gap-2 rwr-focus ${
                          isSelected
                            ? 'bg-[#059669]/15 dark:bg-[#0F2E26] border-[#059669] dark:border-[#D4AF47] shadow-xs'
                            : 'bg-[#FAF7F0] dark:bg-[#0F2E26]/40 border-[#D8D1C0] dark:border-[#4F936C]/25 hover:border-[#059669]/45'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="font-bold text-xs sm:text-sm text-[#0F2E26] dark:text-[#F6F2E9]">
                            {m.nameAr}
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
                    className={`p-3.5 rounded-2xl border-2 text-right transition rwr-focus ${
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
                    className={`p-3.5 rounded-2xl border-2 text-right transition rwr-focus ${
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
      <footer className="mt-auto border-t border-[#D8D1C0] dark:border-[#243B34] bg-[#FAF7F0] dark:bg-[#10201C] px-4 py-3">
        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs text-[#545149] dark:text-[#B8B3A6]">
          <span className="text-[11px] sm:text-xs font-medium">
            حساب فلكي محلي ١٠٠٪ دون حاجة للاتصال بالإنترنت
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-[#059669] hover:bg-[#047857] text-[#F6F2E9] font-bold text-xs transition shadow-xs rwr-focus min-h-[38px]"
          >
            العودة للرئيسية
          </button>
        </div>
      </footer>
      {/* طلب إذن الموقع عند أول فتح لمواقيت الصلاة فقط */}
      {showLocationPrompt && (
        <LocationPermissionPrompt
          onLocationResolved={handlePromptResolved}
          onClose={() => setShowLocationPrompt(false)}
        />
      )}
    </div>
  );
};
