/**
 * مستودع إدارة بيانات مركز المكتبة الإسلامية
 * المفاتيح المعتمدة المستقلة:
 * - rwr_library_progress_v1: تتبع تقدم القراءة وموضع آخر قراءة لكل كتاب
 * - rwr_library_bookmarks_v1: علامات مرجعية لنصوص وفقرات المكتبة
 * - rwr_library_favorites_v1: العناصر المفضلة من الأحاديث والأذكار والسيرة والمعجم
 * - rwr_library_font_scale_v1: مقياس حجم الخط المفضل (بين 0.85 و1.40)
 */

import { BookProgress, LibraryBookmark, LibraryFavoriteItem, LibraryProgressStore } from '../types/library';

const PROGRESS_KEY = 'rwr_library_progress_v1';
const BOOKMARKS_KEY = 'rwr_library_bookmarks_v1';
const FAVORITES_KEY = 'rwr_library_favorites_v1';
const FONT_SCALE_KEY = 'rwr_library_font_scale_v1';

const DEFAULT_FONT_SCALE = 1.0;
const MIN_FONT_SCALE = 0.85;
const MAX_FONT_SCALE = 1.4;

// 1. إدارة تقدم القراءة في كتب المكتبة
export function getLibraryProgress(): LibraryProgressStore {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return typeof parsed === 'object' && parsed !== null ? parsed : {};
  } catch (err) {
    console.error('[LibraryRepository] فشل قراءة تقدم المكتبة:', err);
    return {};
  }
}

export function saveBookProgress(progress: BookProgress): LibraryProgressStore {
  const current = getLibraryProgress();
  const updated: LibraryProgressStore = {
    ...current,
    [progress.bookId]: {
      ...progress,
      lastReadTimestamp: Date.now()
    }
  };
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error('[LibraryRepository] فشل حفظ تقدم القراءة:', err);
  }
  return updated;
}

export function getBookProgress(bookId: string): BookProgress | null {
  const store = getLibraryProgress();
  return store[bookId] || null;
}

// 2. إدارة العلامات المرجعية للمكتبة
export function getLibraryBookmarks(): LibraryBookmark[] {
  try {
    const raw = localStorage.getItem(BOOKMARKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error('[LibraryRepository] فشل قراءة علامات المكتبة:', err);
    return [];
  }
}

export function addLibraryBookmark(bookmark: Omit<LibraryBookmark, 'id' | 'createdAt'>): LibraryBookmark[] {
  const current = getLibraryBookmarks();
  const newBookmark: LibraryBookmark = {
    ...bookmark,
    id: `lbm_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    createdAt: Date.now()
  };
  const updated = [newBookmark, ...current.filter((b) => !(b.bookId === bookmark.bookId && b.sectionId === bookmark.sectionId))].slice(0, 50);
  try {
    localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error('[LibraryRepository] فشل حفظ علامة مرجعية:', err);
  }
  return updated;
}

export function removeLibraryBookmark(id: string): LibraryBookmark[] {
  const current = getLibraryBookmarks();
  const updated = current.filter((b) => b.id !== id);
  try {
    localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error('[LibraryRepository] فشل حذف علامة مرجعية:', err);
  }
  return updated;
}

// 3. إدارة المفضلة للمكتبة
export function getLibraryFavorites(): LibraryFavoriteItem[] {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error('[LibraryRepository] فشل قراءة مفضلة المكتبة:', err);
    return [];
  }
}

export function toggleLibraryFavorite(item: Omit<LibraryFavoriteItem, 'id' | 'addedAt'>): { favorites: LibraryFavoriteItem[]; isFav: boolean } {
  const current = getLibraryFavorites();
  const exists = current.some((f) => f.compoundId === item.compoundId);

  let updated: LibraryFavoriteItem[];
  let isFav: boolean;

  if (exists) {
    updated = current.filter((f) => f.compoundId !== item.compoundId);
    isFav = false;
  } else {
    const newItem: LibraryFavoriteItem = {
      ...item,
      id: `lfav_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      addedAt: Date.now()
    };
    updated = [newItem, ...current].slice(0, 100);
    isFav = true;
  }

  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error('[LibraryRepository] فشل تحديث مفضلة المكتبة:', err);
  }
  return { favorites: updated, isFav };
}

export function isLibraryItemFavorite(compoundId: string): boolean {
  return getLibraryFavorites().some((f) => f.compoundId === compoundId);
}

// 4. مقياس حجم الخط للقراءة
export function getLibraryFontScale(): number {
  try {
    const raw = localStorage.getItem(FONT_SCALE_KEY);
    if (!raw) return DEFAULT_FONT_SCALE;
    const parsed = parseFloat(raw);
    return !isNaN(parsed) && parsed >= MIN_FONT_SCALE && parsed <= MAX_FONT_SCALE ? parsed : DEFAULT_FONT_SCALE;
  } catch {
    return DEFAULT_FONT_SCALE;
  }
}

export function setLibraryFontScale(scale: number): number {
  const clamped = Math.max(MIN_FONT_SCALE, Math.min(MAX_FONT_SCALE, Math.round(scale * 100) / 100));
  try {
    localStorage.setItem(FONT_SCALE_KEY, String(clamped));
  } catch (err) {
    console.error('[LibraryRepository] فشل حفظ مقياس الخط:', err);
  }
  return clamped;
}
