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
  fetchSahihInternational,
  loadShamarliAyahGlyphs,
} from './shamarliFontService';
import {
  drawShamarliCardToContext,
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
}

export interface GeneratedAyahVideo {
  file: File;
  blob: Blob;
  mimeType: string;
  fileName: string;
  duration: number;
  width: 1080;
  height: 1920;
  resolvedReciterName: string;
  usedFallbackReciter: boolean;
}

export interface AyahRangeAudioInfo {
  duration: number;
  resolvedReciterName: string;
  usedFallbackReciter: boolean;
  sourceKind: 'everyayah' | 'mp3quran-timed' | 'fallback-everyayah' | 'unavailable';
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
  signal: AbortSignal;
  onProgress: (progress: AyahVideoProgress) => void;
}

const VIDEO_WIDTH = 1080;
const VIDEO_HEIGHT = 1920;
const TAIL_MARGIN_MS = 700;
const START_WARMUP_MS = 140;
const MAX_TIMED_SURAH_BYTES = 25 * 1024 * 1024; // 25 MB safety cap for full-surah slicing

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

async function tryDecodeLargeMp3QuranRangeByBytes(params: {
  audioCtx: AudioContext;
  surahUrl: string;
  reciter: Reciter;
  surahNumber: number;
  segs: AyahTimingSegment[];
  signal: AbortSignal;
  onStatus: (msg: string) => void;
}): Promise<AudioBuffer[] | null> {
  const { audioCtx, surahUrl, reciter, surahNumber, segs, signal, onStatus } = params;
  onStatus(`جارٍ تجهيز مقطع التلاوة بصوت ${reciter.name}...`);

  const cbr = await probeMp3CbrStreamInfo(surahUrl, signal);
  if (!cbr) return null;
  throwIfAborted(signal);

  const bytesPerSec = (cbr.bitrateKbps * 1000) / 8;
  const slicedBuffers: AudioBuffer[] = [];

  for (let i = 0; i < segs.length; i += 1) {
    throwIfAborted(signal);
    const seg = segs[i];
    const sSec = Math.max(0, seg.startMs / 1000);
    const eSec = Math.max(sSec + 0.15, seg.endMs / 1000);
    const rawStartByte = cbr.audioStartByte + Math.floor(sSec * bytesPerSec);
    const rawEndByte = Math.min(cbr.totalBytes - 1, cbr.audioStartByte + Math.ceil(eSec * bytesPerSec));
    if (rawEndByte <= rawStartByte + 256) return null;

    onStatus(`جارٍ تحميل صوت الآية ${toArabicDigits(seg.ayah)} بصوت ${reciter.name}...`);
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
      return null;
    }
    durationCache.set(`${reciter.id}|${surahNumber}:${seg.ayah}`, decoded.duration);
    slicedBuffers.push(decoded);
  }

  return slicedBuffers;
}

async function tryDecodeMp3QuranTimedRange(params: {
  audioCtx: AudioContext;
  reciter: Reciter;
  surahNumber: number;
  startAyah: number;
  endAyah: number;
  signal: AbortSignal;
  onStatus: (msg: string) => void;
}): Promise<AudioBuffer[] | null> {
  const { audioCtx, reciter, surahNumber, startAyah, endAyah, signal, onStatus } = params;
  if (!reciter.server) return null;

  const timings = await fetchSurahAyahTimings(reciter.server, surahNumber).catch(() => null);
  throwIfAborted(signal);
  const segs = getTimedRangeSegments(timings, startAyah, endAyah);
  if (!segs) return null;

  const surahUrl = getSurahAudioUrl(reciter.server, surahNumber);
  if (!surahUrl) return null;

  // فحص الحجم عبر HEAD: للسور الكبيرة (> 25 MB) نستخدم جلب HTTP Range الدقيق لملفات CBR بدلاً من تنزيل السورة كاملة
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
    // إذا فشل HEAD نستمر بمحاولة GET العادية
  }

  if (contentLength > MAX_TIMED_SURAH_BYTES) {
    try {
      const rangeBuffers = await tryDecodeLargeMp3QuranRangeByBytes({
        audioCtx,
        surahUrl,
        reciter,
        surahNumber,
        segs,
        signal,
        onStatus,
      });
      if (rangeBuffers && rangeBuffers.length === segs.length) {
        return rangeBuffers;
      }
      return null;
    } catch (err) {
      if (signal.aborted) throw createAbortError();
      console.warn('Timed MP3Quran byte-range load failed, will try fallback reciter:', err);
      return null;
    }
  }

  onStatus(`جارٍ تحميل صوت السورة بصوت ${reciter.name}...`);
  try {
    const arr = await fetchArrayBufferAbortable(surahUrl, signal, 35_000);
    throwIfAborted(signal);
    const surahBuffer = await audioCtx.decodeAudioData(arr.slice(0));
    if (!surahBuffer || surahBuffer.duration <= 0) return null;

    const slicedBuffers: AudioBuffer[] = [];
    for (const seg of segs) {
      const sSec = Math.max(0, seg.startMs / 1000);
      const eSec = Math.min(surahBuffer.duration, Math.max(sSec + 0.15, seg.endMs / 1000));
      const sliced = sliceAudioBuffer(audioCtx, surahBuffer, sSec, eSec);
      durationCache.set(`${reciter.id}|${surahNumber}:${seg.ayah}`, sliced.duration);
      slicedBuffers.push(sliced);
    }
    return slicedBuffers;
  } catch (err) {
    if (signal.aborted) throw createAbortError();
    console.warn('Timed MP3Quran range load failed, will try fallback reciter:', err);
    return null;
  }
}

async function fetchAndDecodePerAyahBuffer(
  audioCtx: AudioContext,
  url: string,
  signal: AbortSignal
): Promise<AudioBuffer> {
  const arr = await fetchArrayBufferAbortable(url, signal, 20_000);
  throwIfAborted(signal);
  const decoded = await audioCtx.decodeAudioData(arr.slice(0));
  if (!decoded || !Number.isFinite(decoded.duration) || decoded.duration <= 0) {
    throw new Error('Invalid decoded audio duration');
  }
  return decoded;
}

/**
 * توليد فيديو 1080×1920 كامل ومسموع لآية أو مدى آيات بهوية «روح وريحان» فقط:
 * - يستخدم نفس القارئ عبر everyayah.com (CORS *) أو MP3Quran + ayat_timing (CORS *)،
 *   وإن لم يتوفر، ينتقل تلقائياً لمصدر everyayah.com/data/Alafasy_128kbps مع إظهار الاسم الفعلي بوضوح.
 * - يحمّل الخطوط والشعار والترجمة ويفك ترميز جميع الأصوات قبل بدء التسجيل.
 * - يوجّه صوت التلاوة إلى مسار التسجيل وإلى سماعات الجهاز معاً (بلا كتم).
 * - يعيد الملف في الذاكرة فقط دون أي تنزيل تلقائي.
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
    logoUrl = '/logo.png',
    signal,
    onProgress,
  } = options;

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
    statusText: 'جارٍ تحميل خط الشمرلي والشعار والترجمة...',
  });

  // 1) تحميل الخطوط والشعار ونصوص الشمرلي والترجمة قبل بدء التسجيل
  const [logoImg, glyphResults, translations] = await Promise.all([
    loadCardImage(logoUrl),
    Promise.all(ayahNumbers.map((n) => loadShamarliAyahGlyphs(surahNumber, n))),
    Promise.all(ayahNumbers.map((n) => fetchSahihInternational(surahNumber, n))),
  ]);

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
  let rafId: number | null = null;
  let drawIntervalId: number | null = null;
  let isCleanedUp = false;

  const cleanupMedia = async () => {
    if (isCleanedUp) return;
    isCleanedUp = true;
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (drawIntervalId !== null) {
      window.clearInterval(drawIntervalId);
      drawIntervalId = null;
    }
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

    // 3) تحميل وفك ترميز صوت جميع الآيات بالكامل قبل بدء التسجيل (3 مسارات موثوقة تدعم CORS *)
    let buffers: AudioBuffer[] | null = null;
    let resolvedReciterName = reciterLabel || reciter.name;
    let usedFallbackReciter = false;

    // المسار 1: مجلد القارئ الدقيق آية-بآية في everyayah.com
    if (reciter.everyAyahFolder) {
      const candidateBuffers: AudioBuffer[] = [];
      let allOk = true;
      for (let i = 0; i < ayahNumbers.length; i += 1) {
        throwIfAborted(signal);
        const n = ayahNumbers[i];
        const s = String(surahNumber).padStart(3, '0');
        const a = String(n).padStart(3, '0');
        const url = `https://everyayah.com/data/${reciter.everyAyahFolder}/${s}${a}.mp3`;
        onProgress({
          phase: 'preparing',
          percent: Math.round(5 + (i / totalAyahs) * 20),
          elapsedSec: 0,
          totalSec: 0,
          currentAyah: n,
          totalAyahs,
          statusText: `جارٍ تحميل صوت الآية ${toArabicDigits(n)} (${toArabicDigits(i + 1)}/${toArabicDigits(totalAyahs)})...`,
        });
        try {
          const buf = await fetchAndDecodePerAyahBuffer(audioCtx, url, signal);
          durationCache.set(`${reciter.everyAyahFolder}|${surahNumber}:${n}`, buf.duration);
          candidateBuffers.push(buf);
        } catch (err) {
          if (signal.aborted) throw createAbortError();
          console.warn('Primary everyayah load failed:', url, err);
          allOk = false;
          break;
        }
      }
      if (allOk && candidateBuffers.length === ayahNumbers.length) {
        buffers = candidateBuffers;
      }
    }

    // المسار 2: سورة كاملة من MP3Quran + توقيتات ayat_timing الدقيقة (مثل أحمد الحواشي)
    if (!buffers && reciter.server) {
      const timedBuffers = await tryDecodeMp3QuranTimedRange({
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
      if (timedBuffers && timedBuffers.length === ayahNumbers.length) {
        buffers = timedBuffers;
        resolvedReciterName = reciter.name;
        usedFallbackReciter = false;
      }
    }

    // المسار 3: البديل الموثوق الداعم لـ CORS بالكامل (everyayah.com/data/Alafasy_128kbps)
    if (!buffers) {
      const fallbackBuffers: AudioBuffer[] = [];
      for (let i = 0; i < ayahNumbers.length; i += 1) {
        throwIfAborted(signal);
        const n = ayahNumbers[i];
        const candidates = getAyahAudioUrlCandidates(
          reciter,
          surahNumber,
          n,
          globalStartOffset + n
        );
        const fallbackUrl = candidates[candidates.length - 1];
        onProgress({
          phase: 'preparing',
          percent: Math.round(8 + (i / totalAyahs) * 18),
          elapsedSec: 0,
          totalSec: 0,
          currentAyah: n,
          totalAyahs,
          statusText: `جارٍ تحميل صوت الآية ${toArabicDigits(n)} (${toArabicDigits(i + 1)}/${toArabicDigits(totalAyahs)})...`,
          resolvedReciterName: CORS_FALLBACK_RECITER_NAME,
          usedFallbackReciter: true,
        });
        try {
          const buf = await fetchAndDecodePerAyahBuffer(audioCtx, fallbackUrl, signal);
          durationCache.set(`Alafasy_128kbps|${surahNumber}:${n}`, buf.duration);
          fallbackBuffers.push(buf);
        } catch (err) {
          if (signal.aborted) throw createAbortError();
          console.error('Failed to load/decode ayah audio (all sources):', {
            surahNumber,
            ayahNum: n,
            fallbackUrl,
            err,
          });
          throw new Error(
            `تعذّر تحميل صوت الآية ${toArabicDigits(n)} — لن يتم إنشاء فيديو ناقص أو صامت. تحقّق من الاتصال بالإنترنت وحاول مرة أخرى.`
          );
        }
      }
      buffers = fallbackBuffers;
      resolvedReciterName = CORS_FALLBACK_RECITER_NAME;
      usedFallbackReciter = true;
    }

    throwIfAborted(signal);

    const totalDuration = buffers.reduce((sum, b) => sum + b.duration, 0);
    if (!Number.isFinite(totalDuration) || totalDuration <= 0.1) {
      throw new Error('مدة التلاوة المحمّلة غير صالحة؛ تم إيقاف توليد الفيديو.');
    }

    // 4) تجهيز اللوحة 1080×1920 وحساب التخطيط مرة واحدة
    const canvas = document.createElement('canvas');
    canvas.width = VIDEO_WIDTH;
    canvas.height = VIDEO_HEIGHT;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('تعذّر إنشاء لوحة الرسم لتوليد الفيديو.');
    }

    const layout = prepareShamarliCardLayout(ctx, {
      surahNumber,
      surahName,
      ayahNumber: startAyah,
      endAyahNumber: endAyah,
      glyphResult: glyphResults[0] as ShamarliAyahLoadResult,
      glyphResults,
      translationText: combinedTranslation || null,
      progress: 0,
      currentTime: 0,
      duration: totalDuration,
      resolution: '1080x1920',
      logoUrl,
    });

    const drawFrame = (elapsedSec: number) => {
      const clamped = Math.max(0, Math.min(totalDuration, elapsedSec));
      const ratio = totalDuration > 0 ? clamped / totalDuration : 0;
      drawShamarliCardToContext(ctx, layout, {
        reciterName: resolvedReciterName,
        progress: ratio,
        currentTime: clamped,
        duration: totalDuration,
        logoImg,
        translationText: combinedTranslation || null,
      });
    };

    drawFrame(0);

    // 5) توجيه الصوت معاً إلى: وجهة التسجيل + سماعات الجهاز (بلا كتم)
    const recordDest = audioCtx.createMediaStreamDestination();
    const masterGain = audioCtx.createGain();
    masterGain.gain.value = 1.0;
    masterGain.connect(recordDest);
    masterGain.connect(audioCtx.destination);

    const captureStreamFn = (canvas as HTMLCanvasElement & {
      captureStream?: (frameRate?: number) => MediaStream;
    }).captureStream;

    if (typeof captureStreamFn !== 'function') {
      throw new Error('هذا المتصفح لا يدعم التقاط الفيديو من لوحة الرسم (captureStream).');
    }

    const videoStream = captureStreamFn.call(canvas, 30);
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
            videoBitsPerSecond: 6_000_000,
            audioBitsPerSecond: 192_000,
          }
        : undefined
    );

    const chunks: BlobPart[] = [];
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

    // بدء المسجّل أولاً قبل تشغيل صوت التلاوة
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

    const updateTick = () => {
      if (signal.aborted) return;
      if (isInTail) {
        drawFrame(totalDuration);
        return;
      }
      const segElapsed = Math.max(0, audioCtx.currentTime - currentSegmentStartCtxTime);
      currentElapsed = Math.min(totalDuration, accumulatedBeforeCurrent + segElapsed);
      drawFrame(currentElapsed);

      const percent = Math.min(99, Math.round((currentElapsed / totalDuration) * 100));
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
    };

    const rafLoop = () => {
      if (signal.aborted || isCleanedUp) return;
      updateTick();
      rafId = window.requestAnimationFrame(rafLoop);
    };
    rafId = window.requestAnimationFrame(rafLoop);
    drawIntervalId = window.setInterval(updateTick, 50);

    // 6) تشغيل كل آية بالترتيب وانتظار نهايتها الفعلية قبل الانتقال للتالية
    for (let i = 0; i < buffers.length; i += 1) {
      throwIfAborted(signal);
      const buffer = buffers[i];
      activeAyahNumber = ayahNumbers[i];

      const src = audioCtx.createBufferSource();
      src.buffer = buffer;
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
          Math.ceil(buffer.duration * 1000) + 1500
        );

        signal.addEventListener('abort', onAbort, { once: true });
        src.onended = () => finish();
        src.start(0);
      });

      accumulatedBeforeCurrent += buffer.duration;
      drawFrame(accumulatedBeforeCurrent);
    }

    // 7) هامش ختامي آمن بعد انتهاء آخر آية قبل إيقاف المسجّل لضمان عدم قطع آخر حرف
    isInTail = true;
    drawFrame(totalDuration);
    onProgress({
      phase: 'finalizing',
      percent: 99,
      elapsedSec: totalDuration,
      totalSec: totalDuration,
      currentAyah: endAyah,
      totalAyahs,
      statusText: 'جارٍ إنهاء وحفظ الفيديو...',
      resolvedReciterName,
      usedFallbackReciter,
    });
    await waitAbortable(TAIL_MARGIN_MS, signal);

    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (drawIntervalId !== null) {
      window.clearInterval(drawIntervalId);
      drawIntervalId = null;
    }

    recorder.stop();
    await stoppedPromise;

    throwIfAborted(signal);

    const finalMime = recorder.mimeType || mimeType || 'video/webm';
    const ext = finalMime.includes('mp4') ? 'mp4' : 'webm';
    const blob = new Blob(chunks, { type: finalMime });
    if (blob.size < 1024) {
      throw new Error('لم ينتج ملف فيديو صالح عن التسجيل؛ يرجى إعادة المحاولة.');
    }

    const fileName =
      endAyah > startAyah
        ? `rooh-wa-rayhan-${surahNumber}-${startAyah}-to-${endAyah}.${ext}`
        : `rooh-wa-rayhan-${surahNumber}-${startAyah}.${ext}`;
    const file = new File([blob], fileName, { type: finalMime });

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
    throw err;
  }
}
