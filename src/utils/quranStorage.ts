import { Bookmark } from '../types/quran';

const LAST_PAGE_KEY = 'ruh_wa_rihan_last_page_v3';
const BOOKMARKS_KEY = 'ruh_wa_rihan_page_bookmarks_v3';

/**
 * حفظ آخر صفحة تمت قراءتها تلقائياً
 */
export function saveLastViewedPage(page: number): void {
  try {
    if (page >= 1 && page <= 604) {
      localStorage.setItem(LAST_PAGE_KEY, String(page));
    }
  } catch {}
}

/**
 * استرجاع آخر صفحة تصفحها المستخدم
 */
export function getLastViewedPage(): number {
  try {
    const saved = localStorage.getItem(LAST_PAGE_KEY);
    const parsed = saved ? parseInt(saved, 10) : 1;
    return parsed >= 1 && parsed <= 604 ? parsed : 1;
  } catch {
    return 1;
  }
}

/**
 * العلامات المرجعية للصفحات
 */
export function getBookmarkedPages(): Bookmark[] {
  try {
    const raw = localStorage.getItem(BOOKMARKS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveBookmark(pageNumber: number, surahName: string, juzNumber: number, title?: string): Bookmark[] {
  const current = getBookmarkedPages().filter((b) => b.pageNumber !== pageNumber);
  const updated: Bookmark[] = [
    { pageNumber, surahName, juzNumber, timestamp: Date.now(), title },
    ...current
  ].slice(0, 50);
  try {
    localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(updated));
  } catch {}
  return updated;
}

export function removeBookmark(pageNumber: number): Bookmark[] {
  const updated = getBookmarkedPages().filter((b) => b.pageNumber !== pageNumber);
  try {
    localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(updated));
  } catch {}
  return updated;
}

export function isPageBookmarked(pageNumber: number): boolean {
  return getBookmarkedPages().some((b) => b.pageNumber === pageNumber);
}

/**
 * دالة لتطبيع الحروف العربية للبحث
 */
export function normalizeArabic(text: string): string {
  if (!text) return '';
  return text
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E8\u06EA-\u06ED]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}
