import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ArrowRight,
  BookOpen,
  Search,
  Copy,
  Check,
  X,
  BookMarked,
  Loader2,
  AlertCircle,
  RefreshCw,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  Share2,
} from 'lucide-react';
import { CANONICAL_BOOKS, HadithBookId } from '../data/canonicalHadiths';
import {
  LoadedHadithBook,
  RepoHadithRecord,
  loadHadithBook,
  normalizeArabicForSearch,
  cleanHadithDisplayText,
} from '../services/roohHadithService';
import { openShareCard } from '../utils/shareCardGenerator';

interface HadithBookViewProps {
  bookId: HadithBookId;
  initialHadithNumber?: number | null;
  onSelectBook: (id: HadithBookId) => void;
  onBack: () => void;
}

const PAGE_SIZE = 25;

export const HadithBookView: React.FC<HadithBookViewProps> = ({
  bookId,
  initialHadithNumber = null,
  onSelectBook,
  onBack,
}) => {
  const [loadedBook, setLoadedBook] = useState<LoadedHadithBook | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState<number>(0);

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedChapterId, setSelectedChapterId] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [highlightedHadithNumber, setHighlightedHadithNumber] = useState<number | null>(
    initialHadithNumber
  );
  const [expandedIds, setExpandedIds] = useState<Record<number, boolean>>({});
  const [copiedNum, setCopiedNum] = useState<number | null>(null);

  const highlightedCardRef = useRef<HTMLElement | null>(null);

  const activeBookMeta = useMemo(
    () => CANONICAL_BOOKS.find((b) => b.id === bookId) || CANONICAL_BOOKS[0],
    [bookId]
  );

  // جلب ملف الكتاب المضغوط عند فتح أيقونته فقط وفك ضغطه وتخزينه مؤقتاً
  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    setErrorMsg(null);
    setLoadedBook(null);
    setSearchQuery('');
    setSelectedChapterId('all');
    setCurrentPage(1);
    setExpandedIds({});

    loadHadithBook(bookId, controller.signal)
      .then((bookData) => {
        if (controller.signal.aborted) return;
        setLoadedBook(bookData);
        setIsLoading(false);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setErrorMsg(
          'تعذّر تحميل ملف الكتاب من مستودع روح وريحان حالياً. تحقق من الاتصال بالإنترنت ثم أعد المحاولة.'
        );
        setIsLoading(false);
      });

    return () => controller.abort();
  }, [bookId, reloadNonce]);

  // الانتقال المباشر إلى رقم الحديث المحدد عند الفتح من نتيجة بحث
  useEffect(() => {
    setHighlightedHadithNumber(initialHadithNumber ?? null);
  }, [initialHadithNumber, bookId]);

  useEffect(() => {
    if (!loadedBook || !initialHadithNumber) return;
    const targetIndex = loadedBook.records.findIndex((r) => r.idInBook === initialHadithNumber);
    if (targetIndex >= 0) {
      const targetPage = Math.floor(targetIndex / PAGE_SIZE) + 1;
      setSelectedChapterId('all');
      setSearchQuery('');
      setCurrentPage(targetPage);
      setHighlightedHadithNumber(initialHadithNumber);
    }
  }, [loadedBook, initialHadithNumber]);

  useEffect(() => {
    if (!highlightedHadithNumber || !highlightedCardRef.current) return;
    highlightedCardRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [highlightedHadithNumber, currentPage, loadedBook]);

  // التصفية والبحث داخل الكتاب المفتوح (نص الحديث، الراوي، الرقم، الباب)
  const filteredRecords = useMemo<RepoHadithRecord[]>(() => {
    if (!loadedBook) return [];

    let list = loadedBook.records;

    if (selectedChapterId !== 'all') {
      const chNum = Number(selectedChapterId);
      list = list.filter((r) => r.chapterId === chNum);
    }

    const normQ = normalizeArabicForSearch(searchQuery);
    if (!normQ) return list;

    const isPureNum = /^\d+$/.test(normQ);
    const tokens = normQ.split(' ').filter(Boolean);

    return list.filter((rec) => {
      const numStr = String(rec.idInBook);
      if (isPureNum) {
        return numStr === normQ || numStr.startsWith(normQ);
      }

      const routeText = rec.routes?.[0]?.rawSegment || '';
      const haystack = normalizeArabicForSearch(
        `${rec.excerpt || ''} ${rec.companionNameAr || ''} ${rec.chapterTitleAr || ''} ${routeText} ${numStr}`
      );
      return tokens.every((tk) => haystack.includes(tk));
    });
  }, [loadedBook, selectedChapterId, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);

  const visibleRecords = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredRecords.slice(start, start + PAGE_SIZE);
  }, [filteredRecords, safePage]);

  const handleCopyHadith = async (rec: RepoHadithRecord) => {
    const excerpt = cleanHadithDisplayText(rec.excerpt);
    const parts: string[] = [];
    if (rec.companionNameAr) {
      parts.push(`الراوي: ${cleanHadithDisplayText(rec.companionNameAr)}`);
    }
    if (excerpt) {
      parts.push(excerpt);
    }
    const sourceLine = [
      loadedBook?.bookTitleAr || activeBookMeta.nameAr,
      `حديث رقم ${rec.idInBook}`,
      rec.chapterTitleAr ? cleanHadithDisplayText(rec.chapterTitleAr) : null,
      rec.primaryGradeLabelAr ? `الحكم: ${cleanHadithDisplayText(rec.primaryGradeLabelAr)}` : null,
    ]
      .filter(Boolean)
      .join(' · ');
    parts.push(`— ${sourceLine}`);

    try {
      await navigator.clipboard.writeText(parts.join('\n'));
      setCopiedNum(rec.idInBook);
      setTimeout(() => setCopiedNum((prev) => (prev === rec.idInBook ? null : prev)), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const toggleExpand = (idInBook: number) => {
    setExpandedIds((prev) => ({
      ...prev,
      [idInBook]: !prev[idInBook],
    }));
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
            {loadedBook?.bookTitleAr || activeBookMeta.nameAr}
          </h2>
        </div>

        <div className="w-[76px] shrink-0" aria-hidden="true" />
      </div>

      {/* شريط التبديل بين الكتب الثمانية (يُجلب كل كتاب عند فتحه فقط) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {CANONICAL_BOOKS.map((book) => {
          const isActive = book.id === bookId;
          return (
            <button
              key={book.id}
              type="button"
              onClick={() => onSelectBook(book.id)}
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

      {/* بطاقة تعريف الكتاب + البحث والتصفية داخل الكتاب */}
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
              {activeBookMeta.authorAr}
            </h3>
            <div className="flex items-center gap-1.5">
              {loadedBook && (
                <span
                  className="text-xs font-bold px-2.5 py-1 rounded-lg tabular-nums"
                  style={{
                    backgroundColor: 'var(--theme-primary-soft)',
                    color: 'var(--theme-primary)',
                  }}
                >
                  {loadedBook.totalHadiths.toLocaleString('ar-EG')} حديث
                </span>
              )}
              <span
                className="text-xs font-bold px-2.5 py-1 rounded-lg border"
                style={{
                  backgroundColor: 'var(--theme-surface-alt)',
                  borderColor: 'var(--theme-border)',
                  color: 'var(--theme-accent-strong)',
                }}
              >
                توفي {activeBookMeta.deathYear}
              </span>
            </div>
          </div>
          <p
            className="text-xs sm:text-[13px] leading-relaxed"
            style={{ color: 'var(--theme-text-muted)' }}
          >
            {activeBookMeta.description}
          </p>
        </div>

        {/* البحث داخل الكتاب الحالي (نص، راوي، رقم الحديث، باب) */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <div className="relative sm:col-span-7">
            <Search
              className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: 'var(--theme-text-muted)' }}
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
                setHighlightedHadithNumber(null);
              }}
              disabled={isLoading || !loadedBook}
              placeholder={`ابحث في ${activeBookMeta.shortNameAr} (النص، الراوي، الرقم)...`}
              className="w-full min-h-[44px] rounded-xl border pr-10 pl-9 py-2 text-sm rwr-focus disabled:opacity-60"
              style={{
                backgroundColor: 'var(--theme-reading-bg)',
                borderColor: 'var(--theme-border)',
                color: 'var(--theme-text-heading)',
              }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setCurrentPage(1);
                }}
                aria-label="مسح البحث"
                className="w-8 h-8 rounded-lg flex items-center justify-center absolute left-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
                style={{ color: 'var(--theme-text-muted)' }}
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="sm:col-span-5">
            <select
              value={selectedChapterId}
              onChange={(e) => {
                setSelectedChapterId(e.target.value);
                setCurrentPage(1);
                setHighlightedHadithNumber(null);
              }}
              disabled={isLoading || !loadedBook || loadedBook.chapters.length === 0}
              aria-label="تصفية حسب الباب أو الكتاب"
              className="w-full min-h-[44px] rounded-xl border px-3 py-2 text-xs sm:text-[13px] font-semibold rwr-focus cursor-pointer disabled:opacity-60"
              style={{
                backgroundColor: 'var(--theme-reading-bg)',
                borderColor: 'var(--theme-border)',
                color: 'var(--theme-text-heading)',
              }}
            >
              <option value="all">جميع الكتب والأبواب</option>
              {loadedBook?.chapters.map((ch) => (
                <option key={ch.id} value={String(ch.id)}>
                  {ch.titleAr} ({ch.count})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* ملخص النتائج والصفحة الحالية */}
        {loadedBook && !isLoading && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold tabular-nums" style={{ color: 'var(--theme-text-muted)' }}>
              {searchQuery || selectedChapterId !== 'all'
                ? `النتائج المطابقة: ${filteredRecords.length.toLocaleString('ar-EG')} حديث`
                : `إجمالي الأحاديث: ${loadedBook.records.length.toLocaleString('ar-EG')} حديث`}
            </span>
            <span className="font-bold tabular-nums" style={{ color: 'var(--theme-text-muted)' }}>
              صفحة {safePage.toLocaleString('ar-EG')} من {totalPages.toLocaleString('ar-EG')}
            </span>
          </div>
        )}
      </section>

      {/* حالة التحميل أو الخطأ أو عرض الأحاديث */}
      {isLoading ? (
        <div
          className="rounded-[24px] border p-10 flex flex-col items-center justify-center gap-3 text-center"
          style={{
            backgroundColor: 'var(--theme-surface)',
            borderColor: 'var(--theme-border)',
          }}
        >
          <Loader2 className="w-8 h-8 animate-spin" style={{ color: 'var(--theme-primary)' }} />
          <p className="text-sm font-extrabold" style={{ color: 'var(--theme-text-heading)' }}>
            جاري تحميل {activeBookMeta.nameAr} وفك ضغطه...
          </p>
          <p className="text-xs" style={{ color: 'var(--theme-text-muted)' }}>
            يُحفظ الكتاب مؤقتاً في المتصفح لسرعة الفتح في المرات القادمة.
          </p>
        </div>
      ) : errorMsg ? (
        <div
          className="rounded-[24px] border p-8 flex flex-col items-center justify-center gap-3 text-center"
          style={{
            backgroundColor: 'var(--theme-surface)',
            borderColor: 'var(--theme-border)',
          }}
        >
          <AlertCircle className="w-8 h-8" style={{ color: 'var(--theme-accent-strong)' }} />
          <p className="text-sm font-bold" style={{ color: 'var(--theme-text-heading)' }}>
            {errorMsg}
          </p>
          <button
            type="button"
            onClick={() => setReloadNonce((n) => n + 1)}
            className="min-h-[42px] px-4 py-2 rounded-xl inline-flex items-center gap-2 text-xs sm:text-sm font-bold cursor-pointer rwr-focus"
            style={{
              backgroundColor: 'var(--theme-primary)',
              color: '#FFFFFF',
            }}
          >
            <RefreshCw className="w-4 h-4" />
            <span>إعادة المحاولة</span>
          </button>
        </div>
      ) : visibleRecords.length === 0 ? (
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
            لم يُعثر على أحاديث مطابقة في {activeBookMeta.shortNameAr}
          </p>
          <p className="text-xs" style={{ color: 'var(--theme-text-muted)' }}>
            جرّب البحث بكلمة أخرى أو برقم الحديث.
          </p>
        </div>
      ) : (
        <>
          <div className="space-y-3.5">
            {visibleRecords.map((rec) => {
              const isHighlighted = highlightedHadithNumber === rec.idInBook;
              const isExpanded = Boolean(expandedIds[rec.idInBook]);
              const isCopied = copiedNum === rec.idInBook;
              const excerpt = cleanHadithDisplayText(rec.excerpt);
              const chapterTitle = cleanHadithDisplayText(rec.chapterTitleAr);
              const companionName = cleanHadithDisplayText(rec.companionNameAr);
              const gradeLabel = cleanHadithDisplayText(rec.primaryGradeLabelAr);
              const hasDetails =
                (rec.routes && rec.routes.length > 0) ||
                (rec.scholarRulings && rec.scholarRulings.length > 0) ||
                Boolean(rec.gradeReasonAr);

              return (
                <article
                  key={`${bookId}-${rec.idInBook}`}
                  ref={isHighlighted ? highlightedCardRef : null}
                  data-hadith-number={rec.idInBook}
                  className="rounded-[24px] border p-4 sm:p-5 space-y-3 shadow-[0_8px_24px_-16px_rgba(20,30,22,0.1)] transition-all"
                  style={{
                    backgroundColor: 'var(--theme-surface)',
                    borderColor: isHighlighted ? 'var(--theme-primary)' : 'var(--theme-border)',
                    boxShadow: isHighlighted
                      ? '0 0 0 2px var(--theme-primary-soft), 0 10px 26px -14px rgba(20,40,28,0.22)'
                      : undefined,
                  }}
                >
                  {/* رأس الحديث: رقم الحديث والباب ودرجة الحكم كما وردت في المصدر */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className="text-xs font-extrabold px-2.5 py-1 rounded-lg tabular-nums"
                        style={{
                          backgroundColor: 'var(--theme-primary-soft)',
                          color: 'var(--theme-primary)',
                        }}
                      >
                        حديث {rec.idInBook}
                      </span>
                      {chapterTitle && (
                        <span
                          className="text-[11.5px] font-bold px-2.5 py-1 rounded-lg border"
                          style={{
                            backgroundColor: 'var(--theme-surface-alt)',
                            borderColor: 'var(--theme-border)',
                            color: 'var(--theme-text-heading)',
                          }}
                        >
                          {chapterTitle}
                        </span>
                      )}
                    </div>

                    {gradeLabel && (
                      <span
                        className="text-[11px] font-extrabold px-2.5 py-1 rounded-lg"
                        style={{
                          backgroundColor: 'var(--theme-accent-soft)',
                          color: 'var(--theme-accent-strong)',
                        }}
                      >
                        {gradeLabel}
                      </span>
                    )}
                  </div>

                  {/* الصحابي / الراوي إن وجد في البيانات */}
                  {companionName && (
                    <p
                      className="text-xs sm:text-[13px] font-bold"
                      style={{ color: 'var(--theme-primary)' }}
                    >
                      الراوي: {companionName}
                    </p>
                  )}

                  {/* نص الحديث كما ورد في ملف المستودع */}
                  {excerpt && (
                    <div
                      className="rounded-2xl border px-4 py-3.5"
                      style={{
                        backgroundColor: 'var(--theme-reading-bg)',
                        borderColor: 'var(--theme-border)',
                      }}
                    >
                      <p
                        className="font-surah-title text-[18.5px] sm:text-[20px] leading-[2.05] font-medium"
                        style={{ color: 'var(--theme-text-heading)' }}
                      >
                        {excerpt}
                      </p>
                    </div>
                  )}

                  {/* التفاصيل القابلة للتوسيع: الأسانيد وأقوال العلماء من ملف الكتاب */}
                  {isExpanded && hasDetails && (
                    <div
                      className="rounded-2xl border p-3.5 space-y-3 text-xs leading-relaxed animate-fade-in"
                      style={{
                        backgroundColor: 'var(--theme-surface-alt)',
                        borderColor: 'var(--theme-border)',
                      }}
                    >
                      {rec.routes && rec.routes.length > 0 && (
                        <div className="space-y-1.5">
                          <p
                            className="font-extrabold"
                            style={{ color: 'var(--theme-text-heading)' }}
                          >
                            السند ({rec.routes.length} {rec.routes.length === 1 ? 'طريق' : 'طرق'}):
                          </p>
                          {rec.routes.slice(0, 3).map((route, idx) => (
                            <p
                              key={route.routeHash || idx}
                              className="leading-relaxed"
                              style={{ color: 'var(--theme-text)' }}
                            >
                              {route.label ? `${route.label}: ` : ''}
                              {cleanHadithDisplayText(route.rawSegment)}
                            </p>
                          ))}
                        </div>
                      )}

                      {rec.scholarRulings && rec.scholarRulings.length > 0 && (
                        <div
                          className="space-y-1.5 pt-2 border-t"
                          style={{ borderColor: 'var(--theme-border)' }}
                        >
                          <p
                            className="font-extrabold"
                            style={{ color: 'var(--theme-text-heading)' }}
                          >
                            أقوال المحققين والعلماء:
                          </p>
                          <ul className="space-y-1.5">
                            {rec.scholarRulings.map((sr, idx) => (
                              <li key={idx} style={{ color: 'var(--theme-text)' }}>
                                <strong style={{ color: 'var(--theme-primary)' }}>
                                  {sr.scholar}:
                                </strong>{' '}
                                {cleanHadithDisplayText(sr.rulingAr)}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}

                  {/* أسفل البطاقة: زر السند والأحكام + زر النسخ */}
                  <div
                    className="pt-2.5 border-t flex flex-wrap items-center justify-between gap-2"
                    style={{ borderColor: 'var(--theme-border)' }}
                  >
                    {hasDetails ? (
                      <button
                        type="button"
                        onClick={() => toggleExpand(rec.idInBook)}
                        className="min-h-[34px] px-3 py-1 rounded-lg border inline-flex items-center gap-1.5 text-xs font-bold transition-colors cursor-pointer rwr-focus"
                        style={{
                          backgroundColor: 'var(--theme-surface-alt)',
                          borderColor: 'var(--theme-border)',
                          color: 'var(--theme-text-heading)',
                        }}
                      >
                        {isExpanded ? (
                          <>
                            <ChevronUp className="w-3.5 h-3.5" />
                            <span>إخفاء السند والتخريج</span>
                          </>
                        ) : (
                          <>
                            <ChevronDown className="w-3.5 h-3.5" />
                            <span>السند وأقوال العلماء</span>
                          </>
                        )}
                      </button>
                    ) : (
                      <span
                        className="text-xs font-semibold"
                        style={{ color: 'var(--theme-text-muted)' }}
                      >
                        {loadedBook?.bookTitleAr || activeBookMeta.nameAr}
                      </span>
                    )}

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        data-testid={`share-hadith-${bookId}-${rec.idInBook}`}
                        onClick={() => {
                          const bookTitle = loadedBook?.bookTitleAr || activeBookMeta.nameAr;
                          const sourceParts = [
                            `${bookTitle} — حديث ${rec.idInBook}`,
                            chapterTitle || '',
                            gradeLabel ? `الحكم: ${gradeLabel}` : '',
                          ].filter(Boolean);

                          openShareCard({
                            categoryLabel: 'حديث شريف',
                            title: companionName ? `عن ${companionName}` : undefined,
                            text: excerpt || '',
                            source: sourceParts.join(' · '),
                            fileName: `hadith_${bookId}_${rec.idInBook}`,
                          });
                        }}
                        className="min-h-[34px] px-3 py-1 rounded-lg border inline-flex items-center gap-1.5 text-xs font-extrabold transition-colors cursor-pointer rwr-focus"
                        style={{
                          backgroundColor: 'var(--theme-primary-soft)',
                          borderColor: 'var(--theme-primary)',
                          color: 'var(--theme-primary)',
                        }}
                        aria-label={`مشاركة حديث ${rec.idInBook}`}
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>مشاركة</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCopyHadith(rec)}
                        className="min-h-[34px] px-3 py-1 rounded-lg border inline-flex items-center gap-1.5 text-xs font-bold transition-colors cursor-pointer rwr-focus"
                        style={{
                          backgroundColor: isCopied
                            ? 'var(--theme-primary)'
                            : 'var(--theme-surface-alt)',
                          borderColor: isCopied ? 'var(--theme-primary)' : 'var(--theme-border)',
                          color: isCopied ? '#FFFFFF' : 'var(--theme-text)',
                        }}
                      >
                        {isCopied ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{isCopied ? 'تم النسخ' : 'نسخ الحديث'}</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* شريط التنقل بين صفحات الكتاب */}
          {totalPages > 1 && (
            <nav
              aria-label="التنقل بين صفحات الأحاديث"
              className="rounded-2xl border p-3 flex items-center justify-between gap-2"
              style={{
                backgroundColor: 'var(--theme-surface)',
                borderColor: 'var(--theme-border)',
              }}
            >
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => {
                  setCurrentPage((p) => Math.max(1, p - 1));
                  setHighlightedHadithNumber(null);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="min-h-[40px] px-3.5 rounded-xl border inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold disabled:opacity-40 cursor-pointer rwr-focus"
                style={{
                  backgroundColor: 'var(--theme-surface-alt)',
                  borderColor: 'var(--theme-border)',
                  color: 'var(--theme-text-heading)',
                }}
              >
                <ChevronRight className="w-4 h-4" />
                <span>السابق</span>
              </button>

              <span
                className="text-xs sm:text-sm font-extrabold tabular-nums"
                style={{ color: 'var(--theme-text-heading)' }}
              >
                {safePage.toLocaleString('ar-EG')} / {totalPages.toLocaleString('ar-EG')}
              </span>

              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => {
                  setCurrentPage((p) => Math.min(totalPages, p + 1));
                  setHighlightedHadithNumber(null);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="min-h-[40px] px-3.5 rounded-xl border inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold disabled:opacity-40 cursor-pointer rwr-focus"
                style={{
                  backgroundColor: 'var(--theme-surface-alt)',
                  borderColor: 'var(--theme-border)',
                  color: 'var(--theme-text-heading)',
                }}
              >
                <span>التالي</span>
                <ChevronLeft className="w-4 h-4" />
              </button>
            </nav>
          )}
        </>
      )}
    </div>
  );
};
