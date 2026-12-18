import React, { useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Share2 } from 'lucide-react';
import { SEERAH_DATA } from '../data/seerah';
import { openShareCard } from '../utils/shareCardGenerator';

interface SeerahViewProps {
  onBack: () => void;
}

export const SeerahView: React.FC<SeerahViewProps> = ({ onBack }) => {
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const currentStage = SEERAH_DATA[activeIndex] || SEERAH_DATA[0];

  const handlePrevStage = () => {
    setActiveIndex((prev) => Math.max(0, prev - 1));
  };

  const handleNextStage = () => {
    setActiveIndex((prev) => Math.min(SEERAH_DATA.length - 1, prev + 1));
  };

  return (
    <section
      dir="rtl"
      className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6"
    >
      {/* شريط العنوان والعودة */}
      <div className="flex items-center gap-3">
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

        <h2
          className="font-surah-title font-bold text-xl sm:text-2xl truncate"
          style={{ color: 'var(--theme-text-heading)' }}
        >
          السيرة النبوية
        </h2>
      </div>

      {/* مراحل السيرة النبوية الخمس */}
      <div
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
        role="tablist"
        aria-label="مراحل السيرة النبوية"
      >
        {SEERAH_DATA.map((stage, idx) => {
          const isActive = idx === activeIndex;
          return (
            <button
              key={stage.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveIndex(idx)}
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
              {idx + 1}. {stage.title}
            </button>
          );
        })}
      </div>

      {/* محتوى المرحلة المختارة */}
      <article
        className="rounded-2xl border p-6 sm:p-8 space-y-5"
        style={{
          backgroundColor: 'var(--theme-surface)',
          borderColor: 'var(--theme-border)',
        }}
      >
        <header
          className="pb-4 border-b space-y-1.5"
          style={{ borderColor: 'var(--theme-border)' }}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <p
                className="text-xs sm:text-sm font-medium"
                style={{ color: 'var(--theme-text-muted)' }}
              >
                المرحلة {activeIndex + 1} من {SEERAH_DATA.length} · {currentStage.period}
              </p>
              <h3
                className="font-surah-title font-bold text-2xl sm:text-3xl leading-snug"
                style={{ color: 'var(--theme-text-heading)' }}
              >
                {currentStage.title}
              </h3>
            </div>

            <button
              type="button"
              data-testid={`share-seerah-${currentStage.id}`}
              onClick={() =>
                openShareCard({
                  categoryLabel: 'السيرة النبوية',
                  title: currentStage.title,
                  text: currentStage.content.join('\n'),
                  source: `السيرة النبوية · ${currentStage.period}`,
                  fileName: `seerah_${currentStage.id}`,
                })
              }
              className="min-h-[40px] px-3.5 rounded-xl border inline-flex items-center gap-1.5 text-xs font-extrabold transition-colors cursor-pointer rwr-focus shrink-0"
              style={{
                backgroundColor: 'var(--theme-primary-soft)',
                borderColor: 'var(--theme-primary)',
                color: 'var(--theme-primary)',
              }}
              aria-label={`مشاركة ${currentStage.title}`}
            >
              <Share2 className="w-3.5 h-3.5 shrink-0" />
              <span>مشاركة</span>
            </button>
          </div>
          <p
            className="text-sm sm:text-[15px] leading-relaxed pt-1"
            style={{ color: 'var(--theme-text-muted)' }}
          >
            {currentStage.summary}
          </p>
        </header>

        <div className="space-y-4">
          {currentStage.content.map((paragraph, pIdx) => (
            <p
              key={`${currentStage.id}-${pIdx}`}
              className="text-[16px] sm:text-[17.5px] leading-[2.05]"
              style={{ color: 'var(--theme-text)' }}
            >
              {paragraph}
            </p>
          ))}
        </div>

        {/* التنقل بين المراحل */}
        <footer
          className="pt-5 border-t flex items-center justify-between gap-3"
          style={{ borderColor: 'var(--theme-border)' }}
        >
          <button
            type="button"
            onClick={handlePrevStage}
            disabled={activeIndex === 0}
            className="min-h-[44px] px-4 rounded-xl border flex items-center gap-1.5 text-sm font-semibold transition-opacity cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed rwr-focus whitespace-nowrap"
            style={{
              backgroundColor: 'var(--theme-surface-alt)',
              borderColor: 'var(--theme-border)',
              color: 'var(--theme-text)',
            }}
          >
            <ChevronRight className="w-4 h-4 shrink-0" />
            <span>المرحلة السابقة</span>
          </button>

          <button
            type="button"
            onClick={handleNextStage}
            disabled={activeIndex === SEERAH_DATA.length - 1}
            className="min-h-[44px] px-4 rounded-xl border flex items-center gap-1.5 text-sm font-semibold transition-opacity cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed rwr-focus whitespace-nowrap"
            style={{
              backgroundColor: 'var(--theme-primary)',
              borderColor: 'var(--theme-primary)',
              color: '#FFFFFF',
            }}
          >
            <span>المرحلة التالية</span>
            <ChevronLeft className="w-4 h-4 shrink-0" />
          </button>
        </footer>
      </article>
    </section>
  );
};
