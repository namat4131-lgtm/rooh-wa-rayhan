import React, { useState, useMemo } from 'react';
import {
  X,
  Search,
  BookOpen,
  Layers,
  Bookmark as BookmarkIcon,
  ChevronLeft,
  ArrowUpLeft
} from 'lucide-react';
import { Bookmark } from '../types/quran';
import { SURAHS_LIST } from '../data/surahs-list';
import { JUZS_META } from '../data/juzs-meta';
import { PAGES_META } from '../data/pages-meta';
import { normalizeArabic } from '../utils/quranStorage';
import {
  toArabicDigits,
  toWesternDigits,
  stripArabicDiacritics,
  getCleanJuzName,
} from '../utils/arabicNumbers';

interface IndexModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectPage: (pageNumber: number) => void;
  currentPage: number;
  bookmarks: Bookmark[];
  onRemoveBookmark: (pageNumber: number) => void;
}

type TabType = 'surahs' | 'juzs' | 'bookmarks';

export const IndexModal: React.FC<IndexModalProps> = ({
  isOpen,
  onClose,
  onSelectPage,
  currentPage,
  bookmarks,
  onRemoveBookmark,
}) => {
  const [activeTab, setActiveTab] = useState<TabType>('surahs');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // تحليل رقم الصفحة المدخل بالأرقام العربية أو الإنجليزية (1 إلى 604)
  const directPageMeta = useMemo(() => {
    const western = toWesternDigits(searchQuery.trim());
    if (!/^\d+$/.test(western)) return null;
    const pageNum = parseInt(western, 10);
    if (pageNum < 1 || pageNum > 604) return null;
    return PAGES_META[pageNum - 1] || null;
  }, [searchQuery]);

  // تصفية السور حسب اسم السورة أو رقمها أو أي رقم صفحة ضمن نطاق السورة (1-604)
  const filteredSurahs = useMemo(() => {
    const rawTrimmed = searchQuery.trim();
    if (!rawTrimmed) return SURAHS_LIST;
    const queryNorm = normalizeArabic(rawTrimmed);
    const western = toWesternDigits(rawTrimmed);
    const queryNum = /^\d+$/.test(western) ? parseInt(western, 10) : NaN;

    return SURAHS_LIST.filter((s, idx) => {
      if (!Number.isNaN(queryNum)) {
        const nextSurahStart = SURAHS_LIST[idx + 1]?.startPage ?? 605;
        if (s.number === queryNum) return true;
        if (queryNum >= s.startPage && queryNum < nextSurahStart) return true;
        if (directPageMeta && directPageMeta.surahNumber === s.number) return true;
      }
      if (normalizeArabic(s.name).includes(queryNorm)) return true;
      if (normalizeArabic(s.fullName).includes(queryNorm)) return true;
      if (s.englishName.toLowerCase().includes(rawTrimmed.toLowerCase())) return true;
      return false;
    });
  }, [searchQuery, directPageMeta]);

  if (!isOpen) return null;

  return (
    <div
      data-safe-area-managed="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-2 pt-[max(0.75rem,var(--rwr-safe-top,0px))] pb-[max(0.75rem,var(--rwr-safe-bottom,0px))] pl-[max(0.5rem,var(--rwr-safe-left,0px))] pr-[max(0.5rem,var(--rwr-safe-right,0px))] sm:p-4 animate-fade-in"
    >
      <div className="bg-[#FFFDF8] dark:bg-[#142621] border border-[#D8D1C0] dark:border-[#243B34] rounded-3xl w-full max-w-2xl max-h-[calc(100dvh-var(--rwr-safe-top,0px)-var(--rwr-safe-bottom,0px)-1rem)] h-[min(90dvh,calc(100dvh-var(--rwr-safe-top,0px)-var(--rwr-safe-bottom,0px)-1rem))] flex flex-col shadow-2xl overflow-hidden text-[#1C1B18] dark:text-[#F6F2E9]">
        
        {/* ترويسة نافذة الفهرس */}
        <div className="p-4 border-b border-[#D8D1C0] dark:border-[#243B34] flex items-center justify-between bg-[#FAF7F0] dark:bg-[#10201C]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#059669] flex items-center justify-center text-white font-bold shadow-xs">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-[#0F2E26] dark:text-[#F6F2E9] font-surah-title">
                فهرس مصحف المدينة المنورة
              </h3>
              <p className="text-[11px] text-[#545149] dark:text-[#B8B3A6]">
                طبعة مجمع الملك فهد (٦٠٤ صفحة)
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-[#545149] dark:text-[#B8B3A6] hover:text-[#0F2E26] dark:hover:text-[#F6F2E9] hover:bg-[#F6F2E9] dark:hover:bg-[#1B332C] transition"
            aria-label="إغلاق الفهرس"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* ألسنة التبويب الثلاثة (السور، الأجزاء، العلامات) */}
        <div className="flex border-b border-[#D8D1C0] dark:border-[#243B34] bg-[#F6F2E9] dark:bg-[#0C1815] px-2 pt-2 gap-1 text-xs sm:text-sm">
          <button
            onClick={() => setActiveTab('surahs')}
            className={`flex-1 py-2.5 px-3 rounded-t-xl font-bold transition flex items-center justify-center gap-1.5 ${
              activeTab === 'surahs'
                ? 'bg-[#FFFDF8] dark:bg-[#142621] text-[#0F2E26] dark:text-[#D4AF47] border-t border-x border-[#D8D1C0] dark:border-[#243B34]'
                : 'text-[#545149] dark:text-[#B8B3A6] hover:text-[#0F2E26] dark:hover:text-[#F6F2E9]'
            }`}
          >
            <BookOpen className="w-4 h-4 text-[#0D9488] dark:text-[#14B8A6]" />
            <span>فهرس السور (١١٤)</span>
          </button>

          <button
            onClick={() => setActiveTab('juzs')}
            className={`flex-1 py-2.5 px-3 rounded-t-xl font-bold transition flex items-center justify-center gap-1.5 ${
              activeTab === 'juzs'
                ? 'bg-[#FFFDF8] dark:bg-[#142621] text-[#0F2E26] dark:text-[#D4AF47] border-t border-x border-[#D8D1C0] dark:border-[#243B34]'
                : 'text-[#545149] dark:text-[#B8B3A6] hover:text-[#0F2E26] dark:hover:text-[#F6F2E9]'
            }`}
          >
            <Layers className="w-4 h-4 text-[#0D9488] dark:text-[#14B8A6]" />
            <span>الأجزاء (٣٠)</span>
          </button>

          <button
            onClick={() => setActiveTab('bookmarks')}
            className={`flex-1 py-2.5 px-3 rounded-t-xl font-bold transition flex items-center justify-center gap-1.5 ${
              activeTab === 'bookmarks'
                ? 'bg-[#FFFDF8] dark:bg-[#142621] text-[#0F2E26] dark:text-[#D4AF47] border-t border-x border-[#D8D1C0] dark:border-[#243B34]'
                : 'text-[#545149] dark:text-[#B8B3A6] hover:text-[#0F2E26] dark:hover:text-[#F6F2E9]'
            }`}
          >
            <BookmarkIcon className="w-4 h-4 text-[#C59B27] dark:text-[#D4AF47]" />
            <span>العلامات ({bookmarks.length})</span>
          </button>
        </div>

        {/* 1. تبويب السور مع شريط البحث الموحّد (اسم السورة + رقم أي صفحة 1-604) */}
        {activeTab === 'surahs' && (
          <div className="flex-1 flex flex-col p-3 overflow-hidden">
            {/* شريط البحث */}
            <div className="relative mb-2.5">
              <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-[#0D9488] dark:text-[#14B8A6]">
                <Search className="w-4 h-4" />
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && directPageMeta) {
                    onSelectPage(directPageMeta.page);
                    setSearchQuery('');
                    onClose();
                  }
                }}
                placeholder="ابحث باسم السورة (مثل: الكهف، البقرة) أو رقم الصفحة (1 - 604)..."
                className="w-full pl-9 pr-9 py-2.5 bg-[#FAF7F0] dark:bg-[#10201C] border border-[#D8D1C0] dark:border-[#243B34] rounded-xl text-[#1C1B18] dark:text-[#F6F2E9] placeholder-[#545149]/70 dark:placeholder-[#B8B3A6]/60 text-xs sm:text-sm focus:outline-none focus:border-[#059669] transition"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute inset-y-0 left-0 pl-3 flex items-center text-[#545149] dark:text-[#B8B3A6] hover:text-[#0F2E26] dark:hover:text-[#F6F2E9]"
                  aria-label="مسح البحث"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* بطاقة الانتقال المباشر إلى الصفحة عند إدخال رقم صفحة صحيح (1 - 604) */}
            {directPageMeta && (
              <button
                type="button"
                onClick={() => {
                  onSelectPage(directPageMeta.page);
                  setSearchQuery('');
                  onClose();
                }}
                className="w-full mb-2.5 p-3 rounded-xl bg-[#059669] hover:bg-[#047857] text-white border border-[#C59B27]/60 flex items-center justify-between gap-2 text-right shadow-xs transition active:scale-[0.99] shrink-0"
              >
                <div className="min-w-0">
                  <div className="font-bold text-sm sm:text-base font-surah-title truncate">
                    الانتقال إلى صفحة {toArabicDigits(directPageMeta.page)} — سورة{' '}
                    {stripArabicDiacritics(directPageMeta.surahName)}
                  </div>
                  <div className="text-[11px] text-emerald-100 mt-0.5">
                    {getCleanJuzName(directPageMeta.juz)} · اضغط للفتح مباشرة
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-white/15 text-xs font-bold inline-flex items-center gap-1 shrink-0">
                  <span>فتح</span>
                  <ArrowUpLeft className="w-3.5 h-3.5" />
                </span>
              </button>
            )}

            {/* قائمة السور */}
            <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
              {filteredSurahs.length === 0 && !directPageMeta ? (
                <div className="text-center py-12 text-xs text-[#545149] dark:text-[#B8B3A6]">
                  لم يتم العثور على سورة أو صفحة مطابقة لـ «{searchQuery}»
                </div>
              ) : (
                filteredSurahs.map((surah) => {
                  const isCurrent =
                    currentPage >= surah.startPage &&
                    (SURAHS_LIST[surah.number]
                      ? currentPage < SURAHS_LIST[surah.number].startPage
                      : currentPage <= 604);

                  return (
                    <button
                      key={surah.number}
                      onClick={() => {
                        onSelectPage(surah.startPage);
                        onClose();
                      }}
                      className={`w-full p-2.5 rounded-xl border transition flex items-center justify-between text-right group ${
                        isCurrent
                          ? 'bg-[#FAF7F0] dark:bg-[#1B332C] border-[#C59B27] dark:border-[#D4AF47] text-[#0F2E26] dark:text-[#F6F2E9] shadow-xs'
                          : 'bg-[#FFFDF8] dark:bg-[#10201C] border-[#D8D1C0] dark:border-[#243B34] hover:border-[#059669]/55 hover:bg-[#FAF7F0] dark:hover:bg-[#1B332C] text-[#1C1B18] dark:text-[#F6F2E9]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-[#FAF7F0] dark:bg-[#142621] border border-[#D8D1C0] dark:border-[#243B34] flex items-center justify-center font-bold text-xs text-[#C59B27] dark:text-[#D4AF47] font-mono">
                          {toArabicDigits(surah.number)}
                        </div>
                        <div>
                          <div className="font-bold text-sm sm:text-base font-surah-title text-[#0F2E26] dark:text-[#F6F2E9] group-hover:text-[#059669] dark:group-hover:text-[#D4AF47] transition">
                            سورة {surah.name}
                          </div>
                          <div className="text-[11px] text-[#545149] dark:text-[#B8B3A6] flex items-center gap-1.5 mt-0.5">
                            <span>{surah.revelationType}</span>
                            <span aria-hidden="true">·</span>
                            <span>{toArabicDigits(surah.numberOfAyahs)} آية</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="px-3 py-1 rounded-lg bg-[#FAF7F0] dark:bg-[#142621] text-[#059669] dark:text-[#D4AF47] font-bold text-xs sm:text-sm border border-[#D8D1C0] dark:border-[#243B34]">
                          ص {toArabicDigits(surah.startPage)}
                        </span>
                        <ChevronLeft className="w-4 h-4 text-[#0D9488] dark:text-[#14B8A6] transition" />
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* 2. تبويب الأجزاء الثلاثون */}
        {activeTab === 'juzs' && (
          <div className="flex-1 p-3 overflow-y-auto space-y-2">
            {JUZS_META.map((juz) => {
              const isCurrent = currentPage >= juz.startPage && (JUZS_META[juz.juzNumber] ? currentPage < JUZS_META[juz.juzNumber].startPage : true);

              return (
                <button
                  key={juz.juzNumber}
                  onClick={() => {
                    onSelectPage(juz.startPage);
                    onClose();
                  }}
                  className={`w-full p-3 rounded-xl border transition flex items-center justify-between text-right group ${
                    isCurrent
                      ? 'bg-[#FAF7F0] dark:bg-[#1B332C] border-[#C59B27] dark:border-[#D4AF47] text-[#0F2E26] dark:text-[#F6F2E9] shadow-xs'
                      : 'bg-[#FFFDF8] dark:bg-[#10201C] border-[#D8D1C0] dark:border-[#243B34] hover:border-[#059669]/55 hover:bg-[#FAF7F0] dark:hover:bg-[#1B332C] text-[#1C1B18] dark:text-[#F6F2E9]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[#FAF7F0] dark:bg-[#142621] border border-[#C59B27]/50 dark:border-[#D4AF47]/40 flex items-center justify-center font-bold text-xs text-[#C59B27] dark:text-[#D4AF47] font-mono">
                      {toArabicDigits(juz.juzNumber)}
                    </div>
                    <div>
                      <div className="font-bold text-sm sm:text-base text-[#0F2E26] dark:text-[#F6F2E9] group-hover:text-[#059669] dark:group-hover:text-[#D4AF47]">
                        {juz.name}
                      </div>
                      <div className="text-[11px] text-[#545149] dark:text-[#B8B3A6] mt-0.5">
                        بداية من: سورة {juz.surahName} (الآية {toArabicDigits(juz.firstAyah)})
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1 rounded-lg bg-[#FAF7F0] dark:bg-[#142621] text-[#059669] dark:text-[#D4AF47] font-bold text-xs sm:text-sm border border-[#D8D1C0] dark:border-[#243B34]">
                      صفحة {toArabicDigits(juz.startPage)}
                    </span>
                    <ChevronLeft className="w-4 h-4 text-[#0D9488] dark:text-[#14B8A6] transition" />
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* 3. تبويب العلامات المرجعية */}
        {activeTab === 'bookmarks' && (
          <div className="flex-1 p-3 overflow-y-auto space-y-2">
            {bookmarks.length === 0 ? (
              <div className="text-center py-16 text-[#545149] dark:text-[#B8B3A6]">
                <BookmarkIcon className="w-12 h-12 text-[#C59B27]/60 mx-auto mb-3" />
                <h4 className="font-bold text-[#0F2E26] dark:text-[#F6F2E9]">لا توجد صفحات محفوظة</h4>
                <p className="text-xs text-[#545149] dark:text-[#B8B3A6] mt-1">
                  اضغط على زر العلامة المرجعية في أعلى أي صفحة لحفظها هنا والعودة إليها لاحقاً
                </p>
              </div>
            ) : (
              bookmarks.map((b) => (
                <div
                  key={b.pageNumber}
                  className="w-full p-3 rounded-xl border border-[#D8D1C0] dark:border-[#243B34] bg-[#FAF7F0] dark:bg-[#10201C] flex items-center justify-between text-right"
                >
                  <div
                    onClick={() => {
                      onSelectPage(b.pageNumber);
                      onClose();
                    }}
                    className="flex-1 cursor-pointer"
                  >
                    <div className="font-bold text-[#0F2E26] dark:text-[#D4AF47] font-surah-title text-base">
                      صفحة {toArabicDigits(b.pageNumber)} - سورة {b.surahName}
                    </div>
                    <div className="text-xs text-[#545149] dark:text-[#B8B3A6] mt-0.5">
                      الجزء {toArabicDigits(b.juzNumber)} · {new Date(b.timestamp).toLocaleDateString('ar-EG')}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        onSelectPage(b.pageNumber);
                        onClose();
                      }}
                      className="px-3 py-1.5 bg-[#059669] hover:bg-[#047857] text-white rounded-xl text-xs font-bold transition"
                    >
                      فتح الصفحة
                    </button>
                    <button
                      onClick={() => onRemoveBookmark(b.pageNumber)}
                      className="p-1.5 text-[#545149] dark:text-[#B8B3A6] hover:text-red-600 dark:hover:text-red-400 transition"
                      title="حذف العلامة"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* تذييل النافذة */}
        <div className="p-3 pb-[max(0.75rem,calc(var(--rwr-safe-bottom,0px)+0.5rem))] border-t border-[#D8D1C0] dark:border-[#243B34] flex items-center justify-between bg-[#FAF7F0] dark:bg-[#10201C] text-xs text-[#545149] dark:text-[#B8B3A6]">
          <span>الصفحة الحالية المفتوحة: {toArabicDigits(currentPage)}</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-[#FFFDF8] dark:bg-[#142621] hover:bg-[#F6F2E9] dark:hover:bg-[#1B332C] text-[#0F2E26] dark:text-[#F6F2E9] border border-[#D8D1C0] dark:border-[#243B34] rounded-xl text-xs font-bold transition"
          >
            إغلاق
          </button>
        </div>

      </div>
    </div>
  );
};
