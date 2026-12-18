import { MushafEditionId } from '../data/mushafEditions';
import { SURAHS_LIST } from '../data/quranData';
import { sanitizeQuranText } from './arabicTextSanitizer';
import { getUnifiedQuranData } from './quranDataProvider';

export interface PageAyah {
  number: number; // global ayah number 1-6236
  numberInSurah: number;
  text: string;
  juz: number;
  hizbQuarter: number;
  surah: {
    number: number;
    name: string;
    englishName: string;
  };
  /** Exact line-by-line Uthmani text map (lineNumber 1..15 -> Uthmani words on that line) */
  byLine?: Record<number, string>;
}

export interface AyahLineSegment {
  key: string;
  verseKey: string; // `${surahNumber}:${ayahNumberInSurah}`
  surahNumber: number;
  ayahNumberInSurah: number;
  lineNumber: number; // 1..15
  topPct: number;
  heightPct: number;
  rightPct: number;
  widthPct: number;
  textUthmani: string;
  ayah: PageAyah;
}

export interface MushafPageCrop {
  leftPct: number;
  rightPct: number;
  topPct: number;
  bottomPct: number;
  keptWidthPct: number;
  keptHeightPct: number;
}

/**
 * قصّ الهوامش الخارجية الفارغة فقط في صور المصاحف دون المساس بأي حرف أو تشكيل أو علامة وقف أو زخرفة هامش
 */
export function getMushafPageCrop(
  editionId: MushafEditionId,
  page: number
): MushafPageCrop {
  if (editionId === 'shamarli') {
    if (page <= 3) {
      return {
        leftPct: 0,
        rightPct: 0,
        topPct: 0,
        bottomPct: 0,
        keptWidthPct: 100,
        keptHeightPct: 100,
      };
    }
    return {
      leftPct: 4.5,
      rightPct: 4.5,
      topPct: 1.0,
      bottomPct: 1.5,
      keptWidthPct: 91.0,
      keptHeightPct: 97.5,
    };
  }

  // مصحف المدينة العثماني (1..604)
  if (page <= 2) {
    return {
      leftPct: 3.0,
      rightPct: 3.0,
      topPct: 0,
      bottomPct: 0,
      keptWidthPct: 94.0,
      keptHeightPct: 100,
    };
  }
  return {
    leftPct: 3.0,
    rightPct: 3.0,
    topPct: 0.2,
    bottomPct: 1.5,
    keptWidthPct: 94.0,
    keptHeightPct: 98.3,
  };
}

export interface MadinahPngLineRun {
  verseKey: string;
  surahNumber: number;
  ayahNumberInSurah: number;
  weight: number;
  charCount: number;
}

export interface MadinahPngLineRow {
  lineNumber: number; // 1..15
  runs: MadinahPngLineRun[];
  totalCharCount: number;
}

export interface MadinahPngPageLayout {
  page: number;
  verseKeys: string[];
  lines: MadinahPngLineRow[];
}

const madinahPngLayoutCache = new Map<number, MadinahPngPageLayout>();
const madinahPngLayoutInflight = new Map<number, Promise<MadinahPngPageLayout | null>>();

export async function fetchMadinahPngPageLayout(
  page: number
): Promise<MadinahPngPageLayout | null> {
  const safePage = Math.max(1, Math.min(604, Math.floor(page) || 1));
  const cached = madinahPngLayoutCache.get(safePage);
  if (cached) return cached;
  const inflight = madinahPngLayoutInflight.get(safePage);
  if (inflight) return inflight;

  const promise = (async (): Promise<MadinahPngPageLayout | null> => {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      let resp: Response;
      try {
        resp = await fetch(
          `https://api.quran.com/api/v4/verses/by_page/${safePage}?words=true&per_page=50&word_fields=text_uthmani,line_number,char_type_name&fields=verse_key`,
          { cache: 'force-cache', signal: controller.signal }
        );
      } finally {
        clearTimeout(timer);
      }
      if (!resp.ok) return null;
      const json = (await resp.json()) as {
        verses?: Array<{
          verse_key?: string;
          words?: Array<{
            line_number?: number;
            char_type_name?: string;
            text_uthmani?: string;
            text?: string;
          }>;
        }>;
      };
      if (!json?.verses || json.verses.length === 0) return null;

      const verseKeys: string[] = [];
      const lineMap = new Map<number, MadinahPngLineRun[]>();

      for (const verse of json.verses) {
        const vk = String(verse.verse_key || '').trim();
        if (!vk) continue;
        const [sStr, aStr] = vk.split(':');
        const surahNumber = Number(sStr);
        const ayahNumberInSurah = Number(aStr);
        if (!surahNumber || !ayahNumberInSurah) continue;
        verseKeys.push(vk);

        for (const w of verse.words || []) {
          const ln = Number(w.line_number);
          if (!ln || ln < 1 || ln > 15) continue;
          const isEnd = w.char_type_name === 'end';
          const raw = String(w.text_uthmani || w.text || '');
          const baseLen = isEnd
            ? 0
            : raw.replace(
                /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08F0-\u08FF]/g,
                ''
              ).length;
          const weight = (isEnd ? 2.6 : Math.max(1.6, baseLen)) + 1.0;
          const charCount = (isEnd ? 2 : Math.max(1, baseLen)) + 1;

          if (!lineMap.has(ln)) lineMap.set(ln, []);
          const runs = lineMap.get(ln)!;
          const last = runs[runs.length - 1];
          if (last && last.verseKey === vk) {
            last.weight += weight;
            last.charCount += charCount;
          } else {
            runs.push({
              verseKey: vk,
              surahNumber,
              ayahNumberInSurah,
              weight,
              charCount,
            });
          }
        }
      }

      const lines: MadinahPngLineRow[] = Array.from(lineMap.entries())
        .sort((a, b) => a[0] - b[0])
        .map(([lineNumber, runs]) => ({
          lineNumber,
          runs,
          totalCharCount: runs.reduce((acc, r) => acc + r.charCount, 0),
        }));

      const built: MadinahPngPageLayout = { page: safePage, verseKeys, lines };
      madinahPngLayoutCache.set(safePage, built);
      return built;
    } catch {
      return null;
    } finally {
      madinahPngLayoutInflight.delete(safePage);
    }
  })();

  madinahPngLayoutInflight.set(safePage, promise);
  return promise;
}

/**
 * حساب إحداثيات التحديد لكل آية على شبكة مصحف المدينة (15 سطراً)
 */
export function computePngSegmentsFromMadinahLayout(
  page: number,
  layout: MadinahPngPageLayout | null,
  ayahs: PageAyah[]
): AyahLineSegment[] {
  if (!layout || layout.page !== page || !ayahs || ayahs.length === 0) return [];

  const ayahByKey = new Map<string, PageAyah>();
  for (const a of ayahs) {
    ayahByKey.set(`${a.surah.number}:${a.numberInSurah}`, a);
  }

  const populatedLines = new Set(layout.lines.map((l) => l.lineNumber));
  const segments: AyahLineSegment[] = [];

  for (const row of layout.lines) {
    if (row.runs.length === 0) continue;
    const ln = row.lineNumber;

    let topPct = 1.9 + (ln - 1) * 6.37;
    let heightPct = 5.95;
    let rowRightPct = 4.2;
    let rowSpanPct = 91.6;

    if (page === 1) {
      topPct = 14.1 + (ln - 2) * 5.5;
      heightPct = 4.9;
      rowSpanPct = Math.min(82, Math.max(40, row.totalCharCount * 2.15));
      rowRightPct = 50 - rowSpanPct / 2;
    } else if (page === 2) {
      topPct = 18.6 + (ln - 3) * 5.45;
      heightPct = 4.9;
      rowSpanPct = Math.min(82, Math.max(46, row.totalCharCount * 2.15));
      rowRightPct = 50 - rowSpanPct / 2;
    } else {
      const nextLinePopulated = populatedLines.has(ln + 1);
      const isCenteredClosing = !nextLinePopulated && row.totalCharCount <= 36;
      if (isCenteredClosing || row.totalCharCount <= 22) {
        rowSpanPct = Math.min(91.6, Math.max(24, row.totalCharCount * 2.35));
        rowRightPct = 50 - rowSpanPct / 2;
      }
    }

    const totalWeight = row.runs.reduce((acc, r) => acc + r.weight, 0) || 1;
    let cursorRightPct = rowRightPct;

    row.runs.forEach((run, runIdx) => {
      const ayahObj = ayahByKey.get(run.verseKey);
      if (!ayahObj) return;
      const widthPct = (run.weight / totalWeight) * rowSpanPct;
      segments.push({
        key: `${run.verseKey}-M${ln}-${runIdx}`,
        verseKey: run.verseKey,
        surahNumber: run.surahNumber,
        ayahNumberInSurah: run.ayahNumberInSurah,
        lineNumber: ln,
        topPct,
        heightPct,
        rightPct: cursorRightPct,
        widthPct,
        textUthmani: ayahObj.text,
        ayah: ayahObj,
      });
      cursorRightPct += widthPct;
    });
  }

  return segments;
}

interface LocalQuranIndex {
  byKey: Map<string, PageAyah>;
  byPage: Map<number, PageAyah[]>;
  bySurah: Map<number, PageAyah[]>;
  pageByKey: Map<string, number>;
}

let localIndexCache: LocalQuranIndex | null = null;
let localIndexPromise: Promise<LocalQuranIndex> | null = null;

async function getLocalQuranIndex(): Promise<LocalQuranIndex> {
  if (localIndexCache) return localIndexCache;
  if (!localIndexPromise) {
    localIndexPromise = getUnifiedQuranData()
      .then((surahs) => {
        const byKey = new Map<string, PageAyah>();
        const byPage = new Map<number, PageAyah[]>();
        const bySurah = new Map<number, PageAyah[]>();
        const pageByKey = new Map<string, number>();
        let globalOrder = 0;

        for (const surah of surahs) {
          const meta = SURAHS_LIST.find((s) => s.number === surah.number);
          const surahName = meta?.name || surah.name;
          const englishName = meta?.englishName || surah.englishName || '';
          const surahList: PageAyah[] = [];

          for (const a of surah.ayahs || []) {
            globalOrder += 1;
            const numInSurah = a.numberInSurah ?? a.number;
            const pageNum = Number(a.page) || 1;
            const item: PageAyah = {
              number: globalOrder,
              numberInSurah: numInSurah,
              text: sanitizeQuranText(a.text),
              juz: Number(a.juz) || 1,
              hizbQuarter: Number(a.hizbQuarter) || 0,
              surah: {
                number: surah.number,
                name: surahName,
                englishName,
              },
            };
            const key = `${surah.number}:${numInSurah}`;
            byKey.set(key, item);
            pageByKey.set(key, pageNum);
            surahList.push(item);
            if (!byPage.has(pageNum)) byPage.set(pageNum, []);
            byPage.get(pageNum)!.push(item);
          }
          bySurah.set(surah.number, surahList);
        }

        localIndexCache = { byKey, byPage, bySurah, pageByKey };
        return localIndexCache;
      })
      .catch((err) => {
        localIndexPromise = null;
        throw err;
      });
  }
  return localIndexPromise;
}

/**
 * جلب آيات أي صفحة (1..604) من بيانات المصحف المحلية (/data/quran.json) بدون الحاجة للإنترنت
 */
export async function getLocalMushafPageAyahs(page: number): Promise<PageAyah[]> {
  try {
    const idx = await getLocalQuranIndex();
    return idx.byPage.get(page) || [];
  } catch {
    return [];
  }
}

/**
 * جلب آيات مجموعة مفاتيح ("surah:ayah") من بيانات المصحف المحلية
 */
export async function getLocalAyahsByKeys(verseKeys: string[]): Promise<PageAyah[]> {
  if (!verseKeys || verseKeys.length === 0) return [];
  try {
    const idx = await getLocalQuranIndex();
    const out: PageAyah[] = [];
    for (const vk of verseKeys) {
      const hit = idx.byKey.get(vk);
      if (hit) out.push(hit);
    }
    return out;
  } catch {
    return [];
  }
}

/**
 * جلب آيات سورة كاملة من بيانات المصحف المحلية (لتدريب الترتيل في مصحف الشمرلي)
 */
export async function getLocalSurahAyahs(surahNumber: number): Promise<PageAyah[]> {
  try {
    const idx = await getLocalQuranIndex();
    return idx.bySurah.get(surahNumber) || [];
  } catch {
    return [];
  }
}

/**
 * إرجاع رقم صفحة مصحف المدينة (1..604) لآية محددة من البيانات المحلية
 */
export async function getLocalAyahPage(
  surahNumber: number,
  ayahNumberInSurah: number
): Promise<number | null> {
  try {
    const idx = await getLocalQuranIndex();
    return idx.pageByKey.get(`${surahNumber}:${ayahNumberInSurah}`) ?? null;
  } catch {
    return null;
  }
}
