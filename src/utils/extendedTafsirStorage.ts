/**
 * واجهة موحّدة لمكتبة التفسير المرخّصة (السعدي، ابن كثير، الطبري، البغوي، الإعراب، معاني الكلمات، أسباب النزول، الميسر).
 * تفسير القرطبي معلّق حقوقياً ولا يُعرض نصه ولا يُجلب ولا يُخزَّن.
 */

import {
  LicensedTafsirKey,
  LICENSED_TAFSIR_CATALOG,
  MUYASSAR_ATTRIBUTION,
  TAFSIR_CENTER_ATTRIBUTION,
  NO_ASBAB_TEXT,
  QURTUBI_SUSPENDED_NOTICE,
  fetchLicensedAyahContent,
  getTafsirAttribution,
} from '../services/licensedTafsirService';

export {
  MUYASSAR_ATTRIBUTION,
  TAFSIR_CENTER_ATTRIBUTION,
  NO_ASBAB_TEXT,
  QURTUBI_SUSPENDED_NOTICE,
  getTafsirAttribution,
};

export type TafsirSource =
  | 'muyassar'
  | 'saadi'
  | 'ibnkathir'
  | 'tabari'
  | 'baghawi'
  | 'asbab_nuzul'
  | 'irab'
  | 'words';

export interface TafsirSourceInfo {
  id: TafsirSource;
  title: string;
  author: string;
  century: string;
  description: string;
  attribution: string;
  badgeColor: string;
}

const CENTURY_BY_ID: Record<TafsirSource, string> = {
  muyassar: 'مجمع الملك فهد',
  saadi: 'القرن 14 هـ',
  ibnkathir: 'القرن 8 هـ',
  tabari: 'القرن 4 هـ',
  baghawi: 'القرن 6 هـ',
  irab: 'علم النحو والبيان',
  words: 'معاني المفردات',
  asbab_nuzul: '201 آية في 50 سورة',
};

const BADGE_BY_ID: Record<TafsirSource, string> = {
  muyassar: 'bg-emerald-700 text-white',
  saadi: 'bg-emerald-600 text-white',
  ibnkathir: 'bg-amber-600 text-white',
  tabari: 'bg-teal-700 text-white',
  baghawi: 'bg-blue-700 text-white',
  irab: 'bg-indigo-700 text-white',
  words: 'bg-emerald-800 text-white',
  asbab_nuzul: 'bg-rose-700 text-white',
};

export const TAFSIR_SOURCES: TafsirSourceInfo[] = LICENSED_TAFSIR_CATALOG.map((item) => {
  const mappedId: TafsirSource = item.id === 'asbab' ? 'asbab_nuzul' : item.id;
  return {
    id: mappedId,
    title: item.title,
    author: item.author,
    century: CENTURY_BY_ID[mappedId],
    description: item.description,
    attribution: item.attribution,
    badgeColor: BADGE_BY_ID[mappedId],
  };
});

function mapToLicensedKey(source: TafsirSource): LicensedTafsirKey {
  if (source === 'asbab_nuzul') return 'asbab';
  return source;
}

/**
 * جلب نص التفسير أو أسباب النزول أو الإعراب أو معاني الكلمات لآية معينة من المستودع المرخص فقط.
 */
export async function getAyahTafsirContent(
  surahNumber: number,
  ayahNumber: number,
  source: TafsirSource,
  _unusedFallback?: string,
  pageNumber?: number
): Promise<string> {
  return fetchLicensedAyahContent(
    mapToLicensedKey(source),
    surahNumber,
    ayahNumber,
    pageNumber
  );
}
