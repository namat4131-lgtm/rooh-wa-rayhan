import { PrayerTimeItem } from '../types/quran';

export interface LocationCity {
  id: string;
  name: string;
  country: string;
  region: string;
  lat: number;
  lng: number;
}

export type CalculationMethodId = 'umm_al_qura' | 'mwl' | 'egyptian' | 'karachi' | 'isna';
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
    ishaIntervalMinutes: 90
  },
  {
    id: 'mwl',
    nameAr: 'رابطة العالم الإسلامي (MWL)',
    subnameAr: 'الفجر ١٨.٠° • العشاء ١٧.٠°',
    fajrAngle: 18.0,
    ishaAngle: 17.0
  },
  {
    id: 'egyptian',
    nameAr: 'الهيئة المصرية العامة للمساحة',
    subnameAr: 'الفجر ١٩.٥° • العشاء ١٧.٥°',
    fajrAngle: 19.5,
    ishaAngle: 17.5
  },
  {
    id: 'karachi',
    nameAr: 'جامعة العلوم الإسلامية بكراتشي',
    subnameAr: 'الفجر ١٨.٠° • العشاء ١٨.٠°',
    fajrAngle: 18.0,
    ishaAngle: 18.0
  },
  {
    id: 'isna',
    nameAr: 'الجمعية الإسلامية لأمريكا الشمالية (ISNA)',
    subnameAr: 'الفجر ١٥.٠° • العشاء ١٥.٠°',
    fajrAngle: 15.0,
    ishaAngle: 15.0
  }
];

export const POPULAR_CITIES: LocationCity[] = [
  // الخليج والجزيرة
  { id: 'makkah', name: 'مكة المكرمة', country: 'السعودية', region: 'الشرق الأوسط', lat: 21.4225, lng: 39.8262 },
  { id: 'madinah', name: 'المدينة المنورة', country: 'السعودية', region: 'الشرق الأوسط', lat: 24.4672, lng: 39.6111 },
  { id: 'riyadh', name: 'الرياض', country: 'السعودية', region: 'الشرق الأوسط', lat: 24.7136, lng: 46.6753 },
  { id: 'jeddah', name: 'جدة', country: 'السعودية', region: 'الشرق الأوسط', lat: 21.5433, lng: 39.1728 },
  { id: 'dubai', name: 'دبي', country: 'الإمارات', region: 'الخليج', lat: 25.2048, lng: 55.2708 },
  { id: 'abudhabi', name: 'أبو ظبي', country: 'الإمارات', region: 'الخليج', lat: 24.4539, lng: 54.3773 },
  { id: 'kuwait', name: 'الكويت', country: 'الكويت', region: 'الخليج', lat: 29.3759, lng: 47.9774 },
  { id: 'doha', name: 'الدوحة', country: 'قطر', region: 'الخليج', lat: 25.2854, lng: 51.5310 },
  { id: 'manama', name: 'المنامة', country: 'البحرين', region: 'الخليج', lat: 26.2285, lng: 50.5860 },
  { id: 'muscat', name: 'مسقط', country: 'سلطنة عمان', region: 'الخليج', lat: 23.5880, lng: 58.3829 },
  { id: 'sanaa', name: 'صنعاء', country: 'اليمن', region: 'الشرق الأوسط', lat: 15.3694, lng: 44.1910 },

  // الشام والعراق
  { id: 'jerusalem', name: 'القدس الشريف', country: 'فلسطين', region: 'بلاد الشام', lat: 31.7683, lng: 35.2137 },
  { id: 'gaza', name: 'غزة العزة', country: 'فلسطين', region: 'بلاد الشام', lat: 31.5017, lng: 34.4668 },
  { id: 'amman', name: 'عمّان', country: 'الأردن', region: 'بلاد الشام', lat: 31.9454, lng: 35.9284 },
  { id: 'damascus', name: 'دمشق', country: 'سوريا', region: 'بلاد الشام', lat: 33.5138, lng: 36.2765 },
  { id: 'beirut', name: 'بيروت', country: 'لبنان', region: 'بلاد الشام', lat: 33.8938, lng: 35.5018 },
  { id: 'baghdad', name: 'بغداد', country: 'العراق', region: 'الشرق الأوسط', lat: 33.3152, lng: 44.3661 },
  { id: 'erbil', name: 'أربيل', country: 'العراق', region: 'الشرق الأوسط', lat: 36.1901, lng: 43.9930 },

  // شمال أفريقيا
  { id: 'cairo', name: 'القاهرة', country: 'مصر', region: 'شمال أفريقيا', lat: 30.0444, lng: 31.2357 },
  { id: 'alexandria', name: 'الإسكندرية', country: 'مصر', region: 'شمال أفريقيا', lat: 31.2001, lng: 29.9187 },
  { id: 'tripoli', name: 'طرابلس', country: 'ليبيا', region: 'شمال أفريقيا', lat: 32.8872, lng: 13.1913 },
  { id: 'tunis', name: 'تونس', country: 'تونس', region: 'المغرب العربي', lat: 36.8065, lng: 10.1815 },
  { id: 'algiers', name: 'الجزائر', country: 'الجزائر', region: 'المغرب العربي', lat: 36.7538, lng: 3.0588 },
  { id: 'rabat', name: 'الرباط', country: 'المغرب', region: 'المغرب العربي', lat: 34.0209, lng: -6.8416 },
  { id: 'casablanca', name: 'الدار البيضاء', country: 'المغرب', region: 'المغرب العربي', lat: 33.5731, lng: -7.5898 },
  { id: 'khartoum', name: 'الخرطوم', country: 'السودان', region: 'أفريقيا', lat: 15.5007, lng: 32.5599 },

  // تركيا وأوروبا وأمريكا وآسيا
  { id: 'istanbul', name: 'إسطنبول', country: 'تركيا', region: 'أوروبا/آسيا', lat: 41.0082, lng: 28.9784 },
  { id: 'london', name: 'لندن', country: 'بريطانيا', region: 'أوروبا', lat: 51.5074, lng: -0.1278 },
  { id: 'paris', name: 'باريس', country: 'فرنسا', region: 'أوروبا', lat: 48.8566, lng: 2.3522 },
  { id: 'berlin', name: 'برلين', country: 'ألمانيا', region: 'أوروبا', lat: 52.5200, lng: 13.4050 },
  { id: 'newyork', name: 'نيويورك', country: 'أمريكا', region: 'أمريكا الشمالية', lat: 40.7128, lng: -74.0060 },
  { id: 'toronto', name: 'تورونتو', country: 'كندا', region: 'أمريكا الشمالية', lat: 43.6532, lng: -79.3832 },
  { id: 'kualalumpur', name: 'كوالالمبور', country: 'ماليزيا', region: 'جنوب شرق آسيا', lat: 3.1390, lng: 101.6869 },
  { id: 'jakarta', name: 'جاكرتا', country: 'إندونيسيا', region: 'جنوب شرق آسيا', lat: -6.2088, lng: 106.8456 }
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
    audioUrl: 'https://cdn.islamic.network/audio/adhan/regular/ali-mulla.mp3'
  },
  {
    id: 'mustafa-ismail',
    name: 'الشيخ مصطفى إسماعيل',
    subname: 'أذان مصر التاريخي الخاشع',
    audioUrl: 'https://cdn.islamic.network/audio/adhan/regular/mustafa-ismail.mp3'
  }
];

export interface PrayerCalculationOptions {
  methodId?: CalculationMethodId;
  asrMethodId?: AsrMethodId;
  hijriOffsetDays?: number;
}

/**
 * حساب مواقيت الصلاة فلكياً بدقة عالية مع دعم المذاهب وطرق الحساب الخمس المعتمدة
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
} {
  const methodId = options?.methodId || 'umm_al_qura';
  const asrMethod = options?.asrMethodId || 'standard';
  const method = CALCULATION_METHODS.find(m => m.id === methodId) || CALCULATION_METHODS[0];

  const d = new Date(date);
  const year = d.getFullYear();
  const month = d.getMonth() + 1;
  const day = d.getDate();

  // Julian Date calculation
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  const jd =
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045;

  const D = jd - 2451545.0; // days since J2000.0
  const g = (357.529 + 0.98560028 * D) % 360;
  const q = (280.459 + 0.98564736 * D) % 360;
  const L = (q + 1.915 * Math.sin((g * Math.PI) / 180) + 0.02 * Math.sin((2 * g * Math.PI) / 180)) % 360;

  const e = 23.439 - 0.00000036 * D;
  const decRad = Math.asin(Math.sin((e * Math.PI) / 180) * Math.sin((L * Math.PI) / 180));
  const RA = (Math.atan2(Math.cos((e * Math.PI) / 180) * Math.sin((L * Math.PI) / 180), Math.cos((L * Math.PI) / 180)) * 180) / Math.PI;

  const eqt = (q / 15 - (RA < 0 ? RA + 360 : RA) / 15) * 60; // Equation of time in minutes
  const timezone = -date.getTimezoneOffset() / 60;
  const noonMinutes = 12 * 60 + timezone * 60 - (lng * 4) - eqt;

  const latRad = (lat * Math.PI) / 180;

  const hourAngle = (angle: number): number => {
    const angleRad = (angle * Math.PI) / 180;
    const cosHA = (Math.sin(angleRad) - Math.sin(latRad) * Math.sin(decRad)) / (Math.cos(latRad) * Math.cos(decRad));
    if (cosHA > 1) return 0; // Midnight sun or polarity
    if (cosHA < -1) return 180;
    return (Math.acos(cosHA) * 180) / Math.PI / 15 * 60; // in minutes
  };

  // Fajr based on selected calculation method angle
  const fajrHA = hourAngle(-method.fajrAngle);
  // Sunrise: sun at -0.833 deg
  const sunriseHA = hourAngle(-0.833);
  const sunsetHA = sunriseHA;

  // Asr: standard = 1 shadow, hanafi = 2 shadow
  const shadowMultiplier = asrMethod === 'hanafi' ? 2 : 1;
  const asrAlt = (Math.atan(1 / (shadowMultiplier + Math.tan(Math.abs(latRad - decRad)))) * 180) / Math.PI;
  const asrHA = hourAngle(asrAlt);

  // Isha
  let ishaHA: number;
  if (method.ishaIntervalMinutes !== undefined) {
    ishaHA = sunsetHA + method.ishaIntervalMinutes;
  } else {
    ishaHA = hourAngle(-(method.ishaAngle || 17.5));
  }

  const fajrMin = noonMinutes - fajrHA;
  const sunriseMin = noonMinutes - sunriseHA;
  const dhuhrMin = noonMinutes;
  const asrMin = noonMinutes + asrHA;
  const maghribMin = noonMinutes + sunsetHA;
  const ishaMin = method.ishaIntervalMinutes ? noonMinutes + sunsetHA + method.ishaIntervalMinutes : noonMinutes + ishaHA;

  const toTimeString = (totalMinutes: number): string => {
    let mins = Math.round(totalMinutes);
    if (mins < 0) mins += 1440;
    mins = mins % 1440;
    const h = Math.floor(mins / 60);
    const min = mins % 60;
    return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
  };

  const toTimestamp = (totalMinutes: number): number => {
    const target = new Date(d);
    let mins = Math.round(totalMinutes);
    if (mins < 0) mins += 1440;
    mins = mins % 1440;
    target.setHours(Math.floor(mins / 60), mins % 60, 0, 0);
    return target.getTime();
  };

  const rawPrayers = [
    { id: 'fajr', nameAr: 'الفجر', nameEn: 'Fajr', min: fajrMin },
    { id: 'sunrise', nameAr: 'الشروق', nameEn: 'Sunrise', min: sunriseMin },
    { id: 'dhuhr', nameAr: 'الظهر', nameEn: 'Dhuhr', min: dhuhrMin },
    { id: 'asr', nameAr: 'العصر', nameEn: 'Asr', min: asrMin },
    { id: 'maghrib', nameAr: 'المغرب', nameEn: 'Maghrib', min: maghribMin },
    { id: 'isha', nameAr: 'العشاء', nameEn: 'Isha', min: ishaMin }
  ];

  const now = date.getTime();
  let nextIndex = 0;
  let minDiff = Infinity;

  for (let i = 0; i < rawPrayers.length; i++) {
    const ts = toTimestamp(rawPrayers[i].min);
    const diff = ts - now;
    if (diff > 0 && diff < minDiff) {
      minDiff = diff;
      nextIndex = i;
    }
  }

  if (minDiff === Infinity) {
    const tomorrowFajrTS = toTimestamp(rawPrayers[0].min) + 24 * 3600 * 1000;
    minDiff = tomorrowFajrTS - now;
    nextIndex = 0;
  }

  const prayers: PrayerTimeItem[] = rawPrayers.map((p, idx) => {
    const ts = toTimestamp(p.min);
    return {
      id: p.id,
      nameAr: p.nameAr,
      nameEn: p.nameEn,
      timeStr: toTimeString(p.min),
      timestamp: ts,
      isNext: idx === nextIndex,
      isPast: ts < now
    };
  });

  return {
    prayers,
    nextPrayer: prayers[nextIndex],
    remainingSeconds: Math.max(0, Math.floor(minDiff / 1000))
  };
}

/**
 * حساب زاوية القبلة الدقيقة من أي موقع على الكرة الأرضية نحو الكعبة المشرفة في مكة
 * الكعبة المشرفة: 21.422487° N, 39.826206° E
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

  const lat1 = (lat * Math.PI) / 180;
  const lat2 = (kaabaLat * Math.PI) / 180;
  const deltaLng = ((kaabaLng - lng) * Math.PI) / 180;

  const y = Math.sin(deltaLng);
  const x = Math.cos(lat1) * Math.tan(lat2) - Math.sin(lat1) * Math.cos(deltaLng);

  let qiblaRad = Math.atan2(y, x);
  let qiblaDeg = (qiblaRad * 180) / Math.PI;
  qiblaDeg = (qiblaDeg + 360) % 360;

  // Haversine distance
  const R = 6371; // Earth radius in km
  const deltaLat = lat2 - lat1;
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
    directionLabel
  };
}

export function formatRemainingTime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/**
 * تحويل وقت 24 ساعة (مثل "05:21" أو "14:38") إلى صيغة 12 ساعة عربية واضحة ("05:21 ص" / "02:38 م")
 */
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

/**
 * تنسيق الوقت المتبقي للأذان بعبارة عربية واضحة (مثل: "6 ساعة و 41 دقيقة")
 */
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
  nightStartStr: string;      // بداية الليل (المغرب)
  firstThirdEndStr: string;   // نهاية الثلث الأول
  midnightStr: string;        // منتصف الليل الشرعي
  lastThirdStartStr: string;  // بداية الثلث الأخير
  nightEndStr: string;        // نهاية الليل (الفجر)
  nightDurationLabel: string; // مدة الليل الكلية
}

function formatDateTo12HourAr(d: Date): string {
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return formatTime12HourAr(`${hh}:${mm}`);
}

/**
 * حساب أقسام الليل الشرعي (بداية الليل من المغرب إلى الفجر التالي: الثلث الأول، منتصف الليل الشرعي، الثلث الأخير)
 */
export function calculateNightTimes(
  lat: number,
  lng: number,
  date: Date = new Date(),
  options?: PrayerCalculationOptions
): IslamicNightTimes {
  const todayCalc = calculatePrayerTimes(lat, lng, date, options);
  const tomorrowDate = new Date(date);
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const tomorrowCalc = calculatePrayerTimes(lat, lng, tomorrowDate, options);

  const maghribItem = todayCalc.prayers.find((p) => p.id === 'maghrib');
  const fajrTomorrowItem = tomorrowCalc.prayers.find((p) => p.id === 'fajr');

  const maghribTs = maghribItem ? maghribItem.timestamp : date.getTime();
  let fajrTs = fajrTomorrowItem
    ? fajrTomorrowItem.timestamp
    : maghribTs + 11 * 3600 * 1000;

  if (fajrTs <= maghribTs) {
    fajrTs += 24 * 3600 * 1000;
  }

  const nightDurationMs = fajrTs - maghribTs;
  const firstThirdEnd = new Date(maghribTs + nightDurationMs / 3);
  const midnight = new Date(maghribTs + nightDurationMs / 2);
  const lastThirdStart = new Date(maghribTs + (nightDurationMs * 2) / 3);

  const totalMins = Math.round(nightDurationMs / 60000);
  const durHours = Math.floor(totalMins / 60);
  const durMins = totalMins % 60;

  return {
    nightStartStr: formatDateTo12HourAr(new Date(maghribTs)),
    firstThirdEndStr: formatDateTo12HourAr(firstThirdEnd),
    midnightStr: formatDateTo12HourAr(midnight),
    lastThirdStartStr: formatDateTo12HourAr(lastThirdStart),
    nightEndStr: formatDateTo12HourAr(new Date(fajrTs)),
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

/**
 * تنسيق اليوم والتاريخ الهجري والميلادي بصيغة عربية واضحة
 * مثال: يوم الجمعة | 2 رجب 1448هـ | 11 ديسمبر 2026م
 */
export function formatArabicDates(
  date: Date = new Date(),
  hijriOffsetDays: number = 0
): ArabicFormattedDates {
  const dayName = ARABIC_WEEKDAYS[date.getDay()] || 'اليوم';
  const gDay = date.getDate();
  const gMonth = ARABIC_GREGORIAN_MONTHS[date.getMonth()] || '';
  const gYear = date.getFullYear();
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
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).formatToParts(hijriAdjusted);

      const hDay = toLatinDigits(parts.find((p) => p.type === 'day')?.value || '').trim();
      const hMonth = (parts.find((p) => p.type === 'month')?.value || '').trim();
      const hYear = toLatinDigits(parts.find((p) => p.type === 'year')?.value || '').replace(/[^\d]/g, '');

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

