import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Repeat,
  Play,
  Pause,
  RotateCcw,
  Eye,
  EyeOff,
  SlidersHorizontal,
  ChevronRight,
  ChevronLeft,
  Maximize2,
  Minimize2,
  CheckCircle2,
  BookOpen,
  Award,
  FileText,
  Image as ImageIcon,
  ListChecks,
  Plus,
  Trash2,
  Target,
  ArrowRight,
  Volume2,
  Search
} from 'lucide-react';
import { RuhCardEmblem } from './RuhCardEmblem';
import { Reciter } from '../types/quran';
import { RECITERS } from '../data/reciters';
import { PAGES_META } from '../data/pages-meta';
import { SURAHS_LIST } from '../data/surahs-list';
import { toArabicDigits } from '../utils/arabicNumbers';
import { normalizeArabic } from '../utils/arabicSearch';
import { PageAyah, getAyahsForPage } from '../utils/pageAyahs';
import {
  getRecitedPages,
  markPageAsRecited,
  unmarkPageAsRecited,
  getSurahAudioProgress
} from '../utils/surahProgress';

export const MEMORIZATION_PLAN_STORAGE_KEY = 'rwr_memorization_plan_v1';
const SELECTED_SURAHS_STORAGE_KEY = 'rwr_memorization_selected_surahs_v1';
const DAILY_PROGRESS_STORAGE_KEY = 'rwr_memorization_daily_progress_v1';

export interface SavedMemorizationPlan {
  surahNumber: number;
  pageNumber: number;
  startAyah: number;
  endAyah: number;
  dailyGoalType: 'half_page' | 'one_page' | 'two_pages' | 'five_ayahs' | 'ten_ayahs';
  repeatLimit: number;
  pauseDuration: number;
  reciterId: string;
  displayStyle: 'interactive' | 'image';
}

interface SelectedSurahPlanItem {
  surahNumber: number;
  startAyah: number;
  endAyah: number;
}

interface DailyMemorizationProgress {
  dateKey: string;
  completedUnits: number;
}

const DEFAULT_MEMORIZATION_PLAN: SavedMemorizationPlan = {
  surahNumber: 1,
  pageNumber: 1,
  startAyah: 1,
  endAyah: 7,
  dailyGoalType: 'one_page',
  repeatLimit: 3,
  pauseDuration: 3,
  reciterId: RECITERS[0].id,
  displayStyle: 'interactive'
};

export function loadMemorizationPlan(fallbackPage: number = 1): SavedMemorizationPlan {
  try {
    const raw = localStorage.getItem(MEMORIZATION_PLAN_STORAGE_KEY);
    if (!raw) {
      const meta = PAGES_META[fallbackPage - 1] || PAGES_META[0];
      return {
        ...DEFAULT_MEMORIZATION_PLAN,
        pageNumber: fallbackPage,
        surahNumber: meta.surahNumber,
        startAyah: meta.firstAyah || 1,
        endAyah: meta.lastAyah || 7
      };
    }
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_MEMORIZATION_PLAN, ...parsed };
  } catch {
    return DEFAULT_MEMORIZATION_PLAN;
  }
}

export function saveMemorizationPlan(plan: SavedMemorizationPlan): void {
  try {
    localStorage.setItem(MEMORIZATION_PLAN_STORAGE_KEY, JSON.stringify(plan));
  } catch (err) {
    console.warn('Failed to save memorization plan:', err);
  }
}

function getTodayDateKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function loadSelectedSurahsList(initialSurahNumber: number): SelectedSurahPlanItem[] {
  const defaultNumbers = Array.from(new Set([initialSurahNumber || 1, 1, 67, 18, 36, 112]));
  const buildDefaultList = () =>
    defaultNumbers.map((num) => {
      const meta = SURAHS_LIST.find((s) => s.number === num) || SURAHS_LIST[0];
      const firstPageMeta = PAGES_META[meta.startPage - 1];
      const defaultEnd =
        firstPageMeta && firstPageMeta.surahNumber === meta.number && firstPageMeta.lastAyah
          ? Math.min(meta.numberOfAyahs, firstPageMeta.lastAyah)
          : Math.min(meta.numberOfAyahs, 10);
      return {
        surahNumber: meta.number,
        startAyah: 1,
        endAyah: Math.max(1, defaultEnd)
      };
    });

  try {
    const raw = localStorage.getItem(SELECTED_SURAHS_STORAGE_KEY);
    if (!raw) return buildDefaultList();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return buildDefaultList();
    return parsed
      .filter((item) => item && typeof item.surahNumber === 'number')
      .map((item) => {
        const meta = SURAHS_LIST.find((s) => s.number === item.surahNumber) || SURAHS_LIST[0];
        const start = Math.max(1, Math.min(meta.numberOfAyahs, Number(item.startAyah) || 1));
        const end = Math.max(start, Math.min(meta.numberOfAyahs, Number(item.endAyah) || meta.numberOfAyahs));
        return {
          surahNumber: meta.number,
          startAyah: start,
          endAyah: end
        };
      });
  } catch {
    return buildDefaultList();
  }
}

function saveSelectedSurahsList(items: SelectedSurahPlanItem[]): void {
  try {
    localStorage.setItem(SELECTED_SURAHS_STORAGE_KEY, JSON.stringify(items));
  } catch (err) {
    console.warn('Failed to save selected surahs list:', err);
  }
}

function loadDailyProgress(): DailyMemorizationProgress {
  const today = getTodayDateKey();
  try {
    const raw = localStorage.getItem(DAILY_PROGRESS_STORAGE_KEY);
    if (!raw) return { dateKey: today, completedUnits: 0 };
    const parsed = JSON.parse(raw);
    if (parsed && parsed.dateKey === today && typeof parsed.completedUnits === 'number') {
      return { dateKey: today, completedUnits: Math.max(0, parsed.completedUnits) };
    }
    return { dateKey: today, completedUnits: 0 };
  } catch {
    return { dateKey: today, completedUnits: 0 };
  }
}

function saveDailyProgress(progress: DailyMemorizationProgress): void {
  try {
    localStorage.setItem(DAILY_PROGRESS_STORAGE_KEY, JSON.stringify(progress));
  } catch (err) {
    console.warn('Failed to save daily memorization progress:', err);
  }
}

interface MemorizationModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentPage: number;
  onSelectPage: (p: number) => void;
  isOnline: boolean;
}

export const MemorizationModal: React.FC<MemorizationModalProps> = ({
  isOpen,
  onClose,
  currentPage,
  onSelectPage
}) => {
  const initialPlan = loadMemorizationPlan(currentPage);

  const [activeTab, setActiveTab] = useState<'plans' | 'session'>('plans');
  const [selectedPage, setSelectedPage] = useState<number>(initialPlan.pageNumber || currentPage);
  const [startAyah, setStartAyah] = useState<number>(initialPlan.startAyah);
  const [endAyah, setEndAyah] = useState<number>(initialPlan.endAyah);
  const [dailyGoalType, setDailyGoalType] = useState<SavedMemorizationPlan['dailyGoalType']>(
    initialPlan.dailyGoalType
  );
  const [repeatLimit, setRepeatLimit] = useState<number>(initialPlan.repeatLimit);
  const [currentIteration, setCurrentIteration] = useState<number>(1);
  const [pauseDuration, setPauseDuration] = useState<number>(initialPlan.pauseDuration);
  const [isPausing, setIsPausing] = useState<boolean>(false);
  const [pauseCountdown, setPauseCountdown] = useState<number>(0);
  const [selectedReciter, setSelectedReciter] = useState<Reciter>(
    () => RECITERS.find((r) => r.id === initialPlan.reciterId) || RECITERS[0]
  );
  const [reciterSearch, setReciterSearch] = useState<string>('');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isTextHidden, setIsTextHidden] = useState<boolean>(false);
  const [revealedAyahs, setRevealedAyahs] = useState<number[]>([]);
  const [showSettings, setShowSettings] = useState<boolean>(false);
  const [displayStyle, setDisplayStyle] = useState<'interactive' | 'image'>(initialPlan.displayStyle);
  const [viewMode, setViewMode] = useState<'fit' | 'scroll'>('fit');
  const [pageAyahs, setPageAyahs] = useState<PageAyah[]>([]);
  const [recitedPagesSet, setRecitedPagesSet] = useState<Set<number>>(() => getRecitedPages());

  // حالة قائمة السور المختارة وشريط التقدم اليومي في صفحة "خطط الحفظ والمراجعة"
  const [selectedSurahs, setSelectedSurahs] = useState<SelectedSurahPlanItem[]>(() =>
    loadSelectedSurahsList(initialPlan.surahNumber)
  );
  const [surahToAdd, setSurahToAdd] = useState<number>(36);
  const [dailyProgress, setDailyProgress] = useState<DailyMemorizationProgress>(() => loadDailyProgress());

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const pauseTimerRef = useRef<NodeJS.Timeout | null>(null);
  const pendingCustomRangeRef = useRef<{ start: number; end: number; autoPlay?: boolean } | null>(null);

  const pageMeta = PAGES_META[selectedPage - 1] || PAGES_META[0];
  const currentSurahMeta =
    SURAHS_LIST.find((s) => s.number === pageMeta?.surahNumber) || SURAHS_LIST[0];

  // جلب آيات الصفحة الحالية بالرسم العثماني المحلي دون إنترنت مع الحفاظ على نطاق الآيات المحدد
  useEffect(() => {
    if (!isOpen) return;
    let mounted = true;
    setRecitedPagesSet(getRecitedPages());

    getAyahsForPage(selectedPage).then((ayahs) => {
      if (!mounted) return;
      setPageAyahs(ayahs);
      if (ayahs.length > 0) {
        const minAyah = ayahs[0].ayahNumber;
        const maxAyah = ayahs[ayahs.length - 1].ayahNumber;
        const pending = pendingCustomRangeRef.current;

        if (pending) {
          const clampedStart = Math.max(minAyah, Math.min(maxAyah, pending.start));
          const clampedEnd = Math.max(clampedStart, Math.min(maxAyah, pending.end));
          setStartAyah(clampedStart);
          setEndAyah(clampedEnd);
          const shouldPlay = pending.autoPlay;
          pendingCustomRangeRef.current = null;
          if (shouldPlay) {
            setTimeout(() => {
              if (audioRef.current) {
                setIsPlaying(true);
                setIsPausing(false);
                audioRef.current.currentTime = 0;
                audioRef.current.play().catch(() => setIsPlaying(false));
              }
            }, 80);
          }
        } else {
          setStartAyah((prevStart) =>
            prevStart >= minAyah && prevStart <= maxAyah ? prevStart : minAyah
          );
          setEndAyah((prevEnd) =>
            prevEnd >= minAyah && prevEnd <= maxAyah ? prevEnd : maxAyah
          );
        }
      }
    });

    return () => {
      mounted = false;
    };
  }, [isOpen, selectedPage]);

  // حفظ خطة الحفظ تلقائياً عند تغيير الإعدادات دون فقدان التقدم
  useEffect(() => {
    if (!isOpen) return;
    saveMemorizationPlan({
      surahNumber: pageMeta?.surahNumber || 1,
      pageNumber: selectedPage,
      startAyah,
      endAyah,
      dailyGoalType,
      repeatLimit,
      pauseDuration,
      reciterId: selectedReciter.id,
      displayStyle
    });
  }, [
    isOpen,
    pageMeta?.surahNumber,
    selectedPage,
    startAyah,
    endAyah,
    dailyGoalType,
    repeatLimit,
    pauseDuration,
    selectedReciter.id,
    displayStyle
  ]);

  useEffect(() => {
    if (!isOpen) return;
    saveSelectedSurahsList(selectedSurahs);
  }, [isOpen, selectedSurahs]);

  const incrementDailyProgress = (amount: number = 1) => {
    setDailyProgress((prev) => {
      const today = getTodayDateKey();
      const base = prev.dateKey === today ? prev.completedUnits : 0;
      const updated = { dateKey: today, completedUnits: base + amount };
      saveDailyProgress(updated);
      return updated;
    });
  };

  const audioUrl = selectedReciter.getPageAudioUrl(selectedPage, pageMeta?.surahNumber || 1);

  const startPlayback = () => {
    if (!audioRef.current) return;
    setIsPlaying(true);
    setIsPausing(false);
    audioRef.current.currentTime = 0;
    audioRef.current.play().catch(() => setIsPlaying(false));
  };

  const stopPlayback = () => {
    if (audioRef.current) audioRef.current.pause();
    if (pauseTimerRef.current) {
      clearInterval(pauseTimerRef.current);
      pauseTimerRef.current = null;
    }
    setIsPlaying(false);
    setIsPausing(false);
  };

  useEffect(() => {
    if (!isOpen) {
      stopPlayback();
    }
  }, [isOpen]);

  useEffect(() => {
    return () => {
      if (pauseTimerRef.current) {
        clearInterval(pauseTimerRef.current);
        pauseTimerRef.current = null;
      }
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  const resetSession = () => {
    stopPlayback();
    setCurrentIteration(1);
    setRevealedAyahs([]);
  };

  const handleAudioEnded = () => {
    if (repeatLimit === 0 || currentIteration < repeatLimit) {
      if (pauseDuration > 0) {
        setIsPausing(true);
        setPauseCountdown(pauseDuration);

        let countdown = pauseDuration;
        if (pauseTimerRef.current) {
          clearInterval(pauseTimerRef.current);
          pauseTimerRef.current = null;
        }
        pauseTimerRef.current = setInterval(() => {
          countdown -= 1;
          setPauseCountdown(countdown);
          if (countdown <= 0) {
            if (pauseTimerRef.current) {
              clearInterval(pauseTimerRef.current);
              pauseTimerRef.current = null;
            }
            setIsPausing(false);
            setCurrentIteration((prev) => prev + 1);
            if (audioRef.current) {
              audioRef.current.currentTime = 0;
              audioRef.current.play().catch(() => setIsPlaying(false));
            }
          }
        }, 1000);
      } else {
        setCurrentIteration((prev) => prev + 1);
        if (audioRef.current) {
          audioRef.current.currentTime = 0;
          audioRef.current.play().catch(() => setIsPlaying(false));
        }
      }
    } else {
      setIsPlaying(false);
      setCurrentIteration(1);
      // تسجيل إتمام الصفحة في سجل الحفظ والتسميع والورد اليومي عند اكتمال التكرارات
      const updated = markPageAsRecited(selectedPage);
      setRecitedPagesSet(new Set(updated));
      incrementDailyProgress(1);
    }
  };

  const handlePageSelect = (newPage: number) => {
    const clamped = Math.max(1, Math.min(604, newPage));
    stopPlayback();
    setCurrentIteration(1);
    setRevealedAyahs([]);
    setSelectedPage(clamped);
    onSelectPage(clamped);
  };

  const handleSurahSelect = (surahNum: number) => {
    const found = SURAHS_LIST.find((s) => s.number === surahNum);
    if (found) {
      handlePageSelect(found.startPage);
    }
  };

  // بدء جلسة الحفظ مع التركيز المباشر على السورة والآيات المحددة
  const handleStartFocusedSession = (
    targetSurahNum?: number,
    targetStartAyah?: number,
    targetEndAyah?: number
  ) => {
    stopPlayback();
    setCurrentIteration(1);
    setRevealedAyahs([]);
    setDisplayStyle('interactive');

    if (targetSurahNum) {
      const surahMeta = SURAHS_LIST.find((s) => s.number === targetSurahNum);
      if (surahMeta) {
        const sAyah = targetStartAyah ?? 1;
        const eAyah = Math.max(sAyah, targetEndAyah ?? surahMeta.numberOfAyahs);

        // العثور على الصفحة التي تضم بداية الآيات المحددة داخل السورة
        const matchingPage =
          PAGES_META.find(
            (pm) =>
              pm.surahNumber === targetSurahNum &&
              pm.firstAyah !== undefined &&
              pm.lastAyah !== undefined &&
              sAyah >= pm.firstAyah &&
              sAyah <= pm.lastAyah
          )?.page || surahMeta.startPage;

        if (matchingPage === selectedPage) {
          if (pageAyahs.length > 0) {
            const minA = pageAyahs[0].ayahNumber;
            const maxA = pageAyahs[pageAyahs.length - 1].ayahNumber;
            setStartAyah(Math.max(minA, Math.min(maxA, sAyah)));
            setEndAyah(Math.max(minA, Math.min(maxA, eAyah)));
          } else {
            setStartAyah(sAyah);
            setEndAyah(eAyah);
          }
          setActiveTab('session');
          setTimeout(() => startPlayback(), 50);
          return;
        } else {
          pendingCustomRangeRef.current = { start: sAyah, end: eAyah, autoPlay: true };
          setSelectedPage(matchingPage);
          onSelectPage(matchingPage);
          setActiveTab('session');
          return;
        }
      }
    }

    setActiveTab('session');
    setTimeout(() => startPlayback(), 50);
  };

  const handleAddSelectedSurah = () => {
    const meta = SURAHS_LIST.find((s) => s.number === surahToAdd);
    if (!meta) return;
    if (selectedSurahs.some((item) => item.surahNumber === meta.number)) return;
    const firstPageMeta = PAGES_META[meta.startPage - 1];
    const defaultEnd =
      firstPageMeta && firstPageMeta.surahNumber === meta.number && firstPageMeta.lastAyah
        ? Math.min(meta.numberOfAyahs, firstPageMeta.lastAyah)
        : Math.min(meta.numberOfAyahs, 10);

    setSelectedSurahs((prev) => [
      ...prev,
      {
        surahNumber: meta.number,
        startAyah: 1,
        endAyah: Math.max(1, defaultEnd)
      }
    ]);
  };

  const handleRemoveSelectedSurah = (surahNum: number) => {
    setSelectedSurahs((prev) => prev.filter((item) => item.surahNumber !== surahNum));
  };

  const handleUpdateSurahAyahRange = (surahNum: number, newStart: number, newEnd: number) => {
    const meta = SURAHS_LIST.find((s) => s.number === surahNum);
    const maxAyahs = meta?.numberOfAyahs || 286;
    const clampedStart = Math.max(1, Math.min(maxAyahs, newStart));
    const clampedEnd = Math.max(clampedStart, Math.min(maxAyahs, newEnd));
    setSelectedSurahs((prev) =>
      prev.map((item) =>
        item.surahNumber === surahNum
          ? { ...item, startAyah: clampedStart, endAyah: clampedEnd }
          : item
      )
    );
  };

  const handleTogglePageMemorized = () => {
    if (recitedPagesSet.has(selectedPage)) {
      const updated = unmarkPageAsRecited(selectedPage);
      setRecitedPagesSet(new Set(updated));
    } else {
      const updated = markPageAsRecited(selectedPage);
      setRecitedPagesSet(new Set(updated));
      incrementDailyProgress(1);
    }
  };

  const toggleRevealSingleAyah = (ayahNum: number) => {
    if (revealedAyahs.includes(ayahNum)) {
      setRevealedAyahs(revealedAyahs.filter((n) => n !== ayahNum));
    } else {
      setRevealedAyahs([...revealedAyahs, ayahNum]);
    }
  };

  if (!isOpen) return null;

  const surahProgress = getSurahAudioProgress(
    pageMeta?.surahNumber || 1,
    pageMeta?.surahName || 'الفاتحة'
  );
  const isCurrentPageMemorized = recitedPagesSet.has(selectedPage);
  const totalMemorizedPagesCount = recitedPagesSet.size;

  const filteredAyahs = pageAyahs.filter(
    (a) => a.ayahNumber >= startAyah && a.ayahNumber <= endAyah
  );
  const displayedAyahs = filteredAyahs.length > 0 ? filteredAyahs : pageAyahs;

  const pad = String(selectedPage).padStart(3, '0');
  const imageUrl = `https://files.quran.app/hafs/madani/width_1024/page${pad}.png`;

  const dailyGoalLabels: Record<SavedMemorizationPlan['dailyGoalType'], string> = {
    half_page: 'نصف صفحة يومياً',
    one_page: 'صفحة واحدة يومياً',
    two_pages: 'صفحتان يومياً',
    five_ayahs: '٥ آيات يومياً',
    ten_ayahs: '١٠ آيات يومياً'
  };

  const dailyGoalTargetUnits: Record<SavedMemorizationPlan['dailyGoalType'], number> = {
    half_page: 1,
    one_page: 1,
    two_pages: 2,
    five_ayahs: 1,
    ten_ayahs: 2
  };

  const targetUnitsToday = dailyGoalTargetUnits[dailyGoalType] || 1;
  const completedUnitsToday = dailyProgress.completedUnits + (isCurrentPageMemorized ? 1 : 0);
  const dailyProgressPercent = Math.min(
    100,
    Math.round((completedUnitsToday / targetUnitsToday) * 100)
  );

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 bg-[#F6F2E9] dark:bg-[#0C1815] text-[#1C1B18] dark:text-[#F6F2E9] font-sans overflow-y-auto overflow-x-hidden flex flex-col animate-fade-in select-none"
      role="dialog"
      aria-modal="true"
      aria-labelledby="memorization-modal-title"
    >
      <audio
        ref={audioRef}
        src={audioUrl}
        onEnded={handleAudioEnded}
        onError={() => setIsPlaying(false)}
      />

      {/* 1. الشريط العلوي الثابت للصفحة المستقلة (Sticky Technical Page Header) */}
      <header className="sticky top-0 z-30 bg-[#0F2E26]/95 dark:bg-[#071D15]/95 backdrop-blur-md border-b border-[#D8D1C0] text-[#F6F2E9] shadow-md shrink-0">
        <div className="max-w-4xl mx-auto px-3 sm:px-6 py-2.5 space-y-2.5">
          {/* الصف الأول: زر العودة + عنوان الصفحة + زر الإعدادات */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <button
                type="button"
                onClick={() => {
                  stopPlayback();
                  onClose();
                }}
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-[#F6F2E9] border border-[#C59B27]/55 text-xs font-bold flex items-center gap-1.5 transition active:scale-95 rwr-focus shrink-0"
                title="العودة وحفظ التقدم"
                aria-label="العودة"
              >
                <ArrowRight className="w-4 h-4 shrink-0" />
                <span>العودة</span>
              </button>

              <RuhCardEmblem variant="hifz-crown" size="sm" className="hidden xs:inline-flex shrink-0" />

              <div className="min-w-0">
                <h1
                  id="memorization-modal-title"
                  className="font-bold text-sm sm:text-base text-[#F6F2E9] font-surah-title truncate"
                >
                  مساعد الحفظ والمراجعة والتسميع
                </h1>
                <p className="text-[11px] text-[#B8B3A6] font-medium truncate">
                  سورة {pageMeta?.surahName} • ص {toArabicDigits(selectedPage)} • الآيات ({toArabicDigits(startAyah)}–{toArabicDigits(endAyah)})
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setShowSettings(!showSettings)}
                className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition active:scale-95 rwr-focus ${
                  showSettings
                    ? 'bg-[#C59B27] text-[#0F2E26] border-[#C59B27] shadow-xs'
                    : 'bg-[#142621] hover:bg-[#059669]/40 text-[#F6F2E9] border-[#C59B27]/55'
                }`}
                title="فتح أو إغلاق الضبط التقني لخطة الحفظ"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                <span>{showSettings ? 'إخفاء الإعدادات' : 'إعدادات الحفظ'}</span>
              </button>
            </div>
          </div>

          {/* الصف الثاني: شريط التبويب الموحد (جلسة الحفظ والتسميع / خطط الحفظ والمراجعة) */}
          <div className="grid grid-cols-2 gap-1.5 w-full bg-[#142621] p-1 rounded-2xl border border-[#D8D1C0]">
            <button
              type="button"
              onClick={() => setActiveTab('session')}
              className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition rwr-focus ${
                activeTab === 'session'
                  ? 'bg-[#059669] text-[#F6F2E9] border border-[#C59B27]/55 shadow-xs'
                  : 'text-[#B8B3A6] hover:text-[#F6F2E9] hover:bg-white/5'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0 text-[#C59B27]" />
              <span>جلسة الحفظ والتسميع ({toArabicDigits(displayedAyahs.length)} آيات)</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('plans')}
              className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition rwr-focus ${
                activeTab === 'plans'
                  ? 'bg-[#059669] text-[#F6F2E9] border border-[#C59B27]/55 shadow-xs'
                  : 'text-[#B8B3A6] hover:text-[#F6F2E9] hover:bg-white/5'
              }`}
            >
              <ListChecks className="w-3.5 h-3.5 shrink-0 text-[#C59B27]" />
              <span>خطط الحفظ والمراجعة</span>
            </button>
          </div>
        </div>
      </header>

      {/* 2. المحتوى الرئيسي للصفحة بتمرير كامل ومريح دون أي تكديس */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-4">
        
        {/* أ. بطاقة المؤشرات التقنية السريعة وحالة حفظ الصفحة */}
        <section
          aria-label="ملخص تقدم الحفظ والهدف اليومي"
          className="rounded-2xl bg-[#FAF7F0] dark:bg-[#0F2E26] border border-[#D8D1C0] dark:border-[#243B34] p-3 sm:p-4 shadow-xs"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="grid grid-cols-3 gap-2 flex-1 text-center sm:text-right">
              <div className="bg-[#F6F2E9] dark:bg-[#0C1815] rounded-xl p-2 border border-[#D8D1C0] dark:border-[#243B34]">
                <span className="block text-[10px] text-[#545149] dark:text-[#B8B3A6] font-semibold">
                  تقدم سورة {pageMeta?.surahName}
                </span>
                <strong className="text-xs sm:text-sm font-bold text-[#059669] dark:text-[#D4AF47] flex items-center justify-center sm:justify-start gap-1 mt-0.5">
                  <Award className="w-3.5 h-3.5 shrink-0" />
                  <span>{toArabicDigits(surahProgress.percent)}٪</span>
                </strong>
              </div>

              <div className="bg-[#F6F2E9] dark:bg-[#0C1815] rounded-xl p-2 border border-[#D8D1C0] dark:border-[#243B34]">
                <span className="block text-[10px] text-[#545149] dark:text-[#B8B3A6] font-semibold">
                  المحفوظ الكلي
                </span>
                <strong className="text-xs sm:text-sm font-bold text-[#0F2E26] dark:text-[#F6F2E9] block mt-0.5">
                  {toArabicDigits(totalMemorizedPagesCount)} ص <span className="text-[10px] font-normal opacity-75">/ ٦٠٤</span>
                </strong>
              </div>

              <div className="bg-[#F6F2E9] dark:bg-[#0C1815] rounded-xl p-2 border border-[#D8D1C0] dark:border-[#243B34]">
                <span className="block text-[10px] text-[#545149] dark:text-[#B8B3A6] font-semibold">
                  الهدف اليومي
                </span>
                <strong className="text-xs sm:text-sm font-bold text-[#059669] dark:text-[#D4AF47] block mt-0.5 truncate">
                  {dailyGoalLabels[dailyGoalType]}
                </strong>
              </div>
            </div>

            <button
              type="button"
              onClick={handleTogglePageMemorized}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold border transition flex items-center justify-center gap-1.5 shrink-0 rwr-focus ${
                isCurrentPageMemorized
                  ? 'bg-[#059669] text-[#F6F2E9] border-[#059669] shadow-xs'
                  : 'bg-[#F6F2E9] dark:bg-[#0C1815] text-[#0F2E26] dark:text-[#D4AF47] border-[#D8D1C0] dark:border-[#D4AF47]/40 hover:border-[#059669]'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{isCurrentPageMemorized ? 'تم حفظ هذه الصفحة ✓' : 'تحديد الصفحة كمحفوظة'}</span>
            </button>
          </div>
        </section>

        {/* ب. بطاقة الضبط التقني لخطة الحفظ (تظهر بانسيابية داخل الصفحة دون تكديس أو اقتطاع) */}
        {showSettings && (
          <section
            aria-label="إعدادات خطة الحفظ والتكرار"
            className="rounded-2xl bg-[#FAF7F0] dark:bg-[#0F2E26] border-2 border-[#D8D1C0] dark:border-[#D4AF47]/40 p-4 sm:p-5 space-y-4 text-xs shadow-md animate-fade-in"
          >
            <div className="flex items-center justify-between border-b border-[#D8D1C0] dark:border-[#243B34] pb-2.5">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#059669] dark:text-[#D4AF47]" />
                <h2 className="font-bold text-sm text-[#0F2E26] dark:text-[#F6F2E9]">
                  الضبط التقني لخطة الحفظ والتكرار الصوتي
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                className="px-3 py-1 rounded-xl bg-[#059669] text-[#F6F2E9] font-bold text-[11px] hover:bg-[#047857] transition"
              >
                تم الضبط ✓
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* ١. اختيار السورة */}
              <div>
                <label htmlFor="mem-surah-select" className="block text-[#545149] dark:text-[#B8B3A6] mb-1 text-[11px] font-bold">
                  ١. اختيار السورة:
                </label>
                <select
                  id="mem-surah-select"
                  value={currentSurahMeta.number}
                  onChange={(e) => handleSurahSelect(Number(e.target.value))}
                  className="w-full min-h-[40px] bg-[#F6F2E9] dark:bg-[#0C1815] border border-[#D8D1C0] dark:border-[#D4AF47]/40 rounded-xl px-3 py-2 text-[#0F2E26] dark:text-[#F6F2E9] font-bold text-xs focus:outline-none rwr-focus"
                >
                  {SURAHS_LIST.map((s) => (
                    <option key={s.number} value={s.number}>
                      {toArabicDigits(s.number)}. سورة {s.name} (ص {toArabicDigits(s.startPage)})
                    </option>
                  ))}
                </select>
              </div>

              {/* ٢. اختيار الصفحة */}
              <div>
                <label htmlFor="mem-page-select" className="block text-[#545149] dark:text-[#B8B3A6] mb-1 text-[11px] font-bold">
                  ٢. اختيار الصفحة (١–٦٠٤):
                </label>
                <select
                  id="mem-page-select"
                  value={selectedPage}
                  onChange={(e) => handlePageSelect(Number(e.target.value))}
                  className="w-full min-h-[40px] bg-[#F6F2E9] dark:bg-[#0C1815] border border-[#D8D1C0] dark:border-[#D4AF47]/40 rounded-xl px-3 py-2 text-[#0F2E26] dark:text-[#F6F2E9] font-bold text-xs focus:outline-none rwr-focus"
                >
                  {PAGES_META.map((pm) => (
                    <option key={pm.page} value={pm.page}>
                      صفحة {toArabicDigits(pm.page)} (سورة {pm.surahName})
                    </option>
                  ))}
                </select>
              </div>

              {/* ٣. الهدف اليومي للحفظ */}
              <div>
                <label htmlFor="mem-goal-select" className="block text-[#545149] dark:text-[#B8B3A6] mb-1 text-[11px] font-bold">
                  ٣. الهدف اليومي للحفظ:
                </label>
                <select
                  id="mem-goal-select"
                  value={dailyGoalType}
                  onChange={(e) =>
                    setDailyGoalType(e.target.value as SavedMemorizationPlan['dailyGoalType'])
                  }
                  className="w-full min-h-[40px] bg-[#F6F2E9] dark:bg-[#0C1815] border border-[#D8D1C0] dark:border-[#D4AF47]/40 rounded-xl px-3 py-2 text-[#0F2E26] dark:text-[#F6F2E9] font-bold text-xs focus:outline-none rwr-focus"
                >
                  <option value="half_page">نصف صفحة يومياً</option>
                  <option value="one_page">صفحة واحدة يومياً (مستحسن)</option>
                  <option value="two_pages">صفحتان يومياً (مراجعة مكثفة)</option>
                  <option value="five_ayahs">٥ آيات يومياً</option>
                  <option value="ten_ayahs">١٠ آيات يومياً</option>
                </select>
              </div>
            </div>

            {/* نطاق الآيات والتكرار والقارئ */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-3 border-t border-[#D8D1C0] dark:border-[#243B34]">
              <div>
                <label htmlFor="mem-start-ayah" className="block text-[#545149] dark:text-[#B8B3A6] mb-1 text-[11px] font-bold">
                  من الآية:
                </label>
                <select
                  id="mem-start-ayah"
                  value={startAyah}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setStartAyah(val);
                    if (val > endAyah) setEndAyah(val);
                  }}
                  className="w-full min-h-[40px] bg-[#F6F2E9] dark:bg-[#0C1815] border border-[#D8D1C0] dark:border-[#D4AF47]/40 rounded-xl px-2.5 py-2 text-[#0F2E26] dark:text-[#F6F2E9] font-bold text-xs focus:outline-none rwr-focus"
                >
                  {pageAyahs.map((a) => (
                    <option key={`start-${a.surahNumber}-${a.ayahNumber}`} value={a.ayahNumber}>
                      آية {toArabicDigits(a.ayahNumber)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="mem-end-ayah" className="block text-[#545149] dark:text-[#B8B3A6] mb-1 text-[11px] font-bold">
                  إلى الآية:
                </label>
                <select
                  id="mem-end-ayah"
                  value={endAyah}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setEndAyah(val);
                    if (val < startAyah) setStartAyah(val);
                  }}
                  className="w-full min-h-[40px] bg-[#F6F2E9] dark:bg-[#0C1815] border border-[#D8D1C0] dark:border-[#D4AF47]/40 rounded-xl px-2.5 py-2 text-[#0F2E26] dark:text-[#F6F2E9] font-bold text-xs focus:outline-none rwr-focus"
                >
                  {pageAyahs.map((a) => (
                    <option key={`end-${a.surahNumber}-${a.ayahNumber}`} value={a.ayahNumber}>
                      آية {toArabicDigits(a.ayahNumber)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="mem-repeat-select" className="block text-[#545149] dark:text-[#B8B3A6] mb-1 text-[11px] font-bold">
                  مرات التكرار:
                </label>
                <select
                  id="mem-repeat-select"
                  value={repeatLimit}
                  onChange={(e) => {
                    stopPlayback();
                    setRepeatLimit(Number(e.target.value));
                  }}
                  className="w-full min-h-[40px] bg-[#F6F2E9] dark:bg-[#0C1815] border border-[#D8D1C0] dark:border-[#D4AF47]/40 rounded-xl px-2.5 py-2 text-[#0F2E26] dark:text-[#F6F2E9] font-bold text-xs focus:outline-none rwr-focus"
                >
                  <option value={2}>مرتان (٢)</option>
                  <option value={3}>٣ مرات (مستحسن)</option>
                  <option value={5}>٥ مرات</option>
                  <option value={7}>٧ مرات</option>
                  <option value={10}>١٠ مرات (إتقان)</option>
                  <option value={0}>تكرار مستمر ∞</option>
                </select>
              </div>

              <div>
                <label htmlFor="mem-pause-select" className="block text-[#545149] dark:text-[#B8B3A6] mb-1 text-[11px] font-bold">
                  سكون الترديد:
                </label>
                <select
                  id="mem-pause-select"
                  value={pauseDuration}
                  onChange={(e) => setPauseDuration(Number(e.target.value))}
                  className="w-full min-h-[40px] bg-[#F6F2E9] dark:bg-[#0C1815] border border-[#D8D1C0] dark:border-[#D4AF47]/40 rounded-xl px-2.5 py-2 text-[#0F2E26] dark:text-[#F6F2E9] font-bold text-xs focus:outline-none rwr-focus"
                >
                  <option value={0}>بدون سكون</option>
                  <option value={3}>٣ ثوانٍ</option>
                  <option value={5}>٥ ثوانٍ</option>
                  <option value={10}>١٠ ثوانٍ</option>
                </select>
              </div>

              <div className="col-span-2 sm:col-span-1 space-y-1.5">
                <label htmlFor="mem-reciter-select" className="block text-[#545149] dark:text-[#B8B3A6] text-[11px] font-bold">
                  القارئ المعلم:
                </label>
                {(() => {
                  const normQ = normalizeArabic(reciterSearch).toLowerCase();
                  const filteredRecs = normQ
                    ? RECITERS.filter(
                        (r) =>
                          normalizeArabic(r.name).toLowerCase().includes(normQ) ||
                          normalizeArabic(r.subname || '').toLowerCase().includes(normQ) ||
                          Boolean(r.moshafType && normalizeArabic(r.moshafType).toLowerCase().includes(normQ))
                      )
                    : RECITERS;
                  return (
                    <>
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-[#059669] pointer-events-none" />
                        <input
                          type="text"
                          value={reciterSearch}
                          onChange={(e) => setReciterSearch(e.target.value)}
                          placeholder="ابحث عن قارئ..."
                          aria-label="بحث عن قارئ"
                          className="w-full h-8 pr-7 pl-7 rounded-lg bg-[#FFFDF8] dark:bg-[#10201C] border border-[#D8D1C0] dark:border-[#243B34] text-[11px] text-[#0F2E26] dark:text-[#F6F2E9] placeholder:text-[#7A7465] focus:outline-none focus:border-[#059669]"
                        />
                        {reciterSearch && (
                          <button
                            type="button"
                            onClick={() => setReciterSearch('')}
                            aria-label="مسح البحث"
                            className="w-6 h-6 rounded text-[#545149] flex items-center justify-center absolute left-1 top-1/2 -translate-y-1/2 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                      {filteredRecs.length === 0 ? (
                        <div className="text-[11px] font-semibold text-[#545149] dark:text-[#B8B3A6] py-1.5 text-center">
                          لا يوجد قارئ مطابق للبحث.
                        </div>
                      ) : (
                        <select
                          id="mem-reciter-select"
                          value={selectedReciter.id}
                          onChange={(e) => {
                            stopPlayback();
                            const r = RECITERS.find((x) => x.id === e.target.value);
                            if (r) setSelectedReciter(r);
                          }}
                          className="w-full min-h-[40px] bg-[#F6F2E9] dark:bg-[#0C1815] border border-[#D8D1C0] dark:border-[#D4AF47]/40 rounded-xl px-2.5 py-2 text-[#0F2E26] dark:text-[#F6F2E9] font-bold text-xs focus:outline-none truncate rwr-focus"
                        >
                          {filteredRecs.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.name}
                            </option>
                          ))}
                        </select>
                      )}
                    </>
                  );
                })()}
              </div>
            </div>
          </section>
        )}

        {/* 3. محتوى التبويبات: إما "خطط الحفظ والمراجعة" أو "جلسة الحفظ والتسميع" */}
        {activeTab === 'plans' ? (
          <div className="space-y-4">
            {/* أ. بطاقة شريط التقدم اليومي والهدف اليومي */}
            <div className="bg-[#FAF7F0] dark:bg-[#0F2E26] border-2 border-[#D8D1C0] dark:border-[#D4AF47]/40 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#059669] text-[#F6F2E9] flex items-center justify-center shrink-0">
                    <Target className="w-4 h-4 text-[#C59B27]" />
                  </div>
                  <div>
                    <h2 className="font-bold text-xs sm:text-sm text-[#0F2E26] dark:text-[#F6F2E9]">
                      شريط التقدم اليومي للحفظ والمراجعة
                    </h2>
                    <p className="text-[11px] text-[#545149] dark:text-[#B8B3A6]">
                      الهدف المحدد: <strong className="text-[#059669] dark:text-[#D4AF47]">{dailyGoalLabels[dailyGoalType]}</strong>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-xl bg-[#F6F2E9] dark:bg-[#0C1815] border border-[#D8D1C0] dark:border-[#D4AF47]/40 text-xs font-bold text-[#059669] dark:text-[#D4AF47]">
                    إنجاز اليوم: {toArabicDigits(dailyProgressPercent)}٪
                  </span>
                  <button
                    type="button"
                    onClick={() => incrementDailyProgress(1)}
                    className="px-3 py-1.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-[#F6F2E9] text-[11px] font-bold transition shadow-xs rwr-focus"
                    title="تسجيل إتمام ورد حفظ أو مراجعة اليوم"
                  >
                    + تسجيل ورد مكتمل
                  </button>
                </div>
              </div>

              {/* شريط التقدم اليومي المرئي */}
              <div className="space-y-1.5">
                <div
                  className="w-full h-3 bg-[#F6F2E9] dark:bg-[#0C1815] rounded-full overflow-hidden border border-[#D8D1C0] dark:border-[#243B34] p-0.5"
                  role="progressbar"
                  aria-valuenow={dailyProgressPercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="شريط التقدم اليومي للحفظ"
                >
                  <div
                    className="h-full rounded-full bg-gradient-to-l from-[#059669] to-[#C59B27] transition-all duration-500"
                    style={{ width: `${Math.max(6, dailyProgressPercent)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-[#545149] dark:text-[#B8B3A6] font-medium">
                  <span>
                    المكتمل اليوم: {toArabicDigits(completedUnitsToday)} من {toArabicDigits(targetUnitsToday)} أوراد
                  </span>
                  <span>
                    إجمالي الصفحات المحفوظة: {toArabicDigits(totalMemorizedPagesCount)} صفحة من ٦٠٤
                  </span>
                </div>
              </div>

              {/* أزرار سريعة لتعديل الهدف اليومي */}
              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#D8D1C0] dark:border-[#243B34]">
                <span className="text-[11px] font-bold text-[#545149] dark:text-[#B8B3A6] ml-1">
                  تغيير الهدف اليومي:
                </span>
                {(
                  [
                    ['five_ayahs', '٥ آيات'],
                    ['ten_ayahs', '١٠ آيات'],
                    ['half_page', 'نصف صفحة'],
                    ['one_page', 'صفحة واحدة'],
                    ['two_pages', 'صفحتان']
                  ] as const
                ).map(([goalKey, label]) => (
                  <button
                    key={goalKey}
                    type="button"
                    onClick={() => setDailyGoalType(goalKey)}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border transition rwr-focus ${
                      dailyGoalType === goalKey
                        ? 'bg-[#059669] text-[#F6F2E9] border-[#059669]'
                        : 'bg-[#F6F2E9] dark:bg-[#0C1815] text-[#0F2E26] dark:text-[#B8B3A6] border-[#D8D1C0] dark:border-[#243B34]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* ب. بطاقة الجلسة الحالية والتركيز على الآيات المحددة */}
            <div className="bg-[#FFFDF8] dark:bg-[#142621] border-2 border-[#D8D1C0] dark:border-[#D4AF47]/40 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#059669] dark:text-[#D4AF47] mb-0.5">
                    <Repeat className="w-3.5 h-3.5 shrink-0" />
                    <span>الورد المحدد حالياً للحفظ والتسميع</span>
                  </span>
                  <h3 className="font-bold text-sm sm:text-base text-[#0F2E26] dark:text-[#F6F2E9] font-surah-title">
                    سورة {pageMeta?.surahName} — صفحة {toArabicDigits(selectedPage)} (الآيات {toArabicDigits(startAyah)} إلى {toArabicDigits(endAyah)})
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() => handleStartFocusedSession()}
                  className="flex items-center gap-1.5 px-4 py-2 bg-[#059669] hover:bg-[#047857] text-[#F6F2E9] font-bold rounded-xl text-xs shadow-md active:scale-95 transition rwr-focus min-h-[40px]"
                >
                  <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                  <span>بدء جلسة الحفظ الآن</span>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2.5 border-t border-[#D8D1C0] dark:border-[#243B34] text-xs">
                <div>
                  <label className="block text-[11px] font-bold text-[#545149] dark:text-[#B8B3A6] mb-1">
                    السورة الحالية:
                  </label>
                  <select
                    value={currentSurahMeta.number}
                    onChange={(e) => handleSurahSelect(Number(e.target.value))}
                    className="w-full min-h-[38px] bg-[#F6F2E9] dark:bg-[#0F2E26] border border-[#D8D1C0] dark:border-[#D4AF47]/40 rounded-xl px-2.5 py-1.5 text-[#0F2E26] dark:text-[#F6F2E9] font-bold text-xs focus:outline-none"
                  >
                    {SURAHS_LIST.map((s) => (
                      <option key={`plan-s-${s.number}`} value={s.number}>
                        {toArabicDigits(s.number)}. سورة {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#545149] dark:text-[#B8B3A6] mb-1">
                    الصفحة (١–٦٠٤):
                  </label>
                  <select
                    value={selectedPage}
                    onChange={(e) => handlePageSelect(Number(e.target.value))}
                    className="w-full min-h-[38px] bg-[#F6F2E9] dark:bg-[#0F2E26] border border-[#D8D1C0] dark:border-[#D4AF47]/40 rounded-xl px-2.5 py-1.5 text-[#0F2E26] dark:text-[#F6F2E9] font-bold text-xs focus:outline-none"
                  >
                    {PAGES_META.map((pm) => (
                      <option key={`plan-p-${pm.page}`} value={pm.page}>
                        ص {toArabicDigits(pm.page)} ({pm.surahName})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#545149] dark:text-[#B8B3A6] mb-1">
                    من الآية:
                  </label>
                  <select
                    value={startAyah}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setStartAyah(val);
                      if (val > endAyah) setEndAyah(val);
                    }}
                    className="w-full min-h-[38px] bg-[#F6F2E9] dark:bg-[#0F2E26] border border-[#D8D1C0] dark:border-[#D4AF47]/40 rounded-xl px-2.5 py-1.5 text-[#0F2E26] dark:text-[#F6F2E9] font-bold text-xs focus:outline-none"
                  >
                    {pageAyahs.map((a) => (
                      <option key={`plan-start-${a.surahNumber}-${a.ayahNumber}`} value={a.ayahNumber}>
                        آية {toArabicDigits(a.ayahNumber)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#545149] dark:text-[#B8B3A6] mb-1">
                    إلى الآية:
                  </label>
                  <select
                    value={endAyah}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setEndAyah(val);
                      if (val < startAyah) setStartAyah(val);
                    }}
                    className="w-full min-h-[38px] bg-[#F6F2E9] dark:bg-[#0F2E26] border border-[#D8D1C0] dark:border-[#D4AF47]/40 rounded-xl px-2.5 py-1.5 text-[#0F2E26] dark:text-[#F6F2E9] font-bold text-xs focus:outline-none"
                  >
                    {pageAyahs.map((a) => (
                      <option key={`plan-end-${a.surahNumber}-${a.ayahNumber}`} value={a.ayahNumber}>
                        آية {toArabicDigits(a.ayahNumber)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* ج. قائمة السُور المُختارة لخطة الحفظ والمراجعة */}
            <div className="bg-[#FAF7F0]/80 dark:bg-[#0F2E26]/80 border-2 border-[#D8D1C0] dark:border-[#243B34] rounded-2xl p-4 sm:p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-bold text-xs sm:text-sm text-[#0F2E26] dark:text-[#F6F2E9] flex items-center gap-1.5">
                    <ListChecks className="w-4 h-4 text-[#059669] dark:text-[#D4AF47]" />
                    <span>قائمة السُور المُختارة للحفظ والمراجعة ({toArabicDigits(selectedSurahs.length)})</span>
                  </h3>
                  <p className="text-[11px] text-[#545149] dark:text-[#B8B3A6]">
                    اختر السور وحدد نطاق الآيات لكل سورة ثم اضغط «بدء جلسة الحفظ» للتركيز على الآيات المحددة
                  </p>
                </div>

                {/* إضافة سورة جديدة إلى قائمة خطة الحفظ */}
                <div className="flex items-center gap-1.5">
                  <select
                    aria-label="إضافة سورة إلى خطة الحفظ"
                    value={surahToAdd}
                    onChange={(e) => setSurahToAdd(Number(e.target.value))}
                    className="min-h-[38px] bg-[#F6F2E9] dark:bg-[#0C1815] border border-[#D8D1C0] dark:border-[#D4AF47]/40 rounded-xl px-2.5 py-1.5 text-[#0F2E26] dark:text-[#F6F2E9] font-bold text-xs focus:outline-none"
                  >
                    {SURAHS_LIST.map((s) => (
                      <option key={`add-surah-${s.number}`} value={s.number}>
                        {toArabicDigits(s.number)}. سورة {s.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleAddSelectedSurah}
                    className="min-h-[38px] px-3 py-1.5 bg-[#059669] hover:bg-[#047857] text-[#F6F2E9] rounded-xl text-xs font-bold flex items-center gap-1 transition shadow-xs rwr-focus shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>إضافة السورة</span>
                  </button>
                </div>
              </div>

              {/* بطاقات السور المختارة */}
              <div className="grid grid-cols-1 gap-2.5">
                {selectedSurahs.map((item) => {
                  const sMeta = SURAHS_LIST.find((s) => s.number === item.surahNumber) || SURAHS_LIST[0];
                  const sProg = getSurahAudioProgress(sMeta.number, sMeta.name);
                  const isActiveSurah = currentSurahMeta.number === sMeta.number;

                  return (
                    <div
                      key={`selected-surah-card-${sMeta.number}`}
                      className={`p-3.5 rounded-2xl border transition flex flex-col gap-2.5 ${
                        isActiveSurah
                          ? 'bg-[#FFFDF8] dark:bg-[#142621] border-[#059669] dark:border-[#D4AF47] shadow-xs'
                          : 'bg-[#F6F2E9] dark:bg-[#0C1815]/80 border-[#D8D1C0] dark:border-[#243B34]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-8 h-8 rounded-xl bg-[#059669] text-[#F6F2E9] text-xs font-bold flex items-center justify-center shrink-0">
                            {toArabicDigits(sMeta.number)}
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <h4 className="font-bold text-xs sm:text-sm text-[#0F2E26] dark:text-[#F6F2E9] font-surah-title truncate">
                                سورة {sMeta.name}
                              </h4>
                              <span className="text-[10px] px-2 py-0.5 rounded-lg bg-[#FAF7F0] dark:bg-[#0F2E26] text-[#545149] dark:text-[#B8B3A6] font-semibold">
                                {sMeta.revelationType} · {toArabicDigits(sMeta.numberOfAyahs)} آية · ص {toArabicDigits(sMeta.startPage)}
                              </span>
                            </div>

                            {/* شريط تقدم حفظ السورة */}
                            <div className="flex items-center gap-2 mt-1">
                              <div className="w-28 sm:w-36 h-1.5 bg-[#FAF7F0] dark:bg-[#0F2E26] rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-[#059669] dark:bg-[#C59B27] rounded-full transition-all"
                                  style={{ width: `${Math.max(4, sProg.percent)}%` }}
                                />
                              </div>
                              <span className="text-[10px] font-bold text-[#059669] dark:text-[#D4AF47]">
                                {toArabicDigits(sProg.percent)}٪ محفوظ
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* تحديد الآيات وزر بدء جلسة الحفظ للسورة المختارة */}
                        <div className="flex flex-wrap items-center gap-1.5">
                          <div className="flex items-center gap-1 bg-[#FAF7F0] dark:bg-[#0F2E26] px-2.5 py-1 rounded-xl border border-[#D8D1C0] dark:border-[#243B34] text-[11px]">
                            <span className="text-[#545149] dark:text-[#B8B3A6]">الآيات:</span>
                            <input
                              type="number"
                              min={1}
                              max={sMeta.numberOfAyahs}
                              value={item.startAyah}
                              onChange={(e) =>
                                handleUpdateSurahAyahRange(
                                  sMeta.number,
                                  Number(e.target.value),
                                  item.endAyah
                                )
                              }
                              aria-label={`بداية الآيات لسورة ${sMeta.name}`}
                              className="w-12 bg-[#F6F2E9] dark:bg-[#0C1815] text-center rounded-lg py-0.5 font-bold text-[#0F2E26] dark:text-[#F6F2E9] border border-[#D8D1C0]"
                            />
                            <span>إلى</span>
                            <input
                              type="number"
                              min={item.startAyah}
                              max={sMeta.numberOfAyahs}
                              value={item.endAyah}
                              onChange={(e) =>
                                handleUpdateSurahAyahRange(
                                  sMeta.number,
                                  item.startAyah,
                                  Number(e.target.value)
                                )
                              }
                              aria-label={`نهاية الآيات لسورة ${sMeta.name}`}
                              className="w-12 bg-[#F6F2E9] dark:bg-[#0C1815] text-center rounded-lg py-0.5 font-bold text-[#0F2E26] dark:text-[#F6F2E9] border border-[#D8D1C0]"
                            />
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              handleStartFocusedSession(
                                sMeta.number,
                                item.startAyah,
                                item.endAyah
                              )
                            }
                            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#059669] hover:bg-[#047857] text-[#F6F2E9] font-bold rounded-xl text-xs shadow-xs active:scale-95 transition rwr-focus min-h-[36px]"
                          >
                            <Play className="w-3 h-3 fill-current shrink-0" />
                            <span>بدء جلسة الحفظ</span>
                          </button>

                          {selectedSurahs.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveSelectedSurah(sMeta.number)}
                              className="p-1.5 rounded-xl text-[#545149] dark:text-[#B8B3A6] hover:text-[#A82A2A] hover:bg-[#A82A2A]/10 transition"
                              title={`إزالة سورة ${sMeta.name} من الخطة`}
                              aria-label={`إزالة سورة ${sMeta.name} من الخطة`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* 4. لوحة التحكم التقنية الموحدة بجلسة الحفظ والتسميع (Unified Technical Control Deck) */}
            <section
              aria-label="لوحة التحكم بجلسة الحفظ والتسميع"
              className="rounded-2xl bg-[#FAF7F0] dark:bg-[#0F2E26] border border-[#D8D1C0] dark:border-[#243B34] p-3 sm:p-4 shadow-xs space-y-3"
            >
              {/* الصف الأول: التشغيل والتكرار + تقليب الصفحات وحجب النص للتسميع */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (isPlaying) stopPlayback();
                      else startPlayback();
                    }}
                    className="flex items-center gap-1.5 px-4 py-2 bg-[#059669] hover:bg-[#047857] text-[#F6F2E9] font-bold rounded-xl text-xs shadow-sm active:scale-95 transition rwr-focus min-h-[40px]"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="w-3.5 h-3.5 fill-current shrink-0" />
                        <span>إيقاف مؤقت</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                        <span>{currentIteration > 1 ? 'استكمال الجلسة' : 'بدء جلسة الحفظ'}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={resetSession}
                    className="min-h-[40px] px-2.5 py-2 rounded-xl bg-[#F6F2E9] dark:bg-[#0C1815] text-[#545149] dark:text-[#B8B3A6] hover:text-[#0F2E26] dark:hover:text-[#F6F2E9] border border-[#D8D1C0] dark:border-[#243B34] transition rwr-focus"
                    title="إعادة ضبط عداد التكرار من البداية"
                    aria-label="إعادة ضبط الجلسة"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>

                  <div className="min-h-[40px] bg-[#F6F2E9] dark:bg-[#0C1815] border border-[#D8D1C0] dark:border-[#D4AF47]/40 px-3 py-1.5 rounded-xl text-xs flex items-center gap-1.5">
                    <span className="text-[#545149] dark:text-[#B8B3A6] text-[11px]">التكرار:</span>
                    <strong className="text-[#0F2E26] dark:text-[#D4AF47] font-mono text-xs">
                      {toArabicDigits(currentIteration)}/{repeatLimit === 0 ? '∞' : toArabicDigits(repeatLimit)}
                    </strong>
                  </div>

                  {isPausing && (
                    <span className="text-[11px] bg-[#C59B27]/20 text-[#0F2E26] dark:text-[#F6F2E9] px-3 py-1.5 rounded-xl border border-[#C59B27]/50 animate-pulse font-bold">
                      ردّد بصوتك ({toArabicDigits(pauseCountdown)}ث)...
                    </span>
                  )}
                </div>

                {/* التنقل بين الصفحات وزر الحجب للاختبار الغيبي */}
                <div className="flex items-center gap-1.5">
                  <div className="inline-flex items-center bg-[#F6F2E9] dark:bg-[#0C1815] rounded-xl border border-[#D8D1C0] dark:border-[#243B34] p-0.5 min-h-[40px]">
                    <button
                      type="button"
                      onClick={() => handlePageSelect(selectedPage - 1)}
                      disabled={selectedPage <= 1}
                      className="p-1.5 rounded-lg text-[#059669] dark:text-[#D4AF47] hover:bg-[#FAF7F0] dark:hover:bg-[#0F2E26] disabled:opacity-30 transition rwr-focus"
                      title="الصفحة السابقة"
                      aria-label="الصفحة السابقة"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>

                    <span className="text-xs font-bold font-surah-title text-[#0F2E26] dark:text-[#F6F2E9] px-2.5 whitespace-nowrap">
                      ص {toArabicDigits(selectedPage)}
                    </span>

                    <button
                      type="button"
                      onClick={() => handlePageSelect(selectedPage + 1)}
                      disabled={selectedPage >= 604}
                      className="p-1.5 rounded-lg text-[#059669] dark:text-[#D4AF47] hover:bg-[#FAF7F0] dark:hover:bg-[#0F2E26] disabled:opacity-30 transition rwr-focus"
                      title="الصفحة التالية"
                      aria-label="الصفحة التالية"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setIsTextHidden(!isTextHidden);
                      setRevealedAyahs([]);
                    }}
                    className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition rwr-focus ${
                      isTextHidden
                        ? 'bg-[#C59B27] text-[#0F2E26] border-[#C59B27] shadow-xs'
                        : 'bg-[#F6F2E9] dark:bg-[#0C1815] text-[#0F2E26] dark:text-[#B8B3A6] border-[#D8D1C0] dark:border-[#243B34]'
                    }`}
                    title="حجب الآيات لاختبار الحفظ غيباً"
                  >
                    {isTextHidden ? <Eye className="w-3.5 h-3.5 shrink-0" /> : <EyeOff className="w-3.5 h-3.5 shrink-0" />}
                    <span>{isTextHidden ? 'كشف النص' : 'حجب للتسميع'}</span>
                  </button>
                </div>
              </div>

              {/* الصف الثاني: أسلوب العرض + القارئ الحالي */}
              <div className="pt-2.5 border-t border-[#D8D1C0] dark:border-[#243B34] flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[#545149] dark:text-[#B8B3A6] text-[11px] font-bold">
                    أسلوب العرض:
                  </span>
                  <div className="inline-flex rounded-xl bg-[#F6F2E9] dark:bg-[#0C1815] p-1 border border-[#D8D1C0] dark:border-[#243B34]">
                    <button
                      type="button"
                      onClick={() => setDisplayStyle('interactive')}
                      className={`px-3 py-1 rounded-lg text-[11px] font-bold transition flex items-center gap-1.5 rwr-focus ${
                        displayStyle === 'interactive'
                          ? 'bg-[#059669] text-[#F6F2E9] shadow-xs'
                          : 'text-[#1C1B18] dark:text-[#B8B3A6]'
                      }`}
                    >
                      <FileText className="w-3.5 h-3.5 shrink-0" />
                      <span>آيات تفاعلية (دون إنترنت)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setDisplayStyle('image')}
                      className={`px-3 py-1 rounded-lg text-[11px] font-bold transition flex items-center gap-1.5 rwr-focus ${
                        displayStyle === 'image'
                          ? 'bg-[#059669] text-[#F6F2E9] shadow-xs'
                          : 'text-[#1C1B18] dark:text-[#B8B3A6]'
                      }`}
                    >
                      <ImageIcon className="w-3.5 h-3.5 shrink-0" />
                      <span>صفحة المصحف المصورة</span>
                    </button>
                  </div>

                  {displayStyle === 'image' && (
                    <div className="inline-flex rounded-xl bg-[#F6F2E9] dark:bg-[#0C1815] p-1 border border-[#D8D1C0] dark:border-[#243B34]">
                      <button
                        type="button"
                        onClick={() => setViewMode('fit')}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition flex items-center gap-1 ${
                          viewMode === 'fit'
                            ? 'bg-[#C59B27] text-[#0F2E26]'
                            : 'text-[#545149] dark:text-[#B8B3A6]'
                        }`}
                      >
                        <Minimize2 className="w-3 h-3" />
                        <span>ملاءمة</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode('scroll')}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition flex items-center gap-1 ${
                          viewMode === 'scroll'
                            ? 'bg-[#C59B27] text-[#0F2E26]'
                            : 'text-[#545149] dark:text-[#B8B3A6]'
                        }`}
                      >
                        <Maximize2 className="w-3 h-3" />
                        <span>تكبير</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* زر سريع لعرض وتغيير القارئ */}
                <button
                  type="button"
                  onClick={() => setShowSettings(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F6F2E9] dark:bg-[#0C1815] border border-[#D8D1C0] dark:border-[#243B34] text-[11px] font-bold text-[#0F2E26] dark:text-[#B8B3A6] hover:border-[#059669] transition"
                  title="اضغط لتغيير القارئ المعلم أو إعدادات التكرار"
                >
                  <Volume2 className="w-3.5 h-3.5 text-[#059669] dark:text-[#D4AF47] shrink-0" />
                  <span>القارئ: <strong className="text-[#059669] dark:text-[#F6F2E9]">{selectedReciter.name}</strong></span>
                </button>
              </div>
            </section>

            {/* 5. مساحة عرض آيات الحفظ المحددة أو صفحة المصحف بكامل الارتفاع دون أي تكديس أو اقتصاص */}
            <section aria-label="نصوص الآيات المحددة للحفظ والتسميع">
              {displayStyle === 'interactive' ? (
                <div className="space-y-3">
                  {isTextHidden && (
                    <div className="bg-[#FAF7F0] dark:bg-[#0F2E26] border-2 border-[#C59B27]/55 rounded-2xl p-3.5 text-xs text-[#0F2E26] dark:text-[#F6F2E9] flex items-center justify-between gap-3 shadow-xs">
                      <span>
                        وضع التسميع الغيبي مفعل: اضغط على أي آية محجوبة للتحقق من صحتها بعد تسميعها، أو اضغط «كشف الكل».
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsTextHidden(false)}
                        className="px-3.5 py-1.5 rounded-xl bg-[#059669] text-[#F6F2E9] font-bold shrink-0"
                      >
                        كشف الكل
                      </button>
                    </div>
                  )}

                  <div className="bg-[#FFFDF8] dark:bg-[#142621] border-2 border-[#D8D1C0] dark:border-[#D4AF47]/40 rounded-2xl p-4 sm:p-6 shadow-sm space-y-4">
                    <div className="flex flex-wrap items-center justify-between border-b border-[#D8D1C0] dark:border-[#243B34] pb-3 text-xs gap-2">
                      <span className="font-bold font-surah-title text-sm sm:text-base text-[#0F2E26] dark:text-[#D4AF47]">
                        سُورَةُ {pageMeta?.surahName} — الآيات ({toArabicDigits(startAyah)}–{toArabicDigits(endAyah)})
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-[#FAF7F0] dark:bg-[#0F2E26] text-[#545149] dark:text-[#B8B3A6] font-bold">
                        عدد الآيات المعروضة: {toArabicDigits(displayedAyahs.length)} آيات
                      </span>
                    </div>

                    <div className="space-y-3 text-right">
                      {displayedAyahs.map((ayah) => {
                        const isHidden = isTextHidden && !revealedAyahs.includes(ayah.ayahNumber);

                        return (
                          <div
                            key={`${ayah.surahNumber}-${ayah.ayahNumber}`}
                            onClick={() => {
                              if (isTextHidden) toggleRevealSingleAyah(ayah.ayahNumber);
                            }}
                            className={`p-3.5 sm:p-4 rounded-2xl border transition ${
                              isHidden
                                ? 'bg-[#FAF7F0]/70 dark:bg-[#0F2E26]/60 border-[#C59B27]/55 cursor-pointer hover:border-[#059669]'
                                : 'bg-[#F6F2E9]/60 dark:bg-[#0F2E26]/35 border-[#D8D1C0] dark:border-[#243B34]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 mb-2">
                              <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-lg bg-[#059669] text-[#F6F2E9] text-[11px] font-bold font-mono">
                                الآية {toArabicDigits(ayah.ayahNumber)}
                              </span>
                              {isTextHidden && (
                                <span className="text-[11px] text-[#059669] dark:text-[#D4AF47] font-semibold">
                                  {isHidden ? 'اضغط لكشف الآية والتحقق' : 'تم الكشف (اضغط للإخفاء)'}
                                </span>
                              )}
                            </div>

                            {isHidden ? (
                              <div className="py-4 text-center text-xs font-semibold text-[#545149] dark:text-[#B8B3A6] bg-[#F6F2E9] dark:bg-[#0C1815] rounded-xl border border-dashed border-[#D8D1C0] dark:border-[#243B34]">
                                ﴿ •••••••• سَمِّعِ الآيَةَ الكَرِيمَةَ غَيْباً ثُمَّ اضْغَطْ لِلتَّحَقُّقِ •••••••• ﴾
                              </div>
                            ) : (
                              <p className="font-quran font-bold text-2xl sm:text-3xl text-[#0F2E26] dark:text-[#F6F2E9] leading-[2.2] select-text break-words">
                                {ayah.text} ﴿{toArabicDigits(ayah.ayahNumber)}﴾
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : isTextHidden ? (
                <div className="w-full max-w-md mx-auto my-6 bg-[#FAF7F0] dark:bg-[#0F2E26] border-2 border-[#C59B27]/55 rounded-2xl flex flex-col items-center justify-center p-6 text-center space-y-3 shadow-xl">
                  <div className="w-14 h-14 rounded-2xl bg-[#059669] flex items-center justify-center text-[#F6F2E9]">
                    <EyeOff className="w-7 h-7 text-[#C59B27]" />
                  </div>
                  <h3 className="font-bold text-lg text-[#0F2E26] dark:text-[#F6F2E9] font-surah-title">
                    وضع اختبار الحفظ غيباً مفعل
                  </h3>
                  <p className="text-xs text-[#545149] dark:text-[#B8B3A6] max-w-xs leading-relaxed">
                    الصفحة محجوبة الآن لمساعدتك على استحضار الآيات من حفظك ومراجعتها مع الاستماع المتكرر.
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsTextHidden(false)}
                    className="px-5 py-2.5 bg-[#059669] hover:bg-[#047857] text-[#F6F2E9] font-bold text-xs rounded-xl shadow-xs transition rwr-focus"
                  >
                    كشف الصفحة والتأكد من الحفظ
                  </button>
                </div>
              ) : viewMode === 'fit' ? (
                <div className="w-full flex items-center justify-center py-2">
                  <img
                    src={imageUrl}
                    alt={`مصحف المدينة - صفحة ${selectedPage}`}
                    className="max-h-[75vh] max-w-full w-auto h-auto object-contain rounded-2xl shadow-xl border-2 border-[#C59B27]/55 bg-[#FAF6EE]"
                  />
                </div>
              ) : (
                <div className="w-full py-2">
                  <div className="max-w-lg mx-auto bg-[#FAF6EE] rounded-2xl overflow-hidden border-2 border-[#C59B27]/55 shadow-xl">
                    <img
                      src={imageUrl}
                      alt={`مصحف المدينة - صفحة ${selectedPage}`}
                      className="w-full h-auto block object-contain"
                    />
                  </div>
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      {/* 6. تذييل الصفحة */}
      <footer className="mt-auto border-t border-[#D8D1C0] dark:border-[#243B34] bg-[#FAF7F0] dark:bg-[#0F2E26] px-3 sm:px-6 py-3.5 text-xs text-[#545149] dark:text-[#B8B3A6] shrink-0">
        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] sm:text-xs truncate">
            <BookOpen className="w-3.5 h-3.5 text-[#059669] dark:text-[#D4AF47] shrink-0" />
            <span className="truncate">
              القارئ المعتمد للجلسة: <strong className="text-[#0F2E26] dark:text-[#F6F2E9]">{selectedReciter.name}</strong>
            </span>
          </div>
          <div className="flex items-center gap-2">
            {activeTab === 'plans' && (
              <button
                type="button"
                onClick={() => handleStartFocusedSession()}
                className="px-4 py-2 bg-[#C59B27] hover:bg-[#b5944d] text-[#0F2E26] rounded-xl text-xs font-bold transition shadow-xs rwr-focus min-h-[38px] flex items-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                <span>بدء جلسة الحفظ</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                stopPlayback();
                onClose();
              }}
              className="px-5 py-2 bg-[#059669] hover:bg-[#047857] text-[#F6F2E9] rounded-xl text-xs font-bold transition shadow-xs rwr-focus min-h-[38px]"
            >
              حفظ والعودة
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};


