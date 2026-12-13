import React, { useState, useMemo } from 'react';
import {
  ArrowRight,
  BookOpen,
  Search,
  Copy,
  Check,
  X,
  BookMarked,
} from 'lucide-react';
import {
  CANONICAL_BOOKS,
  CANONICAL_HADITHS,
  HadithBookId,
} from '../data/canonicalHadiths';

interface HadithBookViewProps {
  bookId: HadithBookId;
  onSelectBook: (id: HadithBookId) => void;
  onBack: () => void;
}

function normalizeArabic(text: string): string {
  return text
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .trim()
    .toLowerCase();
}

export const HadithBookView: React.FC<HadithBookViewProps> = ({
  bookId,
  onSelectBook,
  onBack,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchAllBooks, setSearchAllBooks] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activeBook = useMemo(
    () => CANONICAL_BOOKS.find((b) => b.id === bookId) || CANONICAL_BOOKS[0],
    [bookId]
  );

  const filteredHadiths = useMemo(() => {
    const baseList = searchAllBooks
      ? CANONICAL_HADITHS
      : CANONICAL_HADITHS.filter((h) => h.bookId === activeBook.id);

    const q = normalizeArabic(searchQuery);
    if (!q) return baseList;

    return baseList.filter((h) => {
      const haystack = normalizeArabic(
        `${h.matn} ${h.narrator} ${h.chapter} ${h.explanation} ${h.bookNameAr} ${h.topic}`
      );
      return haystack.includes(q);
    });
  }, [activeBook.id, searchAllBooks, searchQuery]);

  const handleCopyHadith = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      // ignore clipboard restrictions
    }
  };

  return (
    <div dir="rtl" className="w-full max-w-2xl mx-auto px-4 sm:px-6 pt-5 pb-10 space-y-4">
      {/* شريط العنوان والرجوع */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[42px] px-3.5 rounded-xl border inline-flex items-center gap-2 text-sm font-bold transition-colors active:scale-95 cursor-pointer rwr-focus shrink-0"
          style={{
            backgroundColor: 'var(--theme-surface)',
            borderColor: 'var(--theme-border)',
            color: 'var(--theme-text-heading)',
          }}
        >
          <ArrowRight className="w-4 h-4" />
          <span>الرئيسية</span>
        </button>

        <div className="flex items-center gap-2 min-w-0">
          <BookOpen className="w-5 h-5 shrink-0" style={{ color: 'var(--theme-primary)' }} />
          <h2
            className="font-surah-title font-bold text-xl sm:text-2xl truncate"
            style={{ color: 'var(--theme-text-heading)' }}
          >
            {activeBook.nameAr}
          </h2>
        </div>

        <div className="w-[76px] shrink-0" aria-hidden="true" />
      </div>

      {/* شريط التبديل السريع بين كتب الحديث الثمانية */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {CANONICAL_BOOKS.map((book) => {
          const isActive = book.id === activeBook.id && !searchAllBooks;
          return (
            <button
              key={book.id}
              type="button"
              onClick={() => {
                setSearchAllBooks(false);
                onSelectBook(book.id);
              }}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl border text-xs sm:text-[13px] font-bold whitespace-nowrap transition-colors cursor-pointer rwr-focus shrink-0"
              style={{
                backgroundColor: isActive ? 'var(--theme-primary)' : 'var(--theme-surface)',
                borderColor: isActive ? 'var(--theme-primary)' : 'var(--theme-border)',
                color: isActive ? '#FFFFFF' : 'var(--theme-text)',
              }}
            >
              {book.shortNameAr}
            </button>
          );
        })}
      </div>

      {/* بطاقة تعريف الكتاب + شريط البحث */}
      <section
        className="rounded-[24px] border p-4 sm:p-5 space-y-3.5 shadow-[0_8px_24px_-16px_rgba(20,30,22,0.12)]"
        style={{
          backgroundColor: 'var(--theme-surface)',
          borderColor: 'var(--theme-border)',
        }}
      >
        <div className="space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3
              className="text-sm sm:text-[15px] font-extrabold"
              style={{ color: 'var(--theme-text-heading)' }}
            >
              {activeBook.authorAr}
            </h3>
            <span
              className="text-xs font-bold px-2.5 py-1 rounded-lg border"
              style={{
                backgroundColor: 'var(--theme-surface-alt)',
                borderColor: 'var(--theme-border)',
                color: 'var(--theme-accent-strong)',
              }}
            >
              توفي {activeBook.deathYear}
            </span>
          </div>
          <p className="text-xs sm:text-[13px] leading-relaxed" style={{ color: 'var(--theme-text-muted)' }}>
            {activeBook.description}
          </p>
        </div>

        {/* حقل البحث */}
        <div className="relative">
          <Search
            className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            style={{ color: 'var(--theme-text-muted)' }}
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              searchAllBooks
                ? 'ابحث في الكتب الثمانية بالنص أو الراوي أو الباب...'
                : `ابحث في ${activeBook.shortNameAr} بالنص أو الراوي أو الباب...`
            }
            className="w-full min-h-[44px] rounded-xl border pr-10 pl-10 py-2 text-sm rwr-focus"
            style={{
              backgroundColor: 'var(--theme-reading-bg)',
              borderColor: 'var(--theme-border)',
              color: 'var(--theme-text-heading)',
            }}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="مسح البحث"
              className="w-8 h-8 rounded-lg flex items-center justify-center absolute left-2 top-1/2 -translate-y-1/2 cursor-pointer"
              style={{ color: 'var(--theme-text-muted)' }}
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* نطاق البحث وعدد النتائج */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold tabular-nums" style={{ color: 'var(--theme-text-muted)' }}>
            عدد الأحاديث المعروضة: {filteredHadiths.length}
          </span>

          <button
            type="button"
            onClick={() => setSearchAllBooks((prev) => !prev)}
            className="px-3 py-1.5 rounded-lg border font-bold transition-colors cursor-pointer rwr-focus"
            style={{
              backgroundColor: searchAllBooks
                ? 'var(--theme-primary-soft)'
                : 'var(--theme-surface-alt)',
              borderColor: searchAllBooks ? 'var(--theme-primary)' : 'var(--theme-border)',
              color: searchAllBooks ? 'var(--theme-primary)' : 'var(--theme-text)',
            }}
          >
            {searchAllBooks ? 'البحث يشمل الكتب الثمانية' : 'توسيع البحث لكل الكتب الثمانية'}
          </button>
        </div>
      </section>

      {/* قائمة الأحاديث الصحيحة */}
      <div className="space-y-3.5">
        {filteredHadiths.length === 0 ? (
          <div
            className="rounded-[24px] border p-8 text-center space-y-2"
            style={{
              backgroundColor: 'var(--theme-surface)',
              borderColor: 'var(--theme-border)',
            }}
          >
            <BookMarked
              className="w-8 h-8 mx-auto opacity-60"
              style={{ color: 'var(--theme-text-muted)' }}
            />
            <p className="text-sm font-bold" style={{ color: 'var(--theme-text-heading)' }}>
              لم يُعثر على أحاديث مطابقة لعبارة البحث
            </p>
            <p className="text-xs" style={{ color: 'var(--theme-text-muted)' }}>
              جرّب كلمة أخرى أو فعّل البحث في جميع الكتب الثمانية.
            </p>
          </div>
        ) : (
          filteredHadiths.map((hadith) => {
            const isCopied = copiedId === hadith.id;
            const copyPayload = `${hadith.matn}\n— عن ${hadith.narrator} (${hadith.takhrij} · ${hadith.grading})`;

            return (
              <article
                key={hadith.id}
                className="rounded-[24px] border p-4 sm:p-5 space-y-3.5 shadow-[0_8px_24px_-16px_rgba(20,30,22,0.1)]"
                style={{
                  backgroundColor: 'var(--theme-surface)',
                  borderColor: 'var(--theme-border)',
                }}
              >
                {/* رأس الحديث: الكتاب/الباب ودرجة الصحة */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {searchAllBooks && (
                      <span
                        className="text-[11px] font-extrabold px-2.5 py-1 rounded-lg"
                        style={{
                          backgroundColor: 'var(--theme-primary-soft)',
                          color: 'var(--theme-primary)',
                        }}
                      >
                        {hadith.bookNameAr}
                      </span>
                    )}
                    <span
                      className="text-[11.5px] font-bold px-2.5 py-1 rounded-lg border"
                      style={{
                        backgroundColor: 'var(--theme-surface-alt)',
                        borderColor: 'var(--theme-border)',
                        color: 'var(--theme-text-heading)',
                      }}
                    >
                      {hadith.chapter}
                    </span>
                  </div>

                  <span
                    className="text-[11px] font-extrabold px-2.5 py-1 rounded-lg"
                    style={{
                      backgroundColor: 'var(--theme-accent-soft)',
                      color: 'var(--theme-accent-strong)',
                    }}
                  >
                    {hadith.grading}
                  </span>
                </div>

                {/* الراوي */}
                <p className="text-xs sm:text-[13px] font-bold" style={{ color: 'var(--theme-primary)' }}>
                  عن {hadith.narrator}:
                </p>

                {/* متن الحديث */}
                <div
                  className="rounded-2xl border px-4 py-3.5"
                  style={{
                    backgroundColor: 'var(--theme-reading-bg)',
                    borderColor: 'var(--theme-border)',
                  }}
                >
                  <p
                    className="font-surah-title text-[19px] sm:text-[21px] leading-[2.05] font-medium"
                    style={{ color: 'var(--theme-text-heading)' }}
                  >
                    {hadith.matn}
                  </p>
                </div>

                {/* الشرح المختصر */}
                <div className="space-y-1.5">
                  <p
                    className="text-xs sm:text-[13.5px] leading-relaxed"
                    style={{ color: 'var(--theme-text)' }}
                  >
                    {hadith.explanation}
                  </p>
                  {hadith.benefits.length > 0 && (
                    <ul className="space-y-1 pt-1">
                      {hadith.benefits.map((benefit, idx) => (
                        <li
                          key={idx}
                          className="text-xs leading-relaxed flex items-start gap-2"
                          style={{ color: 'var(--theme-text-muted)' }}
                        >
                          <span
                            className="w-1.5 h-1.5 rounded-full mt-2 shrink-0"
                            style={{ backgroundColor: 'var(--theme-accent)' }}
                            aria-hidden="true"
                          />
                          <span>{benefit}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* التخريج وزر النسخ */}
                <div
                  className="pt-3 border-t flex items-center justify-between gap-2"
                  style={{ borderColor: 'var(--theme-border)' }}
                >
                  <span className="text-xs font-semibold" style={{ color: 'var(--theme-text-muted)' }}>
                    {hadith.takhrij}
                    {typeof hadith.hadithNumber === 'number' ? ` · حديث ${hadith.hadithNumber}` : ''}
                  </span>

                  <button
                    type="button"
                    onClick={() => handleCopyHadith(hadith.id, copyPayload)}
                    className="min-h-[34px] px-3 py-1 rounded-lg border inline-flex items-center gap-1.5 text-xs font-bold transition-colors cursor-pointer rwr-focus"
                    style={{
                      backgroundColor: isCopied
                        ? 'var(--theme-primary)'
                        : 'var(--theme-surface-alt)',
                      borderColor: isCopied ? 'var(--theme-primary)' : 'var(--theme-border)',
                      color: isCopied ? '#FFFFFF' : 'var(--theme-text)',
                    }}
                  >
                    {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{isCopied ? 'تم النسخ' : 'نسخ الحديث'}</span>
                  </button>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
};
