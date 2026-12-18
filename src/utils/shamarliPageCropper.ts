/**
 * اقتصاص دقيق لكل آية من صور صفحات المصحف الشمرلي الأصلي (٥٢٢ صفحة: 002..522، بدقة 1240×1754)
 * للآيات خارج نطاق خطوط A001–A076 (من سورة النساء 4:1 إلى الناس 114:6).
 *
 * المزايا:
 * - تحميل عند الطلب فقط لجدول الإحداثيات (/data/shamarli-coords.json — 6,236 آية)
 *   وصور الصفحات المطلوبة من مستودع namat4131-lgtm/rooh-wa-rayhan-shamarli.
 * - كشف آلي للإطار البني، ولافتات السور البرتقالية، والبسملة، وخطوط النص (١٥ سطراً أو أقل).
 * - مطابقة دقيقة لمراكز دوائر أرقام الآيات عبر الانحدار الخطي المعايَر (cx = 189.03 + 1.04038 * dbx)
 *   مع التقاط الفجوة البيضاء الأولى يسار الدائرة لمنع قص أي حرف/حركة أو تسرب أي كلمة مجاورة.
 * - دعم الآيات متعددة الأسطر والآيات الممتدة عبر صفحتين (مثل 33:51 و60:1).
 * - إزالة الخلفية الفاتحة ولافتات السور وتحويل حبر الآية إلى العاجي الفاتح (#F7EEDB) بخلفية شفافة.
 */

export const SHAMARLI_COORDS_URL = '/data/shamarli-coords.json';
export const SHAMARLI_PAGE_IMAGE_BASE =
  'https://raw.githubusercontent.com/namat4131-lgtm/rooh-wa-rayhan-shamarli/main/pages';

const PAGE_W = 1240;
const PAGE_H = 1754;
const REF_W = 886;
const REF_H = 1377;

const IVORY_R = 247;
const IVORY_G = 238;
const IVORY_B = 219;

interface ShamarliCoordsFile {
  schema: number;
  ref: [number, number];
  source?: string;
  ayahs: Record<string, [number, number, number]>;
}

interface PageFrame {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

interface DetectedLine {
  idx: number;
  core0: number;
  core1: number;
  cy: number;
  y0: number;
  y1: number;
}

interface DecodedShamarliPage {
  page: number;
  width: number;
  height: number;
  data: Uint8ClampedArray;
  frame: PageFrame;
  bannerRows: Uint8Array;
  lines: DetectedLine[];
}

export interface CroppedAyahStrip {
  page: number;
  width: number;
  height: number;
  canvas: HTMLCanvasElement;
}

export interface ShamarliAyahCropData {
  key: string;
  pages: number[];
  strips: CroppedAyahStrip[];
  width: number;
  height: number;
  lineGap: number;
  dataUrl: string;
}

let coordsCache: ShamarliCoordsFile | null = null;
let coordsPromise: Promise<ShamarliCoordsFile> | null = null;
let surahMaxAyahMap: Map<number, number> | null = null;

const PAGE_CACHE_LIMIT = 8;
const pageCache = new Map<number, DecodedShamarliPage>();
const pageInflight = new Map<number, Promise<DecodedShamarliPage>>();

const CROP_CACHE_LIMIT = 24;
const cropCache = new Map<string, ShamarliAyahCropData>();
const cropInflight = new Map<string, Promise<ShamarliAyahCropData>>();

function setLru<K, V>(map: Map<K, V>, key: K, val: V, limit: number): void {
  if (map.has(key)) map.delete(key);
  map.set(key, val);
  while (map.size > limit) {
    const oldest = map.keys().next().value;
    if (oldest === undefined) break;
    map.delete(oldest);
  }
}

async function fetchShamarliCoords(): Promise<ShamarliCoordsFile> {
  if (coordsCache) return coordsCache;
  if (coordsPromise) return coordsPromise;

  coordsPromise = (async () => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 15_000);
    try {
      const resp = await fetch(SHAMARLI_COORDS_URL, {
        signal: controller.signal,
        cache: 'force-cache',
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const json = (await resp.json()) as ShamarliCoordsFile;
      if (!json?.ayahs) throw new Error('Invalid shamarli-coords format');
      coordsCache = json;
      const maxMap = new Map<number, number>();
      for (const k of Object.keys(json.ayahs)) {
        const [sStr, aStr] = k.split(':');
        const s = Number(sStr);
        const a = Number(aStr);
        const prev = maxMap.get(s) ?? 0;
        if (a > prev) maxMap.set(s, a);
      }
      surahMaxAyahMap = maxMap;
      return json;
    } catch (err) {
      coordsPromise = null;
      throw err;
    } finally {
      window.clearTimeout(timer);
    }
  })();

  return coordsPromise;
}

function getPrevAyahKey(surah: number, ayah: number): string | null {
  if (ayah > 1) return `${surah}:${ayah - 1}`;
  if (surah > 1 && surahMaxAyahMap) {
    const prevMax = surahMaxAyahMap.get(surah - 1);
    if (prevMax && prevMax > 0) return `${surah - 1}:${prevMax}`;
  }
  return null;
}

function isBrownBorder(r: number, g: number, b: number): boolean {
  return r - b > 35 && r > 90 && g < 130;
}

function isBannerPx(r: number, g: number, b: number): boolean {
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  return r - b > 30 && r > 175 && g > 105 && lum > 110 && lum < 238;
}

function isInkPx(r: number, g: number, b: number): boolean {
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  return lum < 168 && r - b < 42 && r - g < 35;
}

function inkAlpha(r: number, g: number, b: number): number {
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  if (r - b > 40 && lum > 105) return 0;
  if (lum >= 224) return 0;
  if (lum <= 92) return 255;
  const t = (224 - lum) / 132;
  return Math.max(0, Math.min(255, Math.round(Math.pow(t, 1.15) * 255)));
}

function detectFrame(data: Uint8ClampedArray, w: number, h: number): PageFrame {
  const midY = Math.floor(h / 2);
  let left = 162;
  let right = 1092;
  let foundLeft = -1;
  for (let x = 50; x < 225; x += 1) {
    const idx = (midY * w + x) * 4;
    if (isBrownBorder(data[idx], data[idx + 1], data[idx + 2])) foundLeft = x;
  }
  if (foundLeft >= 0) left = foundLeft + 1;

  let foundRight = -1;
  for (let x = 1015; x < 1190; x += 1) {
    const idx = (midY * w + x) * 4;
    if (isBrownBorder(data[idx], data[idx + 1], data[idx + 2])) {
      foundRight = x;
      break;
    }
  }
  if (foundRight >= 0) right = foundRight - 1;

  const midX = 300;
  let top = 142;
  let bottom = 1591;
  let foundTop = -1;
  for (let y = 50; y < 200; y += 1) {
    const idx = (y * w + midX) * 4;
    if (isBrownBorder(data[idx], data[idx + 1], data[idx + 2])) foundTop = y;
  }
  if (foundTop >= 0) top = foundTop + 1;

  let foundBot = -1;
  for (let y = 1545; y < 1700; y += 1) {
    const idx = (y * w + midX) * 4;
    if (isBrownBorder(data[idx], data[idx + 1], data[idx + 2])) {
      foundBot = y;
      break;
    }
  }
  if (foundBot >= 0) bottom = foundBot - 1;

  return { left, right, top, bottom };
}

function detectBannerRows(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  frame: PageFrame
): Uint8Array {
  const raw = new Uint8Array(h);
  const span = Math.max(1, Math.floor((frame.right - frame.left - 30) / 4));
  for (let y = frame.top + 4; y < frame.bottom - 4; y += 1) {
    let cnt = 0;
    const rowBase = y * w;
    for (let x = frame.left + 15; x < frame.right - 15; x += 4) {
      const idx = (rowBase + x) * 4;
      if (isBannerPx(data[idx], data[idx + 1], data[idx + 2])) cnt += 1;
    }
    if (cnt / span > 0.22) raw[y] = 1;
  }
  const expanded = new Uint8Array(raw);
  for (let y = frame.top + 4; y < frame.bottom - 4; y += 1) {
    if (!raw[y]) continue;
    const lo = Math.max(frame.top, y - 8);
    const hi = Math.min(frame.bottom, y + 8);
    for (let ny = lo; ny <= hi; ny += 1) expanded[ny] = 1;
  }
  return expanded;
}

function hasBannerBetween(bannerRows: Uint8Array, y0: number, y1: number): boolean {
  for (let y = y0; y <= y1; y += 1) {
    if (bannerRows[y]) return true;
  }
  return false;
}

function detectLines(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  frame: PageFrame,
  bannerRows: Uint8Array
): DetectedLine[] {
  const inkCounts = new Int32Array(h);
  for (let y = frame.top + 6; y < frame.bottom - 6; y += 1) {
    if (bannerRows[y]) continue;
    let cnt = 0;
    const rowBase = y * w;
    for (let x = frame.left + 8; x < frame.right - 8; x += 2) {
      const idx = (rowBase + x) * 4;
      if (isInkPx(data[idx], data[idx + 1], data[idx + 2])) cnt += 1;
    }
    inkCounts[y] = cnt;
  }

  const cores: Array<[number, number]> = [];
  let inRun = false;
  let start = 0;
  for (let y = frame.top + 6; y < frame.bottom - 6; y += 1) {
    if (inkCounts[y] >= 44 && !bannerRows[y]) {
      if (!inRun) {
        inRun = true;
        start = y;
      }
    } else if (inRun) {
      if (y - start >= 8) {
        const prev = cores[cores.length - 1];
        if (
          prev &&
          start - prev[1] <= 16 &&
          y - prev[0] <= 76 &&
          !hasBannerBetween(bannerRows, prev[1], start)
        ) {
          prev[1] = y - 1;
        } else {
          cores.push([start, y - 1]);
        }
      }
      inRun = false;
    }
  }
  if (inRun && frame.bottom - 6 - start >= 8) {
    const prev = cores[cores.length - 1];
    if (
      prev &&
      start - prev[1] <= 16 &&
      frame.bottom - 6 - prev[0] <= 76 &&
      !hasBannerBetween(bannerRows, prev[1], start)
    ) {
      prev[1] = frame.bottom - 7;
    } else {
      cores.push([start, frame.bottom - 7]);
    }
  }

  const lines: DetectedLine[] = [];
  for (let i = 0; i < cores.length; i += 1) {
    const [c0, c1] = cores[i];
    let y0 = frame.top + 6;
    if (i === 0) {
      for (let y = c0; y > frame.top + 5; y -= 1) {
        if (bannerRows[y] || (c0 - y > 40 && inkCounts[y] === 0)) {
          y0 = y + 1;
          break;
        }
      }
    } else {
      const prevC1 = cores[i - 1][1];
      if (hasBannerBetween(bannerRows, prevC1, c0)) {
        let lastBanner = prevC1;
        for (let k = prevC1; k <= c0; k += 1) {
          if (bannerRows[k]) lastBanner = k;
        }
        y0 = lastBanner + 1;
      } else {
        let bestY = Math.floor((prevC1 + c0) / 2);
        let bestV = Number.MAX_SAFE_INTEGER;
        for (let y = prevC1; y <= c0; y += 1) {
          if (inkCounts[y] < bestV) {
            bestV = inkCounts[y];
            bestY = y;
          }
        }
        y0 = bestY;
      }
    }

    let y1 = Math.min(frame.bottom - 6, c1 + 42);
    if (i === cores.length - 1) {
      // Stop strictly at first 0-ink row below last line core so bottom page-number medallion arc never leaks
      for (let y = c1 + 8; y < Math.min(frame.bottom - 5, c1 + 48); y += 1) {
        if (bannerRows[y] || inkCounts[y] === 0) {
          y1 = y - 1;
          break;
        }
      }
    } else {
      const nextC0 = cores[i + 1][0];
      if (hasBannerBetween(bannerRows, c1, nextC0)) {
        for (let k = c1; k <= nextC0; k += 1) {
          if (bannerRows[k]) {
            y1 = k - 1;
            break;
          }
        }
      } else {
        let bestY = Math.floor((c1 + nextC0) / 2);
        let bestV = Number.MAX_SAFE_INTEGER;
        for (let y = c1; y <= nextC0; y += 1) {
          if (inkCounts[y] < bestV) {
            bestV = inkCounts[y];
            bestY = y;
          }
        }
        y1 = bestY;
      }
    }

    lines.push({
      idx: i,
      core0: c0,
      core1: c1,
      cy: (c0 + c1) / 2,
      y0,
      y1,
    });
  }

  return lines;
}

function loadPageImage(page: number): Promise<HTMLImageElement> {
  const safePage = Math.max(2, Math.min(522, Math.floor(page)));
  const url = `${SHAMARLI_PAGE_IMAGE_BASE}/${String(safePage).padStart(3, '0')}.jpg`;
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = window.setTimeout(() => {
      img.src = '';
      reject(new Error(`Timeout loading page ${safePage}`));
    }, 18_000);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      reject(new Error(`Failed to load Shamarli page ${safePage}`));
    };
    img.src = url;
  });
}

async function loadDecodedPage(page: number): Promise<DecodedShamarliPage> {
  const safePage = Math.max(2, Math.min(522, Math.floor(page)));
  const cached = pageCache.get(safePage);
  if (cached) {
    setLru(pageCache, safePage, cached, PAGE_CACHE_LIMIT);
    return cached;
  }
  const inflight = pageInflight.get(safePage);
  if (inflight) return inflight;

  const promise = (async () => {
    const img = await loadPageImage(safePage);
    const w = img.naturalWidth || PAGE_W;
    const h = img.naturalHeight || PAGE_H;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('Canvas 2D unavailable');
    ctx.drawImage(img, 0, 0, w, h);
    const imgData = ctx.getImageData(0, 0, w, h);
    const frame = detectFrame(imgData.data, w, h);
    const bannerRows = detectBannerRows(imgData.data, w, h, frame);
    const lines = detectLines(imgData.data, w, h, frame, bannerRows);
    const decoded: DecodedShamarliPage = {
      page: safePage,
      width: w,
      height: h,
      data: imgData.data,
      frame,
      bannerRows,
      lines,
    };
    setLru(pageCache, safePage, decoded, PAGE_CACHE_LIMIT);
    return decoded;
  })();

  pageInflight.set(safePage, promise);
  try {
    return await promise;
  } finally {
    pageInflight.delete(safePage);
  }
}

function findLineForDbY(lines: DetectedLine[], dbY: number, scaleY: number): DetectedLine {
  const mappedY = (152 + (dbY / REF_H) * (1568 - 152)) * scaleY;
  let best = lines[0];
  let bestD = Number.MAX_SAFE_INTEGER;
  for (const ln of lines) {
    const d = Math.abs(ln.cy - mappedY);
    if (d < bestD) {
      bestD = d;
      best = ln;
    }
  }
  return best;
}

/**
 * تحديد إحداثيات القطع الدقيقة يسار دائرة رقم الآية (rosette) دون قصها أو تسرب الحرف المجاور.
 * يعتمد على المعادلة المعايرة خطياً عبر صفحات المصحف (cx = 189.03 + 1.04038 * dbx، خطأ ±1px).
 */
function findRosetteCutLeft(page: DecodedShamarliPage, dbX: number, line: DetectedLine): number {
  const scaleX = page.width / PAGE_W;
  const { data, width: w, frame } = page;
  const cxEst = (189.03 + 1.04038 * dbX) * scaleX;
  const band0 = Math.max(line.y0, line.core0 - Math.round(10 * scaleX));
  const band1 = Math.min(line.y1, line.core1 + Math.round(10 * scaleX));

  const colCount = (x: number): number => {
    if (x < frame.left + 2 || x > frame.right - 2) return 0;
    let c = 0;
    for (let y = band0; y <= band1; y += 1) {
      const idx = (y * w + x) * 4;
      if (isInkPx(data[idx], data[idx + 1], data[idx + 2])) c += 1;
    }
    return c;
  };

  let bestCx = Math.round(cxEst);
  let bestScore = -1e9;
  const searchRadius = Math.round(6 * scaleX);
  for (let cx = Math.round(cxEst) - searchRadius; cx <= Math.round(cxEst) + searchRadius; cx += 1) {
    let la = 0;
    for (let x = cx - 25; x <= cx - 16; x += 1) la = Math.max(la, colCount(x));
    let ra = 0;
    for (let x = cx + 16; x <= cx + 26; x += 1) ra = Math.max(ra, colCount(x));
    let lg = 1e9;
    for (let x = cx - 32; x <= cx - 21; x += 1) lg = Math.min(lg, colCount(x));
    let rg = 1e9;
    for (let x = cx + 21; x <= cx + 33; x += 1) rg = Math.min(rg, colCount(x));
    const score = la + ra - 2 * (lg + rg);
    if (score > bestScore) {
      bestScore = score;
      bestCx = cx;
    }
  }

  // امسح يساراً بدقة من الحافة اليسرى للدائرة وتوقّف عند أول فجوة بيضاء نظيفة (لا تعبر أبداً لكلمة مجاورة)
  const startScan = bestCx - Math.round(19 * scaleX);
  const stopScan = Math.max(frame.left + 3, bestCx - Math.round(35 * scaleX));
  const zeroRun: number[] = [];
  let minX = Math.max(frame.left + 4, bestCx - Math.round(25 * scaleX));
  let minC = Number.MAX_SAFE_INTEGER;

  for (let x = startScan; x >= stopScan; x -= 1) {
    const c = colCount(x);
    if (c === 0) {
      zeroRun.push(x);
    } else {
      if (zeroRun.length > 0) break;
      if (c < minC) {
        minC = c;
        minX = x;
      }
    }
  }

  if (zeroRun.length > 0) {
    return zeroRun[Math.floor(zeroRun.length / 2)];
  }
  return minX;
}

function hasInkInBox(
  page: DecodedShamarliPage,
  x0: number,
  x1: number,
  line: DetectedLine
): boolean {
  const { data, width: w, height: h } = page;
  let cnt = 0;
  const yStart = Math.max(0, line.core0 - 4);
  const yEnd = Math.min(h - 1, line.core1 + 4);
  const sx = Math.max(0, Math.floor(x0));
  const ex = Math.min(w - 1, Math.floor(x1));
  for (let y = yStart; y <= yEnd; y += 2) {
    const rowBase = y * w;
    for (let x = sx; x <= ex; x += 2) {
      const idx = (rowBase + x) * 4;
      if (isInkPx(data[idx], data[idx + 1], data[idx + 2])) {
        cnt += 1;
        if (cnt >= 18) return true;
      }
    }
  }
  return false;
}

function refineStripVerticalBounds(
  page: DecodedShamarliPage,
  x0: number,
  x1: number,
  line: DetectedLine
): [number, number] {
  const { data, width: w, height: h, lines } = page;
  const prevLine = line.idx > 0 ? lines[line.idx - 1] : null;
  const nextLine = line.idx + 1 < lines.length ? lines[line.idx + 1] : null;

  let y0 = line.y0;
  if (prevLine && y0 <= prevLine.core1) {
    let bestY = line.y0;
    let bestV = Number.MAX_SAFE_INTEGER;
    for (let y = prevLine.core1; y < line.core0; y += 1) {
      let v = 0;
      const rowBase = y * w;
      for (let x = x0; x <= x1; x += 2) {
        const idx = (rowBase + x) * 4;
        if (isInkPx(data[idx], data[idx + 1], data[idx + 2])) v += 1;
      }
      if (v < bestV || (v === bestV && y < bestY)) {
        bestV = v;
        bestY = y;
      }
    }
    y0 = bestY;
  }

  let y1 = line.y1;
  if (nextLine && y1 >= nextLine.core0) {
    let bestY = line.y1;
    let bestV = Number.MAX_SAFE_INTEGER;
    for (let y = line.core1; y < nextLine.core0; y += 1) {
      let v = 0;
      const rowBase = y * w;
      for (let x = x0; x <= x1; x += 2) {
        const idx = (rowBase + x) * 4;
        if (isInkPx(data[idx], data[idx + 1], data[idx + 2])) v += 1;
      }
      if (v < bestV || (v === bestV && y > bestY)) {
        bestV = v;
        bestY = y;
      }
    }
    y1 = bestY;
  }

  return [Math.max(0, y0), Math.min(h - 1, y1)];
}

function extractIvoryStrip(
  page: DecodedShamarliPage,
  rawX0: number,
  rawX1: number,
  line: DetectedLine
): CroppedAyahStrip | null {
  const { data, width: w, frame, bannerRows } = page;
  const x0 = Math.max(frame.left + 4, Math.floor(rawX0));
  const x1 = Math.min(frame.right - 4, Math.floor(rawX1));
  if (x1 <= x0 + 8) return null;

  const [y0, y1] = refineStripVerticalBounds(page, x0, x1, line);
  let minX = x1;
  let maxX = x0;
  let minY = y1;
  let maxY = y0;
  let found = false;

  for (let y = y0; y <= y1; y += 1) {
    if (bannerRows[y]) continue;
    const rowBase = y * w;
    for (let x = x0; x <= x1; x += 1) {
      const idx = (rowBase + x) * 4;
      if (inkAlpha(data[idx], data[idx + 1], data[idx + 2]) > 25) {
        found = true;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (!found || maxX - minX < 12 || maxY - minY < 12) return null;

  const pad = 4;
  const sx0 = Math.max(x0, minX - pad);
  const sx1 = Math.min(x1, maxX + pad);
  const sy0 = Math.max(y0, minY - pad);
  const sy1 = Math.min(y1, maxY + pad);

  const sw = sx1 - sx0 + 1;
  const sh = sy1 - sy0 + 1;
  const canvas = document.createElement('canvas');
  canvas.width = sw;
  canvas.height = sh;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const out = ctx.createImageData(sw, sh);
  const outData = out.data;

  for (let dy = 0; dy < sh; dy += 1) {
    const y = sy0 + dy;
    if (bannerRows[y]) continue;
    const srcRow = y * w;
    const dstRow = dy * sw;
    for (let dx = 0; dx < sw; dx += 1) {
      const srcIdx = (srcRow + sx0 + dx) * 4;
      const a = inkAlpha(data[srcIdx], data[srcIdx + 1], data[srcIdx + 2]);
      if (a === 0) continue;
      const dstIdx = (dstRow + dx) * 4;
      outData[dstIdx] = IVORY_R;
      outData[dstIdx + 1] = IVORY_G;
      outData[dstIdx + 2] = IVORY_B;
      outData[dstIdx + 3] = a;
    }
  }

  ctx.putImageData(out, 0, 0);
  return {
    page: page.page,
    width: sw,
    height: sh,
    canvas,
  };
}

function composeStripsDataUrl(
  strips: CroppedAyahStrip[],
  lineGap: number
): { width: number; height: number; dataUrl: string } {
  const padX = 12;
  const padY = 10;
  const maxW = strips.reduce((acc, s) => Math.max(acc, s.width), 0);
  const totalH =
    strips.reduce((acc, s) => acc + s.height, 0) + lineGap * Math.max(0, strips.length - 1);

  const width = maxW + padX * 2;
  const height = totalH + padY * 2;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { width, height, dataUrl: strips[0]?.canvas.toDataURL('image/png') || '' };
  }

  let curY = padY;
  for (const strip of strips) {
    const drawX = Math.round((width - strip.width) / 2);
    ctx.drawImage(strip.canvas, drawX, curY);
    curY += strip.height + lineGap;
  }

  return {
    width,
    height,
    dataUrl: canvas.toDataURL('image/png'),
  };
}

/**
 * تحميل واقتصاص أي آية من صفحات المصحف الشمرلي الأصلي (522 صفحة) مع دمج الأسطر والصفحات المتداخلة.
 */
export async function loadShamarliAyahCrop(
  surah: number,
  ayah: number
): Promise<ShamarliAyahCropData> {
  const key = `${surah}:${ayah}`;
  const cached = cropCache.get(key);
  if (cached) {
    setLru(cropCache, key, cached, CROP_CACHE_LIMIT);
    return cached;
  }
  const inflight = cropInflight.get(key);
  if (inflight) return inflight;

  const promise = (async (): Promise<ShamarliAyahCropData> => {
    const coords = await fetchShamarliCoords();
    const entry = coords.ayahs[key];
    if (!entry) {
      throw new Error(`Missing Shamarli coordinates for ${key}`);
    }
    const [cp, cx, cy] = entry;
    const pdata = await loadDecodedPage(cp);
    if (pdata.lines.length === 0) {
      throw new Error(`No text lines detected on Shamarli page ${cp}`);
    }

    const scaleY = pdata.height / PAGE_H;
    const currLine = findLineForDbY(pdata.lines, cy, scaleY);
    const currCutLeft = findRosetteCutLeft(pdata, cx, currLine);
    const strips: CroppedAyahStrip[] = [];
    const usedPages = new Set<number>([cp]);

    if (ayah === 1) {
      // البحث عن لافتة السورة البرتقالية أعلى الآية الأولى في نفس الصفحة
      let bannerAbove = -1;
      for (let y = currLine.y0 - 1; y > pdata.frame.top; y -= 1) {
        if (pdata.bannerRows[y]) {
          bannerAbove = y;
          break;
        }
      }

      if (bannerAbove >= 0) {
        let sLines = pdata.lines.filter(
          (ln) => ln.cy > bannerAbove && ln.idx <= currLine.idx
        );
        // تخطّي سطر البسملة (السطر الأول بعد اللافتة) لجميع السور عدا سورة التوبة (9)
        if (surah !== 9 && sLines.length >= 2) {
          sLines = sLines.slice(1);
        }
        for (const ln of sLines) {
          const st =
            ln.idx === currLine.idx
              ? extractIvoryStrip(pdata, currCutLeft, pdata.frame.right - 4, ln)
              : extractIvoryStrip(pdata, pdata.frame.left + 4, pdata.frame.right - 4, ln);
          if (st) strips.push(st);
        }
      } else {
        // حالة لافتة السورة في أسفل الصفحة السابقة (مثل سورة الممتحنة 60:1)
        if (cp - 1 >= 2) {
          const ppdata = await loadDecodedPage(cp - 1);
          let pBanner = -1;
          for (let y = ppdata.frame.bottom - 4; y > ppdata.frame.top; y -= 1) {
            if (ppdata.bannerRows[y]) {
              pBanner = y;
              break;
            }
          }
          if (pBanner >= 0) {
            let pLines = ppdata.lines.filter((ln) => ln.cy > pBanner);
            if (surah !== 9 && pLines.length >= 1) {
              pLines = pLines.slice(1);
            }
            for (const ln of pLines) {
              const st = extractIvoryStrip(
                ppdata,
                ppdata.frame.left + 4,
                ppdata.frame.right - 4,
                ln
              );
              if (st) {
                strips.push(st);
                usedPages.add(cp - 1);
              }
            }
          }
        }
        for (const ln of pdata.lines.slice(0, currLine.idx + 1)) {
          const st =
            ln.idx === currLine.idx
              ? extractIvoryStrip(pdata, currCutLeft, pdata.frame.right - 4, ln)
              : extractIvoryStrip(pdata, pdata.frame.left + 4, pdata.frame.right - 4, ln);
          if (st) strips.push(st);
        }
      }
    } else {
      const prevKey = getPrevAyahKey(surah, ayah);
      const prevEntry = prevKey ? coords.ayahs[prevKey] : null;

      if (prevEntry && prevEntry[0] === cp) {
        const [, px, py] = prevEntry;
        const prevLine = findLineForDbY(pdata.lines, py, scaleY);
        const prevCutLeft = findRosetteCutLeft(pdata, px, prevLine);

        if (prevLine.idx === currLine.idx) {
          const st = extractIvoryStrip(pdata, currCutLeft, prevCutLeft, currLine);
          if (st) strips.push(st);
        } else {
          if (hasInkInBox(pdata, pdata.frame.left + 4, prevCutLeft, prevLine)) {
            const st = extractIvoryStrip(pdata, pdata.frame.left + 4, prevCutLeft, prevLine);
            if (st) strips.push(st);
          }
          for (const ln of pdata.lines.slice(prevLine.idx + 1, currLine.idx)) {
            const st = extractIvoryStrip(
              pdata,
              pdata.frame.left + 4,
              pdata.frame.right - 4,
              ln
            );
            if (st) strips.push(st);
          }
          const st = extractIvoryStrip(pdata, currCutLeft, pdata.frame.right - 4, currLine);
          if (st) strips.push(st);
        }
      } else if (prevEntry) {
        // آية ممتدة عبر صفحتين (مثل 33:51 بين صفحتَي 355 و356)
        const [pp, px, py] = prevEntry;
        const ppdata = await loadDecodedPage(pp);
        const pScaleY = ppdata.height / PAGE_H;
        const prevLine = findLineForDbY(ppdata.lines, py, pScaleY);
        const prevCutLeft = findRosetteCutLeft(ppdata, px, prevLine);

        if (hasInkInBox(ppdata, ppdata.frame.left + 4, prevCutLeft, prevLine)) {
          const st = extractIvoryStrip(ppdata, ppdata.frame.left + 4, prevCutLeft, prevLine);
          if (st) {
            strips.push(st);
            usedPages.add(pp);
          }
        }
        for (const ln of ppdata.lines.slice(prevLine.idx + 1)) {
          const st = extractIvoryStrip(
            ppdata,
            ppdata.frame.left + 4,
            ppdata.frame.right - 4,
            ln
          );
          if (st) {
            strips.push(st);
            usedPages.add(pp);
          }
        }
        for (const ln of pdata.lines.slice(0, currLine.idx)) {
          const st = extractIvoryStrip(
            pdata,
            pdata.frame.left + 4,
            pdata.frame.right - 4,
            ln
          );
          if (st) strips.push(st);
        }
        const st = extractIvoryStrip(pdata, currCutLeft, pdata.frame.right - 4, currLine);
        if (st) strips.push(st);
      } else {
        const st = extractIvoryStrip(pdata, currCutLeft, pdata.frame.right - 4, currLine);
        if (st) strips.push(st);
      }
    }

    if (strips.length === 0) {
      throw new Error(`No ink pixels extracted for Shamarli ayah ${key}`);
    }

    const lineGap = 14;
    const composed = composeStripsDataUrl(strips, lineGap);
    const result: ShamarliAyahCropData = {
      key,
      pages: Array.from(usedPages).sort((a, b) => a - b),
      strips,
      width: composed.width,
      height: composed.height,
      lineGap,
      dataUrl: composed.dataUrl,
    };

    setLru(cropCache, key, result, CROP_CACHE_LIMIT);
    return result;
  })();

  cropInflight.set(key, promise);
  try {
    return await promise;
  } finally {
    cropInflight.delete(key);
  }
}

/**
 * إرجاع رقم صفحة المصحف الشمرلي (1..522) لآية محددة من جدول الإحداثيات المحمّل عند الطلب
 */
export async function getShamarliAyahPage(
  surahNumber: number,
  ayahNumberInSurah: number
): Promise<number | null> {
  try {
    const coords = await fetchShamarliCoords();
    const entry = coords.ayahs[`${surahNumber}:${ayahNumberInSurah}`];
    if (entry && typeof entry[0] === 'number' && entry[0] >= 1 && entry[0] <= 522) {
      return entry[0];
    }
    return null;
  } catch {
    return null;
  }
}

