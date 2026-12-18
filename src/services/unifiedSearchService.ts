/**
 * محرك البحث الإسلامي الموحد (Unified Islamic Search Service)
 * يدعم:
 * 1. التطبيع المحافظ الافتراضي (Conservative Normalization)
 * 2. التطبيع المرن التقريبي الاختياري (Flexible Normalization)
 * 3. المعالجة المجزأة بميزانية زمنية (8-12ms) وآلية التخلي Yielding
 * 4. إلغاء الاستعلامات القديمة المتأخرة عبر Active Query Sequence ID
 * 5. كاش ذاكرة LRU لآخر 25 استعلاماً
 * 6. مخرجات نمطية صارمة متوافقة مع Strongly Typed Navigation
 */

import { SearchDomain, UnifiedSearchResultItem } from '../types/searchNavigation';
import { getUnifiedQuranData } from '../utils/quranDataProvider';
import { getCachedMuyassarPagesSync } from './licensedTafsirService';
import { searchDownloadedHadithBooks } from './licensedHadithService';
import { QURAN_LEXICON_DATABASE } from '../utils/quranLexicon';
import { AZKAR_DATA } from '../data/azkar';
import { SEERAH_DATA } from '../data/seerah';

/**
 * 1. التطبيع المحافظ الافتراضي (Conservative Normalization)
 * - يزيل التشكيل وعلامات الضبط القرآني
 * - يزيل التطويل (الكشيدة)
 * - يوحد أشكال الألف فقط ([إأآٱ] -> ا)
 * - يحفظ التاء المربوطة (ة) ولا يحولها إلى هاء
 * - يحفظ الألف المقصورة (ى) ولا يحولها إلى ياء
 * - يحفظ الهمزات المتنوعة دون دمج
 */
export function normalizeArabicConservative(text: string): string {
  if (!text) return '';
  return text
    // إزالة التشكيل القرآني وعلامات الوقف والتجويد
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    // إزالة التطويل (الكشيدة)
    .replace(/\u0640/g, '')
    // توحيد الألفات فقط
    .replace(/[إأآٱ]/g, 'ا')
    // تنظيف المسافات الزائدة
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * 2. التطبيع المرن التقريبي (Flexible Normalization)
 * يُفعل فقط عند طلب المستخدم الصريح للمطابقة التقريبية
 */
export function normalizeArabicFlexible(text: string): string {
  if (!text) return '';
  return normalizeArabicConservative(text)
    // تقريب التاء المربوطة إلى الهاء
    .replace(/ة/g, 'ه')
    // تقريب الألف المقصورة إلى الياء
    .replace(/ى/g, 'ي')
    // تقريب الهمزات المركبة
    .replace(/[ؤئ]/g, 'ء');
}

/**
 * آلية التخلي عن المعالج الرئيسي (Yielding)
 * تسمح للواجهة بالاستجابة للأحداث والرسم بين دفعات المعالجة
 */
function yieldToMainThread(): Promise<void> {
  if (typeof window !== 'undefined' && 'scheduler' in window && 'yield' in (window as any).scheduler) {
    return (window as any).scheduler.yield();
  }
  return new Promise((resolve) => setTimeout(resolve, 0));
}

// ذاكرة تخزين مؤقتة LRU لآخر 25 استعلاماً
interface CacheEntry {
  readonly results: UnifiedSearchResultItem[];
  readonly timestamp: number;
}
const searchLruCache = new Map<string, CacheEntry>();
const MAX_CACHE_ENTRIES = 25;

// معرّف تسلسلي تصاعدي للتحكم في إلغاء الاستعلامات المتأخرة
let currentSequenceId = 0;

// البحث في التفسير الميسر المحمّل في الذاكرة فقط (دون تحميل تلقائي أو ملف محلي مضمّن)
async function getTafsirPages(): Promise<Record<string, any[]>> {
  return getCachedMuyassarPagesSync() || {};
}

export interface SearchOptions {
  domain?: SearchDomain | 'all';
  allowFlexible?: boolean;
  maxResults?: number;
}

/**
 * دالة البحث الإسلامي الموحد الرئيسية
 */
export async function searchUnifiedIslamicContent(
  query: string,
  options: SearchOptions = {}
): Promise<{ results: UnifiedSearchResultItem[]; executionTimeMs: number; isCancelled: boolean }> {
  const startTime = performance.now();
  const trimmed = query.trim();

  if (!trimmed || trimmed.length < 2) {
    return { results: [], executionTimeMs: 0, isCancelled: false };
  }

  const activeDomain = options.domain || 'all';
  const allowFlexible = !!options.allowFlexible;
  const maxResults = options.maxResults || 40;

  const cacheKey = `${trimmed}::${activeDomain}::${allowFlexible}::${maxResults}`;
  if (searchLruCache.has(cacheKey)) {
    const cached = searchLruCache.get(cacheKey)!;
    return {
      results: cached.results,
      executionTimeMs: Math.round((performance.now() - startTime) * 100) / 100,
      isCancelled: false
    };
  }

  // زيادة معرف التسلسل للاستعلام الجديد
  const thisQuerySequenceId = ++currentSequenceId;

  const normConservativeQuery = normalizeArabicConservative(trimmed);
  const normFlexibleQuery = allowFlexible ? normalizeArabicFlexible(trimmed) : '';

  const conservativeResults: UnifiedSearchResultItem[] = [];
  const flexibleResults: UnifiedSearchResultItem[] = [];

  // ميزانية زمنية للدفعة: 10 ملي ثانية كحد أقصى
  const CHUNK_BUDGET_MS = 10;
  let chunkStartTime = performance.now();

  // 1. البحث في القرآن الكريم
  if (activeDomain === 'all' || activeDomain === 'quran') {
    const surahs = await getUnifiedQuranData();
    if (thisQuerySequenceId !== currentSequenceId) {
      return { results: [], executionTimeMs: 0, isCancelled: true };
    }

    for (const surah of surahs) {
      if (!surah.ayahs) continue;

      for (const ayah of surah.ayahs) {
        // فحص ميزانية الوقت والتخلي عن المعالج
        if (performance.now() - chunkStartTime > CHUNK_BUDGET_MS) {
          await yieldToMainThread();
          chunkStartTime = performance.now();
          if (thisQuerySequenceId !== currentSequenceId) {
            return { results: [], executionTimeMs: 0, isCancelled: true };
          }
        }

        const normAyahConservative = normalizeArabicConservative(ayah.text);

        if (normAyahConservative.includes(normConservativeQuery)) {
          conservativeResults.push({
            id: `quran_${surah.number}_${ayah.number}`,
            domain: 'quran',
            title: `سورة ${surah.name} • الآية ${ayah.number}`,
            subtitle: `الصفحة ${ayah.page} • الجزء ${ayah.juz}`,
            snippet: ayah.text,
            matchType: 'conservative',
            badgeText: 'القرآن الكريم',
            navigationPayload: {
              domain: 'quran',
              querySnapshot: trimmed,
              pageNumber: ayah.page,
              surahNumber: surah.number,
              ayahNumber: ayah.number,
              highlightAyahId: `ayah_${surah.number}_${ayah.number}`
            }
          });
        } else if (allowFlexible && normFlexibleQuery) {
          const normAyahFlexible = normalizeArabicFlexible(ayah.text);
          if (normAyahFlexible.includes(normFlexibleQuery)) {
            flexibleResults.push({
              id: `quran_${surah.number}_${ayah.number}_flex`,
              domain: 'quran',
              title: `سورة ${surah.name} • الآية ${ayah.number}`,
              subtitle: `الصفحة ${ayah.page} • الجزء ${ayah.juz} (مطابقة تقريبية)`,
              snippet: ayah.text,
              matchType: 'flexible',
              badgeText: 'القرآن الكريم • مرن',
              navigationPayload: {
                domain: 'quran',
                querySnapshot: trimmed,
                pageNumber: ayah.page,
                surahNumber: surah.number,
                ayahNumber: ayah.number,
                highlightAyahId: `ayah_${surah.number}_${ayah.number}`
              }
            });
          }
        }

        if (conservativeResults.length >= maxResults) break;
      }
      if (conservativeResults.length >= maxResults) break;
    }
  }

  // 2. البحث في التفسير الميسر
  if ((activeDomain === 'all' || activeDomain === 'tafsir') && conservativeResults.length < maxResults) {
    const tafsirPages = await getTafsirPages();
    if (thisQuerySequenceId !== currentSequenceId) {
      return { results: [], executionTimeMs: 0, isCancelled: true };
    }

    for (const [pageKey, pageItems] of Object.entries(tafsirPages)) {
      const pageNum = parseInt(pageKey, 10);
      if (!Array.isArray(pageItems)) continue;

      for (const item of pageItems) {
        if (!item.tafsir) continue;

        if (performance.now() - chunkStartTime > CHUNK_BUDGET_MS) {
          await yieldToMainThread();
          chunkStartTime = performance.now();
          if (thisQuerySequenceId !== currentSequenceId) {
            return { results: [], executionTimeMs: 0, isCancelled: true };
          }
        }

        const normTafsirConservative = normalizeArabicConservative(item.tafsir);
        if (normTafsirConservative.includes(normConservativeQuery)) {
          conservativeResults.push({
            id: `tafsir_${item.surahNumber}_${item.ayahNumber}`,
            domain: 'tafsir',
            title: `تفسير سورة ${item.surahName || item.surahNumber} • الآية ${item.ayahNumber}`,
            subtitle: `التفسير الميسر • صفحة ${pageNum}`,
            snippet: item.tafsir,
            matchType: 'conservative',
            badgeText: 'التفسير الميسر',
            navigationPayload: {
              domain: 'tafsir',
              querySnapshot: trimmed,
              pageNumber: pageNum,
              surahNumber: item.surahNumber,
              ayahNumber: item.ayahNumber,
              tafsirId: 'muyassar'
            }
          });
        } else if (allowFlexible && normFlexibleQuery) {
          const normTafsirFlexible = normalizeArabicFlexible(item.tafsir);
          if (normTafsirFlexible.includes(normFlexibleQuery)) {
            flexibleResults.push({
              id: `tafsir_${item.surahNumber}_${item.ayahNumber}_flex`,
              domain: 'tafsir',
              title: `تفسير سورة ${item.surahName || item.surahNumber} • الآية ${item.ayahNumber}`,
              subtitle: `التفسير الميسر • صفحة ${pageNum} (مطابقة تقريبية)`,
              snippet: item.tafsir,
              matchType: 'flexible',
              badgeText: 'تفسير • مرن',
              navigationPayload: {
                domain: 'tafsir',
                querySnapshot: trimmed,
                pageNumber: pageNum,
                surahNumber: item.surahNumber,
                ayahNumber: item.ayahNumber,
                tafsirId: 'muyassar'
              }
            });
          }
        }

        if (conservativeResults.length >= maxResults) break;
      }
      if (conservativeResults.length >= maxResults) break;
    }
  }

  // 3. البحث في حزم متون الحديث المرخّصة المنزَّلة على جهاز المستخدم فقط
  if ((activeDomain === 'all' || activeDomain === 'hadith') && conservativeResults.length < maxResults) {
    try {
      const { results: hadithHits } = await searchDownloadedHadithBooks(trimmed, Math.max(10, maxResults - conservativeResults.length));
      for (const h of hadithHits) {
        conservativeResults.push({
          id: `hadith_${h.bookId}_${h.hadithNumber}`,
          domain: 'hadith',
          title: `${h.bookTitleAr} • حديث رقم ${h.hadithNumber} (ترقيم المصدر)`,
          subtitle: `${h.licenseLabel} • متون مرخّصة بلا أبواب ولا درجات`,
          snippet: h.matn || h.text,
          matchType: 'conservative',
          badgeText: h.shortTitleAr,
          navigationPayload: {
            domain: 'hadith',
            querySnapshot: trimmed,
            compoundId: `hadith:${h.bookId}:${h.hadithNumber}`,
            bookNameAr: h.bookTitleAr,
            hadithNumber: h.hadithNumber
          }
        });
      }
    } catch {
      // ignore offline cache errors in unified search
    }
  }

  // 4. البحث في غريب القرآن ومعجم المفردات (56 مفردة موثقة)
  if ((activeDomain === 'all' || activeDomain === 'lexicon') && conservativeResults.length < maxResults) {
    for (const entry of Object.values(QURAN_LEXICON_DATABASE)) {
      const searchTarget = `${entry.word} ${entry.cleanWord} ${entry.root} ${entry.meaning} ${entry.explanation || ''}`;
      const normLexicon = normalizeArabicConservative(searchTarget);

      if (normLexicon.includes(normConservativeQuery)) {
        conservativeResults.push({
          id: `lexicon_${entry.word}`,
          domain: 'lexicon',
          title: `مفردة: ${entry.word} (جذر: ${entry.root})`,
          subtitle: `غريب القرآن • ${entry.partOfSpeech}`,
          snippet: `${entry.meaning} — ${entry.explanation || ''}`,
          matchType: 'conservative',
          badgeText: 'معجم القرآن',
          navigationPayload: {
            domain: 'lexicon',
            querySnapshot: trimmed,
            root: entry.root,
            word: entry.word
          }
        });
      } else if (allowFlexible && normFlexibleQuery) {
        const normLexiconFlex = normalizeArabicFlexible(searchTarget);
        if (normLexiconFlex.includes(normFlexibleQuery)) {
          flexibleResults.push({
            id: `lexicon_${entry.word}_flex`,
            domain: 'lexicon',
            title: `مفردة: ${entry.word} (جذر: ${entry.root})`,
            subtitle: `غريب القرآن • مطابقة تقريبية`,
            snippet: `${entry.meaning} — ${entry.explanation || ''}`,
            matchType: 'flexible',
            badgeText: 'معجم • مرن',
            navigationPayload: {
              domain: 'lexicon',
              querySnapshot: trimmed,
              root: entry.root,
              word: entry.word
            }
          });
        }
      }
    }
  }

  // 5. البحث في الأذكار والأدعية (24 ذكراً في 5 أبواب)
  if ((activeDomain === 'all' || activeDomain === 'azkar') && conservativeResults.length < maxResults) {
    for (const z of AZKAR_DATA) {
      const searchTarget = `${z.category} ${z.text} ${z.fadl || ''}`;
      const normAzkar = normalizeArabicConservative(searchTarget);

      if (normAzkar.includes(normConservativeQuery)) {
        conservativeResults.push({
          id: `azkar_${z.id}`,
          domain: 'azkar',
          title: `ذكر من أذكار ${getAzkarCategoryLabel(z.category)}`,
          subtitle: z.fadl || 'حصن المسلم',
          snippet: z.text,
          matchType: 'conservative',
          badgeText: 'أذكار وأدعية',
          navigationPayload: {
            domain: 'azkar',
            querySnapshot: trimmed,
            categoryId: z.category,
            zikrId: z.id
          }
        });
      } else if (allowFlexible && normFlexibleQuery) {
        const normAzkarFlex = normalizeArabicFlexible(searchTarget);
        if (normAzkarFlex.includes(normFlexibleQuery)) {
          flexibleResults.push({
            id: `azkar_${z.id}_flex`,
            domain: 'azkar',
            title: `ذكر من أذكار ${getAzkarCategoryLabel(z.category)}`,
            subtitle: 'مطابقة تقريبية',
            snippet: z.text,
            matchType: 'flexible',
            badgeText: 'أذكار • مرن',
            navigationPayload: {
              domain: 'azkar',
              querySnapshot: trimmed,
              categoryId: z.category,
              zikrId: z.id
            }
          });
        }
      }
    }
  }

  // 6. البحث في السيرة النبوية (7 فصول ومحطات)
  if ((activeDomain === 'all' || activeDomain === 'seerah') && conservativeResults.length < maxResults) {
    for (const s of SEERAH_DATA) {
      const combinedContent = Array.isArray(s.content) ? s.content.join(' ') : '';
      const searchTarget = `${s.title} ${s.period} ${s.summary} ${combinedContent}`;
      const normSeerah = normalizeArabicConservative(searchTarget);

      if (normSeerah.includes(normConservativeQuery)) {
        conservativeResults.push({
          id: `seerah_${s.id}`,
          domain: 'seerah',
          title: `السيرة النبوية • ${s.title}`,
          subtitle: s.period,
          snippet: s.summary,
          matchType: 'conservative',
          badgeText: 'السيرة النبوية',
          navigationPayload: {
            domain: 'seerah',
            querySnapshot: trimmed,
            chapterId: s.id
          }
        });
      } else if (allowFlexible && normFlexibleQuery) {
        const normSeerahFlex = normalizeArabicFlexible(searchTarget);
        if (normSeerahFlex.includes(normFlexibleQuery)) {
          flexibleResults.push({
            id: `seerah_${s.id}_flex`,
            domain: 'seerah',
            title: `السيرة النبوية • ${s.title}`,
            subtitle: `${s.period} (مطابقة تقريبية)`,
            snippet: s.summary,
            matchType: 'flexible',
            badgeText: 'سيرة • مرن',
            navigationPayload: {
              domain: 'seerah',
              querySnapshot: trimmed,
              chapterId: s.id
            }
          });
        }
      }
    }
  }

  // فحص نهائي لمعرف التسلسل
  if (thisQuerySequenceId !== currentSequenceId) {
    return { results: [], executionTimeMs: 0, isCancelled: true };
  }

  // دمج النتائج مع وضع المحافظ أولاً، ثم المرن إن تطلبت الخيارات، وتحديد السقف الأقصى
  const finalResults = [
    ...conservativeResults,
    ...(allowFlexible ? flexibleResults : [])
  ].slice(0, maxResults);

  const totalExecutionTime = Math.round((performance.now() - startTime) * 100) / 100;

  // حفظ في كاش LRU
  if (searchLruCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = searchLruCache.keys().next().value;
    if (oldestKey) searchLruCache.delete(oldestKey);
  }
  searchLruCache.set(cacheKey, {
    results: finalResults,
    timestamp: Date.now()
  });

  return {
    results: finalResults,
    executionTimeMs: totalExecutionTime,
    isCancelled: false
  };
}

function getAzkarCategoryLabel(cat: string): string {
  switch (cat) {
    case 'morning':
      return 'الصباح';
    case 'evening':
      return 'المساء';
    case 'sleep':
      return 'النوم';
    case 'wake':
      return 'الاستيقاظ';
    case 'after_prayer':
      return 'بعد الصلاة';
    default:
      return 'اليوم والليلة';
  }
}
