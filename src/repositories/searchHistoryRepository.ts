/**
 * مستودع إدارة سجل عمليات البحث الإسلامي الموحد
 * المفتاح المعتمد: rwr_search_history_v1
 * الحد الأقصى: 15 استعلاماً مرتبة من الأحدث للأقدم
 */

const SEARCH_HISTORY_KEY = 'rwr_search_history_v1';
const MAX_HISTORY_ITEMS = 15;

export interface SearchHistoryEntry {
  readonly id: string;
  readonly query: string;
  readonly timestamp: number;
}

export function getSearchHistory(): SearchHistoryEntry[] {
  try {
    const raw = localStorage.getItem(SEARCH_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error('[SearchHistoryRepository] فشل قراءة سجل البحث:', err);
    return [];
  }
}

export function addSearchHistoryQuery(query: string): SearchHistoryEntry[] {
  const trimmed = query.trim();
  if (!trimmed || trimmed.length < 2) return getSearchHistory();

  const current = getSearchHistory();
  // إزالة التكرار إن وجد لرفع الاستعلام إلى أعلى القائمة
  const filtered = current.filter((item) => item.query.toLowerCase() !== trimmed.toLowerCase());

  const newEntry: SearchHistoryEntry = {
    id: `sh_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    query: trimmed,
    timestamp: Date.now()
  };

  const updated = [newEntry, ...filtered].slice(0, MAX_HISTORY_ITEMS);
  try {
    localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error('[SearchHistoryRepository] فشل حفظ سجل البحث:', err);
  }
  return updated;
}

export function removeSearchHistoryEntry(id: string): SearchHistoryEntry[] {
  const current = getSearchHistory();
  const updated = current.filter((item) => item.id !== id);
  try {
    localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error('[SearchHistoryRepository] فشل حذف استعلام من السجل:', err);
  }
  return updated;
}

export function clearSearchHistory(): void {
  try {
    localStorage.removeItem(SEARCH_HISTORY_KEY);
  } catch (err) {
    console.error('[SearchHistoryRepository] فشل تفريغ سجل البحث:', err);
  }
}
