import { gunzipSync } from 'fflate';
import { CANONICAL_BOOKS, HadithBookId, HadithBookMeta } from '../data/canonicalHadiths';

/**
 * المصدر الرسمي الوحيد لبيانات كتب الحديث الثمانية — مستودع تطبيق «روح وريحان» فقط
 */
const ROOH_HADITH_BASE_URL =
  'https://raw.githubusercontent.com/namat4131-lgtm/rooh-wa-rayhan/main/data/hadith';

const HADITH_CACHE_NAME = 'rooh-wa-rayhan-hadith-v1';

export type HadithRepoSlug =
  | 'bukhari'
  | 'muslim'
  | 'abu-dawud'
  | 'tirmidhi'
  | 'nasai'
  | 'ibn-majah'
  | 'malik'
  | 'ahmad';

export const BOOK_ID_TO_REPO_SLUG: Record<HadithBookId, HadithRepoSlug> = {
  bukhari: 'bukhari',
  muslim: 'muslim',
  abudawud: 'abu-dawud',
  tirmidhi: 'tirmidhi',
  nasai: 'nasai',
  ibnmajah: 'ibn-majah',
  malik: 'malik',
  ahmad: 'ahmad',
};

export const REPO_SLUG_TO_BOOK_ID: Record<HadithRepoSlug, HadithBookId> = {
  bukhari: 'bukhari',
  muslim: 'muslim',
  'abu-dawud': 'abudawud',
  tirmidhi: 'tirmidhi',
  nasai: 'nasai',
  'ibn-majah': 'ibnmajah',
  malik: 'malik',
  ahmad: 'ahmad',
};

export interface HadithRouteNode {
  name: string;
  roleKind?: string;
  subtitle?: string;
  transmissionLabel?: string;
}

export interface HadithRoute {
  routeHash?: string;
  label?: string;
  rawSegment?: string;
  nodes?: HadithRouteNode[];
}

export interface HadithScholarRuling {
  scholar: string;
  rulingAr: string;
  rawGrade?: string;
  source?: string;
}

export interface RepoHadithRecord {
  bookId: string;
  idInBook: number;
  chapterId?: number;
  chapterTitleAr?: string;
  status?: string;
  routesCount?: number;
  routes?: HadithRoute[];
  excerpt?: string;
  primaryGrade?: string;
  primaryGradeLabelAr?: string;
  scholarRulings?: HadithScholarRuling[];
  gradeReasonAr?: string;
  companionNameAr?: string;
  hasDisagreement?: boolean;
}

export interface RepoHadithBookFile {
  bookId: string;
  bookTitleAr: string;
  isSahihain?: boolean;
  totalHadiths: number;
  recordsByIdInBook: Record<string, RepoHadithRecord>;
}

export interface RepoHadithChapterSummary {
  id: number;
  titleAr: string;
  count: number;
}

export interface LoadedHadithBook {
  bookId: HadithBookId;
  meta: HadithBookMeta;
  bookTitleAr: string;
  totalHadiths: number;
  records: RepoHadithRecord[];
  recordsByIdInBook: Record<string, RepoHadithRecord>;
  chapters: RepoHadithChapterSummary[];
}

export interface RepoHadithIndexEntry {
  b: string;
  n: number;
  c?: number;
  g?: string;
  gl?: string;
  st?: string;
  rc?: number;
  ex?: string;
  ct?: string;
  cm?: string;
  ss?: string;
}

export interface CrossBookSearchResult {
  bookId: HadithBookId;
  bookNameAr: string;
  shortNameAr: string;
  hadithNumber: number;
  chapterTitleAr?: string;
  companionNameAr?: string;
  excerpt: string;
  gradeLabelAr?: string;
  scholarSummary?: string;
  score: number;
}

const memoryBookCache = new Map<HadithBookId, LoadedHadithBook>();
const memoryIndexCache = new Map<HadithBookId, RepoHadithIndexEntry[]>();
const inFlightBookLoads = new Map<HadithBookId, Promise<LoadedHadithBook>>();
const inFlightIndexLoads = new Map<HadithBookId, Promise<RepoHadithIndexEntry[]>>();

export function getBookFileUrl(bookId: HadithBookId): string {
  const slug = BOOK_ID_TO_REPO_SLUG[bookId];
  return `${ROOH_HADITH_BASE_URL}/book-${slug}.json.gz`;
}

export function getBookIndexFileUrl(bookId: HadithBookId): string {
  const slug = BOOK_ID_TO_REPO_SLUG[bookId];
  return `${ROOH_HADITH_BASE_URL}/book-index-${slug}.json.gz`;
}

export function normalizeArabicForSearch(text: string): string {
  return text
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u200E\u200F]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function cleanHadithDisplayText(text?: string): string {
  if (!text) return '';
  return text.replace(/[\u200E\u200F]/g, '').replace(/\s+/g, ' ').trim();
}

function isGzipBytes(bytes: Uint8Array): boolean {
  return bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b;
}

async function decompressBytesToText(bytes: Uint8Array): Promise<string> {
  if (!isGzipBytes(bytes)) {
    return new TextDecoder('utf-8').decode(bytes);
  }

  // استخدام DecompressionStream الأصلي في المتصفح لسرعة فك الضغط، مع بديل fflate للتوافق الشامل
  if (typeof DecompressionStream !== 'undefined') {
    try {
      const ds = new DecompressionStream('gzip');
      const copy = new Uint8Array(bytes.byteLength);
      copy.set(bytes);
      const stream = new Blob([copy]).stream().pipeThrough(ds);
      return await new Response(stream).text();
    } catch {
      // fallback to fflate below
    }
  }

  const decompressed = gunzipSync(bytes);
  return new TextDecoder('utf-8').decode(decompressed);
}

async function fetchGzJsonWithBrowserCache<T>(url: string, signal?: AbortSignal): Promise<T> {
  let cache: Cache | null = null;
  if (typeof window !== 'undefined' && 'caches' in window) {
    try {
      cache = await window.caches.open(HADITH_CACHE_NAME);
      const cachedRes = await cache.match(url);
      if (cachedRes && cachedRes.ok) {
        const cachedBytes = new Uint8Array(await cachedRes.arrayBuffer());
        const jsonText = await decompressBytesToText(cachedBytes);
        return JSON.parse(jsonText) as T;
      }
    } catch {
      // تجاهل أخطاء التخزين المؤقت والانتقال للجلب من الشبكة
    }
  }

  const response = await fetch(url, {
    signal,
    mode: 'cors',
    cache: 'force-cache',
  });

  if (!response.ok) {
    throw new Error(`تعذّر تحميل ملف البيانات (${response.status})`);
  }

  const rawBuffer = await response.arrayBuffer();
  const rawBytes = new Uint8Array(rawBuffer);

  // تخزين الملف المضغوط مؤقتاً في المتصفح (Cache Storage) لتفادي إعادة التحميل
  if (cache) {
    try {
      await cache.put(
        url,
        new Response(rawBuffer.slice(0), {
          status: 200,
          headers: {
            'Content-Type': 'application/octet-stream',
            'X-Rooh-Cached-At': new Date().toISOString(),
          },
        })
      );
    } catch {
      // قد يكون المتصفح في وضع خاص أو مساحة التخزين ممتلئة
    }
  }

  const jsonText = await decompressBytesToText(rawBytes);
  return JSON.parse(jsonText) as T;
}

/**
 * جلب كتاب حديث واحد عند فتح أيقونته فقط وفك ضغطه وتخزينه مؤقتاً في المتصفح
 */
export async function loadHadithBook(
  bookId: HadithBookId,
  signal?: AbortSignal
): Promise<LoadedHadithBook> {
  const cached = memoryBookCache.get(bookId);
  if (cached) return cached;

  const existingPromise = inFlightBookLoads.get(bookId);
  if (existingPromise) return existingPromise;

  const meta = CANONICAL_BOOKS.find((b) => b.id === bookId) || CANONICAL_BOOKS[0];
  const url = getBookFileUrl(bookId);

  const loadPromise = (async () => {
    try {
      const rawFile = await fetchGzJsonWithBrowserCache<RepoHadithBookFile>(url, signal);
      const recordsMap = rawFile.recordsByIdInBook || {};
      const records = Object.values(recordsMap).sort((a, b) => a.idInBook - b.idInBook);

      const chapterMap = new Map<number, RepoHadithChapterSummary>();
      for (const rec of records) {
        const chId = typeof rec.chapterId === 'number' ? rec.chapterId : 0;
        const chTitle = cleanHadithDisplayText(rec.chapterTitleAr);
        if (!chTitle) continue;
        const existing = chapterMap.get(chId);
        if (existing) {
          existing.count += 1;
        } else {
          chapterMap.set(chId, { id: chId, titleAr: chTitle, count: 1 });
        }
      }

      const chapters = Array.from(chapterMap.values()).sort((a, b) => a.id - b.id);

      const loaded: LoadedHadithBook = {
        bookId,
        meta,
        bookTitleAr: rawFile.bookTitleAr || meta.nameAr,
        totalHadiths: rawFile.totalHadiths || records.length,
        records,
        recordsByIdInBook: recordsMap,
        chapters,
      };

      memoryBookCache.set(bookId, loaded);
      return loaded;
    } finally {
      inFlightBookLoads.delete(bookId);
    }
  })();

  inFlightBookLoads.set(bookId, loadPromise);
  return loadPromise;
}

/**
 * جلب فهرس كتاب حديث واحد (خفيف وسريع للبحث عبر الكتب الثمانية) وتخزينه مؤقتاً
 */
export async function loadHadithBookIndex(
  bookId: HadithBookId,
  signal?: AbortSignal
): Promise<RepoHadithIndexEntry[]> {
  const cached = memoryIndexCache.get(bookId);
  if (cached) return cached;

  const existingPromise = inFlightIndexLoads.get(bookId);
  if (existingPromise) return existingPromise;

  const url = getBookIndexFileUrl(bookId);
  const loadPromise = (async () => {
    try {
      const entries = await fetchGzJsonWithBrowserCache<RepoHadithIndexEntry[]>(url, signal);
      const safeEntries = Array.isArray(entries) ? entries : [];
      memoryIndexCache.set(bookId, safeEntries);
      return safeEntries;
    } finally {
      inFlightIndexLoads.delete(bookId);
    }
  })();

  inFlightIndexLoads.set(bookId, loadPromise);
  return loadPromise;
}

/**
 * البحث في أحاديث الكتب الثمانية كلها (نص الحديث، الراوي، الرقم، اسم الكتاب، الباب)
 * داخل بيانات مستودع التطبيق فقط دون أي اختراع
 */
export async function searchAcrossAllHadithBooks(
  rawQuery: string,
  options?: {
    signal?: AbortSignal;
    maxResults?: number;
    onProgress?: (loadedBooks: number, totalBooks: number) => void;
  }
): Promise<{
  results: CrossBookSearchResult[];
  totalMatches: number;
  failedBooks: HadithBookId[];
}> {
  const normQuery = normalizeArabicForSearch(rawQuery);
  if (!normQuery) {
    return { results: [], totalMatches: 0, failedBooks: [] };
  }

  const tokens = normQuery.split(' ').filter(Boolean);
  const isPureNumber = /^\d+$/.test(normQuery);
  const maxResults = options?.maxResults ?? 150;
  const totalBooks = CANONICAL_BOOKS.length;

  let loadedCount = 0;
  const failedBooks: HadithBookId[] = [];
  const allMatches: CrossBookSearchResult[] = [];

  // تحميل الفهارس الثمانية على دفعات سريعة ومتوازية مع حفظها مؤقتاً
  const batchSize = 4;
  for (let start = 0; start < CANONICAL_BOOKS.length; start += batchSize) {
    if (options?.signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }

    const batch = CANONICAL_BOOKS.slice(start, start + batchSize);
    const batchResults = await Promise.all(
      batch.map(async (bookMeta, idxInBatch) => {
        const bookOrder = start + idxInBatch;
        try {
          const entries = await loadHadithBookIndex(bookMeta.id, options?.signal);
          loadedCount += 1;
          options?.onProgress?.(loadedCount, totalBooks);
          return { bookMeta, bookOrder, entries };
        } catch (err) {
          if (err instanceof DOMException && err.name === 'AbortError') {
            throw err;
          }
          failedBooks.push(bookMeta.id);
          loadedCount += 1;
          options?.onProgress?.(loadedCount, totalBooks);
          return { bookMeta, bookOrder, entries: [] as RepoHadithIndexEntry[] };
        }
      })
    );

    for (const { bookMeta, bookOrder, entries } of batchResults) {
      const normBookName = normalizeArabicForSearch(`${bookMeta.nameAr} ${bookMeta.shortNameAr}`);

      for (const entry of entries) {
        const numStr = String(entry.n);
        const normExcerpt = entry.ex ? normalizeArabicForSearch(entry.ex) : '';
        const normNarrator = entry.cm ? normalizeArabicForSearch(entry.cm) : '';
        const normChapter = entry.ct ? normalizeArabicForSearch(entry.ct) : '';

        let score = 0;

        if (isPureNumber) {
          if (numStr === normQuery) {
            score = 1000 - bookOrder * 5;
          } else if (numStr.startsWith(normQuery)) {
            score = 600 - bookOrder * 5;
          } else {
            continue;
          }
        } else {
          const combined = `${normExcerpt} ${normNarrator} ${normChapter} ${normBookName} ${numStr}`;
          let allTokensMatch = true;
          for (const tk of tokens) {
            if (!combined.includes(tk)) {
              allTokensMatch = false;
              break;
            }
          }
          if (!allTokensMatch) continue;

          if (normExcerpt.includes(normQuery)) {
            score += 500;
          } else if (normNarrator.includes(normQuery)) {
            score += 420;
          } else if (normChapter.includes(normQuery)) {
            score += 340;
          } else if (normBookName.includes(normQuery)) {
            score += 220;
          } else {
            score += 280;
          }

          // ترتيب الكتب المتفق عليها أولاً عند تساوي الدرجة
          score -= bookOrder * 4;
        }

        allMatches.push({
          bookId: bookMeta.id,
          bookNameAr: bookMeta.nameAr,
          shortNameAr: bookMeta.shortNameAr,
          hadithNumber: entry.n,
          chapterTitleAr: cleanHadithDisplayText(entry.ct) || undefined,
          companionNameAr: cleanHadithDisplayText(entry.cm) || undefined,
          excerpt: cleanHadithDisplayText(entry.ex),
          gradeLabelAr: cleanHadithDisplayText(entry.gl) || undefined,
          scholarSummary: cleanHadithDisplayText(entry.ss) || undefined,
          score,
        });
      }
    }
  }

  allMatches.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const bookIndexA = CANONICAL_BOOKS.findIndex((bk) => bk.id === a.bookId);
    const bookIndexB = CANONICAL_BOOKS.findIndex((bk) => bk.id === b.bookId);
    if (bookIndexA !== bookIndexB) return bookIndexA - bookIndexB;
    return a.hadithNumber - b.hadithNumber;
  });

  return {
    results: allMatches.slice(0, maxResults),
    totalMatches: allMatches.length,
    failedBooks,
  };
}

export function isBookCachedInMemory(bookId: HadithBookId): boolean {
  return memoryBookCache.has(bookId);
}
