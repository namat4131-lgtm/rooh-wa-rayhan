/**
 * بنية وأنماط التنقل الصارمة لمحرك البحث الإسلامي الموحد
 * تضمن عدم استخدام Record<string, any> وتفصل النطاقات بمعرّفات فريدة مركبة
 */

export type SearchDomain = 'quran' | 'tafsir' | 'hadith' | 'lexicon' | 'azkar' | 'seerah';

export interface BaseNavigationPayload {
  readonly domain: SearchDomain;
  readonly querySnapshot: string;
}

export interface QuranNavigationPayload extends BaseNavigationPayload {
  readonly domain: 'quran';
  readonly pageNumber: number;      // 1 to 604
  readonly surahNumber: number;     // 1 to 114
  readonly ayahNumber: number;      // 1 to 286
  readonly highlightAyahId: string; // e.g. "ayah_2_255"
}

export interface TafsirNavigationPayload extends BaseNavigationPayload {
  readonly domain: 'tafsir';
  readonly pageNumber: number;
  readonly surahNumber: number;
  readonly ayahNumber: number;
  readonly tafsirId: string;        // e.g. "muyassar"
}

export interface HadithNavigationPayload extends BaseNavigationPayload {
  readonly domain: 'hadith';
  /**
   * معرف مركب فريد لمنع تداخل أرقام الأحاديث بين الكتب المختلفة:
   * الصيغة: hadith:${source}:${bookSlug}:${hadithNumber}
   * مثال: "hadith:canonical:bukhari:1" أو "hadith:canonical:muslim:963"
   */
  readonly compoundId: string;
  readonly bookNameAr: string;
  readonly hadithNumber: number;
}

export interface LexiconNavigationPayload extends BaseNavigationPayload {
  readonly domain: 'lexicon';
  readonly root: string;            // e.g. "روح"
  readonly word: string;            // e.g. "ورَيْحان"
}

export interface AzkarNavigationPayload extends BaseNavigationPayload {
  readonly domain: 'azkar';
  readonly categoryId: string;      // e.g. "morning"
  readonly zikrId: string;          // e.g. "m1"
}

export interface SeerahNavigationPayload extends BaseNavigationPayload {
  readonly domain: 'seerah';
  readonly chapterId: string;       // e.g. "s1"
}

export type SearchNavigationPayload =
  | QuranNavigationPayload
  | TafsirNavigationPayload
  | HadithNavigationPayload
  | LexiconNavigationPayload
  | AzkarNavigationPayload
  | SeerahNavigationPayload;

export interface UnifiedSearchResultItem {
  readonly id: string;
  readonly domain: SearchDomain;
  readonly title: string;
  readonly subtitle: string;
  readonly snippet: string;
  readonly matchType: 'conservative' | 'flexible';
  readonly badgeText: string;
  readonly navigationPayload: SearchNavigationPayload;
}
