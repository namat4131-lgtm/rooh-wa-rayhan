/**
 * مزوّد أحادي موحّد لقراءة وتخزين بيانات القرآن الكريم (quran.json)
 * يضمن عدم تحميل الملف أو تحليله في الذاكرة أكثر من مرة واحدة في كامل التطبيق
 */

import { QuranSurah } from '../types/quran';

let quranLoadPromise: Promise<QuranSurah[]> | null = null;
let quranMemoryCache: QuranSurah[] | null = null;

/**
 * جلب بيانات القرآن الكريم كاملة (114 سورة، 6236 آية)
 * عبر نمط Singleton Promise Cache الموحد
 */
export function getUnifiedQuranData(): Promise<QuranSurah[]> {
  if (quranMemoryCache) {
    return Promise.resolve(quranMemoryCache);
  }

  if (!quranLoadPromise) {
    quranLoadPromise = fetch('/data/quran.json')
      .then((res) => {
        if (!res.ok) {
          throw new Error('فشل قراءة ملف بيانات المصحف الشريف (quran.json)');
        }
        return res.json() as Promise<QuranSurah[]>;
      })
      .then((data) => {
        quranMemoryCache = data;
        return data;
      })
      .catch((err) => {
        // إعادة تهيئة الوعد للسماح بإعادة المحاولة عند حدوث خطأ شبكة
        quranLoadPromise = null;
        console.error('[QuranDataProvider] خطأ في تحميل بيانات القرآن:', err);
        return [];
      });
  }

  return quranLoadPromise;
}

/**
 * فحص ما إذا كانت بيانات القرآن محملة مسبقاً في الذاكرة
 */
export function isQuranDataLoaded(): boolean {
  return quranMemoryCache !== null && quranMemoryCache.length > 0;
}

/**
 * قراءة البيانات المتوفرة في الكاش فورياً دون انتظار غير متزامن
 */
export function getQuranDataSync(): QuranSurah[] | null {
  return quranMemoryCache;
}
