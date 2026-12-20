export type KingFahdTranslationLangId =
  | 'none'
  | 'en'
  | 'es'
  | 'fr'
  | 'ru'
  | 'zh'
  | 'id'
  | 'ur'
  | 'tr'
  | 'ku'
  | 'sv';

export interface KingFahdTranslationSpec {
  id: Exclude<KingFahdTranslationLangId, 'none'>;
  nameAr: string;
  nativeName: string;
  dir: 'ltr' | 'rtl';
  /** هل تتوفر الحزمة الرقمية المرخّصة مقسّمة آيةً آية (6,236 آية)؟ */
  available: boolean;
  /** مسار الحزمة الثابتة المستضافة داخل المشروع (تُنزَّل عند الطلب فقط ولا تُدمج مع حزمة JS) */
  packUrl: string | null;
  /** الحجم الفعلي الدقيق للحزمة بالبايت ليُعرض للمستخدم قبل التنزيل */
  estimatedSizeBytes: number;
  /** اسم المترجم / الجهة المعدّة للترجمة */
  translator: string;
  /** اسم المصدر المعتمد */
  sourceName: string;
  /** رابط المصدر / صفحة الترجمة */
  sourceUrl: string;
  /** معرّف الإصدار لدى المصدر */
  transId: string;
  /** اسم الترخيص الصريح */
  licenseName: string;
  /** رابط نص الترخيص الرسمي */
  licenseUrl: string;
  /** عدد الآيات المتحقّق منها */
  ayahCount: number;
  /** سطر النسبة الظاهر على البطاقة المصدّرة والفيديو (صادق بلا ادعاء مجمع الملك فهد) */
  editionTitle: string;
  /** وصف مساعد للمستخدم قبل التنزيل */
  statusMessageAr: string;
}

/**
 * اللغات العشر المعتمدة لمستودع التصميم من مصادر مرخّصة ومحقّقة:
 * نظراً لعدم توفر ملفات مجمع الملك فهد الرقمية حالياً على بوابته الرسمية
 * (بطاقة الترجمات «قريباً» وروابط PDF القديمة 404/403)، اعتمد المالك مصادر بديلة
 * مرخّصة صراحةً بعد قراءة شروطها:
 * - Tanzil Project (https://tanzil.net/trans/): للاستخدام غير التجاري مع رابط
 *   رجوع إلزامي إلى صفحة الترجمات عند استخدام أكثر من 3 ترجمات (8 لغات).
 * - QuranEnc.com (https://quranenc.com/en/home/about): إذن صريح بالتنزيل وإعادة
 *   النشر دون تعديل أو إضافة أو حذف مع النسبة إلى الناشر والمصدر QuranEnc.com
 *   (الكردية السورانية kurdish_bamoki v1.1.1، والصينية chinese_makin v1.0.2).
 *
 * كل لغة محفوظة كملف مستقل في /public/translations/<lang>.json (6,236 آية
 * مطابقة 100% لملف public/data/quran.json) ولا تُحمّل إلا عند طلب المستخدم.
 */
export const KING_FAHD_TRANSLATIONS: KingFahdTranslationSpec[] = [
  {
    id: 'en',
    nameAr: 'الإنجليزية',
    nativeName: 'English',
    dir: 'ltr',
    available: true,
    packUrl: '/translations/en.json',
    estimatedSizeBytes: 926457,
    translator: 'Saheeh International',
    sourceName: 'Tanzil Project',
    sourceUrl: 'https://tanzil.net/trans/',
    transId: 'en.sahih',
    licenseName: 'Tanzil Translations Terms of Use (غير تجاري مع رابط نسبة)',
    licenseUrl: 'https://tanzil.net/trans/',
    ayahCount: 6236,
    editionTitle: 'Saheeh International — Tanzil Project',
    statusMessageAr:
      'اضغط «تنزيل الترجمة» بالأسفل لحفظ الإنجليزية (6,236 آية) للعمل بدون إنترنت.',
  },
  {
    id: 'es',
    nameAr: 'الإسبانية',
    nativeName: 'Español',
    dir: 'ltr',
    available: true,
    packUrl: '/translations/es.json',
    estimatedSizeBytes: 954359,
    translator: 'Muhammad Isa García',
    sourceName: 'Tanzil Project',
    sourceUrl: 'https://tanzil.net/trans/',
    transId: 'es.garcia',
    licenseName: 'Tanzil Translations Terms of Use (غير تجاري مع رابط نسبة)',
    licenseUrl: 'https://tanzil.net/trans/',
    ayahCount: 6236,
    editionTitle: 'Muhammad Isa García — Tanzil Project',
    statusMessageAr:
      'اضغط «تنزيل الترجمة» بالأسفل لحفظ الإسبانية (6,236 آية) للعمل بدون إنترنت.',
  },
  {
    id: 'fr',
    nameAr: 'الفرنسية',
    nativeName: 'Français',
    dir: 'ltr',
    available: true,
    packUrl: '/translations/fr.json',
    estimatedSizeBytes: 973086,
    translator: 'Muhammad Hamidullah',
    sourceName: 'Tanzil Project',
    sourceUrl: 'https://tanzil.net/trans/',
    transId: 'fr.hamidullah',
    licenseName: 'Tanzil Translations Terms of Use (غير تجاري مع رابط نسبة)',
    licenseUrl: 'https://tanzil.net/trans/',
    ayahCount: 6236,
    editionTitle: 'Muhammad Hamidullah — Tanzil Project',
    statusMessageAr:
      'اضغط «تنزيل الترجمة» بالأسفل لحفظ الفرنسية (6,236 آية) للعمل بدون إنترنت.',
  },
  {
    id: 'ru',
    nameAr: 'الروسية',
    nativeName: 'Русский',
    dir: 'ltr',
    available: true,
    packUrl: '/translations/ru.json',
    estimatedSizeBytes: 1479323,
    translator: 'Elmir Kuliev',
    sourceName: 'Tanzil Project',
    sourceUrl: 'https://tanzil.net/trans/',
    transId: 'ru.kuliev',
    licenseName: 'Tanzil Translations Terms of Use (غير تجاري مع رابط نسبة)',
    licenseUrl: 'https://tanzil.net/trans/',
    ayahCount: 6236,
    editionTitle: 'Elmir Kuliev — Tanzil Project',
    statusMessageAr:
      'اضغط «تنزيل الترجمة» بالأسفل لحفظ الروسية (6,236 آية) للعمل بدون إنترنت.',
  },
  {
    id: 'zh',
    nameAr: 'الصينية',
    nativeName: '中文',
    dir: 'ltr',
    available: true,
    packUrl: '/translations/zh.json',
    estimatedSizeBytes: 802736,
    translator: 'Muhammad Makeen (Ma Jian)',
    sourceName: 'QuranEnc.com',
    sourceUrl: 'https://quranenc.com/en/browse/chinese_makin',
    transId: 'chinese_makin',
    licenseName: 'QuranEnc Terms of Re-publishing (دون تعديل مع النسبة للمصدر)',
    licenseUrl: 'https://quranenc.com/en/home/about',
    ayahCount: 6236,
    editionTitle: 'Muhammad Makeen (Ma Jian) — QuranEnc.com',
    statusMessageAr:
      'اضغط «تنزيل الترجمة» بالأسفل لحفظ الصينية (6,236 آية) للعمل بدون إنترنت.',
  },
  {
    id: 'id',
    nameAr: 'الإندونيسية',
    nativeName: 'Bahasa Indonesia',
    dir: 'ltr',
    available: true,
    packUrl: '/translations/id.json',
    estimatedSizeBytes: 1187799,
    translator: 'Indonesian Ministry of Religious Affairs',
    sourceName: 'Tanzil Project',
    sourceUrl: 'https://tanzil.net/trans/',
    transId: 'id.indonesian',
    licenseName: 'Tanzil Translations Terms of Use (غير تجاري مع رابط نسبة)',
    licenseUrl: 'https://tanzil.net/trans/',
    ayahCount: 6236,
    editionTitle: 'Indonesian Ministry of Religious Affairs — Tanzil Project',
    statusMessageAr:
      'اضغط «تنزيل الترجمة» بالأسفل لحفظ الإندونيسية (6,236 آية) للعمل بدون إنترنت.',
  },
  {
    id: 'ur',
    nameAr: 'الأردية',
    nativeName: 'اردو',
    dir: 'rtl',
    available: true,
    packUrl: '/translations/ur.json',
    estimatedSizeBytes: 1476227,
    translator: 'Muhammad Junagarhi',
    sourceName: 'Tanzil Project',
    sourceUrl: 'https://tanzil.net/trans/',
    transId: 'ur.junagarhi',
    licenseName: 'Tanzil Translations Terms of Use (غير تجاري مع رابط نسبة)',
    licenseUrl: 'https://tanzil.net/trans/',
    ayahCount: 6236,
    editionTitle: 'Muhammad Junagarhi — Tanzil Project',
    statusMessageAr:
      'اضغط «تنزيل الترجمة» بالأسفل لحفظ الأردية (6,236 آية) للعمل بدون إنترنت.',
  },
  {
    id: 'tr',
    nameAr: 'التركية',
    nativeName: 'Türkçe',
    dir: 'ltr',
    available: true,
    packUrl: '/translations/tr.json',
    estimatedSizeBytes: 973176,
    translator: 'Elmalılı Hamdi Yazır',
    sourceName: 'Tanzil Project',
    sourceUrl: 'https://tanzil.net/trans/',
    transId: 'tr.yazir',
    licenseName: 'Tanzil Translations Terms of Use (غير تجاري مع رابط نسبة)',
    licenseUrl: 'https://tanzil.net/trans/',
    ayahCount: 6236,
    editionTitle: 'Elmalılı Hamdi Yazır — Tanzil Project',
    statusMessageAr:
      'اضغط «تنزيل الترجمة» بالأسفل لحفظ التركية (6,236 آية) للعمل بدون إنترنت.',
  },
  {
    id: 'ku',
    nameAr: 'الكردية السورانية',
    nativeName: 'کوردیی سۆرانی',
    dir: 'rtl',
    available: true,
    packUrl: '/translations/ku.json',
    estimatedSizeBytes: 1708446,
    translator: 'Muhammad Salih Bamoki (إشراف Rowwad Translation Center)',
    sourceName: 'QuranEnc.com',
    sourceUrl: 'https://quranenc.com/en/browse/kurdish_bamoki',
    transId: 'kurdish_bamoki',
    licenseName: 'QuranEnc Terms of Re-publishing (دون تعديل مع النسبة للمصدر)',
    licenseUrl: 'https://quranenc.com/en/home/about',
    ayahCount: 6236,
    editionTitle: 'Muhammad Salih Bamoki — QuranEnc.com',
    statusMessageAr:
      'اضغط «تنزيل الترجمة» بالأسفل لحفظ الكردية السورانية (6,236 آية) للعمل بدون إنترنت.',
  },
  {
    id: 'sv',
    nameAr: 'السويدية',
    nativeName: 'Svenska',
    dir: 'ltr',
    available: true,
    packUrl: '/translations/sv.json',
    estimatedSizeBytes: 1055469,
    translator: 'Knut Bernström',
    sourceName: 'Tanzil Project',
    sourceUrl: 'https://tanzil.net/trans/',
    transId: 'sv.bernstrom',
    licenseName: 'Tanzil Translations Terms of Use (غير تجاري مع رابط نسبة)',
    licenseUrl: 'https://tanzil.net/trans/',
    ayahCount: 6236,
    editionTitle: 'Knut Bernström — Tanzil Project',
    statusMessageAr:
      'اضغط «تنزيل الترجمة» بالأسفل لحفظ السويدية (6,236 آية) للعمل بدون إنترنت.',
  },
];

const SELECTED_LANG_STORAGE_KEY = 'rwr_studio_translation_lang_v1';
const IDB_DB_NAME = 'rwr_studio_translations_v2';
const IDB_STORE_NAME = 'packs';

interface StoredTranslationPack {
  id: Exclude<KingFahdTranslationLangId, 'none'>;
  sizeBytes: number;
  downloadedAt: number;
  editionTitle: string;
  /** مفاتيح بصيغة `${surah}:${ayah}` */
  verses: Record<string, string>;
}

const memoryPackCache = new Map<string, StoredTranslationPack>();

export function getTranslationSpec(
  langId: KingFahdTranslationLangId
): KingFahdTranslationSpec | null {
  if (langId === 'none') return null;
  return KING_FAHD_TRANSLATIONS.find((l) => l.id === langId) || null;
}

export function getSavedStudioTranslationLang(): KingFahdTranslationLangId {
  try {
    const raw = localStorage.getItem(SELECTED_LANG_STORAGE_KEY);
    if (!raw || raw === 'none') return 'none';
    if (KING_FAHD_TRANSLATIONS.some((l) => l.id === raw)) {
      return raw as KingFahdTranslationLangId;
    }
  } catch {
    // ignore storage errors
  }
  return 'none';
}

export function saveStudioTranslationLang(langId: KingFahdTranslationLangId): void {
  try {
    localStorage.setItem(SELECTED_LANG_STORAGE_KEY, langId);
  } catch {
    // ignore storage errors
  }
}

export function formatBytesAr(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return 'غير محدد';
  if (bytes < 1024) return `${bytes} بايت`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} ك.ب`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} م.ب`;
}

function openTranslationDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB غير مدعوم'));
      return;
    }
    const req = indexedDB.open(IDB_DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE_NAME)) {
        db.createObjectStore(IDB_STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('تعذّر فتح مخزن الترجمات'));
  });
}

export async function getDownloadedTranslationInfo(
  langId: Exclude<KingFahdTranslationLangId, 'none'>
): Promise<{ downloaded: boolean; sizeBytes: number; downloadedAt: number | null }> {
  const cached = memoryPackCache.get(langId);
  if (cached) {
    return {
      downloaded: true,
      sizeBytes: cached.sizeBytes,
      downloadedAt: cached.downloadedAt,
    };
  }
  try {
    const db = await openTranslationDb();
    const record = await new Promise<StoredTranslationPack | undefined>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE_NAME, 'readonly');
      const store = tx.objectStore(IDB_STORE_NAME);
      const req = store.get(langId);
      req.onsuccess = () => resolve(req.result as StoredTranslationPack | undefined);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (record && record.verses) {
      memoryPackCache.set(langId, record);
      return {
        downloaded: true,
        sizeBytes: record.sizeBytes,
        downloadedAt: record.downloadedAt,
      };
    }
  } catch {
    // ignore IDB read failures
  }
  return { downloaded: false, sizeBytes: 0, downloadedAt: null };
}

export async function getTranslatedAyahOffline(
  langId: KingFahdTranslationLangId,
  surahNumber: number,
  ayahNumber: number
): Promise<string | null> {
  if (langId === 'none') return null;
  const spec = getTranslationSpec(langId);
  if (!spec || !spec.available) return null;

  let pack = memoryPackCache.get(langId);
  if (!pack) {
    await getDownloadedTranslationInfo(langId);
    pack = memoryPackCache.get(langId);
  }
  if (!pack) return null;
  return pack.verses[`${surahNumber}:${ayahNumber}`] || null;
}

export async function downloadKingFahdTranslationPack(
  langId: Exclude<KingFahdTranslationLangId, 'none'>,
  options?: { signal?: AbortSignal; onProgress?: (pct: number) => void }
): Promise<{ ok: boolean; sizeBytes: number; error?: string }> {
  const spec = getTranslationSpec(langId);
  if (!spec) {
    return { ok: false, sizeBytes: 0, error: 'اللغة غير معروفة.' };
  }
  if (!spec.available || !spec.packUrl) {
    return {
      ok: false,
      sizeBytes: 0,
      error: spec.statusMessageAr,
    };
  }

  try {
    options?.onProgress?.(5);
    const res = await fetch(spec.packUrl, { signal: options?.signal });
    if (!res.ok) {
      return {
        ok: false,
        sizeBytes: 0,
        error: 'تعذّر تنزيل حزمة الترجمة حالياً. تحقّق من الاتصال وحاول مجدداً.',
      };
    }
    const text = await res.text();
    const sizeBytes = new Blob([text]).size;
    options?.onProgress?.(75);
    const parsed = JSON.parse(text) as { verses?: Record<string, string> };
    if (!parsed || typeof parsed.verses !== 'object' || !parsed.verses) {
      return {
        ok: false,
        sizeBytes: 0,
        error: 'بنية حزمة الترجمة غير صالحة.',
      };
    }
    const record: StoredTranslationPack = {
      id: langId,
      sizeBytes,
      downloadedAt: Date.now(),
      editionTitle: spec.editionTitle,
      verses: parsed.verses,
    };
    const db = await openTranslationDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE_NAME, 'readwrite');
      tx.objectStore(IDB_STORE_NAME).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    memoryPackCache.set(langId, record);
    options?.onProgress?.(100);
    return { ok: true, sizeBytes };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return { ok: false, sizeBytes: 0, error: 'تم إلغاء التنزيل.' };
    }
    return {
      ok: false,
      sizeBytes: 0,
      error: 'تعذّر تنزيل الترجمة أو حفظها على الجهاز.',
    };
  }
}

export async function deleteKingFahdTranslationPack(
  langId: Exclude<KingFahdTranslationLangId, 'none'>
): Promise<boolean> {
  memoryPackCache.delete(langId);
  try {
    const db = await openTranslationDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE_NAME, 'readwrite');
      tx.objectStore(IDB_STORE_NAME).delete(langId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    return true;
  } catch {
    return false;
  }
}
