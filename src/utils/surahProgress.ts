import { PAGES_META } from '../data/pages-meta';

export interface SurahProgressInfo {
  surahNumber: number;
  surahName: string;
  startPage: number;
  endPage: number;
  totalPages: number;
  currentPageInSurah: number;
  percent: number;
}

export interface SurahAudioProgressInfo {
  surahNumber: number;
  surahName: string;
  startPage: number;
  endPage: number;
  totalPages: number;
  recitedPagesCount: number;
  recitedPagesList: number[];
  unrecitedPagesList: number[];
  percent: number;
}

const surahPageRangesCache: Map<number, { startPage: number; endPage: number; totalPages: number }> = new Map();

function initSurahRanges() {
  if (surahPageRangesCache.size > 0) return;

  for (const p of PAGES_META) {
    const sNum = p.surahNumber;
    if (!surahPageRangesCache.has(sNum)) {
      surahPageRangesCache.set(sNum, {
        startPage: p.page,
        endPage: p.page,
        totalPages: 1,
      });
    } else {
      const existing = surahPageRangesCache.get(sNum)!;
      if (p.page > existing.endPage) {
        existing.endPage = p.page;
        existing.totalPages = existing.endPage - existing.startPage + 1;
      }
    }
  }
}

const RECITED_PAGES_KEY = 'ruh_recited_pages_v2';

/**
 * جلب قائمة الصفحات التي تم الاستماع لها صوتياً
 */
export function getRecitedPages(): Set<number> {
  try {
    const saved = localStorage.getItem(RECITED_PAGES_KEY);
    if (!saved) return new Set();
    const arr = JSON.parse(saved);
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

/**
 * حفظ صفحة جديدة تم تشغيلها صوتياً
 */
export function markPageAsRecited(page: number): Set<number> {
  const current = getRecitedPages();
  current.add(page);
  try {
    localStorage.setItem(RECITED_PAGES_KEY, JSON.stringify(Array.from(current)));
  } catch (e) {
    console.warn('Failed to save recited pages:', e);
  }
  return current;
}

/**
 * إزالة صفحة من قائمة المستمع إليها
 */
export function unmarkPageAsRecited(page: number): Set<number> {
  const current = getRecitedPages();
  current.delete(page);
  try {
    localStorage.setItem(RECITED_PAGES_KEY, JSON.stringify(Array.from(current)));
  } catch (e) {
    console.warn('Failed to save recited pages:', e);
  }
  return current;
}

/**
 * حساب نسبة اكتمال التلاوة الصوتية للسورة الحالية بناءً على الصفحات المشغلة صوتياً
 */
export function getSurahAudioProgress(surahNumber: number, surahName: string): SurahAudioProgressInfo {
  initSurahRanges();

  const range = surahPageRangesCache.get(surahNumber) || {
    startPage: 1,
    endPage: 1,
    totalPages: 1,
  };

  const recitedSet = getRecitedPages();
  const recitedPagesList: number[] = [];
  const unrecitedPagesList: number[] = [];

  for (let p = range.startPage; p <= range.endPage; p++) {
    if (recitedSet.has(p)) {
      recitedPagesList.push(p);
    } else {
      unrecitedPagesList.push(p);
    }
  }

  const recitedPagesCount = recitedPagesList.length;
  const percent = Math.min(100, Math.round((recitedPagesCount / range.totalPages) * 100));

  return {
    surahNumber,
    surahName,
    startPage: range.startPage,
    endPage: range.endPage,
    totalPages: range.totalPages,
    recitedPagesCount,
    recitedPagesList,
    unrecitedPagesList,
    percent,
  };
}

/**
 * حساب موضع الصفحة الحالية داخل السورة
 */
export function getSurahProgress(currentPage: number, surahNumber: number, surahName: string): SurahProgressInfo {
  initSurahRanges();

  const range = surahPageRangesCache.get(surahNumber) || {
    startPage: currentPage,
    endPage: currentPage,
    totalPages: 1,
  };

  const clampedCurrent = Math.max(range.startPage, Math.min(range.endPage, currentPage));
  const currentPageInSurah = clampedCurrent - range.startPage + 1;
  const percent = Math.min(100, Math.max(1, Math.round((currentPageInSurah / range.totalPages) * 100)));

  return {
    surahNumber,
    surahName,
    startPage: range.startPage,
    endPage: range.endPage,
    totalPages: range.totalPages,
    currentPageInSurah,
    percent,
  };
}
