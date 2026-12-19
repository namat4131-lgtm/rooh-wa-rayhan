import React, { useEffect, useMemo, useState } from 'react';
import {
  LocateFixed,
  Loader2,
  AlertCircle,
  Search,
  RefreshCw,
  Check,
  MapPin,
} from 'lucide-react';
import {
  GlobalCountryDetail,
  GlobalCountryIndexItem,
  GlobalStateItem,
  getEnrichedCitiesForState,
  loadGlobalCountriesIndex,
  loadGlobalCountryDetail,
  normalizeLocationSearch,
} from '../utils/globalLocationService';
import {
  LocationErrorGuidance,
  SavedLocationChoice,
  getLocationErrorGuidance,
  requestLocalBrowserGeolocation,
  resolveAndSaveGpsLocation,
  saveManualGlobalLocationLocally,
} from '../utils/locationManager';
import {
  GeoNamesCityEntry,
  loadGeoNamesCountryCities,
} from '../utils/geoNamesService';

interface GlobalLocationPickerProps {
  initialCountryCode?: string;
  compact?: boolean;
  showGpsButton?: boolean;
  saveButtonLabel?: string;
  onResolved: (choice: SavedLocationChoice) => void;
}

const MAX_RENDERED_ITEMS = 80;

export const GlobalLocationPicker: React.FC<GlobalLocationPickerProps> = ({
  initialCountryCode = 'SA',
  compact = false,
  showGpsButton = true,
  saveButtonLabel = 'تحديد هذا الموقع وحفظه',
  onResolved,
}) => {
  const [countries, setCountries] = useState<GlobalCountryIndexItem[]>([]);
  const [isLoadingIndex, setIsLoadingIndex] = useState(true);
  const [countrySearch, setCountrySearch] = useState('');

  const [selectedCountryCode, setSelectedCountryCode] = useState<string>(
    initialCountryCode.toUpperCase()
  );
  const [countryDetail, setCountryDetail] = useState<GlobalCountryDetail | null>(null);
  const [geoNamesCities, setGeoNamesCities] = useState<GeoNamesCityEntry[]>([]);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);

  const [selectedStateId, setSelectedStateId] = useState<number | null>(null);
  const [stateSearch, setStateSearch] = useState('');

  const [selectedCountyId, setSelectedCountyId] = useState<number | null>(null);

  const [citySearch, setCitySearch] = useState('');
  const [selectedCityKey, setSelectedCityKey] = useState<string | null>(null);

  const [isLoadingGps, setIsLoadingGps] = useState(false);
  const [gpsError, setGpsError] = useState<LocationErrorGuidance | null>(null);

  useEffect(() => {
    let active = true;
    setIsLoadingIndex(true);
    loadGlobalCountriesIndex().then((list) => {
      if (!active) return;
      setCountries(list);
      setIsLoadingIndex(false);
      if (list.length > 0) {
        const exists = list.some((c) => c.iso2 === initialCountryCode.toUpperCase());
        const fallback = exists ? initialCountryCode.toUpperCase() : list[0].iso2;
        setSelectedCountryCode(fallback);
      }
    });
    return () => {
      active = false;
    };
  }, [initialCountryCode]);

  useEffect(() => {
    if (!selectedCountryCode) return;
    let active = true;
    setIsLoadingDetail(true);
    setCountryDetail(null);
    setGeoNamesCities([]);
    setSelectedStateId(null);
    setSelectedCountyId(null);
    setSelectedCityKey(null);
    setStateSearch('');
    setCitySearch('');
    Promise.all([
      loadGlobalCountryDetail(selectedCountryCode),
      loadGeoNamesCountryCities(selectedCountryCode).catch(() => []),
    ]).then(([detail, gnCities]) => {
      if (!active) return;
      setCountryDetail(detail);
      setGeoNamesCities(gnCities);
      setIsLoadingDetail(false);
      if (detail && detail.states.length > 0) {
        setSelectedStateId(detail.states[0].id);
      }
    });
    return () => {
      active = false;
    };
  }, [selectedCountryCode]);

  const filteredCountries = useMemo(() => {
    const q = normalizeLocationSearch(countrySearch);
    if (!q) return countries;
    return countries.filter(
      (c) =>
        normalizeLocationSearch(c.nameAr).includes(q) ||
        normalizeLocationSearch(c.nameEn).includes(q) ||
        c.iso2.toLowerCase() === q
    );
  }, [countries, countrySearch]);

  const filteredStates = useMemo(() => {
    if (!countryDetail) return [];
    const q = normalizeLocationSearch(stateSearch);
    if (!q) return countryDetail.states;
    return countryDetail.states.filter(
      (s) =>
        normalizeLocationSearch(s.nameAr).includes(q) ||
        normalizeLocationSearch(s.nameEn).includes(q)
    );
  }, [countryDetail, stateSearch]);

  const selectedState: GlobalStateItem | null = useMemo(() => {
    if (!countryDetail || selectedStateId === null) return null;
    return countryDetail.states.find((s) => s.id === selectedStateId) || null;
  }, [countryDetail, selectedStateId]);

  const counties = useMemo(() => {
    return selectedState?.counties || [];
  }, [selectedState]);

  const selectedCounty = useMemo(() => {
    if (selectedCountyId === null) return null;
    return counties.find((ct) => ct.id === selectedCountyId) || null;
  }, [counties, selectedCountyId]);

  const enrichedCities = useMemo(() => {
    if (!countryDetail || !selectedState) return [];
    const base = getEnrichedCitiesForState(countryDetail.iso2, selectedState);
    if (geoNamesCities.length === 0) return base;
    const stateCodeStr = String(selectedState.id);
    const stateGeoCities = geoNamesCities.filter((gn) => gn.admin1Code === stateCodeStr);
    const sourceGeo = stateGeoCities.length > 0 ? stateGeoCities : geoNamesCities;
    const mergedBase = base.map((city) => {
      const gnMatch = sourceGeo.find(
        (gn) => Math.abs(gn.lat - city.lat) < 0.11 && Math.abs(gn.lng - city.lng) < 0.11
      );
      if (!gnMatch) return city;
      return {
        ...city,
        nameAr: gnMatch.nameAr || city.nameAr,
        timezone: gnMatch.timezone || city.timezone,
        admin2Name: gnMatch.admin2Name || city.admin2Name,
      };
    });
    return mergedBase;
  }, [countryDetail, selectedState, geoNamesCities]);

  const filteredCities = useMemo(() => {
    const q = normalizeLocationSearch(citySearch);
    const list = q
      ? enrichedCities.filter(
          (ci) =>
            normalizeLocationSearch(ci.nameEn).includes(q) ||
            (ci.nameAr && normalizeLocationSearch(ci.nameAr).includes(q))
        )
      : enrichedCities;
    return list.slice(0, MAX_RENDERED_ITEMS);
  }, [enrichedCities, citySearch]);

  const selectedCity = useMemo(() => {
    if (!selectedCityKey) return enrichedCities[0] || null;
    return (
      enrichedCities.find((ci) => `${ci.nameEn}|${ci.lat}|${ci.lng}` === selectedCityKey) ||
      enrichedCities[0] ||
      null
    );
  }, [enrichedCities, selectedCityKey]);

  const handleUseGps = async () => {
    setIsLoadingGps(true);
    setGpsError(null);
    const res = await requestLocalBrowserGeolocation();
    setIsLoadingGps(false);
    if (res.ok) {
      const saved = await resolveAndSaveGpsLocation(
        res.lat,
        res.lng,
        res.accuracyMeters
      );
      onResolved(saved);
      return;
    }
    setGpsError(getLocationErrorGuidance(res.reason));
  };

  const handleSaveManual = (cityOverride?: {
    nameEn: string;
    nameAr?: string;
    lat: number;
    lng: number;
    timezone?: string;
    admin2Name?: string;
  }) => {
    const cityToSave = cityOverride && cityOverride.nameEn ? cityOverride : selectedCity;
    if (!countryDetail) return;
    const countryName = countryDetail.nameAr || countryDetail.nameEn;

    if (cityToSave) {
      const fallbackTz = geoNamesCities[0]?.timezone;
      const saved = saveManualGlobalLocationLocally({
        countryCode: countryDetail.iso2,
        countryName,
        stateId: selectedState ? String(selectedState.id) : undefined,
        stateName: selectedState ? selectedState.nameAr || selectedState.nameEn : undefined,
        countyId: selectedCounty ? String(selectedCounty.id) : undefined,
        countyName: selectedCounty
          ? selectedCounty.nameAr || selectedCounty.nameEn
          : cityToSave.admin2Name || undefined,
        cityId: `${countryDetail.iso2}-${selectedState?.id ?? '0'}-${cityToSave.nameEn}`,
        cityName: cityToSave.nameAr || cityToSave.nameEn,
        lat: cityToSave.lat,
        lng: cityToSave.lng,
        timezone: cityToSave.timezone || fallbackTz,
        source: 'manual',
      });
      onResolved(saved);
      return;
    }

    if (selectedCounty) {
      const saved = saveManualGlobalLocationLocally({
        countryCode: countryDetail.iso2,
        countryName,
        stateId: selectedState ? String(selectedState.id) : undefined,
        stateName: selectedState ? selectedState.nameAr || selectedState.nameEn : undefined,
        countyId: String(selectedCounty.id),
        countyName: selectedCounty.nameAr || selectedCounty.nameEn,
        cityName: selectedCounty.nameAr || selectedCounty.nameEn,
        lat: selectedCounty.lat,
        lng: selectedCounty.lng,
        source: 'manual',
      });
      onResolved(saved);
      return;
    }

    if (selectedState) {
      const saved = saveManualGlobalLocationLocally({
        countryCode: countryDetail.iso2,
        countryName,
        stateId: String(selectedState.id),
        stateName: selectedState.nameAr || selectedState.nameEn,
        cityName: selectedState.nameAr || selectedState.nameEn,
        lat: selectedState.lat,
        lng: selectedState.lng,
        source: 'manual',
      });
      onResolved(saved);
      return;
    }

    const saved = saveManualGlobalLocationLocally({
      countryCode: countryDetail?.iso2 || 'SA',
      countryName,
      cityName: countryName,
      lat: countryDetail?.lat || 24.7136,
      lng: countryDetail?.lng || 46.6753,
      source: 'manual',
    });
    onResolved(saved);
  };

  const activeCountrySummary = countries.find((c) => c.iso2 === selectedCountryCode);

  if (compact) {
    // في الوضع المضغوط نعرض اختيار الدولة/المحافظة/المدينة مباشرة بخط واضح وسريع
    const q = normalizeLocationSearch(citySearch);
    const searchCountries = q
      ? countries
          .filter(
            (c) =>
              normalizeLocationSearch(c.nameAr).includes(q) ||
              normalizeLocationSearch(c.nameEn).includes(q) ||
              c.iso2.toLowerCase() === q
          )
          .slice(0, 6)
      : [];
    const matchingInCountry = q
      ? geoNamesCities
          .filter(
            (gn) =>
              normalizeLocationSearch(gn.nameEn).includes(q) ||
              normalizeLocationSearch(gn.nameAr).includes(q)
          )
          .slice(0, 40)
      : [];

    return (
      <div
        dir="rtl"
        className="w-full rounded-2xl border p-3 space-y-2.5 text-right"
        style={{
          backgroundColor: 'var(--theme-surface)',
          borderColor: 'var(--theme-border)',
          color: 'var(--theme-text)',
        }}
      >
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none opacity-60" />
            <input
              value={citySearch}
              onChange={(e) => setCitySearch(e.target.value)}
              placeholder="ابحث باسم دولة أو مدينة داخلها..."
              className="w-full rounded-xl border pr-9 pl-3 py-2.5 text-xs sm:text-sm outline-none"
              style={{
                backgroundColor: 'var(--theme-bg)',
                borderColor: 'var(--theme-border)',
                color: 'var(--theme-text)',
              }}
            />
          </div>
          {showGpsButton ? (
            <button
              type="button"
              onClick={handleUseGps}
              disabled={isLoadingGps}
              aria-label="الموقع الدقيق GPS"
              className="shrink-0 min-h-[42px] px-3 rounded-xl font-bold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              style={{
                backgroundColor: 'var(--theme-primary)',
                color: 'var(--theme-primary-text)',
              }}
            >
              {isLoadingGps ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <LocateFixed className="w-4 h-4" />
              )}
              <span>GPS</span>
            </button>
          ) : null}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <select
            aria-label="الدولة"
            value={selectedCountryCode}
            onChange={(e) => setSelectedCountryCode(e.target.value)}
            className="w-full rounded-xl border px-3 py-2 text-xs font-medium outline-none"
            style={{
              backgroundColor: 'var(--theme-bg)',
              borderColor: 'var(--theme-border)',
              color: 'var(--theme-text)',
            }}
          >
            {countries.map((c) => (
              <option key={c.iso2} value={c.iso2}>
                {c.nameAr !== c.nameEn ? `${c.nameAr} — ${c.nameEn}` : c.nameEn}
              </option>
            ))}
          </select>

          {countryDetail && countryDetail.states.length > 0 && (
            <select
              aria-label="الولاية أو المحافظة"
              value={selectedStateId ?? ''}
              onChange={(e) => {
                const nextId = Number(e.target.value);
                setSelectedStateId(Number.isFinite(nextId) ? nextId : null);
                setSelectedCountyId(null);
                setSelectedCityKey(null);
              }}
              className="w-full rounded-xl border px-3 py-2 text-xs font-medium outline-none"
              style={{
                backgroundColor: 'var(--theme-bg)',
                borderColor: 'var(--theme-border)',
                color: 'var(--theme-text)',
              }}
            >
              {countryDetail.states.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nameAr !== s.nameEn ? `${s.nameAr} — ${s.nameEn}` : s.nameEn}
                </option>
              ))}
            </select>
          )}
        </div>

        {q ? (
          <div className="max-h-56 overflow-y-auto overscroll-contain space-y-1">
            {searchCountries.map((c) => (
              <button
                key={c.iso2}
                type="button"
                onClick={() => {
                  setSelectedCountryCode(c.iso2);
                  setCitySearch('');
                }}
                className="w-full text-right rounded-xl px-3 py-2 text-xs font-bold border flex items-center justify-between cursor-pointer"
                style={{
                  backgroundColor: 'var(--theme-bg)',
                  borderColor: 'var(--theme-border)',
                }}
              >
                <span>{c.nameAr !== c.nameEn ? `${c.nameAr} — ${c.nameEn}` : c.nameEn}</span>
                <span className="text-[10px] opacity-70">دولة</span>
              </button>
            ))}
            {matchingInCountry.map((ci) => (
              <button
                key={`${ci.admin1Code}|${ci.nameEn}|${ci.lat}|${ci.lng}`}
                type="button"
                onClick={() => {
                  setCitySearch('');
                  handleSaveManual({
                    nameEn: ci.nameEn,
                    nameAr: ci.nameAr || undefined,
                    lat: ci.lat,
                    lng: ci.lng,
                    timezone: ci.timezone,
                  });
                }}
                className="w-full text-right rounded-xl px-3 py-2 text-xs border flex items-center justify-between gap-2 cursor-pointer"
                style={{
                  backgroundColor: 'var(--theme-bg)',
                  borderColor: 'var(--theme-border)',
                }}
              >
                <span className="font-bold truncate">
                  {ci.nameAr && ci.nameAr !== ci.nameEn ? `${ci.nameAr} — ${ci.nameEn}` : ci.nameEn}
                </span>
                <span className="text-[10px] opacity-70 shrink-0">{ci.timezone}</span>
              </button>
            ))}
            {!searchCountries.length && !matchingInCountry.length && (
              <p className="text-xs px-1 py-2" style={{ color: 'var(--theme-text-muted)' }}>
                لا نتائج مطابقة داخل {activeCountrySummary?.nameAr || 'الدولة المختارة'}
              </p>
            )}
          </div>
        ) : (
          enrichedCities.length > 0 && (
            <div className="space-y-2">
              <select
                aria-label="المدينة"
                value={
                  selectedCity
                    ? `${selectedCity.nameEn}|${selectedCity.lat}|${selectedCity.lng}`
                    : ''
                }
                onChange={(e) => setSelectedCityKey(e.target.value)}
                className="w-full rounded-xl border px-3 py-2 text-xs font-medium outline-none"
                style={{
                  backgroundColor: 'var(--theme-bg)',
                  borderColor: 'var(--theme-border)',
                  color: 'var(--theme-text)',
                }}
              >
                {filteredCities.map((ci) => {
                  const key = `${ci.nameEn}|${ci.lat}|${ci.lng}`;
                  return (
                    <option key={key} value={key}>
                      {ci.nameAr && ci.nameAr !== ci.nameEn
                        ? `${ci.nameAr} — ${ci.nameEn}`
                        : ci.nameEn}
                    </option>
                  );
                })}
              </select>
              <button
                type="button"
                onClick={() => handleSaveManual()}
                className="w-full py-2.5 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                style={{
                  backgroundColor: 'var(--theme-primary)',
                  color: 'var(--theme-primary-text)',
                }}
              >
                <Check className="w-4 h-4" />
                <span>{saveButtonLabel}</span>
              </button>
            </div>
          )
        )}

        {gpsError ? (
          <p className="text-[11px] leading-relaxed" style={{ color: 'var(--theme-text-muted)' }}>
            {gpsError.title}: {gpsError.summary}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div dir="rtl" className="space-y-3 text-right">
      {showGpsButton && (
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={handleUseGps}
            disabled={isLoadingGps}
            className="w-full py-2.5 px-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-70 cursor-pointer"
            style={{
              backgroundColor: 'var(--theme-primary)',
              color: 'var(--theme-primary-text)',
            }}
          >
            {isLoadingGps ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>جاري تحديد موقعك بدقة عالية...</span>
              </>
            ) : (
              <>
                <LocateFixed className="w-4 h-4" />
                <span>تحديد موقعي تلقائياً (GPS بدقة عالية)</span>
              </>
            )}
          </button>

          {gpsError && (
            <div
              className="rounded-xl border p-3 space-y-2 text-xs leading-relaxed"
              style={{
                backgroundColor: 'rgba(180, 120, 40, 0.08)',
                borderColor: 'rgba(180, 120, 40, 0.35)',
                color: 'var(--theme-text)',
              }}
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div className="space-y-1 flex-1">
                  <p className="font-bold">{gpsError.title}</p>
                  <p style={{ color: 'var(--theme-text-muted)' }}>{gpsError.summary}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleUseGps}
                disabled={isLoadingGps}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer"
                style={{
                  borderColor: 'var(--theme-border)',
                  backgroundColor: 'var(--theme-surface)',
                  color: 'var(--theme-primary)',
                }}
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>إعادة المحاولة</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* اختيار الدولة بالعربية أو الإنجليزية */}
      <div className="space-y-1.5">
        <label className="block text-xs font-bold" style={{ color: 'var(--theme-text-heading)' }}>
          الدولة (٢٥٠ دولة وإقليم — تحميل عند الطلب)
        </label>
        <div className="relative">
          <Search
            className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
            style={{ color: 'var(--theme-text-muted)' }}
          />
          <input
            type="text"
            value={countrySearch}
            onChange={(e) => setCountrySearch(e.target.value)}
            placeholder="ابحث عن الدولة بالعربية أو الإنجليزية..."
            className="w-full rounded-xl border pr-9 pl-3 py-2 text-xs sm:text-sm outline-none"
            style={{
              backgroundColor: 'var(--theme-bg)',
              borderColor: 'var(--theme-border)',
              color: 'var(--theme-text)',
            }}
          />
        </div>
        {isLoadingIndex ? (
          <div className="flex items-center gap-2 text-xs py-1" style={{ color: 'var(--theme-text-muted)' }}>
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>جاري تحميل قائمة الدول...</span>
          </div>
        ) : (
          <select
            value={selectedCountryCode}
            onChange={(e) => setSelectedCountryCode(e.target.value)}
            className="w-full rounded-xl border px-3 py-2.5 text-xs sm:text-sm font-medium outline-none"
            style={{
              backgroundColor: 'var(--theme-bg)',
              borderColor: 'var(--theme-border)',
              color: 'var(--theme-text)',
            }}
          >
            {filteredCountries.map((c) => (
              <option key={c.iso2} value={c.iso2}>
                {c.nameAr !== c.nameEn ? `${c.nameAr} — ${c.nameEn}` : c.nameEn}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* الولايات / المحافظات */}
      {isLoadingDetail ? (
        <div
          className="flex items-center gap-2 text-xs py-2 px-3 rounded-xl border"
          style={{
            backgroundColor: 'var(--theme-bg)',
            borderColor: 'var(--theme-border)',
            color: 'var(--theme-text-muted)',
          }}
        >
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>
            جاري تحميل تقسيمات{' '}
            {activeCountrySummary?.nameAr || selectedCountryCode}...
          </span>
        </div>
      ) : (
        countryDetail && (
          <>
            {countryDetail.states.length > 0 && (
              <div className="space-y-1.5">
                <label
                  className="block text-xs font-bold"
                  style={{ color: 'var(--theme-text-heading)' }}
                >
                  الولاية / المحافظة / المنطقة ({countryDetail.states.length})
                </label>
                {countryDetail.states.length > 10 && (
                  <input
                    type="text"
                    value={stateSearch}
                    onChange={(e) => setStateSearch(e.target.value)}
                    placeholder="ابحث عن الولاية أو المحافظة..."
                    className="w-full rounded-xl border px-3 py-1.5 text-xs outline-none"
                    style={{
                      backgroundColor: 'var(--theme-bg)',
                      borderColor: 'var(--theme-border)',
                      color: 'var(--theme-text)',
                    }}
                  />
                )}
                <select
                  value={selectedStateId ?? ''}
                  onChange={(e) => {
                    const nextId = Number(e.target.value);
                    setSelectedStateId(Number.isFinite(nextId) ? nextId : null);
                    setSelectedCountyId(null);
                    setSelectedCityKey(null);
                    setCitySearch('');
                  }}
                  className="w-full rounded-xl border px-3 py-2.5 text-xs sm:text-sm font-medium outline-none"
                  style={{
                    backgroundColor: 'var(--theme-bg)',
                    borderColor: 'var(--theme-border)',
                    color: 'var(--theme-text)',
                  }}
                >
                  {filteredStates.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nameAr !== s.nameEn ? `${s.nameAr} — ${s.nameEn}` : s.nameEn}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* المقاطعات / الأحياء الفرعية (تظهر تلقائياً للدول المتوفرة في قاعدة البيانات: ٢٧ دولة) */}
            {counties.length > 0 && (
              <div className="space-y-1.5">
                <label
                  className="block text-xs font-bold"
                  style={{ color: 'var(--theme-text-heading)' }}
                >
                  المقاطعة / المركز (اختياري — {counties.length})
                </label>
                <select
                  value={selectedCountyId ?? ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSelectedCountyId(val ? Number(val) : null);
                  }}
                  className="w-full rounded-xl border px-3 py-2.5 text-xs sm:text-sm font-medium outline-none"
                  style={{
                    backgroundColor: 'var(--theme-bg)',
                    borderColor: 'var(--theme-border)',
                    color: 'var(--theme-text)',
                  }}
                >
                  <option value="">الكل داخل {selectedState?.nameAr || selectedState?.nameEn}</option>
                  {counties.map((ct) => (
                    <option key={ct.id} value={ct.id}>
                      {ct.nameAr && ct.nameAr !== ct.nameEn
                        ? `${ct.nameAr} — ${ct.nameEn}`
                        : ct.nameEn}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* المدن */}
            {enrichedCities.length > 0 ? (
              <div className="space-y-1.5">
                <label
                  className="block text-xs font-bold"
                  style={{ color: 'var(--theme-text-heading)' }}
                >
                  المدينة ({enrichedCities.length})
                </label>
                {enrichedCities.length > 12 && (
                  <input
                    type="text"
                    value={citySearch}
                    onChange={(e) => setCitySearch(e.target.value)}
                    placeholder="ابحث عن المدينة بالعربية أو الإنجليزية..."
                    className="w-full rounded-xl border px-3 py-1.5 text-xs outline-none"
                    style={{
                      backgroundColor: 'var(--theme-bg)',
                      borderColor: 'var(--theme-border)',
                      color: 'var(--theme-text)',
                    }}
                  />
                )}
                <select
                  value={
                    selectedCity
                      ? `${selectedCity.nameEn}|${selectedCity.lat}|${selectedCity.lng}`
                      : ''
                  }
                  onChange={(e) => setSelectedCityKey(e.target.value)}
                  className="w-full rounded-xl border px-3 py-2.5 text-xs sm:text-sm font-medium outline-none"
                  style={{
                    backgroundColor: 'var(--theme-bg)',
                    borderColor: 'var(--theme-border)',
                    color: 'var(--theme-text)',
                  }}
                >
                  {filteredCities.map((ci) => {
                    const key = `${ci.nameEn}|${ci.lat}|${ci.lng}`;
                    return (
                      <option key={key} value={key}>
                        {ci.nameAr && ci.nameAr !== ci.nameEn
                          ? `${ci.nameAr} — ${ci.nameEn}`
                          : ci.nameEn}
                      </option>
                    );
                  })}
                </select>
                {enrichedCities.length > MAX_RENDERED_ITEMS && !citySearch.trim() && (
                  <p className="text-[11px]" style={{ color: 'var(--theme-text-muted)' }}>
                    تظهر أول {MAX_RENDERED_ITEMS} مدينة؛ اكتب اسم المدينة في خانة البحث أعلاه للوصول الفوري.
                  </p>
                )}
              </div>
            ) : (
              <p className="text-[11px] px-1" style={{ color: 'var(--theme-text-muted)' }}>
                لا تتوفر مدن فرعية إضافية لهذا الإقليم في المصدر؛ سيتم الاعتماد على إحداثيات{' '}
                {selectedState?.nameAr || countryDetail.nameAr}.
              </p>
            )}

            <button
              type="button"
              onClick={() => handleSaveManual()}
              className={`w-full rounded-xl font-bold flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer ${
                compact ? 'py-2.5 px-3 text-xs sm:text-sm' : 'py-3 px-4 text-sm'
              }`}
              style={{
                backgroundColor: 'var(--theme-primary)',
                color: 'var(--theme-primary-text)',
              }}
            >
              {compact ? <MapPin className="w-4 h-4" /> : <Check className="w-4 h-4" />}
              <span>{saveButtonLabel}</span>
            </button>
          </>
        )
      )}
    </div>
  );
};
