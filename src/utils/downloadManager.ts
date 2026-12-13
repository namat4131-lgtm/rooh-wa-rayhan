/**
 * نظام إدارة التخزين والتنزيل الموحد للعمل أوفلاين
 * Rooh Wa Rayhan Offline & Download Manager
 */

export type AppConnectivityMode = 'online' | 'offline' | 'auto';
export type ConnectivityMode = AppConnectivityMode;

export interface DownloadItem {
  id: string;
  title: string;
  category: 'quran_audio' | 'quran_pages' | 'hadith_book' | 'adhan_audio' | 'tafsir';
  sizeBytes: number;
  sizeFormatted: string;
  progress: number;
  isCompleted: boolean;
  downloadDate?: string;
  url?: string;
}

const STORAGE_KEYS = {
  CONNECTIVITY_MODE: 'rwr_connectivity_mode_v1',
  DOWNLOADED_ITEMS: 'rwr_downloaded_items_v1',
  OFFLINE_STORAGE_SIZE: 'rwr_storage_size_v1',
};

// جلب وضع التشغيل المختار (Online / Offline / Auto)
export function getConnectivityMode(): AppConnectivityMode {
  if (typeof window === 'undefined') return 'auto';
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.CONNECTIVITY_MODE) as AppConnectivityMode;
    return saved || 'auto';
  } catch {
    return 'auto';
  }
}

// حفظ وضع التشغيل مع بث حدث فوري لمزامنة كافة المكونات الحية
export function setConnectivityMode(mode: AppConnectivityMode): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEYS.CONNECTIVITY_MODE, mode);
  } catch {}
  window.dispatchEvent(new CustomEvent('rwr-connectivity-mode-changed', { detail: mode }));
}

// قائمة التنزيلات المحفوظة
export function getDownloadedItems(): DownloadItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.DOWNLOADED_ITEMS);
    return raw ? JSON.parse(raw) : getDefaultOfflinePacks();
  } catch {
    return getDefaultOfflinePacks();
  }
}

// حزم المحتوى الأساسية المتوفرة دون اتصال
function getDefaultOfflinePacks(): DownloadItem[] {
  return [
    {
      id: 'quran_text_full',
      title: 'النص القرآني المعتمد كاملاً (مصحف المدينة 604 صفحات)',
      category: 'quran_pages',
      sizeBytes: 1650000,
      sizeFormatted: '1.65 ميجابايت',
      progress: 100,
      isCompleted: true,
      downloadDate: 'مضمن مسبقاً',
    },
    {
      id: 'tafsir_muyassar_pack',
      title: 'التفسير الميسر لكامل سور القرآن الكريم',
      category: 'tafsir',
      sizeBytes: 4400000,
      sizeFormatted: '4.4 ميجابايت',
      progress: 100,
      isCompleted: true,
      downloadDate: 'مضمن مسبقاً',
    },
    {
      id: 'bukhari_muslim_essentials',
      title: 'مختارات صحيحي البخاري ومسلم في العقيدة والعبادات والأخلاق',
      category: 'hadith_book',
      sizeBytes: 850000,
      sizeFormatted: '850 كيلوبايت',
      progress: 100,
      isCompleted: true,
      downloadDate: 'مضمن مسبقاً',
    },
    {
      id: 'prayer_calculation_engine',
      title: 'محرك حساب مواقيت الصلاة الفلكي الدقيق دون إنترنت',
      category: 'adhan_audio',
      sizeBytes: 120000,
      sizeFormatted: '120 كيلوبايت',
      progress: 100,
      isCompleted: true,
      downloadDate: 'مضمن مسبقاً',
    },
  ];
}

// إضافة أو تحديث عنصر تنزيل
export function saveDownloadItem(item: DownloadItem): void {
  const items = getDownloadedItems();
  const idx = items.findIndex((i) => i.id === item.id);
  if (idx >= 0) {
    items[idx] = item;
  } else {
    items.push(item);
  }
  try {
    localStorage.setItem(STORAGE_KEYS.DOWNLOADED_ITEMS, JSON.stringify(items));
  } catch {}
}

// حذف ملف أو حزمة محملة لتوفير مساحة التخزين
export function removeDownloadedItem(id: string): void {
  const items = getDownloadedItems().filter((i) => i.id !== id);
  try {
    localStorage.setItem(STORAGE_KEYS.DOWNLOADED_ITEMS, JSON.stringify(items));
  } catch {}
}

// حساب المساحة الإجمالية المستهلكة
export function calculateTotalStorageBytes(): { bytes: number; formatted: string } {
  const items = getDownloadedItems().filter((i) => i.isCompleted);
  const bytes = items.reduce((sum, item) => sum + (item.sizeBytes || 0), 0);
  const mb = (bytes / (1024 * 1024)).toFixed(2);
  return {
    bytes,
    formatted: `${mb} ميجابايت`,
  };
}

// محاكاة تنزيل ملف صوتي أو حزمة حديثية
export async function downloadPackageSimulation(
  pack: Omit<DownloadItem, 'progress' | 'isCompleted'>,
  onProgress: (percent: number) => void
): Promise<DownloadItem> {
  return new Promise((resolve) => {
    let p = 15;
    const interval = setInterval(() => {
      p += 25;
      if (p >= 100) {
        p = 100;
        clearInterval(interval);
        const completed: DownloadItem = {
          ...pack,
          progress: 100,
          isCompleted: true,
          downloadDate: new Date().toLocaleDateString('ar-SA'),
        };
        saveDownloadItem(completed);
        onProgress(100);
        resolve(completed);
      } else {
        onProgress(p);
      }
    }, 250);
  });
}

export function calculateStorageUsage(): { usedMB: number; maxMB: number; percent: number } {
  const { bytes } = calculateTotalStorageBytes();
  const usedMB = bytes / (1024 * 1024);
  const maxMB = 500;
  const percent = Math.min(100, Math.round((usedMB / maxMB) * 100));
  return { usedMB, maxMB, percent };
}

export function clearDownloadedData(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.DOWNLOADED_ITEMS);
  } catch (err) {
    console.error('Failed to clear downloaded items', err);
  }
}

export const getDownloadItems = getDownloadedItems;

