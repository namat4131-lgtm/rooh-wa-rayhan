/**
 * مستودع سجل الاستماع الصوتي - رَوْحٌ وَرَيْحَانٌ
 * المفتاح المعتمد: rwr_listening_history_v1
 * الحد الأقصى: 20 عملية استماع مرتبة من الأحدث إلى الأقدم
 */

export interface ListeningHistoryItem {
  id: string;
  reciterId: string;
  reciterName: string;
  surahNumber: number;
  surahName: string;
  ayahNumber?: number;
  ayahRange?: string;
  pageNumber?: number; // حقل اختياري بحسب المواصفات الهندسية
  timestamp: number;
}

const STORAGE_KEY = 'rwr_listening_history_v1';
const MAX_HISTORY_ITEMS = 20;

/**
 * استرجاع سجل الاستماع مع معالجة البيانات غير الصالحة أو القديمة بأمان
 */
export function getListeningHistory(): ListeningHistoryItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    // التحقق والتنقية: استبعاد السجلات غير الصالحة وضمان وجود الحقول الإلزامية
    const validItems: ListeningHistoryItem[] = parsed
      .filter((item): item is ListeningHistoryItem => {
        return (
          item &&
          typeof item === 'object' &&
          typeof item.reciterId === 'string' &&
          typeof item.reciterName === 'string' &&
          typeof item.surahNumber === 'number' &&
          typeof item.surahName === 'string'
        );
      })
      .map(item => ({
        id: item.id || `hist_${item.timestamp || Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        reciterId: item.reciterId,
        reciterName: item.reciterName,
        surahNumber: item.surahNumber,
        surahName: item.surahName,
        ayahNumber: typeof item.ayahNumber === 'number' ? item.ayahNumber : undefined,
        ayahRange: typeof item.ayahRange === 'string' ? item.ayahRange : undefined,
        pageNumber: typeof item.pageNumber === 'number' && item.pageNumber >= 1 && item.pageNumber <= 604 ? item.pageNumber : undefined,
        timestamp: typeof item.timestamp === 'number' ? item.timestamp : Date.now()
      }))
      // ترتيب الأحدث أولاً
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, MAX_HISTORY_ITEMS);

    return validItems;
  } catch (err) {
    console.error('Error reading listening history:', err);
    return [];
  }
}

/**
 * حفظ قائمة السجل في التخزين المحلي
 */
function saveHistoryList(items: ListeningHistoryItem[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, MAX_HISTORY_ITEMS)));
  } catch (err) {
    console.error('Error saving listening history:', err);
  }
}

/**
 * إضافة عملية استماع جديدة مع ضمان عدم التكرار المباشر وسقف الـ 20 عنصراً
 */
export function addListeningHistoryItem(
  entry: Omit<ListeningHistoryItem, 'id' | 'timestamp'> & { id?: string; timestamp?: number }
): ListeningHistoryItem[] {
  try {
    const current = getListeningHistory();
    const timestamp = entry.timestamp || Date.now();
    const id = entry.id || `hist_${timestamp}_${Math.random().toString(36).substring(2, 7)}`;

    const newItem: ListeningHistoryItem = {
      id,
      reciterId: entry.reciterId,
      reciterName: entry.reciterName,
      surahNumber: entry.surahNumber,
      surahName: entry.surahName,
      ayahNumber: entry.ayahNumber,
      ayahRange: entry.ayahRange,
      pageNumber: entry.pageNumber,
      timestamp
    };

    // إزالة أي سجل مطابق تماماً (نفس القارئ ونفس السورة ونفس الصفحة/الآية) لتجنب التكرار ووضع الأحدث في الصدارة
    const filtered = current.filter(item => {
      const isSameReciter = item.reciterId === newItem.reciterId;
      const isSameSurah = item.surahNumber === newItem.surahNumber;
      const isSamePage = item.pageNumber === newItem.pageNumber;
      const isSameAyah = item.ayahNumber === newItem.ayahNumber;
      return !(isSameReciter && isSameSurah && isSamePage && isSameAyah);
    });

    const updated = [newItem, ...filtered].slice(0, MAX_HISTORY_ITEMS);
    saveHistoryList(updated);
    return updated;
  } catch (err) {
    console.error('Error adding to listening history:', err);
    return getListeningHistory();
  }
}

/**
 * مسح سجل الاستماع بالكامل
 */
export function clearListeningHistory(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (err) {
    console.error('Error clearing listening history:', err);
  }
}

/**
 * حذف عنصر محدد من السجل
 */
export function removeListeningHistoryItem(id: string): ListeningHistoryItem[] {
  try {
    const current = getListeningHistory();
    const updated = current.filter(item => item.id !== id);
    saveHistoryList(updated);
    return updated;
  } catch (err) {
    console.error('Error removing listening history item:', err);
    return getListeningHistory();
  }
}
