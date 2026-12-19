import { ARAB_COUNTRIES } from '../data/arabLocations';
import {
  AsrMethodId,
  CalculationMethodId,
  LocationCity,
  POPULAR_CITIES,
  getDefaultCalculationMethodForCountry,
} from './prayerTimes';
import { findNearestCityOffline, NearestCityResult } from './geoNamesService';
import { resolveTimezoneForCoords } from './timezoneResolver';

export interface SavedLocationChoice {
  mode: 'gps' | 'manual';
  source?: 'gps' | 'search' | 'manual';
  lat: number;
  lng: number;
  label: string;
  countryCode?: string;
  countryId?: string;
  governorateId?: string;
  countyId?: string;
  cityId?: string;
  countryName?: string;
  governorateName?: string;
  countyName?: string;
  cityName?: string;
  timezone?: string;
  nearestCityName?: string;
  nearestCityDistanceKm?: number;
  accuracyMeters?: number;
  updatedAt: string;
}

export type LocationErrorReason = 'denied' | 'gps_off' | 'timeout' | 'unsupported';

export interface LocationErrorGuidance {
  reason: LocationErrorReason;
  title: string;
  summary: string;
  steps: string[];
}

const LOCATION_CHOICE_KEY = 'rwr_location_choice_v1';
const QIBLA_SELECTION_KEY = 'rwr_qibla_location_v1';
const PRAYER_CITY_KEY = 'rwr_selected_city_v2';
const CALC_METHOD_KEY = 'rwr_calc_method_v1';
const CALC_METHOD_MANUAL_KEY = 'rwr_calc_method_manual_v1';
const ASR_METHOD_KEY = 'rwr_asr_method_v1';

const VALID_METHOD_IDS = new Set<CalculationMethodId>([
  'umm_al_qura',
  'egyptian',
  'jordan_awqaf',
  'mwl',
  'isna',
  'karachi',
  'dubai',
  'kuwait',
  'qatar',
  'singapore',
  'turkey',
  'tehran',
]);

function dispatchLocationChanged(choice?: SavedLocationChoice | null): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('rwr-location-changed', { detail: choice || null }));
}

export function isCalculationMethodManual(): boolean {
  try {
    return localStorage.getItem(CALC_METHOD_MANUAL_KEY) === '1';
  } catch {
    return false;
  }
}

export function getSavedCalculationMethod(countryCode?: string): CalculationMethodId {
  try {
    const manual = localStorage.getItem(CALC_METHOD_MANUAL_KEY) === '1';
    const raw = localStorage.getItem(CALC_METHOD_KEY) as CalculationMethodId | null;
    if (manual && raw && VALID_METHOD_IDS.has(raw)) return raw;
    if (countryCode) return getDefaultCalculationMethodForCountry(countryCode);
    if (raw && VALID_METHOD_IDS.has(raw)) return raw;
  } catch {
    // ignore
  }
  return getDefaultCalculationMethodForCountry(countryCode);
}

export function setManualCalculationMethod(methodId: CalculationMethodId): void {
  try {
    localStorage.setItem(CALC_METHOD_KEY, methodId);
    localStorage.setItem(CALC_METHOD_MANUAL_KEY, '1');
  } catch {
    // ignore
  }
  dispatchLocationChanged(getSavedLocationChoice());
}

export function resetCalculationMethodToAuto(countryCode?: string): CalculationMethodId {
  const cc = countryCode || getSavedLocationChoice()?.countryCode;
  const autoMethod = getDefaultCalculationMethodForCountry(cc);
  try {
    localStorage.removeItem(CALC_METHOD_MANUAL_KEY);
    localStorage.setItem(CALC_METHOD_KEY, autoMethod);
  } catch {
    // ignore
  }
  dispatchLocationChanged(getSavedLocationChoice());
  return autoMethod;
}

export function saveAsrMethod(asr: AsrMethodId): void {
  try {
    localStorage.setItem(ASR_METHOD_KEY, asr);
  } catch {
    // ignore
  }
  dispatchLocationChanged(getSavedLocationChoice());
}

export function getSavedLocationChoice(): SavedLocationChoice | null {
  try {
    const raw = localStorage.getItem(LOCATION_CHOICE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedLocationChoice>;
    if (
      parsed &&
      (parsed.mode === 'gps' || parsed.mode === 'manual') &&
      typeof parsed.lat === 'number' &&
      typeof parsed.lng === 'number' &&
      Number.isFinite(parsed.lat) &&
      Number.isFinite(parsed.lng)
    ) {
      const tz =
        parsed.timezone || resolveTimezoneForCoords(parsed.countryCode, parsed.lat, parsed.lng);
      return { ...(parsed as SavedLocationChoice), timezone: tz };
    }
  } catch {
    // ignore invalid storage
  }
  return null;
}

export function getSavedPrayerSettings(): {
  city: LocationCity;
  choice: SavedLocationChoice | null;
  methodId: CalculationMethodId;
  isMethodManual: boolean;
  asrMethodId: AsrMethodId;
} {
  let city: LocationCity = POPULAR_CITIES[0];
  const choice = getSavedLocationChoice();
  let asrMethodId: AsrMethodId = 'standard';

  try {
    const savedCity = localStorage.getItem(PRAYER_CITY_KEY);
    if (savedCity) {
      const parsed = JSON.parse(savedCity) as Partial<LocationCity>;
      if (
        parsed &&
        typeof parsed.lat === 'number' &&
        typeof parsed.lng === 'number' &&
        Number.isFinite(parsed.lat) &&
        Number.isFinite(parsed.lng)
      ) {
        const cc = parsed.countryCode || choice?.countryCode;
        const tz =
          parsed.timezone ||
          choice?.timezone ||
          resolveTimezoneForCoords(cc, parsed.lat, parsed.lng);
        city = {
          id: parsed.id || choice?.cityId || 'saved-city',
          name: parsed.name || choice?.cityName || POPULAR_CITIES[0].name,
          country: parsed.country || choice?.countryName || '',
          region: parsed.region || choice?.governorateName || '',
          lat: parsed.lat,
          lng: parsed.lng,
          countryCode: cc,
          timezone: tz,
        };
      }
    } else if (choice) {
      city = {
        id: choice.cityId || 'saved-city',
        name: choice.cityName || 'موقعي الحالي',
        country: choice.countryName || '',
        region: choice.governorateName || '',
        lat: choice.lat,
        lng: choice.lng,
        countryCode: choice.countryCode,
        timezone:
          choice.timezone || resolveTimezoneForCoords(choice.countryCode, choice.lat, choice.lng),
      };
    }

    const savedAsr = localStorage.getItem(ASR_METHOD_KEY) as AsrMethodId | null;
    if (savedAsr === 'hanafi' || savedAsr === 'standard') {
      asrMethodId = savedAsr;
    }
  } catch {
    // Fallback to Makkah defaults
  }

  const isMethodManual = isCalculationMethodManual();
  const methodId = getSavedCalculationMethod(city.countryCode);

  return { city, choice, methodId, isMethodManual, asrMethodId };
}

export function hasUserDecidedLocation(): boolean {
  return getSavedLocationChoice() !== null;
}

function persistLocationAndAutoMethod(
  choice: SavedLocationChoice,
  cityPayload: LocationCity,
  extraQibla?: { countryId?: string; governorateId?: string; cityId?: string }
): void {
  try {
    localStorage.setItem(LOCATION_CHOICE_KEY, JSON.stringify(choice));
    localStorage.setItem(PRAYER_CITY_KEY, JSON.stringify(cityPayload));
    if (choice.countryCode && !isCalculationMethodManual()) {
      localStorage.setItem(CALC_METHOD_KEY, getDefaultCalculationMethodForCountry(choice.countryCode));
    }
    if (extraQibla) {
      localStorage.setItem(QIBLA_SELECTION_KEY, JSON.stringify(extraQibla));
    }
  } catch {
    // ignore storage quota errors
  }
  dispatchLocationChanged(choice);
}

/**
 * حفظ موقع الجهاز محلياً فقط لحساب القبلة ومواقيت الصلاة — لا يُرسل لأي جهة خارجية
 * مع ربطه بأقرب مدينة محلياً ومنطقتها الزمنية IANA
 */
export function saveGpsLocationLocally(
  lat: number,
  lng: number,
  accuracyMeters?: number,
  nearestCity?: NearestCityResult | null
): SavedLocationChoice {
  const accuracyPart =
    typeof accuracyMeters === 'number' && Number.isFinite(accuracyMeters)
      ? `دقة ~${Math.round(accuracyMeters)} م`
      : '';

  const approxOffsetHours = Math.max(-12, Math.min(14, Math.round(lng / 15)));
  const deviceTz =
    typeof Intl !== 'undefined'
      ? Intl.DateTimeFormat().resolvedOptions().timeZone || undefined
      : undefined;
  const fallbackEtcTz =
    approxOffsetHours === 0
      ? 'UTC'
      : `Etc/GMT${approxOffsetHours > 0 ? `-${approxOffsetHours}` : `+${Math.abs(approxOffsetHours)}`}`;

  const tz =
    nearestCity?.timezone ||
    (nearestCity?.countryCode
      ? resolveTimezoneForCoords(nearestCity.countryCode, lat, lng)
      : undefined) ||
    deviceTz ||
    fallbackEtcTz;

  let label = accuracyPart ? `موقعي الحالي (${accuracyPart})` : 'موقعي الحالي (GPS)';
  if (nearestCity) {
    const placeBits = [nearestCity.displayName];
    if (nearestCity.countryNameAr) placeBits.push(nearestCity.countryNameAr);
    const distText =
      nearestCity.distanceKm < 1
        ? `على بُعد ${Math.round(nearestCity.distanceKm * 1000)} م`
        : `على بُعد ${nearestCity.distanceKm} كم`;
    const extras = [distText, accuracyPart].filter(Boolean).join(' · ');
    label = `${placeBits.join('، ')} (${extras})`;
  }

  const choice: SavedLocationChoice = {
    mode: 'gps',
    source: 'gps',
    lat,
    lng,
    label,
    countryCode: nearestCity?.countryCode || undefined,
    countryName: nearestCity?.countryNameAr || undefined,
    governorateName: nearestCity?.admin1Name || undefined,
    countyName: nearestCity?.admin2Name || undefined,
    cityName: nearestCity?.displayName || undefined,
    timezone: tz,
    nearestCityName: nearestCity?.displayName || undefined,
    nearestCityDistanceKm: nearestCity?.distanceKm,
    accuracyMeters,
    updatedAt: new Date().toISOString(),
  };

  const cityPayload: LocationCity = {
    id: 'gps-local',
    name: nearestCity?.displayName || `موقع GPS (${lat.toFixed(3)}, ${lng.toFixed(3)})`,
    country: nearestCity?.countryNameAr || 'تحديد محلي (GPS)',
    region: nearestCity?.admin2Name || nearestCity?.admin1Name || 'GPS',
    lat,
    lng,
    countryCode: nearestCity?.countryCode || undefined,
    timezone: tz,
  };

  persistLocationAndAutoMethod(choice, cityPayload);
  return choice;
}

/**
 * البحث محلياً عن أقرب مدينة (Haversine من البيانات المحلية المضمنة) ثم حفظ نتيجة GPS
 */
export async function resolveAndSaveGpsLocation(
  lat: number,
  lng: number,
  accuracyMeters?: number
): Promise<SavedLocationChoice> {
  let nearest: NearestCityResult | null = null;
  try {
    nearest = await findNearestCityOffline(lat, lng);
  } catch {
    nearest = null;
  }
  return saveGpsLocationLocally(lat, lng, accuracyMeters, nearest);
}

/**
 * حفظ اختيار موقع عالمي يدوي أو من البحث المباشر محلياً لمواقيت الصلاة والقبلة مع المنطقة الزمنية IANA
 */
export function saveManualGlobalLocationLocally(input: {
  countryCode: string;
  countryName: string;
  stateId?: string;
  stateName?: string;
  countyId?: string;
  countyName?: string;
  cityId?: string;
  cityName: string;
  lat: number;
  lng: number;
  timezone?: string;
  source?: 'search' | 'manual';
}): SavedLocationChoice {
  const cc = input.countryCode.toUpperCase();
  const resolvedTz = input.timezone || resolveTimezoneForCoords(cc, input.lat, input.lng);

  const parts = [input.cityName];
  if (input.countyName && input.countyName !== input.cityName) {
    parts.push(input.countyName);
  }
  if (input.stateName && input.stateName !== input.cityName) {
    parts.push(input.stateName);
  }
  const label = `${parts.join(' — ')}، ${input.countryName}`;

  const choice: SavedLocationChoice = {
    mode: 'manual',
    source: input.source || 'manual',
    lat: input.lat,
    lng: input.lng,
    label,
    countryCode: cc,
    countryId: cc.toLowerCase(),
    governorateId: input.stateId,
    countyId: input.countyId,
    cityId: input.cityId || `${cc}-${input.cityName}`,
    countryName: input.countryName,
    governorateName: input.stateName,
    countyName: input.countyName,
    cityName: input.cityName,
    timezone: resolvedTz,
    updatedAt: new Date().toISOString(),
  };

  const cityPayload: LocationCity = {
    id: choice.cityId || 'manual-city',
    name: input.cityName,
    country: input.countryName,
    region: input.countyName || input.stateName || input.countryName,
    lat: input.lat,
    lng: input.lng,
    countryCode: cc,
    timezone: resolvedTz,
  };

  persistLocationAndAutoMethod(choice, cityPayload, {
    countryId: choice.countryId,
    governorateId: choice.governorateId,
    cityId: choice.cityId,
  });

  return choice;
}

/**
 * حفظ الاختيار اليدوي (الدولة العربية ← المحافظة ← المدينة) محلياً للقبلة والمواقيت معاً
 */
export function saveManualArabLocationLocally(
  countryId: string,
  governorateId: string,
  cityId: string
): SavedLocationChoice {
  const country = ARAB_COUNTRIES.find((c) => c.id === countryId) || ARAB_COUNTRIES[0];
  const governorate =
    country.governorates.find((g) => g.id === governorateId) || country.governorates[0];
  const city = governorate.cities.find((ct) => ct.id === cityId) || governorate.cities[0];
  const cc = country.id.toUpperCase();

  return saveManualGlobalLocationLocally({
    countryCode: cc,
    countryName: country.name,
    stateId: governorate.id,
    stateName: governorate.name,
    cityId: city.id,
    cityName: city.name,
    lat: city.lat,
    lng: city.lng,
    timezone: resolveTimezoneForCoords(cc, city.lat, city.lng),
    source: 'manual',
  });
}

/**
 * شرح واضح ومختصر لسبب فشل أو رفض تحديد الموقع وخطوات التفعيل
 */
export function getLocationErrorGuidance(reason: LocationErrorReason): LocationErrorGuidance {
  if (reason === 'denied') {
    return {
      reason,
      title: 'تم رفض إذن الموقع في المتصفح أو الهاتف',
      summary:
        'يعتمد تحديد الموقع الدقيق على Geolocation API عالية الدقة التي تستخدم GPS النظام (لا نستخدم تحديد الموقع عبر عنوان IP). لتفعيلها:',
      steps: [
        'افتح إعدادات المتصفح (أيقونة القفل بجانب العنوان) أو إعدادات الهاتف ← التطبيقات ← المتصفح ← الأذونات.',
        'فعّل إذن «الموقع الجغرافي» واختر «السماح أثناء استخدام التطبيق».',
        'ارجع هنا واضغط «إعادة طلب الموقع»، أو اختر دولتك ومدينتك يدوياً في نفس الشاشة.',
      ],
    };
  }

  if (reason === 'timeout') {
    return {
      reason,
      title: 'انتهت مهلة التقاط إشارة الموقع',
      summary: 'تعذّر التقاط إحداثيات عبر Geolocation API في الوقت المحدد (قد تكون داخل مبنى أو بإشارة GPS ضعيفة):',
      steps: [
        'تأكد من تفعيل خدمة الموقع (GPS) والاقتراب من نافذة أو مكان مفتوح.',
        'اضغط «إعادة المحاولة» أو اختر دولتك ومدينتك يدوياً فوراً من نفس الشاشة.',
      ],
    };
  }

  if (reason === 'gps_off') {
    return {
      reason,
      title: 'خدمة الموقع (GPS) مغلقة أو غير متاحة حالياً',
      summary: 'يبدو أن خدمة الموقع في النظام غير متوفرة أو مغلقة حالياً:',
      steps: [
        'اسحب شريط الإشعارات في الهاتف وفعّل أيقونة «الموقع / GPS».',
        'أو افتح إعدادات الهاتف ← الموقع ← تشغيل (بدقة عالية).',
        'بعد التشغيل اضغط «إعادة المحاولة»، أو اختر دولتك ومدينتك يدوياً أدناه.',
      ],
    };
  }

  return {
    reason,
    title: 'المتصفح لا يدعم Geolocation API',
    summary: 'يمكنك اختيار دولتك وولايتك/محافظتك ومدينتك يدوياً من قاعدة البيانات المحلية وسيُحفظ اختيارك مع المنطقة الزمنية.',
    steps: [
      'ابحث باسم دولتك أو مدينتك بالعربية أو الإنجليزية في نفس الشاشة.',
      'اختر الدولة ثم الولاية/المحافظة ثم المدينة واضغط «تحديد هذا الموقع».',
    ],
  };
}

function getCurrentPositionOnce(
  options: PositionOptions
): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, options);
  });
}

/**
 * طلب موقع الجهاز عبر Geolocation API عالية الدقة (تستعمل GPS النظام محلياً دون إرسال الإحداثيات لأي جهة خارجية ودون IP geolocation)
 */
export async function requestLocalBrowserGeolocation(): Promise<
  | { ok: true; lat: number; lng: number; accuracyMeters?: number }
  | { ok: false; reason: LocationErrorReason }
> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    return { ok: false, reason: 'unsupported' };
  }

  let permissionState: PermissionState | null = null;
  try {
    if ('permissions' in navigator && typeof navigator.permissions.query === 'function') {
      const status = await navigator.permissions.query({
        name: 'geolocation' as PermissionName,
      });
      permissionState = status.state;
    }
  } catch {
    // ignore unsupported permissions query
  }

  // المحاولة 1: Geolocation API بدقة عالية (GPS النظام) بمهلة 12 ثانية
  try {
    const position = await getCurrentPositionOnce({
      enableHighAccuracy: true,
      timeout: 12000,
      maximumAge: 0,
    });
    return {
      ok: true,
      lat: position.coords.latitude,
      lng: position.coords.longitude,
      accuracyMeters: position.coords.accuracy,
    };
  } catch (err) {
    const geoErr = err as GeolocationPositionError | undefined;
    if (geoErr && geoErr.code === geoErr.PERMISSION_DENIED) {
      return {
        ok: false,
        reason: permissionState === 'granted' ? 'gps_off' : 'denied',
      };
    }

    // المحاولة 2: محاولة احتياطية بدقة الشبكة/Wi-Fi داخل المتصفح عند ضعف إشارة GPS (دون IP خارجي)
    try {
      const fallbackPos = await getCurrentPositionOnce({
        enableHighAccuracy: false,
        timeout: 8000,
        maximumAge: 30000,
      });
      return {
        ok: true,
        lat: fallbackPos.coords.latitude,
        lng: fallbackPos.coords.longitude,
        accuracyMeters: fallbackPos.coords.accuracy,
      };
    } catch (err2) {
      const geoErr2 = err2 as GeolocationPositionError | undefined;
      if (geoErr2 && geoErr2.code === geoErr2.PERMISSION_DENIED) {
        return {
          ok: false,
          reason: permissionState === 'granted' ? 'gps_off' : 'denied',
        };
      }
      if (geoErr2 && geoErr2.code === geoErr2.TIMEOUT) {
        return { ok: false, reason: 'timeout' };
      }
      return { ok: false, reason: 'gps_off' };
    }
  }
}

export type DetectGpsLocationResult =
  | { ok: true; choice: SavedLocationChoice }
  | { ok: false; reason: LocationErrorReason; guidance: LocationErrorGuidance };

/**
 * دالة موحدة لتحديد الموقع الدقيق عبر GPS الجهاز فقط (دون أي IP geolocation)
 * ثم إيجاد أقرب مدينة من قاعدة GeoNames المحلية وحفظ الموقع وحساب المنطقة الزمنية تلقائياً.
 */
export async function detectHighAccuracyGpsLocation(): Promise<DetectGpsLocationResult> {
  const res = await requestLocalBrowserGeolocation();
  if (!res.ok) {
    return {
      ok: false,
      reason: res.reason,
      guidance: getLocationErrorGuidance(res.reason),
    };
  }
  const choice = await resolveAndSaveGpsLocation(res.lat, res.lng, res.accuracyMeters);
  return { ok: true, choice };
}

/**
 * تنسيق وصف واضح للموقع المحدد عبر GPS مع المدينة والدولة والمسافة والدقة بالمتر
 */
export function formatGpsDisplayLabel(choice: SavedLocationChoice): string {
  const cityPart = choice.nearestCityName || choice.cityName || '';
  const countryPart = choice.countryName ? ` (${choice.countryName})` : '';
  const nearestText = cityPart
    ? `${cityPart}${countryPart}${
        typeof choice.nearestCityDistanceKm === 'number' && choice.nearestCityDistanceKm > 0.5
          ? ` · على بُعد ${choice.nearestCityDistanceKm} كم`
          : ''
      }`
    : `${choice.lat.toFixed(4)}, ${choice.lng.toFixed(4)}`;
  const accuracyText =
    typeof choice.accuracyMeters === 'number' && Number.isFinite(choice.accuracyMeters) && choice.accuracyMeters > 0
      ? ` · الدقة ~${Math.round(choice.accuracyMeters)} م`
      : '';
  return `${nearestText}${accuracyText}`;
}

