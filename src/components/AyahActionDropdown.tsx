import React, { useState, useEffect } from 'react';
import {
  Play,
  Pause,
  BookOpen,
  Bookmark,
  Copy,
  Check,
  User,
  X,
  Mic,
  HelpCircle,
  Feather,
  Scroll,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  Repeat,
  Share2,
  Heart,
  Clock,
  Search
} from 'lucide-react';
import { PageAyah } from '../utils/pageAyahs';
import { Reciter } from '../types/quran';
import { RECITERS } from '../data/reciters';
import { toArabicDigits } from '../utils/arabicNumbers';
import { saveBookmark } from '../utils/bookmarkStorage';
import { normalizeArabic } from '../utils/arabicSearch';
import {
  TafsirSource,
  TAFSIR_SOURCES,
  getAyahTafsirContent,
  getTafsirAttribution,
  QURTUBI_SUSPENDED_NOTICE,
} from '../utils/extendedTafsirStorage';

interface AyahActionDropdownProps {
  ayah: PageAyah;
  onClose: () => void;
  onPlayAyah: (ayah: PageAyah, reciterOverride?: Reciter) => void;
  isPlayingThisAyah: boolean;
  selectedReciter: Reciter;
  onSelectReciter?: (reciter: Reciter) => void;
  onOpenRecitersModal: () => void;
  onOpenMicTest?: (ayah: PageAyah) => void;
  onOpenWordLexicon?: (word: string, ayah: PageAyah) => void;
  onOpenRangeModal?: (ayah: PageAyah) => void;
  onSelectAdjacentAyah?: (direction: 'prev' | 'next') => void;
  hasPrevAyah?: boolean;
  hasNextAyah?: boolean;
  initialSource?: TafsirSource | null;
}

export const AyahActionDropdown: React.FC<AyahActionDropdownProps> = ({
  ayah,
  onClose,
  onPlayAyah,
  isPlayingThisAyah,
  selectedReciter,
  onSelectReciter,
  onOpenRecitersModal,
  onOpenMicTest,
  onOpenWordLexicon,
  onOpenRangeModal,
  onSelectAdjacentAyah,
  hasPrevAyah = false,
  hasNextAyah = false,
  initialSource = 'muyassar',
}) => {
  // حالة الانسدال التفاعلي (Accordion Dropdown): يفتح المصدر المختار تحت عنوانه مباشرةً
  const [expandedSource, setExpandedSource] = useState<TafsirSource | null>(initialSource);
  const [isReciterDropdownOpen, setIsReciterDropdownOpen] = useState<boolean>(false);
  const [reciterSearch, setReciterSearch] = useState<string>('');
  const [readingContent, setReadingContent] = useState<string>('');
  const [loadingContent, setLoadingContent] = useState<boolean>(false);
  const [contentError, setContentError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState<number>(0);
  const [copied, setCopied] = useState<boolean>(false);
  const [highlightedWord, setHighlightedWord] = useState(-1);
  useEffect(() => {
    if (!isPlayingThisAyah) {
      setHighlightedWord((prev) => (prev === -1 ? prev : -1));
      return;
    }
    const words = (ayah.text || '').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return;
    const startedAt = Date.now();
    setHighlightedWord((prev) => (prev === 0 ? prev : 0));
    const timer = window.setInterval(() => {
      const idx = Math.min(words.length - 1, Math.floor((Date.now() - startedAt) / 650));
      setHighlightedWord((prev) => (prev === idx ? prev : idx));
    }, 220);
    return () => window.clearInterval(timer);
  }, [isPlayingThisAyah, ayah.text, ayah.ayahNumber, ayah.surahNumber]);
  const [copiedTafsir, setCopiedTafsir] = useState<boolean>(false);
  const [bookmarked, setBookmarked] = useState<boolean>(false);

  // القراء المستخدمون مؤخراً والمفضلون (لعرض قسم "القراء المفضلون" في أعلى القائمة المنسدلة)
  const [recentReciterIds, setRecentReciterIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('rwr_recent_reciters_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return [selectedReciter.id];
  });

  const [favoriteReciterIds, setFavoriteReciterIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('rwr_favorite_reciters_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });

  const recordRecentReciter = (reciterId: string) => {
    setRecentReciterIds((prev) => {
      const updated = [reciterId, ...prev.filter((id) => id !== reciterId)].slice(0, 6);
      try {
        localStorage.setItem('rwr_recent_reciters_v1', JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  const toggleFavoriteReciter = (reciterId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setFavoriteReciterIds((prev) => {
      const exists = prev.includes(reciterId);
      const updated = exists ? prev.filter((id) => id !== reciterId) : [reciterId, ...prev];
      try {
        localStorage.setItem('rwr_favorite_reciters_v1', JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  const favoriteAndRecentIds = Array.from(new Set([...favoriteReciterIds, ...recentReciterIds]));
  const favoriteRecitersList = favoriteAndRecentIds
    .map((id) => RECITERS.find((r) => r.id === id))
    .filter((r): r is Reciter => Boolean(r));

  const sortedReciters = RECITERS.filter((rec) => {
    const q = normalizeArabic(reciterSearch).toLowerCase();
    if (!q) return true;
    return (
      normalizeArabic(rec.name).toLowerCase().includes(q) ||
      normalizeArabic(rec.subname || '').toLowerCase().includes(q) ||
      Boolean(rec.moshafType && normalizeArabic(rec.moshafType).toLowerCase().includes(q))
    );
  }).sort((a, b) => {
    const aFavIdx = favoriteReciterIds.indexOf(a.id);
    const bFavIdx = favoriteReciterIds.indexOf(b.id);
    if (aFavIdx !== -1 && bFavIdx === -1) return -1;
    if (aFavIdx === -1 && bFavIdx !== -1) return 1;
    if (aFavIdx !== -1 && bFavIdx !== -1) return aFavIdx - bFavIdx;

    const aRecIdx = recentReciterIds.indexOf(a.id);
    const bRecIdx = recentReciterIds.indexOf(b.id);
    if (aRecIdx !== -1 && bRecIdx === -1) return -1;
    if (aRecIdx === -1 && bRecIdx !== -1) return 1;
    if (aRecIdx !== -1 && bRecIdx !== -1) return aRecIdx - bRecIdx;
    return 0;
  });

  // قائمة المصادر المرخّصة للتفسير وعلوم الآية (القرطبي معلّق حقوقياً ولا يُعرض تبويب يوهم بوجوده)
  const tafsirOptions = [
    {
      id: 'muyassar' as TafsirSource,
      title: 'التفسير الميسر',
      subtitle: 'مجمع الملك فهد — النص من مركز تفسير CC BY 4.0',
      icon: BookOpen,
      badge: 'معتمد',
      actionText: 'انسدال',
    },
    {
      id: 'saadi' as TafsirSource,
      title: 'تفسير السعدي',
      subtitle: 'تيسير الكريم الرحمن في تفسير كلام المنان',
      icon: BookOpen,
      badge: 'ميسر',
      actionText: 'انسدال',
    },
    {
      id: 'ibnkathir' as TafsirSource,
      title: 'تفسير ابن كثير',
      subtitle: 'تفسير القرآن العظيم بالأحاديث النبوية والآثار',
      icon: BookOpen,
      badge: 'بالمأثور',
      actionText: 'انسدال',
    },
    {
      id: 'tabari' as TafsirSource,
      title: 'تفسير الطبري',
      subtitle: 'جامع البيان عن تأويل آي القرآن لإمام المفسرين',
      icon: BookOpen,
      badge: 'الأصول',
      actionText: 'انسدال',
    },
    {
      id: 'baghawi' as TafsirSource,
      title: 'تفسير البغوي',
      subtitle: 'معالم التنزيل في التفسير والاعتقاد',
      icon: BookOpen,
      badge: 'تفسير',
      actionText: 'انسدال',
    },
    {
      id: 'irab' as TafsirSource,
      title: 'إعراب القرآن',
      subtitle: 'التفصيل النحوي والإعرابي لكلمات وتراكيب الآية الكريمة',
      icon: Feather,
      badge: 'نحو',
      actionText: 'انسدال',
    },
    {
      id: 'words' as TafsirSource,
      title: 'معاني الكلمات',
      subtitle: 'أزواج الكلمة ومعناها بترتيب الآية من المصدر المرخص',
      icon: Scroll,
      badge: 'معاني',
      actionText: 'انسدال',
    },
    {
      id: 'asbab_nuzul' as TafsirSource,
      title: 'أسباب النزول',
      subtitle: 'تغطي 201 آية في 50 سورة موثقة في المصدر',
      icon: HelpCircle,
      badge: 'موثق',
      actionText: 'انسدال',
    },
  ];

  // تحميل محتوى القسم المنسدل عند فتحه أو تغيير الآية
  useEffect(() => {
    if (!expandedSource) {
      return;
    }

    let isMounted = true;
    setLoadingContent(true);
    setContentError(null);
    getAyahTafsirContent(ayah.surahNumber, ayah.ayahNumber, expandedSource, undefined, ayah.page)
      .then((content) => {
        if (isMounted) {
          setReadingContent(content);
          setLoadingContent(false);
        }
      })
      .catch((err) => {
        if (isMounted) {
          setReadingContent('');
          setContentError(
            err instanceof Error && err.message
              ? err.message
              : 'تعذّر جلب النص من المصدر حالياً. تحقق من الاتصال ثم أعد المحاولة.'
          );
          setLoadingContent(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [expandedSource, ayah, reloadNonce]);

  const handleToggleExpand = (sourceId: TafsirSource) => {
    if (expandedSource === sourceId) {
      setExpandedSource(null);
    } else {
      setExpandedSource(sourceId);
    }
  };

  const handleCopy = () => {
    const text = `${ayah.text.trim()} ﴿${toArabicDigits(ayah.ayahNumber)}﴾\n[سورة ${ayah.surahName}: ${toArabicDigits(ayah.ayahNumber)}]`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyWithTafsir = (sourceId: TafsirSource, title: string) => {
    const attribution =
      TAFSIR_SOURCES.find((s) => s.id === sourceId)?.attribution ||
      getTafsirAttribution(sourceId);
    const text = `${ayah.text.trim()} ﴿${toArabicDigits(ayah.ayahNumber)}﴾\n[سورة ${ayah.surahName}: ${toArabicDigits(ayah.ayahNumber)}]\n\n${title}:\n${readingContent}\n(${attribution})\n\nبواسطة تطبيق روح وريحان`;
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedTafsir(true);
    setTimeout(() => setCopiedTafsir(false), 2000);
  };

  const handleShareAyah = async () => {
    const text = `${ayah.text.trim()} ﴿${toArabicDigits(ayah.ayahNumber)}﴾\n[سورة ${ayah.surahName}: ${toArabicDigits(ayah.ayahNumber)}]`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `سورة ${ayah.surahName} - آية ${toArabicDigits(ayah.ayahNumber)}`,
          text,
        });
      } catch {
        // User cancelled share
      }
    } else {
      handleCopy();
    }
  };

  const handleBookmark = () => {
    saveBookmark(
      ayah.page,
      ayah.surahName,
      ayah.juz,
      `سورة ${ayah.surahName} - آية ${toArabicDigits(ayah.ayahNumber)}`
    );
    try {
      localStorage.setItem(
        'rwr_ayah_bookmark_v1',
        JSON.stringify({
          page: ayah.page,
          surahNumber: ayah.surahNumber,
          surahName: ayah.surahName,
          ayahNumber: ayah.ayahNumber,
        })
      );
    } catch {}
    setBookmarked(true);
    setTimeout(() => setBookmarked(false), 2000);
  };

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label={`خيارات الآية ${toArabicDigits(ayah.ayahNumber)}`}
      data-safe-area-managed="true"
      data-no-mushaf-swipe="true"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 pt-[max(0.75rem,var(--rwr-safe-top,0px))] pb-[var(--rwr-safe-bottom,0px)] sm:p-4 sm:pt-[max(1rem,var(--rwr-safe-top,0px))] sm:pb-[max(1rem,var(--rwr-safe-bottom,0px))] bg-[#0F2E26]/45 dark:bg-black/65 backdrop-blur-xs animate-fade-in select-none overscroll-contain"
      onClick={onClose}
    >
      <div
        data-no-safe-scroll-pad="true"
        className="relative w-full max-w-xl bg-[#FFFDF8] dark:bg-[#142621] border-t sm:border border-[#D8D1C0] dark:border-[#243B34] rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden text-[#1C1B18] dark:text-[#F6F2E9] max-h-[calc(100dvh-var(--rwr-safe-top,0px)-var(--rwr-safe-bottom,0px)-1.25rem)] pb-[var(--rwr-safe-bottom,0px)] sm:pb-0 transition-all"
        onClick={(e) => e.stopPropagation()}
      >
        {/* مقبض السحب العلوي للهواتف على طراز مصحف المدينة */}
        <div className="w-12 h-1.5 bg-[#D8D1C0] dark:bg-[#243B34] rounded-full mx-auto mt-2 sm:hidden shrink-0" />

        {/* ======================================================== */}
        {/* رأس النافذة المنسدلة: اسم السورة ورقم الآية والتنقل بين الآيات */}
        {/* ======================================================== */}
        <div className="px-3.5 sm:px-4 py-2.5 bg-[#FAF7F0] dark:bg-[#10201C] border-b border-[#D8D1C0] dark:border-[#243B34] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 rounded-2xl bg-[#059669]/12 dark:bg-[#059669]/20 text-[#0D9488] dark:text-[#14B8A6] border border-[#D8D1C0] dark:border-[#243B34] flex items-center justify-center font-bold shadow-xs shrink-0">
              <BookOpen className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-[#0F2E26] dark:text-[#F6F2E9] font-surah-title text-sm sm:text-base flex items-center gap-1.5 truncate">
                <span>سورة {ayah.surahName}</span>
                <span className="text-xs text-[#C59B27] dark:text-[#D4AF47]">•</span>
                <span>الآية {toArabicDigits(ayah.ayahNumber)}</span>
              </h3>
              <p className="text-[10px] text-[#545149] dark:text-[#B8B3A6] font-sans truncate">
                اضغط على أي قسم أدناه للانسدال الفوري وعرض البيان والتفسير
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {onSelectAdjacentAyah && (
              <div className="flex items-center gap-1 bg-[#FFFDF8] dark:bg-[#142621] px-1.5 py-1 rounded-xl border border-[#D8D1C0] dark:border-[#243B34]">
                <button
                  type="button"
                  disabled={!hasPrevAyah}
                  onClick={() => onSelectAdjacentAyah('prev')}
                  className="p-1 rounded-lg text-[#059669] dark:text-[#D4AF47] disabled:opacity-30 hover:bg-[#FAF7F0] dark:hover:bg-[#1B332C] transition"
                  title="الآية السابقة"
                  aria-label="الآية السابقة"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <span className="text-[10px] font-bold text-[#545149] dark:text-[#B8B3A6] px-1">
                  آية {toArabicDigits(ayah.ayahNumber)}
                </span>
                <button
                  type="button"
                  disabled={!hasNextAyah}
                  onClick={() => onSelectAdjacentAyah('next')}
                  className="p-1 rounded-lg text-[#059669] dark:text-[#D4AF47] disabled:opacity-30 hover:bg-[#FAF7F0] dark:hover:bg-[#1B332C] transition"
                  title="الآية التالية"
                  aria-label="الآية التالية"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>
            )}

            <button
              onClick={onClose}
              className="p-1.5 text-[#545149] hover:text-[#0F2E26] dark:text-[#B8B3A6] dark:hover:text-[#F6F2E9] rounded-xl bg-[#F6F2E9] dark:bg-[#142621] hover:bg-[#FAF7F0] dark:hover:bg-[#1B332C] border border-[#D8D1C0] dark:border-[#243B34] transition"
              title="إغلاق"
              aria-label="إغلاق"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* ======================================================== */}
        {/* نص الآية الكريمة المحددة مع إمكانية النقر على أي كلمة لمعناها */}
        {/* ======================================================== */}
        <div className="px-4 py-2.5 bg-[#FAF7F0] dark:bg-[#10201C] border-b border-[#D8D1C0] dark:border-[#243B34] shrink-0">
          <div className="font-quran text-base sm:text-xl leading-relaxed text-[#0F2E26] dark:text-[#F6F2E9] text-center font-bold select-text">
            ﴿ {ayah.text} ﴾
          </div>
        </div>

        {/* ======================================================== */}
        {/* شريط التفاعل السريع بالآية (تلاوة مع قائمة القراء المنسدلة، تكرار، تسميع، علامة، نسخ، مشاركة) */}
        {/* ======================================================== */}
        <div className="bg-[#F6F2E9] dark:bg-[#0C1815] border-b border-[#D8D1C0] dark:border-[#243B34] shrink-0">
          <div className="px-3 py-2 flex items-center justify-between gap-1.5 flex-wrap">
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => setIsReciterDropdownOpen((prev) => !prev)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1 shadow-xs active:scale-95 ${
                  isPlayingThisAyah
                    ? 'bg-[#C59B27] text-white font-bold'
                    : 'bg-[#059669] text-white hover:bg-[#047857]'
                }`}
              >
                {isPlayingThisAyah ? (
                  <Pause className="w-3.5 h-3.5" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-current" />
                )}
                <span>{isPlayingThisAyah ? 'جاري الاستماع' : 'استماع للآية'}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${
                    isReciterDropdownOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {isPlayingThisAyah && (
                <button
                  type="button"
                  onClick={() => onPlayAyah(ayah)}
                  className="px-2.5 py-1.5 rounded-xl bg-[#B91C1C]/10 text-[#991B1B] dark:text-[#FCA5A5] border border-[#B91C1C]/40 text-xs font-bold transition active:scale-95"
                >
                  إيقاف
                </button>
              )}

              {onOpenRangeModal && (
                <button
                  onClick={() => {
                    onClose();
                    onOpenRangeModal(ayah);
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-[#FFFDF8] dark:bg-[#142621] text-[#0F2E26] dark:text-[#F6F2E9] border border-[#D8D1C0] dark:border-[#243B34] hover:bg-[#FAF7F0] dark:hover:bg-[#1B332C] text-xs font-bold flex items-center gap-1 transition active:scale-95"
                  title="تكرار الآية أو نطاق آيات للحفظ"
                >
                  <Repeat className="w-3.5 h-3.5 text-[#0D9488] dark:text-[#14B8A6]" />
                  <span>تكرار وحفظ</span>
                </button>
              )}

              {onOpenMicTest && (
                <button
                  onClick={() => {
                    onClose();
                    onOpenMicTest(ayah);
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-[#FFFDF8] dark:bg-[#142621] text-[#0F2E26] dark:text-[#D4AF47] border border-[#C59B27]/45 hover:bg-[#FAF7F0] dark:hover:bg-[#1B332C] text-xs font-semibold flex items-center gap-1 transition active:scale-95"
                >
                  <Mic className="w-3.5 h-3.5 text-[#C59B27] dark:text-[#D4AF47]" />
                  <span>تسميع</span>
                </button>
              )}

              <button
                onClick={handleBookmark}
                className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition flex items-center gap-1 active:scale-95 ${
                  bookmarked
                    ? 'bg-[#059669] text-white border-[#059669]'
                    : 'bg-[#FFFDF8] dark:bg-[#142621] text-[#1C1B18] dark:text-[#F6F2E9] border-[#D8D1C0] dark:border-[#243B34]'
                }`}
              >
                {bookmarked ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Bookmark className="w-3.5 h-3.5 text-[#C59B27] dark:text-[#D4AF47]" />
                )}
                <span>{bookmarked ? 'تم الحفظ' : 'علامة'}</span>
              </button>

              <button
                onClick={handleCopy}
                className="px-2.5 py-1.5 rounded-xl bg-[#FFFDF8] dark:bg-[#142621] text-[#1C1B18] dark:text-[#F6F2E9] border border-[#D8D1C0] dark:border-[#243B34] text-xs font-semibold transition flex items-center gap-1 active:scale-95"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-[#059669] dark:text-[#14B8A6]" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-[#0D9488] dark:text-[#14B8A6]" />
                )}
                <span>{copied ? 'تم النسخ' : 'نسخ'}</span>
              </button>

              <button
                onClick={handleShareAyah}
                className="p-1.5 rounded-xl bg-[#FFFDF8] dark:bg-[#142621] text-[#0D9488] dark:text-[#14B8A6] border border-[#D8D1C0] dark:border-[#243B34] text-xs transition flex items-center justify-center active:scale-95"
                title="مشاركة الآية"
                aria-label="مشاركة الآية"
              >
                <Share2 className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsReciterDropdownOpen((prev) => !prev)}
              className="px-2.5 py-1.5 rounded-xl bg-[#FFFDF8] dark:bg-[#142621] text-[#0F2E26] dark:text-[#D4AF47] border border-[#D8D1C0] dark:border-[#243B34] text-xs font-semibold transition flex items-center gap-1 truncate max-w-[160px]"
              title="اختر القارئ للاستماع"
            >
              <User className="w-3.5 h-3.5 text-[#0D9488] dark:text-[#14B8A6] shrink-0" />
              <span className="truncate">{selectedReciter.name}</span>
              <ChevronDown
                className={`w-3 h-3 shrink-0 transition-transform ${
                  isReciterDropdownOpen ? 'rotate-180' : ''
                }`}
              />
            </button>
          </div>

          {/* شريط التبديل الفوري الدائم لجميع علوم الآية والتفاسير (على طراز مصحف المدينة التفاعلي) بحيث لا يغيب أي زر */}
          <div className="px-3 pb-2 pt-1 border-t border-[#D8D1C0] dark:border-[#243B34] bg-[#FAF7F0] dark:bg-[#10201C]">
            <div className="flex items-center gap-1 overflow-x-auto scrollbar-none touch-pan-x overscroll-x-contain py-0.5">
              {tafsirOptions.map((opt) => {
                const isAct = expandedSource === opt.id && !isReciterDropdownOpen;
                return (
                  <button
                    key={`quick-tab-${opt.id}`}
                    type="button"
                    onClick={() => {
                      setIsReciterDropdownOpen(false);
                      setExpandedSource(opt.id);
                    }}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-bold whitespace-nowrap border flex items-center gap-1 shrink-0 transition ${
                      isAct
                        ? 'bg-[#059669] text-white border-[#059669] shadow-2xs'
                        : 'bg-[#FFFDF8] dark:bg-[#142621] text-[#0F2E26] dark:text-[#F6F2E9] border-[#D8D1C0] dark:border-[#243B34] hover:border-[#059669]'
                    }`}
                  >
                    <span>{opt.title.replace(' (مجمع الملك فهد)', '')}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* القائمة المنسدلة للقراء بنمط مصحف المدينة عند الضغط على زر اختيار القارئ */}
          {isReciterDropdownOpen && (
            <div className="px-3 pb-3 pt-2 border-t border-[#D8D1C0] dark:border-[#243B34] bg-[#FAF7F0] dark:bg-[#10201C] space-y-2 animate-fade-in">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold font-surah-title text-[#0F2E26] dark:text-[#D4AF47] flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-[#0D9488] dark:text-[#14B8A6]" />
                  <span>قائمة القراء المنسدلة ({toArabicDigits(sortedReciters.length)} قارئاً)</span>
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      recordRecentReciter(selectedReciter.id);
                      onPlayAyah(ayah, selectedReciter);
                      setIsReciterDropdownOpen(false);
                    }}
                    className="px-2.5 py-1 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-[11px] font-bold flex items-center gap-1 shadow-2xs"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    <span>تشغيل بصوت {selectedReciter.name.replace('الشيخ ', '')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenRecitersModal();
                    }}
                    className="px-2 py-1 rounded-xl bg-[#FFFDF8] dark:bg-[#142621] border border-[#D8D1C0] dark:border-[#243B34] text-[10px] font-bold text-[#0F2E26] dark:text-[#D4AF47]"
                  >
                    موسوعة القراء
                  </button>
                </div>
              </div>

              {/* حقل البحث السريع داخل قائمة القراء */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-[#0D9488] dark:text-[#14B8A6] pointer-events-none" />
                <input
                  type="text"
                  value={reciterSearch}
                  onChange={(e) => setReciterSearch(e.target.value)}
                  placeholder="ابحث عن اسم القارئ أو الرواية..."
                  className="w-full pr-8 pl-8 py-1.5 rounded-xl text-xs border bg-[#FFFDF8] dark:bg-[#142621] border-[#D8D1C0] dark:border-[#243B34] text-[#1C1B18] dark:text-[#F6F2E9] focus:outline-none focus:border-[#059669]"
                />
                {reciterSearch && (
                  <button
                    type="button"
                    onClick={() => setReciterSearch('')}
                    aria-label="مسح البحث"
                    className="w-6 h-6 rounded-md text-[#545149] dark:text-[#B8B3A6] flex items-center justify-center absolute left-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              {/* قسم "القراء المفضلون" الذي يعرض القراء المستخدمين مؤخراً والمفضلين في الأعلى */}
              {favoriteRecitersList.length > 0 && !reciterSearch.trim() && (
                <div className="p-2 rounded-2xl border border-[#C59B27]/45 bg-[#FFFDF8] dark:bg-[#142621] space-y-1.5 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold font-surah-title text-[#0F2E26] dark:text-[#D4AF47] flex items-center gap-1">
                      <Heart className="w-3.5 h-3.5 fill-[#C59B27] text-[#C59B27]" />
                      <span>القراء المفضلون (المستخدمون مؤخراً)</span>
                    </span>
                    <span className="text-[10px] text-[#545149] dark:text-[#B8B3A6]">
                      الأحدث في الأعلى
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none touch-pan-x overscroll-x-contain pb-0.5">
                    {favoriteRecitersList.map((rec) => {
                      const isCurrent = selectedReciter.id === rec.id;
                      const isFav = favoriteReciterIds.includes(rec.id);
                      return (
                        <button
                          key={`fav-dropdown-${rec.id}`}
                          type="button"
                          onClick={() => {
                            recordRecentReciter(rec.id);
                            if (onSelectReciter) onSelectReciter(rec);
                            onPlayAyah(ayah, rec);
                            setIsReciterDropdownOpen(false);
                          }}
                          className={`px-2.5 py-1 rounded-xl border text-[11px] font-bold whitespace-nowrap flex items-center gap-1.5 shrink-0 transition ${
                            isCurrent
                              ? 'bg-[#059669] text-white border-[#059669] shadow-2xs'
                              : 'bg-[#FAF7F0] dark:bg-[#10201C] hover:bg-[#F6F2E9] dark:hover:bg-[#1B332C] text-[#1C1B18] dark:text-[#F6F2E9] border-[#D8D1C0] dark:border-[#243B34]'
                          }`}
                        >
                          {isFav ? (
                            <Heart className="w-3 h-3 fill-[#C59B27] text-[#C59B27]" />
                          ) : (
                            <Clock className="w-3 h-3 text-[#C59B27]" />
                          )}
                          <span className="font-surah-title">{rec.name.replace('الشيخ ', '')}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="max-h-[300px] overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2 pr-0.5">
                {sortedReciters.length === 0 ? (
                  <div className="col-span-full py-6 text-center text-xs font-bold text-[#545149] dark:text-[#B8B3A6]">
                    لا يوجد قارئ مطابق للبحث.
                  </div>
                ) : sortedReciters.map((rec) => {
                  const isCurrent = selectedReciter.id === rec.id;
                  const isFav = favoriteReciterIds.includes(rec.id);
                  const isRecent = recentReciterIds.includes(rec.id);
                  return (
                    <div
                      key={rec.id}
                      onClick={() => {
                        recordRecentReciter(rec.id);
                        if (onSelectReciter) onSelectReciter(rec);
                        onPlayAyah(ayah, rec);
                        setIsReciterDropdownOpen(false);
                      }}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          recordRecentReciter(rec.id);
                          if (onSelectReciter) onSelectReciter(rec);
                          onPlayAyah(ayah, rec);
                          setIsReciterDropdownOpen(false);
                        }
                      }}
                      className={`min-h-[62px] p-3 rounded-xl border text-right flex items-center justify-between gap-2.5 cursor-pointer transition ${
                        isCurrent
                          ? 'bg-[#E9F6EE] dark:bg-[#153628] text-[#0F2E26] dark:text-[#F6F2E9] border-[#1B6B3A] font-bold shadow-xs'
                          : 'bg-[#FFFDF8] dark:bg-[#142621] hover:bg-[#F5F9F6] dark:hover:bg-[#1B332C] border-[#D8D1C0] dark:border-[#243B34] text-[#1C1B18] dark:text-[#F6F2E9]'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[13.5px] font-bold font-surah-title leading-snug">
                            {rec.name}
                          </span>
                          {(isFav || isRecent) && (
                            <span
                              className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                                isCurrent
                                  ? 'bg-[#1B6B3A] text-white'
                                  : 'bg-[#1B6B3A]/12 text-[#1B6B3A] dark:text-emerald-300'
                              }`}
                            >
                              {isFav ? 'مفضل' : 'أخير'}
                            </span>
                          )}
                        </div>
                        <div
                          className={`text-[11px] truncate mt-0.5 ${
                            isCurrent ? 'text-[#1B6B3A] dark:text-emerald-300' : 'text-[#545149] dark:text-[#B8B3A6]'
                          }`}
                        >
                          {rec.moshafType || rec.subname}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => toggleFavoriteReciter(rec.id, e)}
                          className={`w-8 h-8 rounded-full flex items-center justify-center transition ${
                            isFav
                              ? 'text-[#1B6B3A] bg-[#1B6B3A]/12'
                              : 'text-[#545149] hover:text-[#1B6B3A]'
                          }`}
                          title={isFav ? 'إزالة من القراء المفضلين' : 'إضافة إلى القراء المفضلين'}
                        >
                          <Heart className={`w-4 h-4 ${isFav ? 'fill-[#1B6B3A]' : ''}`} />
                        </button>
                        <span
                          className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                            isCurrent
                              ? 'bg-[#1B6B3A] text-white'
                              : 'bg-[#1B6B3A]/12 text-[#1B6B3A] dark:text-emerald-300'
                          }`}
                        >
                          {isCurrent ? <Check className="w-4 h-4" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* ======================================================== */}
        {/* القوائم المنسدلة التفاعلية (Accordion Dropdowns) لعلوم الآية وتفسيرها */}
        {/* ======================================================== */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-2">
        <div dir="rtl" className="rounded-2xl border border-[#C9A24B]/50 bg-[#0B2A20]/60 p-4 text-center shadow-inner">
          <p className="text-[clamp(1.15rem,5vw,1.6rem)] leading-[2.2] font-bold text-[#FFF7E0]">
            {(ayah.text || '').trim().split(/\s+/).filter(Boolean).map((word, i) => (
              <span key={i} className={i === highlightedWord ? 'rounded-md bg-[#C9A24B] px-1 text-[#10231A] transition-colors' : 'px-0.5 transition-colors'}>{word}{' '}</span>
            ))}
          </p>
          <p className="mt-2 text-[11px] font-bold text-[#C9A24B]">{ayah.surahName}: {ayah.ayahNumber} • بواسطة روح وريحان</p>
        </div>
        <div dir="rtl" className="grid grid-cols-3 gap-2">
          <button type="button" onClick={(e) => { e.stopPropagation(); void handleCopy(); }} className="min-h-[44px] rounded-xl border border-[#C9A24B]/60 font-bold text-sm">نسخ الآية</button>
          <button type="button" onClick={(e) => { e.stopPropagation(); void handleShareAyah(); }} className="min-h-[44px] rounded-xl border border-[#C9A24B]/60 font-bold text-sm">مشاركة</button>
          <button type="button" onClick={(e) => { e.stopPropagation(); onPlayAyah(ayah); }} className="min-h-[44px] rounded-xl bg-[#1a7f4b] text-white font-bold text-sm">{isPlayingThisAyah ? 'إيقاف' : 'تلاوة'}</button>
        </div>
          <div className="flex items-center justify-between px-1 mb-1">
            <span className="text-xs font-bold text-[#0F2E26] dark:text-[#F6F2E9] font-surah-title">
              بطاقات التفسير والبيان المنسدلة (مصحف المدينة التفاعلي):
            </span>
            <span className="text-[10px] text-[#545149] dark:text-[#B8B3A6]">
              اضغط للفتح أو الطي ▾
            </span>
          </div>

          {tafsirOptions.map((opt) => {
            const IconComp = opt.icon;
            const isExpanded = expandedSource === opt.id;

            return (
              <div
                key={opt.id}
                className={`rounded-2xl border transition-all overflow-hidden ${
                  isExpanded
                    ? 'bg-[#FFFDF8] dark:bg-[#142621] border-[#059669] dark:border-[#D4AF47] shadow-sm'
                    : 'bg-[#FAF7F0] dark:bg-[#10201C] border-[#D8D1C0] dark:border-[#243B34] hover:border-[#C59B27]/60'
                }`}
              >
                {/* رأس العنصر القابل للانسدال عند الضغط */}
                <button
                  type="button"
                  onClick={() => handleToggleExpand(opt.id)}
                  aria-expanded={isExpanded}
                  className="w-full p-2.5 sm:p-3 flex items-center justify-between gap-3 text-right transition group cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                        isExpanded
                          ? 'bg-[#059669] text-white'
                          : 'bg-[#059669]/12 dark:bg-[#059669]/20 text-[#0D9488] dark:text-[#14B8A6]'
                      }`}
                    >
                      <IconComp className="w-4 h-4" />
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-xs sm:text-sm text-[#0F2E26] dark:text-[#F6F2E9] font-surah-title truncate">
                          {opt.title}
                        </h4>
                        <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-[#C59B27]/12 dark:bg-[#D4AF47]/15 text-[#C59B27] dark:text-[#D4AF47] font-semibold font-sans">
                          {opt.badge}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#545149] dark:text-[#B8B3A6] font-sans truncate">
                        {opt.subtitle}
                      </p>
                    </div>
                  </div>

                  <div
                    className={`px-2.5 py-1 rounded-xl text-xs font-bold flex items-center gap-1 shrink-0 transition ${
                      isExpanded
                        ? 'bg-[#059669] text-white'
                        : 'bg-[#FFFDF8] dark:bg-[#142621] text-[#0F2E26] dark:text-[#D4AF47] border border-[#D8D1C0] dark:border-[#243B34]'
                    }`}
                  >
                    <span>{isExpanded ? 'طي' : 'عرض'}</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform duration-200 ${
                        isExpanded ? 'rotate-180' : ''
                      }`}
                    />
                  </div>
                </button>

                {/* المحتوى المنسدل تحت العنصر مباشرة */}
                {isExpanded && (
                  <div className="px-3.5 pb-3.5 pt-2 border-t border-[#D8D1C0] dark:border-[#243B34] bg-[#FAF7F0] dark:bg-[#10201C] animate-fade-in">
                    {loadingContent ? (
                      <div className="py-6 text-center text-[#545149] dark:text-[#B8B3A6] flex flex-col items-center gap-2">
                        <div className="w-5 h-5 border-2 border-[#059669] border-t-transparent rounded-full animate-spin" />
                        <span className="text-xs">جاري تحميل {opt.title}...</span>
                      </div>
                    ) : contentError ? (
                      <div className="py-4 text-center space-y-2.5">
                        <p className="text-xs text-rose-700 dark:text-rose-300 font-semibold leading-relaxed">
                          {contentError}
                        </p>
                        <button
                          type="button"
                          onClick={() => setReloadNonce((n) => n + 1)}
                          className="px-3 py-1.5 rounded-xl bg-[#059669] text-white text-xs font-bold hover:bg-[#047857] transition"
                        >
                          إعادة المحاولة
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        <div className="whitespace-pre-line font-sans text-xs sm:text-sm leading-loose text-[#1C1B18] dark:text-[#F6F2E9] text-right select-text">
                          {readingContent}
                        </div>
                        {opt.id === 'words' && onOpenWordLexicon && (
                          <div className="pt-2 border-t border-[#D8D1C0] dark:border-[#243B34] space-y-1.5">
                            <p className="text-[11px] text-[#545149] dark:text-[#B8B3A6] font-sans">
                              أو اضغط على أي كلمة من الآية لفتح معجمها الصرفي:
                            </p>
                            <div className="flex flex-wrap gap-1.5 py-0.5">
                              {ayah.text
                                .replace(/[۞۩]/g, '')
                                .split(/\s+/)
                                .filter(Boolean)
                                .map((word, wIdx) => (
                                  <button
                                    key={wIdx}
                                    type="button"
                                    onClick={() => {
                                      onClose();
                                      onOpenWordLexicon(word, ayah);
                                    }}
                                    className="px-2.5 py-1 rounded-xl bg-[#FFFDF8] hover:bg-[#F6F2E9] dark:bg-[#142621] text-[#0F2E26] dark:text-[#F6F2E9] border border-[#D8D1C0] dark:border-[#243B34] font-quran text-base font-bold transition"
                                  >
                                    {word}
                                  </button>
                                ))}
                            </div>
                          </div>
                        )}
                        <p className="text-[10.5px] text-[#545149] dark:text-[#B8B3A6] pt-2 border-t border-dashed border-[#D8D1C0] dark:border-[#243B34] leading-relaxed">
                          {getTafsirAttribution(opt.id)}
                        </p>
                        <div className="flex items-center justify-end pt-1">
                          <button
                            type="button"
                            onClick={() => handleCopyWithTafsir(opt.id, opt.title)}
                            className="px-3 py-1 rounded-xl bg-[#FFFDF8] dark:bg-[#142621] border border-[#D8D1C0] dark:border-[#243B34] text-[11px] font-bold text-[#059669] dark:text-[#D4AF47] flex items-center gap-1 hover:bg-[#F6F2E9] dark:hover:bg-[#1B332C] transition"
                          >
                            {copiedTafsir ? (
                              <>
                                <Check className="w-3 h-3" />
                                <span>تم نسخ الآية مع {opt.title}</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>نسخ الآية مع {opt.title}</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
          <div className="rounded-2xl border border-amber-500/35 bg-amber-50/70 dark:bg-amber-950/20 px-3.5 py-2.5 text-[11px] text-amber-900 dark:text-amber-200 leading-relaxed">
            {QURTUBI_SUSPENDED_NOTICE}
          </div>
        </div>

        {/* أسفل النافذة */}
        <div className="p-2.5 sm:p-3 pb-[max(0.75rem,calc(var(--rwr-safe-bottom,0px)+0.5rem))] sm:pb-3 bg-[#FAF7F0] dark:bg-[#10201C] border-t border-[#D8D1C0] dark:border-[#243B34] flex items-center justify-between text-xs text-[#545149] dark:text-[#B8B3A6] shrink-0">
          <span className="text-[11px] truncate">
            نصيحة: اضغط مطولاً على أي كلمة في الصفحة لفتح معجمها مباشرةً
          </span>

          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white font-bold text-xs active:scale-95 transition shrink-0"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};

