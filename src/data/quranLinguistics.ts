/**
 * Quran Linguistics & Licensed Tafsir Adapter
 * يرتبط مباشرةً بمكتبة التفسير المرخّصة في مستودع روح وريحان المستقل (تحميلاً عند الطلب فقط).
 * لا يحتوي أي بيانات تفسير مضمّنة داخل حزمة التطبيق، ولا يتصل بـ api.quran.com أو alquran.cloud أو spa5k.
 * تفسير القرطبي معلّق حقوقياً ولا يُعرض نصه ولا يُجلب ولا يُخزَّن.
 */

import {
  LICENSED_TAFSIR_CATALOG,
  MUYASSAR_ATTRIBUTION,
  TAFSIR_CENTER_ATTRIBUTION,
  NO_ASBAB_TEXT,
  QURTUBI_SUSPENDED_NOTICE,
  fetchLicensedAyahContent,
  fetchLicensedPageTafsir,
  getCachedMuyassarAyahSync,
  getCachedSurahTafsirAyahSync,
  loadSurahTafsirData,
  loadAsbabAll,
  normalizeTafsirDisplayText,
  type SurahTafsirSlug,
} from '../services/licensedTafsirService';

export {
  MUYASSAR_ATTRIBUTION,
  TAFSIR_CENTER_ATTRIBUTION,
  NO_ASBAB_TEXT,
  QURTUBI_SUSPENDED_NOTICE,
};

export type LinguisticOptionId =
  | 'muyassar'
  | 'saddi'
  | 'ibnkathir'
  | 'tabari'
  | 'baghawi'
  | 'irab'
  | 'maani'
  | 'asbab';

export type ClassicalTafsirType = 'muyassar' | 'saddi' | 'ibnkathir' | 'tabari' | 'baghawi';

export interface LinguisticOption {
  id: LinguisticOptionId;
  title: string;
  category: 'words' | 'tafsir' | 'origins' | 'syntax';
  author: string;
  sourceBook: string;
  attribution: string;
  description: string;
  buttonLabel: 'عرض' | 'قراءة';
}

const OPTION_ID_MAP: Record<string, LinguisticOptionId> = {
  muyassar: 'muyassar',
  saadi: 'saddi',
  ibnkathir: 'ibnkathir',
  tabari: 'tabari',
  baghawi: 'baghawi',
  irab: 'irab',
  words: 'maani',
  asbab: 'asbab',
};

const CATEGORY_MAP: Record<LinguisticOptionId, LinguisticOption['category']> = {
  muyassar: 'tafsir',
  saddi: 'tafsir',
  ibnkathir: 'tafsir',
  tabari: 'tafsir',
  baghawi: 'tafsir',
  irab: 'syntax',
  maani: 'words',
  asbab: 'origins',
};

export const LINGUISTIC_OPTIONS: LinguisticOption[] = LICENSED_TAFSIR_CATALOG.map((item) => {
  const id = OPTION_ID_MAP[item.id];
  return {
    id,
    title: item.title,
    category: CATEGORY_MAP[id],
    author: item.author,
    sourceBook: item.attribution,
    attribution: item.attribution,
    description: item.description,
    buttonLabel: id === 'asbab' || id === 'irab' ? 'عرض' : 'قراءة',
  };
});

export interface IrabResult {
  summary: string;
  wordsAnalysis: string;
  sentencesGrammar: string;
}

/**
 * Strip Arabic Tashkeel / Diacritics cleanly while preserving pure Arabic letters
 */
export function stripArabicTashkeel(text: string): string {
  if (!text) return '';
  return text
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E8\u06EA-\u06ED\u08F0-\u08FF]/g, '')
    .replace(/\u0671/g, 'ا')
    .replace(/\u0640/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function cleanHtmlText(raw: string): string {
  return normalizeTafsirDisplayText(raw);
}

function toSlug(type: ClassicalTafsirType): 'muyassar' | SurahTafsirSlug {
  return type === 'saddi' ? 'saadi' : type;
}

export function getCachedTafsirSync(
  type: ClassicalTafsirType,
  surahNumber: number,
  ayahNumberInSurah: number
): string | null {
  if (type === 'muyassar') {
    return getCachedMuyassarAyahSync(surahNumber, ayahNumberInSurah);
  }
  return getCachedSurahTafsirAyahSync(toSlug(type) as SurahTafsirSlug, surahNumber, ayahNumberInSurah);
}

export function getCachedWordMeaningsSync(
  surahNumber: number,
  ayahNumberInSurah: number,
  _ayahText?: string,
  _surahName?: string
): string | null {
  return getCachedSurahTafsirAyahSync('words', surahNumber, ayahNumberInSurah);
}

export async function preloadPageTafsir(
  type: ClassicalTafsirType,
  pageNumber: number
): Promise<void> {
  if (type === 'muyassar') {
    await fetchLicensedPageTafsir(pageNumber).catch(() => {});
  }
}

export async function fetchClassicalTafsir(
  type: ClassicalTafsirType,
  surahNumber: number,
  ayahNumberInSurah: number,
  _globalAyahNumber?: number,
  pageNumber?: number
): Promise<string> {
  return fetchLicensedAyahContent(toSlug(type), surahNumber, ayahNumberInSurah, pageNumber);
}

export async function fetchWordMeanings(
  surahNumber: number,
  ayahNumberInSurah: number,
  _globalAyahNumber?: number,
  _ayahText?: string,
  _surahName?: string,
  _pageNumber?: number
): Promise<string> {
  return fetchLicensedAyahContent('words', surahNumber, ayahNumberInSurah);
}

export async function fetchAsbabAlNuzul(
  surahNumber: number,
  ayahNumberInSurah: number
): Promise<string> {
  await loadAsbabAll();
  return fetchLicensedAyahContent('asbab', surahNumber, ayahNumberInSurah);
}

export async function fetchAyahIrab(
  surahNumber: number,
  ayahNumberInSurah: number
): Promise<string> {
  await loadSurahTafsirData('irab', surahNumber);
  return fetchLicensedAyahContent('irab', surahNumber, ayahNumberInSurah);
}

/**
 * Legacy synchronous helper kept only for type compatibility — returns honest guidance
 * since real licensed data is loaded on demand via fetchAsbabAlNuzul / fetchAyahIrab.
 */
export function getAsbabAlNuzul(
  _surahNumber: number,
  _ayahNumberInSurah: number,
  _surahName?: string
): string {
  return NO_ASBAB_TEXT;
}

export function getAyahIrab(
  _surahNumber: number,
  _ayahNumberInSurah: number,
  _ayahText?: string,
  _surahName?: string
): IrabResult {
  return {
    summary: '',
    wordsAnalysis: '',
    sentencesGrammar: '',
  };
}
