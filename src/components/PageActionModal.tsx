import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  X,
  Bookmark,
  BookOpen,
  Volume2,
  Repeat,
  Share2,
  Copy,
  Check,
  Info,
  Loader2,
  ChevronRight,
  ChevronLeft,
  ChevronUp,
  Plus,
  Minus,
  RotateCcw,
  ExternalLink
} from 'lucide-react';
import { PageMeta } from '../types/quran';
import { toArabicDigits, getJuzName } from '../utils/arabicNumbers';
import { saveBookmark } from '../utils/bookmarkStorage';
import { PageAyah, getAyahsForPage } from '../utils/pageAyahs';
import { getPageTafsir } from '../utils/tafsirStorage';
import {
  TafsirSource,
  TAFSIR_SOURCES,
  getAyahTafsirContent,
} from '../utils/extendedTafsirStorage';
import {
  AyahHighlightColor,
  AYAH_HIGHLIGHT_COLORS,
  getAyahHighlightColor,
  setAyahHighlightColor,
} from '../utils/ayahHighlights';

interface PageActionModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentPage: number;
  pageMeta: PageMeta | undefined;
  onOpenTafsir: () => void;
  onPlayAudio: () => void;
  onOpenMemorization: () => void;
  isBookmarked: boolean;
  onToggleBookmark: () => void;
}

const QUICK_TAFSIR_SOURCES: { id: TafsirSource; label: string }[] = [
  { id: 'muyassar', label: 'الميسر' },
  { id: 'saadi', label: 'السعدي' },
  { id: 'ibnkathir', label: 'ابن كثير' },
  { id: 'tabari', label: 'الطبري' },
  { id: 'baghawi', label: 'البغوي' },
  { id: 'irab', label: 'الإعراب' },
  { id: 'words', label: 'معاني الكلمات' },
  { id: 'asbab_nuzul', label: 'أسباب النزول' },
];

export const PageActionModal: React.FC<PageActionModalProps> = ({
  isOpen,
  onClose,
  currentPage,
  pageMeta,
  onOpenTafsir,
  onPlayAudio,
  onOpenMemorization,
}) => {
  const [showSavedToast, setShowSavedToast] = useState<boolean>(false);
  const [showShareToast, setShowShareToast] = useState<boolean>(false);
  const [showCopyToast, setShowCopyToast] = useState<boolean>(false);
  const [showAyahCopyToast, setShowAyahCopyToast] = useState<boolean>(false);
  const [showTafsirCopyToast, setShowTafsirCopyToast] = useState<boolean>(false);
  const [highlightToastText, setHighlightToastText] = useState<string | null>(null);
  const [, setHighlightTick] = useState<number>(0);

  // حالة الآية المحددة وقارئ التفسير المباشر داخل النافذة
  const [pageAyahs, setPageAyahs] = useState<PageAyah[]>([]);
  const [longPressedAyah, setLongPressedAyah] = useState<PageAyah | null>(null);
  const [pickedPageAyah, setPickedPageAyah] = useState<PageAyah | null>(null);
  const [isAyahTafsirVisible, setIsAyahTafsirVisible] = useState<boolean>(false);
  const [activeTafsirSource, setActiveTafsirSource] = useState<TafsirSource>('muyassar');
  const [ayahTafsirText, setAyahTafsirText] = useState<string>('');
  const [isLoadingTafsir, setIsLoadingTafsir] = useState<boolean>(false);
  const [tafsirError, setTafsirError] = useState<string | null>(null);
  const [tafsirFontStep, setTafsirFontStep] = useState<number>(1);
  const TAFSIR_FONT_SIZE_CLASSES = [
    'text-[13px]',
    'text-[15px]',
    'text-[17px]',
    'text-[19px]',
    'text-[21px]',
  ] as const;

  const tafsirRequestIdRef = useRef<number>(0);
  const tafsirPanelRef = useRef<HTMLDivElement | null>(null);

  // مزامنة الآية المحددة وآيات الصفحة عند فتح النافذة أو تبديل الصفحة
  useEffect(() => {
    if (!isOpen) {
      setIsAyahTafsirVisible(false);
      setTafsirError(null);
      return;
    }

    let parsedLongPressed: PageAyah | null = null;
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('rwr_long_pressed_ayah_v1');
        if (raw) {
          const parsed = JSON.parse(raw) as PageAyah;
          if (
            parsed &&
            typeof parsed.ayahNumber === 'number' &&
            parsed.text &&
            (!parsed.page || parsed.page === currentPage)
          ) {
            parsedLongPressed = parsed;
          }
        }
      } catch {}
    }

    setLongPressedAyah(parsedLongPressed);
    setPickedPageAyah(parsedLongPressed);
    setIsAyahTafsirVisible(false);
    setActiveTafsirSource('muyassar');
    setAyahTafsirText('');
    setTafsirError(null);

    let isMounted = true;
    const targetPage = parsedLongPressed?.page || currentPage;
    getAyahsForPage(targetPage)
      .then((ayahs) => {
        if (!isMounted) return;
        setPageAyahs(ayahs);
        if (!parsedLongPressed && ayahs.length > 0) {
          setPickedPageAyah(ayahs[0]);
        }
      })
      .catch(() => {
        if (isMounted) setPageAyahs([]);
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, currentPage]);

  // إغلاق النافذة بزر Escape لتجربة قراءة سلسة
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isAyahTafsirVisible) {
          setIsAyahTafsirVisible(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isAyahTafsirVisible, onClose]);

  const targetTafsirAyah: PageAyah | null = longPressedAyah || pickedPageAyah;

  // جلب تفسير الآية المحددة بدقة (محلياً أولاً للتفسير الميسر لضمان السرعة والعمل دون إنترنت)
  const fetchSelectedAyahTafsir = useCallback(
    async (ayah: PageAyah, source: TafsirSource) => {
      const reqId = ++tafsirRequestIdRef.current;
      setIsLoadingTafsir(true);
      setTafsirError(null);

      try {
        let resolvedText = '';
        if (source === 'muyassar') {
          const pageItems = await getPageTafsir(ayah.page || currentPage);
          const exactMatch = pageItems.find(
            (item) =>
              item.surahNumber === ayah.surahNumber &&
              item.ayahNumber === ayah.ayahNumber
          );
          if (exactMatch && exactMatch.tafsir) {
            resolvedText = exactMatch.tafsir;
          } else {
            resolvedText = await getAyahTafsirContent(
              ayah.surahNumber,
              ayah.ayahNumber,
              'muyassar',
              ayah.text
            );
          }
        } else {
          resolvedText = await getAyahTafsirContent(
            ayah.surahNumber,
            ayah.ayahNumber,
            source,
            undefined,
            ayah.page || currentPage
          );
        }

        if (reqId !== tafsirRequestIdRef.current) return;

        if (resolvedText && resolvedText.trim().length > 0) {
          setAyahTafsirText(resolvedText);
        } else {
          setAyahTafsirText('');
          setTafsirError('لم يتم العثور على نص تفسير مسجل لهذه الآية الكريمة حالياً.');
        }
      } catch (err) {
        if (reqId !== tafsirRequestIdRef.current) return;
        setTafsirError(
          err instanceof Error && err.message
            ? err.message
            : 'تعذر جلب التفسير في الوقت الحالي. يمكنك المحاولة مجدداً.'
        );
      } finally {
        if (reqId === tafsirRequestIdRef.current) {
          setIsLoadingTafsir(false);
        }
      }
    },
    [currentPage]
  );

  // إعادة الجلب تلقائياً عند تفعيل العرض أو تغيير الآية أو مصدر التفسير
  useEffect(() => {
    if (!isOpen || !isAyahTafsirVisible || !targetTafsirAyah) return;
    fetchSelectedAyahTafsir(targetTafsirAyah, activeTafsirSource);
  }, [isOpen, isAyahTafsirVisible, targetTafsirAyah, activeTafsirSource, fetchSelectedAyahTafsir]);

  if (!isOpen) return null;

  const activeHighlightColor: AyahHighlightColor | null = longPressedAyah
    ? getAyahHighlightColor(longPressedAyah.surahNumber, longPressedAyah.ayahNumber)
    : null;

  const currentAyahIndex = targetTafsirAyah
    ? pageAyahs.findIndex(
        (a) =>
          a.surahNumber === targetTafsirAyah.surahNumber &&
          a.ayahNumber === targetTafsirAyah.ayahNumber
      )
    : -1;

  const handleToggleInlineTafsir = () => {
    if (!targetTafsirAyah) return;
    const nextVisible = !isAyahTafsirVisible;
    setIsAyahTafsirVisible(nextVisible);
    if (nextVisible) {
      setTimeout(() => {
        tafsirPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 60);
    }
  };

  const handleStepAyah = (direction: 'prev' | 'next') => {
    if (currentAyahIndex < 0) return;
    const nextIdx = direction === 'prev' ? currentAyahIndex - 1 : currentAyahIndex + 1;
    const nextAyah = pageAyahs[nextIdx];
    if (!nextAyah) return;
    if (longPressedAyah) {
      setLongPressedAyah(nextAyah);
      try {
        localStorage.setItem('rwr_long_pressed_ayah_v1', JSON.stringify(nextAyah));
      } catch {}
    }
    setPickedPageAyah(nextAyah);
  };

  const activeSourceMeta =
    TAFSIR_SOURCES.find((s) => s.id === activeTafsirSource) ||
    TAFSIR_SOURCES.find((s) => s.id === 'muyassar');

  const handleCopySelectedAyahTafsir = async () => {
    if (!targetTafsirAyah || !ayahTafsirText) return;
    const sourceLabel = activeSourceMeta?.title || 'التفسير الميسر';
    const attribution = activeSourceMeta?.attribution || 'مركز تفسير للدراسات القرآنية (https://tafsir.net) — CC BY 4.0';
    const formatted = `﴿ ${targetTafsirAyah.text} ﴾\n[سورة ${targetTafsirAyah.surahName}: ${targetTafsirAyah.ayahNumber}]\n\n${sourceLabel}:\n${ayahTafsirText}\n(${attribution})\n\nبواسطة تطبيق روح وريحان`;
    try {
      await navigator.clipboard.writeText(formatted);
      setShowTafsirCopyToast(true);
      setTimeout(() => setShowTafsirCopyToast(false), 2200);
    } catch {}
  };

  const handleSelectHighlightColor = (color: AyahHighlightColor | null) => {
    if (!longPressedAyah) return;
    const nextColor = activeHighlightColor === color ? null : color;
    setAyahHighlightColor(
      longPressedAyah.surahNumber,
      longPressedAyah.ayahNumber,
      longPressedAyah.page || currentPage,
      nextColor,
      longPressedAyah.surahName
    );
    setHighlightTick((prev) => prev + 1);
    const colorMeta = AYAH_HIGHLIGHT_COLORS.find((c) => c.id === nextColor);
    setHighlightToastText(
      nextColor && colorMeta
        ? `تم تمييز الآية ${toArabicDigits(longPressedAyah.ayahNumber)} باللون ال${colorMeta.labelAr} وحفظها محلياً`
        : `تمت إزالة تمييز الآية ${toArabicDigits(longPressedAyah.ayahNumber)}`
    );
    setTimeout(() => setHighlightToastText(null), 2200);
  };

  const handleCopyLongPressedAyah = async () => {
    if (!longPressedAyah) return;
    try {
      const ayahFormatted = `${longPressedAyah.text.trim()} ﴿${toArabicDigits(longPressedAyah.ayahNumber)}﴾\n[سورة ${longPressedAyah.surahName} — الآية ${toArabicDigits(longPressedAyah.ayahNumber)} • صفحة ${toArabicDigits(longPressedAyah.page || currentPage)}]\nرَوْحٌ وَرَيْحَانٌ | مصحف المدينة المنورة`;
      await navigator.clipboard.writeText(ayahFormatted);
      setShowAyahCopyToast(true);
      setTimeout(() => setShowAyahCopyToast(false), 2000);
    } catch {}
  };

  const handleShareLongPressedAyah = async () => {
    if (!longPressedAyah) return;
    const shareOrigin = typeof window !== 'undefined' ? window.location.origin : '';
    const text = `${longPressedAyah.text.trim()} ﴿${toArabicDigits(longPressedAyah.ayahNumber)}﴾\n[سورة ${longPressedAyah.surahName} — الآية ${toArabicDigits(longPressedAyah.ayahNumber)} • صفحة ${toArabicDigits(longPressedAyah.page || currentPage)}]\nتطبيق رَوْحٌ وَرَيْحَانٌ:\n${shareOrigin}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `سورة ${longPressedAyah.surahName} - آية ${toArabicDigits(longPressedAyah.ayahNumber)}`,
          text,
          url: window.location.href,
        });
      } catch {}
    } else {
      try {
        await navigator.clipboard.writeText(text);
        setShowShareToast(true);
        setTimeout(() => setShowShareToast(false), 2000);
      } catch {}
    }
  };

  const handleSaveStopBookmark = () => {
    const targetPage = longPressedAyah?.page || currentPage;
    const targetSurah = longPressedAyah?.surahName || pageMeta?.surahName || 'الفاتحة';
    const label = longPressedAyah
      ? `صفحة ${targetPage} - سورة ${targetSurah} (آية ${toArabicDigits(longPressedAyah.ayahNumber)})`
      : `صفحة ${currentPage} - سورة ${pageMeta?.surahName}`;
    saveBookmark(
      targetPage,
      targetSurah,
      longPressedAyah?.juz || pageMeta?.juz || 1,
      label
    );
    window.dispatchEvent(new CustomEvent('rwr-bookmarks-changed'));
    setShowSavedToast(true);
    setTimeout(() => {
      setShowSavedToast(false);
      onClose();
    }, 1200);
  };

  const handleCopyFullPageText = async () => {
    try {
      const ayahs = await getAyahsForPage(currentPage);
      const formatted = ayahs
        .map((a) => `${a.text} ﴿${toArabicDigits(a.ayahNumber)}﴾`)
        .join(' ');
      const fullText = `${formatted}\n\n[سورة ${pageMeta?.surahName || ''} — صفحة ${toArabicDigits(currentPage)} • ${getJuzName(pageMeta?.juz || 1)}]\nرَوْحٌ وَرَيْحَانٌ | مصحف المدينة المنورة`;
      await navigator.clipboard.writeText(fullText);
      setShowCopyToast(true);
      setTimeout(() => setShowCopyToast(false), 2000);
    } catch {}
  };

  const handleShare = async () => {
    const shareOrigin = typeof window !== 'undefined' ? window.location.origin : '';
    const text = `تطبيق روح وريحان: القرآن الكريم بدون انترنت\nقراءة سورة ${pageMeta?.surahName} (صفحة ${currentPage} - ${getJuzName(pageMeta?.juz || 1)})\n${shareOrigin}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `مصحف المدينة - صفحة ${currentPage}`,
          text: text,
          url: window.location.href,
        });
      } catch {
        // User cancelled
      }
    } else {
      navigator.clipboard.writeText(text);
      setShowShareToast(true);
      setTimeout(() => setShowShareToast(false), 2000);
    }
  };

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label={`خدمات وإجراءات صفحة ${toArabicDigits(currentPage)}`}
      data-safe-area-managed="true"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-2 pt-[max(0.75rem,var(--rwr-safe-top,0px))] pb-[max(0.75rem,var(--rwr-safe-bottom,0px))] pl-[max(0.5rem,var(--rwr-safe-left,0px))] pr-[max(0.5rem,var(--rwr-safe-right,0px))] sm:p-4 animate-fade-in select-none"
      onClick={onClose}
    >
      <div
        data-no-safe-scroll-pad="true"
        onClick={(e) => e.stopPropagation()}
        className="bg-[#FFFDF8] dark:bg-[#071D15] border-2 border-[#059669]/45 dark:border-[#D4AF47]/65 rounded-3xl w-full max-w-md max-h-[calc(100dvh-var(--rwr-safe-top,0px)-var(--rwr-safe-bottom,0px)-1.5rem)] flex flex-col overflow-hidden shadow-2xl text-[#0F2E26] dark:text-[#F6F2E9] animate-slide-up"
      >
        {/* ترويسة نافذة خيارات الصفحة متوافقة مع الوضعين الفاتح والداكن */}
        <div className="px-4 py-3.5 bg-[#0F2E26] dark:bg-[#051610] border-b border-[#D8D1C0] flex items-center justify-between text-[#F6F2E9] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#C59B27] text-[#0F2E26] flex items-center justify-center font-bold text-xs shadow-xs shrink-0">
              {toArabicDigits(currentPage)}
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-sm sm:text-base text-[#F6F2E9] font-surah-title truncate">
                خدمات وإجراءات صفحة {toArabicDigits(currentPage)}
              </h3>
              <p className="text-[11px] text-[#B8B3A6] truncate">
                سورة {pageMeta?.surahName} · {getJuzName(pageMeta?.juz || 1)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-[#F6F2E9] flex items-center justify-center transition rwr-focus shrink-0"
            aria-label="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* تنبيهات النجاح */}
        {showSavedToast && (
          <div className="bg-[#059669] text-[#F6F2E9] px-4 py-2 text-xs flex items-center justify-center gap-2 border-b border-[#D8D1C0] animate-fade-in font-bold shrink-0">
            <Check className="w-4 h-4 text-[#D4AF47]" />
            <span>تم حفظ علامة التوقف عند هذه الصفحة بنجاح</span>
          </div>
        )}

        {highlightToastText && (
          <div className="bg-[#059669] text-[#F6F2E9] px-4 py-2 text-xs flex items-center justify-center gap-2 border-b border-[#D8D1C0] animate-fade-in font-bold shrink-0">
            <Check className="w-4 h-4 text-[#D4AF47]" />
            <span>{highlightToastText}</span>
          </div>
        )}

        {showAyahCopyToast && (
          <div className="bg-[#059669] text-[#F6F2E9] px-4 py-2 text-xs flex items-center justify-center gap-2 border-b border-[#D8D1C0] animate-fade-in font-bold shrink-0">
            <Check className="w-4 h-4 text-[#D4AF47]" />
            <span>تم نسخ الآية المحددة بالرسم العثماني الكامل</span>
          </div>
        )}

        {showTafsirCopyToast && (
          <div className="bg-[#059669] text-[#F6F2E9] px-4 py-2 text-xs flex items-center justify-center gap-2 border-b border-[#D8D1C0] animate-fade-in font-bold shrink-0">
            <Check className="w-4 h-4 text-[#D4AF47]" />
            <span>تم نسخ الآية وتفسيرها موثّقاً بالمصدر</span>
          </div>
        )}

        {showCopyToast && (
          <div className="bg-[#059669] text-[#F6F2E9] px-4 py-2 text-xs flex items-center justify-center gap-2 border-b border-[#D8D1C0] animate-fade-in font-bold shrink-0">
            <Check className="w-4 h-4 text-[#D4AF47]" />
            <span>تم نسخ آيات الصفحة كاملة بالرسم العثماني</span>
          </div>
        )}

        {showShareToast && (
          <div className="bg-[#059669] text-[#F6F2E9] px-4 py-2 text-xs flex items-center justify-center gap-2 border-b border-[#D8D1C0] animate-fade-in font-bold shrink-0">
            <Check className="w-4 h-4 text-[#D4AF47]" />
            <span>تم نسخ رابط وتفاصيل المشاركة للحافظة</span>
          </div>
        )}

        {/* محتوى النافذة القابل للتمرير بسلاسة على الجوال */}
        <div className="flex-1 overflow-y-auto overscroll-contain">
          {/* قسم الوصول السريع وتمييز الآية المحددة بالضغط المطول (Long Press) */}
          {longPressedAyah ? (
            <div className="mx-3.5 mt-3.5 p-3 rounded-2xl bg-[#FFFDF8] dark:bg-[#142621] border-2 border-[#C59B27]/55 shadow-xs space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-lg bg-[#059669] text-[#F6F2E9] text-[11px] font-bold font-surah-title">
                  الآية المحددة: سورة {longPressedAyah.surahName} • آية {toArabicDigits(longPressedAyah.ayahNumber)}
                </span>
                <span className="text-[10px] font-bold text-[#8A6D2F] dark:text-[#D4AF47]">
                  تمييز وتفسير فوري
                </span>
              </div>

              <p
                className={`font-quran text-sm sm:text-base text-[#0F2E26] dark:text-[#F6F2E9] leading-relaxed bg-[#FFFDF8] dark:bg-[#071D15] px-3 py-2 rounded-xl border border-[#D8D1C0] dark:border-[#243B34] select-text ${
                  isAyahTafsirVisible ? '' : 'line-clamp-2'
                }`}
              >
                ﴿ {longPressedAyah.text} ﴾
              </p>

              {/* شريط تمييز الآية بالألوان (أصفر، أخضر، أزرق) مع الحفظ التلقائي في localStorage */}
              <div className="p-2 rounded-xl bg-[#FFFDF8] dark:bg-[#071D15] border border-[#D8D1C0] dark:border-[#243B34] flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[#0F2E26] dark:text-[#D4AF47]">
                  تمييز الآية باللون:
                </span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {AYAH_HIGHLIGHT_COLORS.map((c) => {
                    const isSelectedColor = activeHighlightColor === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => handleSelectHighlightColor(c.id)}
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1.5 transition active:scale-95 ${
                          isSelectedColor
                            ? c.activeBtnClass
                            : 'bg-[#FFFDF8] dark:bg-[#142621] border-[#D8D1C0] dark:border-[#243B34] text-[#0F2E26] dark:text-[#F6F2E9] hover:border-[#C59B27]'
                        }`}
                        title={`تمييز الآية باللون ال${c.labelAr}`}
                      >
                        <span className={`w-3 h-3 rounded-full border ${c.swatchClass}`} />
                        <span>{c.labelAr}</span>
                        {isSelectedColor && <Check className="w-3 h-3 stroke-[3]" />}
                      </button>
                    );
                  })}
                  {activeHighlightColor && (
                    <button
                      type="button"
                      onClick={() => handleSelectHighlightColor(null)}
                      className="px-2 py-1 rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300 text-[10px] font-bold hover:bg-rose-500/20 transition active:scale-95"
                      title="إزالة تمييز الآية"
                    >
                      إزالة
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={handleToggleInlineTafsir}
                  aria-expanded={isAyahTafsirVisible}
                  className={`min-h-[38px] px-2.5 py-1.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition active:scale-95 rwr-focus ${
                    isAyahTafsirVisible
                      ? 'bg-[#0F2E26] dark:bg-[#C59B27] text-[#F6F2E9] dark:text-[#0F2E26] ring-2 ring-[#C59B27]/60'
                      : 'bg-[#059669] hover:bg-[#047857] text-white'
                  }`}
                  title="عرض تفسير هذه الآية مباشرة داخل النافذة"
                >
                  {isAyahTafsirVisible ? (
                    <>
                      <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                      <span>إخفاء التفسير</span>
                    </>
                  ) : (
                    <>
                      <BookOpen className="w-3.5 h-3.5 shrink-0" />
                      <span>عرض التفسير</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleCopyLongPressedAyah}
                  className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-[#FFFDF8] dark:bg-[#071D15] hover:border-[#C59B27] border border-[#D8D1C0] dark:border-[#D4AF47]/40 text-[#0F2E26] dark:text-[#F6F2E9] font-bold text-xs flex items-center justify-center gap-1.5 transition active:scale-95 rwr-focus"
                >
                  <Copy className="w-3.5 h-3.5 text-[#059669] dark:text-[#D4AF47] shrink-0" />
                  <span>نسخ الآية</span>
                </button>

                <button
                  type="button"
                  onClick={handleShareLongPressedAyah}
                  className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-[#C59B27]/20 hover:bg-[#C59B27]/35 border border-[#C59B27]/55 text-[#0F2E26] dark:text-[#D4AF47] font-bold text-xs flex items-center justify-center gap-1.5 transition active:scale-95 rwr-focus"
                >
                  <Share2 className="w-3.5 h-3.5 shrink-0" />
                  <span>مشاركة الآية</span>
                </button>
              </div>
            </div>
          ) : pageAyahs.length > 0 && targetTafsirAyah ? (
            /* شريط اختيار آية وعرض تفسيرها الفوري عند فتح النافذة من شريط الصفحة */
            <div className="mx-3.5 mt-3.5 p-3 rounded-2xl bg-[#FFFDF8] dark:bg-[#142621] border border-[#D8D1C0] dark:border-[#D4AF47]/40 shadow-xs space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="page-action-ayah-select"
                  className="text-[11px] font-bold text-[#059669] dark:text-[#D4AF47]"
                >
                  تفسير فوري لآية محددة في الصفحة:
                </label>
                <span className="text-[10px] text-[#545149] dark:text-[#B8B3A6]">
                  {toArabicDigits(pageAyahs.length)} آية
                </span>
              </div>

              <div className="flex items-center gap-2">
                <select
                  id="page-action-ayah-select"
                  value={`${targetTafsirAyah.surahNumber}:${targetTafsirAyah.ayahNumber}`}
                  onChange={(e) => {
                    const [sNum, aNum] = e.target.value.split(':').map(Number);
                    const matched = pageAyahs.find(
                      (a) => a.surahNumber === sNum && a.ayahNumber === aNum
                    );
                    if (matched) setPickedPageAyah(matched);
                  }}
                  className="flex-1 min-w-0 min-h-[38px] px-2.5 py-1.5 rounded-xl bg-[#FFFDF8] dark:bg-[#071D15] border border-[#D8D1C0] dark:border-[#243B34] text-xs font-bold text-[#0F2E26] dark:text-[#F6F2E9] rwr-focus"
                >
                  {pageAyahs.map((a) => {
                    const snippet =
                      a.text.length > 34 ? `${a.text.slice(0, 34)}…` : a.text;
                    return (
                      <option
                        key={`${a.surahNumber}:${a.ayahNumber}`}
                        value={`${a.surahNumber}:${a.ayahNumber}`}
                      >
                        {a.surahName} ({toArabicDigits(a.ayahNumber)}) — {snippet}
                      </option>
                    );
                  })}
                </select>

                <button
                  type="button"
                  onClick={handleToggleInlineTafsir}
                  aria-expanded={isAyahTafsirVisible}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition active:scale-95 rwr-focus shrink-0 ${
                    isAyahTafsirVisible
                      ? 'bg-[#0F2E26] dark:bg-[#C59B27] text-[#F6F2E9] dark:text-[#0F2E26]'
                      : 'bg-[#059669] hover:bg-[#047857] text-white'
                  }`}
                >
                  {isAyahTafsirVisible ? (
                    <>
                      <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                      <span>إخفاء</span>
                    </>
                  ) : (
                    <>
                      <BookOpen className="w-3.5 h-3.5 shrink-0" />
                      <span>عرض التفسير</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : null}

          {/* لوحة عرض التفسير المباشر للآية المحددة داخل نافذة الإجراءات */}
          {isAyahTafsirVisible && targetTafsirAyah && (
            <div
              ref={tafsirPanelRef}
              className="mx-3.5 mt-3 rounded-2xl bg-white dark:bg-[#051E16] border-2 border-[#059669]/45 dark:border-[#D4AF47]/65 shadow-md overflow-hidden animate-fade-in"
            >
              {/* ترويسة لوحة تفسير الآية مع التنقل بين الآيات والتحكم بحجم الخط */}
              <div className="px-3 py-2.5 bg-[#F6F2E9] dark:bg-[#0C1815] border-b border-[#D8D1C0] dark:border-[#243B34] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <BookOpen className="w-4 h-4 text-[#059669] dark:text-[#D4AF47] shrink-0" />
                  <span className="text-xs font-bold text-[#0F2E26] dark:text-[#F6F2E9] font-surah-title truncate">
                    سورة {targetTafsirAyah.surahName} • الآية {toArabicDigits(targetTafsirAyah.ayahNumber)}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {/* التنقل السريع للآية السابقة/التالية في نفس الصفحة */}
                  {pageAyahs.length > 1 && currentAyahIndex >= 0 && (
                    <div className="flex items-center bg-white dark:bg-[#051610] rounded-lg border border-[#D8D1C0] dark:border-[#243B34] p-0.5">
                      <button
                        type="button"
                        onClick={() => handleStepAyah('prev')}
                        disabled={currentAyahIndex <= 0}
                        className="w-6 h-6 flex items-center justify-center rounded-md text-[#0F2E26] dark:text-[#F6F2E9] hover:bg-[#059669]/10 disabled:opacity-35 transition"
                        title="الآية السابقة"
                        aria-label="الآية السابقة"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStepAyah('next')}
                        disabled={currentAyahIndex >= pageAyahs.length - 1}
                        className="w-6 h-6 flex items-center justify-center rounded-md text-[#0F2E26] dark:text-[#F6F2E9] hover:bg-[#059669]/10 disabled:opacity-35 transition"
                        title="الآية التالية"
                        aria-label="الآية التالية"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  {/* تكبير وتصغير خط التفسير */}
                  <div className="flex items-center bg-white dark:bg-[#051610] rounded-lg border border-[#D8D1C0] dark:border-[#243B34] p-0.5">
                    <button
                      type="button"
                      onClick={() => setTafsirFontStep((s) => Math.max(0, s - 1))}
                      disabled={tafsirFontStep <= 0}
                      className="w-6 h-6 flex items-center justify-center rounded-md text-[#0F2E26] dark:text-[#F6F2E9] hover:bg-[#059669]/10 disabled:opacity-35 transition"
                      title="تصغير الخط"
                      aria-label="تصغير خط التفسير"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setTafsirFontStep((s) =>
                          Math.min(TAFSIR_FONT_SIZE_CLASSES.length - 1, s + 1)
                        )
                      }
                      disabled={tafsirFontStep >= TAFSIR_FONT_SIZE_CLASSES.length - 1}
                      className="w-6 h-6 flex items-center justify-center rounded-md text-[#0F2E26] dark:text-[#F6F2E9] hover:bg-[#059669]/10 disabled:opacity-35 transition"
                      title="تكبير الخط"
                      aria-label="تكبير خط التفسير"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>

              {/* شريط اختيار مصدر التفسير السريع */}
              <div className="px-3 py-2 bg-[#FFFDF8] dark:bg-[#071D15] border-b border-[#D8D1C0] dark:border-[#243B34] flex items-center gap-1.5 overflow-x-auto touch-pan-x">
                {QUICK_TAFSIR_SOURCES.map((src) => {
                  const isActive = activeTafsirSource === src.id;
                  return (
                    <button
                      key={src.id}
                      type="button"
                      onClick={() => setActiveTafsirSource(src.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition shrink-0 ${
                        isActive
                          ? 'bg-[#059669] text-[#F6F2E9] shadow-2xs'
                          : 'bg-[#FFFDF8] dark:bg-[#142621] text-[#545149] dark:text-[#B8B3A6] border border-[#D8D1C0] dark:border-[#243B34] hover:border-[#059669] dark:hover:border-[#D4AF47]'
                      }`}
                    >
                      {src.label}
                    </button>
                  );
                })}
              </div>

              {/* نص الآية الكريمة (عند الفتح من شريط الصفحة) + نص التفسير */}
              <div className="p-3.5 space-y-2.5 text-right">
                {!longPressedAyah && (
                  <p className="font-quran text-base sm:text-lg text-[#0F2E26] dark:text-[#F6F2E9] leading-loose pb-2.5 border-b border-[#D8D1C0] dark:border-[#243B34] select-text">
                    ﴿ {targetTafsirAyah.text} ﴾
                  </p>
                )}

                {isLoadingTafsir ? (
                  <div className="py-6 flex flex-col items-center justify-center gap-2 text-[#059669] dark:text-[#D4AF47]">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span className="text-xs font-bold">
                      جاري جلب {activeSourceMeta?.title || 'التفسير'} للآية الكريمة...
                    </span>
                  </div>
                ) : tafsirError ? (
                  <div className="py-4 text-center space-y-2">
                    <p className="text-xs text-rose-700 dark:text-rose-300 font-semibold">
                      {tafsirError}
                    </p>
                    <button
                      type="button"
                      onClick={() => fetchSelectedAyahTafsir(targetTafsirAyah, activeTafsirSource)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#059669] text-white text-xs font-bold hover:bg-[#047857] transition"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>إعادة المحاولة</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-[#059669] dark:text-[#D4AF47]">
                      <span>{activeSourceMeta?.title || 'التفسير الميسر'}</span>
                      <span className="text-[10px] font-normal text-[#545149] dark:text-[#B8B3A6] truncate">
                        {activeSourceMeta?.author}
                      </span>
                    </div>
                    <p
                      className={`text-[#1C1B18] dark:text-[#EAE3CF] leading-relaxed whitespace-pre-line select-text font-sans ${TAFSIR_FONT_SIZE_CLASSES[tafsirFontStep]}`}
                    >
                      {ayahTafsirText}
                    </p>
                    <p className="text-[10.5px] text-[#545149] dark:text-[#B8B3A6] pt-2 border-t border-dashed border-[#D8D1C0] dark:border-[#243B34] leading-relaxed">
                      {activeSourceMeta?.attribution}
                    </p>
                  </div>
                )}

                {/* إجراءات سريعة أسفل التفسير المباشر */}
                <div className="pt-2.5 border-t border-[#D8D1C0] dark:border-[#243B34] flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={handleCopySelectedAyahTafsir}
                    disabled={isLoadingTafsir || !ayahTafsirText}
                    className="min-h-[34px] px-2.5 py-1 rounded-xl bg-[#F6F2E9] dark:bg-[#0C1815] hover:bg-[#FAF7F0] dark:hover:bg-[#0F3527] border border-[#D8D1C0] dark:border-[#243B34] text-[#0F2E26] dark:text-[#F6F2E9] text-[11px] font-bold flex items-center gap-1.5 transition disabled:opacity-45"
                  >
                    {showTafsirCopyToast ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#0A9363]" />
                        <span>تم النسخ</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-[#059669] dark:text-[#D4AF47]" />
                        <span>نسخ الآية والتفسير</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenTafsir();
                    }}
                    className="min-h-[34px] px-2.5 py-1 rounded-xl text-[#059669] dark:text-[#D4AF47] hover:bg-[#059669]/10 dark:hover:bg-[#C59B27]/15 text-[11px] font-bold flex items-center gap-1 transition"
                  >
                    <span>تفسير الصفحة كاملة</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* شبكة خيارات الصفحة الستة المنظمة والفعالة بهوية روح وريحان */}
          <div className="p-3.5 sm:p-4 grid grid-cols-2 gap-2.5 text-xs">
          {/* 1. حفظ علامة توقف */}
          <button
            type="button"
            onClick={handleSaveStopBookmark}
            className="min-h-[84px] p-3 rounded-2xl bg-[#FFFDF8] dark:bg-[#142621] hover:border-[#C59B27] border border-[#C59B27]/55 flex flex-col items-center justify-center text-center gap-1.5 transition active:scale-95 group shadow-2xs rwr-focus"
          >
            <div className="w-9 h-9 rounded-xl bg-[#C59B27]/20 text-[#8A6D2F] dark:text-[#D4AF47] flex items-center justify-center group-hover:bg-[#C59B27] group-hover:text-[#0F2E26] transition">
              <Bookmark className="w-4 h-4 fill-current" />
            </div>
            <span className="font-bold text-[#0F2E26] dark:text-[#F6F2E9] text-xs">حفظ علامة التوقف</span>
            <span className="text-[10px] text-[#545149] dark:text-[#B8B3A6]">للعودة السريعة للصفحة</span>
          </button>

          {/* 2. تفسير الصفحة كاملاً */}
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenTafsir();
            }}
            className="min-h-[84px] p-3 rounded-2xl bg-[#FFFDF8] dark:bg-[#142621] hover:border-[#059669] dark:hover:border-[#D4AF47] border border-[#D8D1C0] dark:border-[#243B34] flex flex-col items-center justify-center text-center gap-1.5 transition active:scale-95 group shadow-2xs rwr-focus"
          >
            <div className="w-9 h-9 rounded-xl bg-[#059669]/15 text-[#059669] dark:text-[#D4AF47] flex items-center justify-center group-hover:bg-[#059669] group-hover:text-white transition">
              <BookOpen className="w-4 h-4" />
            </div>
            <span className="font-bold text-[#0F2E26] dark:text-[#F6F2E9] text-xs">تفسير الصفحة كاملاً</span>
            <span className="text-[10px] text-[#545149] dark:text-[#B8B3A6]">عرض جميع آيات الصفحة</span>
          </button>

          {/* 3. مشغل تلاوة الصفحة */}
          <button
            type="button"
            onClick={() => {
              onClose();
              onPlayAudio();
            }}
            className="min-h-[84px] p-3 rounded-2xl bg-[#FFFDF8] dark:bg-[#142621] hover:border-[#059669] dark:hover:border-[#D4AF47] border border-[#D8D1C0] dark:border-[#243B34] flex flex-col items-center justify-center text-center gap-1.5 transition active:scale-95 group shadow-2xs rwr-focus"
          >
            <div className="w-9 h-9 rounded-xl bg-[#059669]/15 text-[#059669] dark:text-[#D4AF47] flex items-center justify-center group-hover:bg-[#059669] group-hover:text-white transition">
              <Volume2 className="w-4 h-4" />
            </div>
            <span className="font-bold text-[#0F2E26] dark:text-[#F6F2E9] text-xs">مشغل تلاوة الصفحة</span>
            <span className="text-[10px] text-[#545149] dark:text-[#B8B3A6]">استماع متواصل للصفحة</span>
          </button>

          {/* 4. مساعد التحفيظ والتكرار */}
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenMemorization();
            }}
            className="min-h-[84px] p-3 rounded-2xl bg-[#FFFDF8] dark:bg-[#142621] hover:border-[#C59B27] border border-[#D8D1C0] dark:border-[#243B34] flex flex-col items-center justify-center text-center gap-1.5 transition active:scale-95 group shadow-2xs rwr-focus"
          >
            <div className="w-9 h-9 rounded-xl bg-[#C59B27]/20 text-[#8A6D2F] dark:text-[#D4AF47] flex items-center justify-center group-hover:bg-[#C59B27] group-hover:text-[#0F2E26] transition">
              <Repeat className="w-4 h-4" />
            </div>
            <span className="font-bold text-[#0F2E26] dark:text-[#F6F2E9] text-xs">مساعد التحفيظ</span>
            <span className="text-[10px] text-[#545149] dark:text-[#B8B3A6]">خطة الحفظ وتكرار الورد</span>
          </button>

          {/* 5. نسخ نص الصفحة كاملاً بالرسم العثماني */}
          <button
            type="button"
            onClick={handleCopyFullPageText}
            className="min-h-[84px] p-3 rounded-2xl bg-[#FFFDF8] dark:bg-[#142621] hover:border-[#059669] dark:hover:border-[#D4AF47] border border-[#D8D1C0] dark:border-[#243B34] flex flex-col items-center justify-center text-center gap-1.5 transition active:scale-95 group shadow-2xs rwr-focus"
          >
            <div className="w-9 h-9 rounded-xl bg-[#059669]/15 text-[#059669] dark:text-[#D4AF47] flex items-center justify-center group-hover:bg-[#059669] group-hover:text-white transition">
              <Copy className="w-4 h-4" />
            </div>
            <span className="font-bold text-[#0F2E26] dark:text-[#F6F2E9] text-xs">نسخ نص الصفحة</span>
            <span className="text-[10px] text-[#545149] dark:text-[#B8B3A6]">بالرسم العثماني الكامل</span>
          </button>

          {/* 6. مشاركة الصفحة */}
          <button
            type="button"
            onClick={handleShare}
            className="min-h-[84px] p-3 rounded-2xl bg-[#FFFDF8] dark:bg-[#142621] hover:border-[#C59B27] border border-[#D8D1C0] dark:border-[#243B34] flex flex-col items-center justify-center text-center gap-1.5 transition active:scale-95 group shadow-2xs rwr-focus"
          >
            <div className="w-9 h-9 rounded-xl bg-[#C59B27]/20 text-[#8A6D2F] dark:text-[#D4AF47] flex items-center justify-center group-hover:bg-[#C59B27] group-hover:text-[#0F2E26] transition">
              <Share2 className="w-4 h-4" />
            </div>
            <span className="font-bold text-[#0F2E26] dark:text-[#F6F2E9] text-xs">مشاركة الصفحة</span>
            <span className="text-[10px] text-[#545149] dark:text-[#B8B3A6]">إرسال وتذكير بالورد</span>
          </button>
          </div>
        </div>

        {/* تذييل */}
        <div className="px-4 py-2.5 bg-[#FAF7F0]/75 dark:bg-[#051610] border-t border-[#D8D1C0] dark:border-[#243B34] flex items-center justify-between text-xs shrink-0">
          <span className="text-[11px] text-[#545149] dark:text-[#B8B3A6] flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-[#059669] dark:text-[#D4AF47]" />
            <span>جميع إجراءات الصفحة موثقة وتعمل فوراً</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] px-3.5 py-1 bg-[#0F2E26] dark:bg-[#142621] hover:bg-[#059669] text-[#F6F2E9] border border-[#C59B27]/55 rounded-xl text-xs font-bold transition rwr-focus"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
