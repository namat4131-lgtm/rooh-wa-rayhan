export interface Muezzin {
  id: string;
  name: string;
  location: string;
  city: string;
  country: string;
  description: string;
  fajrAudioUrl: string;
  regularAudioUrl: string;
  isDownloaded?: boolean;
}

export type AdhanMode = 'full' | 'short' | 'silent';

export interface PrayerAdhanSetting {
  voiceId: string;
  mode: AdhanMode;
  enabled: boolean;
}

export interface AdhanConfig {
  fajr: PrayerAdhanSetting;
  dhuhr: PrayerAdhanSetting;
  asr: PrayerAdhanSetting;
  maghrib: PrayerAdhanSetting;
  isha: PrayerAdhanSetting;
  volume: number; // 0 to 100
  vibrationEnabled: boolean;
  preAdhanReminderMinutes: number; // 0 = off, 5, 10, 15
}

export const MUEZZINS: Muezzin[] = [
  {
    id: 'ali-mulla',
    name: 'الشيخ علي بن أحمد ملا',
    location: 'المسجد الحرام',
    city: 'مكة المكرمة',
    country: 'المملكة العربية السعودية',
    description: 'شيخ مؤذني الحرم المكي الشريف، الملقب بـ (بلال الحرم)، صوته ارتبط بالبيت العتيق منذ عقود.',
    fajrAudioUrl: 'https://cdn.islamic.network/audio/adhan/fajr/ali-mulla.mp3',
    regularAudioUrl: 'https://cdn.islamic.network/audio/adhan/regular/ali-mulla.mp3'
  },
  {
    id: 'essam-bukhari',
    name: 'الشيخ عصام بن مصطفى خان بخاري',
    location: 'المسجد النبوي الشريف',
    city: 'المدينة المنورة',
    country: 'المملكة العربية السعودية',
    description: 'من كبار مؤذني المسجد النبوي الشريف، يمتاز برخامة صوته والوقار المدني الأصيل.',
    fajrAudioUrl: 'https://cdn.islamic.network/audio/adhan/fajr/essam-bukhari.mp3',
    regularAudioUrl: 'https://cdn.islamic.network/audio/adhan/regular/essam-bukhari.mp3'
  },
  {
    id: 'farooq-hadrawi',
    name: 'الشيخ فاروق بن عبد الرحمن حضراوي',
    location: 'المسجد الحرام',
    city: 'مكة المكرمة',
    country: 'المملكة العربية السعودية',
    description: 'مؤذن الحرم المكي الشريف، نبرة جبلية شامخة وأداء حجازي بديع يلامس القلوب.',
    fajrAudioUrl: 'https://cdn.islamic.network/audio/adhan/fajr/farooq-hadrawi.mp3',
    regularAudioUrl: 'https://cdn.islamic.network/audio/adhan/regular/farooq-hadrawi.mp3'
  },
  {
    id: 'naji-qazzaz',
    name: 'الشيخ ناجي قزاز',
    location: 'المسجد الأقصى المبارك',
    city: 'القدس الشريف',
    country: 'فلسطين',
    description: 'أذان المسجد الأقصى المبارك وبيت المقدس، نغم مقدسي مهيب يحيي أفئدة المسلمين.',
    fajrAudioUrl: 'https://cdn.islamic.network/audio/adhan/fajr/naji-qazzaz.mp3',
    regularAudioUrl: 'https://cdn.islamic.network/audio/adhan/regular/naji-qazzaz.mp3'
  },
  {
    id: 'abdulbasit-adhan',
    name: 'الشيخ عبد الباسط عبد الصمد',
    location: 'تسجيلات الإذاعة التاريخية',
    city: 'القاهرة',
    country: 'مصر',
    description: 'صوت مكة وقارئ العالم الإسلامي، أذان نادر يفيض خشوعاً وطمأنينة وسكينة.',
    fajrAudioUrl: 'https://cdn.islamic.network/audio/adhan/fajr/abdulbasit.mp3',
    regularAudioUrl: 'https://cdn.islamic.network/audio/adhan/regular/abdulbasit.mp3'
  },
  {
    id: 'mustafa-ismail',
    name: 'الشيخ مصطفى إسماعيل',
    location: 'الجامع الأزهر الشريف',
    city: 'القاهرة',
    country: 'مصر',
    description: 'عملاق القراءة والترتيل، أذان بمقام الحجاز البياتي الرفيع يثير الأشواق لله.',
    fajrAudioUrl: 'https://cdn.islamic.network/audio/adhan/fajr/mustafa-ismail.mp3',
    regularAudioUrl: 'https://cdn.islamic.network/audio/adhan/regular/mustafa-ismail.mp3'
  }
];

const ADHAN_SETTINGS_KEY = 'rwr_adhan_config_v2';

export const DEFAULT_ADHAN_CONFIG: AdhanConfig = {
  fajr: { voiceId: 'ali-mulla', mode: 'full', enabled: true },
  dhuhr: { voiceId: 'ali-mulla', mode: 'full', enabled: true },
  asr: { voiceId: 'ali-mulla', mode: 'full', enabled: true },
  maghrib: { voiceId: 'ali-mulla', mode: 'full', enabled: true },
  isha: { voiceId: 'ali-mulla', mode: 'full', enabled: true },
  volume: 85,
  vibrationEnabled: true,
  preAdhanReminderMinutes: 0
};

export type PrayerKey = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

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
        isha: { ...DEFAULT_ADHAN_CONFIG.isha }
      };
    }
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_ADHAN_CONFIG,
      ...parsed,
      fajr: { ...DEFAULT_ADHAN_CONFIG.fajr, ...(parsed.fajr || {}) },
      dhuhr: { ...DEFAULT_ADHAN_CONFIG.dhuhr, ...(parsed.dhuhr || {}) },
      asr: { ...DEFAULT_ADHAN_CONFIG.asr, ...(parsed.asr || {}) },
      maghrib: { ...DEFAULT_ADHAN_CONFIG.maghrib, ...(parsed.maghrib || {}) },
      isha: { ...DEFAULT_ADHAN_CONFIG.isha, ...(parsed.isha || {}) }
    };
  } catch {
    return {
      ...DEFAULT_ADHAN_CONFIG,
      fajr: { ...DEFAULT_ADHAN_CONFIG.fajr },
      dhuhr: { ...DEFAULT_ADHAN_CONFIG.dhuhr },
      asr: { ...DEFAULT_ADHAN_CONFIG.asr },
      maghrib: { ...DEFAULT_ADHAN_CONFIG.maghrib },
      isha: { ...DEFAULT_ADHAN_CONFIG.isha }
    };
  }
}

export function saveAdhanConfig(config: AdhanConfig): void {
  try {
    localStorage.setItem(ADHAN_SETTINGS_KEY, JSON.stringify(config));
  } catch (err) {
    console.error('Failed to save adhan config', err);
  }
}

let activeAdhanAudio: HTMLAudioElement | null = null;

export function stopAdhanPreview(): void {
  if (activeAdhanAudio) {
    activeAdhanAudio.pause();
    activeAdhanAudio.currentTime = 0;
    activeAdhanAudio = null;
  }
}

export function playAdhanPreview(
  voiceId: string,
  isFajr: boolean = false,
  volume: number = 85,
  onEnded?: () => void
): HTMLAudioElement {
  stopAdhanPreview();
  const muezzin = MUEZZINS.find(m => m.id === voiceId) || MUEZZINS[0];
  const url = isFajr ? muezzin.fajrAudioUrl : muezzin.regularAudioUrl;

  const audio = new Audio(url);
  audio.volume = Math.max(0, Math.min(1, volume / 100));
  audio.play().catch(err => {
    console.warn('Audio playback error (could be offline or auto-play policy):', err);
  });

  audio.onended = () => {
    activeAdhanAudio = null;
    if (onEnded) onEnded();
  };

  activeAdhanAudio = audio;
  return audio;
}

export function isAdhanPlaying(): boolean {
  return activeAdhanAudio !== null && !activeAdhanAudio.paused;
}
