/**
 * خدمة المزامنة الزمنية الحقيقية لتلاوة الآيات (MP3Quran Ayah Timing API)
 * تعتمد على التوقيتات الفعلية المسجّلة لكل قارئ ورواية وسورة بالملي ثانية،
 * دون أي تخمين أو حساب تقريبي عند عدم توفر بيانات التوقيت.
 */

export interface AyahTimingSegment {
  ayah: number; // 0 للاستعاذة/البسملة الافتتاحية، >= 1 لرقم الآية في السورة
  startMs: number;
  endMs: number;
}

interface TimingReadEntry {
  id: number;
  name: string;
  rewaya: string;
  folder_url: string;
  soar_count: number;
  soar_link: string;
}

const READS_API_URL = 'https://www.mp3quran.net/api/v3/ayat_timing/reads';
const TIMING_API_BASE = 'https://www.mp3quran.net/api/v3/ayat_timing';

let cachedReadsMap: Map<string, number> | null = null;
let readsFetchPromise: Promise<Map<string, number> | null> | null = null;

// كاش في الذاكرة لتوقيتات السور حسب (readId:surahNumber)
const surahTimingCache = new Map<string, AyahTimingSegment[] | null>();
const inFlightSurahFetches = new Map<string, Promise<AyahTimingSegment[] | null>>();

/**
 * توحيد رابط خادم القارئ للمطابقة الدقيقة مع folder_url
 */
export function normalizeAudioServerUrl(url: string | undefined | null): string {
  if (!url) return '';
  return url
    .trim()
    .replace(/^http:\/\//i, 'https://')
    .replace(/\/+$/, '')
    .toLowerCase();
}

async function fetchWithTimeout(url: string, timeoutMs = 8000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * جلب فهرس القراء ذوي التوقيتات المعتمدة (مرة واحدة في الجلسة)
 */
async function ensureTimingReadsMap(): Promise<Map<string, number> | null> {
  if (cachedReadsMap) return cachedReadsMap;
  if (readsFetchPromise) return readsFetchPromise;

  readsFetchPromise = (async () => {
    try {
      const res = await fetchWithTimeout(READS_API_URL, 9000);
      if (!res.ok) return null;
      const list = (await res.json()) as TimingReadEntry[];
      if (!Array.isArray(list)) return null;

      const map = new Map<string, number>();
      for (const entry of list) {
        const key = normalizeAudioServerUrl(entry.folder_url);
        if (key && typeof entry.id === 'number') {
          map.set(key, entry.id);
        }
      }
      cachedReadsMap = map;
      return map;
    } catch {
      return null;
    } finally {
      readsFetchPromise = null;
    }
  })();

  return readsFetchPromise;
}

/**
 * البحث عن معرّف التوقيت (readId) المطابق تماماً لرابط خادم القارئ المختار
 */
export async function getTimingReadIdForServer(
  serverUrl: string | undefined | null
): Promise<number | null> {
  const normalized = normalizeAudioServerUrl(serverUrl);
  if (!normalized) return null;
  const map = await ensureTimingReadsMap();
  if (!map) return null;
  return map.get(normalized) ?? null;
}

/**
 * جلب التوقيتات الزمنية الحقيقية لآيات سورة محددة بصوت قارئ ورواية محددة.
 * يُرجع null إذا لم تتوفر توقيتات حقيقية (دون أي تقدير زمني).
 */
export async function fetchSurahAyahTimings(
  serverUrl: string | undefined | null,
  surahNumber: number
): Promise<AyahTimingSegment[] | null> {
  if (!serverUrl || surahNumber < 1 || surahNumber > 114) return null;

  const readId = await getTimingReadIdForServer(serverUrl);
  if (!readId) return null;

  const cacheKey = `${readId}:${surahNumber}`;
  if (surahTimingCache.has(cacheKey)) {
    return surahTimingCache.get(cacheKey) ?? null;
  }

  const existingPromise = inFlightSurahFetches.get(cacheKey);
  if (existingPromise) return existingPromise;

  const promise = (async (): Promise<AyahTimingSegment[] | null> => {
    try {
      const res = await fetchWithTimeout(
        `${TIMING_API_BASE}?surah=${surahNumber}&read=${readId}`,
        9000
      );
      if (!res.ok) {
        return null;
      }
      const raw = (await res.json()) as Array<{
        ayah?: number;
        start_time?: number;
        end_time?: number;
      }>;
      if (!Array.isArray(raw) || raw.length === 0) {
        surahTimingCache.set(cacheKey, null);
        return null;
      }

      const cleaned: AyahTimingSegment[] = raw
        .filter(
          (row) =>
            typeof row.ayah === 'number' &&
            typeof row.start_time === 'number' &&
            typeof row.end_time === 'number' &&
            row.end_time >= row.start_time
        )
        .map((row) => ({
          ayah: Number(row.ayah),
          startMs: Number(row.start_time),
          endMs: Number(row.end_time),
        }))
        .sort((a, b) => a.startMs - b.startMs || a.ayah - b.ayah);

      const hasRealVerses = cleaned.some((seg) => seg.ayah >= 1);
      if (!hasRealVerses) {
        surahTimingCache.set(cacheKey, null);
        return null;
      }

      surahTimingCache.set(cacheKey, cleaned);
      return cleaned;
    } catch {
      return null;
    } finally {
      inFlightSurahFetches.delete(cacheKey);
    }
  })();

  inFlightSurahFetches.set(cacheKey, promise);
  return promise;
}

// كاش مرتبط بمرجع المصفوفة لتجنّب تخصيص مصفوفة جديدة في كل تحديث زمني (O(log n) بلا allocations)
const versesOnlyCache = new WeakMap<AyahTimingSegment[], AyahTimingSegment[]>();

function getVersesOnly(timings: AyahTimingSegment[]): AyahTimingSegment[] {
  const cached = versesOnlyCache.get(timings);
  if (cached) return cached;
  const filtered = timings.filter((t) => t.ayah >= 1);
  versesOnlyCache.set(timings, filtered);
  return filtered;
}

/**
 * التحقق من وجود توقيتات حقيقية وموثوقة للآيات (ayah >= 1)
 */
export function hasReliableAyahTimings(
  timings: AyahTimingSegment[] | null | undefined
): timings is AyahTimingSegment[] {
  return Boolean(timings && timings.length > 0 && getVersesOnly(timings).length > 0);
}

/**
 * تحديد الآية الموافقة للثانية الحالية بدقة (بما في ذلك الانتقال للأمام أو الخلف عند السحب).
 * يحافظ على ثبات التظليل أثناء السكتات القصيرة بين الآيات لتفادي الوميض.
 */
export function findActiveAyahSegment(
  timings: AyahTimingSegment[] | null | undefined,
  currentTimeSeconds: number
): AyahTimingSegment | null {
  if (!timings || timings.length === 0 || !Number.isFinite(currentTimeSeconds)) {
    return null;
  }

  const verses = getVersesOnly(timings);
  if (verses.length === 0) return null;

  const currentMs = Math.max(0, currentTimeSeconds * 1000);

  // قبل بداية الآية الأولى (أثناء الاستعاذة/البسملة الافتتاحية ayah=0): ثبّت الآية الأولى بهدوء إن كان التلاوة من البداية
  if (currentMs < verses[0].startMs) {
    return verses[0];
  }

  // بحث ثنائي سريع على المقاطع المرتبة زمنياً
  let lo = 0;
  let hi = verses.length - 1;
  let candidateIdx = 0;

  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (verses[mid].startMs <= currentMs) {
      candidateIdx = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }

  // يبقى على الآية التي بدأت بالفعل حتى تبدأ الآية التالية فعلياً (منع الوميض أثناء التنفس/السكتة)
  return verses[candidateIdx] || null;
}

/**
 * إرجاع زمن بداية آية محددة بالثواني إن وجد في بيانات التوقيت
 */
export function getAyahStartSeconds(
  timings: AyahTimingSegment[] | null | undefined,
  ayahNumber: number
): number | null {
  if (!timings || timings.length === 0) return null;
  const match = timings.find((t) => t.ayah === ayahNumber);
  if (!match) return null;
  return Math.max(0, match.startMs / 1000);
}

/**
 * إرجاع زمن نهاية آية محددة بالثواني إن وجد في بيانات التوقيت
 */
export function getAyahEndSeconds(
  timings: AyahTimingSegment[] | null | undefined,
  ayahNumber: number
): number | null {
  if (!timings || timings.length === 0) return null;
  const match = timings.find((t) => t.ayah === ayahNumber);
  if (!match) return null;
  return Math.max(0, match.endMs / 1000);
}
