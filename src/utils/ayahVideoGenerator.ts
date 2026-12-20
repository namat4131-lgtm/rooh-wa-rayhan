import { Reciter } from '../types';
import { getSurahAudioUrl } from '../data/recitersData';
import {
  CORS_FALLBACK_RECITER_NAME,
  getAyahAudioUrlCandidates,
} from './ayahAudioShare';
import {
  AyahTimingSegment,
  fetchSurahAyahTimings,
} from './recitationTimingService';
import {
  ShamarliAyahLoadResult,
  loadShamarliAyahGlyphs,
} from './shamarliFontService';
import {
  KingFahdTranslationLangId,
  getTranslatedAyahOffline,
  getTranslationSpec,
} from '../services/kingFahdTranslations';
import {
  OFFICIAL_ROOH_LOGO_URL,
  ShamarliCardResolution,
  ShamarliVideoThemeId,
  ShamarliVideoThemeSpec,
  bgBrightnessToOverlayAlpha,
  drawCoverImage,
  drawShamarliDynamicOverlayToContext,
  drawShamarliStaticLayerToContext,
  getShamarliDynamicAudioRegion,
  loadCardImage,
  prepareShamarliCardLayout,
} from './shamarliShareCard';

export interface AyahVideoProgress {
  phase: 'preparing' | 'recording' | 'finalizing';
  percent: number; // 0..100
  elapsedSec: number;
  totalSec: number;
  currentAyah: number;
  totalAyahs: number;
  statusText: string;
  resolvedReciterName?: string;
  usedFallbackReciter?: boolean;
  profileLabel?: string;
}

export interface GeneratedAyahVideo {
  file: File;
  blob: Blob;
  mimeType: string;
  fileName: string;
  duration: number;
  width: number;
  height: number;
  resolvedReciterName: string;
  usedFallbackReciter: boolean;
  profileLabel: string;
  posterDataUrl: string | null;
}

export interface AyahRangeAudioInfo {
  duration: number;
  resolvedReciterName: string;
  usedFallbackReciter: boolean;
  sourceKind: 'everyayah' | 'mp3quran-timed' | 'fallback-everyayah' | 'unavailable';
}

export interface VideoEncodingProfile {
  resolution: ShamarliCardResolution;
  width: number;
  height: number;
  fps: number;
  videoBitsPerSecond: number;
  audioBitsPerSecond: number;
  label: string;
  isLowEnd: boolean;
}

export type ExportQualityId = 'video-720' | 'video-1080' | 'image-1080' | 'image-2160';

export interface ExportQualitySpec {
  id: ExportQualityId;
  kind: 'video' | 'image';
  label: string;
  width: number;
  height: number;
}

export const EXPORT_QUALITY_OPTIONS: ExportQualitySpec[] = [
  {
    id: 'video-720',
    kind: 'video',
    label: 'فيديو 720×1280 — خفيفة للهواتف الضعيفة',
    width: 720,
    height: 1280,
  },
  {
    id: 'video-1080',
    kind: 'video',
    label: 'فيديو 1080×1920 — عالية',
    width: 1080,
    height: 1920,
  },
  {
    id: 'image-1080',
    kind: 'image',
    label: 'صورة 1080×1920',
    width: 1080,
    height: 1920,
  },
  {
    id: 'image-2160',
    kind: 'image',
    label: 'صورة 2160×3840',
    width: 2160,
    height: 3840,
  },
];

const EXPORT_QUALITY_STORAGE_KEY = 'rwr_studio_export_quality_v1';

export function isWeakDeviceHint(): boolean {
  const nav =
    typeof navigator !== 'undefined'
      ? (navigator as Navigator & { deviceMemory?: number; hardwareConcurrency?: number })
      : null;
  const mem = typeof nav?.deviceMemory === 'number' ? nav.deviceMemory : 8;
  const cores = typeof nav?.hardwareConcurrency === 'number' ? nav.hardwareConcurrency : 8;
  return mem <= 4 || cores <= 4;
}

export function getDefaultExportQuality(): ExportQualityId {
  return isWeakDeviceHint() ? 'video-720' : 'video-1080';
}

export function getSavedExportQuality(): ExportQualityId {
  try {
    const raw = localStorage.getItem(EXPORT_QUALITY_STORAGE_KEY);
    if (raw && EXPORT_QUALITY_OPTIONS.some((o) => o.id === raw)) {
      return raw as ExportQualityId;
    }
  } catch {
    // ignore storage errors
  }
  return getDefaultExportQuality();
}

export function saveExportQuality(quality: ExportQualityId): void {
  try {
    localStorage.setItem(EXPORT_QUALITY_STORAGE_KEY, quality);
  } catch {
    // ignore storage errors
  }
}

export function estimateExportSizeLabel(quality: ExportQualityId, durationSec: number): string {
  if (quality === 'image-1080') {
    return 'الحجم التقريبي: 0.6 – 1.2 م.ب';
  }
  if (quality === 'image-2160') {
    return 'الحجم التقريبي: 1.5 – 3.5 م.ب';
  }
  const safeDur = Number.isFinite(durationSec) && durationSec > 0 ? durationSec : 0;
  if (safeDur <= 0) {
    return quality === 'video-720'
      ? 'الحجم التقريبي: ~1.1 م.ب لكل 6 ثوانٍ'
      : 'الحجم التقريبي: ~2.5 م.ب لكل 6 ثوانٍ';
  }
  const bps = quality === 'video-720' ? 1_400_000 + 96_000 : 3_200_000 + 128_000;
  const approxMb = ((bps / 8) * safeDur) / (1024 * 1024);
  const formatted = approxMb < 1 ? `${Math.max(100, Math.round(approxMb * 1024))} ك.ب` : `${approxMb.toFixed(1)} م.ب`;
  return `الحجم التقريبي للملف: ~${formatted}`;
}

export function resolveVideoProfile(
  forceLighter = false,
  videoQualityOverride?: '720x1280' | '1080x1920'
): VideoEncodingProfile {
  if (forceLighter) {
    return {
      resolution: '540x960',
      width: 540,
      height: 960,
      fps: 12,
      videoBitsPerSecond: 900_000,
      audioBitsPerSecond: 80_000,
      label: 'جودة خفيفة (540×960)',
      isLowEnd: true,
    };
  }

  const chosen =
    videoQualityOverride || (isWeakDeviceHint() ? '720x1280' : '1080x1920');

  if (chosen === '720x1280') {
    return {
      resolution: '720x1280',
      width: 720,
      height: 1280,
      fps: 15,
      videoBitsPerSecond: 1_400_000,
      audioBitsPerSecond: 96_000,
      label: 'خفيفة للهواتف الضعيفة (720×1280)',
      isLowEnd: true,
    };
  }

  return {
    resolution: '1080x1920',
    width: 1080,
    height: 1920,
    fps: 24,
    videoBitsPerSecond: 3_200_000,
    audioBitsPerSecond: 128_000,
    label: 'جودة عالية (1080×1920)',
    isLowEnd: false,
  };
}

export interface GenerateShamarliRangeVideoOptions {
  surahNumber: number;
  surahName: string;
  startAyah: number;
  endAyah: number;
  globalStartOffset: number;
  reciter: Reciter;
  reciterLabel: string;
  logoUrl?: string;
  themeId?: ShamarliVideoThemeId | 'custom';
  customThemeSpec?: ShamarliVideoThemeSpec | null;
  translationLangId?: KingFahdTranslationLangId;
  customBgDataUrl?: string | null;
  customBgVideoUrl?: string | null;
  bgBrightnessPct?: number;
  videoQualityOverride?: '720x1280' | '1080x1920';
  forceLighter?: boolean;
  signal: AbortSignal;
  onProgress: (progress: AyahVideoProgress) => void;
}

const TAIL_MARGIN_MS = 650;
const START_WARMUP_MS = 140;
const MAX_TIMED_SURAH_BYTES = 20 * 1024 * 1024; // 20 MB safety cap for full-surah slicing

const durationCache = new Map<string, number>();

function toArabicDigits(value: number | string): string {
  const map = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(value).replace(/\d/g, (d) => map[Number(d)] ?? d);
}

function createAbortError(): Error {
  const err = new Error('تم إلغاء توليد الفيديو');
  err.name = 'AbortError';
  return err;
}

function throwIfAborted(signal: AbortSignal): void {
  if (signal.aborted) {
    throw createAbortError();
  }
}

function waitAbortable(ms: number, signal: AbortSignal): Promise<void> {
  if (signal.aborted) return Promise.reject(createAbortError());
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      window.clearTimeout(timer);
      reject(createAbortError());
    };
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

function yieldToMain(): Promise<void> {
  const navWithScheduler = globalThis as unknown as {
    scheduler?: { yield?: () => Promise<void> };
  };
  if (typeof navWithScheduler.scheduler?.yield === 'function') {
    return navWithScheduler.scheduler.yield();
  }
  return new Promise((resolve) => window.setTimeout(resolve, 0));
}

function pickSupportedVideoMimeType(): string {
  if (typeof MediaRecorder === 'undefined' || !MediaRecorder.isTypeSupported) {
    return '';
  }
  const candidates = [
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4;codecs=avc1,mp4a.40.2',
    'video/mp4',
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
  ];
  return candidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';
}

function probeSingleUrlMetadataDuration(url: string, timeoutMs = 8000): Promise<number | null> {
  return new Promise((resolve) => {
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.crossOrigin = 'anonymous';
    let settled = false;
    const finish = (val: number | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      audio.onloadedmetadata = null;
      audio.onerror = null;
      audio.src = '';
      resolve(val);
    };
    const timer = window.setTimeout(() => finish(null), timeoutMs);
    audio.onloadedmetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        finish(audio.duration);
      } else {
        finish(null);
      }
    };
    audio.onerror = () => finish(null);
    audio.src = url;
  });
}

function getTimedRangeSegments(
  timings: AyahTimingSegment[] | null,
  startAyah: number,
  endAyah: number
): AyahTimingSegment[] | null {
  if (!timings || timings.length === 0) return null;
  const result: AyahTimingSegment[] = [];
  for (let n = startAyah; n <= endAyah; n += 1) {
    const seg = timings.find((t) => t.ayah === n);
    if (!seg || seg.endMs <= seg.startMs) return null;
    result.push(seg);
  }
  return result;
}

/**
 * قياس المدة الحقيقية لمدى الآيات المحدد واسم القارئ الفعلي (مع دعم نفس القارئ عبر توقيتات MP3Quran)
 * لضمان عدم ظهور 0:00 في مشغّل البطاقة.
 */
export async function probeAyahRangeAudioInfo(params: {
  surahNumber: number;
  startAyah: number;
  endAyah: number;
  globalStartOffset: number;
  reciter: Reciter;
  signal?: AbortSignal;
}): Promise<AyahRangeAudioInfo> {
  const { surahNumber, startAyah, endAyah, globalStartOffset, reciter, signal } = params;

  // 1) إذا كان للقارئ مجلد آية-بآية في everyayah.com (CORS *)
  if (reciter.everyAyahFolder) {
    let total = 0;
    let allFound = true;
    for (let n = startAyah; n <= endAyah; n += 1) {
      if (signal?.aborted) break;
      const cacheKey = `${reciter.everyAyahFolder}|${surahNumber}:${n}`;
      const cached = durationCache.get(cacheKey);
      if (cached && cached > 0) {
        total += cached;
        continue;
      }
      const s = String(surahNumber).padStart(3, '0');
      const a = String(n).padStart(3, '0');
      const url = `https://everyayah.com/data/${reciter.everyAyahFolder}/${s}${a}.mp3`;
      const dur = await probeSingleUrlMetadataDuration(url);
      if (dur && dur > 0) {
        durationCache.set(cacheKey, dur);
        total += dur;
      } else {
        allFound = false;
        break;
      }
    }
    if (allFound && total > 0) {
      return {
        duration: total,
        resolvedReciterName: reciter.name,
        usedFallbackReciter: false,
        sourceKind: 'everyayah',
      };
    }
  }

  // 2) إذا كان القارئ من MP3Quran بدون everyAyahFolder (مثل أحمد الحواشي) — جلب التوقيتات الفعلية من API يدعم CORS *
  if (reciter.server) {
    const timings = await fetchSurahAyahTimings(reciter.server, surahNumber).catch(() => null);
    if (signal?.aborted) {
      return {
        duration: 0,
        resolvedReciterName: reciter.name,
        usedFallbackReciter: false,
        sourceKind: 'unavailable',
      };
    }
    const segs = getTimedRangeSegments(timings, startAyah, endAyah);
    if (segs) {
      const total = segs.reduce((sum, seg) => sum + (seg.endMs - seg.startMs) / 1000, 0);
      if (total > 0) {
        return {
          duration: total,
          resolvedReciterName: reciter.name,
          usedFallbackReciter: false,
          sourceKind: 'mp3quran-timed',
        };
      }
    }
  }

  // 3) البديل الموثوق الداعم لـ CORS بالكامل: everyayah.com/data/Alafasy_128kbps
  let fallbackTotal = 0;
  for (let n = startAyah; n <= endAyah; n += 1) {
    if (signal?.aborted) break;
    const cacheKey = `Alafasy_128kbps|${surahNumber}:${n}`;
    const cached = durationCache.get(cacheKey);
    if (cached && cached > 0) {
      fallbackTotal += cached;
      continue;
    }
    const candidates = getAyahAudioUrlCandidates(reciter, surahNumber, n, globalStartOffset + n);
    const fbUrl = candidates[candidates.length - 1];
    const dur = await probeSingleUrlMetadataDuration(fbUrl);
    if (dur && dur > 0) {
      durationCache.set(cacheKey, dur);
      fallbackTotal += dur;
    }
  }

  if (fallbackTotal > 0) {
    return {
      duration: fallbackTotal,
      resolvedReciterName: CORS_FALLBACK_RECITER_NAME,
      usedFallbackReciter: true,
      sourceKind: 'fallback-everyayah',
    };
  }

  return {
    duration: 0,
    resolvedReciterName: reciter.name,
    usedFallbackReciter: false,
    sourceKind: 'unavailable',
  };
}

/**
 * قص جزء محدد بالثواني من AudioBuffer إلى AudioBuffer مستقل دقيق المدة
 */
function sliceAudioBuffer(
  audioCtx: AudioContext,
  source: AudioBuffer,
  startSec: number,
  endSec: number
): AudioBuffer {
  const sampleRate = source.sampleRate;
  const channels = source.numberOfChannels;
  const startFrame = Math.max(0, Math.min(source.length - 1, Math.floor(startSec * sampleRate)));
  const endFrame = Math.max(
    startFrame + 1,
    Math.min(source.length, Math.ceil(endSec * sampleRate))
  );
  const frameCount = endFrame - startFrame;
  const sliced = audioCtx.createBuffer(channels, frameCount, sampleRate);
  for (let ch = 0; ch < channels; ch += 1) {
    const srcData = source.getChannelData(ch);
    sliced.getChannelData(ch).set(srcData.subarray(startFrame, endFrame));
  }
  return sliced;
}

async function fetchArrayBufferAbortable(
  url: string,
  signal: AbortSignal,
  timeoutMs = 25_000
): Promise<ArrayBuffer> {
  const timeoutCtrl = new AbortController();
  const timer = window.setTimeout(() => timeoutCtrl.abort(), timeoutMs);
  const onOuterAbort = () => timeoutCtrl.abort();
  signal.addEventListener('abort', onOuterAbort, { once: true });

  try {
    const res = await fetch(url, { mode: 'cors', signal: timeoutCtrl.signal });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const arr = await res.arrayBuffer();
    if (arr.byteLength < 512) {
      throw new Error('Empty audio buffer');
    }
    return arr;
  } catch (err) {
    if (signal.aborted) {
      throw createAbortError();
    }
    throw err;
  } finally {
    window.clearTimeout(timer);
    signal.removeEventListener('abort', onOuterAbort);
  }
}

const MPEG1_L3_BITRATES = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0];
const MPEG2_L3_BITRATES = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0];

interface Mp3CbrStreamInfo {
  totalBytes: number;
  audioStartByte: number;
  bitrateKbps: number;
  versionBits: number;
  sampleRateIdx: number;
}

function parseId3v2AudioOffset(headerBytes: Uint8Array): number {
  if (
    headerBytes.length >= 10 &&
    headerBytes[0] === 0x49 && // 'I'
    headerBytes[1] === 0x44 && // 'D'
    headerBytes[2] === 0x33 // '3'
  ) {
    const size =
      ((headerBytes[6] & 0x7f) << 21) |
      ((headerBytes[7] & 0x7f) << 14) |
      ((headerBytes[8] & 0x7f) << 7) |
      (headerBytes[9] & 0x7f);
    return 10 + size;
  }
  return 0;
}

function hasAsciiToken(bytes: Uint8Array, start: number, end: number, token: string): boolean {
  const limit = Math.min(bytes.length, end) - token.length;
  for (let i = start; i <= limit; i += 1) {
    let match = true;
    for (let j = 0; j < token.length; j += 1) {
      if (bytes[i + j] !== token.charCodeAt(j)) {
        match = false;
        break;
      }
    }
    if (match) return true;
  }
  return false;
}

function findMatchingMp3FrameOffset(
  bytes: Uint8Array,
  expected?: { versionBits: number; bitrateKbps: number; sampleRateIdx: number }
): { offset: number; versionBits: number; bitrateKbps: number; sampleRateIdx: number } | null {
  for (let i = 0; i < bytes.length - 4; i += 1) {
    if (bytes[i] !== 0xff || (bytes[i + 1] & 0xe0) !== 0xe0) continue;
    const versionBits = (bytes[i + 1] >> 3) & 3;
    const layerBits = (bytes[i + 1] >> 1) & 3;
    const bitrateIdx = (bytes[i + 2] >> 4) & 15;
    const sampleRateIdx = (bytes[i + 2] >> 2) & 3;
    if (versionBits === 1 || layerBits !== 1 || bitrateIdx === 0 || bitrateIdx === 15 || sampleRateIdx === 3) {
      continue;
    }
    const bitrateKbps =
      versionBits === 3 ? MPEG1_L3_BITRATES[bitrateIdx] : MPEG2_L3_BITRATES[bitrateIdx];
    if (bitrateKbps <= 0) continue;
    if (
      expected &&
      (expected.versionBits !== versionBits ||
        expected.bitrateKbps !== bitrateKbps ||
        expected.sampleRateIdx !== sampleRateIdx)
    ) {
      continue;
    }
    return { offset: i, versionBits, bitrateKbps, sampleRateIdx };
  }
  return null;
}

async function fetchRangeBytesAbortable(
  url: string,
  startByte: number,
  endByte: number,
  signal: AbortSignal,
  timeoutMs = 15_000
): Promise<{ bytes: Uint8Array; contentRange: string | null }> {
  const timeoutCtrl = new AbortController();
  const timer = window.setTimeout(() => timeoutCtrl.abort(), timeoutMs);
  const onOuterAbort = () => timeoutCtrl.abort();
  signal.addEventListener('abort', onOuterAbort, { once: true });

  try {
    const res = await fetch(url, {
      mode: 'cors',
      headers: { Range: `bytes=${startByte}-${endByte}` },
      signal: timeoutCtrl.signal,
    });
    if (res.status !== 206 && res.status !== 200) {
      throw new Error(`HTTP ${res.status}`);
    }
    const arr = await res.arrayBuffer();
    return {
      bytes: new Uint8Array(arr),
      contentRange: res.headers.get('content-range'),
    };
  } catch (err) {
    if (signal.aborted) throw createAbortError();
    throw err;
  } finally {
    window.clearTimeout(timer);
    signal.removeEventListener('abort', onOuterAbort);
  }
}

async function probeMp3CbrStreamInfo(
  url: string,
  signal: AbortSignal
): Promise<Mp3CbrStreamInfo | null> {
  try {
    const head = await fetchRangeBytesAbortable(url, 0, 15, signal, 8000);
    if (!head.contentRange) return null;
    const totalMatch = head.contentRange.match(/\/(\d+)$/);
    const totalBytes = totalMatch ? Number(totalMatch[1]) : 0;
    if (!totalBytes || totalBytes < 4096) return null;

    const id3Offset = parseId3v2AudioOffset(head.bytes);
    const probeEnd = Math.min(totalBytes - 1, id3Offset + 4095);
    const frameChunk = await fetchRangeBytesAbortable(url, id3Offset, probeEnd, signal, 8000);
    const frame = findMatchingMp3FrameOffset(frameChunk.bytes);
    if (!frame) return null;

    // نتحقق من عدم وجود ترويسة VBR (Xing / VBRI) حتى تكون إزاحة البايت دقيقة
    if (
      hasAsciiToken(frameChunk.bytes, frame.offset, frame.offset + 200, 'Xing') ||
      hasAsciiToken(frameChunk.bytes, frame.offset, frame.offset + 200, 'VBRI')
    ) {
      return null;
    }

    return {
      totalBytes,
      audioStartByte: id3Offset + frame.offset,
      bitrateKbps: frame.bitrateKbps,
      versionBits: frame.versionBits,
      sampleRateIdx: frame.sampleRateIdx,
    };
  } catch (err) {
    if (signal.aborted) throw createAbortError();
    return null;
  }
}

async function fetchAndDecodePerAyahBuffer(
  audioCtx: AudioContext,
  url: string,
  signal: AbortSignal
): Promise<AudioBuffer> {
  let arr: ArrayBuffer | null = await fetchArrayBufferAbortable(url, signal, 20_000);
  throwIfAborted(signal);
  const decoded = await audioCtx.decodeAudioData(arr);
  arr = null;
  if (!decoded || !Number.isFinite(decoded.duration) || decoded.duration <= 0) {
    throw new Error('Invalid decoded audio duration');
  }
  return decoded;
}

interface StagedAudioSourcePlan {
  resolvedReciterName: string;
  usedFallbackReciter: boolean;
  estimatedDurations: number[];
  totalEstimatedDuration: number;
  loadAyahBuffer: (index: number) => Promise<AudioBuffer>;
  release: () => void;
}

async function decodeCbrByteRangeSegment(params: {
  audioCtx: AudioContext;
  surahUrl: string;
  cbr: Mp3CbrStreamInfo;
  seg: AyahTimingSegment;
  signal: AbortSignal;
}): Promise<AudioBuffer> {
  const { audioCtx, surahUrl, cbr, seg, signal } = params;
  const bytesPerSec = (cbr.bitrateKbps * 1000) / 8;
  const sSec = Math.max(0, seg.startMs / 1000);
  const eSec = Math.max(sSec + 0.15, seg.endMs / 1000);
  const rawStartByte = cbr.audioStartByte + Math.floor(sSec * bytesPerSec);
  const rawEndByte = Math.min(cbr.totalBytes - 1, cbr.audioStartByte + Math.ceil(eSec * bytesPerSec));
  if (rawEndByte <= rawStartByte + 256) {
    throw new Error('Invalid byte range for ayah segment');
  }

  const chunk = await fetchRangeBytesAbortable(surahUrl, rawStartByte, rawEndByte, signal, 20_000);
  const aligned = findMatchingMp3FrameOffset(chunk.bytes, {
    versionBits: cbr.versionBits,
    bitrateKbps: cbr.bitrateKbps,
    sampleRateIdx: cbr.sampleRateIdx,
  });
  const cleanBytes = aligned ? chunk.bytes.subarray(aligned.offset) : chunk.bytes;
  const copyBuf = new ArrayBuffer(cleanBytes.byteLength);
  new Uint8Array(copyBuf).set(cleanBytes);

  const decoded = await audioCtx.decodeAudioData(copyBuf);
  if (!decoded || !Number.isFinite(decoded.duration) || decoded.duration <= 0) {
    throw new Error('Invalid decoded segment duration');
  }
  return decoded;
}

async function prepareStagedEveryAyahPlan(params: {
  audioCtx: AudioContext;
  urls: string[];
  cachePrefix: string;
  surahNumber: number;
  ayahNumbers: number[];
  resolvedReciterName: string;
  usedFallbackReciter: boolean;
  signal: AbortSignal;
  onProbeProgress: (done: number, total: number, currentAyah: number) => void;
}): Promise<StagedAudioSourcePlan | null> {
  const {
    audioCtx,
    urls,
    cachePrefix,
    surahNumber,
    ayahNumbers,
    resolvedReciterName,
    usedFallbackReciter,
    signal,
    onProbeProgress,
  } = params;

  const estimatedDurations: number[] = [];
  for (let i = 0; i < ayahNumbers.length; i += 1) {
    throwIfAborted(signal);
    const n = ayahNumbers[i];
    const cacheKey = `${cachePrefix}|${surahNumber}:${n}`;
    let dur = durationCache.get(cacheKey) || 0;
    if (!(dur > 0)) {
      onProbeProgress(i, ayahNumbers.length, n);
      const probed = await probeSingleUrlMetadataDuration(urls[i], 8000);
      if (!probed || probed <= 0) {
        return null;
      }
      dur = probed;
      durationCache.set(cacheKey, dur);
    }
    estimatedDurations.push(dur);
    if (i % 3 === 2) {
      await yieldToMain();
    }
  }

  const totalEstimatedDuration = estimatedDurations.reduce((sum, d) => sum + d, 0);
  if (!(totalEstimatedDuration > 0.1)) return null;

  return {
    resolvedReciterName,
    usedFallbackReciter,
    estimatedDurations,
    totalEstimatedDuration,
    loadAyahBuffer: async (index: number) => {
      const n = ayahNumbers[index];
      const decoded = await fetchAndDecodePerAyahBuffer(audioCtx, urls[index], signal);
      durationCache.set(`${cachePrefix}|${surahNumber}:${n}`, decoded.duration);
      return decoded;
    },
    release: () => {
      // لا يحتفظ هذا المسار بأي مخزن صوتي كامل في الذاكرة
    },
  };
}

async function prepareStagedMp3QuranPlan(params: {
  audioCtx: AudioContext;
  reciter: Reciter;
  surahNumber: number;
  startAyah: number;
  endAyah: number;
  signal: AbortSignal;
  onStatus: (msg: string) => void;
}): Promise<StagedAudioSourcePlan | null> {
  const { audioCtx, reciter, surahNumber, startAyah, endAyah, signal, onStatus } = params;
  if (!reciter.server) return null;

  const timings = await fetchSurahAyahTimings(reciter.server, surahNumber).catch(() => null);
  throwIfAborted(signal);
  const segs = getTimedRangeSegments(timings, startAyah, endAyah);
  if (!segs) return null;

  const surahUrl = getSurahAudioUrl(reciter.server, surahNumber);
  if (!surahUrl) return null;

  const estimatedDurations = segs.map((seg) => Math.max(0.15, (seg.endMs - seg.startMs) / 1000));
  const totalEstimatedDuration = estimatedDurations.reduce((sum, d) => sum + d, 0);
  if (!(totalEstimatedDuration > 0.1)) return null;

  // نفضّل بث أجزاء Byte-Range لملفات CBR أياً كان حجم السورة لتفادي تنزيل أو فك ترميز السورة كاملة في الذاكرة
  const cbr = await probeMp3CbrStreamInfo(surahUrl, signal);
  throwIfAborted(signal);
  if (cbr) {
    return {
      resolvedReciterName: reciter.name,
      usedFallbackReciter: false,
      estimatedDurations,
      totalEstimatedDuration,
      loadAyahBuffer: async (index: number) => {
        const seg = segs[index];
        const decoded = await decodeCbrByteRangeSegment({
          audioCtx,
          surahUrl,
          cbr,
          seg,
          signal,
        });
        durationCache.set(`${reciter.id}|${surahNumber}:${seg.ayah}`, decoded.duration);
        return decoded;
      },
      release: () => {
        // كل مقطع يُحمّل ويُحرر على حدة
      },
    };
  }

  // إن لم يدعم الخادم Range/CBR، نفحص حجم السورة ولا نحمّلها كاملة إلا إن كانت <= 25 MB ثم نفرغ السورة فوراً بعد تقطيعها
  let contentLength = 0;
  try {
    const headCtrl = new AbortController();
    const headTimer = window.setTimeout(() => headCtrl.abort(), 5000);
    const headRes = await fetch(surahUrl, { method: 'HEAD', mode: 'cors', signal: headCtrl.signal });
    window.clearTimeout(headTimer);
    if (headRes.ok) {
      contentLength = Number(headRes.headers.get('content-length') || 0);
    }
  } catch {
    // ignore HEAD error
  }

  if (contentLength > MAX_TIMED_SURAH_BYTES) {
    return null;
  }

  onStatus(`جارٍ تجهيز صوت السورة بصوت ${reciter.name}...`);
  try {
    let arr: ArrayBuffer | null = await fetchArrayBufferAbortable(surahUrl, signal, 35_000);
    throwIfAborted(signal);
    let surahBuffer: AudioBuffer | null = await audioCtx.decodeAudioData(arr);
    arr = null;
    if (!surahBuffer || surahBuffer.duration <= 0) {
      surahBuffer = null;
      return null;
    }

    const slicedBuffers: (AudioBuffer | null)[] = new Array(segs.length).fill(null);
    const realDurations: number[] = [];
    for (let i = 0; i < segs.length; i += 1) {
      const seg = segs[i];
      const sSec = Math.max(0, seg.startMs / 1000);
      const eSec = Math.min(surahBuffer.duration, Math.max(sSec + 0.15, seg.endMs / 1000));
      const sliced = sliceAudioBuffer(audioCtx, surahBuffer, sSec, eSec);
      durationCache.set(`${reciter.id}|${surahNumber}:${seg.ayah}`, sliced.duration);
      slicedBuffers[i] = sliced;
      realDurations.push(sliced.duration);
      if (i % 3 === 2) await yieldToMain();
    }
    // تحرير AudioBuffer الخاص بالسورة الكاملة فوراً بمجرد استخراج المقاطع المطلوبة
    surahBuffer = null;

    return {
      resolvedReciterName: reciter.name,
      usedFallbackReciter: false,
      estimatedDurations: realDurations,
      totalEstimatedDuration: realDurations.reduce((sum, d) => sum + d, 0),
      loadAyahBuffer: async (index: number) => {
        const buf = slicedBuffers[index];
        slicedBuffers[index] = null;
        if (!buf) {
          throw new Error('Missing audio segment buffer');
        }
        return buf;
      },
      release: () => {
        for (let i = 0; i < slicedBuffers.length; i += 1) {
          slicedBuffers[i] = null;
        }
      },
    };
  } catch (err) {
    if (signal.aborted) throw createAbortError();
    console.warn('Timed MP3Quran range load failed, will try fallback reciter:', err);
    return null;
  }
}

/**
 * توليد فيديو 1080×1920 كامل ومسموع لآية أو مدى آيات بهوية «روح وريحان» فقط:
 * - معالجة مرحلية: يفك ترميز آية واحدة في كل مرة (مع استباق آية واحدة فقط) ويحرر الذاكرة فوراً بعد تشغيل كل آية.
 * - يحمّل الخطوط والشعار والترجمة ويرسم الطبقات الثابتة مرة واحدة على لوحة مخزنة مؤقتاً (Static Layer Cache).
 * - يعيد رسم الموجة الصوتية وشريط التقدم والوقت فقط في كل إطار عبر حلقة requestAnimationFrame واحدة.
 * - يحرر اللوحات والمقاطع والمسارات وchunks فوراً عند النجاح أو الفشل أو الإلغاء.
 * - يعيد الملف في الذاكرة فقط دون أي تخزين في IndexedDB/OPFS/Cache أو تنزيل تلقائي.
 */
export async function generateShamarliRangeVideo(
  options: GenerateShamarliRangeVideoOptions
): Promise<GeneratedAyahVideo> {
  const {
    surahNumber,
    surahName,
    startAyah,
    endAyah,
    globalStartOffset,
    reciter,
    reciterLabel,
    logoUrl = OFFICIAL_ROOH_LOGO_URL,
    themeId,
    translationLangId = 'none',
    customBgDataUrl = null,
    customBgVideoUrl = null,
    bgBrightnessPct = 50,
    videoQualityOverride,
    forceLighter = false,
    signal,
    onProgress,
  } = options;

  const hasVideoBg = Boolean(customBgVideoUrl);
  // تخفيض خفيف للجودة/معدل الإطارات عند دمج خلفية فيديو متحركة لحماية الهواتف الضعيفة
  const effectiveQualityOverride =
    hasVideoBg && videoQualityOverride === '1080x1920'
      ? '720x1280'
      : videoQualityOverride;
  const profile = resolveVideoProfile(forceLighter, effectiveQualityOverride);
  const VIDEO_WIDTH = profile.width;
  const VIDEO_HEIGHT = profile.height;

  if (typeof MediaRecorder === 'undefined') {
    throw new Error('هذا المتصفح لا يدعم تسجيل الفيديو (MediaRecorder غير متاح).');
  }

  const AudioContextClass =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) {
    throw new Error('هذا المتصفح لا يدعم معالجة الصوت المطلوبة لتوليد الفيديو.');
  }

  const totalAyahs = Math.max(1, endAyah - startAyah + 1);
  const ayahNumbers = Array.from({ length: totalAyahs }, (_, idx) => startAyah + idx);

  onProgress({
    phase: 'preparing',
    percent: 2,
    elapsedSec: 0,
    totalSec: 0,
    currentAyah: startAyah,
    totalAyahs,
    profileLabel: profile.label,
    statusText: `جارٍ تحميل خط الشمرلي والشعار (${profile.label})...`,
  });

  // 1) تحميل الشعار والخلفية المخصصة (صورة أو فيديو صامت متكرر)
  let bgVideoEl: HTMLVideoElement | null = null;
  const loadBgVideo = (url: string): Promise<HTMLVideoElement | null> =>
    new Promise((resolve) => {
      if (typeof document === 'undefined') {
        resolve(null);
        return;
      }
      const el = document.createElement('video');
      el.muted = true;
      el.defaultMuted = true;
      el.loop = true;
      el.playsInline = true;
      el.preload = 'auto';
      el.setAttribute('playsinline', '');
      el.setAttribute('muted', '');
      let settled = false;
      const done = (res: HTMLVideoElement | null) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        el.onloadeddata = null;
        el.onerror = null;
        if (!res) {
          try {
            el.pause();
            el.removeAttribute('src');
            el.load();
          } catch {
            // ignore
          }
        }
        resolve(res);
      };
      const timer = window.setTimeout(() => done(el.readyState >= 2 ? el : null), 6000);
      el.onloadeddata = () => done(el);
      el.onerror = () => done(null);
      el.src = url;
      try {
        el.load();
      } catch {
        // ignore
      }
    });

  let [logoImg, customBgImg, loadedBgVideo] = await Promise.all([
    loadCardImage(logoUrl),
    !customBgVideoUrl && customBgDataUrl ? loadCardImage(customBgDataUrl) : Promise.resolve(null),
    customBgVideoUrl ? loadBgVideo(customBgVideoUrl) : Promise.resolve(null),
  ]);
  bgVideoEl = loadedBgVideo;
  throwIfAborted(signal);

  const translationSpec = getTranslationSpec(translationLangId);
  const glyphResults: ShamarliAyahLoadResult[] = [];
  const translations: (string | null)[] = [];
  for (let i = 0; i < ayahNumbers.length; i += 1) {
    throwIfAborted(signal);
    const n = ayahNumbers[i];
    const [gRes, tRes] = await Promise.all([
      loadShamarliAyahGlyphs(surahNumber, n),
      translationSpec?.available
        ? getTranslatedAyahOffline(translationLangId, surahNumber, n)
        : Promise.resolve(null),
    ]);
    glyphResults.push(gRes);
    translations.push(tRes);
    onProgress({
      phase: 'preparing',
      percent: Math.round(2 + ((i + 1) / totalAyahs) * 6),
      elapsedSec: 0,
      totalSec: 0,
      currentAyah: n,
      totalAyahs,
      profileLabel: profile.label,
      statusText:
        totalAyahs > 1
          ? `جارٍ تجهيز رسم الآية ${toArabicDigits(n)} (${toArabicDigits(i + 1)}/${toArabicDigits(totalAyahs)})...`
          : 'جارٍ تحميل خط الشمرلي والشعار...',
    });
    await yieldToMain();
  }

  throwIfAborted(signal);

  const failedGlyphIdx = glyphResults.findIndex((g) => g.status === 'error');
  if (failedGlyphIdx !== -1) {
    const failedAyah = ayahNumbers[failedGlyphIdx];
    throw new Error(
      `تعذّر تحميل رسم الآية ${toArabicDigits(failedAyah)} بخط الشمرلي قبل بدء التسجيل. تحقّق من الاتصال وحاول مجدداً.`
    );
  }

  if (typeof document !== 'undefined' && document.fonts) {
    try {
      await Promise.allSettled([
        document.fonts.ready,
        typeof document.fonts.load === 'function' ? document.fonts.load('700 36px "Amiri"') : Promise.resolve(),
        typeof document.fonts.load === 'function' ? document.fonts.load('700 28px "Tajawal"') : Promise.resolve(),
      ]);
      await document.fonts.ready;
    } catch {
      // ignore
    }
  }

  throwIfAborted(signal);

  const combinedTranslation = translations
    .map((t, idx) => {
      const clean = t?.trim();
      if (!clean) return '';
      return totalAyahs > 1 ? `(${ayahNumbers[idx]}) ${clean}` : clean;
    })
    .filter(Boolean)
    .join(' ');

  // 2) إنشاء AudioContext وتفعيله فور إيماءة المستخدم لضمان صوت مسموع عبر السماعات
  const audioCtx = new AudioContextClass();
  let streamToClose: MediaStream | null = null;
  let recorder: MediaRecorder | null = null;
  let activeSource: AudioBufferSourceNode | null = null;
  let masterGainNode: GainNode | null = null;
  let canvas: HTMLCanvasElement | null = null;
  let staticCanvas: HTMLCanvasElement | null = null;
  let audioPlan: StagedAudioSourcePlan | null = null;
  let rafId: number | null = null;
  let hiddenFallbackTimerId: number | null = null;
  let chunks: BlobPart[] = [];
  let isCleanedUp = false;

  const stopDrawLoops = () => {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (hiddenFallbackTimerId !== null) {
      window.clearTimeout(hiddenFallbackTimerId);
      hiddenFallbackTimerId = null;
    }
  };

  const cleanupMedia = async () => {
    if (isCleanedUp) return;
    isCleanedUp = true;
    stopDrawLoops();

    if (activeSource) {
      try {
        activeSource.onended = null;
        activeSource.stop();
        activeSource.disconnect();
      } catch {
        // ignore
      }
      activeSource = null;
    }

    if (masterGainNode) {
      try {
        masterGainNode.disconnect();
      } catch {
        // ignore
      }
      masterGainNode = null;
    }

    if (streamToClose) {
      streamToClose.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {
          // ignore
        }
      });
      streamToClose = null;
    }

    if (audioPlan) {
      try {
        audioPlan.release();
      } catch {
        // ignore
      }
      audioPlan = null;
    }

    // تحرير ذاكرة اللوحات الرسومية وبيانات التسجيل المؤقتة فوراً
    if (staticCanvas) {
      staticCanvas.width = 0;
      staticCanvas.height = 0;
      staticCanvas = null;
    }
    if (canvas) {
      canvas.width = 0;
      canvas.height = 0;
      canvas = null;
    }
    chunks.length = 0;
    logoImg = null;
    customBgImg = null;
    if (bgVideoEl) {
      try {
        bgVideoEl.pause();
        bgVideoEl.removeAttribute('src');
        bgVideoEl.load();
      } catch {
        // ignore
      }
      bgVideoEl = null;
    }

    try {
      await audioCtx.close();
    } catch {
      // ignore
    }
  };

  try {
    if (audioCtx.state === 'suspended') {
      await audioCtx.resume();
    }

    // 3) اختيار مصدر الصوت الموحّد للمدى كله دون تحميل كل PCM في الذاكرة دفعة واحدة
    let plan: StagedAudioSourcePlan | null = null;

    // المسار 1: مجلد القارئ الدقيق آية-بآية في everyayah.com (CORS *)
    if (reciter.everyAyahFolder) {
      const primaryUrls = ayahNumbers.map((n) => {
        const s = String(surahNumber).padStart(3, '0');
        const a = String(n).padStart(3, '0');
        return `https://everyayah.com/data/${reciter.everyAyahFolder}/${s}${a}.mp3`;
      });
      plan = await prepareStagedEveryAyahPlan({
        audioCtx,
        urls: primaryUrls,
        cachePrefix: reciter.everyAyahFolder,
        surahNumber,
        ayahNumbers,
        resolvedReciterName: reciterLabel || reciter.name,
        usedFallbackReciter: false,
        signal,
        onProbeProgress: (done, total, currentAyah) =>
          onProgress({
            phase: 'preparing',
            percent: Math.round(8 + (done / total) * 6),
            elapsedSec: 0,
            totalSec: 0,
            currentAyah,
            totalAyahs,
            statusText: `جارٍ التحقق من صوت الآية ${toArabicDigits(currentAyah)} (${toArabicDigits(done + 1)}/${toArabicDigits(total)})...`,
          }),
      });
    }

    // المسار 2: MP3Quran + توقيتات ayat_timing الدقيقة (Byte-Range CBR أولاً لتفادي تنزيل السورة كاملة)
    if (!plan && reciter.server) {
      plan = await prepareStagedMp3QuranPlan({
        audioCtx,
        reciter,
        surahNumber,
        startAyah,
        endAyah,
        signal,
        onStatus: (statusText) =>
          onProgress({
            phase: 'preparing',
            percent: 12,
            elapsedSec: 0,
            totalSec: 0,
            currentAyah: startAyah,
            totalAyahs,
            statusText,
          }),
      });
    }

    // المسار 3: البديل الموثوق الداعم لـ CORS بالكامل (everyayah.com/data/Alafasy_128kbps)
    if (!plan) {
      const fallbackUrls = ayahNumbers.map((n) => {
        const candidates = getAyahAudioUrlCandidates(
          reciter,
          surahNumber,
          n,
          globalStartOffset + n
        );
        return candidates[candidates.length - 1];
      });
      plan = await prepareStagedEveryAyahPlan({
        audioCtx,
        urls: fallbackUrls,
        cachePrefix: 'Alafasy_128kbps',
        surahNumber,
        ayahNumbers,
        resolvedReciterName: CORS_FALLBACK_RECITER_NAME,
        usedFallbackReciter: true,
        signal,
        onProbeProgress: (done, total, currentAyah) =>
          onProgress({
            phase: 'preparing',
            percent: Math.round(9 + (done / total) * 6),
            elapsedSec: 0,
            totalSec: 0,
            currentAyah,
            totalAyahs,
            statusText: `جارٍ التحقق من صوت الآية ${toArabicDigits(currentAyah)} (${toArabicDigits(done + 1)}/${toArabicDigits(total)})...`,
            resolvedReciterName: CORS_FALLBACK_RECITER_NAME,
            usedFallbackReciter: true,
          }),
      });
    }

    if (!plan) {
      throw new Error(
        `تعذّر تحميل صوت الآية ${toArabicDigits(startAyah)} — لن يتم إنشاء فيديو ناقص أو صامت. تحقّق من الاتصال بالإنترنت وحاول مرة أخرى.`
      );
    }

    audioPlan = plan;
    const { resolvedReciterName, usedFallbackReciter } = plan;
    let totalDuration = plan.totalEstimatedDuration;
    if (!Number.isFinite(totalDuration) || totalDuration <= 0.1) {
      throw new Error('مدة التلاوة المحمّلة غير صالحة؛ تم إيقاف توليد الفيديو.');
    }

    // نفك ترميز الآية الأولى فقط قبل بدء التسجيل (آية واحدة في الذاكرة بدلاً من 10+)
    onProgress({
      phase: 'preparing',
      percent: 16,
      elapsedSec: 0,
      totalSec: totalDuration,
      currentAyah: startAyah,
      totalAyahs,
      statusText: `جارٍ تجهيز صوت الآية ${toArabicDigits(startAyah)}...`,
      resolvedReciterName,
      usedFallbackReciter,
    });

    let currentBufferPromise: Promise<AudioBuffer> | null = plan.loadAyahBuffer(0);
    let firstBuffer: AudioBuffer | null;
    try {
      firstBuffer = await currentBufferPromise;
    } catch (err) {
      if (signal.aborted) throw createAbortError();
      console.error('Failed to load/decode first ayah audio:', {
        surahNumber,
        ayahNum: startAyah,
        err,
      });
      throw new Error(
        `تعذّر تحميل صوت الآية ${toArabicDigits(startAyah)} — لن يتم إنشاء فيديو ناقص أو صامت. تحقّق من الاتصال بالإنترنت وحاول مرة أخرى.`
      );
    }
    currentBufferPromise = null;
    throwIfAborted(signal);

    // تحديث المدة المتوقعة بالمدة الفعلية المفكوكة للآية الأولى
    const actualPerAyah = [...plan.estimatedDurations];
    actualPerAyah[0] = firstBuffer.duration;
    totalDuration = actualPerAyah.reduce((sum, d) => sum + d, 0);

    // 4) تجهيز اللوحة الثابتة 1080×1920 مرة واحدة فقط + لوحة الإخراج السريعة
    canvas = document.createElement('canvas');
    canvas.width = VIDEO_WIDTH;
    canvas.height = VIDEO_HEIGHT;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('تعذّر إنشاء لوحة الرسم لتوليد الفيديو.');
    }

    staticCanvas = document.createElement('canvas');
    staticCanvas.width = VIDEO_WIDTH;
    staticCanvas.height = VIDEO_HEIGHT;
    const staticCtx = staticCanvas.getContext('2d');
    if (!staticCtx) {
      throw new Error('تعذّر إنشاء طبقة الخلفية الثابتة لتوليد الفيديو.');
    }

    const layout = prepareShamarliCardLayout(staticCtx, {
      surahNumber,
      surahName,
      ayahNumber: startAyah,
      endAyahNumber: endAyah,
      glyphResult: glyphResults[0] as ShamarliAyahLoadResult,
      glyphResults,
      translationText: combinedTranslation || null,
      translationDir: translationSpec?.dir || 'ltr',
      translationAttribution: combinedTranslation ? translationSpec?.editionTitle || null : null,
      progress: 0,
      currentTime: 0,
      duration: totalDuration,
      resolution: profile.resolution,
      logoUrl,
      themeId,
      customThemeSpec: options.customThemeSpec || null,
    });

    const bgOverlayAlpha = bgBrightnessToOverlayAlpha(bgBrightnessPct);

    const renderStaticForAyah = (activeAyah: number | null) => {
      if (!ctx || !staticCanvas || !staticCtx) return;
      drawShamarliStaticLayerToContext(staticCtx, layout, {
        reciterName: resolvedReciterName,
        logoImg,
        customBgImg: bgVideoEl ? null : customBgImg,
        bgBrightnessPct,
        transparentBackground: Boolean(bgVideoEl),
        translationText: combinedTranslation || null,
        translationAttribution: combinedTranslation ? translationSpec?.editionTitle || null : null,
        activeAyahNumber: activeAyah,
      });
      if (bgVideoEl) {
        drawCoverImage(ctx, bgVideoEl, 0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);
        ctx.fillStyle = `rgba(0, 0, 0, ${bgOverlayAlpha})`;
        ctx.fillRect(0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);
      }
      ctx.drawImage(staticCanvas, 0, 0);
    };

    // رسم الطبقات الثابتة مرة واحدة فقط (تدرج، إطار ذهبي، شعار رسمي، آيات الشمرلي، الترجمة المصرّحة، اسم القارئ)
    let lastRenderedStaticAyah: number | null = totalAyahs > 1 ? startAyah : null;
    renderStaticForAyah(lastRenderedStaticAyah);

    const dynRegion = getShamarliDynamicAudioRegion(layout);

    const drawFrame = (elapsedSec: number) => {
      if (!ctx || !staticCanvas) return;
      const clamped = Math.max(0, Math.min(totalDuration, elapsedSec));
      const ratio = totalDuration > 0 ? clamped / totalDuration : 0;
      if (bgVideoEl && bgVideoEl.readyState >= 2) {
        // خلفية فيديو متحركة صامتة مع درجة السطوع المثبتة + الطبقة الأمامية الثابتة المخبّأة
        drawCoverImage(ctx, bgVideoEl, 0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);
        ctx.fillStyle = `rgba(0, 0, 0, ${bgOverlayAlpha})`;
        ctx.fillRect(0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);
        ctx.drawImage(staticCanvas, 0, 0);
      } else {
        // إعادة رسم مستطيل لوحة الصوت فقط بدلاً من إعادة رسم 1080×1920 كاملة كل إطار
        ctx.drawImage(
          staticCanvas,
          dynRegion.x,
          dynRegion.y,
          dynRegion.w,
          dynRegion.h,
          dynRegion.x,
          dynRegion.y,
          dynRegion.w,
          dynRegion.h
        );
      }
      drawShamarliDynamicOverlayToContext(ctx, layout, {
        progress: ratio,
        currentTime: clamped,
        duration: totalDuration,
      });
    };

    drawFrame(0);
    // التقاط إطار بطاقة الآية الحقيقي كغلاف معاينة للفيديو (poster) بدل الشاشة السوداء
    let posterDataUrl: string | null = null;
    try {
      posterDataUrl = canvas.toDataURL('image/jpeg', 0.86);
    } catch {
      posterDataUrl = null;
    }
    await yieldToMain();

    // 5) توجيه الصوت معاً إلى: وجهة التسجيل + سماعات الجهاز (بلا كتم)
    const recordDest = audioCtx.createMediaStreamDestination();
    const masterGain = audioCtx.createGain();
    masterGain.gain.value = 1.0;
    masterGain.connect(recordDest);
    masterGain.connect(audioCtx.destination);
    masterGainNode = masterGain;

    const captureStreamFn = (canvas as HTMLCanvasElement & {
      captureStream?: (frameRate?: number) => MediaStream;
    }).captureStream;

    if (typeof captureStreamFn !== 'function') {
      throw new Error('هذا المتصفح لا يدعم التقاط الفيديو من لوحة الرسم (captureStream).');
    }

    const videoStream = captureStreamFn.call(canvas, profile.fps);
    const combinedStream = new MediaStream([
      ...videoStream.getVideoTracks(),
      ...recordDest.stream.getAudioTracks(),
    ]);
    streamToClose = combinedStream;

    const mimeType = pickSupportedVideoMimeType();
    recorder = new MediaRecorder(
      combinedStream,
      mimeType
        ? {
            mimeType,
            videoBitsPerSecond: profile.videoBitsPerSecond,
            audioBitsPerSecond: profile.audioBitsPerSecond,
          }
        : undefined
    );

    chunks = [];
    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) {
        chunks.push(ev.data);
      }
    };

    const stoppedPromise = new Promise<void>((resolve) => {
      if (!recorder) {
        resolve();
        return;
      }
      recorder.onstop = () => resolve();
    });

    // بدء المسجّل أولاً قبل تشغيل صوت التلاوة وفيديو الخلفية الصامت
    if (bgVideoEl) {
      try {
        bgVideoEl.currentTime = 0;
        await bgVideoEl.play();
      } catch {
        // continue gracefully if autoplay blocked
      }
    }
    recorder.start(250);
    await waitAbortable(START_WARMUP_MS, signal);

    if (audioCtx.state === 'suspended') {
      await audioCtx.resume();
    }

    let currentElapsed = 0;
    let activeAyahNumber = startAyah;
    let accumulatedBeforeCurrent = 0;
    let currentSegmentStartCtxTime = audioCtx.currentTime;
    let isInTail = false;
    let isPausedForPrefetch = false;
    let lastProgressReportMs = 0;

    const updateTick = () => {
      if (signal.aborted || isCleanedUp) return;
      if (isInTail) {
        drawFrame(totalDuration);
        return;
      }
      const segElapsed = isPausedForPrefetch
        ? 0
        : Math.max(0, audioCtx.currentTime - currentSegmentStartCtxTime);
      currentElapsed = Math.min(totalDuration, accumulatedBeforeCurrent + segElapsed);
      drawFrame(currentElapsed);

      const nowMs = performance.now();
      if (nowMs - lastProgressReportMs >= 80) {
        lastProgressReportMs = nowMs;
        const recRatio = totalDuration > 0 ? currentElapsed / totalDuration : 0;
        const percent = Math.min(97, Math.max(18, Math.round(18 + recRatio * 79)));
        onProgress({
          phase: 'recording',
          percent,
          elapsedSec: currentElapsed,
          totalSec: totalDuration,
          currentAyah: activeAyahNumber,
          totalAyahs,
          statusText:
            totalAyahs > 1
              ? `جارٍ تسجيل الفيديو مع صوت التلاوة (الآية ${toArabicDigits(activeAyahNumber)})...`
              : 'جارٍ تسجيل الفيديو مع صوت التلاوة...',
          resolvedReciterName,
          usedFallbackReciter,
        });
      }
    };

    const minDrawIntervalMs = Math.max(40, Math.round(1000 / profile.fps));
    let lastDrawMs = 0;

    const scheduleNextTick = () => {
      if (signal.aborted || isCleanedUp) return;
      if (typeof document !== 'undefined' && document.hidden) {
        hiddenFallbackTimerId = window.setTimeout(() => {
          hiddenFallbackTimerId = null;
          updateTick();
          scheduleNextTick();
        }, Math.max(120, minDrawIntervalMs));
      } else if (profile.isLowEnd) {
        hiddenFallbackTimerId = window.setTimeout(() => {
          hiddenFallbackTimerId = null;
          rafId = window.requestAnimationFrame(() => {
            rafId = null;
            updateTick();
            scheduleNextTick();
          });
        }, minDrawIntervalMs);
      } else {
        rafId = window.requestAnimationFrame(() => {
          rafId = null;
          const now = performance.now();
          if (now - lastDrawMs >= minDrawIntervalMs) {
            lastDrawMs = now;
            updateTick();
          }
          scheduleNextTick();
        });
      }
    };
    scheduleNextTick();

    // 6) تشغيل كل آية على حدة مع استباق آية واحدة فقط وتحرير كل AudioBuffer فور انتهاء تشغيله
    let nextBufferPromise: Promise<AudioBuffer> | null =
      ayahNumbers.length > 1 ? plan.loadAyahBuffer(1) : null;
    // نمنع unhandled rejection لو أُلغي أو فشلت الآية السابقة قبل انتظار التالية
    nextBufferPromise?.catch(() => {});

    let currentBuffer: AudioBuffer | null = firstBuffer;
    firstBuffer = null;
    for (let i = 0; i < ayahNumbers.length; i += 1) {
      throwIfAborted(signal);
      activeAyahNumber = ayahNumbers[i];

      if (!currentBuffer) {
        isPausedForPrefetch = true;
        try {
          currentBuffer = await (nextBufferPromise || plan.loadAyahBuffer(i));
        } catch (err) {
          if (signal.aborted) throw createAbortError();
          console.error('Failed to load/decode ayah audio during staged recording:', {
            surahNumber,
            ayahNum: activeAyahNumber,
            err,
          });
          throw new Error(
            `تعذّر تحميل صوت الآية ${toArabicDigits(activeAyahNumber)} — لن يتم إنشاء فيديو ناقص أو صامت. تحقّق من الاتصال بالإنترنت وحاول مرة أخرى.`
          );
        }
        isPausedForPrefetch = false;
        throwIfAborted(signal);

        actualPerAyah[i] = currentBuffer.duration;
        totalDuration = actualPerAyah.reduce((sum, d) => sum + d, 0);

        // بدء استباق الآية التالية فور بدء تشغيل الحالية (بحد أقصى آية واحدة مسبقة في الذاكرة)
        if (i + 1 < ayahNumbers.length) {
          nextBufferPromise = plan.loadAyahBuffer(i + 1);
          nextBufferPromise.catch(() => {});
        } else {
          nextBufferPromise = null;
        }
      } else if (i === 0 && ayahNumbers.length > 1) {
        // تم بدء استباق الآية 1 بالفعل أعلاه
      }

      const bufferToPlay = currentBuffer;
      const playDuration = bufferToPlay.duration;

      if (totalAyahs > 1 && lastRenderedStaticAyah !== activeAyahNumber) {
        lastRenderedStaticAyah = activeAyahNumber;
        renderStaticForAyah(activeAyahNumber);
        drawFrame(accumulatedBeforeCurrent);
      }

      const src = audioCtx.createBufferSource();
      src.buffer = bufferToPlay;
      src.connect(masterGain);
      activeSource = src;

      currentSegmentStartCtxTime = audioCtx.currentTime;

      await new Promise<void>((resolve, reject) => {
        let done = false;
        const finish = (err?: Error) => {
          if (done) return;
          done = true;
          signal.removeEventListener('abort', onAbort);
          window.clearTimeout(safetyTimer);
          src.onended = null;
          if (activeSource === src) activeSource = null;
          try {
            src.buffer = null;
            src.disconnect();
          } catch {
            // ignore
          }
          if (err) reject(err);
          else resolve();
        };

        const onAbort = () => {
          try {
            src.stop();
          } catch {
            // ignore
          }
          finish(createAbortError());
        };

        const safetyTimer = window.setTimeout(
          () => finish(),
          Math.ceil(playDuration * 1000) + 1500
        );

        signal.addEventListener('abort', onAbort, { once: true });
        src.onended = () => finish();
        src.start(0);
      });

      // تحرير مرجع الصوت المنتهي فوراً من الذاكرة قبل الانتقال للآية التالية
      currentBuffer = null;
      accumulatedBeforeCurrent += playDuration;
      drawFrame(accumulatedBeforeCurrent);
    }

    // 7) هامش ختامي آمن بعد انتهاء آخر آية قبل إيقاف المسجّل لضمان عدم قطع آخر حرف
    isInTail = true;
    drawFrame(totalDuration);
    onProgress({
      phase: 'finalizing',
      percent: 98,
      elapsedSec: totalDuration,
      totalSec: totalDuration,
      currentAyah: endAyah,
      totalAyahs,
      statusText: 'جارٍ إنهاء وتجهيز الفيديو...',
      resolvedReciterName,
      usedFallbackReciter,
    });
    await waitAbortable(TAIL_MARGIN_MS, signal);

    stopDrawLoops();

    try {
      if (recorder.state === 'recording') {
        recorder.requestData();
      }
    } catch {
      // ignore
    }
    recorder.stop();
    await stoppedPromise;

    throwIfAborted(signal);

    const rawMime = recorder.mimeType || mimeType || 'video/webm';
    const ext = rawMime.toLowerCase().includes('mp4') ? 'mp4' : 'webm';
    const finalMime =
      rawMime.split(';')[0].trim().toLowerCase() || (ext === 'mp4' ? 'video/mp4' : 'video/webm');
    let blob = new Blob(chunks, { type: finalMime }); blob = await fixRecordedVideoDuration(blob, finalMime, totalDuration); const actualDuration = await probeBlobVideoDuration(blob); if (actualDuration !== null && totalDuration > 5 && actualDuration < totalDuration - 2) { throw new Error('الفيديو الناتج ناقص المدة عن التلاوة، أعد التوليد مع بقاء التطبيق مفتوحاً حتى الاكتمال.'); }
    // تفريغ مصفوفة الشظايا المؤقتة فوراً لتقليص استهلاك الذاكرة إلى النصف
    chunks.length = 0;

    if (blob.size < 1024) {
      throw new Error('لم ينتج ملف فيديو صالح عن التسجيل؛ يرجى إعادة المحاولة.');
    }

    const fileName =
      endAyah > startAyah
        ? `rooh-wa-rayhan-${surahNumber}-${startAyah}-to-${endAyah}.${ext}`
        : `rooh-wa-rayhan-${surahNumber}-${startAyah}.${ext}`;
    const file = new File([blob], fileName, { type: finalMime });

    onProgress({
      phase: 'finalizing',
      percent: 100,
      elapsedSec: totalDuration,
      totalSec: totalDuration,
      currentAyah: endAyah,
      totalAyahs,
      statusText: 'اكتمل توليد الفيديو بنجاح',
      resolvedReciterName,
      usedFallbackReciter,
    });

    await cleanupMedia();

    return {
      file,
      blob,
      mimeType: finalMime,
      fileName,
      duration: totalDuration,
      width: VIDEO_WIDTH,
      height: VIDEO_HEIGHT,
      resolvedReciterName,
      usedFallbackReciter,
      profileLabel: profile.label,
      posterDataUrl,
    };
  } catch (err) {
    if (recorder && recorder.state !== 'inactive') {
      try {
        recorder.stop();
      } catch {
        // ignore
      }
    }
    await cleanupMedia();
    if (err instanceof Error && err.name === 'AbortError') {
      throw err;
    }
    const rawMsg = err instanceof Error ? err.message : String(err || '');
    if (/memory|alloc|quota|encoding|codec|out of memory|canvas/i.test(rawMsg)) {
      throw new Error(
        'تعذّر إكمال توليد الفيديو بسبب محدودية ذاكرة أو مُرمّز الجهاز. جرّب «إعادة المحاولة بجودة أخف».'
      );
    }
    throw err;
  }
}

function probeBlobVideoDuration(blob: Blob): Promise<number | null> {
    return new Promise((resolve) => {
          const url = URL.createObjectURL(blob);
              const video = document.createElement('video');
                  let settled = false;
                      const finish = (val: number | null) => {
                              if (settled) return;
                                    settled = true;
                                          window.clearTimeout(timer);
                                                video.removeAttribute('src');
                                                      URL.revokeObjectURL(url);
                                                            resolve(val);
                      };
                          const timer = window.setTimeout(() => finish(null), 6000);
                              video.preload = 'metadata';
                                  video.onloadedmetadata = () => {
                                          if (Number.isFinite(video.duration) && video.duration > 0) finish(video.duration);
                                                else { try { video.currentTime = 1e7; } catch { finish(null); } }
                                  };
                                      video.ondurationchange = () => {
                                              if (Number.isFinite(video.duration) && video.duration > 0) finish(video.duration);
                                      };
                                          video.onerror = () => finish(null);
                                              video.src = url;
    });
}

                                      

/**
 * بعض متصفحات الهاتف تكتب في رأس MP4 مدة أول جزء فقط (نحو 3 ثوانٍ)
 * رغم أن بيانات الفيديو والصوت كاملة، فتقرأ تطبيقات التواصل المدة الخاطئة
 * وتقتطع الفيديو عند المشاركة. نصحح حقول المدة في mvhd/tkhd/mdhd/mehd
 * إلى المدة الحقيقية المسجلة، دون إنقاص أي مدة صحيحة أطول.
 */
function fixMp4DurationMetadata(view: DataView, byteLength: number, targetSec: number): void {
  let movieTimescale = 0;
  const walk = (start: number, end: number, visit: (type: string, payload: number) => void) => {
    let pos = start;
    while (pos + 8 <= end) {
      let size = view.getUint32(pos);
      const type = String.fromCharCode(view.getUint8(pos + 4), view.getUint8(pos + 5), view.getUint8(pos + 6), view.getUint8(pos + 7));
      let header = 8;
      if (size === 1 && pos + 16 <= end) {
        size = view.getUint32(pos + 8) * 4294967296 + view.getUint32(pos + 12);
        header = 16;
      } else if (size === 0) {
        size = end - pos;
      }
      if (size < header || pos + size > end + 8) break;
      const boxEnd = Math.min(pos + size, end);
      visit(type, pos + header);
      if (['moov', 'trak', 'mdia', 'mvex', 'edts'].includes(type)) walk(pos + header, boxEnd, visit);
      pos += size;
    }
  };
  const readTimescale = (payload: number): number =>
    view.getUint8(payload) === 1 ? view.getUint32(payload + 20) : view.getUint32(payload + 12);
  walk(0, byteLength, (type, payload) => {
    if (type === 'mvhd') movieTimescale = readTimescale(payload);
  });
  const patch = (payload: number, offset: number, is64: boolean, timescale: number) => {
    if (!timescale) return;
    const at = payload + offset;
    const current = is64 ? Number(view.getBigUint64(at)) / timescale : view.getUint32(at) / timescale;
    if (current >= targetSec - 0.5) return;
    const value = Math.round(targetSec * timescale);
    if (is64) view.setBigUint64(at, BigInt(value));
    else view.setUint32(at, value);
  };
  walk(0, byteLength, (type, payload) => {
    const version = view.getUint8(payload);
    if (type === 'mvhd' || type === 'mdhd') patch(payload, version === 1 ? 24 : 16, version === 1, readTimescale(payload));
    else if (type === 'tkhd') patch(payload, version === 1 ? 28 : 20, version === 1, movieTimescale);
    else if (type === 'mehd') patch(payload, 4, version === 1, movieTimescale);
  });
}

/**
 * ملفات WebM من MediaRecorder كثيراً ما تخلو من عنصر Duration أو تحمل
 * قيمة ناقصة، فتظهر مدتها ثواني قليلة في تطبيقات التواصل. نكتب المدة
 * الحقيقية في عنصر Duration داخل Info، ونضيفه إن كان غائباً.
 */
function fixWebmDurationMetadata(bytes: Uint8Array, targetSec: number): Uint8Array {
  const readVint = (pos: number, keepMarker: boolean) => {
    const first = bytes[pos];
    if (!first) return null;
    let len = 1;
    let mask = 0x80;
    while (len <= 8 && !(first & mask)) { len += 1; mask >>= 1; }
    if (len > 8 || pos + len > bytes.length) return null;
    let value = keepMarker ? first : first & (mask - 1);
    for (let i = 1; i < len; i += 1) value = value * 256 + bytes[pos + i];
    const unknown = !keepMarker && value === Math.pow(2, 7 * len) - 1;
    return { value, len, unknown };
  };
  const encodeSize = (value: number, width: number): number[] => {
    const out = new Array<number>(width).fill(0);
    let v = value;
    for (let i = width - 1; i >= 0; i -= 1) { out[i] = v % 256; v = Math.floor(v / 256); }
    out[0] |= 0x80 >> (width - 1);
    return out;
  };
  let infoIdPos = -1;
  const scanLimit = Math.min(bytes.length - 4, 65536);
  for (let i = 0; i < scanLimit; i += 1) {
    if (bytes[i] === 0x15 && bytes[i + 1] === 0x49 && bytes[i + 2] === 0xa9 && bytes[i + 3] === 0x66) { infoIdPos = i; break; }
  }
  if (infoIdPos < 0) return bytes;
  const infoSize = readVint(infoIdPos + 4, false);
  if (!infoSize || infoSize.unknown) return bytes;
  const infoStart = infoIdPos + 4 + infoSize.len;
  const infoEnd = Math.min(infoStart + infoSize.value, bytes.length);
  let timestampScale = 1000000;
  let durationPos = -1;
  let durationSize = 0;
  let pos = infoStart;
  while (pos < infoEnd) {
    const id = readVint(pos, true);
    if (!id) break;
    const size = readVint(pos + id.len, false);
    if (!size || size.unknown) break;
    const dataPos = pos + id.len + size.len;
    if (id.value === 0x2ad7b1) {
      let v = 0;
      for (let i = 0; i < size.value; i += 1) v = v * 256 + bytes[dataPos + i];
      if (v > 0) timestampScale = v;
    } else if (id.value === 0x4489) {
      durationPos = dataPos;
      durationSize = size.value;
    }
    pos = dataPos + size.value;
  }
  const durationValue = (targetSec * 1e9) / timestampScale;
  if (durationPos >= 0 && (durationSize === 4 || durationSize === 8)) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const current = durationSize === 8 ? view.getFloat64(durationPos) : view.getFloat32(durationPos);
    if ((current * timestampScale) / 1e9 < targetSec - 0.5) {
      if (durationSize === 8) view.setFloat64(durationPos, durationValue);
      else view.setFloat32(durationPos, durationValue);
    }
    return bytes;
  }
  const element = new Uint8Array(11);
  element[0] = 0x44; element[1] = 0x89; element[2] = 0x88;
  new DataView(element.buffer).setFloat64(3, durationValue);
  const newInfoSize = infoSize.value + element.length;
  let width = 1;
  while (newInfoSize >= Math.pow(2, 7 * width) - 1) width += 1;
  const head = bytes.slice(0, infoIdPos + 4);
  const tail = bytes.slice(infoStart);
  const out = new Uint8Array(head.length + width + element.length + tail.length);
  out.set(head, 0);
  out.set(encodeSize(newInfoSize, width), head.length);
  out.set(element, head.length + width);
  out.set(tail, head.length + width + element.length);
  return out;
}

async function fixRecordedVideoDuration(blob: Blob, mime: string, expectedSec: number): Promise<Blob> {
  if (!expectedSec || expectedSec <= 0) return blob;
  const targetSec = expectedSec + 0.8;
  try {
    const buffer = await blob.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    const isWebm = mime.includes('webm') || (bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3);
    if (isWebm) {
      const fixed = fixWebmDurationMetadata(bytes, targetSec);
      return new Blob([fixed.buffer as ArrayBuffer], { type: mime });
    }
    fixMp4DurationMetadata(new DataView(buffer), buffer.byteLength, targetSec);
    return new Blob([buffer], { type: mime });
  } catch {
    return blob;
  }
}
