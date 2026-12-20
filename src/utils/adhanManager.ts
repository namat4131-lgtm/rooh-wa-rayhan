export interface AdhanVoiceItem {
  id: string;
  name: string;
  countryGroup: string;
  fileName: string;
  audioUrl: string;
  localFallbackUrl: string;
  isFajrDedicated?: boolean;
}

export interface AdhanCountryGroup {
  country: string;
  voices: AdhanVoiceItem[];
}

export interface Muezzin {
  id: string;
  name: string;
  location: string;
  city: string;
  country: string;
  description: string;
  fajrAudioUrl: string;
  regularAudioUrl: string;
  isFajrDedicated?: boolean;
  isDownloaded?: boolean;
}

export type AdhanMode = 'full' | 'short' | 'silent';

export interface PrayerAdhanSetting {
  voiceId: string;
  mode: AdhanMode;
  enabled: boolean;
}

export type PrayerKey = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export interface AdhanConfig {
  masterEnabled: boolean;
  selectedVoiceId: string;
  fajrVoiceId: string; // 'same' أو أحد أصوات الأذان (مثل egypt-cairo-fajr أو iraq-fajr)
  fajr: PrayerAdhanSetting;
  dhuhr: PrayerAdhanSetting;
  asr: PrayerAdhanSetting;
  maghrib: PrayerAdhanSetting;
  isha: PrayerAdhanSetting;
  volume: number; // 0 to 100
  vibrationEnabled: boolean;
  preAdhanReminderMinutes: number; // 0 = off, 5, 10, 15
}

/**
 * المصدر الرسمي لملفات الأذان من مستودع التطبيق rooh-wa-rayhan فقط
 */
export const ROOH_ADHAN_BASE_URL =
  'https://raw.githubusercontent.com/namat4131-lgtm/rooh-wa-rayhan/main/public/audio/adhan';

const ADHAN_AUDIO_CACHE_NAME = 'rooh-adhan-audio-v1';
const APP_LOGO_ARTWORK = '/logo.png';

function buildVoice(
  id: string,
  name: string,
  countryGroup: string,
  fileName: string,
  isFajrDedicated: boolean = false
): AdhanVoiceItem {
  return {
    id,
    name,
    countryGroup,
    fileName,
    audioUrl: `${ROOH_ADHAN_BASE_URL}/${fileName}`,
    localFallbackUrl: `/audio/adhan/${fileName}`,
    isFajrDedicated,
  };
}

export const ADHAN_COUNTRY_GROUPS: AdhanCountryGroup[] = [
  {
    country: 'السعودية',
    voices: [
      buildVoice('saudi-madinah', 'الحرم المدني', 'السعودية', 'saudi-madinah.mp3'),
      buildVoice('saudi-riyadh', 'الرياض', 'السعودية', 'saudi-riyadh.mp3'),
    ],
  },
  {
    country: 'مصر',
    voices: [
      buildVoice('egypt-abdulbasit', 'عبد الباسط عبد الصمد', 'مصر', 'egypt-abdulbasit.mp3'),
      buildVoice('egypt-cairo-fajr', 'فجر القاهرة', 'مصر', 'egypt-cairo-fajr.mp3', true),
    ],
  },
  {
    country: 'الشام',
    voices: [
      buildVoice('sham-syria', 'سوريا', 'الشام', 'sham-syria.mp3'),
      buildVoice('sham-aqsa', 'المسجد الأقصى', 'الشام', 'sham-aqsa.mp3'),
      buildVoice('sham-lebanon', 'لبنان', 'الشام', 'sham-lebanon.mp3'),
    ],
  },
  {
    country: 'الأردن',
    voices: [
      buildVoice('jordan-albani', 'محمد ناصر الدين الألباني', 'الأردن', 'jordan-albani.mp3'),
    ],
  },
  {
    country: 'العراق',
    voices: [
      buildVoice('iraq-arake', 'عبد الرحمن العراقي', 'العراق', 'iraq-arake.mp3'),
      buildVoice('iraq-fajr', 'فجر العراق', 'العراق', 'iraq-fajr.mp3', true),
    ],
  },
  {
    country: 'دول الخليج',
    voices: [
      buildVoice('gulf-kuwait', 'الكويت', 'دول الخليج', 'gulf-kuwait.mp3'),
      buildVoice('gulf-qatar', 'قطر', 'دول الخليج', 'gulf-qatar.mp3'),
      buildVoice('gulf-dubai', 'دبي', 'دول الخليج', 'gulf-dubai.mp3'),
      buildVoice('gulf-oman', 'عُمان', 'دول الخليج', 'gulf-oman.mp3'),
    ],
  },
];

export const ADHAN_VOICES_LIST: AdhanVoiceItem[] = ADHAN_COUNTRY_GROUPS.flatMap((g) => g.voices);

export const FAJR_DEDICATED_VOICES: AdhanVoiceItem[] = ADHAN_VOICES_LIST.filter(
  (v) => v.isFajrDedicated
);

// للتوافق مع أي مكونات أخرى تستخدم قائمة MUEZZINS
export const MUEZZINS: Muezzin[] = ADHAN_VOICES_LIST.map((v) => ({
  id: v.id,
  name: v.name,
  location: v.isFajrDedicated ? 'أذان فجر مخصص' : `أذان ${v.countryGroup}`,
  city: v.name,
  country: v.countryGroup,
  description: v.isFajrDedicated
    ? `أذان الفجر المخصص — ${v.name} (${v.countryGroup})`
    : `أذان ${v.name} (${v.countryGroup})`,
  fajrAudioUrl: v.audioUrl,
  regularAudioUrl: v.audioUrl,
  isFajrDedicated: v.isFajrDedicated,
}));

export function getAdhanVoiceById(voiceId?: string): AdhanVoiceItem {
  return ADHAN_VOICES_LIST.find((v) => v.id === voiceId) || ADHAN_VOICES_LIST[0];
}

const ADHAN_SETTINGS_KEY = 'rwr_adhan_config_v3';

export const DEFAULT_ADHAN_CONFIG: AdhanConfig = {
  masterEnabled: false,
  selectedVoiceId: 'saudi-madinah',
  fajrVoiceId: 'same',
  fajr: { voiceId: 'saudi-madinah', mode: 'full', enabled: false },
  dhuhr: { voiceId: 'saudi-madinah', mode: 'full', enabled: false },
  asr: { voiceId: 'saudi-madinah', mode: 'full', enabled: false },
  maghrib: { voiceId: 'saudi-madinah', mode: 'full', enabled: false },
  isha: { voiceId: 'saudi-madinah', mode: 'full', enabled: false },
  volume: 90,
  vibrationEnabled: true,
  preAdhanReminderMinutes: 0,
};

function sanitizeVoiceId(voiceId?: string): string {
  // نحفظ اختيار المستخدم كما هو حتى لو لم يعد المعرف في القائمة الحالية؛
  // التشغيل يرجع للصوت الافتراضي عبر getAdhanVoiceById دون مسح الاختيار المحفوظ.
  return voiceId && voiceId.trim() ? voiceId : DEFAULT_ADHAN_CONFIG.selectedVoiceId;
}

export function getAdhanConfig(): AdhanConfig {
  try {
    const raw = localStorage.getItem(ADHAN_SETTINGS_KEY);
    if (!raw) {
      return {
        ...DEFAULT_ADHAN_CONFIG,
        fajr: { ...DEFAULT_ADHAN_CONFIG.fajr },
        dhuhr: { ...DEFAULT_ADHAN_CONFIG.dhuhr },
        asr: { ...DEFAULT_ADHAN_CONFIG.asr },
        maghrib: { ...DEFAULT_ADHAN_CONFIG.maghrib },
        isha: { ...DEFAULT_ADHAN_CONFIG.isha },
      };
    }
    const parsed = JSON.parse(raw) as Partial<AdhanConfig>;
    const selectedVoiceId = sanitizeVoiceId(parsed.selectedVoiceId || parsed.dhuhr?.voiceId);
    const fajrVoiceId =
      parsed.fajrVoiceId && parsed.fajrVoiceId !== 'same'
        ? parsed.fajrVoiceId
        : parsed.fajr?.voiceId && parsed.fajr.voiceId !== selectedVoiceId
          ? parsed.fajr.voiceId
          : 'same';

    return {
      ...DEFAULT_ADHAN_CONFIG,
      ...parsed,
      masterEnabled: Boolean(parsed.masterEnabled),
      selectedVoiceId,
      fajrVoiceId,
      fajr: {
        ...DEFAULT_ADHAN_CONFIG.fajr,
        ...(parsed.fajr || {}),
        voiceId: fajrVoiceId === 'same' ? selectedVoiceId : fajrVoiceId,
      },
      dhuhr: { ...DEFAULT_ADHAN_CONFIG.dhuhr, ...(parsed.dhuhr || {}), voiceId: sanitizeVoiceId(parsed.dhuhr?.voiceId || selectedVoiceId) },
      asr: { ...DEFAULT_ADHAN_CONFIG.asr, ...(parsed.asr || {}), voiceId: sanitizeVoiceId(parsed.asr?.voiceId || selectedVoiceId) },
      maghrib: { ...DEFAULT_ADHAN_CONFIG.maghrib, ...(parsed.maghrib || {}), voiceId: sanitizeVoiceId(parsed.maghrib?.voiceId || selectedVoiceId) },
      isha: { ...DEFAULT_ADHAN_CONFIG.isha, ...(parsed.isha || {}), voiceId: sanitizeVoiceId(parsed.isha?.voiceId || selectedVoiceId) },
    };
  } catch {
    return {
      ...DEFAULT_ADHAN_CONFIG,
      fajr: { ...DEFAULT_ADHAN_CONFIG.fajr },
      dhuhr: { ...DEFAULT_ADHAN_CONFIG.dhuhr },
      asr: { ...DEFAULT_ADHAN_CONFIG.asr },
      maghrib: { ...DEFAULT_ADHAN_CONFIG.maghrib },
      isha: { ...DEFAULT_ADHAN_CONFIG.isha },
    };
  }
}

export function saveAdhanConfig(config: AdhanConfig): void {
  try {
    localStorage.setItem(ADHAN_SETTINGS_KEY, JSON.stringify(config));
  } catch (err) {
    console.error('Failed to save adhan config', err);
  }
  // تخزين ملفات الأذان المختارة مؤقتاً فقط عند تفعيل الأذان من طرف المستخدم
  if (config.masterEnabled) {
    void precacheAdhanVoice(config.selectedVoiceId);
    if (config.fajrVoiceId && config.fajrVoiceId !== 'same') {
      void precacheAdhanVoice(config.fajrVoiceId);
    }
  }
}

/**
 * تحديد صوت الأذان الفعلي لصلاة معينة (مع احترام أذان الفجر المخصص إذا اختاره المستخدم)
 */
export function resolveAdhanVoiceForPrayer(
  config: AdhanConfig,
  prayerKey: PrayerKey
): AdhanVoiceItem {
  if (prayerKey === 'fajr' && config.fajrVoiceId && config.fajrVoiceId !== 'same') {
    return getAdhanVoiceById(config.fajrVoiceId);
  }
  return getAdhanVoiceById(config.selectedVoiceId || config[prayerKey]?.voiceId);
}

/**
 * تخزين ملف الأذان مؤقتاً في المتصفح ليُشغّل فوراً دون انقطاع
 */
export async function precacheAdhanVoice(voiceId: string): Promise<void> {
  if (typeof window === 'undefined' || !('caches' in window)) return;
  const voice = getAdhanVoiceById(voiceId);
  try {
    const cache = await window.caches.open(ADHAN_AUDIO_CACHE_NAME);
    const existing = await cache.match(voice.audioUrl);
    if (existing) return;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);
    try {
      const res = await fetch(voice.audioUrl, { mode: 'cors', signal: controller.signal });
      if (res.ok) {
        await cache.put(voice.audioUrl, res.clone());
      }
    } finally {
      clearTimeout(timeoutId);
    }
  } catch {
    // تجاهل في حال عدم توفر اتصال أو انتهاء المهلة
  }
}

let activeAdhanAudio: HTMLAudioElement | null = null;
let activeBlobUrl: string | null = null;

function ensureDomAdhanAudioElement(): HTMLAudioElement {
  if (activeAdhanAudio) return activeAdhanAudio;
  const audio = document.createElement('audio');
  audio.preload = 'auto';
  audio.setAttribute('playsinline', 'true');
  audio.setAttribute('webkit-playsinline', 'true');
  audio.style.display = 'none';
  if (typeof document !== 'undefined' && document.body) {
    document.body.appendChild(audio);
  }
  activeAdhanAudio = audio;
  return audio;
}

export function stopAdhanPreview(): void {
  if (activeAdhanAudio) {
    activeAdhanAudio.onended = null;
    activeAdhanAudio.onerror = null;
    activeAdhanAudio.pause();
    try {
      activeAdhanAudio.currentTime = 0;
    } catch {
      // ignore
    }
  }
  if (activeBlobUrl) {
    URL.revokeObjectURL(activeBlobUrl);
    activeBlobUrl = null;
  }
  if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
    try {
      navigator.mediaSession.playbackState = 'none';
    } catch {
      // ignore
    }
  }
}

function setAdhanMediaSession(title: string, artist: string, onStop?: () => void) {
  if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      title,
      artist,
      album: 'تطبيق روح وريحان',
      artwork: [
        { src: APP_LOGO_ARTWORK, sizes: '512x512', type: 'image/png' },
        { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
      ],
    });
    navigator.mediaSession.playbackState = 'playing';
    navigator.mediaSession.setActionHandler('pause', () => {
      stopAdhanPreview();
      onStop?.();
    });
    navigator.mediaSession.setActionHandler('stop', () => {
      stopAdhanPreview();
      onStop?.();
    });
  } catch {
    // ignore unsupported mediaSession actions
  }
}

export function playAdhanPreview(
  voiceId: string,
  _isFajr: boolean = false,
  volume: number = 90,
  onEnded?: () => void,
  options?: {
    mediaTitle?: string;
    onError?: () => void;
  }
): HTMLAudioElement {
  stopAdhanPreview();
  const voice = getAdhanVoiceById(voiceId);
  const audio = ensureDomAdhanAudioElement();
  audio.volume = Math.max(0, Math.min(1, volume / 100));

  let usedFallback = false;

  audio.onended = () => {
    if (activeBlobUrl) {
      URL.revokeObjectURL(activeBlobUrl);
      activeBlobUrl = null;
    }
    if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
      try {
        navigator.mediaSession.playbackState = 'none';
      } catch {
        // ignore
      }
    }
    onEnded?.();
  };

  audio.onerror = () => {
    if (!usedFallback) {
      usedFallback = true;
      audio.src = voice.localFallbackUrl;
      audio.play().catch(() => {
        options?.onError?.();
        onEnded?.();
      });
      return;
    }
    options?.onError?.();
    onEnded?.();
  };

  setAdhanMediaSession(
    options?.mediaTitle || `أذان ${voice.name}`,
    `${voice.name} · ${voice.countryGroup}`,
    onEnded
  );

  // محاولة التشغيل من الكاش المحلي إن كان مخزناً، وإلا مباشرة من مستودع التطبيق
  const startPlayback = async () => {
    let resolvedSrc = voice.audioUrl;
    if (typeof window !== 'undefined' && 'caches' in window) {
      try {
        const cache = await window.caches.open(ADHAN_AUDIO_CACHE_NAME);
        const cached = await cache.match(voice.audioUrl);
        if (cached) {
          const blob = await cached.blob();
          activeBlobUrl = URL.createObjectURL(blob);
          resolvedSrc = activeBlobUrl;
        }
      } catch {
        // fallback to direct network URL
      }
    }

    audio.src = resolvedSrc;
    audio.currentTime = 0;
    audio.play().catch(() => {
      options?.onError?.();
    });
    if (resolvedSrc === voice.audioUrl) {
      void precacheAdhanVoice(voice.id);
    }
  };

  void startPlayback();
  return audio;
}

export function isAdhanPlaying(): boolean {
  return activeAdhanAudio !== null && !activeAdhanAudio.paused;
}
