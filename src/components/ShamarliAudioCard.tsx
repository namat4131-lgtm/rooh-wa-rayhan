import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clapperboard,
  Download,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Share2,
  XCircle,
} from 'lucide-react';
import { Reciter } from '../types';
import { SURAHS_LIST } from '../data/surahs-list';
import {
  ShamarliAyahLoadResult,
  buildDeterministicWaveform,
  fetchSahihInternational,
  formatAudioClock,
  loadShamarliAyahGlyphs,
} from '../utils/shamarliFontService';
import {
  AyahVideoProgress,
  GeneratedAyahVideo,
  generateShamarliRangeVideo,
  probeAyahRangeAudioInfo,
} from '../utils/ayahVideoGenerator';
import { unifiedAudioEngine } from '../utils/unifiedAudioEngine';

export interface ShamarliAudioCardAyah {
  number: number;
  numberInSurah: number;
  surah: {
    number: number;
    name: string;
    englishName: string;
  };
}

interface ShamarliAudioCardProps {
  ayah: ShamarliAudioCardAyah;
  reciter: Reciter;
  isPlaying?: boolean;
  ayahTiming?: { startSec: number; endSec: number } | null;
  onTogglePlayPause?: (displayedAyah: ShamarliAudioCardAyah) => void;
  onRangeChange?: (startAyah: number, endAyah: number) => void;
  onNotify: (message: string) => void;
  showExportControls?: boolean;
}

type VideoStep = 'idle' | 'generating' | 'done' | 'error';

function toArabicDigits(value: number | string): string {
  const map = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(value).replace(/\d/g, (d) => map[Number(d)] ?? d);
}

const WAVE_BAR_COUNT = 44;

export const ShamarliAudioCard: React.FC<ShamarliAudioCardProps> = ({
  ayah,
  reciter,
  isPlaying = false,
  ayahTiming = null,
  onTogglePlayPause,
  onRangeChange,
  onNotify,
  showExportControls = true,
}) => {
  const surahNum = ayah.surah.number;
  const ayahNum = ayah.numberInSurah;
  const surahAyahCount =
    SURAHS_LIST.find((s) => s.number === surahNum)?.numberOfAyahs ?? ayahNum;
  const globalStartOffset = useMemo(
    () =>
      SURAHS_LIST.filter((s) => s.number < surahNum).reduce(
        (sum, s) => sum + s.numberOfAyahs,
        0
      ),
    [surahNum]
  );

  // اختيار «إلى الآية»
  const [endAyahSel, setEndAyahSel] = useState<number>(ayahNum);
  useEffect(() => {
    setEndAyahSel(ayahNum);
  }, [surahNum, ayahNum]);

  const selectedEndAyah = Math.max(ayahNum, Math.min(endAyahSel, surahAyahCount));
  const selectedAyahCount = selectedEndAyah - ayahNum + 1;

  const onRangeChangeRef = useRef(onRangeChange);
  onRangeChangeRef.current = onRangeChange;
  useEffect(() => {
    onRangeChangeRef.current?.(ayahNum, selectedEndAyah);
  }, [ayahNum, selectedEndAyah]);

  const ayahNumbers = useMemo(
    () => Array.from({ length: selectedAyahCount }, (_, i) => ayahNum + i),
    [ayahNum, selectedAyahCount]
  );

  const surahDisplay = ayah.surah.name.startsWith('سورة')
    ? ayah.surah.name
    : `سورة ${ayah.surah.name}`;
  const rangeLabel =
    selectedEndAyah > ayahNum
      ? `الآيات ${toArabicDigits(ayahNum)} – ${toArabicDigits(selectedEndAyah)}`
      : `الآية ${toArabicDigits(ayahNum)}`;

  // بيانات رسم الشمرلي والترجمة للمدى المحدد بالكامل
  const [glyphResults, setGlyphResults] = useState<ShamarliAyahLoadResult[]>([]);
  const [isLoadingGlyphs, setIsLoadingGlyphs] = useState<boolean>(true);
  const [combinedTranslation, setCombinedTranslation] = useState<string | null>(null);
  const [isLoadingTranslation, setIsLoadingTranslation] = useState<boolean>(true);

  // حالة مشغل المعاينة والمدة الحقيقية واسم القارئ الفعلي (لا تبقى 0:00)
  const [probedDuration, setProbedDuration] = useState<number>(0);
  const [probedReciterLabel, setProbedReciterLabel] = useState<string>(reciter.name);
  const [probedUsedFallback, setProbedUsedFallback] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [engineDuration, setEngineDuration] = useState<number>(0);
  const [enginePlaying, setEnginePlaying] = useState<boolean>(false);
  const [engineReciterLabel, setEngineReciterLabel] = useState<string>(reciter.name);
  const rafRef = useRef<number | null>(null);

  // حالة توليد الفيديو ثلاثي الخطوات
  const [videoStep, setVideoStep] = useState<VideoStep>('idle');
  const [videoProgress, setVideoProgress] = useState<AyahVideoProgress>({
    phase: 'preparing',
    percent: 0,
    elapsedSec: 0,
    totalSec: 0,
    currentAyah: ayahNum,
    totalAyahs: selectedAyahCount,
    statusText: '',
  });
  const [videoError, setVideoError] = useState<string | null>(null);
  const [generatedVideo, setGeneratedVideo] = useState<GeneratedAyahVideo | null>(null);
  const [generatedVideoUrl, setGeneratedVideoUrl] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);

  const clearGeneratedVideo = () => {
    setGeneratedVideo(null);
    setGeneratedVideoUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  };

  // تنظيف عند إغلاق النافذة / إلغاء التركيب
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
      setGeneratedVideoUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
    };
  }, []);

  // إعادة التهيئة عند تغير الآية أو المدى أو القارئ
  useEffect(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    clearGeneratedVideo();
    setVideoStep('idle');
    setVideoError(null);
    setActionNotice(null);
  }, [surahNum, ayahNum, selectedEndAyah, reciter.id]);

  // تحميل رموز/قصاصات الشمرلي وترجمة Sahih International لجميع الآيات في المدى المحدد
  useEffect(() => {
    let cancelled = false;
    setIsLoadingGlyphs(true);
    setGlyphResults([]);
    setIsLoadingTranslation(true);
    setCombinedTranslation(null);

    void Promise.all(ayahNumbers.map((n) => loadShamarliAyahGlyphs(surahNum, n))).then(
      (results) => {
        if (cancelled) return;
        setGlyphResults(results);
        setIsLoadingGlyphs(false);
      }
    );

    void Promise.all(ayahNumbers.map((n) => fetchSahihInternational(surahNum, n))).then(
      (texts) => {
        if (cancelled) return;
        const merged = texts
          .map((t, idx) => {
            const clean = t?.trim();
            if (!clean) return '';
            return ayahNumbers.length > 1 ? `(${ayahNumbers[idx]}) ${clean}` : clean;
          })
          .filter(Boolean)
          .join(' ');
        setCombinedTranslation(merged || null);
        setIsLoadingTranslation(false);
      }
    );

    return () => {
      cancelled = true;
    };
  }, [surahNum, ayahNum, selectedEndAyah]);

  // جلب المدة الحقيقية للصوت واسم القارئ الفعلي للمدى المحدد حتى لا تظهر 0:00 في مشغل التلاوة
  useEffect(() => {
    const ctrl = new AbortController();
    setProbedDuration(0);
    setProbedReciterLabel(reciter.name);
    setProbedUsedFallback(false);

    void probeAyahRangeAudioInfo({
      surahNumber: surahNum,
      startAyah: ayahNum,
      endAyah: selectedEndAyah,
      globalStartOffset,
      reciter,
      signal: ctrl.signal,
    }).then((info) => {
      if (ctrl.signal.aborted) return;
      if (info.duration > 0) {
        setProbedDuration(info.duration);
      }
      setProbedReciterLabel(info.resolvedReciterName || reciter.name);
      setProbedUsedFallback(info.usedFallbackReciter);
    });

    return () => {
      ctrl.abort();
    };
  }, [
    surahNum,
    ayahNum,
    selectedEndAyah,
    globalStartOffset,
    reciter.id,
    reciter.name,
    reciter.server,
    reciter.everyAyahFolder,
  ]);

  // مزامنة الموجة الصوتية وشريط التقدم والوقت واسم القارئ الفعلي مع مشغل الصوت
  useEffect(() => {
    let mounted = true;
    const applySnapshot = () => {
      const snap = unifiedAudioEngine.getPlaybackSnapshot();
      const isMushafActive = snap.section === 'mushaf-ayah';
      if (isMushafActive) {
        if (ayahTiming && ayahTiming.endSec > ayahTiming.startSec) {
          const segDur = ayahTiming.endSec - ayahTiming.startSec;
          const segCur = Math.max(0, Math.min(segDur, snap.currentTime - ayahTiming.startSec));
          setCurrentTime(segCur);
          setEngineDuration(segDur);
        } else {
          setCurrentTime(snap.currentTime);
          setEngineDuration(Number.isFinite(snap.duration) && snap.duration > 0 ? snap.duration : 0);
        }
        setEnginePlaying(snap.isPlaying);
        setEngineReciterLabel(snap.reciterName || reciter.name);
        return snap.isPlaying;
      }
      setCurrentTime(0);
      setEngineDuration(0);
      setEnginePlaying(false);
      setEngineReciterLabel(reciter.name);
      return false;
    };

    const tick = () => {
      if (!mounted) return;
      const active = applySnapshot();
      if (active) {
        rafRef.current = window.requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
      }
    };

    tick();
    const interval = window.setInterval(() => {
      if (!mounted) return;
      const active = applySnapshot();
      if (active && rafRef.current === null) {
        rafRef.current = window.requestAnimationFrame(tick);
      }
    }, 100);

    return () => {
      mounted = false;
      window.clearInterval(interval);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [reciter.name, isPlaying, surahNum, ayahNum, ayahTiming?.startSec, ayahTiming?.endSec]);

  // المدة المعروضة في البطاقة: أثناء تسجيل الفيديو نعرض مدة الفيديو الفعلية، وإلا مدة المشغّل أو المدة الحقيقية المحسوبة مسبقاً
  const displayDuration = useMemo(() => {
    if (videoStep === 'generating' && videoProgress.totalSec > 0) {
      return videoProgress.totalSec;
    }
    if (videoStep === 'done' && generatedVideo && generatedVideo.duration > 0) {
      return generatedVideo.duration;
    }
    if (selectedAyahCount > 1 && probedDuration > 0) {
      return probedDuration;
    }
    if (engineDuration > 0) return engineDuration;
    return probedDuration;
  }, [
    videoStep,
    videoProgress.totalSec,
    generatedVideo,
    selectedAyahCount,
    engineDuration,
    probedDuration,
  ]);

  const displayCurrentTime = useMemo(() => {
    if (videoStep === 'generating') return videoProgress.elapsedSec;
    if (videoStep === 'done' && generatedVideo) return generatedVideo.duration;
    return currentTime;
  }, [videoStep, videoProgress.elapsedSec, generatedVideo, currentTime]);

  const progress = useMemo(() => {
    if (displayDuration <= 0 || !Number.isFinite(displayDuration)) return 0;
    return Math.max(0, Math.min(1, displayCurrentTime / displayDuration));
  }, [displayCurrentTime, displayDuration]);

  const waveform = useMemo(
    () => buildDeterministicWaveform(`${surahNum}:${ayahNum}-${selectedEndAyah}`, WAVE_BAR_COUNT),
    [surahNum, ayahNum, selectedEndAyah]
  );

  const effectivePlaying = enginePlaying || isPlaying;

  const activeReciterLabel = useMemo(() => {
    if (videoStep === 'generating' && videoProgress.resolvedReciterName) {
      return videoProgress.resolvedReciterName;
    }
    if (videoStep === 'done' && generatedVideo?.resolvedReciterName) {
      return generatedVideo.resolvedReciterName;
    }
    if (effectivePlaying && engineReciterLabel) {
      return engineReciterLabel;
    }
    return probedReciterLabel || reciter.name;
  }, [
    videoStep,
    videoProgress.resolvedReciterName,
    generatedVideo?.resolvedReciterName,
    effectivePlaying,
    engineReciterLabel,
    probedReciterLabel,
    reciter.name,
  ]);

  const activeUsedFallback = useMemo(() => {
    if (videoStep === 'generating') return Boolean(videoProgress.usedFallbackReciter);
    if (videoStep === 'done' && generatedVideo) return generatedVideo.usedFallbackReciter;
    if (effectivePlaying) return false;
    return probedUsedFallback;
  }, [
    videoStep,
    videoProgress.usedFallbackReciter,
    generatedVideo,
    effectivePlaying,
    probedUsedFallback,
  ]);

  const handleSeekRatio = (ratio: number) => {
    if (videoStep === 'generating') return;
    if (displayDuration <= 0) return;
    const clamped = Math.max(0, Math.min(1, ratio));
    const offset = ayahTiming && ayahTiming.endSec > ayahTiming.startSec ? ayahTiming.startSec : 0;
    const targetSec = offset + clamped * displayDuration;
    unifiedAudioEngine.seekTo(targetSec);
    setCurrentTime(clamped * displayDuration);
  };

  const triggerBlobDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    window.setTimeout(() => {
      a.remove();
      URL.revokeObjectURL(url);
    }, 5000);
  };

  // الخطوة 2: بدء توليد/تسجيل الفيديو المسموع (صوت التلاوة يعمل مسموعاً عبر السماعات مع التسجيل)
  const handleStartVideoGeneration = async () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    // إيقاف أي تلاوة خلفية حتى لا تتداخل مع صوت التلاوة المسجّل والمسموع
    try {
      unifiedAudioEngine.pause();
    } catch {
      // ignore
    }

    clearGeneratedVideo();
    setVideoError(null);
    setActionNotice(null);
    setVideoStep('generating');
    setVideoProgress({
      phase: 'preparing',
      percent: 0,
      elapsedSec: 0,
      totalSec: probedDuration || 0,
      currentAyah: ayahNum,
      totalAyahs: selectedAyahCount,
      statusText: 'جارٍ تجهيز خط الشمرلي والشعار والترجمة...',
    });

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const result = await generateShamarliRangeVideo({
        surahNumber: surahNum,
        surahName: ayah.surah.name,
        startAyah: ayahNum,
        endAyah: selectedEndAyah,
        globalStartOffset,
        reciter,
        reciterLabel: reciter.name,
        logoUrl: '/logo.png',
        signal: controller.signal,
        onProgress: (p) => {
          if (controller.signal.aborted) return;
          setVideoProgress(p);
          if (p.totalSec > 0) {
            setProbedDuration(p.totalSec);
          }
          if (p.resolvedReciterName) {
            setProbedReciterLabel(p.resolvedReciterName);
            setProbedUsedFallback(Boolean(p.usedFallbackReciter));
          }
        },
      });

      if (controller.signal.aborted) return;

      // ممنوع أي تنزيل تلقائي: نحتفظ بالملف في الذاكرة فقط لعرض الخيارات الثلاثة في الخطوة 3
      const objUrl = URL.createObjectURL(result.blob);
      setGeneratedVideo(result);
      setGeneratedVideoUrl(objUrl);
      setProbedReciterLabel(result.resolvedReciterName);
      setProbedUsedFallback(result.usedFallbackReciter);
      setVideoStep('done');
      setActionNotice(
        result.usedFallbackReciter
          ? `تم توليد الفيديو المسموع بصوت ${result.resolvedReciterName} — اختر مشاركة أو تنزيل أو إعادة التوليد.`
          : 'تم توليد الفيديو المسموع بنجاح — اختر مشاركة أو تنزيل أو إعادة التوليد.'
      );
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        setVideoStep('idle');
        setActionNotice('تم إلغاء توليد الفيديو.');
        return;
      }
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'تعذّر توليد الفيديو المسموع في هذا المتصفح.';
      setVideoError(message);
      setVideoStep('error');
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
    }
  };

  // زر «إلغاء التوليد» يعمل فعلاً فيوقف الصوت والتسجيل والرسم ويلغي النتيجة
  const handleCancelVideoGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    clearGeneratedVideo();
    setVideoStep('idle');
    setVideoError(null);
    setActionNotice('تم إلغاء توليد الفيديو.');
  };

  // الخطوة 3 (أ): مشاركة الملف المحفوظ في الذاكرة مباشرة عند نقرة المستخدم
  const handleShareGeneratedVideo = async () => {
    if (!generatedVideo) return;
    setActionNotice(null);
    const nav = navigator as Navigator & {
      canShare?: (data: ShareData) => boolean;
      share?: (data: ShareData) => Promise<void>;
    };

    if (nav.share && (!nav.canShare || nav.canShare({ files: [generatedVideo.file] }))) {
      try {
        await nav.share({
          files: [generatedVideo.file],
          title: `${surahDisplay} — ${rangeLabel}`,
          text: `${surahDisplay} — ${rangeLabel}\nبواسطة روح وريحان`,
        });
        onNotify('تمت مشاركة الفيديو المسموع بنجاح');
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return;
        }
      }
    }

    setActionNotice('مشاركة ملفات الفيديو مباشرة غير مدعومة في هذا المتصفح — اضغط «تنزيل» لحفظه ومشاركته.');
  };

  // الخطوة 3 (ب): تنزيل الملف فقط عندما يضغط المستخدم «تنزيل» بنفسه
  const handleDownloadGeneratedVideo = () => {
    if (!generatedVideo) return;
    triggerBlobDownload(generatedVideo.blob, generatedVideo.fileName);
    setActionNotice('تم تنزيل الفيديو على جهازك.');
    onNotify('تم تنزيل الفيديو المسموع بنجاح');
  };

  // الخطوة 3 (ج): إعادة التوليد — تلغي النتيجة السابقة وتعيد الخطوة 2 من جديد
  const handleRegenerateVideo = () => {
    clearGeneratedVideo();
    void handleStartVideoGeneration();
  };

  const handleShareText = async () => {
    let texts = '';
    try {
      const r = await fetch(`https://api.alquran.cloud/v1/surah/${surahNum}/quran-uthmani`);
      const j = await r.json();
      texts = ((j && j.data && j.data.ayahs) || [])
        .filter((a: { numberInSurah: number }) => a.numberInSurah >= ayahNum && a.numberInSurah <= selectedEndAyah)
        .map((a: { text: string; numberInSurah: number }) => `${a.text} (${toArabicDigits(a.numberInSurah)})`)
        .join(' ');
    } catch {
      texts = '';
    }
    const shareText = `${texts || (ayah as { text?: string }).text || ''}\n${surahDisplay} — ${rangeLabel}\nبواسطة روح وريحان`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'روح وريحان', text: shareText });
      } else {
        await navigator.clipboard.writeText(shareText);
        onNotify('تم نسخ النص للمشاركة');
      }
    } catch {
      // cancelled by user
    }
  };

  // حساب حجم خط العرض في المعاينة تكيفياً حسب عدد الآيات لتظهر كلها دون اقتطاع
  const previewGlyphFontSize = useMemo(() => {
    if (selectedAyahCount <= 1) return 'clamp(1.65rem, 6vw, 2.25rem)';
    if (selectedAyahCount === 2) return 'clamp(1.3rem, 4.7vw, 1.8rem)';
    if (selectedAyahCount === 3) return 'clamp(1.1rem, 4vw, 1.5rem)';
    return 'clamp(0.95rem, 3.2vw, 1.25rem)';
  }, [selectedAyahCount]);

  const hasGlyphError =
    !isLoadingGlyphs &&
    glyphResults.length > 0 &&
    glyphResults.some((g) => g.status === 'error');

  const allReadyGlyphs =
    !isLoadingGlyphs &&
    glyphResults.length > 0 &&
    glyphResults.every((g) => g.status === 'ready');

  const allCropGlyphs =
    !isLoadingGlyphs &&
    glyphResults.length > 0 &&
    glyphResults.every((g) => g.status === 'crop');

  const cropStripMaxHeight = useMemo(() => {
    if (selectedAyahCount <= 1) return '220px';
    if (selectedAyahCount === 2) return '160px';
    if (selectedAyahCount === 3) return '125px';
    return '100px';
  }, [selectedAyahCount]);

  return (
    <div className="space-y-3">
      {/* البطاقة الفاخرة ذات خلفية الشوكولاتة الداكنة والإطار الذهبي الرفيع */}
      <div
        className="relative w-full mx-auto max-w-[400px] rounded-[24px] p-3.5 sm:p-4 overflow-hidden shadow-[0_24px_55px_-20px_rgba(12,6,3,0.75)] select-none"
        style={{
          background:
            'radial-gradient(circle at 50% 38%, rgba(201,162,75,0.16) 0%, rgba(130,82,42,0.05) 45%, rgba(18,10,6,0) 75%), linear-gradient(155deg, #2B1A12 0%, #1F130D 48%, #120A06 100%)',
          border: '1.5px solid rgba(201,162,75,0.72)',
        }}
      >
        <div
          className="relative rounded-[18px] px-4 py-4 sm:px-5 sm:py-5 flex flex-col justify-between gap-3.5 min-h-[450px]"
          style={{
            border: '1px solid rgba(201,162,75,0.34)',
          }}
        >
          {/* زخارف الزوايا الذهبية الدقيقة */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2 right-2 w-4 h-4 border-t-[1.5px] border-r-[1.5px] border-[#DFBA63]/75 rounded-tr-[4px]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2 left-2 w-4 h-4 border-t-[1.5px] border-l-[1.5px] border-[#DFBA63]/75 rounded-tl-[4px]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-2 right-2 w-4 h-4 border-b-[1.5px] border-r-[1.5px] border-[#DFBA63]/75 rounded-br-[4px]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-2 left-2 w-4 h-4 border-b-[1.5px] border-l-[1.5px] border-[#DFBA63]/75 rounded-bl-[4px]"
          />

          {/* الترويسة: شعار روح وريحان واسم التطبيق ثم السورة ومدى الآيات */}
          <div className="text-center space-y-1.5 pt-0.5">
            <div className="flex items-center justify-center gap-1.5">
              <div
                className="w-5 h-5 rounded-full overflow-hidden border shrink-0"
                style={{ borderColor: 'rgba(201,162,75,0.85)', backgroundColor: '#0F3B2E' }}
              >
                <img
                  src="/logo.png"
                  alt="شعار روح وريحان"
                  className="w-full h-full object-cover"
                />
              </div>
              <span
                className="text-[11px] font-bold"
                style={{ color: 'rgba(247,238,219,0.88)' }}
              >
                تطبيق روح وريحان
              </span>
            </div>

            <p
              dir="rtl"
              className="text-sm sm:text-[15px] font-bold font-surah-title tracking-wide"
              style={{ color: '#DFBA63' }}
            >
              {surahDisplay} • {rangeLabel}
            </p>
            <div className="flex items-center justify-center gap-2">
              <span className="h-px w-12 bg-[#C9A24B]/40" />
              <span className="w-1.5 h-1.5 rotate-45 bg-[#DFBA63]" />
              <span className="h-px w-12 bg-[#C9A24B]/40" />
            </div>
          </div>

          {/* منطقة الآية/الآيات بخط الشمرلي والترجمة الإنجليزية أسفلها */}
          <div className="flex-1 flex flex-col items-center justify-center gap-3 my-0.5">
            {isLoadingGlyphs ? (
              <div className="py-8 flex flex-col items-center gap-2 text-[#DFBA63]">
                <Loader2 className="w-6 h-6 animate-spin" />
                <span className="text-xs text-[#F7EEDB]/75">
                  جاري تحميل {selectedAyahCount > 1 ? 'الآيات' : 'الآية'} بالشمرلي...
                </span>
              </div>
            ) : allReadyGlyphs ? (
              <div
                dir="rtl"
                data-no-safe-scroll-pad="true"
                className="w-full text-center leading-[1.78] break-words px-1 max-h-[260px] overflow-y-auto"
                style={{
                  color: '#F7EEDB',
                  fontSize: previewGlyphFontSize,
                }}
              >
                {glyphResults.map((res, rIdx) =>
                  res.status === 'ready' ? (
                    <React.Fragment key={res.key || rIdx}>
                      {res.segments.map((seg, sIdx) => (
                        <span
                          key={`${seg.fontFile}-${sIdx}`}
                          style={{ fontFamily: `"${seg.fontFamily}"` }}
                        >
                          {seg.text}
                        </span>
                      ))}
                      {rIdx < glyphResults.length - 1 && ' '}
                    </React.Fragment>
                  ) : null
                )}
              </div>
            ) : allCropGlyphs ? (
              <div data-no-safe-scroll-pad="true" className="w-full flex flex-col items-center justify-center gap-1.5 px-1 py-1 max-h-[260px] overflow-y-auto">
                {glyphResults.map((res, idx) =>
                  res.status === 'crop' ? (
                    <img
                      key={res.key || idx}
                      src={res.crop.dataUrl}
                      alt={`${surahDisplay} — الآية ${toArabicDigits(ayahNumbers[idx])}`}
                      draggable={false}
                      className="max-w-full w-auto object-contain select-none"
                      style={{ maxHeight: cropStripMaxHeight }}
                    />
                  ) : null
                )}
              </div>
            ) : hasGlyphError ? (
              <div
                dir="rtl"
                className="w-full rounded-2xl border px-3.5 py-4 text-center space-y-1.5"
                style={{
                  borderColor: 'rgba(201,162,75,0.42)',
                  backgroundColor: 'rgba(201,162,75,0.08)',
                }}
              >
                <div className="flex items-center justify-center gap-1.5 text-[#DFBA63]">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span className="text-xs sm:text-[13px] font-bold">
                    تعذّر تحميل رسم الآية حالياً
                  </span>
                </div>
                <p className="text-[11px] leading-relaxed text-[#F7EEDB]/80">
                  تحقّق من الاتصال بالإنترنت وحاول مرة أخرى.
                </p>
              </div>
            ) : (
              <div data-no-safe-scroll-pad="true" className="w-full flex flex-col items-center justify-center gap-1.5 px-1 max-h-[260px] overflow-y-auto">
                {glyphResults.map((res, idx) =>
                  res.status === 'ready' ? (
                    <div
                      key={res.key || idx}
                      dir="rtl"
                      className="w-full text-center leading-[1.7] text-[#F7EEDB]"
                      style={{ fontSize: previewGlyphFontSize }}
                    >
                      {res.segments.map((seg, sIdx) => (
                        <span
                          key={`${seg.fontFile}-${sIdx}`}
                          style={{ fontFamily: `"${seg.fontFamily}"` }}
                        >
                          {seg.text}
                        </span>
                      ))}
                    </div>
                  ) : res.status === 'crop' ? (
                    <img
                      key={res.key || idx}
                      src={res.crop.dataUrl}
                      alt={`${surahDisplay} — الآية ${toArabicDigits(ayahNumbers[idx])}`}
                      draggable={false}
                      className="max-w-full w-auto object-contain select-none"
                      style={{ maxHeight: cropStripMaxHeight }}
                    />
                  ) : null
                )}
              </div>
            )}

            {/* الترجمة الإنجليزية الكاملة Sahih International */}
            <div className="w-full text-center space-y-1 pt-1">
              <div className="mx-auto h-px w-16 bg-[#C9A24B]/30 mb-1.5" />
              {isLoadingTranslation ? (
                <p className="text-[11px] text-[#E6D8BE]/60" dir="ltr">
                  Loading Sahih International translation...
                </p>
              ) : combinedTranslation ? (
                <>
                  <p
                    dir="ltr"
                    data-no-safe-scroll-pad="true"
                    className={`leading-relaxed font-serif max-h-[110px] overflow-y-auto px-1 ${
                      selectedAyahCount > 2
                        ? 'text-[11px] sm:text-[11.5px]'
                        : 'text-[12px] sm:text-[13px]'
                    }`}
                    style={{ color: '#E6D8BE' }}
                  >
                    {combinedTranslation}
                  </p>
                  <p
                    dir="ltr"
                    className="text-[10px] tracking-wider uppercase"
                    style={{ color: 'rgba(223,186,99,0.78)' }}
                  >
                    — Sahih International
                  </p>
                </>
              ) : (
                <p className="text-[11px] text-[#E6D8BE]/60" dir="ltr">
                  English translation unavailable offline
                </p>
              )}
            </div>
          </div>

          {/* منطقة القارئ والموجة الصوتية الذهبية المتزامنة مع التلاوة */}
          <div
            className="rounded-2xl border px-3.5 py-2.5 space-y-2"
            style={{
              backgroundColor: 'rgba(255,244,224,0.045)',
              borderColor: 'rgba(201,162,75,0.32)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              {onTogglePlayPause ? (
                <button
                  type="button"
                  data-testid="shamarli-card-play-btn"
                  disabled={videoStep === 'generating'}
                  onPointerDown={(e) => e.stopPropagation()}
                  onTouchStart={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onTogglePlayPause(ayah);
                  }}
                  aria-label={effectivePlaying ? 'إيقاف مؤقت' : 'تشغيل التلاوة'}
                  className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition active:scale-95 cursor-pointer disabled:opacity-50"
                  style={{
                    backgroundColor: '#DFBA63',
                    color: '#1F130D',
                  }}
                >
                  {effectivePlaying ? (
                    <Pause className="w-3.5 h-3.5 fill-current" />
                  ) : (
                    <Play className="w-3.5 h-3.5 fill-current translate-x-[0.5px]" />
                  )}
                </button>
              ) : (
                <span className="w-2 h-2 rounded-full bg-[#DFBA63] shrink-0" />
              )}
              <div className="flex-1 min-w-0 text-center">
                <p
                  dir="rtl"
                  className="text-xs font-bold truncate"
                  style={{ color: '#F7EEDB' }}
                >
                  {activeReciterLabel}
                </p>
                {activeUsedFallback && (
                  <p
                    dir="rtl"
                    className="text-[10px] truncate"
                    style={{ color: 'rgba(223,186,99,0.85)' }}
                  >
                    استُخدم قارئ بديل متاح للمشاركة الصوتية
                  </p>
                )}
              </div>
              {onTogglePlayPause ? (
                <span className="w-8 shrink-0" />
              ) : (
                <span className="w-2 shrink-0" />
              )}
            </div>

            <div
              dir="ltr"
              role="slider"
              aria-label="تقدم التلاوة"
              aria-valuemin={0}
              aria-valuemax={Math.max(1, Math.round(displayDuration))}
              aria-valuenow={Math.round(displayCurrentTime)}
              tabIndex={0}
              onPointerDown={(e) => e.stopPropagation()}
              onTouchStart={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                const rect = e.currentTarget.getBoundingClientRect();
                if (rect.width > 0) {
                  handleSeekRatio((e.clientX - rect.left) / rect.width);
                }
              }}
              className="flex items-center justify-between gap-[2px] h-9 cursor-pointer"
            >
              {waveform.map((amp, idx) => {
                const ratio = idx / Math.max(1, WAVE_BAR_COUNT - 1);
                const played = progress > 0 && ratio <= progress;
                return (
                  <span
                    key={idx}
                    className="flex-1 rounded-full transition-colors duration-100"
                    style={{
                      height: `${Math.max(18, Math.round(amp * 100))}%`,
                      background: played
                        ? 'linear-gradient(180deg, #F0CF7B 0%, #C5963B 100%)'
                        : 'rgba(247,238,219,0.24)',
                    }}
                  />
                );
              })}
            </div>

            <div dir="ltr" className="space-y-1">
              <div className="relative h-1.5 rounded-full bg-[#F7EEDB]/15 overflow-hidden">
                <div
                  className="absolute inset-y-0 left-0 rounded-full bg-[#DFBA63] transition-all duration-100"
                  style={{ width: `${Math.round(progress * 1000) / 10}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[10.5px] font-medium tabular-nums">
                <span style={{ color: '#DFBA63' }}>{formatAudioClock(displayCurrentTime)}</span>
                <span style={{ color: 'rgba(247,238,219,0.72)' }}>
                  {formatAudioClock(displayDuration)}
                </span>
              </div>
            </div>
          </div>

          {/* الشعار الأصلي + عبارة «بواسطة روح وريحان» */}
          <div className="flex items-center justify-center gap-2 pt-0.5">
            <div
              className="w-6 h-6 rounded-full overflow-hidden border shrink-0"
              style={{
                borderColor: 'rgba(201,162,75,0.85)',
                backgroundColor: '#0F3B2E',
              }}
            >
              <img
                src="/logo.png"
                alt="شعار روح وريحان"
                className="w-full h-full object-cover scale-[1.06]"
              />
            </div>
            <span
              className="text-xs font-surah-title font-bold"
              style={{ color: 'rgba(247,238,219,0.9)' }}
            >
              بواسطة روح وريحان
            </span>
          </div>
        </div>
      </div>

      {/* عناصر التحكم الثلاثية الخطوات */}
      {showExportControls && (
        <div
          dir="rtl"
          className="space-y-2.5 max-w-[400px] mx-auto pb-2"
        >
          {/* اختيار مدى الآيات «إلى الآية» */}
          <label className="flex items-center justify-between gap-3 rounded-xl border border-[#d6c9b2]/70 dark:border-white/10 bg-black/5 dark:bg-white/5 px-3 py-2">
            <span className="text-sm font-bold">
              إلى الآية{' '}
              <span className="text-xs font-medium opacity-75">
                ({toArabicDigits(selectedAyahCount)}{' '}
                {selectedAyahCount === 1 ? 'آية واحدة' : 'آيات'})
              </span>
            </span>
            <select
              aria-label="إلى الآية"
              value={selectedEndAyah}
              disabled={videoStep === 'generating'}
              onChange={(e) => setEndAyahSel(Number(e.target.value))}
              onClick={(e) => e.stopPropagation()}
              className="min-h-[40px] rounded-lg border border-[#C9A24B]/60 bg-white dark:bg-[#1e2621] px-3 text-sm font-bold cursor-pointer disabled:opacity-60"
            >
              {Array.from(
                { length: Math.max(1, surahAyahCount - ayahNum + 1) },
                (_, i) => ayahNum + i
              ).map((n) => (
                <option key={n} value={n}>
                  {toArabicDigits(n)}
                  {n === ayahNum ? ' (آية واحدة)' : ''}
                </option>
              ))}
            </select>
          </label>

          {/* الخطوة 1: زر «توليد الفيديو المسموع» */}
          {videoStep === 'idle' && (
            <button
              type="button"
              data-testid="generate-audio-video-btn"
              onClick={(e) => {
                e.stopPropagation();
                void handleStartVideoGeneration();
              }}
              className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-[#1a7f4b] hover:bg-[#15693d] text-white border border-[#C9A24B]/60 text-sm font-extrabold flex items-center justify-center gap-2 shadow-sm transition active:scale-[0.98] cursor-pointer"
            >
              <Clapperboard className="w-4 h-4 text-[#DFBA63]" />
              <span>توليد الفيديو المسموع</span>
            </button>
          )}

          {/* الخطوة 2: شريط التقدم الحقيقي + النسبة + الوقت المنقضي/الكلي + زر «إلغاء التوليد» */}
          {videoStep === 'generating' && (
            <div
              data-testid="video-generation-progress-panel"
              className="rounded-2xl border border-[#C9A24B]/55 bg-[#2B1A12] text-[#F7EEDB] p-3.5 space-y-2.5 shadow-md"
            >
              <div className="flex items-center justify-between gap-2 text-xs font-bold">
                <div className="flex items-center gap-2 min-w-0">
                  <Loader2 className="w-4 h-4 animate-spin text-[#DFBA63] shrink-0" />
                  <span className="truncate">{videoProgress.statusText}</span>
                </div>
                <span dir="ltr" className="text-[#DFBA63] tabular-nums shrink-0">
                  {videoProgress.percent}%
                </span>
              </div>

              <div dir="ltr" className="w-full h-2.5 rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#C5963B] to-[#F0CF7B] transition-all duration-100"
                  style={{ width: `${Math.max(2, Math.min(100, videoProgress.percent))}%` }}
                />
              </div>

              <div
                dir="ltr"
                className="flex items-center justify-between text-[11px] font-semibold tabular-nums text-[#E6D8BE]"
              >
                <span>{formatAudioClock(videoProgress.elapsedSec)}</span>
                <span>{formatAudioClock(videoProgress.totalSec)}</span>
              </div>

              <button
                type="button"
                data-testid="cancel-video-generation-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  handleCancelVideoGeneration();
                }}
                className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-red-400/70 bg-red-950/60 hover:bg-red-900/70 text-red-100 text-xs font-extrabold flex items-center justify-center gap-1.5 transition active:scale-[0.98] cursor-pointer"
              >
                <XCircle className="w-4 h-4 shrink-0" />
                <span>إلغاء التوليد</span>
              </button>
            </div>
          )}

          {/* حالة الخطأ (عدم إنتاج فيديو ناقص أو صامت) */}
          {videoStep === 'error' && (
            <div className="rounded-2xl border border-red-400/60 bg-red-500/10 p-3 space-y-2.5 text-center">
              <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-red-700 dark:text-red-300">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{videoError || 'تعذّر توليد الفيديو المسموع.'}</span>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  void handleStartVideoGeneration();
                }}
                className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-[#1a7f4b] hover:bg-[#15693d] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>إعادة المحاولة</span>
              </button>
            </div>
          )}

          {/* الخطوة 3: بعد اكتمال التوليد فقط — معاينة + ثلاثة خيارات واضحة: «مشاركة»، «تنزيل»، «إعادة التوليد» */}
          {videoStep === 'done' && generatedVideo && generatedVideoUrl && (
            <div
              data-testid="video-generation-done-panel"
              className="rounded-2xl border border-[#1a7f4b]/50 bg-[#1a7f4b]/8 p-3 space-y-3"
            >
              <div className="flex items-center justify-between gap-2 text-xs font-extrabold text-[#1a7f4b] dark:text-[#6EE7B7]">
                <span className="flex items-center gap-1.5 min-w-0">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span className="truncate">
                    الفيديو جاهز ({generatedVideo.resolvedReciterName})
                  </span>
                </span>
                <span dir="ltr" className="tabular-nums opacity-85 shrink-0">
                  1080×1920 • {formatAudioClock(generatedVideo.duration)}
                </span>
              </div>

              <div className="rounded-xl overflow-hidden border border-[#C9A24B]/45 bg-[#120A06] flex justify-center">
                <video
                  src={generatedVideoUrl}
                  controls
                  playsInline
                  className="max-h-[240px] w-auto object-contain"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  data-testid="video-share-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    void handleShareGeneratedVideo();
                  }}
                  className="min-h-[46px] px-2 py-2 rounded-xl bg-[#1a7f4b] hover:bg-[#15693d] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition active:scale-[0.98] cursor-pointer"
                >
                  <Share2 className="w-4 h-4 shrink-0" />
                  <span>مشاركة</span>
                </button>

                <button
                  type="button"
                  data-testid="video-download-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDownloadGeneratedVideo();
                  }}
                  className="min-h-[46px] px-2 py-2 rounded-xl bg-[#2B1A12] hover:bg-[#3A2419] text-[#F7EEDB] border border-[#C9A24B]/65 text-xs font-extrabold flex items-center justify-center gap-1.5 transition active:scale-[0.98] cursor-pointer"
                >
                  <Download className="w-4 h-4 text-[#DFBA63] shrink-0" />
                  <span>تنزيل</span>
                </button>

                <button
                  type="button"
                  data-testid="video-regenerate-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRegenerateVideo();
                  }}
                  className="min-h-[46px] px-2 py-2 rounded-xl border border-[#C9A24B]/70 bg-white/80 dark:bg-[#1e2621] text-[#2B1A12] dark:text-[#F7EEDB] text-xs font-extrabold flex items-center justify-center gap-1 transition active:scale-[0.98] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                  <span>إعادة التوليد</span>
                </button>
              </div>
            </div>
          )}

          {/* مشاركة نصية مساعدة */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              void handleShareText();
            }}
            className="w-full min-h-[46px] px-3 py-2 rounded-xl bg-[#2B1A12] hover:bg-[#3A2419] text-[#F7EEDB] border border-[#C9A24B]/50 font-bold text-sm flex items-center justify-center gap-2 transition active:scale-[0.99] cursor-pointer"
          >
            <Share2 className="w-4 h-4 text-[#DFBA63]" />
            <span>مشاركة نصية</span>
          </button>

          {actionNotice && (
            <p className="text-[11.5px] font-semibold text-center text-[#5b665f] dark:text-[#d6c9b2]">
              {actionNotice}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
