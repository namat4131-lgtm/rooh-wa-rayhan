import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  X,
  Search,
  Headphones,
  Pause,
  Play,
  Check,
  Layers,
  Loader2,
  Volume2,
} from 'lucide-react';
import {
  ALL_RECITERS_MUSHAFS_LIST,
  getReciterSampleAudioUrl,
} from '../data/recitersData';
import { Reciter } from '../types';
import { toArabicDigits } from '../views/MushafView';
import { unifiedAudioEngine } from '../utils/unifiedAudioEngine';
import { normalizeArabic } from '../utils/arabicSearch';

interface AudioRecitersBottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  currentSurahNumber: number;
  currentSurahName: string;
  currentAyahNumber?: number;
  selectedReciter: Reciter;
  onSelectReciter: (reciter: Reciter) => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onOpenQiraatModal: () => void;
  activeRiwayahName: string;
}

export const AudioRecitersBottomSheet: React.FC<AudioRecitersBottomSheetProps> = ({
  isOpen,
  onClose,
  currentSurahName,
  currentAyahNumber,
  selectedReciter,
  onSelectReciter,
  isPlaying,
  onTogglePlay,
  onOpenQiraatModal,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStyle, setSelectedStyle] = useState<'all' | 'مرتل' | 'مجود' | 'معلم'>('all');
  const [previewReciterId, setPreviewReciterId] = useState<string | null>(null);
  const [previewStatus, setPreviewStatus] = useState<'idle' | 'loading' | 'playing'>('idle');
  const [visibleCount, setVisibleCount] = useState<number>(40);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  const stopPreviewAudio = () => {
    if (previewAudioRef.current) {
      previewAudioRef.current.onplaying = null;
      previewAudioRef.current.onended = null;
      previewAudioRef.current.onerror = null;
      previewAudioRef.current.pause();
      previewAudioRef.current.src = '';
    }
    setPreviewReciterId(null);
    setPreviewStatus('idle');
  };

  useEffect(() => {
    if (!isOpen) {
      stopPreviewAudio();
    }
  }, [isOpen]);

  useEffect(() => {
    return () => {
      stopPreviewAudio();
    };
  }, []);

  const handleToggleSamplePreview = (reciter: Reciter, e: React.MouseEvent) => {
    e.stopPropagation();

    if (previewReciterId === reciter.id && previewStatus !== 'idle') {
      stopPreviewAudio();
      return;
    }

    // إيقاف أي تلاوة رئيسية مؤقتاً عند سماع العينة لمنع تداخل الأصوات
    if (isPlaying) {
      unifiedAudioEngine.pause();
    }

    stopPreviewAudio();

    if (!previewAudioRef.current) {
      previewAudioRef.current = new Audio();
      previewAudioRef.current.preload = 'auto';
    }

    const sampleUrl = getReciterSampleAudioUrl(reciter);
    const audio = previewAudioRef.current;
    setPreviewReciterId(reciter.id);
    setPreviewStatus('loading');

    audio.onplaying = () => {
      setPreviewStatus('playing');
    };
    audio.onended = () => {
      setPreviewReciterId(null);
      setPreviewStatus('idle');
    };
    audio.onerror = () => {
      setPreviewReciterId(null);
      setPreviewStatus('idle');
    };

    audio.src = sampleUrl;
    audio.play().catch(() => {
      setPreviewReciterId(null);
      setPreviewStatus('idle');
    });
  };

  const filteredReciters = useMemo(() => {
    const q = normalizeArabic(searchQuery).toLowerCase();
    return ALL_RECITERS_MUSHAFS_LIST.filter((r) => {
      const matchesSearch =
        !q ||
        normalizeArabic(r.name).toLowerCase().includes(q) ||
        (r.riwayahName && normalizeArabic(r.riwayahName).toLowerCase().includes(q)) ||
        normalizeArabic(r.country || '').toLowerCase().includes(q) ||
        normalizeArabic(r.style || '').toLowerCase().includes(q);
      const matchesStyle = selectedStyle === 'all' || r.style === selectedStyle;
      return matchesSearch && matchesStyle;
    });
  }, [searchQuery, selectedStyle]);

  useEffect(() => {
    setVisibleCount(40);
  }, [searchQuery, selectedStyle, isOpen]);

  const visibleReciters = useMemo(
    () => filteredReciters.slice(0, visibleCount),
    [filteredReciters, visibleCount]
  );

  if (!isOpen) return null;

  return (
    <div
      dir="rtl"
      data-no-mushaf-swipe="true"
      data-safe-area-managed="true"
      onClick={() => {
        stopPreviewAudio();
        onClose();
      }}
      className="fixed inset-0 z-[75] flex items-end sm:items-center justify-center bg-[#0F2E26]/50 dark:bg-black/75 backdrop-blur-sm p-0 pt-[max(0.75rem,var(--rwr-safe-top,0px))] pb-[var(--rwr-safe-bottom,0px)] sm:p-4 sm:pt-[max(1rem,var(--rwr-safe-top,0px))] sm:pb-[max(1rem,var(--rwr-safe-bottom,0px))] animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="اختيار قارئ القرآن الكريم"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#FAF5E8] dark:bg-[#10201C] text-[#1C1B18] dark:text-[#F6F2E9] border-t sm:border border-[#D5C9AE] dark:border-[#243B34] rounded-t-[28px] sm:rounded-[28px] max-w-2xl w-full h-[min(92dvh,calc(100dvh-var(--rwr-safe-top,0px)-var(--rwr-safe-bottom,0px)-1rem))] sm:h-[min(90dvh,calc(100dvh-var(--rwr-safe-top,0px)-var(--rwr-safe-bottom,0px)-2rem))] max-h-[calc(100dvh-var(--rwr-safe-top,0px)-var(--rwr-safe-bottom,0px)-0.75rem)] shadow-2xl flex flex-col overflow-hidden animate-slide-up"
      >
        {/* الترويسة المدمجة */}
        <div className="px-4 sm:px-5 pt-2.5 pb-2.5 bg-[#FFFDF8] dark:bg-[#142621] border-b border-[#E3D9C1] dark:border-[#243B34] shrink-0">
          <div className="w-11 h-1.5 bg-[#D5C9AE] dark:bg-[#2B463E] rounded-full mx-auto mb-2 sm:hidden" />

          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-900/35 border border-[#1B6B3A]/25 text-[#1B6B3A] dark:text-emerald-300 flex items-center justify-center shrink-0">
                <Headphones className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <h3 className="font-extrabold text-[16px] sm:text-[18px] text-[#0F2E26] dark:text-[#F6F2E9] leading-tight">
                  اختيار قارئ القرآن
                </h3>
                <p className="text-[12px] text-[#545149] dark:text-[#B8B3A6] truncate">
                  سورة {currentSurahName}
                  {currentAyahNumber ? ` · الآية ${toArabicDigits(currentAyahNumber)}` : ''} ·{' '}
                  {toArabicDigits(filteredReciters.length)} تلاوة متاحة
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  stopPreviewAudio();
                  onTogglePlay();
                }}
                className="h-9 px-3 rounded-xl bg-[#1B6B3A] hover:bg-[#15552E] text-white text-xs font-bold inline-flex items-center gap-1.5 transition active:scale-95 cursor-pointer"
                title={isPlaying ? 'إيقاف التلاوة الحالية' : 'تشغيل التلاوة الحالية'}
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-3.5 h-3.5 fill-current" />
                    <span>إيقاف</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span className="hidden xs:inline">استماع</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onOpenQiraatModal}
                className="h-9 px-2.5 sm:px-3 rounded-xl bg-[#FAF5E8] dark:bg-[#10201C] hover:bg-[#F1E9D4] dark:hover:bg-[#1B332C] border border-[#D5C9AE] dark:border-[#2B463E] text-[#1B6B3A] dark:text-emerald-300 text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer"
                title="القراءات والروايات"
              >
                <Layers className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">الروايات</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  stopPreviewAudio();
                  onClose();
                }}
                aria-label="إغلاق"
                className="w-9 h-9 rounded-xl bg-[#FAF5E8] dark:bg-[#10201C] hover:bg-[#EFE6D0] dark:hover:bg-[#1B332C] border border-[#D5C9AE] dark:border-[#2B463E] text-[#545149] dark:text-[#B8B3A6] flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>
          </div>
        </div>

        {/* شريط البحث وفلاتر الأسلوب المضغوطة لإتاحة أكبر مساحة للقائمة */}
        <div className="px-4 sm:px-5 py-2.5 bg-[#F4EFE0] dark:bg-[#0D1A17] border-b border-[#E3D9C1] dark:border-[#243B34] flex flex-col sm:flex-row sm:items-center gap-2 shrink-0">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-[#1B6B3A] dark:text-emerald-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="ابحث باسم القارئ أو الرواية..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-10 pr-9 pl-8 rounded-xl bg-[#FFFDF8] dark:bg-[#142621] border border-[#D5C9AE] dark:border-[#243B34] text-[#1C1B18] dark:text-[#F6F2E9] text-sm focus:outline-none focus:border-[#1B6B3A] placeholder:text-[#787162] dark:placeholder:text-[#8DA199]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="مسح البحث"
                className="w-7 h-7 rounded-lg text-[#6B6456] hover:text-[#0F2E26] flex items-center justify-center absolute left-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none shrink-0">
            {(['all', 'مرتل', 'مجود', 'معلم'] as const).map((style) => {
              const active = selectedStyle === style;
              return (
                <button
                  key={style}
                  type="button"
                  onClick={() => setSelectedStyle(style)}
                  className={`h-9 px-3 rounded-xl font-bold text-xs transition-colors shrink-0 cursor-pointer border ${
                    active
                      ? 'bg-[#1B6B3A] text-white border-[#1B6B3A]'
                      : 'bg-[#FFFDF8] dark:bg-[#142621] hover:bg-[#EFE7D3] dark:hover:bg-[#1B332C] text-[#3E3A32] dark:text-[#D5D0C3] border-[#D5C9AE] dark:border-[#243B34]'
                  }`}
                >
                  {style === 'all' ? 'الكل' : style}
                </button>
              );
            })}
          </div>
        </div>

        {/* قائمة القراء الموسّعة القابلة للتمرير السلس */}
        <div
          className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain px-3.5 sm:px-5 py-3 space-y-2.5 scroll-smooth-isolated"
          onScroll={(e) => {
            const el = e.currentTarget;
            if (
              visibleCount < filteredReciters.length &&
              el.scrollHeight - el.scrollTop - el.clientHeight < 420
            ) {
              setVisibleCount((prev) => Math.min(filteredReciters.length, prev + 40));
            }
          }}
        >
          {filteredReciters.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <p className="text-base font-bold text-[#0F2E26] dark:text-[#F6F2E9]">
                لم يتم العثور على قارئ مطابق
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedStyle('all');
                }}
                className="h-10 px-5 rounded-xl bg-[#1B6B3A] text-white text-xs font-bold cursor-pointer"
              >
                عرض جميع القراء
              </button>
            </div>
          ) : (
            visibleReciters.map((reciter) => {
              const isSelected =
                selectedReciter.id === reciter.id ||
                (selectedReciter.moshafId && reciter.moshafId === selectedReciter.moshafId);
              const isPreviewingThis = previewReciterId === reciter.id;

              return (
                <div
                  key={reciter.id}
                  onClick={() => {
                    stopPreviewAudio();
                    onSelectReciter(reciter);
                  }}
                  className={`virtual-row-isolated min-h-[82px] p-3.5 sm:p-4 rounded-2xl border transition-colors cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    isSelected
                      ? 'bg-[#E9F6EE] dark:bg-[#153628] border-[#1B6B3A] dark:border-emerald-500 ring-1 ring-[#1B6B3A]/20 shadow-xs'
                      : 'bg-[#FFFDF8] dark:bg-[#142621] border-[#DDD2B8] dark:border-[#243B34] hover:border-[#1B6B3A]/55 hover:bg-[#F5F9F6] dark:hover:bg-[#193029]'
                  }`}
                >
                  {/* هوية القارئ */}
                  <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border ${
                        isSelected
                          ? 'bg-[#1B6B3A] text-white border-[#1B6B3A]'
                          : 'bg-[#F4EFE0] dark:bg-[#1B332C] text-[#1B6B3A] dark:text-emerald-300 border-[#DDD2B8] dark:border-[#2B463E]'
                      }`}
                    >
                      {isSelected ? (
                        <Check className="w-5 h-5 stroke-[2.5]" />
                      ) : (
                        <Volume2 className="w-5 h-5" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1 text-right">
                      <h4 className="font-extrabold text-[15.5px] sm:text-[17px] text-[#0F2E26] dark:text-[#F6F2E9] leading-snug break-words">
                        {reciter.name}
                      </h4>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12.5px] text-[#545149] dark:text-[#B8B3A6] mt-1">
                        <span className="font-semibold text-[#1B6B3A] dark:text-emerald-300">
                          {reciter.riwayahName || 'حفص عن عاصم'}
                        </span>
                        <span aria-hidden="true" className="opacity-45">
                          ·
                        </span>
                        <span>{reciter.style}</span>
                        {reciter.country && reciter.country !== 'غير محدد' && (
                          <>
                            <span aria-hidden="true" className="opacity-45">
                              ·
                            </span>
                            <span>{reciter.country}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* أزرار التشغيل التجريبي وتحديد القارئ بتوزيع متوازن وحجم واضح */}
                  <div className="flex items-center gap-2 shrink-0 sm:justify-end">
                    <button
                      type="button"
                      onClick={(e) => handleToggleSamplePreview(reciter, e)}
                      className={`min-h-[42px] px-3.5 rounded-xl border text-xs sm:text-[13px] font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer flex-1 sm:flex-initial ${
                        isPreviewingThis && previewStatus !== 'idle'
                          ? 'bg-[#1B6B3A] text-white border-[#1B6B3A]'
                          : 'bg-[#FAF5E8] dark:bg-[#10201C] hover:bg-[#EDE4CD] dark:hover:bg-[#1E3A32] border-[#D5C9AE] dark:border-[#2B463E] text-[#0F2E26] dark:text-[#F6F2E9]'
                      }`}
                      title={`استماع لعينة تلاوة ${reciter.name}`}
                    >
                      {isPreviewingThis && previewStatus === 'loading' ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                          <span>تحميل...</span>
                        </>
                      ) : isPreviewingThis && previewStatus === 'playing' ? (
                        <>
                          <Pause className="w-4 h-4 fill-current shrink-0" />
                          <span>إيقاف العينة</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-4 h-4 fill-current shrink-0 text-[#1B6B3A] dark:text-emerald-300" />
                          <span>تشغيل عينة</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        stopPreviewAudio();
                        onSelectReciter(reciter);
                      }}
                      className={`min-h-[42px] px-4 rounded-xl text-xs sm:text-[13px] font-extrabold inline-flex items-center justify-center gap-1.5 transition cursor-pointer flex-1 sm:flex-initial ${
                        isSelected
                          ? 'bg-[#1B6B3A] text-white shadow-xs'
                          : 'bg-[#E9F6EE] dark:bg-emerald-900/40 hover:bg-[#1B6B3A] hover:text-white text-[#1B6B3A] dark:text-emerald-200 border border-[#1B6B3A]/35'
                      }`}
                    >
                      {isSelected ? (
                        <>
                          <Check className="w-4 h-4 stroke-[2.75]" />
                          <span>محدد</span>
                        </>
                      ) : (
                        <span>تحديد القارئ</span>
                      )}
                    </button>
                  </div>
                </div>
              );
            })
          )}
          {visibleCount < filteredReciters.length && (
            <div className="pt-1 pb-2 flex justify-center">
              <button
                type="button"
                onClick={() =>
                  setVisibleCount((prev) => Math.min(filteredReciters.length, prev + 60))
                }
                className="min-h-[42px] px-5 rounded-xl border border-[#1B6B3A]/40 bg-[#FFFDF8] dark:bg-[#142621] text-[#1B6B3A] dark:text-emerald-300 text-xs font-bold hover:bg-[#E9F6EE] dark:hover:bg-[#1B332C] transition cursor-pointer"
              >
                عرض المزيد من القراء ({toArabicDigits(filteredReciters.length - visibleCount)} متبقٍ)
              </button>
            </div>
          )}
        </div>

        {/* التذييل */}
        <div className="px-4 sm:px-5 py-2.5 bg-[#FFFDF8] dark:bg-[#142621] border-t border-[#E3D9C1] dark:border-[#243B34] flex items-center justify-between gap-3 text-xs shrink-0 pb-[max(1.25rem,calc(var(--rwr-safe-bottom,0px)+0.75rem))] sm:pb-2.5">
          <div className="flex items-center gap-1.5 min-w-0 text-[#545149] dark:text-[#B8B3A6]">
            <span className="shrink-0">القارئ المختار:</span>
            <strong className="text-[#1B6B3A] dark:text-emerald-300 truncate">
              {selectedReciter.name}
            </strong>
          </div>

          <button
            type="button"
            onClick={() => {
              stopPreviewAudio();
              onClose();
            }}
            className="h-10 px-5 rounded-xl bg-[#1B6B3A] hover:bg-[#15552E] text-white font-bold text-xs cursor-pointer shrink-0 transition active:scale-95"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
