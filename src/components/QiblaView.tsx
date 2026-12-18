import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  ArrowRight,
  Compass,
  MapPin,
  Navigation,
  LocateFixed,
  Check,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { ARAB_COUNTRIES } from '../data/arabLocations';
import { calculateQibla } from '../utils/prayerTimes';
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

interface QiblaViewProps {
  onBack: () => void;
  onCitySynced?: () => void;
}

interface SavedQiblaSelection {
  countryId: string;
  governorateId: string;
  cityId: string;
}

const QIBLA_STORAGE_KEY = 'rwr_qibla_location_v1';

function loadSavedSelection(): SavedQiblaSelection {
  const defaultCountry = ARAB_COUNTRIES[0];
  const defaultGov = defaultCountry.governorates[0];
  const defaultCity = defaultGov.cities[0];

  const savedChoice = getSavedLocationChoice();
  if (savedChoice?.mode === 'manual' && savedChoice.countryId && savedChoice.governorateId && savedChoice.cityId) {
    const country = ARAB_COUNTRIES.find((c) => c.id === savedChoice.countryId) || defaultCountry;
    const gov =
      country.governorates.find((g) => g.id === savedChoice.governorateId) ||
      country.governorates[0];
    const city = gov.cities.find((ct) => ct.id === savedChoice.cityId) || gov.cities[0];
    return {
      countryId: country.id,
      governorateId: gov.id,
      cityId: city.id,
    };
  }

  try {
    const raw = localStorage.getItem(QIBLA_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SavedQiblaSelection>;
      const country = ARAB_COUNTRIES.find((c) => c.id === parsed.countryId) || defaultCountry;
      const gov =
        country.governorates.find((g) => g.id === parsed.governorateId) ||
        country.governorates[0];
      const city = gov.cities.find((ct) => ct.id === parsed.cityId) || gov.cities[0];
      return {
        countryId: country.id,
        governorateId: gov.id,
        cityId: city.id,
      };
    }
  } catch {
    // Fallback to default Saudi Arabia -> Riyadh
  }

  return {
    countryId: defaultCountry.id,
    governorateId: defaultGov.id,
    cityId: defaultCity.id,
  };
}

export const QiblaView: React.FC<QiblaViewProps> = ({ onBack, onCitySynced }) => {
  const [showLocationPrompt, setShowLocationPrompt] = useState<boolean>(
    () => !hasUserDecidedLocation()
  );
  const [selection, setSelection] = useState<SavedQiblaSelection>(() => loadSavedSelection());
  const [gpsLocation, setGpsLocation] = useState<{
    lat: number;
    lng: number;
    label: string;
  } | null>(() => {
    const savedChoice = getSavedLocationChoice();
    if (savedChoice?.mode === 'gps') {
      return {
        lat: savedChoice.lat,
        lng: savedChoice.lng,
        label: savedChoice.label,
      };
    }
    return null;
  });
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsGuidance, setGpsGuidance] = useState<LocationErrorGuidance | null>(null);
  const [syncedMessage, setSyncedMessage] = useState(false);

  // بوصلة الجهاز الحية (اختيارية عند توفر حساس الاتجاه)
  const [liveCompassActive, setLiveCompassActive] = useState(false);
  const [deviceHeading, setDeviceHeading] = useState<number | null>(null);
  const [compassNotice, setCompassNotice] = useState<string | null>(null);

  const selectedCountry = useMemo(
    () => ARAB_COUNTRIES.find((c) => c.id === selection.countryId) || ARAB_COUNTRIES[0],
    [selection.countryId]
  );

  const selectedGovernorate = useMemo(
    () =>
      selectedCountry.governorates.find((g) => g.id === selection.governorateId) ||
      selectedCountry.governorates[0],
    [selectedCountry, selection.governorateId]
  );

  const selectedCity = useMemo(
    () =>
      selectedGovernorate.cities.find((ct) => ct.id === selection.cityId) ||
      selectedGovernorate.cities[0],
    [selectedGovernorate, selection.cityId]
  );

  useEffect(() => {
    try {
      localStorage.setItem(QIBLA_STORAGE_KEY, JSON.stringify(selection));
    } catch {
      // ignore storage errors
    }
  }, [selection]);

  const handlePromptResolved = (choice: SavedLocationChoice) => {
    setShowLocationPrompt(false);
    setGpsGuidance(null);
    if (choice.mode === 'gps') {
      setGpsLocation({
        lat: choice.lat,
        lng: choice.lng,
        label: choice.label,
      });
    } else {
      setGpsLocation(null);
      if (choice.countryId && choice.governorateId && choice.cityId) {
        setSelection({
          countryId: choice.countryId,
          governorateId: choice.governorateId,
          cityId: choice.cityId,
        });
      }
    }
    onCitySynced?.();
  };

  const activeCoords = useMemo(() => {
    if (gpsLocation) {
      return {
        lat: gpsLocation.lat,
        lng: gpsLocation.lng,
        displayName: gpsLocation.label,
        isGps: true,
      };
    }
    return {
      lat: selectedCity.lat,
      lng: selectedCity.lng,
      displayName: `${selectedCity.name} — ${selectedGovernorate.name}، ${selectedCountry.name}`,
      isGps: false,
    };
  }, [gpsLocation, selectedCity, selectedGovernorate, selectedCountry]);

  const qibla = useMemo(
    () => calculateQibla(activeCoords.lat, activeCoords.lng),
    [activeCoords.lat, activeCoords.lng]
  );

  const isInMakkah = qibla.distanceKm < 15;

  const handleCountryChange = (countryId: string) => {
    const country = ARAB_COUNTRIES.find((c) => c.id === countryId);
    if (!country) return;
    const firstGov = country.governorates[0];
    const firstCity = firstGov.cities[0];
    setGpsLocation(null);
    setGpsGuidance(null);
    setSyncedMessage(false);
    setSelection({
      countryId: country.id,
      governorateId: firstGov.id,
      cityId: firstCity.id,
    });
    saveManualArabLocationLocally(country.id, firstGov.id, firstCity.id);
    onCitySynced?.();
  };

  const handleGovernorateChange = (governorateId: string) => {
    const gov = selectedCountry.governorates.find((g) => g.id === governorateId);
    if (!gov) return;
    const firstCity = gov.cities[0];
    setGpsLocation(null);
    setGpsGuidance(null);
    setSyncedMessage(false);
    setSelection((prev) => ({
      ...prev,
      governorateId: gov.id,
      cityId: firstCity.id,
    }));
    saveManualArabLocationLocally(selectedCountry.id, gov.id, firstCity.id);
    onCitySynced?.();
  };

  const handleCityChange = (cityId: string) => {
    setGpsLocation(null);
    setGpsGuidance(null);
    setSyncedMessage(false);
    setSelection((prev) => ({
      ...prev,
      cityId,
    }));
    saveManualArabLocationLocally(selectedCountry.id, selectedGovernorate.id, cityId);
    onCitySynced?.();
  };

  const handleUseGps = async () => {
    setGpsLoading(true);
    setGpsGuidance(null);
    setSyncedMessage(false);

    const res = await requestLocalBrowserGeolocation();
    setGpsLoading(false);

    if (res.ok) {
      const saved = saveGpsLocationLocally(res.lat, res.lng);
      setGpsLocation({
        lat: saved.lat,
        lng: saved.lng,
        label: saved.label,
      });
      onCitySynced?.();
      return;
    }

    setGpsGuidance(getLocationErrorGuidance(res.reason));
  };

  const handleSyncToPrayerTimes = () => {
    try {
      const cityPayload = gpsLocation
        ? {
            id: 'gps-custom',
            name: 'موقعي الحالي',
            country: 'تحديد تلقائي',
            region: 'GPS',
            lat: gpsLocation.lat,
            lng: gpsLocation.lng,
          }
        : {
            id: selectedCity.id,
            name: selectedCity.name,
            country: selectedCountry.name,
            region: selectedGovernorate.name,
            lat: selectedCity.lat,
            lng: selectedCity.lng,
          };
      localStorage.setItem('rwr_selected_city_v2', JSON.stringify(cityPayload));
      setSyncedMessage(true);
      onCitySynced?.();
      setTimeout(() => setSyncedMessage(false), 3000);
    } catch {
      // ignore storage errors
    }
  };

  const handleDeviceOrientation = useCallback((event: DeviceOrientationEvent) => {
    const webkitHeading = (event as DeviceOrientationEvent & { webkitCompassHeading?: number })
      .webkitCompassHeading;
    if (typeof webkitHeading === 'number' && !Number.isNaN(webkitHeading)) {
      setDeviceHeading(Math.round(webkitHeading));
      setCompassNotice(null);
      return;
    }
    if (typeof event.alpha === 'number' && !Number.isNaN(event.alpha)) {
      const heading = (360 - event.alpha) % 360;
      setDeviceHeading(Math.round(heading));
      setCompassNotice(null);
    }
  }, []);

  const toggleLiveCompass = async () => {
    if (liveCompassActive) {
      setLiveCompassActive(false);
      setDeviceHeading(null);
      setCompassNotice(null);
      return;
    }

    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      setCompassNotice('هذا الجهاز أو المتصفح لا يدعم حساس البوصلة الحية؛ اتبع زاوية الدرجات من الشمال.');
      return;
    }

    const DeviceOrientationWithPermission = DeviceOrientationEvent as typeof DeviceOrientationEvent & {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };

    if (typeof DeviceOrientationWithPermission.requestPermission === 'function') {
      try {
        const permission = await DeviceOrientationWithPermission.requestPermission();
        if (permission !== 'granted') {
          setCompassNotice('لم يتم السماح بالوصول إلى حساس الاتجاه.');
          return;
        }
      } catch {
        setCompassNotice('تعذّر طلب إذن حساس الاتجاه على هذا الجهاز.');
        return;
      }
    }

    setLiveCompassActive(true);
    setCompassNotice('حرّك الجهاز أفقياً لمعايرة البوصلة الحية.');
  };

  useEffect(() => {
    if (!liveCompassActive) return;

    window.addEventListener('deviceorientationabsolute', handleDeviceOrientation as EventListener, true);
    window.addEventListener('deviceorientation', handleDeviceOrientation, true);

    return () => {
      window.removeEventListener(
        'deviceorientationabsolute',
        handleDeviceOrientation as EventListener,
        true
      );
      window.removeEventListener('deviceorientation', handleDeviceOrientation, true);
    };
  }, [liveCompassActive, handleDeviceOrientation]);

  // زاوية تدوير القرص والإبرة
  const dialRotation = liveCompassActive && deviceHeading !== null ? -deviceHeading : 0;
  const qiblaNeedleAngle = qibla.bearingDegrees;
  const relativeAngleToQibla =
    liveCompassActive && deviceHeading !== null
      ? Math.round((qibla.bearingDegrees - deviceHeading + 360) % 360)
      : qibla.bearingDegrees;
  const isAlignedLive =
    liveCompassActive &&
    deviceHeading !== null &&
    (relativeAngleToQibla <= 6 || relativeAngleToQibla >= 354);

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
          <Compass className="w-5 h-5" style={{ color: 'var(--theme-primary)' }} />
          <h2
            className="font-surah-title font-bold text-xl sm:text-2xl"
            style={{ color: 'var(--theme-text-heading)' }}
          >
            اتجاه القبلة
          </h2>
        </div>

        <div className="w-[76px]" aria-hidden="true" />
      </div>

      {/* بطاقة اختيار الدولة العربية ثم المحافظة ثم المدينة + GPS */}
      <section
        aria-label="تحديد الموقع لحساب القبلة"
        className="rounded-[26px] border p-4 sm:p-5 space-y-4 shadow-[0_8px_24px_-16px_rgba(20,30,22,0.12)]"
        style={{
          backgroundColor: 'var(--theme-surface)',
          borderColor: 'var(--theme-border)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 shrink-0" style={{ color: 'var(--theme-primary)' }} />
            <span
              className="text-sm font-extrabold"
              style={{ color: 'var(--theme-text-heading)' }}
            >
              تحديد الموقع
            </span>
          </div>

          <button
            type="button"
            onClick={handleUseGps}
            disabled={gpsLoading}
            className="min-h-[40px] px-3.5 py-2 rounded-xl border inline-flex items-center gap-2 text-xs sm:text-[13px] font-bold transition-all active:scale-95 cursor-pointer rwr-focus disabled:opacity-60"
            style={{
              backgroundColor: activeCoords.isGps
                ? 'var(--theme-primary)'
                : 'var(--theme-primary-soft)',
              borderColor: 'var(--theme-primary)',
              color: activeCoords.isGps ? '#FFFFFF' : 'var(--theme-primary)',
            }}
          >
            {gpsLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <LocateFixed className="w-4 h-4" />
            )}
            <span>{gpsLoading ? 'جاري تحديد الموقع...' : 'استخدام موقع الجهاز (GPS)'}</span>
          </button>
        </div>

        {gpsGuidance && (
          <div
            className="rounded-2xl border p-3.5 space-y-2.5 text-xs"
            style={{
              backgroundColor: 'var(--theme-accent-soft)',
              borderColor: 'var(--theme-accent)',
              color: 'var(--theme-text)',
            }}
          >
            <div className="flex items-start gap-2">
              <AlertCircle
                className="w-4 h-4 shrink-0 mt-0.5"
                style={{ color: 'var(--theme-accent-strong)' }}
              />
              <div className="space-y-0.5">
                <p className="font-extrabold" style={{ color: 'var(--theme-text-heading)' }}>
                  {gpsGuidance.title}
                </p>
                <p className="font-medium">{gpsGuidance.summary}</p>
              </div>
            </div>
            <ol className="list-decimal list-inside space-y-1 pr-1 leading-relaxed">
              {gpsGuidance.steps.map((s, idx) => (
                <li key={idx} style={{ color: 'var(--theme-text-heading)' }}>
                  {s}
                </li>
              ))}
            </ol>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleUseGps}
                disabled={gpsLoading}
                className="min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer rwr-focus"
                style={{
                  backgroundColor: 'var(--theme-primary)',
                  color: '#FFFFFF',
                }}
              >
                إعادة طلب الموقع
              </button>
              <button
                type="button"
                onClick={() => setGpsGuidance(null)}
                className="min-h-[36px] px-3.5 py-1.5 rounded-xl border text-xs font-bold cursor-pointer rwr-focus"
                style={{
                  backgroundColor: 'var(--theme-surface)',
                  borderColor: 'var(--theme-border)',
                  color: 'var(--theme-text-heading)',
                }}
              >
                الاختيار اليدوي أدناه
              </button>
            </div>
          </div>
        )}

        {/* قوائم الاختيار المرتبة: الدولة العربية ← المحافظة ← المدينة */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="block space-y-1.5">
            <span
              className="block text-xs font-bold"
              style={{ color: 'var(--theme-text-muted)' }}
            >
              ١. الدولة العربية
            </span>
            <select
              value={selectedCountry.id}
              onChange={(e) => handleCountryChange(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border px-3 py-2 text-sm font-semibold rwr-focus cursor-pointer"
              style={{
                backgroundColor: 'var(--theme-reading-bg)',
                borderColor: 'var(--theme-border)',
                color: 'var(--theme-text-heading)',
              }}
            >
              {ARAB_COUNTRIES.map((country) => (
                <option key={country.id} value={country.id}>
                  {country.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span
              className="block text-xs font-bold"
              style={{ color: 'var(--theme-text-muted)' }}
            >
              ٢. المحافظة / المنطقة
            </span>
            <select
              value={selectedGovernorate.id}
              onChange={(e) => handleGovernorateChange(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border px-3 py-2 text-sm font-semibold rwr-focus cursor-pointer"
              style={{
                backgroundColor: 'var(--theme-reading-bg)',
                borderColor: 'var(--theme-border)',
                color: 'var(--theme-text-heading)',
              }}
            >
              {selectedCountry.governorates.map((gov) => (
                <option key={gov.id} value={gov.id}>
                  {gov.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span
              className="block text-xs font-bold"
              style={{ color: 'var(--theme-text-muted)' }}
            >
              ٣. المدينة
            </span>
            <select
              value={selectedCity.id}
              onChange={(e) => handleCityChange(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border px-3 py-2 text-sm font-semibold rwr-focus cursor-pointer"
              style={{
                backgroundColor: 'var(--theme-reading-bg)',
                borderColor: 'var(--theme-border)',
                color: 'var(--theme-text-heading)',
              }}
            >
              {selectedGovernorate.cities.map((city) => (
                <option key={city.id} value={city.id}>
                  {city.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* الموقع النشط وزر مزامنة المواقيت */}
        <div
          className="rounded-2xl border px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2"
          style={{
            backgroundColor: 'var(--theme-surface-alt)',
            borderColor: 'var(--theme-border)',
          }}
        >
          <div className="text-xs sm:text-[13px] font-bold" style={{ color: 'var(--theme-text-heading)' }}>
            {activeCoords.displayName}
          </div>
          <button
            type="button"
            onClick={handleSyncToPrayerTimes}
            className="text-xs font-bold inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border transition-colors cursor-pointer rwr-focus"
            style={{
              backgroundColor: syncedMessage ? 'var(--theme-primary)' : 'var(--theme-surface)',
              borderColor: syncedMessage ? 'var(--theme-primary)' : 'var(--theme-border)',
              color: syncedMessage ? '#FFFFFF' : 'var(--theme-primary)',
            }}
          >
            {syncedMessage && <Check className="w-3.5 h-3.5" />}
            <span>{syncedMessage ? 'تم الاعتماد للمواقيت' : 'اعتماد لمواقيت الصلاة'}</span>
          </button>
        </div>
      </section>

      {/* بطاقة البوصلة الواضحة والدرجات والمسافة */}
      <section
        aria-label="بوصلة اتجاه القبلة"
        className="rounded-[28px] border p-5 sm:p-6 flex flex-col items-center gap-5 shadow-[0_10px_28px_-16px_rgba(20,30,22,0.14)]"
        style={{
          backgroundColor: 'var(--theme-surface)',
          borderColor: 'var(--theme-border)',
        }}
      >
        {/* البوصلة SVG */}
        <div className="relative w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center">
          {/* مؤشر أعلى الجهاز عند تفعيل البوصلة الحية */}
          {liveCompassActive && (
            <div
              className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-10 w-3 h-3 rotate-45 rounded-[2px]"
              style={{
                backgroundColor: isAlignedLive ? 'var(--theme-primary)' : 'var(--theme-accent)',
              }}
              aria-hidden="true"
            />
          )}

          <svg
            viewBox="0 0 280 280"
            className="w-full h-full overflow-visible transition-transform duration-300 ease-out"
            style={{ transform: `rotate(${dialRotation}deg)` }}
            role="img"
            aria-label={`بوصلة القبلة تشير إلى ${qibla.bearingDegrees} درجة ${qibla.directionLabel}`}
          >
            {/* الدوائر الأساسية للبوصلة */}
            <circle
              cx="140"
              cy="140"
              r="130"
              fill="var(--theme-reading-bg)"
              stroke={isAlignedLive ? 'var(--theme-primary)' : 'var(--theme-border)'}
              strokeWidth={isAlignedLive ? '3' : '2'}
            />
            <circle
              cx="140"
              cy="140"
              r="102"
              fill="none"
              stroke="var(--theme-border)"
              strokeWidth="1"
              strokeDasharray="3 4"
            />

            {/* علامات الدرجات كل 15 درجة */}
            {Array.from({ length: 24 }).map((_, i) => {
              const deg = i * 15;
              const isMajor = deg % 90 === 0;
              const isMid = deg % 45 === 0 && !isMajor;
              const innerR = isMajor ? 114 : isMid ? 118 : 122;
              const outerR = 128;
              const rad = ((deg - 90) * Math.PI) / 180;
              const x1 = 140 + innerR * Math.cos(rad);
              const y1 = 140 + innerR * Math.sin(rad);
              const x2 = 140 + outerR * Math.cos(rad);
              const y2 = 140 + outerR * Math.sin(rad);
              return (
                <line
                  key={deg}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={isMajor ? 'var(--theme-primary)' : 'var(--theme-text-muted)'}
                  strokeWidth={isMajor ? 2.2 : isMid ? 1.4 : 0.9}
                  strokeOpacity={isMajor ? 0.9 : 0.45}
                />
              );
            })}

            {/* الاتجاهات الأربعة الأصلية */}
            <text
              x="140"
              y="39"
              textAnchor="middle"
              fontSize="14"
              fontWeight="800"
              fill="var(--theme-primary)"
            >
              شمال
            </text>
            <text
              x="246"
              y="145"
              textAnchor="middle"
              fontSize="12"
              fontWeight="700"
              fill="var(--theme-text-muted)"
            >
              شرق
            </text>
            <text
              x="140"
              y="252"
              textAnchor="middle"
              fontSize="12"
              fontWeight="700"
              fill="var(--theme-text-muted)"
            >
              جنوب
            </text>
            <text
              x="34"
              y="145"
              textAnchor="middle"
              fontSize="12"
              fontWeight="700"
              fill="var(--theme-text-muted)"
            >
              غرب
            </text>

            {/* إبرة اتجاه القبلة مع رمز الكعبة المشرفة */}
            <g transform={`rotate(${qiblaNeedleAngle} 140 140)`}>
              {/* سهم الاتجاه */}
              <line
                x1="140"
                y1="140"
                x2="140"
                y2="56"
                stroke="var(--theme-primary)"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
              {/* ذيل الإبرة المقابل */}
              <line
                x1="140"
                y1="140"
                x2="140"
                y2="195"
                stroke="var(--theme-text-muted)"
                strokeWidth="2"
                strokeOpacity="0.35"
                strokeLinecap="round"
              />
              {/* رأس السهم */}
              <polygon points="140,46 132,62 148,62" fill="var(--theme-primary)" />

              {/* رمز الكعبة المشرفة عند طرف السهم */}
              <g transform="translate(127, 18)">
                <rect
                  x="0"
                  y="0"
                  width="26"
                  height="26"
                  rx="6"
                  fill="#1E2420"
                  stroke="var(--theme-accent)"
                  strokeWidth="2"
                />
                <rect x="2" y="7" width="22" height="3.2" fill="#D4AF37" />
              </g>
            </g>

            {/* المحور المركزي */}
            <circle
              cx="140"
              cy="140"
              r="10"
              fill="var(--theme-surface)"
              stroke="var(--theme-primary)"
              strokeWidth="3"
            />
            <circle cx="140" cy="140" r="3.5" fill="var(--theme-accent)" />
          </svg>
        </div>

        {/* حالة التطابق في البوصلة الحية */}
        {isAlignedLive && (
          <div
            className="px-4 py-2 rounded-full text-xs sm:text-sm font-extrabold"
            style={{
              backgroundColor: 'var(--theme-primary-soft)',
              color: 'var(--theme-primary)',
            }}
          >
            أنت الآن متجه نحو القبلة الشريفة بإذن الله
          </div>
        )}

        {/* بطاقتا الزاوية والمسافة إلى مكة */}
        <div className="w-full grid grid-cols-2 gap-3">
          <div
            className="rounded-2xl border p-3.5 text-center space-y-1"
            style={{
              backgroundColor: 'var(--theme-surface-alt)',
              borderColor: 'var(--theme-border)',
            }}
          >
            <p className="text-xs font-semibold" style={{ color: 'var(--theme-text-muted)' }}>
              زاوية القبلة من الشمال
            </p>
            <p
              className="text-2xl sm:text-[26px] font-extrabold tabular-nums"
              style={{ color: 'var(--theme-primary)' }}
            >
              {isInMakkah ? '—' : `${qibla.bearingDegrees}°`}
            </p>
            <p className="text-xs font-bold" style={{ color: 'var(--theme-text-heading)' }}>
              {isInMakkah ? 'داخل مكة المكرمة' : qibla.directionLabel}
            </p>
          </div>

          <div
            className="rounded-2xl border p-3.5 text-center space-y-1"
            style={{
              backgroundColor: 'var(--theme-surface-alt)',
              borderColor: 'var(--theme-border)',
            }}
          >
            <p className="text-xs font-semibold" style={{ color: 'var(--theme-text-muted)' }}>
              المسافة إلى مكة المكرمة
            </p>
            <p
              className="text-2xl sm:text-[26px] font-extrabold tabular-nums"
              style={{ color: 'var(--theme-accent-strong)' }}
            >
              {isInMakkah ? '٠ كم' : `${qibla.distanceKm.toLocaleString('ar-EG')} كم`}
            </p>
            <p className="text-xs font-bold" style={{ color: 'var(--theme-text-heading)' }}>
              نحو الكعبة المشرفة
            </p>
          </div>
        </div>

        {/* زر البوصلة الحية */}
        <div className="w-full flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={toggleLiveCompass}
            className="min-h-[42px] px-4 py-2 rounded-xl border inline-flex items-center gap-2 text-xs sm:text-[13px] font-bold transition-colors active:scale-95 cursor-pointer rwr-focus"
            style={{
              backgroundColor: liveCompassActive
                ? 'var(--theme-primary)'
                : 'var(--theme-reading-bg)',
              borderColor: liveCompassActive ? 'var(--theme-primary)' : 'var(--theme-border)',
              color: liveCompassActive ? '#FFFFFF' : 'var(--theme-text-heading)',
            }}
          >
            <Navigation className="w-4 h-4" />
            <span>
              {liveCompassActive ? 'إيقاف البوصلة الحية' : 'تفعيل البوصلة الحية (حساس الجهاز)'}
            </span>
          </button>

          {compassNotice && (
            <p className="text-xs text-center" style={{ color: 'var(--theme-text-muted)' }}>
              {compassNotice}
            </p>
          )}
        </div>
      </section>

      {/* طلب إذن الموقع عند أول فتح لقسم القبلة فقط */}
      {showLocationPrompt && (
        <LocationPermissionPrompt
          onLocationResolved={handlePromptResolved}
          onClose={() => setShowLocationPrompt(false)}
        />
      )}
    </div>
  );
};
