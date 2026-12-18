export interface PageAyah {
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  text: string;
  juz: number;
  page: number;
}

import { getUnifiedQuranData } from './quranDataProvider';

// فهرس سريع في الذاكرة (O(1)) لصفحات المصحف الـ 604 لمنع إعادة البحث في 6236 آية عند كل تقليب صفحة
let pageAyahsIndex: Map<number, PageAyah[]> | null = null;

function buildPageIndex(quran: any[]): Map<number, PageAyah[]> {
  if (pageAyahsIndex) return pageAyahsIndex;
  const map = new Map<number, PageAyah[]>();
  for (const surah of quran) {
    if (!surah.ayahs) continue;
    for (const a of surah.ayahs) {
      const p = Number(a.page);
      let list = map.get(p);
      if (!list) {
        list = [];
        map.set(p, list);
      }
      list.push({
        surahNumber: surah.number,
        surahName: surah.name,
        ayahNumber: a.number,
        text: a.text,
        juz: a.juz,
        page: p,
      });
    }
  }
  pageAyahsIndex = map;
  return map;
}

/**
 * تحميل سور وآيات القرآن الكريم من المزوّد الموحد
 */
export async function getQuranData(): Promise<any[]> {
  const data = await getUnifiedQuranData();
  buildPageIndex(data);
  return data;
}

/**
 * جلب متزامن فوري (0ms) لآيات الصفحة إذا كان الفهرس مبنياً في الذاكرة
 */
export function getAyahsForPageSync(pageNumber: number): PageAyah[] | null {
  if (!pageAyahsIndex) return null;
  return pageAyahsIndex.get(pageNumber) || [];
}

/**
 * جلب جميع آيات صفحة معينة بالترتيب بسرعة O(1)
 */
export async function getAyahsForPage(pageNumber: number): Promise<PageAyah[]> {
  if (pageAyahsIndex) {
    return pageAyahsIndex.get(pageNumber) || [];
  }
  const quran = await getQuranData();
  const map = buildPageIndex(quran);
  return map.get(pageNumber) || [];
}

export interface LocalSurahAyahItem {
  globalNumber: number;
  surahNumber: number;
  surahName: string;
  englishName: string;
  ayahNumber: number;
  text: string;
  juz: number;
  page: number;
  hizbQuarter?: number;
}

let surahAyahsIndex: Map<number, LocalSurahAyahItem[]> | null = null;
let richPageAyahsIndex: Map<number, LocalSurahAyahItem[]> | null = null;

function buildExtendedIndexes(quran: any[]): {
  sMap: Map<number, LocalSurahAyahItem[]>;
  pMap: Map<number, LocalSurahAyahItem[]>;
} {
  if (surahAyahsIndex && richPageAyahsIndex) {
    return { sMap: surahAyahsIndex, pMap: richPageAyahsIndex };
  }
  const sMap = new Map<number, LocalSurahAyahItem[]>();
  const pMap = new Map<number, LocalSurahAyahItem[]>();
  let globalIdx = 0;

  for (const surah of quran) {
    if (!surah.ayahs) continue;
    const sNum = Number(surah.number);
    const sName = String(surah.name || '');
    const sEn = String(surah.englishName || '');
    const sList: LocalSurahAyahItem[] = [];

    for (const a of surah.ayahs) {
      globalIdx += 1;
      const p = Number(a.page) || 1;
      const item: LocalSurahAyahItem = {
        globalNumber: globalIdx,
        surahNumber: sNum,
        surahName: sName,
        englishName: sEn,
        ayahNumber: Number(a.numberInSurah ?? a.number) || sList.length + 1,
        text: String(a.text || ''),
        juz: Number(a.juz) || 1,
        page: p,
        hizbQuarter: typeof a.hizbQuarter === 'number' ? a.hizbQuarter : undefined,
      };
      sList.push(item);

      let pList = pMap.get(p);
      if (!pList) {
        pList = [];
        pMap.set(p, pList);
      }
      pList.push(item);
    }

    sMap.set(sNum, sList);
  }

  surahAyahsIndex = sMap;
  richPageAyahsIndex = pMap;
  return { sMap, pMap };
}

/**
 * جلب جميع آيات سورة محددة محلياً من /public/data/quran.json
 */
export async function getSurahAyahsLocal(surahNumber: number): Promise<LocalSurahAyahItem[]> {
  if (surahAyahsIndex) {
    return surahAyahsIndex.get(surahNumber) || [];
  }
  const quran = await getQuranData();
  const { sMap } = buildExtendedIndexes(quran);
  return sMap.get(surahNumber) || [];
}

/**
 * جلب آيات صفحة معينة بكامل بياناتها المحلية من /public/data/quran.json
 */
export async function getLocalMushafPageAyahs(pageNumber: number): Promise<LocalSurahAyahItem[]> {
  if (richPageAyahsIndex) {
    return richPageAyahsIndex.get(pageNumber) || [];
  }
  const quran = await getQuranData();
  const { pMap } = buildExtendedIndexes(quran);
  return pMap.get(pageNumber) || [];
}

