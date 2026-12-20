import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  X,
  Search,
  User,
  Check,
  Headphones,
  Layers,
  Radio,
  Heart,
  Play,
  Pause,
  Loader2,
} from 'lucide-react';
import { Reciter } from '../types/quran';
import { RECITERS } from '../data/reciters';
import { toArabicDigits } from '../utils/arabicNumbers';
import { normalizeArabic } from '../utils/arabicSearch';

const FAVORITE_RECITERS_STORAGE_KEY = 'rwr_favorite_reciters_v1';

function loadFavoriteReciterIds(): string[] {
  try {
    const raw = localStorage.getItem(FAVORITE_RECITERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((id): id is string => typeof id === 'string');
    }
  } catch {}
  return [];
}

function saveFavoriteReciterIds(ids: string[]): void {
  try {
    localStorage.setItem(FAVORITE_RECITERS_STORAGE_KEY, JSON.stringify(ids));
  } catch {}
}

export type RecitationStyleFilter = 'all' | 'tarteel' | 'tajweed';
type SecondaryCategoryFilter = 'all' | 'favorites' | 'pages' | 'haramain' | 'classic';

function getRecitationStyle(reciter: Reciter): 'tarteel' | 'tajweed' {
  if (
    reciter.category === 'mujawwad' ||
    (reciter.moshafType && reciter.moshafType.includes('المجود'))
  ) {
    return 'tajweed';
  }
  return 'tarteel';
}

interface RecitersModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedReciter: Reciter;
  onSelectReciter: (reciter: Reciter) => void;
}

export const RecitersModal: React.FC<RecitersModalProps> = ({
  isOpen,
  onClose,
  selectedReciter,
  onSelectReciter,
}) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [recitationStyle, setRecitationStyle] = useState<RecitationStyleFilter>('all');
  const [secondaryFilter, setSecondaryFilter] = useState<SecondaryCategoryFilter>('all');
  const [favoriteReciterIds, setFavoriteReciterIds] = useState<string[]>(() =>
    loadFavoriteReciterIds()
  );
  const [previewReciterId, setPreviewReciterId] = useState<string | null>(null);
  const [previewStatus, setPreviewStatus] = useState<'idle' | 'loading' | 'playing'>('idle');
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
    if (isOpen) {
      setFavoriteReciterIds(loadFavoriteReciterIds());
    } else {
      stopPreviewAudio();
    }
  }, [isOpen]);

  useEffect(() => {
    return () => stopPreviewAudio();
  }, []);

  useEffect(() => {
    const syncFavorites = () => setFavoriteReciterIds(loadFavoriteReciterIds());
    window.addEventListener('rwr-favorite-reciters-changed', syncFavorites);
    window.addEventListener('storage', syncFavorites);
    return () => {
      window.removeEventListener('rwr-favorite-reciters-changed', syncFavorites);
      window.removeEventListener('storage', syncFavorites);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopPreviewAudio();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const toggleFavoriteReciter = (reciterId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setFavoriteReciterIds((prev) => {
      const exists = prev.includes(reciterId);
      const updated = exists ? prev.filter((id) => id !== reciterId) : [reciterId, ...prev];
      saveFavoriteReciterIds(updated);
      window.dispatchEvent(
        new CustomEvent('rwr-favorite-reciters-changed', { detail: updated })
      );
      return updated;
    });
  };

  const handleToggleSamplePreview = (reciter: Reciter, e: React.MouseEvent) => {
    e.stopPropagation();
    if (previewReciterId === reciter.id && previewStatus !== 'idle') {
      stopPreviewAudio();
      return;
    }

    stopPreviewAudio();
    if (!previewAudioRef.current) {
      previewAudioRef.current = new Audio();
      previewAudioRef.current.preload = 'auto';
    }

    const sampleUrl = reciter.getAyahAudioUrl
      ? reciter.getAyahAudioUrl(1, 1)
      : reciter.getPageAudioUrl(1, 1);

    const audio = previewAudioRef.current;
    setPreviewReciterId(reciter.id);
    setPreviewStatus('loading');

    audio.onplaying = () => setPreviewStatus('playing');
    audio.onended = () => stopPreviewAudio();
    audio.onerror = () => stopPreviewAudio();
    audio.src = sampleUrl;
    audio.play().catch(() => stopPreviewAudio());
  };

  const styleCounts = useMemo(() => {
    let tarteel = 0;
    let tajweed = 0;
    for (const r of RECITERS) {
      if (getRecitationStyle(r) === 'tajweed') tajweed++;
      else tarteel++;
    }
    return { all: RECITERS.length, tarteel, tajweed };
  }, []);

  const handleSelectStyle = (nextStyle: RecitationStyleFilter) => {
    setRecitationStyle(nextStyle);
    if (nextStyle === 'tajweed' && (secondaryFilter === 'haramain' || secondaryFilter === 'classic')) {
      setSecondaryFilter('all');
    }
  };

  const handleSelectSecondary = (nextSecondary: SecondaryCategoryFilter) => {
    setSecondaryFilter(nextSecondary);
    if (
      recitationStyle === 'tajweed' &&
      (nextSecondary === 'haramain' || nextSecondary === 'classic')
    ) {
      setRecitationStyle('all');
    }
  };

  const filteredReciters = useMemo(() => {
    const q = normalizeArabic(searchQuery).toLowerCase();

    return RECITERS.filter((reciter) => {
      const style = getRecitationStyle(reciter);
      const styleLabel = style === 'tajweed' ? 'تجويد مجود' : 'ترتيل مرتل';

      const matchesSearch =
        !q ||
        normalizeArabic(reciter.name).toLowerCase().includes(q) ||
        normalizeArabic(reciter.subname || '').toLowerCase().includes(q) ||
        (reciter.moshafType && normalizeArabic(reciter.moshafType).toLowerCase().includes(q)) ||
        normalizeArabic(styleLabel).includes(q);

      if (!matchesSearch) return false;
      if (recitationStyle !== 'all' && style !== recitationStyle) return false;
      if (secondaryFilter === 'favorites') return favoriteReciterIds.includes(reciter.id);
      if (secondaryFilter === 'pages') return reciter.type === 'page';
      if (secondaryFilter === 'haramain') return reciter.category === 'haramain';
      if (secondaryFilter === 'classic') return reciter.category === 'classic';
      return true;
    }).sort((a, b) => {
      const aFavIdx = favoriteReciterIds.indexOf(a.id);
      const bFavIdx = favoriteReciterIds.indexOf(b.id);
      const aIsFav = aFavIdx !== -1;
      const bIsFav = bFavIdx !== -1;
      if (aIsFav && !bIsFav) return -1;
      if (!aIsFav && bIsFav) return 1;
      if (aIsFav && bIsFav) return aFavIdx - bFavIdx;
      return 0;
    });
  }, [searchQuery, recitationStyle, secondaryFilter, favoriteReciterIds]);

  const resetAllFilters = () => {
    setSearchQuery('');
    setRecitationStyle('all');
    setSecondaryFilter('all');
  };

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
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0F2E26]/45 dark:bg-black/75 backdrop-blur-md p-0 sm:p-4 pt-[max(0.75rem,var(--rwr-safe-top,0px))] pb-[var(--rwr-safe-bottom,0px)] sm:pt-[max(1rem,var(--rwr-safe-top,0px))] sm:pb-[max(1rem,var(--rwr-safe-bottom,0px))] animate-fade-in select-none"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reciters-modal-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#FAF5E8] dark:bg-[#10201C] border border-[#D8D1C0] dark:border-[#243B34] rounded-t-3xl sm:rounded-3xl w-full max-w-4xl h-[min(92dvh,calc(100dvh-var(--rwr-safe-top,0px)-var(--rwr-safe-bottom,0px)-0.75rem))] sm:h-[min(90dvh,calc(100dvh-var(--rwr-safe-top,0px)-var(--rwr-safe-bottom,0px)-2rem))] max-h-[calc(100dvh-var(--rwr-safe-top,0px)-var(--rwr-safe-bottom,0px)-0.75rem)] flex flex-col shadow-2xl overflow-hidden text-[#1C1B18] dark:text-[#F6F2E9]"
      >
        {/* الترويسة */}
        <div className="px-4 sm:px-5 py-3 border-b border-[#D8D1C0] dark:border-[#243B34] bg-[#FFFDF8] dark:bg-[#142621] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-900/35 border border-[#1B6B3A]/25 flex items-center justify-center text-[#1B6B3A] dark:text-emerald-300 shrink-0">
              <Headphones className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <h3
                  id="reciters-modal-title"
                  className="text-base sm:text-lg font-extrabold text-[#0F2E26] dark:text-[#F6F2E9] truncate"
                >
                  اختيار قارئ القرآن
                </h3>
                <span className="text-xs text-[#1B6B3A] dark:text-emerald-300 font-bold tabular-nums shrink-0">
                  · {toArabicDigits(filteredReciters.length)} من {toArabicDigits(RECITERS.length)}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              stopPreviewAudio();
              onClose();
            }}
            className="w-9 h-9 rounded-xl bg-[#FAF5E8] dark:bg-[#10201C] border border-[#D8D1C0] dark:border-[#243B34] text-[#545149] dark:text-[#B8B3A6] flex items-center justify-center shrink-0 transition active:scale-95 cursor-pointer"
            aria-label="إغلاق نافذة القراء"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* البحث والفلاتر المضغوطة */}
        <div className="px-4 sm:px-5 py-2.5 bg-[#F4EFE0] dark:bg-[#0D1A17] border-b border-[#D8D1C0] dark:border-[#243B34] space-y-2 shrink-0">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-[#1B6B3A] dark:text-emerald-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث باسم القارئ أو نوع التلاوة..."
                className="w-full h-10 bg-[#FFFDF8] dark:bg-[#142621] border border-[#D8D1C0] dark:border-[#243B34] rounded-xl pl-9 pr-9 text-sm text-[#1C1B18] dark:text-[#F6F2E9] placeholder:text-[#545149]/70 focus:outline-none focus:border-[#1B6B3A] transition"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="w-7 h-7 rounded-lg text-[#545149] flex items-center justify-center absolute left-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
                  aria-label="مسح البحث"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#FFFDF8] dark:bg-[#142621] border border-[#D8D1C0] dark:border-[#243B34] shrink-0 sm:min-w-[240px]">
              {(
                [
                  { id: 'all', label: 'الكل', count: styleCounts.all },
                  { id: 'tarteel', label: 'ترتيل', count: styleCounts.tarteel },
                  { id: 'tajweed', label: 'تجويد', count: styleCounts.tajweed },
                ] as const
              ).map((tab) => {
                const isActive = recitationStyle === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleSelectStyle(tab.id)}
                    className={`h-8 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1 whitespace-nowrap transition cursor-pointer ${
                      isActive
                        ? 'bg-[#1B6B3A] text-white'
                        : 'text-[#545149] dark:text-[#B8B3A6] hover:text-[#0F2E26]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className="text-[11px] tabular-nums opacity-85">
                      ({toArabicDigits(tab.count)})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5 text-xs">
            <button
              type="button"
              onClick={() => handleSelectSecondary('all')}
              className={`h-8 px-3 rounded-xl border font-semibold whitespace-nowrap shrink-0 transition cursor-pointer ${
                secondaryFilter === 'all'
                  ? 'bg-[#1B6B3A] text-white border-[#1B6B3A]'
                  : 'bg-[#FFFDF8] dark:bg-[#142621] text-[#1C1B18] dark:text-[#F6F2E9] border-[#D8D1C0] dark:border-[#243B34]'
              }`}
            >
              جميع التصنيفات
            </button>
            <button
              type="button"
              onClick={() => handleSelectSecondary('favorites')}
              className={`h-8 px-3 rounded-xl border font-semibold whitespace-nowrap flex items-center gap-1.5 shrink-0 transition cursor-pointer ${
                secondaryFilter === 'favorites'
                  ? 'bg-[#1B6B3A] text-white border-[#1B6B3A]'
                  : 'bg-[#FFFDF8] dark:bg-[#142621] text-[#0F2E26] dark:text-[#F6F2E9] border-[#D8D1C0] dark:border-[#243B34]'
              }`}
            >
              <Heart className="w-3.5 h-3.5" />
              <span>المفضلون ({toArabicDigits(favoriteReciterIds.length)})</span>
            </button>
            <button
              type="button"
              onClick={() => handleSelectSecondary('haramain')}
              className={`h-8 px-3 rounded-xl border font-semibold whitespace-nowrap flex items-center gap-1.5 shrink-0 transition cursor-pointer ${
                secondaryFilter === 'haramain'
                  ? 'bg-[#1B6B3A] text-white border-[#1B6B3A]'
                  : 'bg-[#FFFDF8] dark:bg-[#142621] text-[#1C1B18] dark:text-[#F6F2E9] border-[#D8D1C0] dark:border-[#243B34]'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              <span>أئمة الحرمين</span>
            </button>
            <button
              type="button"
              onClick={() => handleSelectSecondary('classic')}
              className={`h-8 px-3 rounded-xl border font-semibold whitespace-nowrap shrink-0 transition cursor-pointer ${
                secondaryFilter === 'classic'
                  ? 'bg-[#1B6B3A] text-white border-[#1B6B3A]'
                  : 'bg-[#FFFDF8] dark:bg-[#142621] text-[#1C1B18] dark:text-[#F6F2E9] border-[#D8D1C0] dark:border-[#243B34]'
              }`}
            >
              الجيل الذهبي
            </button>
            <button
              type="button"
              onClick={() => handleSelectSecondary('pages')}
              className={`h-8 px-3 rounded-xl border font-semibold whitespace-nowrap flex items-center gap-1.5 shrink-0 transition cursor-pointer ${
                secondaryFilter === 'pages'
                  ? 'bg-[#1B6B3A] text-white border-[#1B6B3A]'
                  : 'bg-[#FFFDF8] dark:bg-[#142621] text-[#1C1B18] dark:text-[#F6F2E9] border-[#D8D1C0] dark:border-[#243B34]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>تلاوة بالصفحات</span>
            </button>
          </div>
        </div>

        {/* قائمة القراء الموسعة */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain p-3.5 sm:p-5">
          {filteredReciters.length === 0 ? (
            <div className="text-center py-14 text-[#545149] dark:text-[#B8B3A6] space-y-3 max-w-sm mx-auto">
              <div className="w-12 h-12 rounded-2xl bg-[#FFFDF8] dark:bg-[#142621] border border-[#D8D1C0] dark:border-[#243B34] flex items-center justify-center mx-auto text-[#1B6B3A]">
                <User className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-[#0F2E26] dark:text-[#F6F2E9]">
                لا يوجد قارئ يطابق معايير التصفية الحالية
              </p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="h-10 px-4 rounded-xl bg-[#1B6B3A] text-white text-xs font-bold cursor-pointer"
              >
                عرض جميع القراء
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredReciters.map((reciter) => {
                const isSelected = selectedReciter.id === reciter.id;
                const isFavorite = favoriteReciterIds.includes(reciter.id);
                const style = getRecitationStyle(reciter);
                const styleText = style === 'tajweed' ? 'تجويد' : 'ترتيل';
                const isPreviewing = previewReciterId === reciter.id;

                return (
                  <div
                    key={reciter.id}
                    onClick={() => {
                      stopPreviewAudio();
                      onSelectReciter(reciter);
                      onClose();
                    }}
                    className={`min-h-[118px] p-4 rounded-2xl border flex flex-col justify-between gap-3 cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-[#E9F6EE] dark:bg-[#153628] border-[#1B6B3A] dark:border-emerald-500 ring-1 ring-[#1B6B3A]/20 shadow-xs'
                        : 'bg-[#FFFDF8] dark:bg-[#142621] border-[#DDD2B8] dark:border-[#243B34] hover:border-[#1B6B3A]/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-start gap-3 min-w-0">
                        <div
                          className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border ${
                            isSelected
                              ? 'bg-[#1B6B3A] text-white border-[#1B6B3A]'
                              : 'bg-[#FAF5E8] dark:bg-[#1B332C] text-[#1B6B3A] dark:text-emerald-300 border-[#DDD2B8] dark:border-[#2B463E]'
                          }`}
                        >
                          {isSelected ? <Check className="w-5 h-5 stroke-[2.5]" /> : <User className="w-5 h-5" />}
                        </div>

                        <div className="min-w-0">
                          <h4 className="font-extrabold text-base sm:text-[17px] text-[#0F2E26] dark:text-[#F6F2E9] leading-snug break-words">
                            {reciter.name}
                          </h4>
                          <p className="text-xs text-[#545149] dark:text-[#B8B3A6] mt-0.5">
                            <span className="font-bold text-[#1B6B3A] dark:text-emerald-300">
                              {styleText}
                            </span>
                            {' · '}
                            <span>{reciter.moshafType || reciter.subname}</span>
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => toggleFavoriteReciter(reciter.id, e)}
                        aria-pressed={isFavorite}
                        aria-label={isFavorite ? 'إزالة من المفضلين' : 'إضافة للمفضلين'}
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition cursor-pointer ${
                          isFavorite
                            ? 'text-[#1B6B3A] bg-[#1B6B3A]/12'
                            : 'text-[#6B6456] hover:text-[#1B6B3A]'
                        }`}
                      >
                        <Heart className={`w-4 h-4 ${isFavorite ? 'fill-[#1B6B3A] text-[#1B6B3A]' : ''}`} />
                      </button>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-[#E6DDC6] dark:border-[#243B34]">
                      <button
                        type="button"
                        onClick={(e) => handleToggleSamplePreview(reciter, e)}
                        className={`min-h-[42px] px-3.5 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 flex-1 transition cursor-pointer ${
                          isPreviewing && previewStatus !== 'idle'
                            ? 'bg-[#1B6B3A] text-white border-[#1B6B3A]'
                            : 'bg-[#FAF5E8] dark:bg-[#10201C] border-[#D5C9AE] dark:border-[#2B463E] text-[#0F2E26] dark:text-[#F6F2E9]'
                        }`}
                      >
                        {isPreviewing && previewStatus === 'loading' ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>تحميل...</span>
                          </>
                        ) : isPreviewing && previewStatus === 'playing' ? (
                          <>
                            <Pause className="w-4 h-4 fill-current" />
                            <span>إيقاف العينة</span>
                          </>
                        ) : (
                          <>
                            <Play className="w-4 h-4 fill-current text-[#1B6B3A] dark:text-emerald-300" />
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
                          onClose();
                        }}
                        className={`min-h-[42px] px-4 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 flex-1 transition cursor-pointer ${
                          isSelected
                            ? 'bg-[#1B6B3A] text-white'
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
              })}
            </div>
          )}
        </div>

        <div className="px-4 sm:px-5 pt-2.5 pb-[max(1.25rem,calc(var(--rwr-safe-bottom,0px)+0.75rem))] sm:pb-2.5 bg-[#FFFDF8] dark:bg-[#142621] border-t border-[#D8D1C0] dark:border-[#243B34] flex items-center justify-between gap-3 text-xs shrink-0">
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
            className="h-10 px-5 bg-[#1B6B3A] hover:bg-[#15552E] text-white rounded-xl text-xs font-bold shrink-0 transition active:scale-95 cursor-pointer"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
