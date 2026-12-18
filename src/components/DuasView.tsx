import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowRight,
  Search,
  X,
  Loader2,
  RefreshCw,
  AlertCircle,
  BookOpen,
  Sparkles,
  Copy,
  Check,
  RotateCcw,
  Share2,
} from 'lucide-react';
import { DuasDataset, DuaItem, loadDuasData } from '../services/roohExtraDataService';
import { normalizeArabic } from '../utils/quranStorage';
import {
  openShareCard,
  enrichQuranTextWithAyahNumbers,
} from '../utils/shareCardGenerator';

interface DuasViewProps {
  onBack: () => void;
}

function normalizeDuaSignature(text: string): string {
  return normalizeArabic(text)
    .replace(/\u0640/g, '')
    .replace(/[.,،؛:!؟"'«»()[\]{}\-–—]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export const DuasView: React.FC<DuasViewProps> = ({ onBack }) => {
  const [dataset, setDataset] = useState<DuasDataset | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [query, setQuery] = useState<string>('');
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const fetchData = async (force = false) => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await loadDuasData(force);
      setDataset(data);
    } catch {
      setError('تعذّر تحميل الأدعية المأثورة حالياً. تحقق من الاتصال بالإنترنت ثم أعد المحاولة.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void fetchData(false);
  }, []);

  // إزالة التكرار داخل التصنيف الواحد فقط، مع بقاء الدعاء الصالح لأكثر من باب في كل تصنيف يخصه
  const dedupedDuas = useMemo(() => {
    if (!dataset) return [];
    const seenByCategory = new Map<string, Set<string>>();
    const result: DuaItem[] = [];
    for (const dua of dataset.duas) {
      let seen = seenByCategory.get(dua.category);
      if (!seen) {
        seen = new Set<string>();
        seenByCategory.set(dua.category, seen);
      }
      const sig = normalizeDuaSignature(dua.text);
      if (sig && seen.has(sig)) continue;
      if (sig) seen.add(sig);
      result.push(dua);
    }
    return result;
  }, [dataset]);

  // الفئات التي تحتوي على أدعية فعلية داخل الملف
  const populatedCategories = useMemo(() => {
    if (!dataset) return [];
    const countMap = new Map<string, number>();
    for (const dua of dedupedDuas) {
      countMap.set(dua.category, (countMap.get(dua.category) || 0) + 1);
    }
    return dataset.categories
      .map((cat) => ({
        ...cat,
        total: countMap.get(cat.id) || 0,
      }))
      .filter((cat) => cat.total > 0);
  }, [dataset, dedupedDuas]);

  const activeCategory = useMemo(() => {
    if (selectedCategory && populatedCategories.some((c) => c.id === selectedCategory)) {
      return selectedCategory;
    }
    return populatedCategories[0]?.id || '';
  }, [selectedCategory, populatedCategories]);

  const categoryLabelMap = useMemo(() => {
    const map = new Map<string, string>();
    if (dataset) {
      for (const c of dataset.categories) {
        map.set(c.id, c.label);
      }
    }
    return map;
  }, [dataset]);

  const filteredDuas = useMemo(() => {
    if (!dataset || !activeCategory) return [];
    const norm = normalizeArabic(query.trim());
    return dedupedDuas
      .map((dua, index) => ({ dua, key: `${dua.category}-${index}` }))
      .filter(({ dua }) => {
        if (dua.category !== activeCategory) {
          return false;
        }
        if (!norm) return true;
        return (
          normalizeArabic(dua.text).includes(norm) ||
          normalizeArabic(dua.source || '').includes(norm) ||
          normalizeArabic(dua.virtue || '').includes(norm)
        );
      });
  }, [dataset, dedupedDuas, activeCategory, query]);

  const handleIncrement = (key: string, target: number) => {
    setCounts((prev) => {
      const curr = prev[key] || 0;
      if (curr >= target) return prev;
      return { ...prev, [key]: curr + 1 };
    });
  };

  const handleReset = (key: string) => {
    setCounts((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleCopy = async (key: string, dua: DuaItem) => {
    const lines = [enrichQuranTextWithAyahNumbers(dua.text, dua.source)];
    if (dua.source) lines.push(`المصدر: ${dua.source}`);
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedKey(key);
      setTimeout(() => {
        setCopiedKey((curr) => (curr === key ? null : curr));
      }, 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div dir="rtl" className="w-full max-w-2xl mx-auto px-4 sm:px-6 pt-4 pb-10 space-y-4">
      {/* الترويسة */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-3.5 rounded-2xl border inline-flex items-center gap-2 text-xs sm:text-sm font-bold transition-colors active:scale-95 cursor-pointer rwr-focus"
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
            الأدعية المأثورة
          </h1>
          <p className="text-[11.5px] font-medium tabular-nums" style={{ color: 'var(--theme-text-muted)' }}>
            {dataset ? `${dedupedDuas.length} دعاءً مأثوراً بالمصدر والعدد والفضل` : 'أدعية من القرآن والسنة'}
          </p>
        </div>
      </div>

      {/* شريط البحث */}
      <div className="relative">
        <Search
          className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
          style={{ color: 'var(--theme-text-muted)' }}
        />
        <input
          type="search"
          data-testid="duas-search-input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="ابحث في نص الدعاء أو المصدر أو الفضل..."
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
          <Loader2 className="w-7 h-7 animate-spin" style={{ color: 'var(--theme-primary)' }} />
          <p className="text-sm font-semibold" style={{ color: 'var(--theme-text-muted)' }}>
            جاري تحميل الأدعية المأثورة...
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

      {/* تصنيفات الأدعية + البطاقات */}
      {!isLoading && !error && dataset && (
        <>
          <div
            role="tablist"
            aria-label="تصنيفات الأدعية المأثورة"
            className="flex items-center gap-2 overflow-x-auto pb-1.5 -mx-1 px-1"
          >
            {populatedCategories.map((cat) => {
              const isActive = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  data-testid={`dua-cat-${cat.id}`}
                  onClick={() => setSelectedCategory(cat.id)}
                  className="min-h-[40px] px-3.5 py-2 rounded-2xl border text-xs sm:text-[13px] font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer rwr-focus tabular-nums"
                  style={
                    isActive
                      ? {
                          backgroundColor: 'var(--theme-primary)',
                          borderColor: 'var(--theme-primary)',
                          color: '#FFFFFF',
                        }
                      : {
                          backgroundColor: 'var(--theme-surface)',
                          borderColor: 'var(--theme-border)',
                          color: 'var(--theme-text-heading)',
                        }
                  }
                >
                  {cat.label} ({cat.total})
                </button>
              );
            })}
          </div>

          {filteredDuas.length === 0 ? (
            <div
              className="rounded-3xl border p-8 text-center space-y-2"
              style={{
                backgroundColor: 'var(--theme-surface)',
                borderColor: 'var(--theme-border)',
              }}
            >
              <p className="text-sm font-bold" style={{ color: 'var(--theme-text-heading)' }}>
                لا توجد أدعية مطابقة للبحث في هذا التصنيف
              </p>
              <button
                type="button"
                onClick={() => setQuery('')}
                className="text-xs font-bold underline underline-offset-4 cursor-pointer"
                style={{ color: 'var(--theme-primary)' }}
              >
                مسح البحث
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredDuas.map(({ dua, key }) => {
                const targetCount = Math.max(1, Number(dua.count) || 1);
                const doneCount = counts[key] || 0;
                const isDone = doneCount >= targetCount;
                const catLabel = categoryLabelMap.get(dua.category) || '';

                return (
                  <article
                    key={key}
                    className="rounded-[24px] border p-4 sm:p-5 space-y-3.5 transition-colors shadow-[0_6px_20px_-14px_rgba(20,30,22,0.12)]"
                    style={{
                      backgroundColor: isDone
                        ? 'var(--theme-primary-soft)'
                        : 'var(--theme-surface)',
                      borderColor: isDone ? 'var(--theme-primary)' : 'var(--theme-border)',
                    }}
                  >
                    {/* شريط علوي هادئ: التصنيف + العدد + النسخ */}
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div
                        className="flex items-center gap-2 font-bold min-w-0"
                        style={{ color: 'var(--theme-text-muted)' }}
                      >
                        <span className="truncate">{catLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums whitespace-nowrap">
                          {targetCount === 1
                            ? 'مرة واحدة'
                            : targetCount === 3
                              ? '٣ مرات'
                              : `${targetCount} مرات`}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          data-testid={`share-dua-${key}`}
                          onClick={() =>
                            openShareCard({
                              categoryLabel: catLabel ? `دعاء مأثور · ${catLabel}` : 'دعاء مأثور',
                              text: enrichQuranTextWithAyahNumbers(dua.text, dua.source),
                              extraText: dua.virtue ? `الفضل: ${dua.virtue}` : undefined,
                              source: dua.source || undefined,
                              fileName: `dua_${dua.category}`,
                            })
                          }
                          className="min-h-[34px] px-2.5 rounded-xl border inline-flex items-center gap-1.5 text-[11.5px] font-bold cursor-pointer rwr-focus shrink-0"
                          style={{
                            backgroundColor: 'var(--theme-primary-soft)',
                            borderColor: 'var(--theme-primary)',
                            color: 'var(--theme-primary)',
                          }}
                          aria-label="مشاركة الدعاء"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          <span>مشاركة</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleCopy(key, dua)}
                          className="min-h-[34px] px-2.5 rounded-xl border inline-flex items-center gap-1.5 text-[11.5px] font-bold cursor-pointer rwr-focus shrink-0"
                          style={{
                            backgroundColor: 'var(--theme-surface-alt)',
                            borderColor: 'var(--theme-border)',
                            color: 'var(--theme-text-muted)',
                          }}
                          aria-label="نسخ الدعاء"
                        >
                          {copiedKey === key ? (
                            <>
                              <Check className="w-3.5 h-3.5" style={{ color: 'var(--theme-primary)' }} />
                              <span style={{ color: 'var(--theme-primary)' }}>نُسخ</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>نسخ</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* نص الدعاء */}
                    <p
                      className="font-surah-title text-lg sm:text-[21px] leading-[2.05] text-right"
                      style={{ color: 'var(--theme-text-heading)' }}
                    >
                      {dua.text}
                    </p>

                    {/* الفضل والمصدر */}
                    <div
                      className="pt-2.5 border-t space-y-1.5 text-xs sm:text-[13px] leading-relaxed"
                      style={{ borderColor: 'var(--theme-border)' }}
                    >
                      {dua.virtue && (
                        <p className="flex items-start gap-2" style={{ color: 'var(--theme-text)' }}>
                          <Sparkles
                            className="w-3.5 h-3.5 shrink-0 mt-1"
                            style={{ color: 'var(--theme-accent-strong)' }}
                          />
                          <span>
                            <strong style={{ color: 'var(--theme-accent-strong)' }}>الفضل: </strong>
                            {dua.virtue}
                          </span>
                        </p>
                      )}
                      {dua.source && (
                        <p
                          className="flex items-start gap-2"
                          style={{ color: 'var(--theme-text-muted)' }}
                        >
                          <BookOpen
                            className="w-3.5 h-3.5 shrink-0 mt-1"
                            style={{ color: 'var(--theme-primary)' }}
                          />
                          <span>
                            <strong style={{ color: 'var(--theme-text-heading)' }}>المصدر: </strong>
                            {dua.source}
                          </span>
                        </p>
                      )}
                    </div>

                    {/* عداد التكرار */}
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleIncrement(key, targetCount)}
                        className="flex-1 min-h-[44px] rounded-2xl px-4 text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 transition-all active:scale-[0.99] cursor-pointer rwr-focus tabular-nums"
                        style={
                          isDone
                            ? {
                                backgroundColor: 'var(--theme-primary)',
                                color: '#FFFFFF',
                              }
                            : {
                                backgroundColor: 'var(--theme-surface-alt)',
                                color: 'var(--theme-primary)',
                                border: '1px solid var(--theme-border)',
                              }
                        }
                      >
                        {isDone ? (
                          <>
                            <Check className="w-4 h-4" />
                            <span>تم بحمد الله ({targetCount}/{targetCount})</span>
                          </>
                        ) : (
                          <span>
                            {doneCount} / {targetCount} · اضغط بعد القراءة
                          </span>
                        )}
                      </button>

                      {doneCount > 0 && (
                        <button
                          type="button"
                          onClick={() => handleReset(key)}
                          aria-label="إعادة العداد"
                          className="w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 cursor-pointer rwr-focus"
                          style={{
                            backgroundColor: 'var(--theme-surface-alt)',
                            borderColor: 'var(--theme-border)',
                            color: 'var(--theme-text-muted)',
                          }}
                        >
                          <RotateCcw className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
};
