import React, { useState, useEffect, useRef } from 'react';
import {
  MapPin,
  Search,
  Navigation,
  Loader2,
  X,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import {
  POPULAR_CITIES,
  getCalculationMethodMeta,
  formatClockInTimeZone,
} from '../utils/prayerTimes';
import {
  SavedLocationChoice,
  LocationErrorGuidance,
  getSavedPrayerSettings,
  detectHighAccuracyGpsLocation,
  formatGpsDisplayLabel,
  saveManualGlobalLocationLocally,
} from '../utils/locationManager';
import {
  CitySearchResult,
  searchCitiesGlobally,
} from '../utils/globalLocationService';
import { resolveTimezoneForCoords } from '../utils/timezoneResolver';

interface CompactCityLocationCardProps {
  prayerSettingsVersion: number;
  onLocationChanged?: (choice: SavedLocationChoice) => void;
}

/**
 * بطاقة مدينة صغيرة بهوية روح وريحان: تعرض المدينة الحالية،
 * وتتيح البحث الفوري عبر GeoNames أو تحديد الموقع عبر GPS الجهاز بدقة عالية فقط (دون IP geolocation).
 */
export const CompactCityLocationCard: React.FC<CompactCityLocationCardProps> = ({
  prayerSettingsVersion,
  onLocationChanged,
}) => {
  const [settings, setSettings] = useState(() => getSavedPrayerSettings());
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CitySearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [guidance, setGuidance] = useState<LocationErrorGuidance | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setSettings(getSavedPrayerSettings());
  }, [prayerSettingsVersion]);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setIsSearching(false);
      return;
    }

    let cancelled = false;
    setIsSearching(true);
    const debounceId = window.setTimeout(async () => {
      try {
        const res = await searchCitiesGlobally(trimmed, {
          popularCities: POPULAR_CITIES,
          preferredCountryCode: settings.city.countryCode,
          resolveTz: resolveTimezoneForCoords,
          limit: 12,
        });
        if (!cancelled) {
          setResults(res);
          setIsSearching(false);
        }
      } catch {
        if (!cancelled) {
          setResults([]);
          setIsSearching(false);
        }
      }
    }, 150);

    return () => {
      cancelled = true;
      window.clearTimeout(debounceId);
    };
  }, [query, settings.city.countryCode]);

  const activeChoice = settings.choice;
  const activeTimezone =
    settings.city.timezone ||
    activeChoice?.timezone ||
    resolveTimezoneForCoords(settings.city.countryCode, settings.city.lat, settings.city.lng);
  const cityClock = formatClockInTimeZone(new Date(), activeTimezone);
  const methodMeta = getCalculationMethodMeta(settings.methodId);
  const sourceBadge =
    activeChoice?.mode === 'gps' || activeChoice?.source === 'gps'
      ? 'GPS'
      : activeChoice?.source === 'search'
        ? 'بحث'
        : 'يدوي';

  const handleSelectCity = (item: CitySearchResult) => {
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
    setSettings(getSavedPrayerSettings());
    setQuery('');
    setResults([]);
    setIsSearchOpen(false);
    setGuidance(null);
    setStatusMessage(`تم اختيار ${item.name}${item.country ? ` (${item.country})` : ''}`);
    onLocationChanged?.(saved);
  };

  const handleDetectGps = async () => {
    setIsLocating(true);
    setGuidance(null);
    setStatusMessage('جاري تحديد موقعك بدقة عالية عبر GPS...');

    const res = await detectHighAccuracyGpsLocation();
    setIsLocating(false);
    if (res.ok) {
      setSettings(getSavedPrayerSettings());
      setQuery('');
      setResults([]);
      setIsSearchOpen(false);
      setStatusMessage(`تم التحديث: ${formatGpsDisplayLabel(res.choice)}`);
      onLocationChanged?.(res.choice);
    } else {
      setStatusMessage(null);
      setGuidance(res.guidance);
    }
  };

  const handleToggleSearch = () => {
    setIsSearchOpen((prev) => {
      const next = !prev;
      if (next) {
        window.setTimeout(() => inputRef.current?.focus(), 60);
      } else {
        setQuery('');
        setResults([]);
      }
      return next;
    });
  };

  return (
    <div
      dir="rtl"
      data-testid="dashboard-compact-city-card"
      className="mt-4 rounded-2xl border p-3 space-y-2.5"
      style={{
        backgroundColor: 'var(--theme-reading-bg)',
        borderColor: 'var(--theme-border)',
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <div
            className="w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 overflow-hidden"
            style={{
              backgroundColor: 'var(--theme-surface)',
              borderColor: 'var(--theme-accent)',
            }}
            aria-hidden="true"
          >
            <img
              src="/logo.png"
              alt="شعار روح وريحان"
              className="w-full h-full object-cover scale-[1.08]"
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--theme-primary)' }} />
              <span
                data-testid="dashboard-city-name"
                className="text-xs sm:text-[13px] font-extrabold truncate"
                style={{ color: 'var(--theme-text-heading)' }}
              >
                {settings.city.name}
                {settings.city.country ? `، ${settings.city.country}` : ''}
              </span>
              <span
                data-testid="dashboard-city-source"
                className="text-[9.5px] font-bold px-1.5 py-0.5 rounded-md border shrink-0"
                style={{
                  backgroundColor: 'var(--theme-accent-soft)',
                  borderColor: 'var(--theme-accent)',
                  color: 'var(--theme-text-heading)',
                }}
              >
                {sourceBadge}
              </span>
            </div>
            <p
              data-testid="dashboard-city-meta"
              className="text-[10.5px] truncate tabular-nums mt-0.5"
              style={{ color: 'var(--theme-text-muted)' }}
            >
              {methodMeta.nameAr} ({settings.isMethodManual ? 'يدوية' : 'تلقائية'}) · {cityClock.offsetLabel}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            data-testid="dashboard-city-search-toggle"
            onClick={handleToggleSearch}
            aria-label="البحث عن مدينة"
            aria-expanded={isSearchOpen}
            className="min-h-[34px] px-2.5 rounded-xl border inline-flex items-center gap-1 text-[11px] font-bold cursor-pointer rwr-focus active:scale-95"
            style={{
              backgroundColor: isSearchOpen ? 'var(--theme-primary-soft)' : 'var(--theme-surface)',
              borderColor: isSearchOpen ? 'var(--theme-primary)' : 'var(--theme-border)',
              color: isSearchOpen ? 'var(--theme-primary)' : 'var(--theme-text-heading)',
            }}
          >
            <Search className="w-3.5 h-3.5 shrink-0" />
            <span>بحث</span>
          </button>

          <button
            type="button"
            data-testid="dashboard-gps-btn"
            onClick={() => void handleDetectGps()}
            disabled={isLocating}
            aria-label="تحديد الموقع عبر GPS"
            className="min-h-[34px] px-2.5 rounded-xl inline-flex items-center gap-1 text-[11px] font-bold cursor-pointer rwr-focus active:scale-95 disabled:opacity-70"
            style={{
              backgroundColor: 'var(--theme-primary)',
              color: '#FFFFFF',
            }}
          >
            {isLocating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
            ) : (
              <Navigation className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>{isLocating ? 'جاري...' : 'GPS'}</span>
          </button>
        </div>
      </div>

      {isSearchOpen && (
        <div className="space-y-2 animate-fade-in">
          <div className="relative">
            <Search
              className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: 'var(--theme-text-muted)' }}
            />
            <input
              ref={inputRef}
              type="text"
              data-testid="dashboard-city-search-input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ابحث عن مدينة (مثلاً: القاهرة، بغداد، لندن، مكة)..."
              aria-label="ابحث عن مدينة"
              className="w-full rounded-xl border pr-9 pl-8 py-2 text-xs outline-none rwr-focus"
              style={{
                backgroundColor: 'var(--theme-surface)',
                borderColor: 'var(--theme-border)',
                color: 'var(--theme-text-heading)',
              }}
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setResults([]);
                }}
                aria-label="مسح البحث"
                className="w-6 h-6 rounded-full flex items-center justify-center absolute left-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
                style={{ color: 'var(--theme-text-muted)' }}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {query.trim() && (
            <div
              data-testid="dashboard-city-search-results"
              className="max-h-48 overflow-y-auto overscroll-contain rounded-xl border divide-y"
              style={{
                backgroundColor: 'var(--theme-surface)',
                borderColor: 'var(--theme-border)',
              }}
            >
              {isSearching ? (
                <div className="p-2.5 flex items-center justify-center gap-1.5 text-[11px]" style={{ color: 'var(--theme-text-muted)' }}>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>جاري البحث في قاعدة GeoNames...</span>
                </div>
              ) : results.length > 0 ? (
                results.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    data-testid="dashboard-city-search-result-item"
                    onClick={() => handleSelectCity(item)}
                    className="w-full text-right px-3 py-2 flex items-center justify-between gap-2 cursor-pointer transition-colors hover:opacity-90"
                    style={{
                      borderColor: 'var(--theme-border)',
                    }}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold truncate" style={{ color: 'var(--theme-text-heading)' }}>
                        {item.name}
                        {item.country ? (
                          <span className="font-medium" style={{ color: 'var(--theme-text-muted)' }}>
                            {' '}— {item.country}
                          </span>
                        ) : null}
                      </div>
                      <div className="text-[10px] font-mono truncate" style={{ color: 'var(--theme-text-muted)' }}>
                        {item.timezone} · {item.lat.toFixed(2)}, {item.lng.toFixed(2)}
                      </div>
                    </div>
                    <span
                      className="text-[10px] font-bold px-2 py-0.5 rounded-md shrink-0"
                      style={{
                        backgroundColor: 'var(--theme-primary-soft)',
                        color: 'var(--theme-primary)',
                      }}
                    >
                      اختيار
                    </span>
                  </button>
                ))
              ) : (
                <p className="p-2.5 text-[11px] text-center" style={{ color: 'var(--theme-text-muted)' }}>
                  لا توجد مدينة مطابقة — جرّب اسماً آخر بالعربية أو الإنجليزية.
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {statusMessage && (
        <div
          data-testid="dashboard-gps-status"
          className="flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1.5 rounded-xl border"
          style={{
            backgroundColor: 'var(--theme-primary-soft)',
            borderColor: 'var(--theme-primary)',
            color: 'var(--theme-text-heading)',
          }}
        >
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--theme-primary)' }} />
          <span className="leading-snug">{statusMessage}</span>
        </div>
      )}

      {guidance && (
        <div
          data-testid="dashboard-gps-error"
          className="rounded-xl border p-2.5 space-y-1 text-[11px]"
          style={{
            backgroundColor: 'var(--theme-accent-soft)',
            borderColor: 'var(--theme-accent)',
            color: 'var(--theme-text-heading)',
          }}
        >
          <div className="flex items-start gap-1.5 font-bold">
            <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: 'var(--theme-accent-strong)' }} />
            <span>{guidance.title}</span>
          </div>
          <p className="leading-relaxed" style={{ color: 'var(--theme-text-muted)' }}>
            {guidance.summary}
          </p>
          <div className="flex items-center gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => void handleDetectGps()}
              className="px-2.5 py-1 rounded-lg text-[10.5px] font-bold cursor-pointer"
              style={{
                backgroundColor: 'var(--theme-primary)',
                color: '#FFFFFF',
              }}
            >
              إعادة المحاولة
            </button>
            <button
              type="button"
              onClick={() => {
                setGuidance(null);
                setIsSearchOpen(true);
                window.setTimeout(() => inputRef.current?.focus(), 60);
              }}
              className="px-2.5 py-1 rounded-lg border text-[10.5px] font-bold cursor-pointer"
              style={{
                backgroundColor: 'var(--theme-surface)',
                borderColor: 'var(--theme-border)',
                color: 'var(--theme-text-heading)',
              }}
            >
              البحث يدوياً
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
