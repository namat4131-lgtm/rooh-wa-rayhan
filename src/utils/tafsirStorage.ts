import { PageTafsirItem } from '../types/quran';

let fullTafsirCache: Record<number, PageTafsirItem[]> | null = null;
let loadingPromise: Promise<Record<number, PageTafsirItem[]>> | null = null;

export async function getPageTafsir(pageNumber: number): Promise<PageTafsirItem[]> {
  if (fullTafsirCache && fullTafsirCache[pageNumber]) {
    return fullTafsirCache[pageNumber];
  }

  // 1. محاولة جلب من الملف المحلي الكامل
  try {
    if (!loadingPromise) {
      loadingPromise = fetch('/data/tafsir-by-page.json')
        .then((res) => {
          if (!res.ok) throw new Error('Failed to fetch tafsir');
          return res.json();
        })
        .then((data) => {
          fullTafsirCache = data;
          return data;
        });
    }

    const allData = await loadingPromise;
    if (allData && allData[pageNumber]) {
      return allData[pageNumber];
    }
  } catch (err) {
    console.warn('Local tafsir load error:', err);
  }

  // 2. احتياطي عبر API المباشر إن كان متصلاً
  try {
    const res = await fetch(`https://api.alquran.cloud/v1/page/${pageNumber}/ar.muyassar`);
    if (res.ok) {
      const data = await res.json();
      if (data && data.data && data.data.ayahs) {
        return data.data.ayahs.map((a: any) => ({
          surahNumber: a.surah ? a.surah.number : 1,
          surahName: a.surah ? a.surah.name : '',
          ayahNumber: a.numberInSurah || a.number,
          ayahText: a.text,
          tafsir: a.text
        }));
      }
    }
  } catch {}

  return [];
}
