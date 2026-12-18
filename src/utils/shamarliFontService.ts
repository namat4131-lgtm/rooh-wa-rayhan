import { ShamarliAyahCropData, loadShamarliAyahCrop } from './shamarliPageCropper';

/**
 * خدمة تحميل خطوط مصحف الشمرلي (أحمد الغريب — A001–A076، مكتملة 76/76 ملفاً: الفاتحة والبقرة وآل عمران 493 آية)
 * عند الطلب، مع اقتصاص دقيق لباقي الآيات (النساء 4:1 إلى الناس 114:6) من صور صفحات المصحف الشمرلي الأصلي 522.
 *
 * قواعد صارمة:
 * - لا تعديل على ملفات الخطوط ولا إعادة كتابة لنص الآية.
 * - لا استبدال بخط عربي عادي يدّعي أنه الشمرلي لأي آية من المصحف.
 */

export const SHAMARLI_FONT_MAP_URL =
  'https://raw.githubusercontent.com/namat4131-lgtm/tarjuman-shamarli-fonts/main/shamarli-glyph-map.json';

export const SHAMARLI_FONT_BASE_URL =
  'https://raw.githubusercontent.com/namat4131-lgtm/tarjuman-shamarli-fonts/main/fonts';

export const SAHIH_INTERNATIONAL_API_BASE = 'https://api.alquran.cloud/v1/ayah';

export interface ShamarliGlyphMapSegment {
  page: number;
  font: string;
  start: number;
  count: number;
}

export interface ShamarliGlyphMapData {
  schema: number;
  encoding?: string;
  coverage?: {
    pages?: [number, number];
    surahsComplete?: number[];
    ayahs?: number;
  };
  ayahs: Record<string, ShamarliGlyphMapSegment[]>;
}

export interface LoadedShamarliSegment {
  page: number;
  fontFile: string;
  fontFamily: string;
  glyphs: string[];
  text: string;
}

export type ShamarliAyahLoadResult =
  | {
      status: 'ready';
      key: string;
      segments: LoadedShamarliSegment[];
    }
  | {
      status: 'crop';
      key: string;
      pages: number[];
      crop: ShamarliAyahCropData;
    }
  | {
      status: 'error';
      key: string;
      reason: string;
    };

let glyphMapPromise: Promise<ShamarliGlyphMapData> | null = null;
let cachedGlyphMap: ShamarliGlyphMapData | null = null;

const loadedFontFamilies = new Map<string, string>();
const inFlightFonts = new Map<string, Promise<string>>();
const failedFonts = new Map<string, { at: number; reason: string }>();
const FAILED_FONT_RETRY_MS = 5_000;

const sahihTranslationCache = new Map<string, string>();
const sahihInFlight = new Map<string, Promise<string | null>>();

export function getShamarliFontFamilyName(fontFile: string): string {
  const safeBase = fontFile.replace(/\.ttf$/i, '').replace(/[^a-zA-Z0-9_-]/g, '_');
  return `ElgharibShamarli_${safeBase}`;
}

export function buildGlyphsForSegment(segment: ShamarliGlyphMapSegment): string[] {
  const count = Math.max(0, Math.floor(segment.count));
  const glyphs: string[] = [];
  for (let i = 0; i < count; i += 1) {
    glyphs.push(String.fromCodePoint(segment.start + i));
  }
  return glyphs;
}

export async function fetchShamarliGlyphMap(): Promise<ShamarliGlyphMapData> {
  if (cachedGlyphMap) return cachedGlyphMap;
  if (glyphMapPromise) return glyphMapPromise;

  glyphMapPromise = (async () => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 12_000);
    try {
      const response = await fetch(SHAMARLI_FONT_MAP_URL, {
        signal: controller.signal,
        cache: 'no-cache',
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data = (await response.json()) as ShamarliGlyphMapData;
      if (!data || typeof data !== 'object' || !data.ayahs) {
        throw new Error('Invalid shamarli-glyph-map format');
      }
      cachedGlyphMap = data;
      return data;
    } catch (err) {
      glyphMapPromise = null;
      throw err;
    } finally {
      window.clearTimeout(timeoutId);
    }
  })();

  return glyphMapPromise;
}

async function ensureShamarliFontLoaded(fontFile: string): Promise<string> {
  const existing = loadedFontFamilies.get(fontFile);
  if (existing) return existing;

  const recentFail = failedFonts.get(fontFile);
  if (recentFail && Date.now() - recentFail.at < FAILED_FONT_RETRY_MS) {
    throw new Error(recentFail.reason);
  }

  const inflight = inFlightFonts.get(fontFile);
  if (inflight) return inflight;

  const familyName = getShamarliFontFamilyName(fontFile);
  const url = `${SHAMARLI_FONT_BASE_URL}/${encodeURIComponent(fontFile)}`;

  const promise = (async () => {
    try {
      if (typeof FontFace === 'undefined' || !document.fonts) {
        throw new Error('FontFace API unsupported');
      }
      const face = new FontFace(familyName, `url("${url}")`, {
        display: 'block',
      });
      const loaded = await face.load();
      document.fonts.add(loaded);
      loadedFontFamilies.set(fontFile, familyName);
      failedFonts.delete(fontFile);
      return familyName;
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'Font load failed';
      failedFonts.set(fontFile, { at: Date.now(), reason });
      throw new Error(reason);
    } finally {
      inFlightFonts.delete(fontFile);
    }
  })();

  inFlightFonts.set(fontFile, promise);
  return promise;
}

async function loadCropResult(surah: number, ayah: number, key: string): Promise<ShamarliAyahLoadResult> {
  try {
    const crop = await loadShamarliAyahCrop(surah, ayah);
    return {
      status: 'crop',
      key,
      pages: crop.pages,
      crop,
    };
  } catch {
    return {
      status: 'error',
      key,
      reason: 'تعذّر تحميل صفحة المصحف الشمرلي حالياً. تحقّق من الاتصال بالإنترنت وحاول مرة أخرى.',
    };
  }
}

/**
 * تحميل تمثيل الشمرلي لآية محددة:
 * - السور ١–٣ (الفاتحة والبقرة وآل عمران — 493 آية): خطوط Elgharib A001–A076 الأصلية عند الطلب.
 * - السور ٤–١١٤ (النساء إلى الناس): اقتصاص دقيق من صفحات المصحف الشمرلي الأصلي 522.
 */
export async function loadShamarliAyahGlyphs(
  surah: number,
  ayah: number
): Promise<ShamarliAyahLoadResult> {
  const key = `${surah}:${ayah}`;

  // السور من النساء (4) إلى الناس (114) تُقتص مباشرة من صور صفحات المصحف الشمرلي الأصلي 522
  if (surah >= 4) {
    return loadCropResult(surah, ayah, key);
  }

  let map: ShamarliGlyphMapData;
  try {
    map = await fetchShamarliGlyphMap();
  } catch {
    return loadCropResult(surah, ayah, key);
  }

  const rawSegments = map.ayahs[key];
  if (!rawSegments || rawSegments.length === 0) {
    return loadCropResult(surah, ayah, key);
  }

  const uniqueFonts = Array.from(new Set(rawSegments.map((s) => s.font)));
  const fontLoadResults = await Promise.allSettled(
    uniqueFonts.map((fontFile) => ensureShamarliFontLoaded(fontFile))
  );

  const hasRejected = fontLoadResults.some((r) => r.status === 'rejected');
  if (hasRejected) {
    return loadCropResult(surah, ayah, key);
  }

  const segments: LoadedShamarliSegment[] = rawSegments.map((seg) => {
    const glyphs = buildGlyphsForSegment(seg);
    return {
      page: seg.page,
      fontFile: seg.font,
      fontFamily: getShamarliFontFamilyName(seg.font),
      glyphs,
      text: glyphs.join(''),
    };
  });

  return {
    status: 'ready',
    key,
    segments,
  };
}

/**
 * جلب ترجمة Sahih International الموثوقة (en.sahih) مع تخزين مؤقت في الذاكرة.
 */
export async function fetchSahihInternational(
  surah: number,
  ayah: number
): Promise<string | null> {
  const key = `${surah}:${ayah}`;
  const cached = sahihTranslationCache.get(key);
  if (cached) return cached;

  const inflight = sahihInFlight.get(key);
  if (inflight) return inflight;

  const promise = (async () => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 10_000);
    try {
      const response = await fetch(
        `${SAHIH_INTERNATIONAL_API_BASE}/${encodeURIComponent(String(surah))}:${encodeURIComponent(
          String(ayah)
        )}/en.sahih`,
        { signal: controller.signal }
      );
      if (!response.ok) return null;
      const json = (await response.json()) as {
        code?: number;
        data?: { text?: string };
      };
      const text = json?.data?.text?.trim();
      if (!text) return null;
      sahihTranslationCache.set(key, text);
      return text;
    } catch {
      return null;
    } finally {
      window.clearTimeout(timeoutId);
      sahihInFlight.delete(key);
    }
  })();

  sahihInFlight.set(key, promise);
  return promise;
}

/**
 * تنسيق الثواني بصيغة mm:ss.
 */
export function formatAudioClock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

/**
 * توليد ارتفاعات موجة صوتية متناسقة وحتمية بناءً على معرّف الآية (٠.٢٢ .. ١.٠).
 */
export function buildDeterministicWaveform(seedText: string, barCount: number): number[] {
  let seed = 2166136261;
  for (let i = 0; i < seedText.length; i += 1) {
    seed ^= seedText.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }
  const bars: number[] = [];
  for (let i = 0; i < barCount; i += 1) {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    const rand = ((seed >>> 0) % 1000) / 1000;
    const pos = i / Math.max(1, barCount - 1);
    const envelope = Math.sin(pos * Math.PI) * 0.65 + 0.35;
    const value = Math.max(0.18, Math.min(1, (0.28 + rand * 0.72) * envelope));
    bars.push(Number(value.toFixed(3)));
  }
  return bars;
}
