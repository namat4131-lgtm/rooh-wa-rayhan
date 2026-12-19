import React, { useState, useEffect, useMemo } from 'react';
import { backStack } from '../utils/backStack';
import {
  ArrowRight,
  Search,
  X,
  Loader2,
  RefreshCw,
  Info,
  BookOpen,
  ScrollText,
  ChevronRight,
  ChevronLeft,
  AlertCircle,
  Share2,
} from 'lucide-react';
import {
  AsmaAllahDataset,
  AsmaAllahItem,
  loadAsmaAllahData,
} from '../services/roohExtraDataService';
import { normalizeArabic } from '../utils/quranStorage';
import { openShareCard } from '../utils/shareCardGenerator';

interface AsmaAllahViewProps {
  onBack: () => void;
}

/**
 * توزيع متدرج لتشكيل تاج شجرة مثمرة متوازن يضيق عند القمة والقاعدة ويتسع في الوسط
 * دون أي قصّ عند الحواف على شاشات الهواتف (المجموع = 99 اسماً)
 */
const TREE_TIERS: { count: number; maxWidthClass: string }[] = [
  { count: 3, maxWidthClass: 'max-w-[78%] sm:max-w-[60%]' },
  { count: 5, maxWidthClass: 'max-w-[90%] sm:max-w-[74%]' },
  { count: 7, maxWidthClass: 'max-w-[96%] sm:max-w-[86%]' },
  { count: 9, maxWidthClass: 'w-full' },
  { count: 11, maxWidthClass: 'w-full' },
  { count: 12, maxWidthClass: 'w-full' },
  { count: 12, maxWidthClass: 'w-full' },
  { count: 11, maxWidthClass: 'w-full' },
  { count: 10, maxWidthClass: 'w-full' },
  { count: 8, maxWidthClass: 'max-w-[96%] sm:max-w-[88%]' },
  { count: 6, maxWidthClass: 'max-w-[90%] sm:max-w-[76%]' },
  { count: 5, maxWidthClass: 'max-w-[82%] sm:max-w-[64%]' },
];

function buildTreeTiers(items: AsmaAllahItem[]): { items: AsmaAllahItem[]; maxWidthClass: string }[] {
  const result: { items: AsmaAllahItem[]; maxWidthClass: string }[] = [];
  let cursor = 0;
  for (const tier of TREE_TIERS) {
    if (cursor >= items.length) break;
    result.push({
      items: items.slice(cursor, cursor + tier.count),
      maxWidthClass: tier.maxWidthClass,
    });
    cursor += tier.count;
  }
  while (cursor < items.length) {
    result.push({
      items: items.slice(cursor, cursor + 8),
      maxWidthClass: 'w-full',
    });
    cursor += 8;
  }
  return result;
}

export const AsmaAllahView: React.FC<AsmaAllahViewProps> = ({ onBack }) => {
  const [dataset, setDataset] = useState<AsmaAllahDataset | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState<string>('');
  const [selectedName, setSelectedName] = useState<AsmaAllahItem | null>(null);

  const fetchData = async (force = false) => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await loadAsmaAllahData(force);
      setDataset(data);
    } catch {
      setError('تعذّر تحميل بيانات أسماء الله الحسنى حالياً. تحقق من اتصال الإنترنت ثم أعد المحاولة.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void fetchData(false);
  }, []);

  useEffect(() => {
    if (!selectedName) return;
    return backStack.register(() => {
      setSelectedName(null);
      return true;
    });
  }, [selectedName]);

  useEffect(() => {
    if (!selectedName || !dataset) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedName(null);
      } else if (e.key === 'ArrowLeft') {
        const idx = dataset.names.findIndex((n) => n.order === selectedName.order);
        if (idx >= 0 && idx < dataset.names.length - 1) {
          setSelectedName(dataset.names[idx + 1]);
        }
      } else if (e.key === 'ArrowRight') {
        const idx = dataset.names.findIndex((n) => n.order === selectedName.order);
        if (idx > 0) {
          setSelectedName(dataset.names[idx - 1]);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedName, dataset]);

  const filteredNames = useMemo(() => {
    if (!dataset) return [];
    const trimmed = query.trim();
    if (!trimmed) return dataset.names;
    const norm = normalizeArabic(trimmed);
    return dataset.names.filter(
      (item) =>
        normalizeArabic(item.name).includes(norm) ||
        normalizeArabic(item.meaning).includes(norm) ||
        String(item.order) === trimmed
    );
  }, [dataset, query]);

  const treeTiers = useMemo(() => buildTreeTiers(filteredNames), [filteredNames]);

  const selectedIndex = useMemo(() => {
    if (!selectedName || !dataset) return -1;
    return dataset.names.findIndex((n) => n.order === selectedName.order);
  }, [selectedName, dataset]);

  const handlePrevName = () => {
    if (!dataset || selectedIndex <= 0) return;
    setSelectedName(dataset.names[selectedIndex - 1]);
  };

  const handleNextName = () => {
    if (!dataset || selectedIndex < 0 || selectedIndex >= dataset.names.length - 1) return;
    setSelectedName(dataset.names[selectedIndex + 1]);
  };

  const handleShareName = (item: AsmaAllahItem) => {
    const firstEvidence = item.evidence?.[0];
    const extraLines: string[] = [];
    if (firstEvidence?.text) {
      extraLines.push(firstEvidence.text);
    }
    const sourceParts = [
      firstEvidence?.source || '',
      dataset?.sourceList || 'رواية الترمذي',
    ].filter(Boolean);

    openShareCard({
      categoryLabel: 'أسماء الله الحسنى',
      title: item.name,
      text: item.meaning,
      extraText: extraLines.join('\n'),
      source: sourceParts.join(' · '),
      fileName: `asma_allah_${item.order}_${item.name}`,
    });
  };

  const isSearching = query.trim().length > 0;

  return (
    <div dir="rtl" className="w-full max-w-4xl mx-auto px-2.5 sm:px-6 pt-4 pb-10 space-y-4">
      {/* الترويسة */}
      <div className="flex items-center justify-between gap-3 px-1">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-3.5 rounded-2xl border inline-flex items-center gap-2 text-xs sm:text-sm font-bold transition-colors active:scale-95 cursor-pointer rwr-focus shrink-0"
          style={{
            backgroundColor: 'var(--theme-surface)',
            borderColor: 'var(--theme-border)',
            color: 'var(--theme-text-heading)',
          }}
        >
          <ArrowRight className="w-4 h-4" />
          <span>الرئيسية</span>
        </button>

        <div className="text-left sm:text-center min-w-0">
          <h1
            className="font-surah-title font-bold text-2xl sm:text-3xl leading-snug"
            style={{ color: 'var(--theme-text-heading)' }}
          >
            أسماء الله الحسنى
          </h1>
          <p className="text-[11.5px] font-medium" style={{ color: 'var(--theme-text-muted)' }}>
            شجرة الأسماء التسعة والتسعين · اضغط على أي ثمرة لقراءة المعنى والدليل
          </p>
        </div>
      </div>

      {/* تنبيه أعلى القسم بأن سرد الأسماء من رواية الترمذي */}
      <section
        aria-label="تنبيه حول رواية سرد الأسماء"
        className="rounded-2xl border p-3.5 sm:p-4 flex items-start gap-3 mx-0.5"
        style={{
          backgroundColor: 'var(--theme-surface-alt)',
          borderColor: 'var(--theme-border)',
        }}
      >
        <div
          className="w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 mt-0.5"
          style={{
            backgroundColor: 'var(--theme-accent-soft)',
            borderColor: 'var(--theme-border)',
            color: 'var(--theme-accent-strong)',
          }}
        >
          <Info className="w-4 h-4" />
        </div>
        <div className="space-y-1 text-xs sm:text-[13px] leading-relaxed">
          <p className="font-extrabold" style={{ color: 'var(--theme-text-heading)' }}>
            تنبيه: سرد هذه الأسماء التسعة والتسعين من رواية الترمذي ({dataset?.sourceList || 'جامع الترمذي، كتاب الدعوات'}).
          </p>
          {dataset?.note && (
            <p style={{ color: 'var(--theme-text-muted)' }}>{dataset.note}</p>
          )}
        </div>
      </section>

      {/* شريط البحث السريع */}
      <div className="relative mx-0.5">
        <Search
          className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
          style={{ color: 'var(--theme-text-muted)' }}
        />
        <input
          type="search"
          data-testid="asma-search-input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="ابحث باسم من أسماء الله الحسنى أو معناه..."
          className="w-full min-h-[44px] rounded-2xl border pr-10 pl-10 py-2 text-xs sm:text-sm rwr-focus"
          style={{
            backgroundColor: 'var(--theme-surface)',
            borderColor: 'var(--theme-border)',
            color: 'var(--theme-text-heading)',
          }}
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="مسح البحث"
            className="w-8 h-8 rounded-xl flex items-center justify-center absolute left-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
            style={{ color: 'var(--theme-text-muted)' }}
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* حالة التحميل أو الخطأ */}
      {isLoading && (
        <div
          className="rounded-3xl border p-10 flex flex-col items-center justify-center gap-3 text-center"
          style={{
            backgroundColor: 'var(--theme-surface)',
            borderColor: 'var(--theme-border)',
          }}
        >
          <Loader2
            className="w-7 h-7 animate-spin"
            style={{ color: 'var(--theme-primary)' }}
          />
          <p className="text-sm font-semibold" style={{ color: 'var(--theme-text-muted)' }}>
            جاري تحميل شجرة أسماء الله الحسنى...
          </p>
        </div>
      )}

      {!isLoading && error && (
        <div
          className="rounded-3xl border p-6 flex flex-col items-center text-center gap-3"
          style={{
            backgroundColor: 'var(--theme-surface)',
            borderColor: 'var(--theme-border)',
          }}
        >
          <AlertCircle className="w-7 h-7" style={{ color: 'var(--theme-accent-strong)' }} />
          <p className="text-sm font-semibold" style={{ color: 'var(--theme-text)' }}>
            {error}
          </p>
          <button
            type="button"
            onClick={() => void fetchData(true)}
            className="min-h-[44px] px-5 rounded-2xl text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
            style={{
              backgroundColor: 'var(--theme-primary)',
              color: '#FFFFFF',
            }}
          >
            <RefreshCw className="w-4 h-4" />
            <span>إعادة المحاولة</span>
          </button>
        </div>
      )}

      {/* الشجرة المثمرة بعرض مريح وهامش جانبي آمن دون أي قص للأسماء */}
      {!isLoading && !error && dataset && (
        <section
          aria-label="شجرة أسماء الله الحسنى المثمرة"
          data-testid="asma-fruitful-tree"
          className="w-full rounded-[26px] border pt-5 pb-4 px-2.5 sm:px-5 relative shadow-[0_10px_28px_-18px_rgba(20,30,22,0.14)]"
          style={{
            backgroundColor: 'var(--theme-surface)',
            borderColor: 'var(--theme-border)',
          }}
        >
          {filteredNames.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <p className="text-sm font-bold" style={{ color: 'var(--theme-text-heading)' }}>
                لا توجد أسماء مطابقة للبحث «{query}»
              </p>
              <button
                type="button"
                onClick={() => setQuery('')}
                className="text-xs font-bold underline underline-offset-4 cursor-pointer"
                style={{ color: 'var(--theme-primary)' }}
              >
                عرض جميع الأسماء الـ ٩٩
              </button>
            </div>
          ) : isSearching ? (
            <div className="space-y-4">
              <p className="text-xs font-semibold text-center" style={{ color: 'var(--theme-text-muted)' }}>
                نتائج البحث: {filteredNames.length} من أصل ٩٩ اسماً
              </p>
              <div className="flex flex-wrap justify-center gap-1.5 sm:gap-2">
                {filteredNames.map((item) => (
                  <FruitMedallion
                    key={item.order}
                    item={item}
                    onSelect={() => setSelectedName(item)}
                  />
                ))}
              </div>
            </div>
          ) : (
            <div className="relative flex flex-col items-center w-full">
              {/* تاج الشجرة بحدود آمنة لا تقصّ أي ثمرة عند الحواف */}
              <div
                className="w-full rounded-[32px] border px-2.5 sm:px-5 pt-5 pb-6 relative"
                style={{
                  background:
                    'radial-gradient(ellipse at 50% 24%, var(--theme-primary-soft) 0%, var(--theme-surface-alt) 68%, var(--theme-surface) 100%)',
                  borderColor: 'var(--theme-border)',
                }}
              >
                {/* زخرفة الأغصان الخلفية الهادئة (تبقى داخل طبقة خلفية منفصلة) */}
                <div className="absolute inset-0 rounded-[32px] overflow-hidden pointer-events-none" aria-hidden="true">
                  <svg
                    viewBox="0 0 600 900"
                    preserveAspectRatio="none"
                    className="w-full h-full opacity-20"
                  >
                    <path
                      d="M300 900 C300 720, 298 480, 300 40"
                      stroke="var(--theme-primary)"
                      strokeWidth="5.5"
                      fill="none"
                      strokeLinecap="round"
                    />
                    <path
                      d="M300 760 Q180 710 60 670 M300 760 Q420 710 540 670"
                      stroke="var(--theme-primary)"
                      strokeWidth="3.2"
                      fill="none"
                      strokeLinecap="round"
                    />
                    <path
                      d="M300 600 Q160 545 45 505 M300 600 Q440 545 555 505"
                      stroke="var(--theme-primary)"
                      strokeWidth="3"
                      fill="none"
                      strokeLinecap="round"
                    />
                    <path
                      d="M300 440 Q165 385 55 345 M300 440 Q435 385 545 345"
                      stroke="var(--theme-primary)"
                      strokeWidth="2.8"
                      fill="none"
                      strokeLinecap="round"
                    />
                    <path
                      d="M300 280 Q190 225 100 185 M300 280 Q410 225 500 185"
                      stroke="var(--theme-primary)"
                      strokeWidth="2.4"
                      fill="none"
                      strokeLinecap="round"
                    />
                    <path
                      d="M300 140 Q230 105 175 80 M300 140 Q370 105 425 80"
                      stroke="var(--theme-primary)"
                      strokeWidth="2"
                      fill="none"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>

                {/* تاج الآية في أعلى الشجرة */}
                <div className="relative z-10 flex justify-center mb-4">
                  <div
                    className="px-4 py-1.5 rounded-full border text-[11.5px] sm:text-xs font-extrabold text-center shadow-sm"
                    style={{
                      backgroundColor: 'var(--theme-primary)',
                      borderColor: 'var(--theme-accent)',
                      color: '#FFFFFF',
                    }}
                  >
                    وَلِلَّهِ الْأَسْمَاءُ الْحُسْنَىٰ فَادْعُوهُ بِهَا
                  </div>
                </div>

                {/* صفوف الثمار الـ 99 بتقارب متوازن دون قصّ أي اسم */}
                <div className="relative z-10 flex flex-col items-center gap-1.5 sm:gap-2 w-full">
                  {treeTiers.map((tier, tierIdx) => (
                    <div
                      key={tierIdx}
                      className={`${tier.maxWidthClass} flex flex-wrap items-center justify-center gap-1.5 sm:gap-2`}
                    >
                      {tier.items.map((item) => (
                        <FruitMedallion
                          key={item.order}
                          item={item}
                          onSelect={() => setSelectedName(item)}
                        />
                      ))}
                    </div>
                  ))}
                </div>
              </div>

              {/* جذع الشجرة وجذورها الهادئة */}
              <div className="flex flex-col items-center -mt-1 pointer-events-none select-none" aria-hidden="true">
                <svg viewBox="0 0 260 88" className="w-52 sm:w-64 h-18 sm:h-22">
                  <path
                    d="M106 0 C108 30, 104 56, 86 76 C70 80, 50 82, 30 85 L230 85 C210 82, 190 80, 174 76 C156 56, 152 30, 154 0 Z"
                    fill="var(--theme-accent-soft)"
                    stroke="var(--theme-accent)"
                    strokeWidth="2"
                  />
                  <path
                    d="M122 4 C122 32, 118 58, 108 78"
                    stroke="var(--theme-accent-strong)"
                    strokeWidth="1.5"
                    fill="none"
                    opacity="0.5"
                  />
                  <path
                    d="M138 4 C138 34, 144 58, 154 78"
                    stroke="var(--theme-accent-strong)"
                    strokeWidth="1.5"
                    fill="none"
                    opacity="0.5"
                  />
                  <ellipse cx="130" cy="84" rx="110" ry="4.5" fill="var(--theme-primary-soft)" />
                </svg>
              </div>

              <p
                className="text-[11.5px] font-semibold text-center mt-1"
                style={{ color: 'var(--theme-text-muted)' }}
              >
                ٩٩ اسماً من أسماء الله الحسنى · اضغط على أي ثمرة للتأمل في معناها ودليلها ومشاركتها
              </p>
            </div>
          )}
        </section>
      )}

      {/* نافذة تفاصيل الاسم (المعنى + الدليل + زر المشاركة) */}
      {selectedName && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 pt-[max(0.75rem,var(--rwr-safe-top,0px))] pb-[var(--rwr-safe-bottom,0px)] sm:p-4 sm:pt-[max(1rem,var(--rwr-safe-top,0px))] sm:pb-[max(1rem,var(--rwr-safe-bottom,0px))] bg-black/45 backdrop-blur-[2px] animate-fade-in"
          onClick={() => setSelectedName(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="asma-detail-title"
          data-testid="asma-detail-modal"
          data-safe-area-managed="true"
        >
          <div
            data-no-safe-scroll-pad="true"
            className="w-full sm:max-w-lg max-h-[calc(100dvh-var(--rwr-safe-top,0px)-var(--rwr-safe-bottom,0px)-1.25rem)] overflow-y-auto overscroll-contain rounded-t-[28px] sm:rounded-[28px] border p-5 pb-[calc(1.25rem_+_var(--rwr-safe-bottom,0px))] sm:p-6 space-y-4 shadow-2xl"
            style={{
              backgroundColor: 'var(--theme-surface)',
              borderColor: 'var(--theme-border)',
              color: 'var(--theme-text)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="w-10 h-1.5 rounded-full mx-auto sm:hidden opacity-35"
              style={{ backgroundColor: 'var(--theme-text-muted)' }}
              aria-hidden="true"
            />

            {/* رأس النافذة مع زر المشاركة والإغلاق */}
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <p
                  className="text-xs font-bold tabular-nums"
                  style={{ color: 'var(--theme-text-muted)' }}
                >
                  الاسم {selectedName.order} من ٩٩ · رواية الترمذي
                </p>
                <h2
                  id="asma-detail-title"
                  className="font-surah-title font-bold text-3xl sm:text-4xl leading-snug"
                  style={{ color: 'var(--theme-primary)' }}
                >
                  {selectedName.name}
                </h2>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  data-testid="share-asma-btn"
                  onClick={() => handleShareName(selectedName)}
                  className="min-h-[40px] px-3 rounded-2xl border inline-flex items-center gap-1.5 text-xs font-extrabold cursor-pointer rwr-focus"
                  style={{
                    backgroundColor: 'var(--theme-primary-soft)',
                    borderColor: 'var(--theme-primary)',
                    color: 'var(--theme-primary)',
                  }}
                  aria-label={`مشاركة اسم الله ${selectedName.name}`}
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>مشاركة</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedName(null)}
                  aria-label="إغلاق التفاصيل"
                  className="w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0 cursor-pointer rwr-focus"
                  style={{
                    backgroundColor: 'var(--theme-surface-alt)',
                    borderColor: 'var(--theme-border)',
                    color: 'var(--theme-text-muted)',
                  }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {selectedName.established === false && (
              <div
                className="rounded-2xl border px-3.5 py-2.5 text-xs font-semibold flex items-start gap-2"
                style={{
                  backgroundColor: 'var(--theme-accent-soft)',
                  borderColor: 'var(--theme-accent)',
                  color: 'var(--theme-text-heading)',
                }}
              >
                <Info
                  className="w-4 h-4 shrink-0 mt-0.5"
                  style={{ color: 'var(--theme-accent-strong)' }}
                />
                <span>
                  تنبيه علمي: ورد هذا اللفظ في سرد الترمذي، ولم يثبت اسماً مستقلاً بهذه الصيغة في نص صحيح صريح.
                </span>
              </div>
            )}

            {/* المعنى */}
            <div
              className="rounded-2xl border p-4 space-y-1.5"
              style={{
                backgroundColor: 'var(--theme-reading-bg)',
                borderColor: 'var(--theme-border)',
              }}
            >
              <h3
                className="text-xs font-extrabold"
                style={{ color: 'var(--theme-accent-strong)' }}
              >
                المعنى
              </h3>
              <p
                className="text-sm sm:text-[15px] leading-relaxed font-medium"
                style={{ color: 'var(--theme-text-heading)' }}
              >
                {selectedName.meaning}
              </p>
            </div>

            {/* الأدلة من الكتاب والسنة */}
            {Array.isArray(selectedName.evidence) && selectedName.evidence.length > 0 && (
              <div className="space-y-2.5">
                <h3
                  className="text-xs font-extrabold px-1"
                  style={{ color: 'var(--theme-text-muted)' }}
                >
                  الأدلة من الكتاب والسنة
                </h3>

                {selectedName.evidence.map((ev, idx) => {
                  const isQuran = ev.type === 'quran';
                  const isSunnah = ev.type === 'sunnah';
                  const label = isQuran
                    ? 'دليل من القرآن الكريم'
                    : isSunnah
                      ? 'دليل من السنة النبوية'
                      : 'ملاحظة علمية';

                  return (
                    <div
                      key={idx}
                      className="rounded-2xl border p-4 space-y-2"
                      style={{
                        backgroundColor: isQuran
                          ? 'var(--theme-primary-soft)'
                          : 'var(--theme-surface-alt)',
                        borderColor: 'var(--theme-border)',
                      }}
                    >
                      <div
                        className="flex items-center gap-1.5 text-xs font-extrabold"
                        style={{
                          color: isQuran ? 'var(--theme-primary)' : 'var(--theme-accent-strong)',
                        }}
                      >
                        {isQuran ? (
                          <BookOpen className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <ScrollText className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>{label}</span>
                      </div>

                      <p
                        className="font-surah-title text-base sm:text-lg leading-loose"
                        style={{ color: 'var(--theme-text-heading)' }}
                      >
                        {ev.text}
                      </p>

                      {ev.source && (
                        <p
                          className="text-xs font-semibold"
                          style={{ color: 'var(--theme-text-muted)' }}
                        >
                          المصدر: {ev.source}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* أزرار التنقل بين الأسماء */}
            <div className="flex items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={handlePrevName}
                disabled={selectedIndex <= 0}
                className="flex-1 min-h-[44px] rounded-2xl border px-3 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 rwr-focus"
                style={{
                  backgroundColor: 'var(--theme-surface-alt)',
                  borderColor: 'var(--theme-border)',
                  color: 'var(--theme-text-heading)',
                }}
              >
                <ChevronRight className="w-4 h-4" />
                <span>الاسم السابق</span>
              </button>

              <button
                type="button"
                onClick={handleNextName}
                disabled={!dataset || selectedIndex >= dataset.names.length - 1}
                className="flex-1 min-h-[44px] rounded-2xl border px-3 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 rwr-focus"
                style={{
                  backgroundColor: 'var(--theme-primary)',
                  borderColor: 'var(--theme-primary)',
                  color: '#FFFFFF',
                }}
              >
                <span>الاسم التالي</span>
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface FruitMedallionProps {
  item: AsmaAllahItem;
  onSelect: () => void;
}

const FruitMedallion: React.FC<FruitMedallionProps> = ({ item, onSelect }) => {
  const isWarmGold = item.order % 3 === 0;

  return (
    <button
      type="button"
      data-testid={`asma-fruit-${item.order}`}
      onClick={onSelect}
      className="group relative max-w-full min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-[18px_18px_22px_22px] border inline-flex flex-col items-center justify-center transition-transform duration-150 hover:-translate-y-0.5 active:scale-95 cursor-pointer rwr-focus shadow-[0_2px_8px_-5px_rgba(20,40,28,0.2)]"
      style={{
        backgroundColor: isWarmGold ? 'var(--theme-accent-soft)' : 'var(--theme-surface)',
        borderColor: isWarmGold ? 'var(--theme-accent)' : 'var(--theme-border)',
      }}
      title={`${item.order}. ${item.name}`}
    >
      {/* ورقة صغيرة هادئة فوق الثمرة */}
      <span
        className="w-2 h-1 mb-0.5 block opacity-75 transition-transform group-hover:scale-110"
        style={{
          backgroundColor: 'var(--theme-primary)',
          borderRadius: '80% 0 80% 0',
        }}
        aria-hidden="true"
      />
      <span
        className="font-surah-title font-bold text-[13.5px] sm:text-[15px] leading-snug whitespace-nowrap"
        style={{ color: 'var(--theme-text-heading)' }}
      >
        {item.name}
      </span>
    </button>
  );
};
