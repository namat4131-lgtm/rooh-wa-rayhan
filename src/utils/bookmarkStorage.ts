import { Bookmark } from '../types/quran';

const BOOKMARKS_KEY = 'ruh_wa_rihan_page_bookmarks_v3';
const LAST_PAGE_KEY = 'ruh_wa_rihan_last_page_v3';

/**
 * حفظ علامة التوقف في الذاكرة المحلية
 */
export function saveBookmark(
  pageNumber: number,
  surahName: string,
  juzNumber: number,
  title?: string,
  note?: string
): Bookmark {
  const bookmark: Bookmark = {
    pageNumber,
    surahName,
    juzNumber,
    timestamp: Date.now(),
    title: title || `علامة صفحة ${pageNumber}`,
    note
  };

  try {
    const raw = localStorage.getItem(BOOKMARKS_KEY);
    const list: Bookmark[] = raw ? JSON.parse(raw) : [];
    const filtered = list.filter((b) => b.pageNumber !== pageNumber);
    const updated = [bookmark, ...filtered].slice(0, 50);
    localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(updated));
  } catch (e) {
    console.warn('Failed to save bookmark:', e);
  }

  return bookmark;
}

/**
 * جلب أحدث علامة توقف محفوظة
 */
export function getSavedBookmark(): Bookmark | null {
  try {
    const raw = localStorage.getItem(BOOKMARKS_KEY);
    if (!raw) return null;
    const list: Bookmark[] = JSON.parse(raw);
    return list.length > 0 ? list[0] : null;
  } catch (e) {
    return null;
  }
}

/**
 * حذف علامة التوقف
 */
export function clearSavedBookmark(pageNumber?: number): void {
  try {
    if (pageNumber !== undefined) {
      const raw = localStorage.getItem(BOOKMARKS_KEY);
      if (!raw) return;
      const list: Bookmark[] = JSON.parse(raw);
      const filtered = list.filter((b) => b.pageNumber !== pageNumber);
      localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(filtered));
    } else {
      localStorage.removeItem(BOOKMARKS_KEY);
    }
  } catch (e) {
    console.warn('Failed to clear bookmark:', e);
  }
}

/**
 * حفظ آخر صفحة تمت قراءتها
 */
export function saveLastReadPage(pageNumber: number): void {
  try {
    if (pageNumber >= 1 && pageNumber <= 604) {
      localStorage.setItem(LAST_PAGE_KEY, String(pageNumber));
    }
  } catch {}
}

/**
 * جلب آخر صفحة تمت قراءتها
 */
export function getLastReadPage(): number {
  try {
    const p = localStorage.getItem(LAST_PAGE_KEY);
    const parsed = p ? parseInt(p, 10) : 1;
    return parsed >= 1 && parsed <= 604 ? parsed : 1;
  } catch {
    return 1;
  }
}
