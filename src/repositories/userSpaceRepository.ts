/**
 * مستودع مساحة المستخدم الموحدة - رَوْحٌ وَرَيْحَانٌ
 * يجمع الوصول لجميع بيانات المستخدم المحفوظة محلياً مع الحفاظ الصارم على المفاتيح الرسمية
 */

import { getLastViewedPage, saveLastViewedPage, getBookmarkedPages, saveBookmark, removeBookmark, isPageBookmarked } from '../utils/quranStorage';
import { getKhatmahs, getActiveKhatmahId, Khatmah, createKhatmah, updateKhatmahProgress, deleteKhatmah } from '../utils/khatmahTracker';
import { getFavoriteHadithIds, toggleFavoriteHadith, CANONICAL_HADITHS, CanonicalHadith } from '../data/canonicalHadiths';
import { getListeningHistory, addListeningHistoryItem, clearListeningHistory, removeListeningHistoryItem, ListeningHistoryItem } from './listeningHistoryRepository';
import { getDownloadedItems, calculateStorageUsage, DownloadItem } from '../utils/downloadManager';
import { RECITERS } from '../data/reciters';
import { Bookmark, Reciter } from '../types/quran';

export const FAVORITE_RECITERS_STORAGE_KEY = 'rwr_favorite_reciters_v1';
export const FAVORITE_RECITERS_EVENT = 'rwr-favorite-reciters-changed';

export interface UserSpaceData {
  lastPage: number;
  bookmarks: Bookmark[];
  khatmahs: Khatmah[];
  activeKhatmahId: string;
  favoriteHadiths: CanonicalHadith[];
  favoriteReciterIds: string[];
  favoriteReciters: Reciter[];
  listeningHistory: ListeningHistoryItem[];
  downloads: DownloadItem[];
  downloadStorageSizeMB: number;
}

export class UserSpaceRepository {
  /**
   * استرجاع نظرة شاملة لكافة بيانات مساحة المستخدم الموحدة
   */
  static getOverview(): UserSpaceData {
    const favIds = getFavoriteHadithIds();
    const favoriteHadiths = CANONICAL_HADITHS.filter(h => favIds.includes(h.id));
    const favoriteReciterIds = this.getFavoriteReciterIds();
    const favoriteReciters = RECITERS.filter(r => favoriteReciterIds.includes(r.id));

    return {
      lastPage: getLastViewedPage(),
      bookmarks: getBookmarkedPages(),
      khatmahs: getKhatmahs(),
      activeKhatmahId: getActiveKhatmahId(),
      favoriteHadiths,
      favoriteReciterIds,
      favoriteReciters,
      listeningHistory: getListeningHistory(),
      downloads: getDownloadedItems(),
      downloadStorageSizeMB: calculateStorageUsage().usedMB
    };
  }

  // عمليات القراء المفضلين
  static getFavoriteReciterIds(): string[] {
    try {
      const saved = localStorage.getItem(FAVORITE_RECITERS_STORAGE_KEY);
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
    } catch {
      return [];
    }
  }

  static getFavoriteReciters(): Reciter[] {
    const ids = this.getFavoriteReciterIds();
    return RECITERS.filter(r => ids.includes(r.id));
  }

  static isFavoriteReciter(reciterId: string): boolean {
    return this.getFavoriteReciterIds().includes(reciterId);
  }

  static toggleFavoriteReciter(reciterId: string): string[] {
    const current = this.getFavoriteReciterIds();
    const updated = current.includes(reciterId)
      ? current.filter(id => id !== reciterId)
      : [...current, reciterId];
    try {
      localStorage.setItem(FAVORITE_RECITERS_STORAGE_KEY, JSON.stringify(updated));
      window.dispatchEvent(new CustomEvent(FAVORITE_RECITERS_EVENT, { detail: updated }));
    } catch {
      // ignore storage errors
    }
    return updated;
  }

  // عمليات القراءة والفواصل
  static getLastPage(): number {
    return getLastViewedPage();
  }

  static setLastPage(page: number): void {
    saveLastViewedPage(page);
  }

  static getBookmarks(): Bookmark[] {
    return getBookmarkedPages();
  }

  static addBookmark(pageNumber: number, surahName: string, juzNumber: number, title?: string): Bookmark[] {
    return saveBookmark(pageNumber, surahName, juzNumber, title);
  }

  static deleteBookmark(pageNumber: number): Bookmark[] {
    return removeBookmark(pageNumber);
  }

  static isBookmarked(pageNumber: number): boolean {
    return isPageBookmarked(pageNumber);
  }

  // عمليات الختمات
  static getAllKhatmahs(): Khatmah[] {
    return getKhatmahs();
  }

  static createNewKhatmah(title: string, targetDays: number): Khatmah {
    return createKhatmah(title, targetDays);
  }

  static updateKhatmah(khatmahId: string, page: number): Khatmah[] {
    return updateKhatmahProgress(khatmahId, page);
  }

  static removeKhatmah(khatmahId: string): Khatmah[] {
    return deleteKhatmah(khatmahId);
  }

  // عمليات الأحاديث المفضلة
  static getFavorites(): CanonicalHadith[] {
    const ids = getFavoriteHadithIds();
    return CANONICAL_HADITHS.filter(h => ids.includes(h.id));
  }

  static toggleFavorite(hadithId: string): string[] {
    return toggleFavoriteHadith(hadithId);
  }

  // عمليات سجل الاستماع
  static getHistory(): ListeningHistoryItem[] {
    return getListeningHistory();
  }

  static addHistory(entry: Omit<ListeningHistoryItem, 'id' | 'timestamp'> & { id?: string; timestamp?: number }): ListeningHistoryItem[] {
    return addListeningHistoryItem(entry);
  }

  static clearHistory(): void {
    clearListeningHistory();
  }

  static removeHistoryItem(id: string): ListeningHistoryItem[] {
    return removeListeningHistoryItem(id);
  }
}
