import { gunzipSync } from 'fflate';
import { HadithBookId } from '../data/canonicalHadiths';

/**
 * حزم متون الحديث المرخّصة القابلة للتنزيل بموافقة المستخدم فقط إلى جهازه للقراءة دون إنترنت.
 * لا تدخل أي بيانات حديث حزمة التطبيق أبداً، ولا يُحمّل أي كتاب تلقائياً دون تأكيد صريح بعد بيان الحجم.
 */
export const ROOH_HADITH_LICENSED_BASE_URL =
  'https://raw.githubusercontent.com/namat4131-lgtm/rooh-wa-rayhan-hadith/main';

export const LICENSED_HADITH_CACHE_NAME = 'rooh-wa-rayhan-hadith-licensed-v1';
const FETCH_TIMEOUT_MS = 60000;

export const SANADSET_ATTRIBUTION =
  'المتون من Sanadset 650K (Mghari وBouras وEl Hibaoui)، DOI: 10.17632/5xth87zwb5.5، الإصدار 5، بترخيص CC BY 4.0';

export const NASAI_ATTRIBUTION =
  'متن سنن النسائي الصغرى من Open-Hadith-Data بترخيص ODbL 1.0 لقاعدة البيانات وDbCL 1.0 لمحتواها، مع النسبة والمشاركة بالمثل لقاعدة البيانات المشتقة';

export const HADITH_LICENSED_NOTICE =
  'الحزم متون مرخصة بترقيم مصدرها بلا أبواب ولا درجات، والدرجات والأبواب بانتظار إذن أصحابها أو مصدر مرخّص، وترقيمها لا يطابق ترقيم الكتب السابقة وأعدادها أقل منها في أكثرها.';

export const TOTAL_LICENSED_BYTES = 14984599;
export const TOTAL_LICENSED_HADITHS = 59453;

export type HadithRepoSlug =
  | 'bukhari'
  | 'muslim'
  | 'abu-dawud'
  | 'tirmidhi'
  | 'nasai'
  | 'ibn-majah'
  | 'malik'
  | 'ahmad';

export interface HadithPartSpec {
  path: string;
  sha256: string;
  sizeBytes?: number;
}

export interface LicensedHadithBookSpec {
  id: HadithBookId;
  slug: HadithRepoSlug;
  titleAr: string;
  shortTitleAr: string;
  authorAr: string;
  sizeBytes: number;
  recordCount: number;
  sha256: string;
  parts?: HadithPartSpec[];
  sourceLabel: 'Sanadset 650K' | 'Open-Hadith-Data';
  licenseLabel: string;
  attribution: string;
}

export const LICENSED_HADITH_SPECS: LicensedHadithBookSpec[] = [
  {
    id: 'bukhari',
    slug: 'bukhari',
    titleAr: 'صحيح البخاري',
    shortTitleAr: 'صحيح البخاري',
    authorAr: 'الإمام محمد بن إسماعيل البخاري',
    sizeBytes: 2136045,
    recordCount: 6977,
    sha256: '7edcbbbd1f60434f01f3a964a01c7075051af50e7e9564ae00bae47d542bab14',
    sourceLabel: 'Sanadset 650K',
    licenseLabel: 'CC BY 4.0',
    attribution: SANADSET_ATTRIBUTION,
  },
  {
    id: 'muslim',
    slug: 'muslim',
    titleAr: 'صحيح مسلم',
    shortTitleAr: 'صحيح مسلم',
    authorAr: 'الإمام مسلم بن الحجاج النيسابوري',
    sizeBytes: 1750624,
    recordCount: 5348,
    sha256: '0cffc23e5d181023d33a2d90418fb263ed53812c98e5146b7557a2c3eb8bfbdd',
    sourceLabel: 'Sanadset 650K',
    licenseLabel: 'CC BY 4.0',
    attribution: SANADSET_ATTRIBUTION,
  },
  {
    id: 'abudawud',
    slug: 'abu-dawud',
    titleAr: 'سنن أبي داود',
    shortTitleAr: 'أبو داود',
    authorAr: 'الإمام سليمان بن الأشعث السجستاني',
    sizeBytes: 1342791,
    recordCount: 4569,
    sha256: 'da57945007b2dfa65d9a32eb0d198407d9d6abf85eb9d50e3b1e515eaaec4f04',
    sourceLabel: 'Sanadset 650K',
    licenseLabel: 'CC BY 4.0',
    attribution: SANADSET_ATTRIBUTION,
  },
  {
    id: 'tirmidhi',
    slug: 'tirmidhi',
    titleAr: 'جامع الترمذي',
    shortTitleAr: 'الترمذي',
    authorAr: 'الإمام محمد بن عيسى الترمذي',
    sizeBytes: 1322208,
    recordCount: 3814,
    sha256: '65138496f79d0c35b54a647eb174cb46f25a529a4b5ef5d95d127bec19994fa8',
    sourceLabel: 'Sanadset 650K',
    licenseLabel: 'CC BY 4.0',
    attribution: SANADSET_ATTRIBUTION,
  },
  {
    id: 'nasai',
    slug: 'nasai',
    titleAr: 'سنن النسائي الصغرى',
    shortTitleAr: 'النسائي',
    authorAr: 'الإمام أحمد بن شعيب النسائي',
    sizeBytes: 715557,
    recordCount: 5662,
    sha256: '6207910b2ba13ec10cb464b68c7643e7f0578873e34da998cd712fd1a8a88686',
    sourceLabel: 'Open-Hadith-Data',
    licenseLabel: 'ODbL 1.0 + DbCL 1.0',
    attribution: NASAI_ATTRIBUTION,
  },
  {
    id: 'ibnmajah',
    slug: 'ibn-majah',
    titleAr: 'سنن ابن ماجه',
    shortTitleAr: 'ابن ماجه',
    authorAr: 'الإمام محمد بن يزيد بن ماجه القزويني',
    sizeBytes: 935072,
    recordCount: 4336,
    sha256: 'a6c8b4e3bb4f2d02a3fc0582ce5a6628086896127174a1af5689c8ea27be0e65',
    sourceLabel: 'Sanadset 650K',
    licenseLabel: 'CC BY 4.0',
    attribution: SANADSET_ATTRIBUTION,
  },
  {
    id: 'malik',
    slug: 'malik',
    titleAr: 'موطأ مالك',
    shortTitleAr: 'موطأ مالك',
    authorAr: 'إمام دار الهجرة مالك بن أنس',
    sizeBytes: 488792,
    recordCount: 1820,
    sha256: 'ddb35b33610c3dfdde0ee99e22d818cb0d7acd4f21d4dd9bfa89231e38a2cbd9',
    sourceLabel: 'Sanadset 650K',
    licenseLabel: 'CC BY 4.0',
    attribution: SANADSET_ATTRIBUTION,
  },
  {
    id: 'ahmad',
    slug: 'ahmad',
    titleAr: 'مسند أحمد',
    shortTitleAr: 'مسند أحمد',
    authorAr: 'الإمام أحمد بن حنبل الشيباني',
    sizeBytes: 6293510,
    recordCount: 26927,
    sha256: '9d83bcf771bd15307ed1ee7b02ad9da4d704df52ff5c19301b81d197d4922a6a',
    parts: [
      { path: 'data/hadith-licensed/ahmad.json.gz.b64.part-01', sha256: '7b95388ff96c562063db30a5b5567b389254a22d6a42bdf076bd60f4efad3311', sizeBytes: 786689 },
      { path: 'data/hadith-licensed/ahmad.json.gz.b64.part-02', sha256: 'dac9bf797f520a96e84afce5c136f17073d40d8e0bc4c3a7746118949e111b31', sizeBytes: 786689 },
      { path: 'data/hadith-licensed/ahmad.json.gz.b64.part-03', sha256: '6a766778b005d89ce79574637d895222112c323fed9f8a8038b8d8db8f52ff89', sizeBytes: 786689 },
      { path: 'data/hadith-licensed/ahmad.json.gz.b64.part-04', sha256: '393c99f785912ffa49400cf70e28f60260a0c6effd41a930e22f10f2390a8e5d', sizeBytes: 786689 },
      { path: 'data/hadith-licensed/ahmad.json.gz.b64.part-05', sha256: 'ba0a28040dc9ceca99e45675c630fca1020ddbd6610947bef3b885dd177da8d6', sizeBytes: 786689 },
      { path: 'data/hadith-licensed/ahmad.json.gz.b64.part-06', sha256: '7493387c560bb24ef119e6dab7ecdaeb533bd3066cdfe2397094212682d4d239', sizeBytes: 786689 },
      { path: 'data/hadith-licensed/ahmad.json.gz.b64.part-07', sha256: 'aeded191ddcfb7d1341a40b55a02b8262992bb9c4ea22e54764a7d5840c98df2', sizeBytes: 786689 },
      { path: 'data/hadith-licensed/ahmad.json.gz.b64.part-08', sha256: '9a85cacc51c619cddbc3c2b965c5d531b7aa9eae89e22041f89acb0ad317b352', sizeBytes: 786687 },
    ],
    sourceLabel: 'Sanadset 650K',
    licenseLabel: 'CC BY 4.0',
    attribution: SANADSET_ATTRIBUTION,
  },
];

export interface LicensedHadithRecord {
  n: number;
  text: string;
  matn?: string;
}

export interface LicensedHadithSourceInfo {
  id: string;
  name: string;
  authors?: string;
  doi?: string;
  version?: string;
  url?: string;
  license: string;
  licenseUrl?: string;
  attribution: string;
  changes: string;
}

export interface LicensedHadithLayerStatus {
  status: 'available' | 'pending-permission' | string;
  note?: string;
  sourceId?: string;
}

export interface LicensedHadithBundle {
  schemaVersion: number;
  book: {
    id: string;
    titleAr: string;
    sourceBookName?: string;
    recordCount: number;
  };
  source: LicensedHadithSourceInfo;
  layers: {
    matn: LicensedHadithLayerStatus;
    chapters: LicensedHadithLayerStatus;
    grades: LicensedHadithLayerStatus;
  };
  numbering: string;
  records: LicensedHadithRecord[];
}

export interface DownloadedHadithSearchResult {
  bookId: HadithBookId;
  bookTitleAr: string;
  shortTitleAr: string;
  hadithNumber: number;
  text: string;
  matn?: string;
  attribution: string;
  licenseLabel: string;
  score: number;
}

const memoryBundleCache = new Map<HadithBookId, LicensedHadithBundle>();

export function getBookSpec(bookId: HadithBookId): LicensedHadithBookSpec {
  return LICENSED_HADITH_SPECS.find((b) => b.id === bookId) || LICENSED_HADITH_SPECS[0];
}

export function formatBytesArabic(bytes: number): string {
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) {
    return `${mb.toFixed(2)} ميجابايت (${bytes.toLocaleString('en-US')} بايت)`;
  }
  const kb = bytes / 1024;
  return `${kb.toFixed(1)} كيلوبايت (${bytes.toLocaleString('en-US')} بايت)`;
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
    .replace(/<\/?MATN>/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function cleanHadithMatnDisplay(text?: string): string {
  if (!text) return '';
  return text
    .replace(/<\/?MATN>/gi, ' ')
    .replace(/<\/?SANAD>/gi, ' ')
    .replace(/<\/?NAR>/gi, ' ')
    .replace(/[\u200E\u200F]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function getBundleCacheKey(bookId: HadithBookId): string {
  const spec = getBookSpec(bookId);
  return `${ROOH_HADITH_LICENSED_BASE_URL}/data/hadith-licensed/${spec.slug}.json.gz.b64`;
}

function getPartUrl(partPath: string): string {
  return `${ROOH_HADITH_LICENSED_BASE_URL}/${partPath}`;
}

async function computeSha256Hex(bytes: Uint8Array): Promise<string> {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const digest = await crypto.subtle.digest('SHA-256', copy.buffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function base64BytesToUint8Array(rawBytes: Uint8Array): Uint8Array {
  const b64Text = new TextDecoder('utf-8').decode(rawBytes).replace(/\s+/g, '');
  const binary = atob(b64Text);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function decodeVerifiedBundle(rawB64Bytes: Uint8Array): LicensedHadithBundle {
  const gzBytes = base64BytesToUint8Array(rawB64Bytes);
  const jsonBytes = gunzipSync(gzBytes);
  const jsonText = new TextDecoder('utf-8').decode(jsonBytes);
  const parsed = JSON.parse(jsonText) as LicensedHadithBundle;
  if (!parsed || parsed.schemaVersion !== 1 || !Array.isArray(parsed.records)) {
    throw new Error('بنية حزمة الحديث غير مطابقة للمواصفة المعتمدة.');
  }
  return parsed;
}

async function fetchRawBytesWithTimeout(url: string, timeoutMs = FETCH_TIMEOUT_MS): Promise<Uint8Array> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal, mode: 'cors' });
    if (!res.ok) {
      throw new Error(`تعذّر تنزيل الحزمة (HTTP ${res.status}).`);
    }
    const buf = await res.arrayBuffer();
    return new Uint8Array(buf);
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('انتهت مهلة التنزيل. تحقق من الاتصال ثم أعد المحاولة.');
    }
    if (err instanceof Error) throw err;
    throw new Error('تعذّر تنزيل الحزمة من المستودع. تحقق من الاتصال بالإنترنت.');
  } finally {
    clearTimeout(timer);
  }
}

/**
 * فحص ما إذا كانت حزمة الكتاب منزَّلة في Cache Storage على جهاز المستخدم (لا يجري أي طلب شبكة)
 */
export async function isLicensedBookDownloaded(bookId: HadithBookId): Promise<boolean> {
  if (memoryBundleCache.has(bookId)) return true;
  if (typeof window === 'undefined' || !('caches' in window)) return false;
  try {
    const cache = await window.caches.open(LICENSED_HADITH_CACHE_NAME);
    const match = await cache.match(getBundleCacheKey(bookId));
    return Boolean(match && match.ok);
  } catch {
    return false;
  }
}

export async function getAllDownloadedBookIds(): Promise<HadithBookId[]> {
  const result: HadithBookId[] = [];
  for (const spec of LICENSED_HADITH_SPECS) {
    if (await isLicensedBookDownloaded(spec.id)) {
      result.push(spec.id);
    }
  }
  return result;
}

/**
 * قراءة حزمة منزَّلة سابقاً من جهاز المستخدم دون إنترنت مع التحقق من بصمتها
 */
export async function loadCachedLicensedHadithBook(
  bookId: HadithBookId
): Promise<LicensedHadithBundle | null> {
  const mem = memoryBundleCache.get(bookId);
  if (mem) return mem;
  if (typeof window === 'undefined' || !('caches' in window)) return null;

  try {
    const cache = await window.caches.open(LICENSED_HADITH_CACHE_NAME);
    const cacheKey = getBundleCacheKey(bookId);
    const match = await cache.match(cacheKey);
    if (!match || !match.ok) return null;

    const rawBytes = new Uint8Array(await match.arrayBuffer());
    const spec = getBookSpec(bookId);
    const hash = await computeSha256Hex(rawBytes);
    if (hash !== spec.sha256) {
      await cache.delete(cacheKey);
      return null;
    }

    const bundle = decodeVerifiedBundle(rawBytes);
    memoryBundleCache.set(bookId, bundle);
    return bundle;
  } catch {
    return null;
  }
}

/**
 * تنزيل حزمة حديث مرخصة إلى جهاز المستخدم بموافقته الصريحة، مع التحقق من SHA-256 قبل الفك والتخزين.
 */
export async function downloadLicensedHadithBook(
  bookId: HadithBookId,
  onProgress?: (progress: { percent: number; stage: string }) => void
): Promise<LicensedHadithBundle> {
  const spec = getBookSpec(bookId);
  const cacheKey = getBundleCacheKey(bookId);

  let combinedRawBytes: Uint8Array;

  if (spec.parts && spec.parts.length > 0) {
    const partBuffers: Uint8Array[] = [];
    let totalLen = 0;

    for (let i = 0; i < spec.parts.length; i += 1) {
      const part = spec.parts[i];
      onProgress?.({
        percent: Math.round((i / spec.parts.length) * 80),
        stage: `جاري تنزيل الجزء ${i + 1} من ${spec.parts.length} والتحقق من بصمته...`,
      });

      const partBytes = await fetchRawBytesWithTimeout(getPartUrl(part.path));
      const partHash = await computeSha256Hex(partBytes);
      if (partHash !== part.sha256) {
        throw new Error(`فشل التحقق من بصمة SHA-256 للجزء ${i + 1} من ${spec.titleAr}. أُلغي التنزيل.`);
      }

      partBuffers.push(partBytes);
      totalLen += partBytes.byteLength;
    }

    onProgress?.({
      percent: 84,
      stage: 'جاري تجميع الأجزاء والتحقق من البصمة الكلية...',
    });

    combinedRawBytes = new Uint8Array(totalLen);
    let offset = 0;
    for (const pb of partBuffers) {
      combinedRawBytes.set(pb, offset);
      offset += pb.byteLength;
    }
  } else {
    onProgress?.({
      percent: 30,
      stage: `جاري تنزيل ${spec.titleAr}...`,
    });
    combinedRawBytes = await fetchRawBytesWithTimeout(cacheKey);
  }

  onProgress?.({
    percent: 90,
    stage: 'جاري التحقق من بصمة SHA-256 الكاملة...',
  });

  const fullHash = await computeSha256Hex(combinedRawBytes);
  if (fullHash !== spec.sha256) {
    throw new Error(`بصمة SHA-256 للحزمة غير مطابقة للمصدر المعتمد (${spec.titleAr}). لم تُخزَّن الحزمة.`);
  }

  onProgress?.({
    percent: 95,
    stage: 'جاري فك الضغط والتحقق من بنية المتون...',
  });

  const bundle = decodeVerifiedBundle(combinedRawBytes);

  if (typeof window !== 'undefined' && 'caches' in window) {
    try {
      const cache = await window.caches.open(LICENSED_HADITH_CACHE_NAME);
      const bufferCopy = combinedRawBytes.slice().buffer;
      await cache.put(
        cacheKey,
        new Response(bufferCopy, {
          status: 200,
          headers: {
            'Content-Type': 'application/octet-stream',
            'X-Rooh-SHA256': fullHash,
            'X-Rooh-Cached-At': new Date().toISOString(),
          },
        })
      );
    } catch {
      // Allow reading in memory even if Cache Storage quota is tight
    }
  }

  memoryBundleCache.set(bookId, bundle);
  window.dispatchEvent(new CustomEvent('rwr-licensed-hadith-changed', { detail: { bookId, action: 'downloaded' } }));

  onProgress?.({
    percent: 100,
    stage: 'تم التنزيل والتحقق بنجاح',
  });

  return bundle;
}

/**
 * حذف حزمة منزَّلة من جهاز المستخدم لتوفير المساحة
 */
export async function deleteLicensedHadithBook(bookId: HadithBookId): Promise<void> {
  memoryBundleCache.delete(bookId);
  if (typeof window !== 'undefined' && 'caches' in window) {
    try {
      const cache = await window.caches.open(LICENSED_HADITH_CACHE_NAME);
      await cache.delete(getBundleCacheKey(bookId));
    } catch {}
  }
  window.dispatchEvent(new CustomEvent('rwr-licensed-hadith-changed', { detail: { bookId, action: 'deleted' } }));
}

/**
 * البحث داخل الحزم المنزَّلة على جهاز المستخدم فقط دون إنترنت (لا يجلب أي حزمة تلقائياً).
 */
export async function searchDownloadedHadithBooks(
  rawQuery: string,
  maxResults = 120
): Promise<{
  results: DownloadedHadithSearchResult[];
  totalMatches: number;
  searchedBooks: HadithBookId[];
}> {
  const normQuery = normalizeArabicForSearch(rawQuery);
  if (!normQuery) {
    return { results: [], totalMatches: 0, searchedBooks: [] };
  }

  const downloadedIds = await getAllDownloadedBookIds();
  if (downloadedIds.length === 0) {
    return { results: [], totalMatches: 0, searchedBooks: [] };
  }

  const tokens = normQuery.split(' ').filter(Boolean);
  const isPureNumber = /^\d+$/.test(normQuery);
  const matches: DownloadedHadithSearchResult[] = [];

  for (const bookId of downloadedIds) {
    const bundle = await loadCachedLicensedHadithBook(bookId);
    if (!bundle) continue;
    const spec = getBookSpec(bookId);

    for (const rec of bundle.records) {
      const numStr = String(rec.n);
      const displayMatn = cleanHadithMatnDisplay(rec.matn);
      const displayText = cleanHadithMatnDisplay(rec.text);
      let score = 0;

      if (isPureNumber) {
        if (numStr === normQuery) score = 1000;
        else if (numStr.startsWith(normQuery)) score = 600;
        else continue;
      } else {
        const hay = normalizeArabicForSearch(`${displayMatn} ${displayText} ${numStr}`);
        if (!tokens.every((tk) => hay.includes(tk))) continue;
        score = hay.includes(normQuery) ? 500 : 280;
      }

      matches.push({
        bookId,
        bookTitleAr: spec.titleAr,
        shortTitleAr: spec.shortTitleAr,
        hadithNumber: rec.n,
        text: displayText,
        matn: displayMatn || undefined,
        attribution: bundle.source.attribution || spec.attribution,
        licenseLabel: bundle.source.license || spec.licenseLabel,
        score,
      });
    }
  }

  matches.sort((a, b) => b.score - a.score || a.hadithNumber - b.hadithNumber);

  return {
    results: matches.slice(0, maxResults),
    totalMatches: matches.length,
    searchedBooks: downloadedIds,
  };
}
