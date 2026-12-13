import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  ArrowRight,
  BookMarked,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Search,
  CheckCircle2,
  Copy,
  Check,
  Share2,
  ZoomIn,
  ZoomOut,
  ListChecks,
  BookOpen,
  RotateCcw,
  PanelRightOpen,
  X,
  Compass,
  Landmark
} from 'lucide-react';
import { SEERAH_DATA } from '../data/seerah';
import { SeerahChapter } from '../types/quran';
import { toArabicDigits } from '../utils/arabicNumbers';
import { normalizeArabic } from '../utils/quranStorage';
import {
  getLibraryFontScale,
  setLibraryFontScale,
  getBookProgress,
  saveBookProgress
} from '../repositories/libraryRepository';
import { RuhSvgDefs, RuhCardEmblem } from './RuhCardEmblem';

const SEERAH_COMPLETED_STORAGE_KEY = 'rwr_seerah_completed_chapters_v1';

const ARABIC_ORDINALS = [
  'أولاً',
  'ثانياً',
  'ثالثاً',
  'رابعاً',
  'خامساً',
  'سادساً',
  'سابعاً',
  'ثامناً'
];

function loadCompletedChapters(): string[] {
  try {
    const raw = localStorage.getItem(SEERAH_COMPLETED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function saveCompletedChapters(ids: string[]): void {
  try {
    localStorage.setItem(SEERAH_COMPLETED_STORAGE_KEY, JSON.stringify(ids));
  } catch {}
}

function getChapterEra(chapterId: string): 'makki' | 'madani' {
  return ['s1', 's2', 's3', 's4'].includes(chapterId) ? 'makki' : 'madani';
}

/**
 * تنسيق الفقرة التاريخية مع إبراز الآيات القرآنية ﴿...﴾ والأحاديث والأقوال المأثورة "..."
 * لرفع قابلية القراءة والوضوح البصري دون أي تكديس
 */
function renderFormattedSeerahParagraph(text: string): React.ReactNode {
  const parts = text.split(/(﴿[^﴾]+﴾|"[^"]+")/g);
  return parts.map((part, idx) => {
    if (part.startsWith('﴿') && part.endsWith('﴾')) {
      return (
        <span
          key={idx}
          className="font-quran font-bold text-[#059669] dark:text-[#D4AF47] mx-0.5"
        >
          {part}
        </span>
      );
    }
    if (part.startsWith('"') && part.endsWith('"')) {
      return (
        <span
          key={idx}
          className="font-semibold text-[#0F2E26] dark:text-[#EAE2CC] underline decoration-[#C59B27]/50 underline-offset-8"
        >
          {part}
        </span>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export interface SeerahModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialChapterId?: string | null;
}

export const SeerahModal: React.FC<SeerahModalProps> = ({
  isOpen,
  onClose,
  initialChapterId = null
}) => {
  const [selectedChapterIndex, setSelectedChapterIndex] = useState<number | null>(() => {
    if (initialChapterId) {
      const idx = SEERAH_DATA.findIndex((c) => c.id === initialChapterId);
      return idx >= 0 ? idx : null;
    }
    return null;
  });
  const [eraFilter, setEraFilter] = useState<'all' | 'makki' | 'madani'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [fontScale, setFontScale] = useState<number>(() => getLibraryFontScale());
  const [completedIds, setCompletedIds] = useState<string[]>(() => loadCompletedChapters());
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState<boolean>(false);
  const [expandedEras, setExpandedEras] = useState<{ makki: boolean; madani: boolean }>({
    makki: true,
    madani: true,
  });
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setFontScale(getLibraryFontScale());
      setCompletedIds(loadCompletedChapters());
      setIsMobileSidebarOpen(false);
      if (initialChapterId) {
        const idx = SEERAH_DATA.findIndex((c) => c.id === initialChapterId);
        if (idx >= 0) setSelectedChapterIndex(idx);
      }
    }
  }, [isOpen, initialChapterId]);

  // إغلاق القائمة الجانبية للجوال بزر Escape
  useEffect(() => {
    if (!isMobileSidebarOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMobileSidebarOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isMobileSidebarOpen]);

  // التمرير السلس لأعلى الصفحة عند فتح محطة مستقلة أو العودة للفهرس
  const openChapterPage = (index: number | null) => {
    setSelectedChapterIndex(index);
    setIsMobileSidebarOpen(false);
    if (containerRef.current) {
      containerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // تصنيف جميع محطات السيرة النبوية إلى مجموعتي العهد المكي والعهد المدني للقائمة الجانبية
  const eraGroups = useMemo(() => {
    const indexed = SEERAH_DATA.map((chapter, originalIndex) => ({
      chapter,
      originalIndex,
      era: getChapterEra(chapter.id),
    }));
    return [
      {
        id: 'makki' as const,
        title: 'العهد المكي',
        subtitle: 'من المولد والبعثة إلى ما قبل الهجرة (٥٧١م — ١٣ للبعثة)',
        items: indexed.filter((x) => x.era === 'makki'),
      },
      {
        id: 'madani' as const,
        title: 'العهد المدني',
        subtitle: 'من الهجرة وبناء الدولة إلى حجة الوداع (١هـ — ١١هـ)',
        items: indexed.filter((x) => x.era === 'madani'),
      },
    ];
  }, []);

  // حفظ آخر محطة تمت قراءتها في سجل المكتبة الموحد
  useEffect(() => {
    if (isOpen && selectedChapterIndex !== null) {
      const ch = SEERAH_DATA[selectedChapterIndex];
      if (ch) {
        saveBookProgress({
          bookId: 'seerah',
          sectionId: ch.id,
          pageNumber: selectedChapterIndex + 1,
          lastReadTimestamp: Date.now()
        });
      }
    }
  }, [isOpen, selectedChapterIndex]);

  const filteredChapters = useMemo(() => {
    return SEERAH_DATA.map((ch, idx) => ({ chapter: ch, originalIndex: idx })).filter(
      ({ chapter }) => {
        if (eraFilter !== 'all' && getChapterEra(chapter.id) !== eraFilter) {
          return false;
        }
        if (!searchQuery.trim()) return true;
        const q = normalizeArabic(searchQuery);
        return (
          normalizeArabic(chapter.title).includes(q) ||
          normalizeArabic(chapter.period).includes(q) ||
          normalizeArabic(chapter.summary).includes(q) ||
          chapter.content.some((p) => normalizeArabic(p).includes(q))
        );
      }
    );
  }, [eraFilter, searchQuery]);

  if (!isOpen) return null;

  const currentChapter: SeerahChapter | null =
    selectedChapterIndex !== null ? SEERAH_DATA[selectedChapterIndex] : null;
  const prevChapter: SeerahChapter | null =
    selectedChapterIndex !== null && selectedChapterIndex > 0
      ? SEERAH_DATA[selectedChapterIndex - 1]
      : null;
  const nextChapter: SeerahChapter | null =
    selectedChapterIndex !== null && selectedChapterIndex < SEERAH_DATA.length - 1
      ? SEERAH_DATA[selectedChapterIndex + 1]
      : null;

  const lastSavedProgress = getBookProgress('seerah');
  const lastReadChapter = lastSavedProgress?.sectionId
    ? SEERAH_DATA.find((c) => c.id === lastSavedProgress.sectionId)
    : null;

  const handleToggleCompleted = (chapterId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setCompletedIds((prev) => {
      const next = prev.includes(chapterId)
        ? prev.filter((id) => id !== chapterId)
        : [...prev, chapterId];
      saveCompletedChapters(next);
      return next;
    });
  };

  const handleFontChange = (delta: number) => {
    const next = Math.max(0.85, Math.min(1.4, Math.round((fontScale + delta) * 100) / 100));
    setFontScale(next);
    setLibraryFontScale(next);
  };

  const handleResetFont = () => {
    setFontScale(1.0);
    setLibraryFontScale(1.0);
  };

  const formatChapterForShare = (ch: SeerahChapter, idx: number): string => {
    return [
      `📖 المحطة ${toArabicDigits(idx + 1)} من السيرة النبوية: ${ch.title}`,
      `الحقبة التاريخية: ${ch.period}`,
      `الملخص: ${ch.summary}`,
      '',
      ...ch.content.map((p, i) => `${toArabicDigits(i + 1)}. ${p}`),
      '',
      '— تطبيق رَوْحٌ وَرَيْحَانٌ | موسوعة السيرة النبوية والشمائل'
    ].join('\n');
  };

  const handleCopyChapter = (ch: SeerahChapter, idx: number) => {
    const text = formatChapterForShare(ch, idx);
    navigator.clipboard?.writeText(text);
    setCopiedId(ch.id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  const handleShareChapter = async (ch: SeerahChapter, idx: number) => {
    const text = formatChapterForShare(ch, idx);
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `${ch.title} — السيرة النبوية`,
          text
        });
        return;
      } catch {}
    }
    handleCopyChapter(ch, idx);
  };

  const completionPercent = Math.round((completedIds.length / SEERAH_DATA.length) * 100);

  const handleSelectEraFromSidebar = (era: 'all' | 'makki' | 'madani') => {
    setEraFilter(era);
    setSearchQuery('');
    openChapterPage(null);
  };

  // مكوّن محتوى القائمة الجانبية المصنّفة إلى (العهد المكي) و(العهد المدني) — مشترك بين الشريط الثابت والدرج الجانبي للجوال
  const renderSidebarNavigation = () => (
    <nav aria-label="تصنيف أحداث السيرة النبوية حسب العهد" className="space-y-3.5">
      {/* رأس القائمة الجانبية ومؤشر الإنجاز */}
      <div className="p-3.5 rounded-2xl bg-[#F6F2E9] dark:bg-[#0C1815] border border-[#D8D1C0] dark:border-[#243B34] space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <BookMarked className="w-4 h-4 text-[#059669] dark:text-[#D4AF47] shrink-0" />
            <span className="font-bold text-xs sm:text-sm text-[#0F2E26] dark:text-[#F6F2E9] font-surah-title truncate">
              دليل العهدين النبويين
            </span>
          </div>
          <span className="text-[11px] font-bold font-mono tabular-nums text-[#059669] dark:text-[#D4AF47] shrink-0">
            {toArabicDigits(completedIds.length)}/{toArabicDigits(SEERAH_DATA.length)}
          </span>
        </div>

        {/* شريط تقدم الإنجاز البصري */}
        <div className="w-full h-1.5 rounded-full bg-[#059669]/15 dark:bg-[#C59B27]/20 overflow-hidden">
          <div
            className="h-full rounded-full bg-[#059669] dark:bg-[#C59B27] transition-all duration-300"
            style={{ width: `${completionPercent}%` }}
          />
        </div>

        <button
          type="button"
          onClick={() => handleSelectEraFromSidebar('all')}
          className={`w-full min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-bold flex items-center justify-between gap-2 transition ${
            selectedChapterIndex === null && eraFilter === 'all'
              ? 'bg-[#059669] text-[#F6F2E9] shadow-2xs'
              : 'bg-white dark:bg-[#071D15] text-[#0F2E26] dark:text-[#F6F2E9] border border-[#D8D1C0] dark:border-[#243B34] hover:border-[#059669] dark:hover:border-[#D4AF47]'
          }`}
        >
          <span className="flex items-center gap-1.5">
            <ListChecks className="w-3.5 h-3.5 shrink-0" />
            <span>فهرس جميع المحطات</span>
          </span>
          <span className="text-[10px] font-mono tabular-nums opacity-85">
            {toArabicDigits(SEERAH_DATA.length)}
          </span>
        </button>
      </div>

      {/* مجموعتا التصنيف التاريخي: العهد المكي والعهد المدني */}
      {eraGroups.map((group) => {
        const isExpanded = expandedEras[group.id];
        const isEraSelected = selectedChapterIndex === null && eraFilter === group.id;
        const completedInEra = group.items.filter((x) =>
          completedIds.includes(x.chapter.id)
        ).length;

        return (
          <div
            key={group.id}
            className={`rounded-2xl border overflow-hidden transition ${
              isEraSelected
                ? 'border-[#059669] dark:border-[#D4AF47] bg-white dark:bg-[#071D15] shadow-xs'
                : 'border-[#D8D1C0] dark:border-[#243B34] bg-white dark:bg-[#071D15]'
            }`}
          >
            {/* ترويسة العهد (تصفية القسم + طي/توسيع القائمة) */}
            <div className="p-2.5 bg-[#FFFDF8] dark:bg-[#0F2E26]/70 border-b border-[#D8D1C0] dark:border-[#243B34] flex items-center justify-between gap-1.5">
              <button
                type="button"
                onClick={() => handleSelectEraFromSidebar(group.id)}
                className="flex-1 min-w-0 text-right flex items-center gap-2 group rwr-focus rounded-lg p-1"
                title={`تصفية وعرض محطات ${group.title}`}
              >
                <span
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition ${
                    isEraSelected
                      ? 'bg-[#059669] text-[#F6F2E9]'
                      : 'bg-[#059669]/12 dark:bg-[#C59B27]/15 text-[#059669] dark:text-[#D4AF47] group-hover:bg-[#059669] group-hover:text-[#F6F2E9]'
                  }`}
                >
                  {group.id === 'makki' ? (
                    <Landmark className="w-3.5 h-3.5" />
                  ) : (
                    <Compass className="w-3.5 h-3.5" />
                  )}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-xs text-[#0F2E26] dark:text-[#F6F2E9] font-surah-title">
                      {group.title}
                    </span>
                    <span className="text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded-md bg-[#059669]/10 dark:bg-[#C59B27]/15 text-[#059669] dark:text-[#D4AF47] font-bold">
                      {toArabicDigits(group.items.length)}
                    </span>
                  </div>
                  <span className="block text-[10px] text-[#545149] dark:text-[#B8B3A6] truncate">
                    مقروء {toArabicDigits(completedInEra)} من {toArabicDigits(group.items.length)}
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() =>
                  setExpandedEras((prev) => ({ ...prev, [group.id]: !prev[group.id] }))
                }
                aria-expanded={isExpanded}
                aria-label={isExpanded ? `طي قائمة ${group.title}` : `توسيع قائمة ${group.title}`}
                className="w-7 h-7 rounded-lg flex items-center justify-center text-[#545149] dark:text-[#B8B3A6] hover:bg-[#059669]/10 dark:hover:bg-[#C59B27]/15 transition shrink-0"
              >
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-200 ${
                    isExpanded ? 'rotate-0' : 'rotate-90'
                  }`}
                />
              </button>
            </div>

            {/* قائمة الأحداث والمحطات المصنّفة داخل العهد */}
            {isExpanded && (
              <ul className="p-1.5 space-y-1">
                {group.items.map(({ chapter, originalIndex }) => {
                  const isActive = selectedChapterIndex === originalIndex;
                  const isDone = completedIds.includes(chapter.id);
                  return (
                    <li key={chapter.id}>
                      <button
                        type="button"
                        onClick={() => openChapterPage(originalIndex)}
                        aria-current={isActive ? 'page' : undefined}
                        className={`w-full text-right p-2 rounded-xl transition flex items-start gap-2 rwr-focus ${
                          isActive
                            ? 'bg-[#059669] text-[#F6F2E9] shadow-2xs'
                            : 'hover:bg-[#F6F2E9] dark:hover:bg-[#0F2E26]/80 text-[#0F2E26] dark:text-[#F6F2E9]'
                        }`}
                      >
                        <span
                          className={`w-5 h-5 mt-0.5 rounded-md flex items-center justify-center text-[10px] font-bold font-mono tabular-nums shrink-0 ${
                            isActive
                              ? 'bg-[#C59B27] text-[#0F2E26]'
                              : 'bg-[#059669]/12 dark:bg-[#C59B27]/15 text-[#059669] dark:text-[#D4AF47]'
                          }`}
                        >
                          {toArabicDigits(originalIndex + 1)}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold leading-snug line-clamp-2">
                            {chapter.title}
                          </div>
                          <div
                            className={`text-[10px] mt-0.5 truncate ${
                              isActive
                                ? 'text-[#D4AF47]'
                                : 'text-[#545149] dark:text-[#B8B3A6]'
                            }`}
                          >
                            {chapter.period}
                          </div>
                        </div>
                        {isDone && (
                          <CheckCircle2
                            className={`w-3.5 h-3.5 mt-1 shrink-0 ${
                              isActive ? 'text-[#D4AF47]' : 'text-[#059669] dark:text-[#D4AF47]'
                            }`}
                          />
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        );
      })}
    </nav>
  );

  return (
    <div
      ref={containerRef}
      dir="rtl"
      className="fixed inset-0 z-50 bg-[#F6F2E9] dark:bg-[#0C1815] text-[#1C1B18] dark:text-[#F6F2E9] font-sans overflow-y-auto overflow-x-hidden flex flex-col animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="seerah-page-title"
    >
      <RuhSvgDefs />

      {/* 1. الشريط العلوي الموحد في سطر واحد فقط (دون تكديس صفوف إضافية في الرأس الثابت) */}
      <header className="sticky top-0 z-30 bg-[#0F2E26]/95 dark:bg-[#071D15]/95 backdrop-blur-md border-b border-[#D8D1C0] text-[#F6F2E9] shadow-sm shrink-0">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 py-2.5 flex items-center justify-between gap-2 sm:gap-3">
          {/* المنطقة ١: زر فتح القائمة الجانبية للجوال + زر الرجوع السياقي */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              className="lg:hidden min-h-[40px] px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-[#F6F2E9] border border-[#C59B27]/55 text-xs font-bold flex items-center gap-1.5 transition active:scale-95 rwr-focus shrink-0 whitespace-nowrap"
              aria-label="فتح القائمة الجانبية لتصنيف العهد المكي والمدني"
              title="دليل العهد المكي والمدني"
            >
              <PanelRightOpen className="w-4 h-4 text-[#D4AF47] shrink-0" />
              <span className="hidden sm:inline">العهدان</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (selectedChapterIndex !== null) {
                  openChapterPage(null);
                } else {
                  onClose();
                }
              }}
              className="min-h-[40px] px-3 sm:px-3.5 py-1.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-[#F6F2E9] border border-[#C59B27]/55 text-xs font-bold flex items-center gap-1.5 transition active:scale-95 rwr-focus shrink-0 whitespace-nowrap"
              aria-label={selectedChapterIndex !== null ? 'العودة لفهرس المحطات' : 'العودة للشاشة الرئيسية'}
            >
              <ArrowRight className="w-4 h-4 shrink-0" />
              <span>{selectedChapterIndex !== null ? 'فهرس السيرة' : 'الرئيسية'}</span>
            </button>

            <RuhCardEmblem
              variant="seerah-madinah"
              size="sm"
              className="hidden sm:inline-flex shrink-0"
            />

            <h1
              id="seerah-page-title"
              className="font-bold text-sm sm:text-base text-[#F6F2E9] font-surah-title truncate"
            >
              {currentChapter
                ? `المحطة ${toArabicDigits((selectedChapterIndex || 0) + 1)}: ${currentChapter.title}`
                : 'موسوعة السيرة النبوية والشمائل'}
            </h1>
          </div>

          {/* المنطقة ٢: أدوات التحكم بحجم الخط والعودة السريعة للرئيسية */}
          <div className="flex items-center gap-1.5 shrink-0">
            <div className="inline-flex items-center bg-[#142621] rounded-xl border border-[#D8D1C0] p-0.5 min-h-[38px]">
              <button
                type="button"
                onClick={() => handleFontChange(-0.08)}
                disabled={fontScale <= 0.85}
                className="p-1.5 rounded-lg text-[#B8B3A6] hover:text-[#F6F2E9] hover:bg-white/10 disabled:opacity-35 transition"
                title="تصغير حجم الخط"
                aria-label="تصغير حجم الخط"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleResetFont}
                className="px-1.5 text-[11px] font-mono tabular-nums font-bold text-[#C59B27] hover:text-[#F6F2E9] transition"
                title="إعادة ضبط حجم الخط إلى ١٠٠٪"
              >
                {toArabicDigits(Math.round(fontScale * 100))}٪
              </button>
              <button
                type="button"
                onClick={() => handleFontChange(0.08)}
                disabled={fontScale >= 1.4}
                className="p-1.5 rounded-lg text-[#B8B3A6] hover:text-[#F6F2E9] hover:bg-white/10 disabled:opacity-35 transition"
                title="تكبير حجم الخط"
                aria-label="تكبير حجم الخط"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>

            {selectedChapterIndex !== null && (
              <button
                type="button"
                onClick={onClose}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-[#F6F2E9] border border-[#D8D1C0] text-xs font-bold transition hidden sm:inline-flex items-center whitespace-nowrap"
              >
                الشاشة الرئيسية
              </button>
            )}
          </div>
        </div>
      </header>

      {/* الدرج الجانبي المنزلق للجوال والتابلت لتصنيف العهد المكي والعهد المدني */}
      {isMobileSidebarOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden flex bg-black/65 backdrop-blur-xs animate-fade-in"
          onClick={() => setIsMobileSidebarOpen(false)}
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            aria-label="القائمة الجانبية للعهد المكي والعهد المدني"
            className="w-[86%] max-w-xs h-full bg-[#FFFDF8] dark:bg-[#071D15] border-l border-[#C59B27]/55 shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="px-4 py-3 bg-[#0F2E26] dark:bg-[#051610] border-b border-[#D8D1C0] flex items-center justify-between text-[#F6F2E9] shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <BookMarked className="w-4 h-4 text-[#D4AF47] shrink-0" />
                <span className="font-bold text-sm font-surah-title truncate">
                  تصنيف السيرة النبوية
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsMobileSidebarOpen(false)}
                className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 text-[#F6F2E9] flex items-center justify-center transition"
                aria-label="إغلاق القائمة الجانبية"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto overscroll-contain p-3">
              {renderSidebarNavigation()}
            </div>
          </aside>
        </div>
      )}

      {/* 2. تخطيط الصفحة الرئيسي: قائمة جانبية ثابتة على الشاشات الكبيرة + المحتوى الرئيسي */}
      <div className="flex-1 max-w-6xl w-full mx-auto px-3 sm:px-6 py-5 sm:py-7 flex flex-col lg:flex-row items-start gap-5 lg:gap-6">
        {/* القائمة الجانبية الثابتة لتصنيف الأحداث إلى العهد المكي والعهد المدني */}
        <aside
          aria-label="القائمة الجانبية للسيرة النبوية"
          className="hidden lg:block w-72 xl:w-80 shrink-0 sticky top-[76px] max-h-[calc(100dvh-96px)] overflow-y-auto overscroll-contain pl-1"
        >
          {renderSidebarNavigation()}
        </aside>

        {/* المحتوى الرئيسي: إما صفحة قراءة المحطة المستقلة أو فهرس المحطات المنظم */}
        <main className="flex-1 min-w-0 w-full">
          {currentChapter && selectedChapterIndex !== null ? (
          /* ============================================================== */
          /* أ. الصفحة المستقلة لقراءة المحطة المختارة (بلا تكديس بصري)    */
          /* ============================================================== */
          <div className="space-y-6 animate-fade-in">
            {/* شريط التنقل الأفقي بين المحطات السبع */}
            <nav
              aria-label="التنقل السريع بين محطات السيرة"
              className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1 border-b border-[#D8D1C0] dark:border-[#243B34]"
            >
              {SEERAH_DATA.map((ch, idx) => {
                const isActive = idx === selectedChapterIndex;
                const isDone = completedIds.includes(ch.id);
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => openChapterPage(idx)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition flex items-center gap-1.5 shrink-0 ${
                      isActive
                        ? 'bg-[#059669] text-[#F6F2E9] shadow-2xs'
                        : 'text-[#545149] dark:text-[#B8B3A6] hover:bg-[#FAF7F0] dark:hover:bg-[#0F2E26]'
                    }`}
                  >
                    <span>المحطة {toArabicDigits(idx + 1)}</span>
                    {isDone && (
                      <CheckCircle2
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isActive ? 'text-[#D4AF47]' : 'text-[#059669] dark:text-[#D4AF47]'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </nav>

            {/* الترويسة التحريرية للمحطة التاريخية */}
            <header className="bg-white dark:bg-[#0F2E26]/85 border border-[#D8D1C0] dark:border-[#243B34] rounded-3xl p-5 sm:p-7 shadow-2xs space-y-4">
              {/* سطر البيانات الوصفية الهادئ بدون كبسولات مكدسة */}
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#059669] dark:text-[#D4AF47]">
                <span>
                  المحطة {toArabicDigits(selectedChapterIndex + 1)} من{' '}
                  {toArabicDigits(SEERAH_DATA.length)}
                </span>
                <span aria-hidden="true">·</span>
                <span>{currentChapter.period}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {getChapterEra(currentChapter.id) === 'makki' ? 'العهد المكي' : 'العهد المدني'}
                </span>
                <span aria-hidden="true">·</span>
                <span>{toArabicDigits(currentChapter.content.length)} محاور تاريخية موثقة</span>
              </div>

              {/* عنوان المحطة الرئيسي والملخص التنفيذي */}
              <div className="space-y-2.5">
                <h2 className="text-xl sm:text-3xl font-bold font-surah-title text-[#0F2E26] dark:text-[#F6F2E9] leading-snug">
                  {currentChapter.title}
                </h2>
                <p
                  style={{ fontSize: `${Math.round(15 * fontScale)}px` }}
                  className="text-[#545149] dark:text-[#B8B3A6] leading-relaxed max-w-3xl"
                >
                  {currentChapter.summary}
                </p>
              </div>

              {/* شريط الإجراءات الموحد للمحطة */}
              <div className="pt-3 border-t border-[#D8D1C0] dark:border-[#243B34] flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleCompleted(currentChapter.id)}
                  className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-bold border transition flex items-center gap-1.5 whitespace-nowrap ${
                    completedIds.includes(currentChapter.id)
                      ? 'bg-[#059669] text-[#F6F2E9] border-[#059669]'
                      : 'bg-[#F6F2E9] dark:bg-[#0C1815] text-[#0F2E26] dark:text-[#B8B3A6] border-[#D8D1C0] dark:border-[#D4AF47]/40 hover:border-[#059669]'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    {completedIds.includes(currentChapter.id)
                      ? 'تمت قراءة المحطة ✓'
                      : 'تحديد المحطة كمقروءة'}
                  </span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopyChapter(currentChapter, selectedChapterIndex)}
                    className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#F6F2E9] dark:bg-[#0C1815] text-[#0F2E26] dark:text-[#F6F2E9] border border-[#D8D1C0] dark:border-[#D4AF47]/40 text-xs font-bold flex items-center gap-1.5 hover:border-[#059669] transition whitespace-nowrap"
                    title="نسخ نص المحطة بالكامل"
                  >
                    {copiedId === currentChapter.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#059669] dark:text-[#D4AF47]" />
                        <span>تم النسخ</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-[#059669] dark:text-[#D4AF47]" />
                        <span>نسخ المحطة</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleShareChapter(currentChapter, selectedChapterIndex)}
                    className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-[#F6F2E9] border border-[#C59B27]/55 text-xs font-bold flex items-center gap-1.5 transition whitespace-nowrap"
                    title="مشاركة المحطة"
                  >
                    <Share2 className="w-3.5 h-3.5 text-[#C59B27]" />
                    <span>مشاركة</span>
                  </button>
                </div>
              </div>
            </header>

            {/* المتن التاريخي المنسق للمحطة (قراءة تحريرية صافية بفواصل شعرية دون صناديق مكدسة) */}
            <section
              aria-label="الوقائع التاريخية التفصيلية للمحطة"
              className="bg-white dark:bg-[#071D15] border border-[#D8D1C0] dark:border-[#243B34] rounded-3xl p-5 sm:p-8 shadow-2xs"
            >
              <div className="flex items-center justify-between pb-4 mb-2 border-b border-[#D8D1C0] dark:border-[#243B34] text-xs">
                <div className="font-bold text-[#059669] dark:text-[#D4AF47] flex items-center gap-2">
                  <BookMarked className="w-4 h-4 shrink-0" />
                  <span>الوقائع والمحاور التاريخية الموثقة</span>
                </div>
                <span className="text-[#545149] dark:text-[#B8B3A6] tabular-nums">
                  مقياس القراءة: {toArabicDigits(Math.round(fontScale * 100))}٪
                </span>
              </div>

              <div className="divide-y divide-[#059669]/15 dark:divide-[#C59B27]/20">
                {currentChapter.content.map((paragraph, idx) => (
                  <article key={idx} className="py-5 first:pt-3 last:pb-1">
                    <div className="flex items-center gap-2 mb-2 text-xs font-bold text-[#059669] dark:text-[#D4AF47]">
                      <span className="w-6 h-6 rounded-lg bg-[#059669]/12 dark:bg-[#C59B27]/15 text-[#059669] dark:text-[#D4AF47] flex items-center justify-center font-mono tabular-nums text-[11px]">
                        {toArabicDigits(idx + 1)}
                      </span>
                      <span>
                        {ARABIC_ORDINALS[idx] || `المحور ${toArabicDigits(idx + 1)}`}
                      </span>
                    </div>
                    <p
                      style={{ fontSize: `${Math.round(17 * fontScale)}px` }}
                      className="text-[#0F2E26] dark:text-[#F6F2E9] leading-[2.1] select-text max-w-3xl"
                    >
                      {renderFormattedSeerahParagraph(paragraph)}
                    </p>
                  </article>
                ))}
              </div>
            </section>

            {/* شريط التنقل السفلي بين المحطات السابقة والتالية والفهرس */}
            <nav
              aria-label="التنقل بين المحطة السابقة والتالية"
              className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1"
            >
              <button
                type="button"
                onClick={() => {
                  if (selectedChapterIndex > 0) {
                    openChapterPage(selectedChapterIndex - 1);
                  }
                }}
                disabled={!prevChapter}
                className="p-3.5 rounded-2xl bg-white dark:bg-[#0F2E26] border border-[#D8D1C0] dark:border-[#243B34] text-right flex items-center gap-2.5 disabled:opacity-35 hover:border-[#059669] dark:hover:border-[#D4AF47] transition rwr-focus"
              >
                <ChevronRight className="w-4 h-4 text-[#059669] dark:text-[#D4AF47] shrink-0" />
                <div className="min-w-0">
                  <span className="block text-[10px] text-[#545149] dark:text-[#B8B3A6]">
                    المحطة السابقة
                  </span>
                  <span className="block text-xs font-bold text-[#0F2E26] dark:text-[#F6F2E9] truncate">
                    {prevChapter ? prevChapter.title : 'أنت في المحطة الأولى'}
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => openChapterPage(null)}
                className="p-3.5 rounded-2xl bg-[#FAF7F0] dark:bg-[#071D15] border border-[#D8D1C0] dark:border-[#243B34] text-center flex items-center justify-center gap-2 text-xs font-bold text-[#059669] dark:text-[#D4AF47] hover:border-[#059669] transition rwr-focus whitespace-nowrap"
              >
                <ListChecks className="w-4 h-4 shrink-0" />
                <span>فهرس جميع المحطات ({toArabicDigits(SEERAH_DATA.length)})</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (selectedChapterIndex < SEERAH_DATA.length - 1) {
                    openChapterPage(selectedChapterIndex + 1);
                  }
                }}
                disabled={!nextChapter}
                className="p-3.5 rounded-2xl bg-[#059669] hover:bg-[#047857] text-[#F6F2E9] border border-[#C59B27]/55 text-left flex items-center justify-between gap-2.5 disabled:opacity-35 transition rwr-focus"
              >
                <div className="min-w-0 text-right">
                  <span className="block text-[10px] text-[#D4AF47]">المحطة التالية</span>
                  <span className="block text-xs font-bold text-[#F6F2E9] truncate">
                    {nextChapter ? nextChapter.title : 'أتممت المحطة الأخيرة'}
                  </span>
                </div>
                <ChevronLeft className="w-4 h-4 text-[#D4AF47] shrink-0" />
              </button>
            </nav>
          </div>
        ) : (
          /* ============================================================== */
          /* ب. صفحة الفهرس الزمني لمحطات السيرة (كل بطاقة تفتح صفحة مستقلة) */
          /* ============================================================== */
          <div className="space-y-5 animate-fade-in">
            {/* الترويسة التعريفية وشريط التصفية والبحث بدون صناديق متداخلة */}
            <section className="bg-white dark:bg-[#0F2E26]/85 border border-[#D8D1C0] dark:border-[#243B34] rounded-3xl p-4 sm:p-6 shadow-2xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D8D1C0] dark:border-[#243B34] pb-3.5">
                <div className="space-y-1">
                  <h2 className="text-base sm:text-xl font-bold font-surah-title text-[#0F2E26] dark:text-[#F6F2E9]">
                    محطات السيرة النبوية الشريفة
                  </h2>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#545149] dark:text-[#B8B3A6]">
                    <span>{toArabicDigits(SEERAH_DATA.length)} محطات تاريخية موثقة</span>
                    <span aria-hidden="true">·</span>
                    <span>العهدان المكي والمدني (٥٧١م — ١١هـ)</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-bold text-[#059669] dark:text-[#D4AF47] tabular-nums">
                      المنجز: {toArabicDigits(completedIds.length)} من{' '}
                      {toArabicDigits(SEERAH_DATA.length)} ({toArabicDigits(completionPercent)}٪)
                    </span>
                  </div>
                </div>

                {lastReadChapter && (
                  <button
                    type="button"
                    onClick={() => {
                      const idx = SEERAH_DATA.findIndex((c) => c.id === lastReadChapter.id);
                      if (idx >= 0) openChapterPage(idx);
                    }}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-[#F6F2E9] text-xs font-bold flex items-center gap-1.5 transition shrink-0 whitespace-nowrap"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-[#D4AF47] shrink-0" />
                    <span>متابعة: {lastReadChapter.title}</span>
                  </button>
                )}
              </div>

              {/* شريط البحث وتصفية العهد (المكي / المدني) */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#059669] dark:text-[#D4AF47] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="ابحث في المحطات، الغزوات، الأحداث، أو التواريخ..."
                    aria-label="البحث في محطات السيرة النبوية"
                    className="w-full min-h-[42px] bg-[#F6F2E9] dark:bg-[#0C1815] border border-[#D8D1C0] dark:border-[#243B34] rounded-xl pr-10 pl-4 py-2 text-xs sm:text-sm text-[#0F2E26] dark:text-[#F6F2E9] placeholder:text-[#545149]/70 dark:placeholder:text-[#B8B3A6]/60 focus:outline-none rwr-focus"
                  />
                </div>

                <div className="grid grid-cols-3 gap-1 bg-[#F6F2E9] dark:bg-[#0C1815] p-1 rounded-xl border border-[#D8D1C0] dark:border-[#243B34] text-xs shrink-0">
                  <button
                    type="button"
                    onClick={() => setEraFilter('all')}
                    className={`py-1.5 px-3 rounded-lg font-bold transition whitespace-nowrap ${
                      eraFilter === 'all'
                        ? 'bg-[#059669] text-[#F6F2E9] shadow-2xs'
                        : 'text-[#545149] dark:text-[#B8B3A6] hover:text-[#0F2E26] dark:hover:text-[#F6F2E9]'
                    }`}
                  >
                    الكل ({toArabicDigits(SEERAH_DATA.length)})
                  </button>
                  <button
                    type="button"
                    onClick={() => setEraFilter('makki')}
                    className={`py-1.5 px-3 rounded-lg font-bold transition whitespace-nowrap ${
                      eraFilter === 'makki'
                        ? 'bg-[#059669] text-[#F6F2E9] shadow-2xs'
                        : 'text-[#545149] dark:text-[#B8B3A6] hover:text-[#0F2E26] dark:hover:text-[#F6F2E9]'
                    }`}
                  >
                    العهد المكي (٤)
                  </button>
                  <button
                    type="button"
                    onClick={() => setEraFilter('madani')}
                    className={`py-1.5 px-3 rounded-lg font-bold transition whitespace-nowrap ${
                      eraFilter === 'madani'
                        ? 'bg-[#059669] text-[#F6F2E9] shadow-2xs'
                        : 'text-[#545149] dark:text-[#B8B3A6] hover:text-[#0F2E26] dark:hover:text-[#F6F2E9]'
                    }`}
                  >
                    العهد المدني (٣)
                  </button>
                </div>
              </div>
            </section>

            {/* قائمة بطاقات المحطات — كل بطاقة تفتح صفحة قراءة مستقلة عند النقر */}
            <section aria-label="قائمة محطات السيرة النبوية" className="space-y-3">
              {filteredChapters.map(({ chapter: ch, originalIndex: idx }) => {
                const isCompleted = completedIds.includes(ch.id);
                const era = getChapterEra(ch.id);

                return (
                  <article
                    key={ch.id}
                    onClick={() => openChapterPage(idx)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        openChapterPage(idx);
                      }
                    }}
                    className="p-4 sm:p-6 rounded-3xl border border-[#D8D1C0] dark:border-[#243B34] bg-white dark:bg-[#071D15] hover:border-[#059669] dark:hover:border-[#D4AF47] transition cursor-pointer group shadow-2xs space-y-3 rwr-focus"
                  >
                    {/* السطر العلوي: بيانات المحطة الوصفية بهدوء بصري دون كبسولات مزدحمة */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#059669] dark:text-[#D4AF47]">
                        <span className="font-mono tabular-nums font-bold">
                          المحطة {toArabicDigits(idx + 1)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{ch.period}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#545149] dark:text-[#B8B3A6]">
                          {era === 'makki' ? 'العهد المكي' : 'العهد المدني'} (
                          {toArabicDigits(ch.content.length)} محاور)
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => handleToggleCompleted(ch.id, e)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition flex items-center gap-1 whitespace-nowrap ${
                          isCompleted
                            ? 'bg-[#059669] text-[#F6F2E9] border-[#059669]'
                            : 'bg-[#F6F2E9] dark:bg-[#0F2E26] text-[#545149] dark:text-[#B8B3A6] border-[#D8D1C0] dark:border-[#243B34]'
                        }`}
                        title={
                          isCompleted ? 'إلغاء تحديد المحطة كمقروءة' : 'تحديد المحطة كمقروءة'
                        }
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>{isCompleted ? 'مقروءة ✓' : 'تحديد كمقروءة'}</span>
                      </button>
                    </div>

                    {/* عنوان المحطة والملخص المنهجي */}
                    <div className="space-y-1.5">
                      <h3 className="font-bold text-base sm:text-xl text-[#0F2E26] dark:text-[#F6F2E9] group-hover:text-[#059669] dark:group-hover:text-[#C59B27] transition font-surah-title">
                        {ch.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#545149] dark:text-[#B8B3A6] leading-relaxed">
                        {ch.summary}
                      </p>
                    </div>

                    {/* شريط فتح صفحة المحطة المستقلة */}
                    <div className="pt-2.5 border-t border-[#D8D1C0] dark:border-[#243B34] flex items-center justify-between text-xs font-bold text-[#059669] dark:text-[#D4AF47]">
                      <span>فتح صفحة المحطة وقراءة الوقائع التفصيلية</span>
                      <ChevronLeft className="w-4 h-4 shrink-0 group-hover:-translate-x-0.5 transition-transform" />
                    </div>
                  </article>
                );
              })}

              {filteredChapters.length === 0 && (
                <div className="p-8 rounded-3xl bg-white dark:bg-[#0F2E26]/70 border border-[#D8D1C0] dark:border-[#243B34] text-center space-y-3">
                  <p className="font-bold text-sm text-[#0F2E26] dark:text-[#F6F2E9]">
                    لا توجد محطات مطابقة لعبارة البحث الحالية
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setEraFilter('all');
                    }}
                    className="px-4 py-2 rounded-xl bg-[#059669] text-[#F6F2E9] text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>إعادة عرض جميع المحطات</span>
                  </button>
                </div>
              )}
            </section>
          </div>
        )}
        </main>
      </div>

      {/* 3. تذييل الصفحة الهادئ */}
      <footer className="mt-auto border-t border-[#D8D1C0] dark:border-[#243B34] bg-[#FAF7F0] dark:bg-[#0F2E26] px-3 sm:px-6 py-3.5 text-xs text-[#545149] dark:text-[#B8B3A6] shrink-0">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <span>اللهم صلِّ وسلِّم وبارك على نبينا محمد وعلى آله وصحبه أجمعين</span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-[#059669] hover:bg-[#047857] text-[#F6F2E9] rounded-xl text-xs font-bold transition shadow-2xs rwr-focus min-h-[38px] whitespace-nowrap"
          >
            العودة للشاشة الرئيسية
          </button>
        </div>
      </footer>
    </div>
  );
};
