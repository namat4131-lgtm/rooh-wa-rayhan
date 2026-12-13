import React, { useRef, useState, useEffect } from 'react';
import {
  Play,
  Pause,
  SkipForward,
  SkipBack,
  User,
  Repeat,
  WifiOff,
  AlertCircle,
  X,
  Moon,
  Timer,
  CheckCircle2,
  RotateCcw,
  ChevronDown,
  BookCheck,
} from 'lucide-react';
import { Reciter, PageMeta } from '../types/quran';
import { SURAHS_LIST } from '../data/surahs-list';
import { PAGES_META } from '../data/pages-meta';
import { toArabicDigits } from '../utils/arabicNumbers';
import { addListeningHistoryItem } from '../repositories/listeningHistoryRepository';
import {
  saveAudioResumeState,
  getSavedTrackPosition,
  getLastAudioResumeState,
  clearTrackPosition,
  formatAudioTimestamp,
} from '../repositories/audioResumeRepository';

interface AudioBarProps {
  currentPage: number;
  onPageChange: (newPage: number) => void;
  pageMeta: PageMeta | undefined;
  isOnline: boolean;
  selectedReciter: Reciter;
  onOpenRecitersModal: () => void;
  isPlaying: boolean;
  setIsPlaying: (playing: boolean) => void;
  isOpen: boolean;
  onClose: () => void;
}

export type SleepTimerPreset = 10 | 15 | 30 | 45 | 60;
export type SleepTimerMode = 'minutes' | 'end_of_surah' | null;

/**
 * حساب آخر صفحة تمتد إليها السورة في مصحف المدينة (1..604)
 */
function getSurahEndPage(surahNumber: number): number {
  const nextSurah = SURAHS_LIST.find((s) => s.number === surahNumber + 1);
  if (!nextSurah) return 604;
  const nextPageMeta = PAGES_META[nextSurah.startPage - 1];
  // إذا كانت السورة التالية تبدأ من أول الصفحة، فإن السورة الحالية تنتهي في الصفحة السابقة لها
  if (
    nextPageMeta &&
    nextPageMeta.surahNumber === nextSurah.number &&
    nextPageMeta.firstAyah === 1
  ) {
    return Math.max(1, nextSurah.startPage - 1);
  }
  return nextSurah.startPage;
}

export const AudioBar: React.FC<AudioBarProps> = ({
  currentPage,
  onPageChange,
  pageMeta,
  isOnline,
  selectedReciter,
  onOpenRecitersModal,
  isPlaying,
  setIsPlaying,
  isOpen,
  onClose,
}) => {
  const audioUrl = selectedReciter.getPageAudioUrl(currentPage, pageMeta?.surahNumber || 1);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(() => {
    const saved = getSavedTrackPosition(selectedReciter.id, audioUrl);
    return saved?.currentTime || 0;
  });
  const [duration, setDuration] = useState<number>(() => {
    const saved = getSavedTrackPosition(selectedReciter.id, audioUrl);
    return saved?.duration || 0;
  });
  const [resumedFromSeconds, setResumedFromSeconds] = useState<number | null>(() => {
    const saved = getSavedTrackPosition(selectedReciter.id, audioUrl);
    return saved && saved.currentTime >= 1 ? saved.currentTime : null;
  });
  const [isLooping, setIsLooping] = useState<boolean>(false);
  const [autoAdvancePages, setAutoAdvancePages] = useState<boolean>(() => {
    return localStorage.getItem('rwr_auto_play_next_page_v1') !== 'false';
  });
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(() => {
    const last = getLastAudioResumeState();
    return last?.playbackSpeed && [1, 1.25, 1.5].includes(last.playbackSpeed) ? last.playbackSpeed : 1;
  });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // مراجع استئناف التلاوة من الثانية الدقيقة وحفظ الموضع دون إغراق التخزين المحلي
  const pendingSeekTimeRef = useRef<number | null>(
    (() => {
      const saved = getSavedTrackPosition(selectedReciter.id, audioUrl);
      return saved && saved.currentTime >= 0.5 ? saved.currentTime : null;
    })()
  );
  const lastSavedWallTimeRef = useRef<number>(0);

  // حالة مؤقت الإيقاف التلقائي قبل النوم (Sleep Timer: دقائق محددة أو عند انتهاء السورة الحالية)
  const [sleepTimerMode, setSleepTimerMode] = useState<SleepTimerMode>(null);
  const [sleepTimerPreset, setSleepTimerPreset] = useState<number | null>(null);
  const [sleepRemainingSeconds, setSleepRemainingSeconds] = useState<number | null>(null);
  const [sleepTargetSurah, setSleepTargetSurah] = useState<{
    number: number;
    name: string;
    endPage: number;
  } | null>(null);
  const [customSleepMinutesInput, setCustomSleepMinutesInput] = useState<string>('');
  const [isSleepTimerMenuOpen, setIsSleepTimerMenuOpen] = useState<boolean>(false);
  const [sleepTimerCompletedNotice, setSleepTimerCompletedNotice] = useState<string | null>(null);

  // حفظ الموضع الزمني الدقيق للتلاوة الحالية
  const persistCurrentPosition = (force: boolean = false, explicitTime?: number) => {
    const audio = audioRef.current;
    const rawTime =
      typeof explicitTime === 'number'
        ? explicitTime
        : pendingSeekTimeRef.current !== null
        ? pendingSeekTimeRef.current
        : audio?.currentTime ?? currentTime;

    if (!Number.isFinite(rawTime) || rawTime < 0.5) return;

    const now = Date.now();
    if (!force && now - lastSavedWallTimeRef.current < 1000) return;
    lastSavedWallTimeRef.current = now;

    const resolvedDuration =
      audio && Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : duration;

    saveAudioResumeState({
      reciterId: selectedReciter.id,
      reciterName: selectedReciter.name,
      pageNumber: currentPage,
      surahNumber: pageMeta?.surahNumber || 1,
      surahName: pageMeta?.surahName || 'سورة الفاتحة',
      audioUrl,
      currentTime: rawTime,
      duration: resolvedDuration,
      playbackSpeed,
    });
  };

  const persistCurrentPositionRef = useRef(persistCurrentPosition);
  persistCurrentPositionRef.current = persistCurrentPosition;

  // تطبيق القفز إلى الثانية المحفوظة بأمان فور جاهزية بيانات المقطع الصوتي
  const applyPendingSeek = () => {
    const audio = audioRef.current;
    const targetTime = pendingSeekTimeRef.current;
    if (!audio || targetTime === null || audio.readyState < 1) return;

    const audioDur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
    const safeTarget =
      audioDur > 0 ? Math.min(targetTime, Math.max(0, audioDur - 0.5)) : targetTime;

    try {
      audio.currentTime = safeTarget;
      setCurrentTime(safeTarget);
    } catch {}
    pendingSeekTimeRef.current = null;
  };

  // حفظ فوري عند إغلاق التطبيق أو تبديل التبويب أو تحديث الصفحة لضمان عدم ضياع الثانية الحالية
  useEffect(() => {
    const handleImmediatePersist = () => {
      persistCurrentPositionRef.current(true);
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        persistCurrentPositionRef.current(true);
      }
    };
    window.addEventListener('pagehide', handleImmediatePersist);
    window.addEventListener('beforeunload', handleImmediatePersist);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      persistCurrentPositionRef.current(true);
      window.removeEventListener('pagehide', handleImmediatePersist);
      window.removeEventListener('beforeunload', handleImmediatePersist);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  // مزامنة إعداد التلاوة التلقائية للصفحة التالية وإيقاف صوت الصفحة عند بدء تلاوة آية منفردة
  useEffect(() => {
    const syncAutoAdvance = () => {
      setAutoAdvancePages(localStorage.getItem('rwr_auto_play_next_page_v1') !== 'false');
    };
    const onAyahAudioStarted = () => {
      if (audioRef.current && !audioRef.current.paused) {
        audioRef.current.pause();
      }
      setIsPlaying(false);
    };
    window.addEventListener('rwr-auto-play-next-page-changed', syncAutoAdvance);
    window.addEventListener('storage', syncAutoAdvance);
    window.addEventListener('rwr-ayah-audio-started', onAyahAudioStarted);
    return () => {
      window.removeEventListener('rwr-auto-play-next-page-changed', syncAutoAdvance);
      window.removeEventListener('storage', syncAutoAdvance);
      window.removeEventListener('rwr-ayah-audio-started', onAyahAudioStarted);
    };
  }, [setIsPlaying]);

  const handleToggleAutoAdvance = () => {
    const nextVal = !autoAdvancePages;
    setAutoAdvancePages(nextVal);
    localStorage.setItem('rwr_auto_play_next_page_v1', String(nextVal));
    window.dispatchEvent(new CustomEvent('rwr-auto-play-next-page-changed'));
  };

  // تفعيل أو تغيير مؤقت الإيقاف التلقائي بعدد معين من الدقائق
  const handleStartSleepTimer = (minutes: number) => {
    const cleanMinutes = Math.max(1, Math.min(240, Math.round(minutes)));
    if (audioRef.current) {
      audioRef.current.volume = 1;
    }
    setSleepTimerMode('minutes');
    setSleepTimerPreset(cleanMinutes);
    setSleepRemainingSeconds(cleanMinutes * 60);
    setSleepTargetSurah(null);
    setSleepTimerCompletedNotice(null);
    setIsSleepTimerMenuOpen(false);
  };

  // تفعيل مؤقت النوم عند انتهاء السورة الحالية
  const handleStartEndOfSurahTimer = () => {
    if (audioRef.current) {
      audioRef.current.volume = 1;
    }
    const activeSurahNum = pageMeta?.surahNumber || 1;
    const activeSurahName = pageMeta?.surahName || 'الفاتحة';
    const endPage = Math.max(currentPage, getSurahEndPage(activeSurahNum));
    setSleepTimerMode('end_of_surah');
    setSleepTimerPreset(null);
    setSleepRemainingSeconds(null);
    setSleepTargetSurah({
      number: activeSurahNum,
      name: activeSurahName,
      endPage,
    });
    setSleepTimerCompletedNotice(null);
    setIsSleepTimerMenuOpen(false);
  };

  // تطبيق عدد دقائق مخصص يدخله المستخدم
  const handleApplyCustomSleepMinutes = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const normalized = customSleepMinutesInput
      .trim()
      .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
    const parsed = parseInt(normalized, 10);
    if (!Number.isFinite(parsed) || parsed < 1) return;
    handleStartSleepTimer(Math.min(180, parsed));
    setCustomSleepMinutesInput('');
  };

  // إلغاء مؤقت النوم يدوياً
  const handleCancelSleepTimer = () => {
    if (audioRef.current) {
      audioRef.current.volume = 1;
    }
    setSleepTimerMode(null);
    setSleepTimerPreset(null);
    setSleepRemainingSeconds(null);
    setSleepTargetSurah(null);
    setIsSleepTimerMenuOpen(false);
  };

  // العد التنازلي لمؤقت الإيقاف التلقائي بالدقائق مع خفض تدريجي لطيف للصوت في آخر 4 ثوانٍ قبل الإيقاف
  useEffect(() => {
    if (sleepTimerMode !== 'minutes' || sleepRemainingSeconds === null) return;

    if (sleepRemainingSeconds <= 0) {
      persistCurrentPositionRef.current(true);
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.volume = 1;
      }
      setIsPlaying(false);
      setIsLooping(false);
      setSleepTimerMode(null);
      setSleepTimerPreset(null);
      setSleepRemainingSeconds(null);
      setSleepTargetSurah(null);
      setSleepTimerCompletedNotice(
        'انتهى مؤقت النوم وتم إيقاف التلاوة تلقائياً — تقبل الله طاعتكم.'
      );
      window.dispatchEvent(new CustomEvent('rwr-sleep-timer-expired'));
      return;
    }

    // خفض تدريجي هادئ للصوت في الثواني الأخيرة لعدم إزعاج النائم
    if (audioRef.current && sleepRemainingSeconds <= 4) {
      audioRef.current.volume = Math.max(0.15, sleepRemainingSeconds * 0.22);
    }

    const timerId = window.setInterval(() => {
      setSleepRemainingSeconds((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);

    return () => window.clearInterval(timerId);
  }, [sleepTimerMode, sleepRemainingSeconds, setIsPlaying]);

  // تحديث مصدر الصوت واسترجاع الموضع الزمني الدقيق المحفوظ لكل قارئ ومقطع
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    setErrorMessage(null);

    const saved = getSavedTrackPosition(selectedReciter.id, audioUrl);
    const resumeAt = saved && saved.currentTime >= 0.5 ? saved.currentTime : 0;
    const isSameLoadedSource = audio.src === audioUrl;

    if (!isSameLoadedSource) {
      pendingSeekTimeRef.current = resumeAt > 0 ? resumeAt : null;
      setCurrentTime(resumeAt);
      setDuration(saved?.duration && saved.duration > 0 ? saved.duration : 0);
      setResumedFromSeconds(resumeAt >= 1 ? resumeAt : null);
      audio.src = audioUrl;
      audio.load();
    } else if (pendingSeekTimeRef.current !== null) {
      applyPendingSeek();
    }

    if (isPlaying) {
      setIsLoading(true);
      audio.playbackRate = playbackSpeed;
      if (audio.readyState >= 1 && pendingSeekTimeRef.current !== null) {
        applyPendingSeek();
      }
      audio
        .play()
        .then(() => {
          setIsLoading(false);
          setErrorMessage(null);
          if (pendingSeekTimeRef.current !== null && audio.readyState >= 1) {
            applyPendingSeek();
          }
          addListeningHistoryItem({
            reciterId: selectedReciter.id,
            reciterName: selectedReciter.name,
            surahNumber: pageMeta?.surahNumber || 1,
            surahName: pageMeta?.surahName || 'سورة الفاتحة',
            pageNumber: currentPage,
          });
        })
        .catch(() => {
          setIsLoading(false);
          setIsPlaying(false);
          if (!isOnline) {
            setErrorMessage('الاستماع الصوتي يتطلب شبكة إنترنت، تصفح وقراءة المصحف يعملان بدون نت.');
          }
        });
    }

    return () => {
      // حفظ الموضع الدقيق للمقطع الحالي قبل الانتقال لمقطع أو قارئ آخر
      if (pendingSeekTimeRef.current === null && audio.currentTime >= 0.5) {
        persistCurrentPositionRef.current(true, audio.currentTime);
      }
    };
  }, [currentPage, selectedReciter.id, audioUrl]);

  // مزامنة التشغيل والإيقاف عند التغيير من خارج المشغل (مثل زر الاستماع في الشريط السفلي للمصحف)
  useEffect(() => {
    if (!audioRef.current) return;
    if (!isPlaying && !audioRef.current.paused) {
      persistCurrentPositionRef.current(true, audioRef.current.currentTime);
      audioRef.current.pause();
    } else if (isPlaying && audioRef.current.paused && isOnline) {
      setSleepTimerCompletedNotice(null);
      if (audioRef.current.readyState >= 1 && pendingSeekTimeRef.current !== null) {
        applyPendingSeek();
      }
      audioRef.current.play().catch(() => {
        setIsPlaying(false);
      });
    }
  }, [isPlaying, isOnline]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackSpeed;
    }
  }, [playbackSpeed]);

  const togglePlay = async () => {
    if (!audioRef.current) return;

    if (!isOnline) {
      setErrorMessage('الاستماع الصوتي يتطلب شبكة إنترنت، تصفح وقراءة المصحف يعملان بدون نت.');
      return;
    }

    if (isPlaying) {
      persistCurrentPosition(true, audioRef.current.currentTime);
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      setErrorMessage(null);
      setSleepTimerCompletedNotice(null);
      audioRef.current.volume = 1;
      audioRef.current.playbackRate = playbackSpeed;
      if (audioRef.current.readyState >= 1 && pendingSeekTimeRef.current !== null) {
        applyPendingSeek();
      }
      setIsLoading(true);
      try {
        await audioRef.current.play();
        if (audioRef.current.readyState >= 1 && pendingSeekTimeRef.current !== null) {
          applyPendingSeek();
        }
        setIsPlaying(true);
        setIsLoading(false);
        addListeningHistoryItem({
          reciterId: selectedReciter.id,
          reciterName: selectedReciter.name,
          surahNumber: pageMeta?.surahNumber || 1,
          surahName: pageMeta?.surahName || 'سورة الفاتحة',
          pageNumber: currentPage,
        });
      } catch {
        setIsLoading(false);
        setIsPlaying(false);
        setErrorMessage('تعذر الاتصال بملف التلاوة. تأكد من اتصال الإنترنت.');
      }
    }
  };

  // عند انتهاء تلاوة الصفحة أو السورة الحالية تلقائياً
  const handleAudioEnded = () => {
    // التحقق من مؤقت النوم المضبوط على "عند انتهاء السورة الحالية"
    if (sleepTimerMode === 'end_of_surah') {
      const targetSurahNum = sleepTargetSurah?.number ?? (pageMeta?.surahNumber || 1);
      const targetSurahName = sleepTargetSurah?.name ?? (pageMeta?.surahName || 'الفاتحة');
      const targetEndPage = sleepTargetSurah?.endPage ?? getSurahEndPage(targetSurahNum);
      const nextPageMeta = currentPage < 604 ? PAGES_META[currentPage] : undefined;

      const isSurahFinished =
        selectedReciter.type === 'surah' ||
        currentPage >= targetEndPage ||
        !nextPageMeta ||
        nextPageMeta.surahNumber !== targetSurahNum;

      if (isSurahFinished) {
        clearTrackPosition(selectedReciter.id, audioUrl);
        setResumedFromSeconds(null);
        setCurrentTime(0);
        if (audioRef.current) {
          audioRef.current.pause();
          audioRef.current.volume = 1;
        }
        setIsPlaying(false);
        setIsLooping(false);
        setSleepTimerMode(null);
        setSleepTimerPreset(null);
        setSleepRemainingSeconds(null);
        setSleepTargetSurah(null);
        setSleepTimerCompletedNotice(
          `اكتملت تلاوة سورة ${targetSurahName} وتم إيقاف التلاوة تلقائياً — تقبل الله طاعتكم.`
        );
        window.dispatchEvent(new CustomEvent('rwr-sleep-timer-expired'));
        return;
      }

      // إذا كان القارئ يتلو بالصفحات ولم تنتهِ السورة بعد، ننتقل تلقائياً للصفحة التالية حتى تكتمل السورة
      clearTrackPosition(selectedReciter.id, audioUrl);
      setResumedFromSeconds(null);
      setCurrentTime(0);
      if (currentPage < 604) {
        setIsPlaying(true);
        onPageChange(currentPage + 1);
      } else {
        setIsPlaying(false);
      }
      return;
    }

    if (isLooping) {
      if (audioRef.current) {
        audioRef.current.currentTime = 0;
        audioRef.current.play().catch(() => setIsPlaying(false));
      }
      return;
    }

    // مسح الموضع المحفوظ للمقطع المكتمل ليبدأ من بدايته عند إعادة تشغيله لاحقاً
    clearTrackPosition(selectedReciter.id, audioUrl);
    setResumedFromSeconds(null);
    setCurrentTime(0);

    // التلاوة التلقائية للصفحة التالية بمجرد انتهاء الصفحة الحالية عند تفعيل الخيار
    if (autoAdvancePages && currentPage < 604) {
      setIsPlaying(true);
      onPageChange(currentPage + 1);
    } else {
      setIsPlaying(false);
    }
  };

  // إعادة التشغيل من بداية المقطع ومسح الموضع المحفوظ
  const handleRestartFromBeginning = () => {
    pendingSeekTimeRef.current = null;
    setResumedFromSeconds(null);
    setCurrentTime(0);
    clearTrackPosition(selectedReciter.id, audioUrl);
    if (audioRef.current) {
      try {
        audioRef.current.currentTime = 0;
      } catch {}
    }
  };

  // الانتقال اليدوي للصفحة التالية
  const handleNextPage = () => {
    if (currentPage < 604) {
      onPageChange(currentPage + 1);
    } else {
      setIsPlaying(false);
    }
  };

  const handlePrevPage = () => {
    if (currentPage > 1) {
      onPageChange(currentPage - 1);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    pendingSeekTimeRef.current = null;
    setResumedFromSeconds(null);
    setCurrentTime(val);
    if (audioRef.current) {
      audioRef.current.currentTime = val;
    }
    if (val < 0.5) {
      clearTrackPosition(selectedReciter.id, audioUrl);
    } else {
      persistCurrentPosition(true, val);
    }
  };

  const cycleSpeed = () => {
    const speeds = [1, 1.25, 1.5];
    const nextIdx = (speeds.indexOf(playbackSpeed) + 1) % speeds.length;
    setPlaybackSpeed(speeds[nextIdx]);
  };

  const formatTime = (seconds: number): string => formatAudioTimestamp(seconds);

  // تنسيق العد التنازلي لمؤقت النوم بالأرقام العربية
  const formatSleepCountdown = (seconds: number): string => {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${toArabicDigits(m)}:${toArabicDigits(s.toString().padStart(2, '0'))}`;
  };

  // تكامل Web Media Session API لشاشات القفل ومراكز التحكم
  useEffect(() => {
    if (typeof window === 'undefined' || !('mediaSession' in navigator)) {
      return;
    }

    const surahTitle = pageMeta?.surahName ? `سورة ${pageMeta.surahName}` : 'القرآن الكريم';
    const pageText = `صفحة ${currentPage} • ${selectedReciter.name}`;

    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: surahTitle,
        artist: `الشيخ ${selectedReciter.name}`,
        album: `مصحف روح وريحان • ${pageText}`,
        artwork: [
          { src: '/icon.svg', sizes: '96x96', type: 'image/svg+xml' },
          { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
        ],
      });
    } catch {}

    const safeSetAction = (action: MediaSessionAction, handler: MediaSessionActionHandler | null) => {
      try {
        navigator.mediaSession.setActionHandler(action, handler);
      } catch {}
    };

    safeSetAction('play', () => {
      if (audioRef.current && isOnline) {
        audioRef.current
          .play()
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false));
      }
    });

    safeSetAction('pause', () => {
      if (audioRef.current) {
        audioRef.current.pause();
        setIsPlaying(false);
      }
    });

    safeSetAction('previoustrack', () => {
      handlePrevPage();
    });

    safeSetAction('nexttrack', () => {
      handleNextPage();
    });

    safeSetAction('seekto', (details) => {
      if (details.seekTime !== undefined && audioRef.current && duration > 0) {
        const clamped = Math.min(details.seekTime, duration);
        audioRef.current.currentTime = clamped;
        setCurrentTime(clamped);
        persistCurrentPositionRef.current(true, clamped);
      }
    });

    try {
      navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
    } catch {}

    return () => {
      if (!isOpen) {
        try {
          navigator.mediaSession.playbackState = 'none';
          navigator.mediaSession.metadata = null;
        } catch {}
      }
    };
  }, [currentPage, selectedReciter.id, isPlaying, isOpen, duration, isOnline]);

  // تحديث مؤشر الموضع الزمني
  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      'mediaSession' in navigator &&
      'setPositionState' in navigator.mediaSession
    ) {
      try {
        if (duration > 0 && currentTime >= 0 && currentTime <= duration) {
          navigator.mediaSession.setPositionState({
            duration: duration,
            playbackRate: playbackSpeed,
            position: Math.min(currentTime, duration),
          });
        }
      } catch {}
    }
  }, [currentTime, duration, playbackSpeed]);

  const sleepPresets: { minutes: SleepTimerPreset; label: string; desc: string }[] = [
    { minutes: 10, label: '١٠ د', desc: 'عشر دقائق' },
    { minutes: 15, label: '١٥ د', desc: 'ربع ساعة' },
    { minutes: 30, label: '٣٠ د', desc: 'نصف ساعة' },
    { minutes: 45, label: '٤٥ د', desc: 'ثلاثة أرباع الساعة' },
    { minutes: 60, label: '٦٠ د', desc: 'ساعة كاملة' },
  ];

  const isAnySleepTimerActive =
    (sleepTimerMode === 'minutes' && sleepRemainingSeconds !== null) ||
    sleepTimerMode === 'end_of_surah';

  return (
    <>
      <audio
        ref={audioRef}
        src={audioUrl}
        preload="metadata"
        loop={isLooping}
        onTimeUpdate={() => {
          const audio = audioRef.current;
          if (!audio) return;
          if (pendingSeekTimeRef.current !== null) return;
          setCurrentTime(audio.currentTime);
          if (!audio.paused && audio.currentTime >= 0.5) {
            persistCurrentPosition(false, audio.currentTime);
          }
        }}
        onLoadedMetadata={() => {
          const audio = audioRef.current;
          if (!audio) return;
          if (Number.isFinite(audio.duration) && audio.duration > 0) {
            setDuration(audio.duration);
          }
          applyPendingSeek();
        }}
        onCanPlay={() => {
          if (pendingSeekTimeRef.current !== null) {
            applyPendingSeek();
          }
        }}
        onPause={() => {
          const audio = audioRef.current;
          if (audio && pendingSeekTimeRef.current === null && audio.currentTime >= 0.5) {
            persistCurrentPosition(true, audio.currentTime);
          }
        }}
        onEnded={handleAudioEnded}
        onWaiting={() => setIsLoading(true)}
        onPlaying={() => {
          setIsLoading(false);
          setIsPlaying(true);
          if (pendingSeekTimeRef.current !== null) {
            applyPendingSeek();
          }
        }}
        onError={() => {
          setIsLoading(false);
          setIsPlaying(false);
          if (!isOnline) {
            setErrorMessage('الاستماع الصوتي يتطلب شبكة إنترنت');
          }
        }}
      />

      {isOpen && (
        <div
          dir="rtl"
          data-no-mushaf-swipe="true"
          className="fixed bottom-0 left-0 right-0 z-40 bg-[#FFFDF8]/96 dark:bg-[#10201C]/96 backdrop-blur-xl border-t border-[#D8D1C0] dark:border-[#243B34] shadow-[0_-8px_28px_rgba(15,46,38,0.12)] dark:shadow-[0_-10px_35px_rgba(0,0,0,0.45)] animate-slide-up select-none touch-pan-y overscroll-contain text-[#1C1B18] dark:text-[#F6F2E9]"
        >
          {/* تنبيه عدم الاتصال (يظهر فقط عند انقطاع الشبكة لتجنب الازدحام البصري) */}
          {!isOnline && !errorMessage && (
            <div className="bg-[#FAF7F0] dark:bg-[#142621] border-b border-[#C59B27]/40 px-3.5 py-1.5 flex items-center justify-center gap-2 text-[11px] text-[#0F2E26] dark:text-[#D4AF47]">
              <WifiOff className="w-3.5 h-3.5 text-[#C59B27] dark:text-[#D4AF47] shrink-0" />
              <span className="truncate">
                وضع عدم الاتصال: قراءة المصحف متاحة، والتلاوة الصوتية تتطلب اتصالاً بالإنترنت
              </span>
            </div>
          )}

          {/* إشعار إتمام مؤقت النوم وإيقاف التلاوة تلقائياً */}
          {sleepTimerCompletedNotice && (
            <div className="bg-[#FAF7F0] dark:bg-[#142621] px-4 py-1.5 text-xs text-[#0F2E26] dark:text-[#F6F2E9] flex items-center justify-between gap-2 border-b border-[#D8D1C0] dark:border-[#243B34]">
              <div className="flex items-center gap-2 min-w-0">
                <CheckCircle2 className="w-4 h-4 text-[#059669] dark:text-[#14B8A6] shrink-0" />
                <span className="truncate">{sleepTimerCompletedNotice}</span>
              </div>
              <button
                type="button"
                onClick={() => setSleepTimerCompletedNotice(null)}
                className="text-[#059669] dark:text-[#D4AF47] hover:underline text-xs font-bold shrink-0 px-2 py-0.5 rounded-lg transition"
              >
                حسناً
              </button>
            </div>
          )}

          {/* تنبيه الخطأ */}
          {errorMessage && (
            <div className="bg-[#FAF7F0] dark:bg-[#142621] px-4 py-1.5 text-xs text-[#0F2E26] dark:text-[#F6F2E9] flex items-center justify-between gap-2 border-b border-[#C59B27]/45">
              <div className="flex items-center gap-2 min-w-0">
                <AlertCircle className="w-4 h-4 text-[#C59B27] dark:text-[#D4AF47] shrink-0" />
                <span className="truncate">{errorMessage}</span>
              </div>
              <button
                type="button"
                onClick={() => setErrorMessage(null)}
                className="text-[#059669] dark:text-[#D4AF47] hover:underline text-xs font-bold shrink-0 px-2 py-0.5 rounded-lg transition"
              >
                إغلاق
              </button>
            </div>
          )}

          {/* لوحة خيارات التلاوة المنظمة (مؤقت النوم، انتهاء السورة، السرعة، التشغيل التلقائي) */}
          {isSleepTimerMenuOpen && (
            <div className="bg-[#FAF7F0] dark:bg-[#142621] border-b border-[#D8D1C0] dark:border-[#243B34] px-3.5 sm:px-6 py-3 animate-fade-in">
              <div className="max-w-3xl mx-auto space-y-3">
                {/* رأس اللوحة */}
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#D8D1C0] dark:border-[#243B34]">
                  <div className="flex items-center gap-2 min-w-0">
                    <Moon className="w-4 h-4 text-[#0D9488] dark:text-[#14B8A6] shrink-0" />
                    <span className="text-xs font-bold text-[#0F2E26] dark:text-[#F6F2E9] font-surah-title">
                      مؤقت النوم وخيارات التلاوة
                    </span>
                    {sleepTimerMode === 'minutes' && sleepRemainingSeconds !== null && (
                      <span className="text-[11px] font-mono tabular-nums text-[#C59B27] dark:text-[#D4AF47] truncate">
                        · متبقٍ {formatSleepCountdown(sleepRemainingSeconds)}
                      </span>
                    )}
                    {sleepTimerMode === 'end_of_surah' && (
                      <span className="text-[11px] text-[#C59B27] dark:text-[#D4AF47] truncate">
                        · يتوقف بنهاية سورة {sleepTargetSurah?.name || pageMeta?.surahName || 'الفاتحة'}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {isAnySleepTimerActive && (
                      <button
                        type="button"
                        onClick={handleCancelSleepTimer}
                        className="px-2.5 py-1 rounded-lg bg-[#FFFDF8] dark:bg-[#10201C] hover:bg-[#F6F2E9] dark:hover:bg-[#1B332C] border border-[#C59B27]/50 text-[11px] font-bold text-[#0F2E26] dark:text-[#D4AF47] transition"
                      >
                        إيقاف المؤقت
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setIsSleepTimerMenuOpen(false)}
                      className="w-8 h-8 rounded-xl bg-[#FFFDF8] dark:bg-[#10201C] hover:bg-[#F6F2E9] dark:hover:bg-[#1B332C] border border-[#D8D1C0] dark:border-[#243B34] text-[#545149] dark:text-[#B8B3A6] hover:text-[#0F2E26] dark:hover:text-[#F6F2E9] flex items-center justify-center transition"
                      title="إغلاق مؤقت النوم وخيارات التلاوة"
                      aria-label="إغلاق مؤقت النوم وخيارات التلاوة"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* القسم الرئيسي: مؤقت النوم (إيقاف بعد دقائق أو عند انتهاء السورة الحالية) */}
                <div className="rounded-2xl bg-[#FFFDF8] dark:bg-[#10201C] border border-[#D8D1C0] dark:border-[#243B34] p-2.5 sm:p-3 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F2E26] dark:text-[#D4AF47]">
                      <Timer className="w-3.5 h-3.5 text-[#0D9488] dark:text-[#14B8A6] shrink-0" />
                      <span>مؤقت النوم (إيقاف التلاوة تلقائياً)</span>
                    </div>
                    <span className="text-[11px] text-[#545149] dark:text-[#B8B3A6]">
                      اختر عدد الدقائق أو الإيقاف عند تمام السورة
                    </span>
                  </div>

                  {/* خيار الإيقاف عند انتهاء السورة الحالية + المدد الجاهزة بالدقائق */}
                  <div className="grid grid-cols-2 sm:grid-cols-6 gap-1.5">
                    <button
                      type="button"
                      onClick={handleStartEndOfSurahTimer}
                      className={`col-span-2 sm:col-span-2 min-h-[38px] px-2.5 py-1.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                        sleepTimerMode === 'end_of_surah'
                          ? 'bg-[#059669] text-white border-[#059669] shadow-xs'
                          : 'bg-[#FAF7F0] dark:bg-[#142621] text-[#0F2E26] dark:text-[#F6F2E9] border-[#D8D1C0] dark:border-[#243B34] hover:border-[#C59B27]'
                      }`}
                      title={`إيقاف التلاوة تلقائياً فور انتهاء سورة ${pageMeta?.surahName || 'الفاتحة'}`}
                    >
                      <BookCheck className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">
                        انتهاء سورة {pageMeta?.surahName || 'الفاتحة'}
                      </span>
                    </button>

                    <div className="col-span-2 sm:col-span-4 grid grid-cols-5 gap-1">
                      {sleepPresets.map((preset) => {
                        const isSelected =
                          sleepTimerMode === 'minutes' &&
                          sleepTimerPreset === preset.minutes &&
                          sleepRemainingSeconds !== null;
                        return (
                          <button
                            key={preset.minutes}
                            type="button"
                            onClick={() => handleStartSleepTimer(preset.minutes)}
                            className={`min-h-[38px] rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1 transition ${
                              isSelected
                                ? 'bg-[#059669] text-white border-[#059669] shadow-xs'
                                : 'bg-[#FAF7F0] dark:bg-[#142621] text-[#1C1B18] dark:text-[#F6F2E9] border-[#D8D1C0] dark:border-[#243B34] hover:border-[#C59B27]'
                            }`}
                            title={preset.desc}
                          >
                            <span>{preset.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* إدخال عدد دقائق مخصص */}
                  <form
                    onSubmit={handleApplyCustomSleepMinutes}
                    className="flex items-center gap-2 pt-0.5"
                  >
                    <label
                      htmlFor="rwr-custom-sleep-minutes"
                      className="text-[11px] text-[#545149] dark:text-[#B8B3A6] shrink-0"
                    >
                      مدة مخصصة (بالدقائق):
                    </label>
                    <input
                      id="rwr-custom-sleep-minutes"
                      type="number"
                      min={1}
                      max={180}
                      inputMode="numeric"
                      value={customSleepMinutesInput}
                      onChange={(e) => setCustomSleepMinutesInput(e.target.value)}
                      placeholder="مثلاً: ٢٠"
                      className="w-24 h-8 px-2.5 rounded-lg bg-[#FAF7F0] dark:bg-[#142621] border border-[#D8D1C0] dark:border-[#243B34] text-xs text-[#1C1B18] dark:text-[#F6F2E9] placeholder:text-[#545149]/70 focus:outline-none focus:border-[#059669]"
                    />
                    <button
                      type="submit"
                      disabled={!customSleepMinutesInput.trim()}
                      className="h-8 px-3 rounded-lg bg-[#059669] hover:bg-[#047857] disabled:opacity-40 text-white text-xs font-bold transition shrink-0"
                    >
                      تفعيل المؤقت
                    </button>
                  </form>
                </div>

                {/* القسم الثاني: سرعة التلاوة وسلوك التشغيل التلقائي */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {/* ١. سرعة التلاوة */}
                  <div className="flex items-center justify-between gap-2 rounded-xl bg-[#FFFDF8] dark:bg-[#10201C] border border-[#D8D1C0] dark:border-[#243B34] px-3 py-1.5">
                    <span className="text-[11px] font-semibold text-[#545149] dark:text-[#B8B3A6] shrink-0">
                      سرعة التلاوة
                    </span>
                    <div className="flex items-center gap-1">
                      {[1, 1.25, 1.5].map((spd) => {
                        const isActiveSpeed = playbackSpeed === spd;
                        return (
                          <button
                            key={spd}
                            type="button"
                            onClick={() => setPlaybackSpeed(spd)}
                            className={`h-8 px-2.5 rounded-lg text-xs font-mono tabular-nums font-bold transition ${
                              isActiveSpeed
                                ? 'bg-[#059669] text-white shadow-xs'
                                : 'text-[#545149] dark:text-[#B8B3A6] hover:text-[#0F2E26] dark:hover:text-[#F6F2E9] hover:bg-[#FAF7F0] dark:hover:bg-[#1B332C]'
                            }`}
                          >
                            {spd}x
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* ٢. سلوك التشغيل وإعادة البدء */}
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleToggleAutoAdvance}
                      className={`flex-1 h-10 px-3 rounded-xl border text-xs font-bold flex items-center justify-between transition ${
                        autoAdvancePages
                          ? 'bg-[#059669]/12 dark:bg-[#059669]/25 text-[#0F2E26] dark:text-[#F6F2E9] border-[#059669]'
                          : 'bg-[#FFFDF8] dark:bg-[#10201C] text-[#545149] dark:text-[#B8B3A6] border-[#D8D1C0] dark:border-[#243B34]'
                      }`}
                    >
                      <span className="truncate">الانتقال التلقائي للصفحة التالية</span>
                      <span className="text-[10px] shrink-0 text-[#059669] dark:text-[#14B8A6]">
                        {autoAdvancePages ? 'مفعل' : 'متوقف'}
                      </span>
                    </button>

                    {currentTime >= 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          handleRestartFromBeginning();
                          setIsSleepTimerMenuOpen(false);
                        }}
                        className="h-10 px-3 rounded-xl bg-[#FFFDF8] dark:bg-[#10201C] hover:bg-[#F6F2E9] dark:hover:bg-[#1B332C] border border-[#D8D1C0] dark:border-[#243B34] text-xs font-bold text-[#0F2E26] dark:text-[#D4AF47] flex items-center gap-1.5 shrink-0 transition"
                        title="إعادة التلاوة من البداية (00:00)"
                      >
                        <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                        <span>البداية</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* جسم المشغل الرئيسي: 3 مستويات منظمة وهادئة بلا تزاحم */}
          <div className="max-w-3xl mx-auto px-3.5 sm:px-6 pt-2.5 pb-3 space-y-2">
            {/* المستوى ١: هوية القارئ ومعلومات السورة والصفحة + زر الإغلاق */}
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={onOpenRecitersModal}
                className="flex items-center gap-2.5 min-w-0 flex-1 text-right rounded-xl py-1 px-1.5 -mx-1.5 hover:bg-[#FAF7F0] dark:hover:bg-[#142621] transition group"
                title="تغيير القارئ من قائمة القراء"
              >
                <div className="w-9 h-9 rounded-xl bg-[#FAF7F0] dark:bg-[#142621] border border-[#D8D1C0] dark:border-[#243B34] text-[#0D9488] dark:text-[#14B8A6] flex items-center justify-center shrink-0 transition">
                  <User className="w-4 h-4" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-bold text-[#0F2E26] dark:text-[#F6F2E9] text-xs sm:text-sm font-surah-title truncate">
                      {selectedReciter.name}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 text-[#C59B27] dark:text-[#D4AF47] shrink-0 group-hover:translate-y-0.5 transition-transform" />
                  </div>

                  <div className="flex items-center gap-1.5 text-[11px] text-[#545149] dark:text-[#B8B3A6] truncate">
                    <span className="truncate">سورة {pageMeta?.surahName || 'الفاتحة'}</span>
                    <span aria-hidden="true" className="opacity-50">·</span>
                    <span className="shrink-0">صفحة {toArabicDigits(currentPage)}</span>
                    {resumedFromSeconds !== null && (
                      <>
                        <span aria-hidden="true" className="opacity-50 hidden xs:inline">·</span>
                        <span className="text-[#C59B27] dark:text-[#D4AF47] shrink-0 hidden xs:inline">
                          استئناف {formatTime(resumedFromSeconds)}
                        </span>
                      </>
                    )}
                    {sleepTimerMode === 'minutes' && sleepRemainingSeconds !== null && (
                      <>
                        <span aria-hidden="true" className="opacity-50">·</span>
                        <span className="text-[#C59B27] dark:text-[#D4AF47] font-mono tabular-nums shrink-0">
                          مؤقت {formatSleepCountdown(sleepRemainingSeconds)}
                        </span>
                      </>
                    )}
                    {sleepTimerMode === 'end_of_surah' && (
                      <>
                        <span aria-hidden="true" className="opacity-50">·</span>
                        <span className="text-[#C59B27] dark:text-[#D4AF47] shrink-0">
                          يتوقف بنهاية السورة
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  persistCurrentPosition(true);
                  onClose();
                }}
                className="w-10 h-10 rounded-xl bg-[#FAF7F0] dark:bg-[#142621] hover:bg-[#F6F2E9] dark:hover:bg-[#1B332C] border border-[#D8D1C0] dark:border-[#243B34] text-[#545149] dark:text-[#B8B3A6] hover:text-[#0F2E26] dark:hover:text-[#F6F2E9] flex items-center justify-center shrink-0 transition active:scale-95"
                title="إخفاء شريط الصوت (مع حفظ موضع الاستماع)"
                aria-label="إخفاء شريط الصوت"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* المستوى ٢: شريط التقدم الزمني الدقيق */}
            <div className="flex items-center gap-2.5 text-xs">
              <span className="min-w-10 text-right font-mono tabular-nums text-[11px] text-[#C59B27] dark:text-[#D4AF47] font-semibold">
                {formatTime(currentTime)}
              </span>
              <input
                type="range"
                min="0"
                max={Math.max(duration || 0, currentTime || 0, 100)}
                step="0.5"
                value={currentTime}
                onChange={handleSeek}
                aria-label="موضع التلاوة الزمني"
                className="flex-1 h-1.5 bg-[#D8D1C0] dark:bg-[#243B34] rounded-full appearance-none cursor-pointer accent-[#059669] touch-none"
              />
              <span className="min-w-10 text-left font-mono tabular-nums text-[11px] text-[#545149] dark:text-[#B8B3A6]">
                {formatTime(duration)}
              </span>
            </div>

            {/* المستوى ٣: لوحة التحكم المتوازنة (مساحات لمس رحبة وتنظيم واضح بدون تزاحم) */}
            <div className="flex items-center justify-between gap-2 pt-0.5">
              {/* الجناح الأيمن: التكرار (+ التلاوة التلقائية على الشاشات المتوسطة والكبيرة) */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setIsLooping(!isLooping)}
                  className={`w-10 h-10 sm:w-auto sm:px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-95 ${
                    isLooping
                      ? 'bg-[#059669] text-white border-[#059669] shadow-xs'
                      : 'bg-[#FAF7F0] dark:bg-[#142621] text-[#545149] dark:text-[#B8B3A6] hover:text-[#0F2E26] dark:hover:text-[#F6F2E9] border-[#D8D1C0] dark:border-[#243B34]'
                  }`}
                  title={isLooping ? 'إلغاء تكرار الصفحة' : 'تكرار الصفحة الحالية'}
                  aria-label="تكرار الصفحة"
                >
                  <Repeat className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline">تكرار</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleAutoAdvance}
                  className={`hidden sm:inline-flex h-10 px-3 rounded-xl border text-xs font-bold items-center gap-1.5 transition active:scale-95 ${
                    autoAdvancePages
                      ? 'bg-[#059669]/12 dark:bg-[#059669]/25 text-[#0F2E26] dark:text-[#F6F2E9] border-[#059669]/60'
                      : 'bg-[#FAF7F0] dark:bg-[#142621] text-[#545149] dark:text-[#B8B3A6] border-[#D8D1C0] dark:border-[#243B34]'
                  }`}
                  title={
                    autoAdvancePages
                      ? 'الانتقال التلقائي للصفحة التالية: مفعل'
                      : 'الانتقال التلقائي للصفحة التالية: متوقف'
                  }
                >
                  <span>تلقائي</span>
                </button>
              </div>

              {/* المنتصف (نقطة الارتكاز الرئيسية): الصفحة السابقة · تشغيل/إيقاف · الصفحة التالية */}
              <div className="flex items-center gap-2 sm:gap-3">
                <button
                  type="button"
                  onClick={handlePrevPage}
                  disabled={currentPage <= 1}
                  className="w-11 h-11 rounded-xl text-[#0F2E26] dark:text-[#F6F2E9] hover:bg-[#FAF7F0] dark:hover:bg-[#142621] disabled:opacity-30 flex items-center justify-center transition active:scale-95"
                  title="الصفحة السابقة"
                  aria-label="الصفحة السابقة"
                >
                  <SkipForward className="w-5 h-5" />
                </button>

                <button
                  type="button"
                  onClick={togglePlay}
                  disabled={isLoading}
                  className="w-12 h-12 rounded-full bg-[#059669] hover:bg-[#047857] text-white font-bold flex items-center justify-center shadow-md ring-4 ring-[#059669]/15 active:scale-95 transition disabled:opacity-60"
                  title={isPlaying ? 'إيقاف مؤقت' : 'تشغيل التلاوة'}
                  aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل التلاوة'}
                >
                  {isLoading ? (
                    <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : isPlaying ? (
                    <Pause className="w-5 h-5 fill-current" />
                  ) : (
                    <Play className="w-5 h-5 fill-current translate-x-[-1px]" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleNextPage}
                  disabled={currentPage >= 604}
                  className="w-11 h-11 rounded-xl text-[#0F2E26] dark:text-[#F6F2E9] hover:bg-[#FAF7F0] dark:hover:bg-[#142621] disabled:opacity-30 flex items-center justify-center transition active:scale-95"
                  title="الصفحة التالية"
                  aria-label="الصفحة التالية"
                >
                  <SkipBack className="w-5 h-5" />
                </button>
              </div>

              {/* الجناح الأيسر: زر خيارات التلاوة الموحد على الجوال + أدوات مباشرة متباعدة على الشاشات الأكبر */}
              <div className="flex items-center gap-1.5">
                {currentTime >= 1 && (
                  <button
                    type="button"
                    onClick={handleRestartFromBeginning}
                    className="hidden sm:inline-flex w-10 h-10 rounded-xl bg-[#FAF7F0] dark:bg-[#142621] hover:bg-[#F6F2E9] dark:hover:bg-[#1B332C] border border-[#D8D1C0] dark:border-[#243B34] text-[#0D9488] dark:text-[#14B8A6] items-center justify-center transition active:scale-95"
                    title="إعادة التلاوة من البداية (00:00)"
                    aria-label="إعادة التلاوة من البداية"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={cycleSpeed}
                  className="hidden sm:inline-flex h-10 px-2.5 rounded-xl bg-[#FAF7F0] dark:bg-[#142621] hover:bg-[#F6F2E9] dark:hover:bg-[#1B332C] border border-[#D8D1C0] dark:border-[#243B34] text-xs font-mono tabular-nums font-bold text-[#0F2E26] dark:text-[#D4AF47] items-center justify-center transition active:scale-95"
                  title="تغيير سرعة التلاوة"
                >
                  {playbackSpeed}x
                </button>

                <button
                  type="button"
                  onClick={() => setIsSleepTimerMenuOpen((prev) => !prev)}
                  className={`h-10 px-2.5 sm:px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-95 ${
                    isAnySleepTimerActive || isSleepTimerMenuOpen || playbackSpeed !== 1
                      ? 'bg-[#C59B27]/15 text-[#0F2E26] dark:text-[#D4AF47] border-[#C59B27]/60'
                      : 'bg-[#FAF7F0] dark:bg-[#142621] text-[#545149] dark:text-[#B8B3A6] hover:text-[#0F2E26] dark:hover:text-[#F6F2E9] border-[#D8D1C0] dark:border-[#243B34]'
                  }`}
                  title="مؤقت النوم وخيارات التلاوة: إيقاف بعد دقائق أو عند انتهاء السورة"
                  aria-label="مؤقت النوم وخيارات التلاوة"
                >
                  <Moon className="w-4 h-4 shrink-0 text-[#0D9488] dark:text-[#14B8A6]" />
                  <span className="text-[11px] sm:text-xs">
                    {sleepTimerMode === 'minutes' && sleepRemainingSeconds !== null
                      ? formatSleepCountdown(sleepRemainingSeconds)
                      : sleepTimerMode === 'end_of_surah'
                      ? 'نهاية السورة'
                      : 'مؤقت النوم'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
