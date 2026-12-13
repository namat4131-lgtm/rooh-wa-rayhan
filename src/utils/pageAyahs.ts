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
