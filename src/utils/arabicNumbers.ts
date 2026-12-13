import { HIZB_QUARTERS, HizbQuarterEntry } from '../data/hizb-quarters';

/**
 * تحويل الأرقام الإنجليزية إلى الأرقام المشرقية المستخدمة في المصاحف الشريفة
 */
export function toArabicDigits(num: number | string): string {
  const digits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(num).replace(/[0-9]/g, (w) => digits[+w]);
}

/**
 * تحويل الأرقام العربية المشرقية والفارسية إلى أرقام غربية قياسية للبحث والانتقال المباشر للصفحات
 */
export function toWesternDigits(value: string): string {
  return value
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

const JUZ_NAMES = [
  'الجُزْءُ الأَوَّلُ',
  'الجُزْءُ الثَّانِي',
  'الجُزْءُ الثَّالِثُ',
  'الجُزْءُ الرَّابِعُ',
  'الجُزْءُ الخَامِسُ',
  'الجُزْءُ السَّادِسُ',
  'الجُزْءُ السَّابِعُ',
  'الجُزْءُ الثَّامِنُ',
  'الجُزْءُ التَّاسِعُ',
  'الجُزْءُ العَاشِرُ',
  'الجُزْءُ الحَادِي عَشَرَ',
  'الجُزْءُ الثَّانِي عَشَرَ',
  'الجُزْءُ الثَّالِثَ عَشَرَ',
  'الجُزْءُ الرَّابِعَ عَشَرَ',
  'الجُزْءُ الخَامِسَ عَشَرَ',
  'الجُزْءُ السَّادِسَ عَشَرَ',
  'الجُزْءُ السَّابِعَ عَشَرَ',
  'الجُزْءُ الثَّامِنَ عَشَرَ',
  'الجُزْءُ التَّاسِعَ عَشَرَ',
  'الجُزْءُ العِشْرُونَ',
  'الجُزْءُ الحَادِي وَالعِشْرُونَ',
  'الجُزْءُ الثَّانِي وَالعِشْرُونَ',
  'الجُزْءُ الثَّالِثُ وَالعِشْرُونَ',
  'الجُزْءُ الرَّابِعُ وَالعِشْرُونَ',
  'الجُزْءُ الخَامِسُ وَالعِشْرُونَ',
  'الجُزْءُ السَّادِسُ وَالعِشْرُونَ',
  'الجُزْءُ السَّابِعُ وَالعِشْرُونَ',
  'الجُزْءُ الثَّامِنُ وَالعِشْرُونَ',
  'الجُزْءُ التَّاسِعُ وَالعِشْرُونَ',
  'الجُزْءُ الثَّلَاثُونَ'
];

const CLEAN_JUZ_NAMES = [
  'الجزء الأول',
  'الجزء الثاني',
  'الجزء الثالث',
  'الجزء الرابع',
  'الجزء الخامس',
  'الجزء السادس',
  'الجزء السابع',
  'الجزء الثامن',
  'الجزء التاسع',
  'الجزء العاشر',
  'الجزء الحادي عشر',
  'الجزء الثاني عشر',
  'الجزء الثالث عشر',
  'الجزء الرابع عشر',
  'الجزء الخامس عشر',
  'الجزء السادس عشر',
  'الجزء السابع عشر',
  'الجزء الثامن عشر',
  'الجزء التاسع عشر',
  'الجزء العشرون',
  'الجزء الحادي والعشرون',
  'الجزء الثاني والعشرون',
  'الجزء الثالث والعشرون',
  'الجزء الرابع والعشرون',
  'الجزء الخامس والعشرون',
  'الجزء السادس والعشرون',
  'الجزء السابع والعشرون',
  'الجزء الثامن والعشرون',
  'الجزء التاسع والعشرون',
  'الجزء الثلاثون'
];

export function getJuzName(juz: number): string {
  if (juz >= 1 && juz <= 30) {
    return JUZ_NAMES[juz - 1];
  }
  return `الجزء ${toArabicDigits(juz)}`;
}

export function getCleanJuzName(juz: number): string {
  if (juz >= 1 && juz <= 30) {
    return CLEAN_JUZ_NAMES[juz - 1];
  }
  return `الجزء ${juz}`;
}

export function stripArabicDiacritics(text: string): string {
  return text
    .replace(/\u0627\u0653/g, 'آ')
    .replace(/\u0671/g, 'ا')
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .trim();
}

export interface PageHizbInfo {
  hizb: number;
  quarter: 1 | 2 | 3 | 4;
  quarterFraction: '1/4' | '1/2' | '3/4' | null;
  quarterArabicLabel: string;
  startsOnThisPage: boolean;
  pageQuarters: HizbQuarterEntry[];
}

export function getQuarterArabicLabel(quarter: 1 | 2 | 3 | 4, hizb: number): string {
  if (quarter === 1) return `الحزب ${toArabicDigits(hizb)}`;
  if (quarter === 2) return `ربع الحزب ${toArabicDigits(hizb)}`;
  if (quarter === 3) return `نصف الحزب ${toArabicDigits(hizb)}`;
  return `ثلاثة أرباع الحزب ${toArabicDigits(hizb)}`;
}

export function getPageHizbInfo(page: number): PageHizbInfo {
  const clamped = Math.max(1, Math.min(604, page));
  let matched = HIZB_QUARTERS[0];
  const pageQuarters: HizbQuarterEntry[] = [];

  for (let i = 0; i < HIZB_QUARTERS.length; i++) {
    const entry = HIZB_QUARTERS[i];
    if (entry.page <= clamped) {
      matched = entry;
      if (entry.page === clamped) {
        pageQuarters.push(entry);
      }
    } else {
      break;
    }
  }

  const quarterFraction =
    matched.quarter === 2
      ? '1/4'
      : matched.quarter === 3
      ? '1/2'
      : matched.quarter === 4
      ? '3/4'
      : null;

  return {
    hizb: matched.hizb,
    quarter: matched.quarter,
    quarterFraction,
    quarterArabicLabel: getQuarterArabicLabel(matched.quarter, matched.hizb),
    startsOnThisPage: pageQuarters.length > 0,
    pageQuarters,
  };
}

