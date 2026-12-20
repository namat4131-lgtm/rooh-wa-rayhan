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
  /** اسم المترجم / الناشر الرسمي */
  translator: string;
  /** اسم المصدر المعتمد (QuranEnc.com حصراً) */
  sourceName: string;
  /** رابط صفحة الترجمة في QuranEnc */
  sourceUrl: string;
  /** معرّف الترجمة الرسمي في QuranEnc */
  transId: string;
  /** رقم الإصدار الرسمي في QuranEnc */
  version: string;
  /** تاريخ آخر تحديث رسمي في QuranEnc */
  lastUpdate: string;
  /** اسم الترخيص الصريح */
  licenseName: string;
  /** رابط نص شروط إعادة النشر الرسمي في QuranEnc */
  licenseUrl: string;
  /** عدد الآيات المتحقّق منها */
  ayahCount: number;
  /** سطر النسبة الظاهر على البطاقة المصدّرة والفيديو */
  editionTitle: string;
  /** وصف مساعد للمستخدم قبل التنزيل */
  statusMessageAr: string;
}

/**
 * اللغات العشر المعتمدة لمستودع التصميم من مصدر واحد موحّد ومرخّص:
 * QuranEnc.com (موسوعة القرآن الكريم — https://quranenc.com/en/home/about)
 *
 * شروط إعادة النشر المعتمدة من QuranEnc:
 * 1) دون أي تعديل أو إضافة أو حذف لنص الترجمة (جرى التحويل إلى JSON وتقسيمها
 *    آيةً آية دون المساس بالنص نفسه).
 * 2) النسبة الواضحة إلى الناشر والمصدر (QuranEnc.com) وذكر رقم إصدار كل ترجمة.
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
    estimatedSizeBytes: 899895,
    translator: 'Rowwad Translation Center',
    sourceName: 'QuranEnc.com',
    sourceUrl: 'https://quranenc.com/en/browse/english_rwwad',
    transId: 'english_rwwad',
    version: '1.0.22',
    lastUpdate: '2026-12-09',
    licenseName: 'QuranEnc Terms of Re-publishing (دون تعديل أو إضافة أو حذف مع النسبة)',
    licenseUrl: 'https://quranenc.com/en/home/about',
    ayahCount: 6236,
    editionTitle: 'Rowwad Translation Center (v1.0.22) — QuranEnc.com',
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
    estimatedSizeBytes: 989140,
    translator: 'Muhammad Isa García',
    sourceName: 'QuranEnc.com',
    sourceUrl: 'https://quranenc.com/en/browse/spanish_garcia',
    transId: 'spanish_garcia',
    version: '1.0.2',
    lastUpdate: '2026-02-26',
    licenseName: 'QuranEnc Terms of Re-publishing (دون تعديل أو إضافة أو حذف مع النسبة)',
    licenseUrl: 'https://quranenc.com/en/home/about',
    ayahCount: 6236,
    editionTitle: 'Muhammad Isa García (v1.0.2) — QuranEnc.com',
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
    estimatedSizeBytes: 1069673,
    translator: 'Rachid Maach (Rashid Ma’ash)',
    sourceName: 'QuranEnc.com',
    sourceUrl: 'https://quranenc.com/en/browse/french_rashid',
    transId: 'french_rashid',
    version: '1.0.3',
    lastUpdate: '2026-06-21',
    licenseName: 'QuranEnc Terms of Re-publishing (دون تعديل أو إضافة أو حذف مع النسبة)',
    licenseUrl: 'https://quranenc.com/en/home/about',
    ayahCount: 6236,
    editionTitle: 'Rachid Maach (v1.0.3) — QuranEnc.com',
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
    estimatedSizeBytes: 1480374,
    translator: 'Rowwad Translation Center',
    sourceName: 'QuranEnc.com',
    sourceUrl: 'https://quranenc.com/en/browse/russian_rwwad',
    transId: 'russian_rwwad',
    version: '1.0.1',
    lastUpdate: '2026-03-29',
    licenseName: 'QuranEnc Terms of Re-publishing (دون تعديل أو إضافة أو حذف مع النسبة)',
    licenseUrl: 'https://quranenc.com/en/home/about',
    ayahCount: 6236,
    editionTitle: 'Rowwad Translation Center (v1.0.1) — QuranEnc.com',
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
    estimatedSizeBytes: 811415,
    translator: 'Muhammad Makeen (مراجعة Muhammad Sulaiman)',
    sourceName: 'QuranEnc.com',
    sourceUrl: 'https://quranenc.com/en/browse/chinese_suliman',
    transId: 'chinese_suliman',
    version: '1.0.8',
    lastUpdate: '2025-10-09',
    licenseName: 'QuranEnc Terms of Re-publishing (دون تعديل أو إضافة أو حذف مع النسبة)',
    licenseUrl: 'https://quranenc.com/en/home/about',
    ayahCount: 6236,
    editionTitle: 'Muhammad Makeen / Muhammad Sulaiman (v1.0.8) — QuranEnc.com',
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
    estimatedSizeBytes: 1152539,
    translator: 'Indonesian Ministry of Religious Affairs (إشراف Rowwad)',
    sourceName: 'QuranEnc.com',
    sourceUrl: 'https://quranenc.com/en/browse/indonesian_affairs',
    transId: 'indonesian_affairs',
    version: '1.0.1',
    lastUpdate: '2025-06-23',
    licenseName: 'QuranEnc Terms of Re-publishing (دون تعديل أو إضافة أو حذف مع النسبة)',
    licenseUrl: 'https://quranenc.com/en/home/about',
    ayahCount: 6236,
    editionTitle: 'Indonesian Ministry of Religious Affairs (v1.0.1) — QuranEnc.com',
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
    estimatedSizeBytes: 1507496,
    translator: 'Muhammad Ibrahim Junagarhi (إشراف Rowwad)',
    sourceName: 'QuranEnc.com',
    sourceUrl: 'https://quranenc.com/en/browse/urdu_junagarhi',
    transId: 'urdu_junagarhi',
    version: '1.1.3',
    lastUpdate: '2025-08-13',
    licenseName: 'QuranEnc Terms of Re-publishing (دون تعديل أو إضافة أو حذف مع النسبة)',
    licenseUrl: 'https://quranenc.com/en/home/about',
    ayahCount: 6236,
    editionTitle: 'Muhammad Ibrahim Junagarhi (v1.1.3) — QuranEnc.com',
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
    estimatedSizeBytes: 943113,
    translator: 'Rowwad Translation Center',
    sourceName: 'QuranEnc.com',
    sourceUrl: 'https://quranenc.com/en/browse/turkish_rwwad',
    transId: 'turkish_rwwad',
    version: '1.0.4',
    lastUpdate: '2025-09-28',
    licenseName: 'QuranEnc Terms of Re-publishing (دون تعديل أو إضافة أو حذف مع النسبة)',
    licenseUrl: 'https://quranenc.com/en/home/about',
    ayahCount: 6236,
    editionTitle: 'Rowwad Translation Center (v1.0.4) — QuranEnc.com',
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
    estimatedSizeBytes: 1708522,
    translator: 'Muhammad Salih Bamoki (إشراف Rowwad)',
    sourceName: 'QuranEnc.com',
    sourceUrl: 'https://quranenc.com/en/browse/kurdish_bamoki',
    transId: 'kurdish_bamoki',
    version: '1.1.1',
    lastUpdate: '2023-02-16',
    licenseName: 'QuranEnc Terms of Re-publishing (دون تعديل أو إضافة أو حذف مع النسبة)',
    licenseUrl: 'https://quranenc.com/en/home/about',
    ayahCount: 6236,
    editionTitle: 'Muhammad Salih Bamoki (v1.1.1) — QuranEnc.com',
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
    estimatedSizeBytes: 914656,
    translator: 'Rowwad Translation Center',
    sourceName: 'QuranEnc.com',
    sourceUrl: 'https://quranenc.com/en/browse/swedish_rwwad',
    transId: 'swedish_rwwad',
    version: '1.0.2',
    lastUpdate: '2026-06-28',
    licenseName: 'QuranEnc Terms of Re-publishing (دون تعديل أو إضافة أو حذف مع النسبة)',
    licenseUrl: 'https://quranenc.com/en/home/about',
    ayahCount: 6236,
    editionTitle: 'Rowwad Translation Center (v1.0.2) — QuranEnc.com',
    statusMessageAr:
      'اضغط «تنزيل الترجمة» بالأسفل لحفظ السويدية (6,236 آية) للعمل بدون إنترنت.',
  },
];

const SELECTED_LANG_STORAGE_KEY = 'rwr_studio_translation_lang_v1';
const IDB_DB_NAME = 'rwr_studio_translations_v3';
const IDB_STORE_NAME = 'packs';

interface StoredTranslationPack {
  id: Exclude<KingFahdTranslationLangId, 'none'>;
  transId?: string;
  version?: string;
  sourceName?: string;
  sizeBytes: number;
  downloadedAt: number;
  editionTitle: string;
  /** مفاتيح بصيغة `${surah}:${ayah}` */
  verses: Record<string, string>;
}

const LEGACY_IDB_NAMES = [
  'rwr_king_fahd_translations_v1',
  'rwr_studio_translations_v2',
];

const memoryPackCache = new Map<string, StoredTranslationPack>();

export function isStoredPackValidForSpec(
  record: Partial<StoredTranslationPack> | null | undefined,
  spec: KingFahdTranslationSpec
): boolean {
  if (!record || !record.verses || typeof record.verses !== 'object') return false;
  if (record.transId !== spec.transId) return false;
  if (record.version !== spec.version) return false;
  if (record.sourceName !== spec.sourceName) return false;
  const edLower = (record.editionTitle || '').toLowerCase();
  if (edLower.includes('tanzil') || edLower.includes('bernström') || edLower.includes('bernstrom')) {
    return false;
  }
  return Object.keys(record.verses).length >= spec.ayahCount;
}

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

/**
 * يحذف أي قواعد بيانات قديمة وأي حزم محفوظة محلياً لا تطابق بصمة QuranEnc الحالية
 * (معرّف الترجمة + رقم الإصدار + المصدر). يعيد قائمة اللغات التي أُزيلت لإشعار المستخدم.
 */
export async function purgeOutdatedTranslationPacks(): Promise<
  Exclude<KingFahdTranslationLangId, 'none'>[]
> {
  const purged: Exclude<KingFahdTranslationLangId, 'none'>[] = [];
  if (typeof indexedDB === 'undefined') return purged;

  // حذف قواعد البيانات القديمة كلياً
  for (const oldName of LEGACY_IDB_NAMES) {
    try {
      indexedDB.deleteDatabase(oldName);
    } catch {
      // ignore
    }
  }

  try {
    const db = await openTranslationDb();
    const allRecords = await new Promise<StoredTranslationPack[]>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE_NAME, 'readonly');
      const req = tx.objectStore(IDB_STORE_NAME).getAll();
      req.onsuccess = () => resolve((req.result as StoredTranslationPack[]) || []);
      req.onerror = () => reject(req.error);
    });

    const toDelete: Exclude<KingFahdTranslationLangId, 'none'>[] = [];
    for (const rec of allRecords) {
      const spec = getTranslationSpec(rec.id);
      if (!spec || !isStoredPackValidForSpec(rec, spec)) {
        toDelete.push(rec.id);
        memoryPackCache.delete(rec.id);
      }
    }

    if (toDelete.length > 0) {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(IDB_STORE_NAME, 'readwrite');
        const store = tx.objectStore(IDB_STORE_NAME);
        for (const id of toDelete) {
          store.delete(id);
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      purged.push(...toDelete);
    }
    db.close();
  } catch {
    // ignore IDB errors
  }

  return purged;
}

export async function getDownloadedTranslationInfo(
  langId: Exclude<KingFahdTranslationLangId, 'none'>
): Promise<{
  downloaded: boolean;
  sizeBytes: number;
  downloadedAt: number | null;
  invalidated?: boolean;
}> {
  const spec = getTranslationSpec(langId);
  if (!spec) {
    return { downloaded: false, sizeBytes: 0, downloadedAt: null };
  }

  const cached = memoryPackCache.get(langId);
  if (cached) {
    if (isStoredPackValidForSpec(cached, spec)) {
      return {
        downloaded: true,
        sizeBytes: cached.sizeBytes,
        downloadedAt: cached.downloadedAt,
      };
    }
    await deleteKingFahdTranslationPack(langId);
    return { downloaded: false, sizeBytes: 0, downloadedAt: null, invalidated: true };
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

    if (record) {
      if (isStoredPackValidForSpec(record, spec)) {
        memoryPackCache.set(langId, record);
        return {
          downloaded: true,
          sizeBytes: record.sizeBytes,
          downloadedAt: record.downloadedAt,
        };
      }
      // حزمة قديمة أو من مصدر غير مطابق: احذفها فوراً ولا تعرضها أبداً
      await deleteKingFahdTranslationPack(langId);
      return { downloaded: false, sizeBytes: 0, downloadedAt: null, invalidated: true };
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
  if (!pack || !isStoredPackValidForSpec(pack, spec)) {
    const info = await getDownloadedTranslationInfo(langId);
    if (!info.downloaded) return null;
    pack = memoryPackCache.get(langId);
  }
  if (!pack || !isStoredPackValidForSpec(pack, spec)) return null;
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
    const res = await fetch(spec.packUrl, { signal: options?.signal, cache: 'no-cache' });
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
    const parsed = JSON.parse(text) as {
      transId?: string;
      version?: string;
      source?: string;
      verses?: Record<string, string>;
    };
    if (!parsed || typeof parsed.verses !== 'object' || !parsed.verses) {
      return {
        ok: false,
        sizeBytes: 0,
        error: 'بنية حزمة الترجمة غير صالحة.',
      };
    }
    if (
      parsed.transId !== spec.transId ||
      parsed.version !== spec.version ||
      Object.keys(parsed.verses).length < spec.ayahCount
    ) {
      return {
        ok: false,
        sizeBytes: 0,
        error: 'بصمة حزمة الترجمة لا تطابق إصدار QuranEnc المعتمد.',
      };
    }
    const record: StoredTranslationPack = {
      id: langId,
      transId: spec.transId,
      version: spec.version,
      sourceName: spec.sourceName,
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
