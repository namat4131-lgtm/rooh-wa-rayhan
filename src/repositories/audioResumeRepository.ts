/**
 * مستودع حفظ واستئناف الموضع الزمني الدقيق لتلاوة القارئ - رَوْحٌ وَرَيْحَانٌ
 * يحفظ الثانية الدقيقة لتشغيل الصوت محلياً لاستئناف الاستماع من نفس اللحظة بعد الإيقاف المؤقت أو إغلاق التطبيق.
 */

export interface AudioResumeState {
  reciterId: string;
  reciterName: string;
  pageNumber: number;
  surahNumber: number;
  surahName: string;
  audioUrl: string;
  currentTime: number;
  duration: number;
  playbackSpeed: number;
  updatedAt: number;
}

export interface SavedTrackPosition {
  currentTime: number;
  duration: number;
  pageNumber: number;
  surahNumber: number;
  surahName: string;
  updatedAt: number;
}

export const AUDIO_RESUME_STORAGE_KEY = 'rwr_audio_resume_v1';
export const AUDIO_TRACK_POSITIONS_KEY = 'rwr_audio_track_positions_v1';
export const AUDIO_RESUME_CHANGED_EVENT = 'rwr-audio-resume-changed';

const MAX_SAVED_TRACKS = 40;
const MIN_MEANINGFUL_SECONDS = 0.5;
const COMPLETION_THRESHOLD_SECONDS = 0.75;

function roundTimestamp(seconds: number): number {
  if (!Number.isFinite(seconds) || seconds < 0) return 0;
  return Math.round(seconds * 100) / 100;
}

function dispatchAudioResumeChanged(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(AUDIO_RESUME_CHANGED_EVENT));
  }
}

export function getAudioTrackKey(reciterId: string, audioUrl: string): string {
  return `${reciterId}::${audioUrl}`;
}

function readTrackPositionsMap(): Record<string, SavedTrackPosition> {
  try {
    if (typeof localStorage === 'undefined') return {};
    const raw = localStorage.getItem(AUDIO_TRACK_POSITIONS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return parsed as Record<string, SavedTrackPosition>;
  } catch {
    return {};
  }
}

function writeTrackPositionsMap(map: Record<string, SavedTrackPosition>): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const entries = Object.entries(map)
      .filter(([, val]) => val && typeof val.currentTime === 'number' && val.currentTime >= MIN_MEANINGFUL_SECONDS)
      .sort((a, b) => (b[1].updatedAt || 0) - (a[1].updatedAt || 0))
      .slice(0, MAX_SAVED_TRACKS);
    localStorage.setItem(AUDIO_TRACK_POSITIONS_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {}
}

/**
 * حفظ الموضع الزمني الدقيق للتلاوة الحالية (آخر جلسة + خريطة المقاطع المحفوظة لكل قارئ)
 */
export function saveAudioResumeState(
  state: Omit<AudioResumeState, 'updatedAt'> & { updatedAt?: number }
): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const cleanTime = roundTimestamp(state.currentTime);
    const cleanDuration = roundTimestamp(state.duration);
    const trackKey = getAudioTrackKey(state.reciterId, state.audioUrl);

    // إذا وصل التشغيل إلى نهاية المقطع فعلياً، نمسح الموضع المحفوظ ليبدأ المقطع من بدايته عند إعادة التشغيل
    if (cleanDuration > 0 && cleanTime >= cleanDuration - COMPLETION_THRESHOLD_SECONDS) {
      clearTrackPosition(state.reciterId, state.audioUrl);
      return;
    }

    if (cleanTime < MIN_MEANINGFUL_SECONDS) {
      return;
    }

    const updatedAt = state.updatedAt || Date.now();
    const payload: AudioResumeState = {
      reciterId: state.reciterId,
      reciterName: state.reciterName,
      pageNumber: state.pageNumber,
      surahNumber: state.surahNumber,
      surahName: state.surahName,
      audioUrl: state.audioUrl,
      currentTime: cleanTime,
      duration: cleanDuration,
      playbackSpeed:
        typeof state.playbackSpeed === 'number' && state.playbackSpeed >= 0.5 && state.playbackSpeed <= 3
          ? state.playbackSpeed
          : 1,
      updatedAt,
    };

    localStorage.setItem(AUDIO_RESUME_STORAGE_KEY, JSON.stringify(payload));

    const map = readTrackPositionsMap();
    map[trackKey] = {
      currentTime: cleanTime,
      duration: cleanDuration,
      pageNumber: state.pageNumber,
      surahNumber: state.surahNumber,
      surahName: state.surahName,
      updatedAt,
    };
    writeTrackPositionsMap(map);
    dispatchAudioResumeChanged();
  } catch {}
}

/**
 * استرجاع الموضع الزمني الدقيق المحفوظ لقارئ ومقطع صوتي محددين
 */
export function getSavedTrackPosition(
  reciterId: string,
  audioUrl: string
): SavedTrackPosition | null {
  try {
    const map = readTrackPositionsMap();
    const key = getAudioTrackKey(reciterId, audioUrl);
    const entry = map[key];
    if (
      entry &&
      typeof entry.currentTime === 'number' &&
      Number.isFinite(entry.currentTime) &&
      entry.currentTime >= MIN_MEANINGFUL_SECONDS
    ) {
      return {
        currentTime: roundTimestamp(entry.currentTime),
        duration: roundTimestamp(entry.duration || 0),
        pageNumber: entry.pageNumber,
        surahNumber: entry.surahNumber,
        surahName: entry.surahName,
        updatedAt: entry.updatedAt || 0,
      };
    }

    // احتياطي من آخر جلسة إذا تطابق القارئ ورابط المقطع
    const last = getLastAudioResumeState();
    if (last && last.reciterId === reciterId && last.audioUrl === audioUrl) {
      return {
        currentTime: last.currentTime,
        duration: last.duration,
        pageNumber: last.pageNumber,
        surahNumber: last.surahNumber,
        surahName: last.surahName,
        updatedAt: last.updatedAt,
      };
    }

    return null;
  } catch {
    return null;
  }
}

/**
 * استرجاع آخر جلسة تلاوة محفوظة بالكامل (القارئ + الصفحة + السورة + الثانية الدقيقة)
 */
export function getLastAudioResumeState(): AudioResumeState | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(AUDIO_RESUME_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      typeof parsed.reciterId !== 'string' ||
      typeof parsed.audioUrl !== 'string' ||
      typeof parsed.currentTime !== 'number' ||
      !Number.isFinite(parsed.currentTime) ||
      parsed.currentTime < MIN_MEANINGFUL_SECONDS
    ) {
      return null;
    }

    return {
      reciterId: parsed.reciterId,
      reciterName: typeof parsed.reciterName === 'string' ? parsed.reciterName : '',
      pageNumber:
        typeof parsed.pageNumber === 'number' && parsed.pageNumber >= 1 && parsed.pageNumber <= 604
          ? parsed.pageNumber
          : 1,
      surahNumber: typeof parsed.surahNumber === 'number' ? parsed.surahNumber : 1,
      surahName: typeof parsed.surahName === 'string' ? parsed.surahName : 'الفاتحة',
      audioUrl: parsed.audioUrl,
      currentTime: roundTimestamp(parsed.currentTime),
      duration: roundTimestamp(typeof parsed.duration === 'number' ? parsed.duration : 0),
      playbackSpeed:
        typeof parsed.playbackSpeed === 'number' && parsed.playbackSpeed >= 0.5 && parsed.playbackSpeed <= 3
          ? parsed.playbackSpeed
          : 1,
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
    };
  } catch {
    return null;
  }
}

/**
 * مسح الموضع المحفوظ لمقطع معين (عند انتهاء التلاوة أو إعادة التشغيل من البداية)
 */
export function clearTrackPosition(reciterId: string, audioUrl: string): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const map = readTrackPositionsMap();
    const key = getAudioTrackKey(reciterId, audioUrl);
    if (key in map) {
      delete map[key];
      writeTrackPositionsMap(map);
    }

    const last = getLastAudioResumeState();
    if (last && last.reciterId === reciterId && last.audioUrl === audioUrl) {
      localStorage.removeItem(AUDIO_RESUME_STORAGE_KEY);
    }
    dispatchAudioResumeChanged();
  } catch {}
}

/**
 * تنسيق الموضع الزمني بالصيغة القياسية MM:SS أو H:MM:SS للتلاوات الطويلة
 */
export function formatAudioTimestamp(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '00:00';
  const totalSec = Math.floor(seconds);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) {
    return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}
