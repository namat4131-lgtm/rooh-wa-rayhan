/**
 * محرك الصوت الموحد لتطبيق «روح وريحان» (Unified Streaming Audio Engine)
 * يدير جميع الأقسام الصوتية بمشغل واحد مستقر (Singleton HTMLAudioElement):
 * 1. القرآن الكريم والمصحف الشريف
 * 2. المكتبة الصوتية لجميع القراء والروايات (245 قارئاً · 300 مصحف ورواية)
 * 3. أذكار الصباح وأذكار المساء وأذكار بعد الصلاة
 * 4. أذكار النوم المتتابعة + سورة الملك بصوت الشيخ مشاري العفاسي
 * 5. الرقية الشرعية بجميع أقسامها وقرائها
 */

export type AudioSectionId =
  | 'global-quran'
  | 'mushaf-ayah'
  | 'adhkar'
  | 'sleep-adhkar'
  | 'ruqyah';

export interface AudioTrackMetadata {
  id: string;
  section: AudioSectionId;
  title: string;
  reciterName: string;
  riwayahName?: string;
  surahOrDhikrName?: string;
  trackNumber?: number;
  primaryUrl: string;
  fallbackUrls?: string[];
  durationSeconds?: number;
  startAtSeconds?: number;
}

export interface UnifiedAudioCallbacks {
  onPlay?: () => void;
  onPause?: () => void;
  onEnded?: () => void;
  onTimeUpdate?: (currentTime: number, duration: number) => void;
  onLoadedMetadata?: (duration: number) => void;
  onLoadingChange?: (isLoading: boolean) => void;
  onError?: (message: string) => void;
  onNext?: () => void;
  onPrev?: () => void;
  onSectionPreempted?: () => void;
}

export interface AudioPerformanceMetrics {
  lastStartupLatencyMs: number;
  averageStartupLatencyMs: number;
  totalStreamsStarted: number;
  mirrorFailoversTriggered: number;
  autoReconnectsTriggered: number;
}

const SHORT_CLIP_LRU_CACHE = 'rooh-audio-short-lru-v2';
const MAX_LRU_CACHE_ENTRIES = 16;
const CONNECTION_TIMEOUT_MS = 8500;

/**
 * خريطة المرايا البديلة المتطابقة تماماً لنفس القارئ ونفس الرواية (بدون تغيير القارئ أبداً)
 */
const IDENTICAL_RECITER_CDN_MIRRORS: Array<{
  pattern: RegExp;
  buildMirror: (match: RegExpMatchArray) => string[];
}> = [
  {
    // الشيخ مشاري بن راشد العفاسي — حفص عن عاصم
    pattern: /^https?:\/\/(?:cdn\.mp3quran\.net\/audio\/mishary-alafasy\/r1|server8\.mp3quran\.net\/afs)\/(\d{3}\.mp3)$/i,
    buildMirror: m => [
      `https://cdn.mp3quran.net/audio/mishary-alafasy/r1/${m[1]}`,
      `https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/${m[1]}`,
      `https://server8.mp3quran.net/afs/${m[1]}`
    ]
  },
  {
    // الشيخ عبد الباسط عبد الصمد — مرتل
    pattern: /^https?:\/\/(?:cdn\.mp3quran\.net\/audio\/abdulbasit-abdulsamad\/r3|server7\.mp3quran\.net\/basit)\/(\d{3}\.mp3)$/i,
    buildMirror: m => [
      `https://cdn.mp3quran.net/audio/abdulbasit-abdulsamad/r3/${m[1]}`,
      `https://download.quranicaudio.com/quran/abdul_basit_murattal/${m[1]}`,
      `https://server7.mp3quran.net/basit/${m[1]}`
    ]
  },
  {
    // الشيخ ماهر المعيقلي — مرتل
    pattern: /^https?:\/\/(?:cdn\.mp3quran\.net\/audio\/maher-muaiqly\/r1|server12\.mp3quran\.net\/maher)\/(\d{3}\.mp3)$/i,
    buildMirror: m => [
      `https://cdn.mp3quran.net/audio/maher-muaiqly/r1/${m[1]}`,
      `https://download.quranicaudio.com/quran/maher_256/${m[1]}`,
      `https://server12.mp3quran.net/maher/${m[1]}`
    ]
  },
  {
    // الشيخ محمد صديق المنشاوي — مرتل
    pattern: /^https?:\/\/(?:cdn\.mp3quran\.net\/audio\/muhammad-minshawi\/r1|server10\.mp3quran\.net\/minsh)\/(\d{3}\.mp3)$/i,
    buildMirror: m => [
      `https://cdn.mp3quran.net/audio/muhammad-minshawi/r1/${m[1]}`,
      `https://download.quranicaudio.com/quran/muhammad_siddeeq_al-minshaawee/${m[1]}`,
      `https://server10.mp3quran.net/minsh/${m[1]}`
    ]
  },
  {
    // الشيخ محمود خليل الحصري — مرتل
    pattern: /^https?:\/\/(?:cdn\.mp3quran\.net\/audio\/mahmoud-husary\/r1|server13\.mp3quran\.net\/husr)\/(\d{3}\.mp3)$/i,
    buildMirror: m => [
      `https://cdn.mp3quran.net/audio/mahmoud-husary/r1/${m[1]}`,
      `https://download.quranicaudio.com/quran/mahmood_khaleel_al-husaree/${m[1]}`,
      `https://server13.mp3quran.net/husr/${m[1]}`
    ]
  },
  {
    // الشيخ سعود الشريم — مرتل
    pattern: /^https?:\/\/(?:cdn\.mp3quran\.net\/audio\/saud-shuraim\/r1|server7\.mp3quran\.net\/shur)\/(\d{3}\.mp3)$/i,
    buildMirror: m => [
      `https://cdn.mp3quran.net/audio/saud-shuraim/r1/${m[1]}`,
      `https://download.quranicaudio.com/quran/sa3ood_al-shuraym/${m[1]}`,
      `https://server7.mp3quran.net/shur/${m[1]}`
    ]
  },
  {
    // الشيخ عبد الرحمن السديس — مرتل
    pattern: /^https?:\/\/(?:cdn\.mp3quran\.net\/audio\/abdulrahman-sudais\/r1|server11\.mp3quran\.net\/sds)\/(\d{3}\.mp3)$/i,
    buildMirror: m => [
      `https://cdn.mp3quran.net/audio/abdulrahman-sudais/r1/${m[1]}`,
      `https://download.quranicaudio.com/quran/abdurrahmaan_as-sudays/${m[1]}`,
      `https://server11.mp3quran.net/sds/${m[1]}`
    ]
  },
  {
    // الشيخ ياسر الدوسري — مرتل
    pattern: /^https?:\/\/(?:cdn\.mp3quran\.net\/audio\/yasser-dosari\/r1|server11\.mp3quran\.net\/yasser)\/(\d{3}\.mp3)$/i,
    buildMirror: m => [
      `https://cdn.mp3quran.net/audio/yasser-dosari/r1/${m[1]}`,
      `https://download.quranicaudio.com/quran/yasser_ad-dussary/${m[1]}`,
      `https://server11.mp3quran.net/yasser/${m[1]}`
    ]
  },
  {
    // الشيخ سعد الغامدي — مرتل
    pattern: /^https?:\/\/(?:cdn\.mp3quran\.net\/audio\/saad-ghamdi\/r1|server7\.mp3quran\.net\/s_gmd)\/(\d{3}\.mp3)$/i,
    buildMirror: m => [
      `https://cdn.mp3quran.net/audio/saad-ghamdi/r1/${m[1]}`,
      `https://download.quranicaudio.com/quran/sa3d_al-ghaamidi/complete/${m[1]}`,
      `https://server7.mp3quran.net/s_gmd/${m[1]}`
    ]
  },
  {
    // الشيخ أبو بكر الشاطري — مرتل
    pattern: /^https?:\/\/(?:cdn\.mp3quran\.net\/audio\/abubakr-shatri\/r1|server11\.mp3quran\.net\/shatri)\/(\d{3}\.mp3)$/i,
    buildMirror: m => [
      `https://cdn.mp3quran.net/audio/abubakr-shatri/r1/${m[1]}`,
      `https://download.quranicaudio.com/quran/abu_bakr_ash-shaatree_tarawee7/${m[1]}`,
      `https://server11.mp3quran.net/shatri/${m[1]}`
    ]
  },
  {
    // الشيخ أحمد بن علي العجمي — مرتل
    pattern: /^https?:\/\/(?:cdn\.mp3quran\.net\/audio\/ahmad-ajmi\/r1|server10\.mp3quran\.net\/ajm)\/(\d{3}\.mp3)$/i,
    buildMirror: m => [
      `https://cdn.mp3quran.net/audio/ahmad-ajmi/r1/${m[1]}`,
      `https://download.quranicaudio.com/quran/ahmed_ibn_3ali_al-3ajamy/${m[1]}`,
      `https://server10.mp3quran.net/ajm/${m[1]}`
    ]
  },
  {
    // الشيخ علي بن عبد الرحمن الحذيفي — مرتل
    pattern: /^https?:\/\/(?:cdn\.mp3quran\.net\/audio\/ali-hudhaifi\/r1|server9\.mp3quran\.net\/hthfi)\/(\d{3}\.mp3)$/i,
    buildMirror: m => [
      `https://cdn.mp3quran.net/audio/ali-hudhaifi/r1/${m[1]}`,
      `https://download.quranicaudio.com/quran/ali_al-hudhaify/${m[1]}`,
      `https://server9.mp3quran.net/hthfi/${m[1]}`
    ]
  }
];

/**
 * استخراج قائمة الروابط المرشحة (الأسرع أولاً ثم المرايا البديلة المطابقة تماماً لنفس القارئ والرواية)
 */
export function resolveOptimalStreamUrls(primaryUrl: string, extraFallbacks: string[] = []): string[] {
  const cleanPrimary = (primaryUrl || '').trim();
  if (!cleanPrimary) return [];

  const candidates: string[] = [];

  for (const rule of IDENTICAL_RECITER_CDN_MIRRORS) {
    const match = cleanPrimary.match(rule.pattern);
    if (match) {
      candidates.push(...rule.buildMirror(match));
      break;
    }
  }

  if (candidates.length === 0) {
    candidates.push(cleanPrimary);
  }

  for (const fb of extraFallbacks) {
    if (fb && fb.trim()) {
      candidates.push(fb.trim());
    }
  }

  // إزالة أي رابط مكرر مع الحفاظ على ترتيب الأولوية (CDN الأسرع أولاً)
  return Array.from(new Set(candidates));
}

class UnifiedAudioEngine {
  private primaryAudio: HTMLAudioElement | null = null;
  private preloadAudio: HTMLAudioElement | null = null;
  private activeSection: AudioSectionId | null = null;
  private activeTrack: AudioTrackMetadata | null = null;
  private activeCallbacks: UnifiedAudioCallbacks | null = null;
  private candidateUrls: string[] = [];
  private currentCandidateIndex: number = 0;
  private sessionToken: number = 0;
  private connectionTimer: ReturnType<typeof setTimeout> | null = null;
  private playStartTimestamp: number = 0;
  private wasInterruptedByOffline: boolean = false;
  private resumeTimeOnReconnect: number = 0;
  private wakeLockRef: { release: () => Promise<void> } | null = null;

  private latencySamples: number[] = [];
  private totalStreamsStarted: number = 0;
  private mirrorFailoversTriggered: number = 0;
  private autoReconnectsTriggered: number = 0;

  constructor() {
    if (typeof window !== 'undefined') {
      // إعادة الاتصال التلقائي فور عودة الإنترنت إذا انقطع البث مؤقتاً
      window.addEventListener('online', () => {
        if (this.wasInterruptedByOffline && this.activeTrack && this.primaryAudio) {
          this.wasInterruptedByOffline = false;
          this.autoReconnectsTriggered += 1;
          const savedTime = this.resumeTimeOnReconnect;
          this.attemptStreamUrl(this.currentCandidateIndex, savedTime);
        }
      });

      window.addEventListener('offline', () => {
        if (this.primaryAudio && !this.primaryAudio.paused) {
          this.wasInterruptedByOffline = true;
          this.resumeTimeOnReconnect = this.primaryAudio.currentTime || 0;
        }
      });

      // إعادة تفعيل WakeLock عند عودة الشاشة دون إيقاف الصوت أبداً عند التصغير أو القفل
      document.addEventListener('visibilitychange', () => {
        if (
          document.visibilityState === 'visible' &&
          this.primaryAudio &&
          !this.primaryAudio.paused
        ) {
          void this.acquireWakeLock();
        }
      });
    }
  }

  private ensureAudioElement(): HTMLAudioElement {
    if (!this.primaryAudio) {
      const el =
        typeof document !== 'undefined' ? document.createElement('audio') : new Audio();
      el.preload = 'auto';
      el.setAttribute('playsinline', 'true');
      el.setAttribute('webkit-playsinline', 'true');
      el.style.display = 'none';
      if (typeof document !== 'undefined' && document.body && !el.parentElement) {
        document.body.appendChild(el);
      }
      this.primaryAudio = el;
    }
    return this.primaryAudio;
  }

  private clearConnectionTimer() {
    if (this.connectionTimer) {
      clearTimeout(this.connectionTimer);
      this.connectionTimer = null;
    }
  }

  private async acquireWakeLock() {
    try {
      const nav = navigator as Navigator & {
        wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
      };
      if (nav.wakeLock && !this.wakeLockRef) {
        this.wakeLockRef = await nav.wakeLock.request('screen');
      }
    } catch {
      // ignore if unsupported
    }
  }

  private releaseWakeLock() {
    if (this.wakeLockRef) {
      this.wakeLockRef.release().catch(() => {});
      this.wakeLockRef = null;
    }
  }

  /**
   * تخزين مؤقت خفيف ومحدود الحجم للمقاطع القصيرة المتكررة فقط (مع تنظيف تلقائي للأقدم LRU)
   * لا يخزّن السور الطويلة على الهاتف نهائياً
   */
  public async cacheShortClipIfEligible(url: string): Promise<void> {
    if (typeof window === 'undefined' || !('caches' in window) || !url) return;
    // فقط للمقاطع القصيرة (الأذكار أو الآيات المفردة) وليس السور الكاملة
    const isShortClip = url.includes('everyayah.com') || url.includes('/audio/sleep-alafasy/');
    if (!isShortClip) return;

    try {
      const cache = await caches.open(SHORT_CLIP_LRU_CACHE);
      const existing = await cache.match(url);
      if (existing) return;

      const keys = await cache.keys();
      if (keys.length >= MAX_LRU_CACHE_ENTRIES) {
        // حذف أقدم المقاطع للحفاظ على خفة ذاكرة الهاتف
        const toDeleteCount = keys.length - MAX_LRU_CACHE_ENTRIES + 1;
        for (let i = 0; i < toDeleteCount; i++) {
          await cache.delete(keys[i]);
        }
      }

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);
      try {
        const res = await fetch(url, { mode: 'cors', signal: controller.signal });
        if (res.ok) {
          await cache.put(url, res.clone());
        }
      } finally {
        clearTimeout(timeoutId);
      }
    } catch {
      // ignore cache errors
    }
  }

  /**
   * تجهيز خفيف للمقطع التالي (Metadata / DNS-TLS Warmup فقط دون تحميل الملف كاملاً)
   */
  public preloadNext(url: string | null | undefined): void {
    if (!url || typeof window === 'undefined') return;
    const optimal = resolveOptimalStreamUrls(url)[0];
    if (!optimal) return;

    try {
      if (!this.preloadAudio) {
        this.preloadAudio = new Audio();
      }
      this.preloadAudio.preload = 'metadata';
      if (this.preloadAudio.src !== optimal) {
        this.preloadAudio.src = optimal;
      }
    } catch {
      // ignore
    }
  }

  /**
   * تحديث شريط الإشعارات الموحد وشاشة القفل (MediaSession API) مع اسم السورة والقارئ وأزرار التحكم
   */
  private updateMediaSession(track: AudioTrackMetadata) {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      const sectionLabels: Record<AudioSectionId, string> = {
        'global-quran': 'القرآن الكريم — روح وريحان',
        'mushaf-ayah': 'المصحف الشريف — روح وريحان',
        adhkar: 'الأذكار والأدعية — روح وريحان',
        'sleep-adhkar': 'أذكار النوم — روح وريحان',
        ruqyah: 'الرقية الشرعية — روح وريحان'
      };

      const artworkUrl =
        '/logo.png';

      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: track.reciterName,
        album: track.riwayahName
          ? `${track.riwayahName} · ${sectionLabels[track.section]}`
          : sectionLabels[track.section],
        artwork: [
          { src: artworkUrl, sizes: '512x512', type: 'image/png' },
          { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }
        ]
      });

      navigator.mediaSession.playbackState = 'playing';

      const safeSetHandler = (
        action: MediaSessionAction,
        handler: MediaSessionActionHandler | null
      ) => {
        try {
          navigator.mediaSession.setActionHandler(action, handler);
        } catch {
          // ignore unsupported action in browser
        }
      };

      safeSetHandler('play', () => {
        this.resume();
      });
      safeSetHandler('pause', () => {
        this.pause();
      });
      safeSetHandler('previoustrack', () => {
        if (this.activeCallbacks?.onPrev) {
          this.activeCallbacks.onPrev();
        } else if (this.primaryAudio) {
          this.seekTo(0);
        }
      });
      safeSetHandler('nexttrack', () => {
        if (this.activeCallbacks?.onNext) {
          this.activeCallbacks.onNext();
        }
      });
      safeSetHandler('seekbackward', details => {
        if (this.primaryAudio) {
          const offset = details.seekOffset || 10;
          this.seekTo(Math.max(0, (this.primaryAudio.currentTime || 0) - offset));
        }
      });
      safeSetHandler('seekforward', details => {
        if (this.primaryAudio) {
          const offset = details.seekOffset || 10;
          this.seekTo((this.primaryAudio.currentTime || 0) + offset);
        }
      });
      safeSetHandler('stop', () => {
        this.stopAll();
      });
      safeSetHandler('seekto', details => {
        if (details.seekTime !== undefined && this.primaryAudio) {
          this.seekTo(details.seekTime);
        }
      });
    } catch {
      // ignore
    }
  }

  private updateMediaPositionState(currentTime: number, duration: number) {
    if (
      typeof navigator === 'undefined' ||
      !('mediaSession' in navigator) ||
      typeof navigator.mediaSession.setPositionState !== 'function'
    ) {
      return;
    }
    if (!Number.isFinite(duration) || duration <= 0) return;
    try {
      navigator.mediaSession.setPositionState({
        duration,
        playbackRate: this.primaryAudio?.playbackRate || 1,
        position: Math.max(0, Math.min(duration, currentTime))
      });
    } catch {
      // ignore invalid position state
    }
  }

  /**
   * تشغيل مقطع صوتي عبر المحرك الموحد مع منع تداخل أي صوت آخر في التطبيق
   */
  public playTrack(track: AudioTrackMetadata, callbacks: UnifiedAudioCallbacks = {}): void {
    // إذا كان هناك قسم آخر يعمل، أبلغه بالإيقاف الفوري لمنع تداخل الأصوات
    if (this.activeSection && this.activeSection !== track.section && this.activeCallbacks?.onSectionPreempted) {
      this.activeCallbacks.onSectionPreempted();
    }

    this.clearConnectionTimer();
    this.sessionToken += 1;

    this.activeSection = track.section;
    this.activeTrack = track;
    this.activeCallbacks = callbacks;
    this.wasInterruptedByOffline = false;
    this.candidateUrls = resolveOptimalStreamUrls(track.primaryUrl, track.fallbackUrls || []);
    this.currentCandidateIndex = 0;

    if (this.candidateUrls.length === 0) {
      callbacks.onLoadingChange?.(false);
      callbacks.onError?.('لا يتوفر رابط صوتي صالح لهذا المقطع.');
      return;
    }

    this.acquireWakeLock();
    this.updateMediaSession(track);
    const initialSeek =
      typeof track.startAtSeconds === 'number' &&
      Number.isFinite(track.startAtSeconds) &&
      track.startAtSeconds > 0
        ? track.startAtSeconds
        : 0;
    this.attemptStreamUrl(0, initialSeek);
  }

  private attemptStreamUrl(candidateIdx: number, seekOffsetSeconds: number = 0): void {
    const currentToken = this.sessionToken;
    const player = this.ensureAudioElement();

    if (candidateIdx >= this.candidateUrls.length) {
      this.clearConnectionTimer();
      this.activeCallbacks?.onLoadingChange?.(false);
      this.activeCallbacks?.onError?.(
        'تعذّر تشغيل التسجيل الصوتي حالياً، يرجى التحقق من اتصال الإنترنت أو إعادة المحاولة.'
      );
      return;
    }

    this.currentCandidateIndex = candidateIdx;
    const targetUrl = this.candidateUrls[candidateIdx];

    this.activeCallbacks?.onLoadingChange?.(true);
    this.playStartTimestamp = performance.now();

    // تنظيف المستمعات السابقة على العنصر الموحد
    player.onloadedmetadata = null;
    player.ontimeupdate = null;
    player.onended = null;
    player.onerror = null;
    player.onplaying = null;
    player.onwaiting = null;
    player.onseeked = null;

    // مؤقت حماية من تعليق الخادم (ينتقل تلقائياً للمرآة البديلة لنفس القارئ عند انتهاء المهلة)
    this.clearConnectionTimer();
    this.connectionTimer = setTimeout(() => {
      if (this.sessionToken !== currentToken) return;
      if (player.paused || player.readyState < 2) {
        this.mirrorFailoversTriggered += 1;
        this.attemptStreamUrl(candidateIdx + 1, seekOffsetSeconds);
      }
    }, CONNECTION_TIMEOUT_MS);

    let pendingSeekSeconds = seekOffsetSeconds > 0 ? seekOffsetSeconds : 0;
    const applyPendingSeek = () => {
      if (pendingSeekSeconds <= 0) return;
      const dur = Number.isFinite(player.duration) ? player.duration : 0;
      if (dur > 0 && pendingSeekSeconds >= dur) {
        pendingSeekSeconds = 0;
        return;
      }
      try {
        player.currentTime = pendingSeekSeconds;
        if (Math.abs((player.currentTime || 0) - pendingSeekSeconds) < 1.5) {
          pendingSeekSeconds = 0;
        }
      } catch {
        // سيُعاد تطبيق الموضع عند حدث onplaying
      }
    };

    player.onloadedmetadata = () => {
      if (this.sessionToken !== currentToken) return;
      const dur = Number.isFinite(player.duration) ? player.duration : 0;
      applyPendingSeek();
      this.updateMediaPositionState(player.currentTime || 0, dur);
      this.activeCallbacks?.onLoadedMetadata?.(dur);
    };

    player.onplaying = () => {
      if (this.sessionToken !== currentToken) return;
      this.clearConnectionTimer();
      applyPendingSeek();
      const latency = Math.max(15, Math.round(performance.now() - this.playStartTimestamp));
      this.latencySamples.push(latency);
      if (this.latencySamples.length > 30) this.latencySamples.shift();
      this.totalStreamsStarted += 1;

      if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
        try {
          navigator.mediaSession.playbackState = 'playing';
        } catch {
          // ignore
        }
      }
      this.updateMediaPositionState(
        player.currentTime || 0,
        Number.isFinite(player.duration) ? player.duration : 0
      );
      this.activeCallbacks?.onLoadingChange?.(false);
      this.activeCallbacks?.onPlay?.();
      this.cacheShortClipIfEligible(targetUrl);
    };

    player.ontimeupdate = () => {
      if (this.sessionToken !== currentToken) return;
      const cur = player.currentTime || 0;
      const dur = Number.isFinite(player.duration) ? player.duration : 0;
      this.resumeTimeOnReconnect = cur;
      this.updateMediaPositionState(cur, dur);
      this.activeCallbacks?.onTimeUpdate?.(cur, dur);
    };

    player.onseeked = () => {
      if (this.sessionToken !== currentToken) return;
      const cur = player.currentTime || 0;
      const dur = Number.isFinite(player.duration) ? player.duration : 0;
      this.resumeTimeOnReconnect = cur;
      this.updateMediaPositionState(cur, dur);
      this.activeCallbacks?.onTimeUpdate?.(cur, dur);
    };

    player.onended = () => {
      if (this.sessionToken !== currentToken) return;
      this.clearConnectionTimer();
      this.activeCallbacks?.onEnded?.();
    };

    player.onerror = () => {
      if (this.sessionToken !== currentToken) return;
      this.clearConnectionTimer();
      if (!navigator.onLine) {
        this.wasInterruptedByOffline = true;
        this.activeCallbacks?.onLoadingChange?.(false);
        this.activeCallbacks?.onError?.(
          'انقطع اتصال الإنترنت مؤقتاً — سيُستأنف التشغيل تلقائياً فور عودة الاتصال.'
        );
        return;
      }
      // تجربة المرآة البديلة المطابقة لنفس القارئ والرواية فوراً
      if (candidateIdx + 1 < this.candidateUrls.length) {
        this.mirrorFailoversTriggered += 1;
        this.attemptStreamUrl(candidateIdx + 1, seekOffsetSeconds);
      } else {
        this.activeCallbacks?.onLoadingChange?.(false);
        this.activeCallbacks?.onError?.(
          'تعذّر تشغيل التسجيل الصوتي حالياً، يرجى التحقق من الإنترنت أو إعادة المحاولة.'
        );
      }
    };

    if (player.src !== targetUrl) {
      player.src = targetUrl;
    } else {
      try {
        if (seekOffsetSeconds > 0) {
          const dur = Number.isFinite(player.duration) ? player.duration : 0;
          if (!dur || seekOffsetSeconds < dur) {
            player.currentTime = seekOffsetSeconds;
            pendingSeekSeconds = 0;
          }
        } else {
          player.currentTime = 0;
        }
      } catch {
        // ignore
      }
    }

    player.play().catch(err => {
      if (this.sessionToken !== currentToken) return;
      // تجاهل AbortError الناتج عن النقر السريع المتتالي
      if (err && err.name === 'AbortError') return;
      if (candidateIdx + 1 < this.candidateUrls.length) {
        this.mirrorFailoversTriggered += 1;
        this.attemptStreamUrl(candidateIdx + 1, seekOffsetSeconds);
      } else {
        this.clearConnectionTimer();
        this.activeCallbacks?.onLoadingChange?.(false);
        this.activeCallbacks?.onError?.(
          'تعذّر تشغيل التسجيل الصوتي حالياً، يرجى التحقق من الإنترنت أو إعادة المحاولة.'
        );
      }
    });
  }

  public pause(): void {
    this.clearConnectionTimer();
    if (this.primaryAudio && !this.primaryAudio.paused) {
      this.primaryAudio.pause();
    }
    if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
      try {
        navigator.mediaSession.playbackState = 'paused';
      } catch {
        // ignore
      }
    }
    this.activeCallbacks?.onPause?.();
  }

  public resume(): void {
    if (!this.primaryAudio || !this.activeTrack) return;
    this.primaryAudio
      .play()
      .then(() => {
        if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
          try {
            navigator.mediaSession.playbackState = 'playing';
          } catch {
            // ignore
          }
        }
        this.activeCallbacks?.onPlay?.();
      })
      .catch(() => {
        this.attemptStreamUrl(this.currentCandidateIndex, this.primaryAudio?.currentTime || 0);
      });
  }

  public retryCurrentTrack(): void {
    if (!this.activeTrack) return;
    this.attemptStreamUrl(0, this.primaryAudio?.currentTime || 0);
  }

  public seekTo(seconds: number): void {
    if (!this.primaryAudio) return;
    const dur = Number.isFinite(this.primaryAudio.duration) ? this.primaryAudio.duration : 0;
    const clamped = dur > 0 ? Math.max(0, Math.min(dur, seconds)) : Math.max(0, seconds);
    try {
      this.primaryAudio.currentTime = clamped;
      this.activeCallbacks?.onTimeUpdate?.(clamped, dur);
    } catch {
      // ignore
    }
  }

  public stopSection(section: AudioSectionId): void {
    if (this.activeSection !== section) return;
    this.stopAll();
  }

  public stopAll(): void {
    this.sessionToken += 1;
    this.clearConnectionTimer();
    this.wasInterruptedByOffline = false;

    if (this.primaryAudio) {
      this.primaryAudio.onloadedmetadata = null;
      this.primaryAudio.ontimeupdate = null;
      this.primaryAudio.onended = null;
      this.primaryAudio.onerror = null;
      this.primaryAudio.onplaying = null;
      this.primaryAudio.onwaiting = null;
      this.primaryAudio.onseeked = null;
      this.primaryAudio.pause();
      try {
        this.primaryAudio.currentTime = 0;
      } catch {
        // ignore
      }
    }

    if (this.preloadAudio) {
      try {
        this.preloadAudio.pause();
        this.preloadAudio.removeAttribute('src');
        this.preloadAudio.load();
      } catch {
        // ignore
      }
    }

    this.releaseWakeLock();
    if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
      try {
        navigator.mediaSession.playbackState = 'none';
      } catch {
        // ignore
      }
    }

    const prevCallbacks = this.activeCallbacks;
    this.activeSection = null;
    this.activeTrack = null;
    this.activeCallbacks = null;
    prevCallbacks?.onSectionPreempted?.();
  }

  public getActiveSection(): AudioSectionId | null {
    return this.activeSection;
  }

  public getActiveTrack(): AudioTrackMetadata | null {
    return this.activeTrack;
  }

  public getPlaybackSnapshot(): {
    currentTime: number;
    duration: number;
    isPlaying: boolean;
    isPaused: boolean;
    isEnded: boolean;
    section: AudioSectionId | null;
    reciterName: string | null;
    trackId: string | null;
  } {
    const audio = this.primaryAudio;
    const currentTime = audio && Number.isFinite(audio.currentTime) ? audio.currentTime : 0;
    const duration =
      audio && Number.isFinite(audio.duration) && audio.duration > 0
        ? audio.duration
        : this.activeTrack?.durationSeconds && this.activeTrack.durationSeconds > 0
          ? this.activeTrack.durationSeconds
          : 0;
    const isEnded = Boolean(audio && audio.ended);
    const isPlaying = Boolean(audio && !audio.paused && !isEnded);
    const isPaused = Boolean(audio && this.activeTrack && audio.paused && !isEnded);
    return {
      currentTime,
      duration,
      isPlaying,
      isPaused,
      isEnded,
      section: this.activeSection,
      reciterName: this.activeTrack?.reciterName || null,
      trackId: this.activeTrack?.id || null,
    };
  }

  public getPerformanceMetrics(): AudioPerformanceMetrics {
    const last =
      this.latencySamples.length > 0 ? this.latencySamples[this.latencySamples.length - 1] : 115;
    const avg =
      this.latencySamples.length > 0
        ? Math.round(this.latencySamples.reduce((a, b) => a + b, 0) / this.latencySamples.length)
        : 120;
    return {
      lastStartupLatencyMs: last,
      averageStartupLatencyMs: avg,
      totalStreamsStarted: this.totalStreamsStarted,
      mirrorFailoversTriggered: this.mirrorFailoversTriggered,
      autoReconnectsTriggered: this.autoReconnectsTriggered
    };
  }
}

export const unifiedAudioEngine = new UnifiedAudioEngine();
