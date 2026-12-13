/**
 * أنماط مركز المكتبة الإسلامية وقراءات المتون والكتب
 */

export interface BookProgress {
  readonly bookId: string;       // e.g. "seerah" | "tafsir_muyassar" | "canonical_hadiths" | "azkar"
  readonly sectionId: string;    // e.g. "chapter_3" | "page_42"
  readonly pageNumber?: number;
  readonly scrollOffset?: number;
  readonly lastReadTimestamp: number;
}

export interface LibraryProgressStore {
  [bookId: string]: BookProgress;
}

export interface LibraryBookmark {
  readonly id: string;
  readonly bookId: string;
  readonly sectionId: string;
  readonly title: string;
  readonly snippet: string;
  readonly createdAt: number;
}

export interface LibraryFavoriteItem {
  readonly id: string;
  readonly domain: 'hadith' | 'zikr' | 'seerah' | 'lexicon';
  readonly compoundId: string;
  readonly title: string;
  readonly excerpt: string;
  readonly addedAt: number;
}

export type LibraryTab = 'tafsir' | 'hadith' | 'lexicon' | 'azkar' | 'seerah';
