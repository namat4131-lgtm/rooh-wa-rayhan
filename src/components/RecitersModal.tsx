import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  Search,
  User,
  Check,
  Headphones,
  Layers,
  Radio,
  Heart,
  BookOpen,
  Volume2,
} from 'lucide-react';
import { Reciter } from '../types/quran';
import { RECITERS } from '../data/reciters';
import { toArabicDigits } from '../utils/arabicNumbers';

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

  // مزامنة القراء المفضلين من التخزين المحلي عند فتح النافذة أو تغيرهم من مكان آخر في التطبيق
  useEffect(() => {
    if (isOpen) {
      setFavoriteReciterIds(loadFavoriteReciterIds());
    }
  }, [isOpen]);

  useEffect(() => {
    const syncFavorites = () => {
      setFavoriteReciterIds(loadFavoriteReciterIds());
    };
    window.addEventListener('rwr-favorite-reciters-changed', syncFavorites);
    window.addEventListener('storage', syncFavorites);
    return () => {
      window.removeEventListener('rwr-favorite-reciters-changed', syncFavorites);
      window.removeEventListener('storage', syncFavorites);
    };
  }, []);

  // إغلاق النافذة عند الضغط على زر Escape
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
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

  // أعداد القراء حسب نوع التلاوة (الكل / ترتيل / تجويد)
  const styleCounts = useMemo(() => {
    let tarteel = 0;
    let tajweed = 0;
    for (const r of RECITERS) {
      if (getRecitationStyle(r) === 'tajweed') {
        tajweed++;
      } else {
        tarteel++;
      }
    }
    return { all: RECITERS.length, tarteel, tajweed };
  }, []);

  // قائمة القراء المفضلين للوصول السريع في الأعلى
  const favoriteReciters = useMemo(() => {
    return favoriteReciterIds
      .map((id) => RECITERS.find((r) => r.id === id))
      .filter((r): r is Reciter => Boolean(r));
  }, [favoriteReciterIds]);

  // تغيير فلتر نوع التلاوة (ترتيل / تجويد / الكل) مع منع التقاطع الفارغ مع التصنيف الفرعي
  const handleSelectStyle = (nextStyle: RecitationStyleFilter) => {
    setRecitationStyle(nextStyle);
    if (nextStyle === 'tajweed' && (secondaryFilter === 'haramain' || secondaryFilter === 'classic')) {
      setSecondaryFilter('all');
    }
  };

  // تغيير التصنيف الفرعي مع إعادة ضبط نوع التلاوة عند الحاجة لتفادي النتائج الفارغة غير المتوقعة
  const handleSelectSecondary = (nextSecondary: SecondaryCategoryFilter) => {
    setSecondaryFilter(nextSecondary);
    if (
      recitationStyle === 'tajweed' &&
      (nextSecondary === 'haramain' || nextSecondary === 'classic')
    ) {
      setRecitationStyle('all');
    }
  };

  // تصفية وترتيب القراء (المفضلون يظهرون في صدارة الشبكة تلقائياً)
  const filteredReciters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return RECITERS.filter((reciter) => {
      const style = getRecitationStyle(reciter);
      const styleLabel = style === 'tajweed' ? 'تجويد مجود' : 'ترتيل مرتل';

      const matchesSearch =
        !q ||
        reciter.name.toLowerCase().includes(q) ||
        reciter.subname.toLowerCase().includes(q) ||
        (reciter.moshafType && reciter.moshafType.toLowerCase().includes(q)) ||
        styleLabel.includes(q);

      if (!matchesSearch) return false;

      if (recitationStyle !== 'all' && style !== recitationStyle) {
        return false;
      }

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
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2E26]/45 dark:bg-black/75 backdrop-blur-md p-2.5 sm:p-5 animate-fade-in select-none"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reciters-modal-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#FFFDF8] dark:bg-[#142621] border border-[#D8D1C0] dark:border-[#243B34] rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden text-[#1C1B18] dark:text-[#F6F2E9]"
      >
        {/* ١. الترويسة المنظمة */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-[#D8D1C0] dark:border-[#243B34] bg-[#FAF7F0] dark:bg-[#10201C] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#059669]/12 dark:bg-[#059669]/20 border border-[#D8D1C0] dark:border-[#243B34] flex items-center justify-center text-[#0D9488] dark:text-[#14B8A6] shrink-0">
              <Headphones className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <h3
                  id="reciters-modal-title"
                  className="text-base sm:text-lg font-bold text-[#0F2E26] dark:text-[#F6F2E9] font-surah-title truncate"
                >
                  اختيار القارئ
                </h3>
                <span className="text-xs text-[#C59B27] dark:text-[#D4AF47] font-medium tabular-nums shrink-0">
                  · {toArabicDigits(filteredReciters.length)} من {toArabicDigits(RECITERS.length)}
                </span>
              </div>
              <p className="text-[11px] text-[#545149] dark:text-[#B8B3A6] truncate">
                تصفية حسب نوع التلاوة (ترتيل أو تجويد) مع حفظ قرائك المفضلين في الصدارة
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-xl bg-[#F6F2E9] dark:bg-[#142621] hover:bg-[#FAF7F0] dark:hover:bg-[#1B332C] border border-[#D8D1C0] dark:border-[#243B34] text-[#545149] dark:text-[#B8B3A6] hover:text-[#0F2E26] dark:hover:text-[#F6F2E9] flex items-center justify-center shrink-0 transition active:scale-95"
            title="إغلاق"
            aria-label="إغلاق نافذة القراء"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* ٢. شريط البحث وفلاتر نوع التلاوة (ترتيل / تجويد) والتصنيفات السريعة */}
        <div className="px-4 sm:px-6 py-3.5 bg-[#F6F2E9] dark:bg-[#0C1815] border-b border-[#D8D1C0] dark:border-[#243B34] space-y-3 shrink-0">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
            {/* حقل البحث */}
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-[#0D9488] dark:text-[#14B8A6] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث باسم القارئ أو نوع التلاوة..."
                className="w-full h-11 bg-[#FFFDF8] dark:bg-[#142621] border border-[#D8D1C0] dark:border-[#243B34] rounded-xl pl-10 pr-10 text-xs sm:text-sm text-[#1C1B18] dark:text-[#F6F2E9] placeholder:text-[#545149]/70 focus:outline-none focus:border-[#059669] transition"
                autoFocus
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="w-8 h-8 rounded-lg text-[#545149] dark:text-[#B8B3A6] hover:text-[#0F2E26] dark:hover:text-[#F6F2E9] hover:bg-[#FAF7F0] dark:hover:bg-[#1B332C] flex items-center justify-center absolute left-1.5 top-1/2 -translate-y-1/2 transition"
                  title="مسح البحث"
                  aria-label="مسح البحث"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* فلاتر نوع التلاوة السريعة (الكل · ترتيل · تجويد) كمفتاح مجزّأ واضح */}
            <div
              role="tablist"
              aria-label="نوع التلاوة"
              className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#FAF7F0] dark:bg-[#10201C] border border-[#D8D1C0] dark:border-[#243B34] shrink-0 sm:min-w-[270px]"
            >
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
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => handleSelectStyle(tab.id)}
                    className={`h-9 px-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1 whitespace-nowrap transition ${
                      isActive
                        ? 'bg-[#059669] text-white shadow-xs'
                        : 'text-[#545149] dark:text-[#B8B3A6] hover:text-[#0F2E26] dark:hover:text-[#F6F2E9] hover:bg-[#FFFDF8] dark:hover:bg-[#1B332C]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`text-[11px] tabular-nums ${
                        isActive ? 'text-white/85' : 'text-[#545149] dark:text-[#B8B3A6]'
                      }`}
                    >
                      ({toArabicDigits(tab.count)})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* شريط الفلاتر الثانوية السريعة */}
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none touch-pan-x overscroll-x-contain pb-0.5 text-xs">
            <button
              type="button"
              onClick={() => handleSelectSecondary('all')}
              className={`h-9 px-3 rounded-xl border font-semibold whitespace-nowrap shrink-0 transition ${
                secondaryFilter === 'all'
                  ? 'bg-[#059669] text-white border-[#059669]'
                  : 'bg-[#FFFDF8] dark:bg-[#142621] text-[#1C1B18] dark:text-[#F6F2E9] border-[#D8D1C0] dark:border-[#243B34] hover:border-[#C59B27]'
              }`}
            >
              جميع التصنيفات
            </button>

            <button
              type="button"
              onClick={() => handleSelectSecondary('favorites')}
              className={`h-9 px-3 rounded-xl border font-semibold whitespace-nowrap flex items-center gap-1.5 shrink-0 transition ${
                secondaryFilter === 'favorites'
                  ? 'bg-[#059669] text-white border-[#059669]'
                  : 'bg-[#FFFDF8] dark:bg-[#142621] text-[#0F2E26] dark:text-[#D4AF47] border-[#D8D1C0] dark:border-[#243B34] hover:border-[#C59B27]'
              }`}
            >
              <Heart
                className={`w-3.5 h-3.5 shrink-0 ${
                  secondaryFilter === 'favorites'
                    ? 'fill-white text-white'
                    : 'fill-[#C59B27] text-[#C59B27]'
                }`}
              />
              <span>المفضلون</span>
              <span className="tabular-nums opacity-85">
                ({toArabicDigits(favoriteReciterIds.length)})
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectSecondary('haramain')}
              className={`h-9 px-3 rounded-xl border font-semibold whitespace-nowrap flex items-center gap-1.5 shrink-0 transition ${
                secondaryFilter === 'haramain'
                  ? 'bg-[#059669] text-white border-[#059669]'
                  : 'bg-[#FFFDF8] dark:bg-[#142621] text-[#1C1B18] dark:text-[#F6F2E9] border-[#D8D1C0] dark:border-[#243B34] hover:border-[#C59B27]'
              }`}
            >
              <Radio className="w-3.5 h-3.5 shrink-0 text-[#0D9488] dark:text-[#14B8A6]" />
              <span>أئمة الحرمين</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectSecondary('classic')}
              className={`h-9 px-3 rounded-xl border font-semibold whitespace-nowrap shrink-0 transition ${
                secondaryFilter === 'classic'
                  ? 'bg-[#059669] text-white border-[#059669]'
                  : 'bg-[#FFFDF8] dark:bg-[#142621] text-[#1C1B18] dark:text-[#F6F2E9] border-[#D8D1C0] dark:border-[#243B34] hover:border-[#C59B27]'
              }`}
            >
              الجيل الذهبي
            </button>

            <button
              type="button"
              onClick={() => handleSelectSecondary('pages')}
              className={`h-9 px-3 rounded-xl border font-semibold whitespace-nowrap flex items-center gap-1.5 shrink-0 transition ${
                secondaryFilter === 'pages'
                  ? 'bg-[#059669] text-white border-[#059669]'
                  : 'bg-[#FFFDF8] dark:bg-[#142621] text-[#1C1B18] dark:text-[#F6F2E9] border-[#D8D1C0] dark:border-[#243B34] hover:border-[#C59B27]'
              }`}
            >
              <Layers className="w-3.5 h-3.5 shrink-0 text-[#0D9488] dark:text-[#14B8A6]" />
              <span>تلاوة بالصفحات</span>
            </button>
          </div>
        </div>

        {/* ٣. شريط الوصول السريع للمفضلين */}
        {favoriteReciters.length > 0 &&
          !searchQuery.trim() &&
          secondaryFilter !== 'favorites' &&
          recitationStyle === 'all' && (
            <div className="px-4 sm:px-6 py-2.5 bg-[#FAF7F0] dark:bg-[#10201C] border-b border-[#D8D1C0] dark:border-[#243B34] shrink-0">
              <div className="flex items-center gap-2 overflow-x-auto scrollbar-none touch-pan-x overscroll-x-contain">
                <span className="text-[11px] font-bold text-[#C59B27] dark:text-[#D4AF47] font-surah-title whitespace-nowrap flex items-center gap-1 shrink-0 pl-1">
                  <Heart className="w-3.5 h-3.5 fill-[#C59B27] text-[#C59B27]" />
                  <span>المفضلون:</span>
                </span>
                {favoriteReciters.map((favRec) => {
                  const isSelected = selectedReciter.id === favRec.id;
                  return (
                    <button
                      key={`fav-quick-${favRec.id}`}
                      type="button"
                      onClick={() => {
                        onSelectReciter(favRec);
                        onClose();
                      }}
                      className={`h-9 px-3 rounded-xl border text-xs font-bold whitespace-nowrap flex items-center gap-1.5 shrink-0 transition active:scale-95 ${
                        isSelected
                          ? 'bg-[#059669] text-white border-[#059669]'
                          : 'bg-[#FFFDF8] dark:bg-[#142621] hover:bg-[#F6F2E9] dark:hover:bg-[#1B332C] text-[#0F2E26] dark:text-[#F6F2E9] border-[#D8D1C0] dark:border-[#243B34]'
                      }`}
                    >
                      <span className="font-surah-title">
                        {favRec.name.replace('الشيخ ', '')}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

        {/* ٤. شبكة القراء المتجاوبة (عمود على الجوال، عمودان على الأجهزة اللوحية، ٣ أعمدة على سطح المكتب) */}
        <div className="flex-1 overflow-y-auto overscroll-y-contain p-4 sm:p-6">
          {filteredReciters.length === 0 ? (
            <div className="text-center py-14 text-[#545149] dark:text-[#B8B3A6] space-y-2.5 max-w-sm mx-auto">
              <div className="w-12 h-12 rounded-2xl bg-[#FAF7F0] dark:bg-[#10201C] border border-[#D8D1C0] dark:border-[#243B34] flex items-center justify-center mx-auto text-[#0D9488] dark:text-[#14B8A6]">
                <User className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-[#0F2E26] dark:text-[#F6F2E9]">
                {secondaryFilter === 'favorites'
                  ? 'لا يوجد قراء في قائمة المفضلين بعد'
                  : 'لا يوجد قارئ يطابق معايير التصفية الحالية'}
              </p>
              <p className="text-xs text-[#545149] dark:text-[#B8B3A6] leading-relaxed">
                {secondaryFilter === 'favorites'
                  ? 'اضغط على أيقونة النجمة بجانب أي قارئ لإضافته إلى المفضلين والوصول إليه بسرعة.'
                  : 'جرّب تغيير نوع التلاوة أو مسح عبارة البحث لعرض بقية القراء.'}
              </p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="mt-1 h-10 px-4 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-bold transition active:scale-95"
              >
                عرض جميع القراء
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredReciters.map((reciter) => {
                const isSelected = selectedReciter.id === reciter.id;
                const isFavorite = favoriteReciterIds.includes(reciter.id);
                const style = getRecitationStyle(reciter);
                const styleText = style === 'tajweed' ? 'تجويد' : 'ترتيل';
                const scopeText = reciter.type === 'page' ? 'بالصفحات والآيات' : 'بالسور والآيات';

                return (
                  <div
                    key={reciter.id}
                    onClick={() => {
                      onSelectReciter(reciter);
                      onClose();
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectReciter(reciter);
                        onClose();
                      }
                    }}
                    className={`group text-right p-3.5 rounded-2xl border flex flex-col justify-between gap-3 cursor-pointer transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] ${
                      isSelected
                        ? 'bg-[#FAF7F0] dark:bg-[#1B332C] border-[#C59B27] shadow-sm ring-1 ring-[#C59B27]/35'
                        : isFavorite
                        ? 'bg-[#FAF7F0] dark:bg-[#10201C] border-[#C59B27]/55 hover:border-[#C59B27]'
                        : 'bg-[#FFFDF8] dark:bg-[#10201C] border-[#D8D1C0] dark:border-[#243B34] hover:border-[#059669]/60'
                    }`}
                  >
                    {/* أعلى البطاقة: الهوية + زر النجمة */}
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border transition ${
                            isSelected
                              ? 'bg-[#059669] text-white border-[#059669]'
                              : isFavorite
                              ? 'bg-[#C59B27]/12 text-[#C59B27] dark:text-[#D4AF47] border-[#C59B27]/40'
                              : 'bg-[#FAF7F0] dark:bg-[#142621] text-[#0D9488] dark:text-[#14B8A6] border-[#D8D1C0] dark:border-[#243B34]'
                          }`}
                        >
                          {style === 'tajweed' ? (
                            <Volume2 className="w-4 h-4" />
                          ) : (
                            <BookOpen className="w-4 h-4" />
                          )}
                        </div>

                        <div className="min-w-0">
                          <h4 className="font-bold text-sm text-[#0F2E26] dark:text-[#F6F2E9] font-surah-title leading-snug truncate">
                            {reciter.name}
                          </h4>
                          <div className="flex items-center gap-1.5 text-[11px] text-[#545149] dark:text-[#B8B3A6] mt-0.5 truncate">
                            <span
                              className={
                                style === 'tajweed'
                                  ? 'text-[#C59B27] dark:text-[#D4AF47] font-semibold'
                                  : 'text-[#059669] dark:text-[#14B8A6] font-semibold'
                              }
                            >
                              {styleText}
                            </span>
                            <span aria-hidden="true" className="opacity-45">·</span>
                            <span className="truncate">{scopeText}</span>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => toggleFavoriteReciter(reciter.id, e)}
                        aria-pressed={isFavorite}
                        aria-label={
                          isFavorite
                            ? `إزالة ${reciter.name} من القراء المفضلين`
                            : `إضافة ${reciter.name} إلى القراء المفضلين`
                        }
                        title={
                          isFavorite ? 'إزالة من القراء المفضلين' : 'إضافة إلى القراء المفضلين'
                        }
                        className={`w-10 h-10 -mt-1 -ml-1 rounded-xl flex items-center justify-center shrink-0 transition active:scale-90 ${
                          isFavorite
                            ? 'text-[#C59B27] dark:text-[#D4AF47] bg-[#C59B27]/12 hover:bg-[#C59B27]/20'
                            : 'text-[#545149] dark:text-[#B8B3A6] hover:text-[#C59B27] hover:bg-[#FAF7F0] dark:hover:bg-[#1B332C]'
                        }`}
                      >
                        <Heart
                          className={`w-4 h-4 ${
                            isFavorite ? 'fill-[#C59B27] text-[#C59B27]' : ''
                          }`}
                        />
                      </button>
                    </div>

                    {/* وصف موجز للقارئ */}
                    <p className="text-[11px] text-[#545149] dark:text-[#B8B3A6] leading-relaxed line-clamp-2">
                      {reciter.subname}
                    </p>

                    {/* أسفل البطاقة: حالة الاختيار بخط فاصل هادئ */}
                    <div className="pt-2.5 border-t border-[#D8D1C0]/70 dark:border-[#243B34] flex items-center justify-between text-[11px]">
                      <span className="text-[#545149] dark:text-[#B8B3A6] truncate">
                        {reciter.moshafType || (style === 'tajweed' ? 'المصحف المجود' : 'المصحف المرتل')}
                      </span>

                      {isSelected ? (
                        <span className="inline-flex items-center gap-1 font-bold text-[#059669] dark:text-[#D4AF47] shrink-0">
                          <Check className="w-3.5 h-3.5 stroke-[2.75]" />
                          <span>القارئ الحالي</span>
                        </span>
                      ) : (
                        <span className="font-semibold text-[#0D9488] dark:text-[#14B8A6] group-hover:text-[#059669] transition shrink-0">
                          اختيار
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ٥. التذييل */}
        <div className="px-4 sm:px-6 py-3 bg-[#FAF7F0] dark:bg-[#10201C] border-t border-[#D8D1C0] dark:border-[#243B34] flex items-center justify-between gap-3 text-xs shrink-0">
          <div className="flex items-center gap-1.5 min-w-0 text-[#545149] dark:text-[#B8B3A6]">
            <span className="shrink-0">القارئ المختار:</span>
            <strong className="text-[#0F2E26] dark:text-[#D4AF47] font-surah-title truncate">
              {selectedReciter.name}
            </strong>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="h-10 px-5 bg-[#059669] hover:bg-[#047857] text-white rounded-xl text-xs font-bold shrink-0 transition active:scale-95"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
