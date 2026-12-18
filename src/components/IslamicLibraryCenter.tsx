/**
 * مركز المكتبة الإسلامية (IslamicLibraryCenter)
 * واجهة القراءة والتدبر المتكاملة للمتون والكتب الإسلامية المعتمدة
 * تدعم:
 * 1. التفسير الميسر، الأحاديث التأسيسية، غريب القرآن، الأذكار اليومية، والسيرة النبوية
 * 2. تكبير وتصغير حجم الخط (0.85x إلى 1.40x) مع الحفظ التلقائي
 * 3. حفظ واستعادة موضع القراءة الأخير في كل كتاب
 * 4. تمييز المفضلة والعلامات المرجعية
 * 5. نسخ ومشاركة النصوص مع عزو المصدر بدقة
 */

import React, { useState, useEffect } from 'react';
import {
  X,
  BookOpen,
  Scroll,
  Compass,
  Heart,
  Layers,
  Bookmark,
  Share2,
  Copy,
  Check,
  ChevronRight,
  ChevronLeft,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  ArrowRight
} from 'lucide-react';
import { LibraryTab, BookProgress } from '../types/library';
import { RuhCardEmblem } from './RuhCardEmblem';
import { CANONICAL_BOOKS, CANONICAL_HADITHS, CanonicalHadith } from '../data/canonicalHadiths';
import { QURAN_LEXICON_DATABASE, QuranWordEntry } from '../utils/quranLexicon';
import { AZKAR_DATA } from '../data/azkar';
import { SEERAH_DATA } from '../data/seerah';
import { SeerahChapter } from '../types/quran';
import {
  getLibraryFontScale,
  setLibraryFontScale,
  getBookProgress,
  saveBookProgress,
  getLibraryFavorites,
  toggleLibraryFavorite,
  isLibraryItemFavorite,
  addLibraryBookmark,
  getLibraryBookmarks
} from '../repositories/libraryRepository';

interface IslamicLibraryCenterProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: LibraryTab;
  onNavigateToMushafPage?: (page: number) => void;
}

export const IslamicLibraryCenter: React.FC<IslamicLibraryCenterProps> = ({
  isOpen,
  onClose,
  initialTab = 'hadith',
  onNavigateToMushafPage
}) => {
  const [activeTab, setActiveTab] = useState<LibraryTab>(initialTab);
  const [fontScale, setFontScale] = useState<number>(1.0);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // حالة مختارات الأحاديث
  const [selectedBookFilter, setSelectedBookFilter] = useState<string>('all');
  const [activeHadithIndex, setActiveHadithIndex] = useState<number>(0);

  // حالة معجم الغريب
  const [lexiconSearch, setLexiconSearch] = useState<string>('');
  const [selectedLexiconWord, setSelectedLexiconWord] = useState<QuranWordEntry | null>(null);

  // حالة الأذكار
  const [selectedAzkarCategory, setSelectedAzkarCategory] = useState<string>('morning');
  const [azkarCounters, setAzkarCounters] = useState<Record<string, number>>({});

  // حالة السيرة
  const [activeSeerahChapterId, setActiveSeerahChapterId] = useState<string>('s1');

  // تحميل التفضيلات وآخر تقدم عند الفتح
  useEffect(() => {
    if (isOpen) {
      setFontScale(getLibraryFontScale());

      // استعادة موضع القراءة لتبويب السيرة
      const seerahProg = getBookProgress('seerah');
      if (seerahProg?.sectionId) {
        setActiveSeerahChapterId(seerahProg.sectionId);
      }

      // استعادة موضع القراءة للحديث
      const hadithProg = getBookProgress('canonical_hadiths');
      if (hadithProg?.pageNumber !== undefined && hadithProg.pageNumber >= 0 && hadithProg.pageNumber < CANONICAL_HADITHS.length) {
        setActiveHadithIndex(hadithProg.pageNumber);
      }
    }
  }, [isOpen]);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  if (!isOpen) return null;

  const handleFontChange = (delta: number) => {
    const newScale = Math.max(0.85, Math.min(1.4, Math.round((fontScale + delta) * 100) / 100));
    setFontScale(newScale);
    setLibraryFontScale(newScale);
  };

  const handleResetFont = () => {
    setFontScale(1.0);
    setLibraryFontScale(1.0);
  };

  const handleCopyText = (text: string, attribution: string, id: string) => {
    const fullText = `${text}\n\n[المصدر: ${attribution} • عبر تطبيق روح وريحان]`;
    navigator.clipboard?.writeText(fullText);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const tabs: { id: LibraryTab; label: string; icon: React.ReactNode }[] = [
    { id: 'hadith', label: 'السنة النبوية', icon: <Compass className="w-4 h-4 ml-1.5" /> },
    { id: 'lexicon', label: 'غريب القرآن', icon: <Layers className="w-4 h-4 ml-1.5" /> },
    { id: 'azkar', label: 'الأذكار اليومية', icon: <Heart className="w-4 h-4 ml-1.5" /> },
    { id: 'seerah', label: 'السيرة النبوية', icon: <BookOpen className="w-4 h-4 ml-1.5" /> }
  ];

  // تصفية الأحاديث
  const filteredHadiths = selectedBookFilter === 'all'
    ? CANONICAL_HADITHS
    : CANONICAL_HADITHS.filter((h) => h.bookId === selectedBookFilter);
  const currentHadith = filteredHadiths[activeHadithIndex] || filteredHadiths[0];

  // تصفية معجم الغريب
  const filteredLexicon: QuranWordEntry[] = Object.values(QURAN_LEXICON_DATABASE).filter((item: QuranWordEntry) => {
    if (!lexiconSearch.trim()) return true;
    const q = lexiconSearch.trim();
    return item.word.includes(q) || item.cleanWord.includes(q) || item.root.includes(q) || item.meaning.includes(q);
  });

  // تصفية الأذكار
  const filteredAzkar = AZKAR_DATA.filter((item) => item.category === selectedAzkarCategory);

  // السيرة
  const currentSeerahChapter = SEERAH_DATA.find((c) => c.id === activeSeerahChapterId) || SEERAH_DATA[0];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#142621] text-[#F6F2E9] overflow-y-auto overflow-x-hidden flex flex-col animate-fade-in"
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label="مركز المكتبة الإسلامية"
    >
      {/* شريط رأس المكتبة الثابت */}
      <header className="sticky top-0 z-30 px-3 sm:px-6 py-3 border-b border-[#D8D1C0] bg-[#051C14]/95 backdrop-blur-md shadow-md">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-[#F6F2E9] text-xs font-bold flex items-center gap-1.5 border border-[#C59B27]/55 transition shrink-0"
              title="العودة للرئيسية"
              aria-label="العودة للرئيسية"
            >
              <ArrowRight className="w-4 h-4 text-[#C59B27]" />
              <span>العودة</span>
            </button>

            <RuhCardEmblem variant="library-center" size="sm" />

            <div className="min-w-0 flex-1">
              <h2 className="text-sm sm:text-base font-bold text-[#F6F2E9] truncate">
                مركز المكتبة الإسلامية
              </h2>
              <p className="text-[11px] text-[#B8B3A6] truncate">
                قراءات المتون والكتب الإسلامية المعتمدة
              </p>
            </div>
          </div>

          {/* أدوات حجم الخط وزر الإغلاق */}
          <div className="flex items-center gap-1.5 shrink-0">
            <div className="flex items-center bg-[#0F2E26] border border-[#D8D1C0] rounded-xl p-0.5">
              <button
                type="button"
                onClick={() => handleFontChange(0.05)}
                disabled={fontScale >= 1.4}
                className="p-1.5 text-[#B8B3A6] hover:text-[#F6F2E9] disabled:opacity-30 rounded-lg hover:bg-[#059669]/30 transition-colors"
                title="تكبير الخط"
                aria-label="تكبير الخط"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleResetFont}
                className="px-1.5 text-[11px] font-bold text-[#C59B27] hover:text-[#F6F2E9] transition-colors"
                title="إعادة ضبط حجم الخط"
              >
                {Math.round(fontScale * 100)}%
              </button>
              <button
                type="button"
                onClick={() => handleFontChange(-0.05)}
                disabled={fontScale <= 0.85}
                className="p-1.5 text-[#B8B3A6] hover:text-[#F6F2E9] disabled:opacity-30 rounded-lg hover:bg-[#059669]/30 transition-colors"
                title="تصغير الخط"
                aria-label="تصغير الخط"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 text-[#B8B3A6] hover:text-red-300 bg-white/10 hover:bg-[#A82A2A]/25 rounded-xl transition-colors flex items-center justify-center"
              aria-label="إغلاق النافذة"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* محتوى الصفحة الكاملة */}
      <main
        className="flex-1 max-w-4xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-4"
        style={{ fontSize: `${fontScale * 100}%` }}
      >
        {/* تبويبات أقسام المكتبة */}
        <div className="flex items-center gap-1.5 p-2 rounded-2xl bg-[#0F2E26] border border-[#D8D1C0] overflow-x-auto no-scrollbar">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-all min-h-[40px] ${
                  active
                    ? 'bg-[#059669] text-white shadow-sm border border-[#C59B27]/55'
                    : 'bg-[#142621] text-[#B8B3A6] hover:bg-[#0F2E26] border border-[#4F936C]/20'
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            );
          })}
        </div>

        <div>
          {/* 1. تبويب السنة النبوية */}
          {activeTab === 'hadith' && !currentHadith && (
            <div className="bg-[#142621] border border-[#4F936C]/40 rounded-2xl p-6 sm:p-8 text-center space-y-3 shadow-lg">
              <Compass className="w-10 h-10 text-[#C59B27] mx-auto" />
              <h3 className="text-base font-bold text-[#F6F2E9]">
                حزم متون الحديث المرخّصة تُنزَّل عند الطلب فقط
              </h3>
              <p className="text-xs sm:text-sm text-[#B8B3A6] leading-relaxed max-w-lg mx-auto">
                لا تُضمَّن نصوص الحديث داخل حزمة التطبيق. لفتح الكتب الثمانية المرخّصة (Sanadset 650K وOpen-Hadith-Data) وتنزيل أي كتاب بموافقتك الصريحة مع التحقق من SHA-256، عد إلى الشاشة الرئيسية وافتح قسم «كتب الحديث».
              </p>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 bg-[#059669] hover:bg-[#047857] text-[#F6F2E9] rounded-xl text-xs font-bold transition-colors"
              >
                العودة إلى كتب الحديث
              </button>
            </div>
          )}
          {activeTab === 'hadith' && currentHadith && (
            <div className="space-y-4">
              {/* شريط اختيار الكتاب */}
              <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b border-[#4F936C]/20">
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
                  <button
                    onClick={() => {
                      setSelectedBookFilter('all');
                      setActiveHadithIndex(0);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                      selectedBookFilter === 'all'
                        ? 'bg-[#C59B27] text-[#0F2E26] font-bold'
                        : 'bg-[#142621] text-[#B8B3A6] border border-[#4F936C]/30'
                    }`}
                  >
                    الكل ({CANONICAL_HADITHS.length})
                  </button>
                  {CANONICAL_BOOKS.map((b) => (
                    <button
                      key={b.id}
                      onClick={() => {
                        setSelectedBookFilter(b.id);
                        setActiveHadithIndex(0);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap ${
                        selectedBookFilter === b.id
                          ? 'bg-[#C59B27] text-[#0F2E26] font-bold'
                          : 'bg-[#142621] text-[#B8B3A6] border border-[#4F936C]/30'
                      }`}
                    >
                      {b.nameAr}
                    </button>
                  ))}
                </div>

                <div className="text-xs text-[#C59B27]">
                  الحديث {activeHadithIndex + 1} من {filteredHadiths.length}
                </div>
              </div>

              {/* بطاقة الحديث النشط */}
              <div className="bg-[#142621] border border-[#4F936C]/40 rounded-2xl p-4 sm:p-5 space-y-4 shadow-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-[#C59B27]">{currentHadith.bookNameAr}</span>
                    <h3 className="text-sm font-semibold text-[#F6F2E9]">{currentHadith.chapter}</h3>
                  </div>
                  <span className="text-xs px-2.5 py-1 rounded-full bg-[#059669]/40 text-[#F6F2E9] border border-[#4F936C]/40">
                    {currentHadith.grading}
                  </span>
                </div>

                {/* نص الحديث الشريف */}
                <div className="p-4 bg-[#0F2E26]/60 rounded-xl border border-[#4F936C]/30">
                  <p className="text-sm font-bold text-[#C59B27] mb-2">{currentHadith.narrator}:</p>
                  <p className="text-base sm:text-lg font-arabic font-bold text-[#F6F2E9] leading-loose">
                    {currentHadith.matn}
                  </p>
                </div>

                {/* التخريج */}
                <div className="text-xs text-[#B8B3A6] bg-[#142621] p-2.5 rounded-lg border border-[#4F936C]/20">
                  <span className="font-bold text-[#C59B27]">التخريج والمصدر: </span>
                  {currentHadith.takhrij}
                </div>

                {/* الشرح والبيان */}
                <div className="space-y-1.5">
                  <h4 className="text-xs font-bold text-[#C59B27]">الشرح والمعنى الإجمالي:</h4>
                  <p className="text-xs sm:text-sm text-[#F6F2E9] leading-relaxed">
                    {currentHadith.explanation}
                  </p>
                </div>

                {/* الفوائد المستنبطة */}
                {currentHadith.benefits && currentHadith.benefits.length > 0 && (
                  <div className="space-y-1.5">
                    <h4 className="text-xs font-bold text-[#C59B27]">من فوائد الحديث:</h4>
                    <ul className="space-y-1 text-xs text-[#B8B3A6]">
                      {currentHadith.benefits.map((benefit, i) => (
                        <li key={i} className="flex items-start">
                          <span className="text-[#C59B27] ml-1.5">•</span>
                          <span>{benefit}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* أزرار الإجراءات والملاحة بين الأحاديث */}
                <div className="pt-3 border-t border-[#4F936C]/20 flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center space-x-1.5 space-x-reverse">
                    <button
                      onClick={() =>
                        handleCopyText(
                          `${currentHadith.matn}\n\nتخريج: ${currentHadith.takhrij}\nشرح: ${currentHadith.explanation}`,
                          currentHadith.bookNameAr,
                          currentHadith.id
                        )
                      }
                      className="px-3 py-1.5 bg-[#0F2E26] hover:bg-[#059669] text-[#F6F2E9] rounded-lg text-xs font-semibold flex items-center transition-colors min-h-[36px]"
                    >
                      {copiedId === currentHadith.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 ml-1 text-emerald-400" />
                          تم النسخ
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 ml-1" />
                          نسخ مع العزو
                        </>
                      )}
                    </button>

                    <button
                      onClick={() => {
                        toggleLibraryFavorite({
                          domain: 'hadith',
                          compoundId: `hadith:${currentHadith.bookId}:${currentHadith.hadithNumber}`,
                          title: `${currentHadith.bookNameAr} • ${currentHadith.hadithNumber}`,
                          excerpt: currentHadith.matn.slice(0, 80)
                        });
                        // حفظ تقدم القراءة
                        saveBookProgress({
                          bookId: 'canonical_hadiths',
                          sectionId: currentHadith.id,
                          pageNumber: activeHadithIndex,
                          lastReadTimestamp: Date.now()
                        });
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center transition-colors min-h-[36px] ${
                        isLibraryItemFavorite(`hadith:${currentHadith.bookId}:${currentHadith.hadithNumber}`)
                          ? 'bg-rose-900/60 text-rose-200 border border-rose-500/50'
                          : 'bg-[#0F2E26] text-[#B8B3A6] hover:bg-[#059669]'
                      }`}
                    >
                      <Heart className="w-3.5 h-3.5 ml-1" />
                      المفضلة
                    </button>
                  </div>

                  <div className="flex items-center space-x-1 space-x-reverse">
                    <button
                      onClick={() => {
                        const newIdx = Math.max(0, activeHadithIndex - 1);
                        setActiveHadithIndex(newIdx);
                        saveBookProgress({
                          bookId: 'canonical_hadiths',
                          sectionId: filteredHadiths[newIdx].id,
                          pageNumber: newIdx,
                          lastReadTimestamp: Date.now()
                        });
                      }}
                      disabled={activeHadithIndex <= 0}
                      className="p-2 bg-[#0F2E26] hover:bg-[#059669] disabled:opacity-30 rounded-lg text-[#F6F2E9] transition-colors min-h-[40px] min-w-[40px] flex items-center justify-center"
                      title="الحديث السابق"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => {
                        const newIdx = Math.min(filteredHadiths.length - 1, activeHadithIndex + 1);
                        setActiveHadithIndex(newIdx);
                        saveBookProgress({
                          bookId: 'canonical_hadiths',
                          sectionId: filteredHadiths[newIdx].id,
                          pageNumber: newIdx,
                          lastReadTimestamp: Date.now()
                        });
                      }}
                      disabled={activeHadithIndex >= filteredHadiths.length - 1}
                      className="p-2 bg-[#0F2E26] hover:bg-[#059669] disabled:opacity-30 rounded-lg text-[#F6F2E9] transition-colors min-h-[40px] min-w-[40px] flex items-center justify-center"
                      title="الحديث التالي"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 2. تبويب غريب القرآن ومعجم المفردات */}
          {activeTab === 'lexicon' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-[#4F936C]/20">
                <div>
                  <h3 className="text-sm font-bold text-[#F6F2E9]">معجم مفردات وغريب القرآن</h3>
                  <p className="text-xs text-[#B8B3A6]">المفردات اللغوية في القرآن الكريم مأخوذة من معجم الراغب الأصفهاني</p>
                </div>
                <input
                  type="text"
                  value={lexiconSearch}
                  onChange={(e) => setLexiconSearch(e.target.value)}
                  placeholder="ابحث عن كلمة أو جذر..."
                  className="px-3 py-1.5 bg-[#142621] border border-[#4F936C]/40 rounded-lg text-xs text-[#F6F2E9] placeholder-[#D1C7AC]/50 focus:outline-none focus:ring-1 focus:ring-[#C59B27]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {filteredLexicon.map((entry) => (
                  <div
                    key={entry.word}
                    className="p-3.5 bg-[#142621] border border-[#4F936C]/30 hover:border-[#C59B27]/55 rounded-xl space-y-2 transition-all"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-base font-arabic font-bold text-[#C59B27]">{entry.word}</span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#059669]/40 text-[#F6F2E9]">
                        الجذر: {entry.root}
                      </span>
                    </div>
                    <p className="text-xs text-[#F6F2E9] leading-relaxed">
                      <strong className="text-[#B8B3A6]">المعنى: </strong>
                      {entry.meaning}
                    </p>
                    {entry.explanation && (
                      <p className="text-[11px] text-[#B8B3A6]/90 italic">
                        {entry.explanation}
                      </p>
                    )}
                    <div className="pt-2 border-t border-[#4F936C]/20 flex items-center justify-between text-[11px]">
                      <span className="text-[#B8B3A6]/70">{entry.partOfSpeech}</span>
                      <button
                        onClick={() =>
                          handleCopyText(
                            `المفردة: ${entry.word}\nالجذر: ${entry.root}\nالمعنى: ${entry.meaning}\nالشرح: ${entry.explanation || ''}`,
                            'معجم مفردات القرآن للراغب الأصفهاني',
                            entry.word
                          )
                        }
                        className="text-[#C59B27] hover:underline flex items-center"
                      >
                        {copiedId === entry.word ? <Check className="w-3 h-3 ml-1" /> : <Copy className="w-3 h-3 ml-1" />}
                        نسخ
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 3. تبويب الأذكار والأدعية */}
          {activeTab === 'azkar' && (
            <div className="space-y-4">
              {/* تصنيفات الأذكار الخمسة */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-2 border-b border-[#4F936C]/20">
                {[
                  { id: 'morning', label: 'أذكار الصباح' },
                  { id: 'evening', label: 'أذكار المساء' },
                  { id: 'sleep', label: 'أذكار النوم' },
                  { id: 'wake', label: 'أذكار الاستيقاظ' },
                  { id: 'after_prayer', label: 'أذكار بعد الصلاة' }
                ].map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setSelectedAzkarCategory(c.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap ${
                      selectedAzkarCategory === c.id
                        ? 'bg-[#059669] text-white border border-[#C59B27]/55'
                        : 'bg-[#142621] text-[#B8B3A6] border border-[#4F936C]/20'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>

              {/* بطاقات نصوص الأذكار */}
              <div className="space-y-3">
                {filteredAzkar.map((zikr) => {
                  const currentCount = azkarCounters[zikr.id] || 0;
                  const isCompleted = currentCount >= zikr.count;

                  return (
                    <div
                      key={zikr.id}
                      className={`p-4 rounded-xl border transition-all ${
                        isCompleted
                          ? 'bg-[#059669]/20 border-[#059669]/45'
                          : 'bg-[#142621] border-[#4F936C]/30'
                      }`}
                    >
                      <p className="text-base font-arabic font-bold text-[#F6F2E9] leading-loose mb-2">
                        {zikr.text}
                      </p>

                      {zikr.fadl && (
                        <div className="text-xs text-[#C59B27] bg-[#0F2E26]/50 p-2 rounded-lg mb-3">
                          <span className="font-bold">الفضل: </span>
                          {zikr.fadl}
                        </div>
                      )}

                      <div className="flex items-center justify-between pt-2 border-t border-[#4F936C]/20">
                        <div className="flex items-center space-x-2 space-x-reverse">
                          <button
                            onClick={() => {
                              const newCount = (azkarCounters[zikr.id] || 0) + 1;
                              setAzkarCounters({ ...azkarCounters, [zikr.id]: newCount });
                            }}
                            disabled={isCompleted}
                            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all min-h-[40px] ${
                              isCompleted
                                ? 'bg-[#059669] text-white'
                                : 'bg-[#C59B27] hover:bg-[#C59B27]/90 text-[#0F2E26]'
                            }`}
                          >
                            {isCompleted ? 'اكتمل الذكر ✓' : `تكرار (${currentCount}/${zikr.count})`}
                          </button>

                          {currentCount > 0 && (
                            <button
                              onClick={() => {
                                setAzkarCounters({ ...azkarCounters, [zikr.id]: 0 });
                              }}
                              className="p-2 text-[#B8B3A6] hover:text-[#F6F2E9] rounded-lg"
                              title="إعادة التصفير"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        <button
                          onClick={() => handleCopyText(zikr.text, 'حصن المسلم', zikr.id)}
                          className="text-xs text-[#B8B3A6] hover:text-[#F6F2E9] flex items-center"
                        >
                          {copiedId === zikr.id ? (
                            <span className="text-emerald-400">تم النسخ</span>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5 ml-1" />
                              نسخ
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 4. تبويب السيرة النبوية */}
          {activeTab === 'seerah' && (
            <div className="space-y-5">
              {/* شريط اختيار المحطة التاريخية بدون بتر للعناوين */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-2 border-b border-[#4F936C]/25">
                {SEERAH_DATA.map((ch, idx) => {
                  const active = ch.id === activeSeerahChapterId;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => {
                        setActiveSeerahChapterId(ch.id);
                        saveBookProgress({
                          bookId: 'seerah',
                          sectionId: ch.id,
                          lastReadTimestamp: Date.now()
                        });
                      }}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition shrink-0 ${
                        active
                          ? 'bg-[#059669] text-white border border-[#C59B27]/55 shadow-2xs'
                          : 'bg-[#0F2E26]/70 text-[#B8B3A6] hover:text-[#F6F2E9] border border-[#4F936C]/20'
                      }`}
                    >
                      المحطة {idx + 1}: {ch.title}
                    </button>
                  );
                })}
              </div>

              {/* عرض المحطة المختارة بتنسيق تحريري صافٍ دون صناديق مكدسة */}
              <article className="bg-[#071D15] border border-[#D8D1C0] rounded-3xl p-5 sm:p-7 space-y-5 shadow-md">
                <header className="space-y-2 border-b border-[#D8D1C0] pb-4">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#C59B27] font-semibold">
                    <span>{currentSeerahChapter.period}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {Array.isArray(currentSeerahChapter.content)
                        ? `${currentSeerahChapter.content.length} محاور موثقة`
                        : 'محور موثق'}
                    </span>
                  </div>
                  <h3 className="text-lg sm:text-2xl font-bold text-[#F6F2E9] font-surah-title">
                    {currentSeerahChapter.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#B8B3A6] leading-relaxed">
                    {currentSeerahChapter.summary}
                  </p>
                </header>

                <div className="divide-y divide-[#C5A45E]/15 text-sm sm:text-base text-[#F6F2E9] leading-[2.1]">
                  {Array.isArray(currentSeerahChapter.content) ? (
                    currentSeerahChapter.content.map((paragraph, idx) => (
                      <div key={idx} className="py-4 first:pt-1 last:pb-1 flex items-start gap-3">
                        <span className="w-6 h-6 rounded-lg bg-[#059669]/25 text-[#D4AF47] text-xs font-mono font-bold flex items-center justify-center shrink-0 mt-1.5">
                          {idx + 1}
                        </span>
                        <p className="flex-1 select-text">{paragraph}</p>
                      </div>
                    ))
                  ) : (
                    <p className="py-2 select-text">{currentSeerahChapter.content}</p>
                  )}
                </div>

                <footer className="pt-4 border-t border-[#D8D1C0] flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyText(
                        `${currentSeerahChapter.title}\n\n${currentSeerahChapter.summary}\n\n${Array.isArray(currentSeerahChapter.content) ? currentSeerahChapter.content.join('\n\n') : currentSeerahChapter.content}`,
                        'السيرة النبوية الشريفة • الرحيق المختوم',
                        currentSeerahChapter.id
                      )
                    }
                    className="px-3.5 py-2 bg-[#059669] hover:bg-[#047857] text-[#F6F2E9] rounded-xl text-xs font-bold flex items-center gap-1.5 transition"
                  >
                    {copiedId === currentSeerahChapter.id ? (
                      <span className="text-emerald-200">تم النسخ ✓</span>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 ml-1" />
                        <span>نسخ المحطة</span>
                      </>
                    )}
                  </button>

                  <span className="text-xs text-[#B8B3A6]/80">
                    مستخلص من أمهات كتب السيرة والرحيق المختوم
                  </span>
                </footer>
              </article>
            </div>
          )}
        </div>
      </main>

      {/* تذييل الصفحة */}
      <footer className="mt-auto p-3 bg-[#051C14] border-t border-[#D8D1C0]">
        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs text-[#B8B3A6]">
          <span>
            تطبيق روح وريحان • جميع المتون والمراجع معزوة لمصادرها المعتمدة
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-[#059669] hover:bg-[#047857] text-[#F6F2E9] rounded-xl font-bold transition-colors"
          >
            العودة للرئيسية
          </button>
        </div>
      </footer>
    </div>
  );
};
