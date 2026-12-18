import { ARAB_COUNTRIES } from '../data/arabLocations';
import { LocationCity, getDefaultCalculationMethodForCountry } from './prayerTimes';
import { findNearestCityOffline, NearestCityResult } from './geoNamesService';

export interface SavedLocationChoice {
  mode: 'gps' | 'manual';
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
      return parsed as SavedLocationChoice;
    }
  } catch {
    // ignore invalid storage
  }
  return null;
}

export function hasUserDecidedLocation(): boolean {
  return getSavedLocationChoice() !== null;
}

/**
 * حفظ موقع الجهاز محلياً فقط لحساب القبلة ومواقيت الصلاة — لا يُرسل لأي جهة خارجية
 * مع ربطه بأقرب مدينة من GeoNames cities5000 (إن توفرت) ومنطقتها الزمنية IANA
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
    lat,
    lng,
    label,
    countryCode: nearestCity?.countryCode || undefined,
    countryName: nearestCity?.countryNameAr || undefined,
    governorateName: nearestCity?.admin1Name || undefined,
    countyName: nearestCity?.admin2Name || undefined,
    cityName: nearestCity?.displayName || undefined,
    timezone: nearestCity?.timezone || undefined,
    nearestCityName: nearestCity?.displayName || undefined,
    nearestCityDistanceKm: nearestCity?.distanceKm,
    accuracyMeters,
    updatedAt: new Date().toISOString(),
  };

  const cityPayload: LocationCity = {
    id: 'gps-local',
    name: nearestCity?.displayName || 'موقعي الحالي',
    country: nearestCity?.countryNameAr || 'تحديد محلي (GPS)',
    region: nearestCity?.admin2Name || nearestCity?.admin1Name || 'GPS',
    lat,
    lng,
    countryCode: nearestCity?.countryCode || undefined,
    timezone: nearestCity?.timezone || undefined,
  };

  try {
    localStorage.setItem(LOCATION_CHOICE_KEY, JSON.stringify(choice)); if (choice.countryCode && localStorage.getItem('rwr_calc_method_manual_v1') !== '1') localStorage.setItem('rwr_calc_method_v1', getDefaultCalculationMethodForCountry(choice.countryCode)); if (choice.countryCode && localStorage.getItem('rwr_calc_method_manual_v1') !== '1') localStorage.setItem('rwr_calc_method_v1', getDefaultCalculationMethodForCountry(choice.countryCode));
    localStorage.setItem(PRAYER_CITY_KEY, JSON.stringify(cityPayload));
  } catch {
    // ignore storage quota errors
  }

  return choice;
}

/**
 * البحث محلياً عن أقرب مدينة (GeoNames cities5000 + Haversine) ثم حفظ نتيجة GPS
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
 * حفظ اختيار موقع عالمي يدوي (دولة ← ولاية/محافظة ← منطقة/مقاطعة/قضاء ← مدينة)
 * محلياً لمواقيت الصلاة والقبلة مع المنطقة الزمنية IANA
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
}): SavedLocationChoice {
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
    lat: input.lat,
    lng: input.lng,
    label,
    countryCode: input.countryCode,
    countryId: input.countryCode.toLowerCase(),
    governorateId: input.stateId,
    countyId: input.countyId,
    cityId: input.cityId || `${input.countryCode}-${input.cityName}`,
    countryName: input.countryName,
    governorateName: input.stateName,
    countyName: input.countyName,
    cityName: input.cityName,
    timezone: input.timezone,
    updatedAt: new Date().toISOString(),
  };

  const cityPayload: LocationCity = {
    id: choice.cityId || 'manual-city',
    name: input.cityName,
    country: input.countryName,
    region: input.countyName || input.stateName || input.countryName,
    lat: input.lat,
    lng: input.lng,
    countryCode: input.countryCode,
    timezone: input.timezone,
  };

  try {
    localStorage.setItem(LOCATION_CHOICE_KEY, JSON.stringify(choice)); if (choice.countryCode && localStorage.getItem('rwr_calc_method_manual_v1') !== '1') localStorage.setItem('rwr_calc_method_v1', getDefaultCalculationMethodForCountry(choice.countryCode)); if (choice.countryCode && localStorage.getItem('rwr_calc_method_manual_v1') !== '1') localStorage.setItem('rwr_calc_method_v1', getDefaultCalculationMethodForCountry(choice.countryCode)); if (choice.countryCode && localStorage.getItem('rwr_calc_method_manual_v1') !== '1') localStorage.setItem('rwr_calc_method_v1', getDefaultCalculationMethodForCountry(choice.countryCode));
    localStorage.setItem(PRAYER_CITY_KEY, JSON.stringify(cityPayload));
    localStorage.setItem(
      QIBLA_SELECTION_KEY,
      JSON.stringify({
        countryId: choice.countryId,
        governorateId: choice.governorateId,
        cityId: choice.cityId,
      })
    );
  } catch {
    // ignore storage errors
  }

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

  return saveManualGlobalLocationLocally({
    countryCode: country.id.toUpperCase(),
    countryName: country.name,
    stateId: governorate.id,
    stateName: governorate.name,
    cityId: city.id,
    cityName: city.name,
    lat: city.lat,
    lng: city.lng,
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

  // المحاولة 1: Geolocation API بدقة عالية (GPS النظام) بمهلة 18 ثانية
  try {
    const position = await getCurrentPositionOnce({
      enableHighAccuracy: true,
      timeout: 18000,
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
        timeout: 12000,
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
