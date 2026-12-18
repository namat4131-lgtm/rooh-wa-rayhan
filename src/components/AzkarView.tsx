import React, { useState, useEffect, useMemo } from 'react';
import { ArrowRight, Check, RotateCcw, Share2 } from 'lucide-react';
import { AZKAR_DATA } from '../data/azkar';
import { DhikrItem } from '../types/quran';
import { openShareCard } from '../utils/shareCardGenerator';

interface AzkarViewProps {
  onBack: () => void;
  initialCategory?: AzkarCategoryId;
}

export type AzkarCategoryId = DhikrItem['category'];

const AZKAR_CATEGORIES: { id: AzkarCategoryId; label: string }[] = [
  { id: 'morning', label: 'أذكار الصباح' },
  { id: 'evening', label: 'أذكار المساء' },
  { id: 'sleep', label: 'أذكار النوم' },
  { id: 'after_prayer', label: 'بعد الصلاة' },
  { id: 'wake', label: 'الاستيقاظ' },
  { id: 'general', label: 'أذكار مأثورة' },
];

const AZKAR_PROGRESS_KEY = 'ruh_azkar_progress_v2';

function getTodayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
}

function loadTodayProgress(): Record<string, number> {
  try {
    const raw = localStorage.getItem(AZKAR_PROGRESS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && parsed.date === getTodayKey() && typeof parsed.counts === 'object') {
      return parsed.counts;
    }
  } catch {
    // Ignore storage errors
  }
  return {};
}

function saveTodayProgress(counts: Record<string, number>): void {
  try {
    localStorage.setItem(
      AZKAR_PROGRESS_KEY,
      JSON.stringify({ date: getTodayKey(), counts })
    );
  } catch {
    // Ignore storage errors
  }
}

export const AzkarView: React.FC<AzkarViewProps> = ({ onBack, initialCategory }) => {
  const [activeCategory, setActiveCategory] = useState<AzkarCategoryId>(
    initialCategory || 'morning'
  );
  const [completedCounts, setCompletedCounts] = useState<Record<string, number>>(() =>
    loadTodayProgress()
  );

  useEffect(() => {
    if (initialCategory) {
      setActiveCategory(initialCategory);
    }
  }, [initialCategory]);

  useEffect(() => {
    saveTodayProgress(completedCounts);
  }, [completedCounts]);

  const items = useMemo(
    () => AZKAR_DATA.filter((item) => item.category === activeCategory),
    [activeCategory]
  );

  const completedInCategory = useMemo(
    () => items.filter((item) => (completedCounts[item.id] || 0) >= item.count).length,
    [items, completedCounts]
  );

  const handleIncrement = (item: DhikrItem) => {
    setCompletedCounts((prev) => {
      const current = prev[item.id] || 0;
      if (current >= item.count) return prev;
      return { ...prev, [item.id]: current + 1 };
    });
  };

  const handleResetItem = (id: string) => {
    setCompletedCounts((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const handleResetCategory = () => {
    setCompletedCounts((prev) => {
      const next = { ...prev };
      for (const item of items) {
        delete next[item.id];
      }
      return next;
    });
  };

  return (
    <section
      dir="rtl"
      className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6"
    >
      {/* شريط العنوان والعودة */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] min-w-[44px] px-3 rounded-xl border flex items-center justify-center gap-1.5 text-sm font-semibold transition-colors cursor-pointer rwr-focus shrink-0"
            style={{
              backgroundColor: 'var(--theme-surface)',
              borderColor: 'var(--theme-border)',
              color: 'var(--theme-text)',
            }}
            aria-label="العودة إلى الواجهة الرئيسية"
          >
            <ArrowRight className="w-4 h-4 shrink-0" />
            <span>الرئيسية</span>
          </button>

          <div className="min-w-0">
            <h2
              className="font-surah-title font-bold text-xl sm:text-2xl truncate"
              style={{ color: 'var(--theme-text-heading)' }}
            >
              الأذكار
            </h2>
          </div>
        </div>

        <button
          type="button"
          onClick={handleResetCategory}
          disabled={completedInCategory === 0 && items.every((i) => !completedCounts[i.id])}
          className="min-h-[40px] px-3 rounded-xl border flex items-center gap-1.5 text-xs font-semibold transition-opacity cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed rwr-focus shrink-0 whitespace-nowrap"
          style={{
            backgroundColor: 'var(--theme-surface)',
            borderColor: 'var(--theme-border)',
            color: 'var(--theme-text-muted)',
          }}
          title="إعادة ضبط عداد هذا القسم"
        >
          <RotateCcw className="w-3.5 h-3.5 shrink-0" />
          <span>إعادة العداد</span>
        </button>
      </div>

      {/* أزرار تصنيفات الأذكار */}
      <div
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
        role="tablist"
        aria-label="تصنيفات الأذكار"
      >
        {AZKAR_CATEGORIES.map((cat) => {
          const isActive = cat.id === activeCategory;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveCategory(cat.id)}
              className="min-h-[42px] px-4 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 border rwr-focus"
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
                      color: 'var(--theme-text)',
                    }
              }
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* ملخص التقدم الهادئ (نص بسيط بدون كبسولات) */}
      <div
        className="flex items-center justify-between text-xs sm:text-sm pb-2 border-b tabular-nums"
        style={{
          color: 'var(--theme-text-muted)',
          borderColor: 'var(--theme-border)',
        }}
      >
        <span>
          {AZKAR_CATEGORIES.find((c) => c.id === activeCategory)?.label} · {items.length} ذكراً
        </span>
        <span>
          المُتمَّم: {completedInCategory} / {items.length}
        </span>
      </div>

      {/* قائمة الأذكار */}
      <div className="space-y-4">
        {items.map((item) => {
          const done = completedCounts[item.id] || 0;
          const remaining = Math.max(0, item.count - done);
          const isCompleted = remaining === 0;

          return (
            <article
              key={item.id}
              className="rounded-2xl border p-5 sm:p-6 transition-colors"
              style={{
                backgroundColor: isCompleted
                  ? 'var(--theme-surface-alt)'
                  : 'var(--theme-surface)',
                borderColor: isCompleted
                  ? 'var(--theme-primary)'
                  : 'var(--theme-border)',
              }}
            >
              {/* نص الذكر */}
              <button
                type="button"
                onClick={() => handleIncrement(item)}
                className="w-full text-right cursor-pointer focus:outline-none group"
                aria-label={`عدّ الذكر (${done} من ${item.count})`}
              >
                <p
                  className="font-surah-title text-[19px] sm:text-[21px] leading-[2.05] select-text whitespace-pre-line"
                  style={{
                    color: 'var(--theme-text)',
                    opacity: isCompleted ? 0.78 : 1,
                  }}
                >
                  {item.text}
                </p>
              </button>

              {/* الفضل والمصدر والعداد التفاعلي */}
              <div
                className="mt-4 pt-3.5 border-t flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                style={{ borderColor: 'var(--theme-border)' }}
              >
                <div
                  className="text-xs sm:text-[13px] leading-relaxed space-y-0.5 min-w-0"
                  style={{ color: 'var(--theme-text-muted)' }}
                >
                  {item.fadl && <p>{item.fadl}</p>}
                  {item.source && (
                    <p className="opacity-85">
                      المصدر: {item.source}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  <button
                    type="button"
                    data-testid={`share-dhikr-${item.id}`}
                    onClick={() => {
                      const catLabel =
                        AZKAR_CATEGORIES.find((c) => c.id === activeCategory)?.label || 'الأذكار';
                      openShareCard({
                        categoryLabel: catLabel,
                        text: item.text,
                        extraText: item.fadl || undefined,
                        source: item.source || undefined,
                        fileName: `azkar_${item.id}`,
                      });
                    }}
                    className="min-h-[42px] px-3 rounded-xl border inline-flex items-center gap-1.5 text-xs font-extrabold transition-colors cursor-pointer rwr-focus shrink-0"
                    style={{
                      backgroundColor: 'var(--theme-surface-alt)',
                      borderColor: 'var(--theme-border)',
                      color: 'var(--theme-primary)',
                    }}
                    title="مشاركة الذكر"
                    aria-label="مشاركة الذكر"
                  >
                    <Share2 className="w-3.5 h-3.5 shrink-0" />
                    <span>مشاركة</span>
                  </button>

                  {done > 0 && (
                    <button
                      type="button"
                      onClick={() => handleResetItem(item.id)}
                      className="min-h-[42px] min-w-[42px] rounded-xl border flex items-center justify-center transition-colors cursor-pointer rwr-focus"
                      style={{
                        backgroundColor: 'var(--theme-surface)',
                        borderColor: 'var(--theme-border)',
                        color: 'var(--theme-text-muted)',
                      }}
                      title="إعادة عد هذا الذكر"
                      aria-label="إعادة عد هذا الذكر"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleIncrement(item)}
                    className="min-h-[42px] min-w-[116px] px-4 rounded-xl border font-bold text-sm flex items-center justify-center gap-2 transition-transform active:scale-95 cursor-pointer tabular-nums whitespace-nowrap rwr-focus"
                    style={
                      isCompleted
                        ? {
                            backgroundColor: 'var(--theme-primary)',
                            borderColor: 'var(--theme-primary)',
                            color: '#FFFFFF',
                          }
                        : {
                            backgroundColor: 'var(--theme-primary-soft)',
                            borderColor: 'var(--theme-primary)',
                            color: 'var(--theme-primary)',
                          }
                    }
                  >
                    {isCompleted ? (
                      <>
                        <Check className="w-4 h-4 shrink-0" />
                        <span>تمّ ({item.count})</span>
                      </>
                    ) : (
                      <span>
                        التكرار: {remaining} / {item.count}
                      </span>
                    )}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
