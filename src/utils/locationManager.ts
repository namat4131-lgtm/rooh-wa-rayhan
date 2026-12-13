import { ARAB_COUNTRIES } from '../data/arabLocations';
import { LocationCity } from './prayerTimes';

export interface SavedLocationChoice {
  mode: 'gps' | 'manual';
  lat: number;
  lng: number;
  label: string;
  countryId?: string;
  governorateId?: string;
  cityId?: string;
  countryName?: string;
  governorateName?: string;
  cityName?: string;
  updatedAt: string;
}

export type LocationErrorReason = 'denied' | 'gps_off' | 'unsupported';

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
      typeof parsed.lng === 'number'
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
 */
export function saveGpsLocationLocally(lat: number, lng: number): SavedLocationChoice {
  const choice: SavedLocationChoice = {
    mode: 'gps',
    lat,
    lng,
    label: 'موقعي الحالي (GPS)',
    updatedAt: new Date().toISOString(),
  };

  const cityPayload: LocationCity = {
    id: 'gps-local',
    name: 'موقعي الحالي',
    country: 'تحديد محلي (GPS)',
    region: 'GPS',
    lat,
    lng,
  };

  try {
    localStorage.setItem(LOCATION_CHOICE_KEY, JSON.stringify(choice));
    localStorage.setItem(PRAYER_CITY_KEY, JSON.stringify(cityPayload));
  } catch {
    // ignore storage quota errors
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

  const choice: SavedLocationChoice = {
    mode: 'manual',
    lat: city.lat,
    lng: city.lng,
    label: `${city.name} — ${governorate.name}، ${country.name}`,
    countryId: country.id,
    governorateId: governorate.id,
    cityId: city.id,
    countryName: country.name,
    governorateName: governorate.name,
    cityName: city.name,
    updatedAt: new Date().toISOString(),
  };

  const cityPayload: LocationCity = {
    id: city.id,
    name: city.name,
    country: country.name,
    region: governorate.name,
    lat: city.lat,
    lng: city.lng,
  };

  try {
    localStorage.setItem(LOCATION_CHOICE_KEY, JSON.stringify(choice));
    localStorage.setItem(
      QIBLA_SELECTION_KEY,
      JSON.stringify({
        countryId: country.id,
        governorateId: governorate.id,
        cityId: city.id,
      })
    );
    localStorage.setItem(PRAYER_CITY_KEY, JSON.stringify(cityPayload));
  } catch {
    // ignore storage errors
  }

  return choice;
}

/**
 * شرح واضح ومختصر لسبب فشل أو رفض تحديد الموقع وخطوات التفعيل
 */
export function getLocationErrorGuidance(reason: LocationErrorReason): LocationErrorGuidance {
  if (reason === 'denied') {
    return {
      reason,
      title: 'تم رفض إذن الموقع في المتصفح أو الهاتف',
      summary: 'لتحديد القبلة والمواقيت تلقائياً، فعّل إذن الموقع ثم أعد المحاولة:',
      steps: [
        'افتح إعدادات المتصفح (أيقونة القفل بجانب العنوان) أو إعدادات الهاتف ← التطبيقات ← المتصفح ← الأذونات.',
        'فعّل إذن «الموقع الجغرافي» واختر «السماح أثناء استخدام التطبيق».',
        'ارجع هنا واضغط «إعادة طلب الموقع»، أو استخدم «الاختيار اليدوي» للدولة والمحافظة والمدينة.',
      ],
    };
  }

  if (reason === 'gps_off') {
    return {
      reason,
      title: 'خدمة الموقع (GPS) مغلقة في الجهاز أو لا توجد إشارة',
      summary: 'يبدو أن الموقع (GPS) غير مُشغّل في هاتفك حالياً. لتشغيله:',
      steps: [
        'اسحب شريط الإشعارات في الهاتف وفعّل أيقونة «الموقع / GPS».',
        'أو افتح إعدادات الهاتف ← الموقع ← تشغيل (بدقة عالية).',
        'بعد التشغيل اضغط «إعادة طلب الموقع»، أو اختر مدينتك يدوياً أدناه.',
      ],
    };
  }

  return {
    reason,
    title: 'المتصفح لا يدعم تحديد الموقع التلقائي',
    summary: 'يمكنك اختيار دولتك ومحافظتك ومدينتك يدوياً بدقة عالية وسيُحفظ اختيارك تلقائياً.',
    steps: [
      'اضغط على «الاختيار اليدوي» أدناه.',
      'اختر الدولة العربية ثم المحافظة ثم المدينة واضغط «حفظ الاختيار».',
    ],
  };
}

/**
 * طلب موقع الجهاز عبر المتصفح محلياً فقط (دون إرسال الإحداثيات لأي جهة خارجية)
 */
export async function requestLocalBrowserGeolocation(): Promise<
  | { ok: true; lat: number; lng: number }
  | { ok: false; reason: LocationErrorReason }
> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    return { ok: false, reason: 'unsupported' };
  }

  // فحص سريع لحالة الإذن إن كان المتصفح يدعم Permissions API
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

  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          ok: true,
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          // بعض الأجهزة ترسل PERMISSION_DENIED عندما يكون GPS مغلقاً على مستوى النظام رغم السماح للمتصفح
          if (permissionState === 'granted') {
            resolve({ ok: false, reason: 'gps_off' });
          } else {
            resolve({ ok: false, reason: 'denied' });
          }
        } else {
          // POSITION_UNAVAILABLE (2) أو TIMEOUT (3): غالباً GPS مغلق في الجهاز أو لا توجد إشارة
          resolve({ ok: false, reason: 'gps_off' });
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  });
}
