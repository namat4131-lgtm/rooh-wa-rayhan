import React, { useState, useMemo } from 'react';
import {
  X,
  BookOpen,
  Search,
  Copy,
  Check,
  Share2,
  Scroll,
  Heart,
  ChevronDown,
  ChevronUp,
  Info,
  Calendar,
  ArrowRight
} from 'lucide-react';
import {
  CANONICAL_BOOKS,
  CANONICAL_HADITHS,
  CanonicalHadith,
  getHadithOfTheDay,
  getFavoriteHadithIds,
  toggleFavoriteHadith
} from '../data/canonicalHadiths';
import { normalizeArabic } from '../utils/quranStorage';
import { toArabicDigits } from '../utils/arabicNumbers';
import { RuhCardEmblem } from './RuhCardEmblem';

interface HadithModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const HadithModal: React.FC<HadithModalProps> = ({ isOpen, onClose }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBook, setSelectedBook] = useState<string>('all');
  const [selectedTopic, setSelectedTopic] = useState<string>('all');
  const [showFavoritesOnly, setShowFavoritesOnly] = useState<boolean>(false);
  const [expandedHadithId, setExpandedHadithId] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<string[]>(() => getFavoriteHadithIds());
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [sharedId, setSharedId] = useState<string | null>(null);

  const hadithOfTheDay = useMemo(() => getHadithOfTheDay(), []);

  const topics = [
    'all',
    'عقيدة وإيمان',
    'عبادات',
    'معاملات',
    'أخلاق وآداب',
    'دعاء وذكر',
    'شمائل ونبوة'
  ];

  const filteredHadiths = useMemo(() => {
    return CANONICAL_HADITHS.filter((h) => {
      if (showFavoritesOnly && !favorites.includes(h.id)) return false;
      if (selectedBook !== 'all' && h.bookId !== selectedBook) return false;
      if (selectedTopic !== 'all' && h.topic !== selectedTopic) return false;

      if (!searchQuery.trim()) return true;
      const q = normalizeArabic(searchQuery);
      return (
        normalizeArabic(h.matn).includes(q) ||
        normalizeArabic(h.narrator).includes(q) ||
        normalizeArabic(h.bookNameAr).includes(q) ||
        normalizeArabic(h.chapter).includes(q) ||
        normalizeArabic(h.explanation).includes(q)
      );
    });
  }, [selectedBook, selectedTopic, showFavoritesOnly, favorites, searchQuery]);

  const handleToggleFavorite = (id: string) => {
    const updated = toggleFavoriteHadith(id);
    setFavorites(updated);
  };

  const formatHadithText = (h: CanonicalHadith) => {
    return `قال رسول الله ﷺ:
« ${h.matn} »

الراوي: ${h.narrator}
المصدر: ${h.bookNameAr} (${h.chapter}${typeof h.hadithNumber === 'number' ? ` - حديث رقم ${toArabicDigits(h.hadithNumber)}` : ''})
الدرجة: ${h.grading}
التخريج: ${h.takhrij}

— تطبيق رَوْحٌ وَرَيْحَانٌ: منظومة إسلامية متكاملة`;
  };

  const copyHadith = (h: CanonicalHadith) => {
    navigator.clipboard?.writeText(formatHadithText(h));
    setCopiedId(h.id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  const shareHadith = async (h: CanonicalHadith) => {
    const text = formatHadithText(h);
    if (navigator.share) {
      try {
        await navigator.share({
          title: `حديث شريف — ${h.bookNameAr}`,
          text
        });
        setSharedId(h.id);
        setTimeout(() => setSharedId(null), 2500);
        return;
      } catch {
        // fallback to copy
      }
    }
    copyHadith(h);
  };

  if (!isOpen) return null;

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-labelledby="hadith-page-title"
      className="fixed inset-0 z-50 bg-[#F6F2E9] dark:bg-[#0C1815] text-[#1C1B18] dark:text-[#F6F2E9] overflow-y-auto overflow-x-hidden flex flex-col animate-fade-in"
    >
      {/* شريط الترويسة العلوي الثابت */}
      <header className="sticky top-0 z-30 bg-[#0F2E26]/95 dark:bg-[#10201C]/95 backdrop-blur-md border-b border-[#D8D1C0] px-3 sm:px-6 py-3 shadow-md">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-[#F6F2E9] text-xs font-bold flex items-center gap-1.5 border border-[#C59B27]/55 transition shrink-0 rwr-focus"
              title="العودة للرئيسية"
              aria-label="العودة للرئيسية"
            >
              <ArrowRight className="w-4 h-4 text-[#C59B27]" />
              <span>العودة</span>
            </button>

            <RuhCardEmblem variant="hadith-sunnah" size="sm" />

            <div className="min-w-0 flex-1">
              <h2
                id="hadith-page-title"
                className="font-bold text-sm sm:text-base text-[#F6F2E9] font-surah-title truncate"
              >
                مكتبة الأحاديث النبوية الشريفة
              </h2>
              <p className="text-[11px] text-[#B8B3A6] truncate">
                الكتب الثمانية المرخّصة — متون قابلة للتنزيل بموافقتك للقراءة دون إنترنت
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-[#A82A2A]/25 text-[#B8B3A6] hover:text-red-300 flex items-center justify-center transition shrink-0 rwr-focus"
            title="إغلاق"
            aria-label="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* محتوى الصفحة الكاملة */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-4">
        {/* لوحة المؤشرات التقنية السريعة */}
        <section className="grid grid-cols-3 gap-2 sm:gap-3">
          <div className="p-3 rounded-2xl bg-[#FAF7F0] dark:bg-[#0F2E26]/85 border border-[#D8D1C0] dark:border-[#243B34]">
            <span className="block text-[10px] font-bold text-[#545149] dark:text-[#B8B3A6]">
              إجمالي الأحاديث
            </span>
            <span className="text-sm sm:text-base font-bold text-[#059669] dark:text-[#D4AF47]">
              {toArabicDigits(CANONICAL_HADITHS.length)} حديثاً
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-[#FAF7F0] dark:bg-[#0F2E26]/85 border border-[#D8D1C0] dark:border-[#243B34]">
            <span className="block text-[10px] font-bold text-[#545149] dark:text-[#B8B3A6]">
              الكتب المعتمدة
            </span>
            <span className="text-sm sm:text-base font-bold text-[#0F2E26] dark:text-[#F6F2E9]">
              {toArabicDigits(CANONICAL_BOOKS.length)} أمهات كتب
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-[#FAF7F0] dark:bg-[#0F2E26]/85 border border-[#D8D1C0] dark:border-[#243B34]">
            <span className="block text-[10px] font-bold text-[#545149] dark:text-[#B8B3A6]">
              الأحاديث المحفوظة
            </span>
            <span className="text-sm sm:text-base font-bold text-[#059669] dark:text-[#D4AF47]">
              {toArabicDigits(favorites.length)} في المفضلة
            </span>
          </div>
        </section>

        {/* بطاقة البحث والتصفية التقنية */}
        <section className="p-3.5 sm:p-4 rounded-2xl bg-[#FAF7F0] dark:bg-[#0F2E26]/85 border border-[#D8D1C0] dark:border-[#243B34] space-y-3 shadow-xs">
          {/* شريط البحث */}
          <div className="relative">
            <Search className="w-4 h-4 text-[#059669] dark:text-[#D4AF47] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث بالمتن، الراوي، الكتاب، الباب، أو الفوائد الفقهية..."
              className="w-full pl-14 pr-10 py-2.5 bg-[#F6F2E9] dark:bg-[#0C1815] border border-[#D8D1C0] dark:border-[#243B34] rounded-xl text-xs sm:text-sm text-[#0F2E26] dark:text-[#F6F2E9] placeholder-[#41574B]/70 dark:placeholder-[#D8D1C0]/60 focus:outline-none focus:border-[#059669] dark:focus:border-[#C59B27]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 px-2 py-0.5 rounded-lg bg-[#059669]/15 text-[#059669] dark:text-[#D4AF47] text-xs font-bold"
              >
                مسح
              </button>
            )}
          </div>

          {/* تبويبات الكتب السبعة */}
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            <button
              type="button"
              onClick={() => {
                setSelectedBook('all');
                setShowFavoritesOnly(false);
              }}
              className={`min-h-[38px] px-3 py-1.5 rounded-xl whitespace-nowrap text-xs font-bold transition border ${
                selectedBook === 'all' && !showFavoritesOnly
                  ? 'bg-[#059669] text-[#F6F2E9] border-[#C59B27] shadow-xs'
                  : 'bg-[#F6F2E9] dark:bg-[#0C1815] text-[#1C1B18] dark:text-[#B8B3A6] border-[#D8D1C0] dark:border-[#243B34] hover:border-[#C59B27]'
              }`}
            >
              جميع الكتب السبعة
            </button>

            {CANONICAL_BOOKS.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => {
                  setSelectedBook(b.id);
                  setShowFavoritesOnly(false);
                }}
                className={`min-h-[38px] px-3 py-1.5 rounded-xl whitespace-nowrap text-xs font-bold transition border ${
                  selectedBook === b.id && !showFavoritesOnly
                    ? 'bg-[#059669] text-[#F6F2E9] border-[#C59B27] shadow-xs'
                    : 'bg-[#F6F2E9] dark:bg-[#0C1815] text-[#1C1B18] dark:text-[#B8B3A6] border-[#D8D1C0] dark:border-[#243B34] hover:border-[#C59B27]'
                }`}
              >
                {b.nameAr}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setShowFavoritesOnly(!showFavoritesOnly)}
              className={`min-h-[38px] px-3 py-1.5 rounded-xl whitespace-nowrap text-xs font-bold flex items-center gap-1.5 transition border ${
                showFavoritesOnly
                  ? 'bg-[#A82A2A] text-white border-[#C59B27] shadow-xs'
                  : 'bg-[#F6F2E9] dark:bg-[#0C1815] text-[#A82A2A] dark:text-rose-300 border-[#A82A2A]/30'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${showFavoritesOnly ? 'fill-current' : ''}`} />
              <span>المفضلة ({toArabicDigits(favorites.length)})</span>
            </button>
          </div>

          {/* شريط الموضوعات */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar text-[11px] pt-1 border-t border-[#D8D1C0] dark:border-[#243B34]">
            <span className="font-bold text-[#545149] dark:text-[#B8B3A6] shrink-0">
              الموضوع:
            </span>
            {topics.map((top) => (
              <button
                key={top}
                type="button"
                onClick={() => setSelectedTopic(top)}
                className={`px-2.5 py-1 rounded-lg whitespace-nowrap font-bold transition border ${
                  selectedTopic === top
                    ? 'bg-[#0F2E26] dark:bg-[#C59B27] text-[#C59B27] dark:text-[#0F2E26] border-[#C59B27]'
                    : 'bg-[#F6F2E9] dark:bg-[#0C1815] text-[#545149] dark:text-[#B8B3A6] border-[#D8D1C0] dark:border-[#243B34]'
                }`}
              >
                {top === 'all' ? 'الكل' : top}
              </button>
            ))}
          </div>
        </section>

        {/* بطاقة حديث اليوم الشريف (إن توفر نص محمّل) */}
        {hadithOfTheDay && !searchQuery && selectedBook === 'all' && selectedTopic === 'all' && !showFavoritesOnly && (
          <section className="rounded-3xl border-2 border-[#C59B27]/65 bg-gradient-to-br from-[#0F2E26] via-[#0E3124] to-[#0A261C] text-[#F6F2E9] p-4 sm:p-6 shadow-md space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#C59B27]/20 text-[#C59B27] border border-[#C59B27]/55 text-xs font-bold">
                <Scroll className="w-3.5 h-3.5" />
                <span>حديث اليوم الشريف</span>
              </span>
              <span className="text-xs text-[#B8B3A6] font-bold flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-[#C59B27]" />
                <span>{hadithOfTheDay.bookNameAr}</span>
              </span>
            </div>

            <p className="text-base sm:text-lg text-[#F6F2E9] font-arabic-uthmani leading-[2.15] select-text bg-[#10201C]/75 p-4 rounded-2xl border border-[#D8D1C0]">
              « {hadithOfTheDay.matn} »
            </p>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1">
              <div className="flex flex-wrap items-center gap-2 text-[#B8B3A6]">
                <span>
                  الراوي: <strong className="text-[#C59B27]">{hadithOfTheDay.narrator}</strong>
                </span>
                <span>•</span>
                <span className="px-2 py-0.5 rounded-md bg-[#059669]/40 text-[#F6F2E9] font-bold border border-[#D8D1C0]">
                  {hadithOfTheDay.grading}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => copyHadith(hadithOfTheDay)}
                  className="min-h-[34px] px-3 py-1 rounded-xl bg-[#059669] hover:bg-[#047857] text-[#F6F2E9] text-xs font-bold flex items-center gap-1.5 border border-[#C59B27]/55 transition"
                >
                  {copiedId === hadithOfTheDay.id ? (
                    <Check className="w-3.5 h-3.5 text-[#C59B27]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-[#C59B27]" />
                  )}
                  <span>{copiedId === hadithOfTheDay.id ? 'تم النسخ' : 'نسخ الحديث'}</span>
                </button>
              </div>
            </div>
          </section>
        )}

        {/* عداد النتائج ومعلومات المصنف */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#545149] dark:text-[#B8B3A6] px-1">
          <span>عدد الأحاديث المعروضة: {toArabicDigits(filteredHadiths.length)}</span>
          {selectedBook !== 'all' && (
            <span className="text-[#059669] dark:text-[#D4AF47]">
              {CANONICAL_BOOKS.find((b) => b.id === selectedBook)?.authorAr} (
              {CANONICAL_BOOKS.find((b) => b.id === selectedBook)?.deathYear})
            </span>
          )}
        </div>

        {/* قائمة الأحاديث */}
        {filteredHadiths.length === 0 ? (
          <div className="p-8 rounded-2xl bg-[#FAF7F0] dark:bg-[#0F2E26]/80 border border-[#D8D1C0] dark:border-[#243B34] text-center space-y-3">
            <BookOpen className="w-10 h-10 text-[#059669] dark:text-[#D4AF47] mx-auto" />
            <p className="text-sm font-bold text-[#0F2E26] dark:text-[#F6F2E9]">
              حزم الحديث المرخّصة لا تُضمَّن داخل التطبيق
            </p>
            <p className="text-xs leading-relaxed text-[#545149] dark:text-[#B8B3A6] max-w-md mx-auto">
              للاطلاع على المتون المرخّصة (Sanadset 650K وOpen-Hadith-Data)، انتقل إلى قسم «كتب الحديث» في الشاشة الرئيسية واختر الكتاب الذي ترغب في تنزيله بموافقتك الصريحة بعد الاطلاع على حجمه وترخيصه.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-[#059669] text-[#F6F2E9] text-xs font-bold"
            >
              العودة إلى كتب الحديث
            </button>
          </div>
        ) : (
          <div className="space-y-3.5">
            {filteredHadiths.map((h) => {
              const isFav = favorites.includes(h.id);
              const isExpanded = expandedHadithId === h.id;

              return (
                <article
                  key={h.id}
                  className="bg-white dark:bg-[#0F2E26]/85 border-2 border-[#D8D1C0] dark:border-[#243B34] hover:border-[#059669] dark:hover:border-[#D4AF47] rounded-3xl p-4 sm:p-5 shadow-xs space-y-3.5 transition"
                >
                  {/* الشريط العلوي للبطاقة */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-1 rounded-xl bg-[#059669]/12 dark:bg-[#142621] border border-[#D8D1C0] dark:border-[#243B34] text-[#059669] dark:text-[#D4AF47] font-bold">
                        {h.bookNameAr}
                      </span>
                      <span className="text-[#545149] dark:text-[#B8B3A6] text-[11px] font-semibold">
                        {h.chapter}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="px-2.5 py-0.5 rounded-lg text-[10px] font-bold bg-[#059669] text-[#F6F2E9] border border-[#C59B27]/55">
                        {h.grading}
                      </span>

                      <button
                        type="button"
                        onClick={() => handleToggleFavorite(h.id)}
                        className={`p-2 rounded-xl border transition ${
                          isFav
                            ? 'text-[#A82A2A] dark:text-rose-300 bg-[#A82A2A]/10 border-[#A82A2A]/40'
                            : 'text-[#545149] dark:text-[#B8B3A6] bg-[#F6F2E9] dark:bg-[#0C1815] border-[#D8D1C0] dark:border-[#243B34]'
                        }`}
                        title={isFav ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}
                      >
                        <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                      </button>

                      <button
                        type="button"
                        onClick={() => copyHadith(h)}
                        className="p-2 rounded-xl text-[#0F2E26] dark:text-[#F6F2E9] bg-[#F6F2E9] dark:bg-[#0C1815] border border-[#D8D1C0] dark:border-[#243B34] hover:border-[#C59B27] transition"
                        title="نسخ الحديث كاملاً"
                      >
                        {copiedId === h.id ? (
                          <Check className="w-4 h-4 text-[#059669] dark:text-[#D4AF47]" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => shareHadith(h)}
                        className="p-2 rounded-xl text-[#0F2E26] dark:text-[#F6F2E9] bg-[#F6F2E9] dark:bg-[#0C1815] border border-[#D8D1C0] dark:border-[#243B34] hover:border-[#C59B27] transition"
                        title="مشاركة الحديث"
                      >
                        {sharedId === h.id ? (
                          <Check className="w-4 h-4 text-[#059669] dark:text-[#D4AF47]" />
                        ) : (
                          <Share2 className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* متن الحديث الشريف */}
                  <div className="p-4 rounded-2xl bg-[#F6F2E9] dark:bg-[#0C1815] border border-[#D8D1C0] dark:border-[#243B34]">
                    <p className="text-base sm:text-lg text-[#0F2E26] dark:text-[#F6F2E9] font-arabic-uthmani leading-[2.15] select-text">
                      « {h.matn} »
                    </p>
                  </div>

                  {/* الراوي ورقم الحديث وزر فتح الشرح */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#545149] dark:text-[#B8B3A6] pt-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span>
                        الراوي: <strong className="text-[#0F2E26] dark:text-[#D4AF47]">{h.narrator}</strong>
                      </span>
                      {typeof h.hadithNumber === 'number' && (
                        <>
                          <span>•</span>
                          <span>
                            حديث رقم:{' '}
                            <strong className="text-[#0F2E26] dark:text-[#F6F2E9]">
                              {toArabicDigits(h.hadithNumber)}
                            </strong>
                          </span>
                        </>
                      )}
                      <span>•</span>
                      <span className="px-2 py-0.5 rounded-md bg-[#FAF7F0] dark:bg-[#142621] text-[#059669] dark:text-[#D4AF47] font-bold">
                        {h.topic}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setExpandedHadithId(isExpanded ? null : h.id)}
                      className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#FAF7F0] dark:bg-[#142621] border border-[#D8D1C0] dark:border-[#243B34] text-[#059669] dark:text-[#D4AF47] text-xs font-bold flex items-center gap-1.5 transition"
                    >
                      <Info className="w-3.5 h-3.5" />
                      <span>{isExpanded ? 'إخفاء الشرح والفوائد' : 'عرض الشرح ومعاني الكلمات'}</span>
                      {isExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>

                  {/* قسم الشرح والفوائد وغريب الحديث */}
                  {isExpanded && (
                    <div className="p-4 rounded-2xl bg-[#FAF7F0]/75 dark:bg-[#142621]/90 border border-[#D8D1C0] dark:border-[#243B34] space-y-3 text-xs">
                      <div>
                        <span className="font-bold text-[#059669] dark:text-[#D4AF47] block mb-1">
                          المعنى الإجمالي والشرح:
                        </span>
                        <p className="text-[#1C1B18] dark:text-[#F6F2E9] leading-relaxed">
                          {h.explanation}
                        </p>
                      </div>

                      {h.benefits && h.benefits.length > 0 && (
                        <div>
                          <span className="font-bold text-[#059669] dark:text-[#D4AF47] block mb-1">
                            الفوائد والأحكام المستنبطة:
                          </span>
                          <ul className="list-disc list-inside space-y-1 text-[#1C1B18] dark:text-[#B8B3A6]">
                            {h.benefits.map((b, idx) => (
                              <li key={idx} className="leading-relaxed">
                                {b}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {h.vocabulary && h.vocabulary.length > 0 && (
                        <div>
                          <span className="font-bold text-[#059669] dark:text-[#D4AF47] block mb-1.5">
                            غريب المفردات:
                          </span>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {h.vocabulary.map((vocab, vIdx) => (
                              <div
                                key={vIdx}
                                className="bg-white dark:bg-[#0F2E26] border border-[#D8D1C0] dark:border-[#243B34] p-2.5 rounded-xl"
                              >
                                <span className="font-bold text-[#059669] dark:text-[#D4AF47]">
                                  {vocab.word}:{' '}
                                </span>
                                <span className="text-[#1C1B18] dark:text-[#F6F2E9]">
                                  {vocab.meaning}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="text-[11px] text-[#545149] dark:text-[#B8B3A6] pt-2 border-t border-[#D8D1C0] dark:border-[#243B34]">
                        <span className="font-bold text-[#0F2E26] dark:text-[#D4AF47]">
                          التخريج الدقيق:{' '}
                        </span>
                        <span>{h.takhrij}</span>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* تذييل الصفحة */}
      <footer className="mt-auto border-t border-[#D8D1C0] dark:border-[#243B34] bg-[#FAF7F0] dark:bg-[#10201C] px-4 py-3">
        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs text-[#545149] dark:text-[#B8B3A6]">
          <span>جميع النصوص مراجعة ومدققة وفق الأصول المعتمدة في كتب السنة الشريفة</span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] px-5 py-1.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-[#F6F2E9] font-bold transition"
          >
            العودة للرئيسية
          </button>
        </div>
      </footer>
    </div>
  );
};
