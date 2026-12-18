import { gunzipSync } from 'fflate';
import { PageTafsirItem } from '../types/quran';

/**
 * مكتبة التفسير المرخّصة — تُحمَّل عند الطلب فقط من مستودع روح وريحان المستقل
 * ولا تدخل بياناتها حزمة التطبيق أبداً.
 */
export const ROOH_TAFSIR_BASE_URL =
  'https://raw.githubusercontent.com/namat4131-lgtm/rooh-wa-rayhan-tafsir/main';

export const TAFSIR_CACHE_NAME = 'rooh-wa-rayhan-tafsir-v1';
const FETCH_TIMEOUT_MS = 25000;

export const TAFSIR_CENTER_ATTRIBUTION =
  'مركز تفسير للدراسات القرآنية (https://tafsir.net) — CC BY 4.0';

export const MUYASSAR_ATTRIBUTION =
  'التفسير الميسر — مجمع الملك فهد لطباعة المصحف الشريف؛ النص من مركز تفسير للدراسات القرآنية (https://tafsir.net) بترخيص CC BY 4.0';

export const NO_ASBAB_TEXT = 'لا سبب نزول موثقاً لهذه الآية في المصدر';

export const QURTUBI_SUSPENDED_NOTICE =
  'تفسير القرطبي معلّق حقوقياً حالياً: لا يُعرض نصه ولا يُجلب ولا يُخزَّن حتى يثبت إذن مكتوب. يمكنك استخدام التفسير الميسر أو تفاسير السعدي وابن كثير والطبري والبغوي المرخّصة.';

export type LicensedTafsirKey =
  | 'muyassar'
  | 'saadi'
  | 'ibnkathir'
  | 'tabari'
  | 'baghawi'
  | 'irab'
  | 'words'
  | 'asbab';

export type SurahTafsirSlug = 'saadi' | 'ibnkathir' | 'tabari' | 'baghawi' | 'irab' | 'words';

export type WordMeaningPair = [string, string];

export interface LicensedTafsirMeta {
  id: LicensedTafsirKey;
  title: string;
  shortTitle: string;
  author: string;
  attribution: string;
  description: string;
}

export const LICENSED_TAFSIR_CATALOG: LicensedTafsirMeta[] = [
  {
    id: 'muyassar',
    title: 'التفسير الميسر',
    shortTitle: 'الميسر',
    author: 'مجمع الملك فهد لطباعة المصحف الشريف',
    attribution: MUYASSAR_ATTRIBUTION,
    description: 'بيان المعنى الإجمالي للآية بعبارة واضحة ومختصرة من قاعدة مركز تفسير المرخّصة.',
  },
  {
    id: 'saadi',
    title: 'تفسير السعدي',
    shortTitle: 'السعدي',
    author: 'الشيخ عبد الرحمن بن ناصر السعدي',
    attribution: TAFSIR_CENTER_ATTRIBUTION,
    description: 'تيسير الكريم الرحمن في تفسير كلام المنان.',
  },
  {
    id: 'ibnkathir',
    title: 'تفسير ابن كثير',
    shortTitle: 'ابن كثير',
    author: 'الإمام عماد الدين ابن كثير',
    attribution: TAFSIR_CENTER_ATTRIBUTION,
    description: 'تفسير القرآن العظيم بالأحاديث والآثار.',
  },
  {
    id: 'tabari',
    title: 'تفسير الطبري',
    shortTitle: 'الطبري',
    author: 'الإمام محمد بن جرير الطبري',
    attribution: TAFSIR_CENTER_ATTRIBUTION,
    description: 'جامع البيان عن تأويل آي القرآن.',
  },
  {
    id: 'baghawi',
    title: 'تفسير البغوي',
    shortTitle: 'البغوي',
    author: 'الإمام الحسين بن مسعود البغوي',
    attribution: TAFSIR_CENTER_ATTRIBUTION,
    description: 'معالم التنزيل في التفسير.',
  },
  {
    id: 'irab',
    title: 'إعراب القرآن',
    shortTitle: 'الإعراب',
    author: 'مركز تفسير للدراسات القرآنية',
    attribution: TAFSIR_CENTER_ATTRIBUTION,
    description: 'إعراب مفردات الآية وجملها.',
  },
  {
    id: 'words',
    title: 'معاني الكلمات',
    shortTitle: 'معاني الكلمات',
    author: 'مركز تفسير للدراسات القرآنية',
    attribution: TAFSIR_CENTER_ATTRIBUTION,
    description: 'أزواج الكلمة ومعناها بترتيب الآية الكريمة.',
  },
  {
    id: 'asbab',
    title: 'أسباب النزول',
    shortTitle: 'أسباب النزول',
    author: 'مركز تفسير للدراسات القرآنية',
    attribution: TAFSIR_CENTER_ATTRIBUTION,
    description: 'تغطي 201 آية في 50 سورة موثقة في المصدر.',
  },
];

export function getTafsirAttribution(source: string): string {
  return source === 'muyassar' ? MUYASSAR_ATTRIBUTION : TAFSIR_CENTER_ATTRIBUTION;
}

/**
 * تطبيع عرضي فقط: تحويل وسوم <br> إلى أسطر جديدة وحذف وسوم div دون تغيير أي كلمة من نص المصدر.
 */
export function normalizeTafsirDisplayText(raw: string): string {
  if (!raw) return '';
  return raw
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/?div[^>]*>/gi, '')
    .replace(/\r\n/g, '\n')
    .trim();
}

function base64ToUint8Array(base64Text: string): Uint8Array {
  const clean = base64Text.replace(/\s+/g, '');
  if (typeof atob === 'function') {
    const binary = atob(clean);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }
  // Node.js fallback for audit scripts
  return new Uint8Array(Buffer.from(clean, 'base64'));
}

function decodeGzBase64Json<T>(base64Text: string): T {
  const gzBytes = base64ToUint8Array(base64Text);
  const plainBytes = gunzipSync(gzBytes);
  const jsonText = new TextDecoder('utf-8').decode(plainBytes);
  return JSON.parse(jsonText) as T;
}

async function fetchTextWithTimeout(url: string, timeoutMs = FETCH_TIMEOUT_MS): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      mode: 'cors',
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.text();
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('انتهت مهلة تحميل التفسير. تحقق من اتصالك بالإنترنت ثم أعد المحاولة.');
    }
    throw new Error('تعذّر تحميل التفسير من المصدر ولا توجد نسخة محفوظة محلياً. تحقق من الاتصال ثم أعد المحاولة.');
  } finally {
    clearTimeout(timer);
  }
}

async function readCacheText(cacheKey: string): Promise<string | null> {
  if (typeof window === 'undefined' || !('caches' in window)) return null;
  try {
    const cache = await window.caches.open(TAFSIR_CACHE_NAME);
    const match = await cache.match(cacheKey);
    if (match && match.ok) {
      return await match.text();
    }
  } catch {
    // Ignore Cache Storage errors
  }
  return null;
}

async function writeCacheText(cacheKey: string, text: string): Promise<void> {
  if (typeof window === 'undefined' || !('caches' in window)) return;
  try {
    const cache = await window.caches.open(TAFSIR_CACHE_NAME);
    await cache.put(
      cacheKey,
      new Response(text, {
        status: 200,
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'X-Rooh-Cached-At': new Date().toISOString(),
        },
      })
    );
  } catch {
    // Quota or private mode
  }
}

// Memory caches & in-flight deduplication
const surahCache = new Map<string, Record<string, unknown>>();
const surahInFlight = new Map<string, Promise<Record<string, unknown>>>();

let asbabMemoryCache: Record<string, Record<string, string>> | null = null;
let asbabInFlight: Promise<Record<string, Record<string, string>>> | null = null;

let pagesMemoryCache: Record<string, PageTafsirItem[]> | null = null;
let pagesInFlight: Promise<Record<string, PageTafsirItem[]>> | null = null;

export function getSurahTafsirUrl(slug: SurahTafsirSlug, surahNumber: number): string {
  return `${ROOH_TAFSIR_BASE_URL}/data/tafsir/${slug}/${surahNumber}.json.gz.b64`;
}

export function getAsbabUrl(): string {
  return `${ROOH_TAFSIR_BASE_URL}/data/tafsir/asbab/all.json.gz.b64`;
}

export function getMuyassarByPageUrl(): string {
  return `${ROOH_TAFSIR_BASE_URL}/public/data/tafsir-by-page.json`;
}

/**
 * جلب ملف سورة كامل من مصدر مرخص (مع كاش دائم Cache Storage + ذاكرة مؤقتة)
 */
export async function loadSurahTafsirData<T = Record<string, string>>(
  slug: SurahTafsirSlug,
  surahNumber: number
): Promise<T> {
  const memKey = `${slug}:${surahNumber}`;
  const cachedMem = surahCache.get(memKey);
  if (cachedMem) return cachedMem as T;

  const existing = surahInFlight.get(memKey);
  if (existing) return existing as Promise<T>;

  const url = getSurahTafsirUrl(slug, surahNumber);
  const promise = (async () => {
    try {
      let b64 = await readCacheText(url);
      if (!b64) {
        b64 = await fetchTextWithTimeout(url);
        void writeCacheText(url, b64);
      }
      const parsed = decodeGzBase64Json<Record<string, unknown>>(b64);
      surahCache.set(memKey, parsed);
      return parsed;
    } finally {
      surahInFlight.delete(memKey);
    }
  })();

  surahInFlight.set(memKey, promise);
  return promise as Promise<T>;
}

/**
 * جلب أسباب النزول الكاملة (201 آية في 50 سورة) عند الطلب
 */
export async function loadAsbabAll(): Promise<Record<string, Record<string, string>>> {
  if (asbabMemoryCache) return asbabMemoryCache;
  if (asbabInFlight) return asbabInFlight;

  const url = getAsbabUrl();
  asbabInFlight = (async () => {
    try {
      let b64 = await readCacheText(url);
      if (!b64) {
        b64 = await fetchTextWithTimeout(url);
        void writeCacheText(url, b64);
      }
      const parsed = decodeGzBase64Json<Record<string, Record<string, string>>>(b64);
      asbabMemoryCache = parsed;
      return parsed;
    } finally {
      asbabInFlight = null;
    }
  })();

  return asbabInFlight;
}

/**
 * جلب التفسير الميسر بالصفحات (604 صفحات، 6,236 آية) عند الطلب من المستودع المرخص فقط
 */
export async function loadMuyassarPagesMap(): Promise<Record<string, PageTafsirItem[]>> {
  if (pagesMemoryCache) return pagesMemoryCache;
  if (pagesInFlight) return pagesInFlight;

  const url = getMuyassarByPageUrl();
  pagesInFlight = (async () => {
    try {
      let jsonText = await readCacheText(url);
      if (!jsonText) {
        jsonText = await fetchTextWithTimeout(url, 35000);
        void writeCacheText(url, jsonText);
      }
      const parsed = JSON.parse(jsonText) as Record<string, PageTafsirItem[]>;
      pagesMemoryCache = parsed;
      return parsed;
    } finally {
      pagesInFlight = null;
    }
  })();

  return pagesInFlight;
}

/**
 * جلب التفسير الميسر لصفحة محددة (1–604) مع تطبيع عرضي للوسوم فقط
 */
export async function fetchLicensedPageTafsir(pageNumber: number): Promise<PageTafsirItem[]> {
  const pagesMap = await loadMuyassarPagesMap();
  const items = pagesMap[String(pageNumber)];
  if (!Array.isArray(items)) return [];
  return items.map((item) => ({
    ...item,
    tafsir: normalizeTafsirDisplayText(item.tafsir || ''),
  }));
}

/**
 * قراءة فورية من ذاكرة التفسير الميسر إن كانت محمّلة مسبقاً (دون استدعاء شبكة)
 */
export function getCachedMuyassarAyahSync(surahNumber: number, ayahNumber: number): string | null {
  if (!pagesMemoryCache) return null;
  for (const items of Object.values(pagesMemoryCache)) {
    if (!Array.isArray(items)) continue;
    const hit = items.find(
      (item) => item.surahNumber === surahNumber && item.ayahNumber === ayahNumber
    );
    if (hit?.tafsir) return normalizeTafsirDisplayText(hit.tafsir);
  }
  return null;
}

/**
 * قراءة فورية من الذاكرة لأي مصدر سورة إن كان محمّلاً مسبقاً (دون استدعاء شبكة)
 */
export function getCachedSurahTafsirAyahSync(
  slug: SurahTafsirSlug,
  surahNumber: number,
  ayahNumber: number
): string | null {
  const data = surahCache.get(`${slug}:${surahNumber}`);
  if (!data) return null;
  const val = data[String(ayahNumber)];
  if (!val) return null;
  if (slug === 'words' && Array.isArray(val)) {
    return formatWordMeaningsPairs(val as WordMeaningPair[]);
  }
  if (typeof val === 'string') {
    return normalizeTafsirDisplayText(val);
  }
  return null;
}

export function formatWordMeaningsPairs(pairs: WordMeaningPair[]): string {
  if (!Array.isArray(pairs) || pairs.length === 0) return '';
  return pairs
    .filter((p) => Array.isArray(p) && p.length >= 2)
    .map(([word, meaning]) => `• ${normalizeTafsirDisplayText(String(word))}: ${normalizeTafsirDisplayText(String(meaning))}`)
    .join('\n');
}

/**
 * جلب أزواج معاني الكلمات لآية محددة
 */
export async function fetchLicensedWordPairs(
  surahNumber: number,
  ayahNumber: number
): Promise<WordMeaningPair[]> {
  const data = await loadSurahTafsirData<Record<string, WordMeaningPair[]>>('words', surahNumber);
  const raw = data[String(ayahNumber)];
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((p) => Array.isArray(p) && p.length >= 2)
    .map(([w, m]) => [normalizeTafsirDisplayText(String(w)), normalizeTafsirDisplayText(String(m))]);
}

/**
 * جلب نص أي مصدر تفسير مرخّص لآية محددة (الميسر، السعدي، ابن كثير، الطبري، البغوي، الإعراب، معاني الكلمات، أسباب النزول)
 */
export async function fetchLicensedAyahContent(
  source: LicensedTafsirKey,
  surahNumber: number,
  ayahNumber: number,
  pageNumber?: number
): Promise<string> {
  if (source === 'muyassar') {
    if (pageNumber) {
      const pageItems = await fetchLicensedPageTafsir(pageNumber);
      const hit = pageItems.find(
        (item) => item.surahNumber === surahNumber && item.ayahNumber === ayahNumber
      );
      if (hit?.tafsir) return hit.tafsir;
    }
    const pagesMap = await loadMuyassarPagesMap();
    for (const items of Object.values(pagesMap)) {
      if (!Array.isArray(items)) continue;
      const hit = items.find(
        (item) => item.surahNumber === surahNumber && item.ayahNumber === ayahNumber
      );
      if (hit?.tafsir) return normalizeTafsirDisplayText(hit.tafsir);
    }
    return '';
  }

  if (source === 'asbab') {
    const all = await loadAsbabAll();
    const surahObj = all[String(surahNumber)];
    const raw = surahObj?.[String(ayahNumber)];
    if (!raw || !String(raw).trim()) {
      return NO_ASBAB_TEXT;
    }
    return normalizeTafsirDisplayText(String(raw));
  }

  if (source === 'words') {
    const pairs = await fetchLicensedWordPairs(surahNumber, ayahNumber);
    if (pairs.length === 0) return 'لا توجد معاني كلمات مسجلة لهذه الآية في المصدر.';
    return formatWordMeaningsPairs(pairs);
  }

  const data = await loadSurahTafsirData<Record<string, string>>(source, surahNumber);
  const raw = data[String(ayahNumber)];
  if (!raw || !String(raw).trim()) {
    return 'لا يتوفر نص مسجل لهذه الآية في هذا المصدر.';
  }
  return normalizeTafsirDisplayText(String(raw));
}

/**
 * البحث داخل التفسير الميسر المحمّل في الكاش فقط (دون تحميل تلقائي ضخم أثناء الكتابة)
 */
export function getCachedMuyassarPagesSync(): Record<string, PageTafsirItem[]> | null {
  return pagesMemoryCache;
}
