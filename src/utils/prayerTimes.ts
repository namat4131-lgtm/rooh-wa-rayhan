import {
  CalculationMethod,
  CalculationParameters,
  Coordinates,
  Madhab,
  PrayerTimes as AdhanPrayerTimes,
  Qibla as AdhanQibla,
  SunnahTimes,
} from 'adhan';
import { PrayerTimeItem } from '../types/quran';

export interface LocationCity {
  id: string;
  name: string;
  country: string;
  region: string;
  lat: number;
  lng: number;
  countryCode?: string;
  timezone?: string;
}

export type CalculationMethodId =
  | 'umm_al_qura'
  | 'egyptian'
  | 'jordan_awqaf'
  | 'mwl'
  | 'isna'
  | 'karachi'
  | 'dubai'
  | 'kuwait'
  | 'qatar'
  | 'singapore'
  | 'turkey'
  | 'tehran';

export type AsrMethodId = 'standard' | 'hanafi';

export interface CalculationMethodMeta {
  id: CalculationMethodId;
  nameAr: string;
  subnameAr: string;
  fajrAngle: number;
  ishaAngle?: number;
  ishaIntervalMinutes?: number;
}

export const CALCULATION_METHODS: CalculationMethodMeta[] = [
  {
    id: 'umm_al_qura',
    nameAr: 'تقويم أم القرى (مكة المكرمة)',
    subnameAr: 'الفجر ١٨.٥° • العشاء بعد المغرب بـ ٩٠ دقيقة',
    fajrAngle: 18.5,
    ishaIntervalMinutes: 90,
  },
  {
    id: 'jordan_awqaf',
    nameAr: 'وزارة الأوقاف الأردنية',
    subnameAr: 'الفجر ١٨.٠° • العشاء ١٨.٠° (وفق إعدادات الأوقاف)',
    fajrAngle: 18.0,
    ishaAngle: 18.0,
  },
  {
    id: 'egyptian',
    nameAr: 'الهيئة المصرية العامة للمساحة',
    subnameAr: 'الفجر ١٩.٥° • العشاء ١٧.٥°',
    fajrAngle: 19.5,
    ishaAngle: 17.5,
  },
  {
    id: 'mwl',
    nameAr: 'رابطة العالم الإسلامي (MWL)',
    subnameAr: 'الفجر ١٨.٠° • العشاء ١٧.٠°',
    fajrAngle: 18.0,
    ishaAngle: 17.0,
  },
  {
    id: 'isna',
    nameAr: 'الجمعية الإسلامية لأمريكا الشمالية (ISNA)',
    subnameAr: 'الفجر ١٥.٠° • العشاء ١٥.٠°',
    fajrAngle: 15.0,
    ishaAngle: 15.0,
  },
  {
    id: 'karachi',
    nameAr: 'جامعة العلوم الإسلامية بكراتشي',
    subnameAr: 'الفجر ١٨.٠° • العشاء ١٨.٠°',
    fajrAngle: 18.0,
    ishaAngle: 18.0,
  },
  {
    id: 'dubai',
    nameAr: 'الهيئة العامة للشؤون الإسلامية (دبي / الإمارات)',
    subnameAr: 'الفجر ١٨.٢° • العشاء ١٨.٢°',
    fajrAngle: 18.2,
    ishaAngle: 18.2,
  },
  {
    id: 'kuwait',
    nameAr: 'وزارة الأوقاف والشؤون الإسلامية (الكويت)',
    subnameAr: 'الفجر ١٨.٠° • العشاء ١٧.٥°',
    fajrAngle: 18.0,
    ishaAngle: 17.5,
  },
  {
    id: 'qatar',
    nameAr: 'تقويم قطر',
    subnameAr: 'الفجر ١٨.٠° • العشاء بعد المغرب بـ ٩٠ دقيقة',
    fajrAngle: 18.0,
    ishaIntervalMinutes: 90,
  },
  {
    id: 'turkey',
    nameAr: 'رئاسة الشؤون الدينية التركية (ديانت)',
    subnameAr: 'الفجر ١٨.٠° • العشاء ١٧.٠°',
    fajrAngle: 18.0,
    ishaAngle: 17.0,
  },
  {
    id: 'singapore',
    nameAr: 'مجلس الشؤون الدينية في سنغافورة (وجنوب شرق آسيا)',
    subnameAr: 'الفجر ٢٠.٠° • العشاء ١٨.٠°',
    fajrAngle: 20.0,
    ishaAngle: 18.0,
  },
  {
    id: 'tehran',
    nameAr: 'معهد الجيوفيزياء بجامعة طهران',
    subnameAr: 'الفجر ١٧.٧° • العشاء ١٤.٠° • المغرب ٤.٥°',
    fajrAngle: 17.7,
    ishaAngle: 14.0,
  },
];

const EUROPE_CODES = new Set([
  'GB', 'IE', 'FR', 'DE', 'ES', 'PT', 'IT', 'NL', 'BE', 'LU', 'CH', 'AT',
  'SE', 'NO', 'DK', 'FI', 'IS', 'PL', 'CZ', 'SK', 'HU', 'RO', 'BG', 'GR',
  'HR', 'SI', 'RS', 'BA', 'ME', 'MK', 'AL', 'XK', 'UA', 'BY', 'MD', 'EE',
  'LV', 'LT', 'MT', 'CY', 'MC', 'AD', 'LI', 'SM', 'VA', 'RU',
]);

const NORTH_AMERICA_CODES = new Set(['US', 'CA', 'MX', 'GL', 'BM']);

const COUNTRY_METHOD_MAP: Record<string, CalculationMethodId> = {
  // الخليج والجزيرة
  SA: 'umm_al_qura',
  YE: 'umm_al_qura',
  BH: 'umm_al_qura',
  OM: 'umm_al_qura',
  AE: 'dubai',
  KW: 'kuwait',
  QA: 'qatar',

  // بلاد الشام
  JO: 'jordan_awqaf',
  PS: 'jordan_awqaf',
  SY: 'egyptian',
  LB: 'egyptian',
  IQ: 'egyptian',

  // شمال وشرق أفريقيا
  EG: 'egyptian',
  SD: 'egyptian',
  SS: 'egyptian',
  LY: 'egyptian',
  TN: 'mwl',
  DZ: 'egyptian',
  MA: 'mwl',
  MR: 'mwl',
  SO: 'mwl',
  DJ: 'mwl',
  KM: 'mwl',

  // جنوب ووسط آسيا
  PK: 'karachi',
  IN: 'karachi',
  BD: 'karachi',
  AF: 'karachi',
  NP: 'karachi',
  LK: 'karachi',

  // جنوب شرق آسيا
  SG: 'singapore',
  MY: 'singapore',
  BN: 'singapore',
  ID: 'singapore',
  TH: 'singapore',
  PH: 'singapore',

  // تركيا وإيران
  TR: 'turkey',
  IR: 'tehran',
};

/**
 * اختيار طريقة حساب مواقيت الصلاة الافتراضية الأنسب حسب رمز الدولة ISO-3166 alpha-2
 */
export function getDefaultCalculationMethodForCountry(
  countryCode?: string
): CalculationMethodId {
  const cc = (countryCode || '').trim().toUpperCase();
  if (!cc) return 'mwl';
  if (COUNTRY_METHOD_MAP[cc]) return COUNTRY_METHOD_MAP[cc];
  if (NORTH_AMERICA_CODES.has(cc)) return 'isna';
  if (EUROPE_CODES.has(cc)) return 'mwl';
  return 'mwl';
}

export function getCalculationMethodMeta(
  methodId: CalculationMethodId
): CalculationMethodMeta {
  return CALCULATION_METHODS.find((m) => m.id === methodId) || CALCULATION_METHODS[0];
}

export function getDeviceTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

export function getTimeZoneOffsetLabel(date: Date, timeZone?: string): string {
  const tz = timeZone || getDeviceTimeZone();
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      timeZoneName: 'shortOffset',
    }).formatToParts(date);
    const label = parts.find((p) => p.type === 'timeZoneName')?.value;
    if (label) return label.replace('GMT', 'UTC');
  } catch {
    // ignore
  }
  return tz;
}

export function formatClockInTimeZone(
  date: Date,
  timeZone?: string
): {
  time24: string;
  time12Ar: string;
  timeZone: string;
  offsetLabel: string;
  differsFromDevice: boolean;
} {
  const deviceTz = getDeviceTimeZone();
  const effectiveTz = timeZone || deviceTz;
  const time24 = formatDate24InTimeZone(date, effectiveTz);
  const offsetLabel = getTimeZoneOffsetLabel(date, effectiveTz);
  const deviceOffsetLabel = getTimeZoneOffsetLabel(date, deviceTz);
  const differsFromDevice = Boolean(
    timeZone &&
      effectiveTz !== deviceTz &&
      offsetLabel !== deviceOffsetLabel
  );
  return {
    time24,
    time12Ar: formatTime12HourAr(time24),
    timeZone: effectiveTz,
    offsetLabel,
    differsFromDevice,
  };
}

function buildAdhanParams(
  methodId: CalculationMethodId,
  asrMethod: AsrMethodId
): CalculationParameters {
  let params: CalculationParameters;
  switch (methodId) {
    case 'umm_al_qura':
      params = CalculationMethod.UmmAlQura();
      break;
    case 'jordan_awqaf':
      params = new CalculationParameters('Other', 18.0, 18.0);
      break;
    case 'egyptian':
      params = CalculationMethod.Egyptian();
      break;
    case 'karachi':
      params = CalculationMethod.Karachi();
      break;
    case 'isna':
      params = CalculationMethod.NorthAmerica();
      break;
    case 'dubai':
      params = CalculationMethod.Dubai();
      break;
    case 'kuwait':
      params = CalculationMethod.Kuwait();
      break;
    case 'qatar':
      params = CalculationMethod.Qatar();
      break;
    case 'turkey':
      params = CalculationMethod.Turkey();
      break;
    case 'singapore':
      params = CalculationMethod.Singapore();
      break;
    case 'tehran':
      params = CalculationMethod.Tehran();
      break;
    case 'mwl':
    default:
      params = CalculationMethod.MuslimWorldLeague();
      break;
  }
  params.madhab = asrMethod === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  return params;
}

function formatDate24InTimeZone(date: Date, timeZone?: string): string {
  try {
    if (timeZone) {
      const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone,
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
      }).formatToParts(date);
      const hh = parts.find((p) => p.type === 'hour')?.value || '00';
      const mm = parts.find((p) => p.type === 'minute')?.value || '00';
      return `${hh.padStart(2, '0')}:${mm.padStart(2, '0')}`;
    }
  } catch {
    // fallback to device timezone if invalid IANA id
  }
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

export function getDatePartsInTimeZone(
  date: Date,
  timeZone?: string
): { year: number; month: number; day: number } {
  try {
    if (timeZone) {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).formatToParts(date);
      const year = Number(parts.find((p) => p.type === 'year')?.value);
      const month = Number(parts.find((p) => p.type === 'month')?.value);
      const day = Number(parts.find((p) => p.type === 'day')?.value);
      if (Number.isFinite(year) && Number.isFinite(month) && Number.isFinite(day)) {
        return { year, month, day };
      }
    }
  } catch {
    // fallback to local calendar date
  }
  return {
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate(),
  };
}

export const POPULAR_CITIES: LocationCity[] = [
  // الخليج والجزيرة
  { id: 'makkah', name: 'مكة المكرمة', country: 'السعودية', region: 'الشرق الأوسط', lat: 21.4225, lng: 39.8262, countryCode: 'SA', timezone: 'Asia/Riyadh' },
  { id: 'madinah', name: 'المدينة المنورة', country: 'السعودية', region: 'الشرق الأوسط', lat: 24.4672, lng: 39.6111, countryCode: 'SA', timezone: 'Asia/Riyadh' },
  { id: 'riyadh', name: 'الرياض', country: 'السعودية', region: 'الشرق الأوسط', lat: 24.7136, lng: 46.6753, countryCode: 'SA', timezone: 'Asia/Riyadh' },
  { id: 'jeddah', name: 'جدة', country: 'السعودية', region: 'الشرق الأوسط', lat: 21.5433, lng: 39.1728, countryCode: 'SA', timezone: 'Asia/Riyadh' },
  { id: 'dubai', name: 'دبي', country: 'الإمارات', region: 'الخليج', lat: 25.2048, lng: 55.2708, countryCode: 'AE', timezone: 'Asia/Dubai' },
  { id: 'abudhabi', name: 'أبو ظبي', country: 'الإمارات', region: 'الخليج', lat: 24.4539, lng: 54.3773, countryCode: 'AE', timezone: 'Asia/Dubai' },
  { id: 'kuwait', name: 'الكويت', country: 'الكويت', region: 'الخليج', lat: 29.3759, lng: 47.9774, countryCode: 'KW', timezone: 'Asia/Kuwait' },
  { id: 'doha', name: 'الدوحة', country: 'قطر', region: 'الخليج', lat: 25.2854, lng: 51.531, countryCode: 'QA', timezone: 'Asia/Qatar' },
  { id: 'manama', name: 'المنامة', country: 'البحرين', region: 'الخليج', lat: 26.2285, lng: 50.586, countryCode: 'BH', timezone: 'Asia/Bahrain' },
  { id: 'muscat', name: 'مسقط', country: 'سلطنة عمان', region: 'الخليج', lat: 23.588, lng: 58.3829, countryCode: 'OM', timezone: 'Asia/Muscat' },
  { id: 'sanaa', name: 'صنعاء', country: 'اليمن', region: 'الشرق الأوسط', lat: 15.3694, lng: 44.191, countryCode: 'YE', timezone: 'Asia/Aden' },

  // الشام والعراق
  { id: 'jerusalem', name: 'القدس الشريف', country: 'فلسطين', region: 'بلاد الشام', lat: 31.7683, lng: 35.2137, countryCode: 'PS', timezone: 'Asia/Jerusalem' },
  { id: 'gaza', name: 'غزة العزة', country: 'فلسطين', region: 'بلاد الشام', lat: 31.5017, lng: 34.4668, countryCode: 'PS', timezone: 'Asia/Gaza' },
  { id: 'amman', name: 'عمّان', country: 'الأردن', region: 'بلاد الشام', lat: 31.9454, lng: 35.9284, countryCode: 'JO', timezone: 'Asia/Amman' },
  { id: 'damascus', name: 'دمشق', country: 'سوريا', region: 'بلاد الشام', lat: 33.5138, lng: 36.2765, countryCode: 'SY', timezone: 'Asia/Damascus' },
  { id: 'beirut', name: 'بيروت', country: 'لبنان', region: 'بلاد الشام', lat: 33.8938, lng: 35.5018, countryCode: 'LB', timezone: 'Asia/Beirut' },
  { id: 'baghdad', name: 'بغداد', country: 'العراق', region: 'الشرق الأوسط', lat: 33.3152, lng: 44.3661, countryCode: 'IQ', timezone: 'Asia/Baghdad' },
  { id: 'erbil', name: 'أربيل', country: 'العراق', region: 'الشرق الأوسط', lat: 36.1901, lng: 43.993, countryCode: 'IQ', timezone: 'Asia/Baghdad' },

  // شمال أفريقيا
  { id: 'cairo', name: 'القاهرة', country: 'مصر', region: 'شمال أفريقيا', lat: 30.0444, lng: 31.2357, countryCode: 'EG', timezone: 'Africa/Cairo' },
  { id: 'alexandria', name: 'الإسكندرية', country: 'مصر', region: 'شمال أفريقيا', lat: 31.2001, lng: 29.9187, countryCode: 'EG', timezone: 'Africa/Cairo' },
  { id: 'tripoli', name: 'طرابلس', country: 'ليبيا', region: 'شمال أفريقيا', lat: 32.8872, lng: 13.1913, countryCode: 'LY', timezone: 'Africa/Tripoli' },
  { id: 'tunis', name: 'تونس', country: 'تونس', region: 'المغرب العربي', lat: 36.8065, lng: 10.1815, countryCode: 'TN', timezone: 'Africa/Tunis' },
  { id: 'algiers', name: 'الجزائر', country: 'الجزائر', region: 'المغرب العربي', lat: 36.7538, lng: 3.0588, countryCode: 'DZ', timezone: 'Africa/Algiers' },
  { id: 'rabat', name: 'الرباط', country: 'المغرب', region: 'المغرب العربي', lat: 34.0209, lng: -6.8416, countryCode: 'MA', timezone: 'Africa/Casablanca' },
  { id: 'casablanca', name: 'الدار البيضاء', country: 'المغرب', region: 'المغرب العربي', lat: 33.5731, lng: -7.5898, countryCode: 'MA', timezone: 'Africa/Casablanca' },
  { id: 'khartoum', name: 'الخرطوم', country: 'السودان', region: 'أفريقيا', lat: 15.5007, lng: 32.5599, countryCode: 'SD', timezone: 'Africa/Khartoum' },

  // تركيا وأوروبا وأمريكا وآسيا
  { id: 'istanbul', name: 'إسطنبول', country: 'تركيا', region: 'أوروبا/آسيا', lat: 41.0082, lng: 28.9784, countryCode: 'TR', timezone: 'Europe/Istanbul' },
  { id: 'london', name: 'لندن', country: 'بريطانيا', region: 'أوروبا', lat: 51.5074, lng: -0.1278, countryCode: 'GB', timezone: 'Europe/London' },
  { id: 'paris', name: 'باريس', country: 'فرنسا', region: 'أوروبا', lat: 48.8566, lng: 2.3522, countryCode: 'FR', timezone: 'Europe/Paris' },
  { id: 'berlin', name: 'برلين', country: 'ألمانيا', region: 'أوروبا', lat: 52.52, lng: 13.405, countryCode: 'DE', timezone: 'Europe/Berlin' },
  { id: 'newyork', name: 'نيويورك', country: 'أمريكا', region: 'أمريكا الشمالية', lat: 40.7128, lng: -74.006, countryCode: 'US', timezone: 'America/New_York' },
  { id: 'toronto', name: 'تورونتو', country: 'كندا', region: 'أمريكا الشمالية', lat: 43.6532, lng: -79.3832, countryCode: 'CA', timezone: 'America/Toronto' },
  { id: 'kualalumpur', name: 'كوالالمبور', country: 'ماليزيا', region: 'جنوب شرق آسيا', lat: 3.139, lng: 101.6869, countryCode: 'MY', timezone: 'Asia/Kuala_Lumpur' },
  { id: 'jakarta', name: 'جاكرتا', country: 'إندونيسيا', region: 'جنوب شرق آسيا', lat: -6.2088, lng: 106.8456, countryCode: 'ID', timezone: 'Asia/Jakarta' },
];

export interface AdhanVoice {
  id: string;
  name: string;
  subname: string;
  audioUrl: string;
}

export const ADHAN_VOICES: AdhanVoice[] = [
  {
    id: 'ali-mulla',
    name: 'الشيخ علي بن أحمد ملا',
    subname: 'أذان الحرم المكي الشريف',
    audioUrl: 'https://cdn.islamic.network/audio/adhan/regular/ali-mulla.mp3',
  },
  {
    id: 'mustafa-ismail',
    name: 'الشيخ مصطفى إسماعيل',
    subname: 'أذان مصر التاريخي الخاشع',
    audioUrl: 'https://cdn.islamic.network/audio/adhan/regular/mustafa-ismail.mp3',
  },
];

export interface PrayerCalculationOptions {
  methodId?: CalculationMethodId;
  countryCode?: string;
  asrMethodId?: AsrMethodId;
  timeZone?: string;
  hijriOffsetDays?: number;
}

/**
 * حساب مواقيت الصلاة فلكياً محلياً باستخدام مكتبة Adhan JS المفتوحة
 * مع احترام المنطقة الزمنية IANA للمدينة المختارة أو الأقرب
 */
export function calculatePrayerTimes(
  lat: number,
  lng: number,
  date: Date = new Date(),
  options?: PrayerCalculationOptions
): {
  prayers: PrayerTimeItem[];
  nextPrayer: PrayerTimeItem;
  remainingSeconds: number;
  methodIdUsed: CalculationMethodId;
} {
  const methodId =
    options?.methodId || getDefaultCalculationMethodForCountry(options?.countryCode);
  const asrMethod = options?.asrMethodId || 'standard';
  const timeZone = options?.timeZone;

  const coords = new Coordinates(lat, lng);
  const params = buildAdhanParams(methodId, asrMethod);
  const { year, month, day } = getDatePartsInTimeZone(date, timeZone);

  // نمرّر تاريخ المدينة المختارة باستخدام المنشئ المحلي عند الظهر لأن Adhan JS يقرأ getFullYear/getMonth/getDate محلياً
  const calcDate = new Date(year, month - 1, day, 12, 0, 0);
  const pt = new AdhanPrayerTimes(coords, calcDate, params);

  const rawPrayers = [
    { id: 'fajr', nameAr: 'الفجر', nameEn: 'Fajr', time: pt.fajr },
    { id: 'sunrise', nameAr: 'الشروق', nameEn: 'Sunrise', time: pt.sunrise },
    { id: 'dhuhr', nameAr: 'الظهر', nameEn: 'Dhuhr', time: pt.dhuhr },
    { id: 'asr', nameAr: 'العصر', nameEn: 'Asr', time: pt.asr },
    { id: 'maghrib', nameAr: 'المغرب', nameEn: 'Maghrib', time: pt.maghrib },
    { id: 'isha', nameAr: 'العشاء', nameEn: 'Isha', time: pt.isha },
  ];

  const nowMs = date.getTime();
  let nextIndex = -1;
  let minDiff = Infinity;

  for (let i = 0; i < rawPrayers.length; i++) {
    const diff = rawPrayers[i].time.getTime() - nowMs;
    if (diff > 0 && diff < minDiff) {
      minDiff = diff;
      nextIndex = i;
    }
  }

  let tomorrowFajrOverride: PrayerTimeItem | null = null;
  if (nextIndex === -1) {
    const tomorrowCalcDate = new Date(year, month - 1, day + 1, 12, 0, 0);
    const ptTomorrow = new AdhanPrayerTimes(coords, tomorrowCalcDate, params);
    minDiff = Math.max(0, ptTomorrow.fajr.getTime() - nowMs);
    nextIndex = 0;
    tomorrowFajrOverride = {
      id: 'fajr',
      nameAr: 'الفجر',
      nameEn: 'Fajr',
      timeStr: formatDate24InTimeZone(ptTomorrow.fajr, timeZone),
      timestamp: ptTomorrow.fajr.getTime(),
      isNext: true,
      isPast: false,
    };
  }

  const prayers: PrayerTimeItem[] = rawPrayers.map((p, idx) => ({
    id: p.id,
    nameAr: p.nameAr,
    nameEn: p.nameEn,
    timeStr: formatDate24InTimeZone(p.time, timeZone),
    timestamp: p.time.getTime(),
    isNext: idx === nextIndex,
    isPast: p.time.getTime() < nowMs,
  }));

  return {
    prayers,
    nextPrayer: tomorrowFajrOverride || prayers[nextIndex],
    remainingSeconds: Math.max(0, Math.floor(minDiff / 1000)),
    methodIdUsed: methodId,
  };
}

/**
 * حساب زاوية القبلة الدقيقة محلياً بمكتبة Adhan JS ومسافة الكعبة المشرفة بمعادلة Haversine
 */
export function calculateQibla(
  lat: number,
  lng: number
): {
  bearingDegrees: number;
  distanceKm: number;
  directionLabel: string;
} {
  const kaabaLat = 21.422487;
  const kaabaLng = 39.826206;

  const qiblaDeg = ((AdhanQibla(new Coordinates(lat, lng)) % 360) + 360) % 360;

  // Haversine distance
  const R = 6371;
  const lat1 = (lat * Math.PI) / 180;
  const lat2 = (kaabaLat * Math.PI) / 180;
  const deltaLat = lat2 - lat1;
  const deltaLng = ((kaabaLng - lng) * Math.PI) / 180;
  const a =
    Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLng / 2) * Math.sin(deltaLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distanceKm = Math.round(R * c);

  let directionLabel = 'شمال';
  if (qiblaDeg >= 22.5 && qiblaDeg < 67.5) directionLabel = 'شمال شرق';
  else if (qiblaDeg >= 67.5 && qiblaDeg < 112.5) directionLabel = 'شرق';
  else if (qiblaDeg >= 112.5 && qiblaDeg < 157.5) directionLabel = 'جنوب شرق';
  else if (qiblaDeg >= 157.5 && qiblaDeg < 202.5) directionLabel = 'جنوب';
  else if (qiblaDeg >= 202.5 && qiblaDeg < 247.5) directionLabel = 'جنوب غرب';
  else if (qiblaDeg >= 247.5 && qiblaDeg < 292.5) directionLabel = 'غرب';
  else if (qiblaDeg >= 292.5 && qiblaDeg < 337.5) directionLabel = 'شمال غرب';

  return {
    bearingDegrees: Math.round(qiblaDeg),
    distanceKm,
    directionLabel,
  };
}

export function formatRemainingTime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function formatTime12HourAr(time24: string): string {
  const parts = time24.split(':');
  if (parts.length < 2) return time24;
  const rawHour = parseInt(parts[0], 10);
  const rawMin = parseInt(parts[1], 10);
  if (isNaN(rawHour) || isNaN(rawMin)) return time24;

  const period = rawHour >= 12 ? 'م' : 'ص';
  const hour12 = rawHour % 12 === 0 ? 12 : rawHour % 12;
  return `${String(hour12).padStart(2, '0')}:${String(rawMin).padStart(2, '0')} ${period}`;
}

export function formatRemainingArabic(seconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const secs = safeSeconds % 60;

  if (hours > 0 && minutes > 0) {
    return `${hours} ساعة و ${minutes} دقيقة`;
  }
  if (hours > 0) {
    return `${hours} ساعة`;
  }
  if (minutes > 0) {
    return `${minutes} دقيقة و ${secs} ثانية`;
  }
  return `${secs} ثانية`;
}

export interface IslamicNightTimes {
  nightStartStr: string;
  firstThirdEndStr: string;
  midnightStr: string;
  lastThirdStartStr: string;
  nightEndStr: string;
  nightDurationLabel: string;
}

/**
 * حساب أقسام الليل الشرعي باستخدام SunnahTimes من مكتبة Adhan JS وبمنطقة المدينة الزمنية IANA
 */
export function calculateNightTimes(
  lat: number,
  lng: number,
  date: Date = new Date(),
  options?: PrayerCalculationOptions
): IslamicNightTimes {
  const methodId =
    options?.methodId || getDefaultCalculationMethodForCountry(options?.countryCode);
  const asrMethod = options?.asrMethodId || 'standard';
  const timeZone = options?.timeZone;

  const coords = new Coordinates(lat, lng);
  const params = buildAdhanParams(methodId, asrMethod);
  const { year, month, day } = getDatePartsInTimeZone(date, timeZone);

  const calcDate = new Date(year, month - 1, day, 12, 0, 0);
  const ptToday = new AdhanPrayerTimes(coords, calcDate, params);
  const sunnah = new SunnahTimes(ptToday);

  const tomorrowCalcDate = new Date(year, month - 1, day + 1, 12, 0, 0);
  const ptTomorrow = new AdhanPrayerTimes(coords, tomorrowCalcDate, params);

  const maghribTs = ptToday.maghrib.getTime();
  let fajrTs = ptTomorrow.fajr.getTime();
  if (fajrTs <= maghribTs) fajrTs += 24 * 3600 * 1000;

  const nightDurationMs = fajrTs - maghribTs;
  const firstThirdEnd = new Date(maghribTs + nightDurationMs / 3);
  const totalMins = Math.round(nightDurationMs / 60000);
  const durHours = Math.floor(totalMins / 60);
  const durMins = totalMins % 60;

  return {
    nightStartStr: formatTime12HourAr(formatDate24InTimeZone(ptToday.maghrib, timeZone)),
    firstThirdEndStr: formatTime12HourAr(formatDate24InTimeZone(firstThirdEnd, timeZone)),
    midnightStr: formatTime12HourAr(formatDate24InTimeZone(sunnah.middleOfTheNight, timeZone)),
    lastThirdStartStr: formatTime12HourAr(
      formatDate24InTimeZone(sunnah.lastThirdOfTheNight, timeZone)
    ),
    nightEndStr: formatTime12HourAr(formatDate24InTimeZone(new Date(fajrTs), timeZone)),
    nightDurationLabel: `${durHours} ساعة و ${durMins} دقيقة`,
  };
}

const ARABIC_WEEKDAYS = [
  'يوم الأحد',
  'يوم الاثنين',
  'يوم الثلاثاء',
  'يوم الأربعاء',
  'يوم الخميس',
  'يوم الجمعة',
  'يوم السبت',
];

const ARABIC_GREGORIAN_MONTHS = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
];

function toLatinDigits(str: string): string {
  return str
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
}

export interface ArabicFormattedDates {
  dayName: string;
  hijriDate: string;
  gregorianDate: string;
}

export function formatArabicDates(
  date: Date = new Date(),
  hijriOffsetDays: number = 0,
  timeZone?: string
): ArabicFormattedDates {
  const { year: gYear, month: gMonthNum, day: gDay } = getDatePartsInTimeZone(date, timeZone);
  const weekdayDate = new Date(Date.UTC(gYear, gMonthNum - 1, gDay, 12, 0, 0));
  const dayName = ARABIC_WEEKDAYS[weekdayDate.getUTCDay()] || 'اليوم';
  const gMonth = ARABIC_GREGORIAN_MONTHS[gMonthNum - 1] || '';
  const gregorianDate = `${gDay} ${gMonth} ${gYear}م`;

  const hijriAdjusted = new Date(date);
  if (hijriOffsetDays !== 0) {
    hijriAdjusted.setDate(hijriAdjusted.getDate() + hijriOffsetDays);
  }

  let hijriDate = '';
  const calendarLocales = [
    'ar-SA-u-ca-islamic-umalqura-nu-latn',
    'ar-SA-u-ca-islamic-nu-latn',
    'ar-SA-u-ca-islamic',
  ];

  for (const locale of calendarLocales) {
    try {
      const parts = new Intl.DateTimeFormat(locale, {
        ...(timeZone ? { timeZone } : {}),
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).formatToParts(hijriAdjusted);

      const hDay = toLatinDigits(parts.find((p) => p.type === 'day')?.value || '').trim();
      const hMonth = (parts.find((p) => p.type === 'month')?.value || '').trim();
      const hYear = toLatinDigits(parts.find((p) => p.type === 'year')?.value || '').replace(
        /[^\d]/g,
        ''
      );

      if (hDay && hMonth && hYear) {
        hijriDate = `${hDay} ${hMonth} ${hYear}هـ`;
        break;
      }
    } catch {
      // try next fallback locale
    }
  }

  if (!hijriDate) {
    hijriDate = gregorianDate;
  }

  return {
    dayName,
    hijriDate,
    gregorianDate,
  };
}
