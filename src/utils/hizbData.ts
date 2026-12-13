import { toArabicDigits } from './arabicNumbers';
import { HIZB_QUARTERS, HizbQuarterEntry } from '../data/hizb-quarters';

export interface PageHizbInfo {
  juz: number;
  hizb: number;
  quarter: 1 | 2 | 3 | 4;
  quarterLabel: string;
  fullLabel: string;
  entry: HizbQuarterEntry;
}

export function getQuarterTitle(quarter: 1 | 2 | 3 | 4, hizb: number): string {
  const h = toArabicDigits(hizb);
  switch (quarter) {
    case 1:
      return `الحزب ${h}`;
    case 2:
      return `ربع الحزب ${h}`;
    case 3:
      return `نصف الحزب ${h}`;
    case 4:
      return `ثلاثة أرباع الحزب ${h}`;
  }
}

export function getQuarterShortLabel(quarter: 1 | 2 | 3 | 4): string {
  switch (quarter) {
    case 1:
      return 'بداية الحزب';
    case 2:
      return 'ربع الحزب';
    case 3:
      return 'نصف الحزب';
    case 4:
      return 'ثلاثة أرباع الحزب';
  }
}

/**
 * استخراج بيانات الجزء والحزب وربع الحزب الدقيقة لأي صفحة في مصحف المدينة (1..604)
 */
export function getHizbInfoForPage(page: number): PageHizbInfo {
  const clamped = Math.max(1, Math.min(604, page));
  let matched = HIZB_QUARTERS[0];
  for (let i = 0; i < HIZB_QUARTERS.length; i++) {
    if (HIZB_QUARTERS[i].page <= clamped) {
      matched = HIZB_QUARTERS[i];
    } else {
      break;
    }
  }
  const fullLabel = getQuarterTitle(matched.quarter, matched.hizb);
  return {
    juz: matched.juz,
    hizb: matched.hizb,
    quarter: matched.quarter,
    quarterLabel: getQuarterShortLabel(matched.quarter),
    fullLabel,
    entry: matched,
  };
}

/**
 * جلب علامة الحزب أو الربع لصفحة معينة (متوافق مع المكونات الحالية)
 */
export function getHizbQuarter(page: number, _juz?: number): string {
  return getHizbInfoForPage(page).fullLabel;
}

/**
 * جلب جميع أرباع حزب معين (4 أرباع)
 */
export function getQuartersForHizb(hizbNumber: number): HizbQuarterEntry[] {
  return HIZB_QUARTERS.filter((q) => q.hizb === hizbNumber);
}

/**
 * جلب جميع الأرباع داخل جزء معين (حزبان = 8 أرباع)
 */
export function getQuartersForJuz(juzNumber: number): HizbQuarterEntry[] {
  return HIZB_QUARTERS.filter((q) => q.juz === juzNumber);
}
