import React, { useState } from 'react';
import {
  ArrowRight,
  RotateCcw,
  Check,
  Sun,
  Moon,
  Bed,
  Sunrise,
  ShieldCheck,
  Bell,
  Copy,
  CheckCircle2
} from 'lucide-react';
import { AZKAR_DATA } from '../data/azkar';
import { DhikrItem } from '../types/quran';
import { toArabicDigits } from '../utils/arabicNumbers';
import { RuhSvgDefs, RuhCardEmblem } from './RuhCardEmblem';

interface AzkarModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenNotificationSettings?: () => void;
}

type AzkarCategory = 'morning' | 'evening' | 'sleep' | 'wake' | 'after_prayer';

export const AzkarModal: React.FC<AzkarModalProps> = ({
  isOpen,
  onClose,
  onOpenNotificationSettings,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<AzkarCategory>('morning');
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!isOpen) return null;

  const filteredAzkar = AZKAR_DATA.filter((a) => a.category === selectedCategory);

  const handleIncrement = (item: DhikrItem) => {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(30);
    }

    setCounts((prev) => {
      const current = prev[item.id] || 0;
      if (current < item.count) {
        return { ...prev, [item.id]: current + 1 };
      }
      return prev;
    });
  };

  const handleReset = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setCounts((prev) => ({ ...prev, [id]: 0 }));
  };

  const handleResetCategory = () => {
    setCounts((prev) => {
      const next = { ...prev };
      for (const item of filteredAzkar) {
        next[item.id] = 0;
      }
      return next;
    });
  };

  const handleCopyDhikr = (item: DhikrItem, e: React.MouseEvent) => {
    e.stopPropagation();
    const text = `${item.text}\n${item.fadl ? `الفضل: ${item.fadl}\n` : ''}التكرار: ${toArabicDigits(item.count)} مرات — تطبيق رَوْحٌ وَرَيْحَانٌ`;
    navigator.clipboard?.writeText(text);
    setCopiedId(item.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const categories = [
    { id: 'morning' as AzkarCategory, name: 'أذكار الصباح', icon: Sun },
    { id: 'evening' as AzkarCategory, name: 'أذكار المساء', icon: Moon },
    { id: 'sleep' as AzkarCategory, name: 'أذكار النوم', icon: Bed },
    { id: 'wake' as AzkarCategory, name: 'أذكار الاستيقاظ', icon: Sunrise },
    { id: 'after_prayer' as AzkarCategory, name: 'بعد الصلاة', icon: ShieldCheck }
  ];

  const completedInCategory = filteredAzkar.filter(
    (item) => (counts[item.id] || 0) >= item.count
  ).length;
  const categoryPercent =
    filteredAzkar.length > 0
      ? Math.round((completedInCategory / filteredAzkar.length) * 100)
      : 0;

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 bg-[#F6F2E9] dark:bg-[#0C1815] text-[#1C1B18] dark:text-[#F6F2E9] font-sans overflow-y-auto overflow-x-hidden flex flex-col animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="azkar-page-title"
    >
      <RuhSvgDefs />

      {/* 1. الشريط العلوي الثابت لصفحة الأذكار */}
      <header className="sticky top-0 z-30 bg-[#0F2E26]/95 dark:bg-[#071D15]/95 backdrop-blur-md border-b border-[#D8D1C0] text-[#F6F2E9] shadow-md shrink-0">
        <div className="max-w-4xl mx-auto px-3 sm:px-6 py-2.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-[#F6F2E9] border border-[#C59B27]/55 text-xs font-bold flex items-center gap-1.5 transition active:scale-95 rwr-focus shrink-0"
                aria-label="العودة للشاشة الرئيسية"
              >
                <ArrowRight className="w-4 h-4 shrink-0" />
                <span>العودة</span>
              </button>

              <RuhCardEmblem variant="azkar-lantern" size="sm" className="hidden xs:inline-flex shrink-0" />

              <div className="min-w-0">
                <h1
                  id="azkar-page-title"
                  className="font-bold text-sm sm:text-base text-[#F6F2E9] font-surah-title truncate"
                >
                  الأذكار اليومية وحصن المسلم
                </h1>
                <p className="text-[11px] text-[#B8B3A6] font-medium truncate">
                  عداد تسبيح رقمي تفاعلي لكل ذكر مع متابعة الإنجاز
                </p>
              </div>
            </div>

            {onOpenNotificationSettings && (
              <button
                type="button"
                onClick={onOpenNotificationSettings}
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#142621] hover:bg-[#059669]/40 border border-[#C59B27]/55 text-[#F6F2E9] text-xs font-bold flex items-center gap-1.5 transition active:scale-95 rwr-focus shrink-0"
                title="ضبط أوقات تنبيهات أذكار الصباح والمساء"
              >
                <Bell className="w-3.5 h-3.5 text-[#C59B27] shrink-0" />
                <span>تنبيهات الأذكار</span>
              </button>
            )}
          </div>

          {/* شريط التبويبات للأقسام */}
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5 text-xs">
            {categories.map((cat) => {
              const Icon = cat.icon;
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`py-2 px-3 rounded-xl font-bold whitespace-nowrap transition flex items-center gap-1.5 shrink-0 border rwr-focus ${
                    isSelected
                      ? 'bg-[#059669] text-[#F6F2E9] border-[#C59B27] shadow-xs'
                      : 'bg-[#142621] text-[#B8B3A6] border-[#D8D1C0] hover:text-[#F6F2E9]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 text-[#C59B27] shrink-0" />
                  <span>{cat.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* 2. المحتوى الرئيسي لصفحة الأذكار بتمرير كامل */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-4">
        {/* شريط التقدم التقني للقسم الحالي */}
        <section className="rounded-2xl bg-[#FAF7F0] dark:bg-[#0F2E26] border border-[#D8D1C0] dark:border-[#243B34] p-3.5 sm:p-4 space-y-2.5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 font-bold text-[#0F2E26] dark:text-[#F6F2E9]">
              <CheckCircle2 className="w-4 h-4 text-[#059669] dark:text-[#D4AF47] shrink-0" />
              <span>
                إنجاز {categories.find((c) => c.id === selectedCategory)?.name}: {toArabicDigits(completedInCategory)} من {toArabicDigits(filteredAzkar.length)} أذكار ({toArabicDigits(categoryPercent)}٪)
              </span>
            </div>

            <button
              type="button"
              onClick={handleResetCategory}
              className="px-3 py-1 rounded-xl bg-[#F6F2E9] dark:bg-[#0C1815] text-[#545149] dark:text-[#B8B3A6] hover:text-[#0F2E26] dark:hover:text-[#F6F2E9] border border-[#D8D1C0] dark:border-[#243B34] text-[11px] font-bold flex items-center gap-1 transition"
            >
              <RotateCcw className="w-3 h-3" />
              <span>تصفير عدادات القسم</span>
            </button>
          </div>

          <div className="w-full h-2.5 bg-[#F6F2E9] dark:bg-[#0C1815] rounded-full overflow-hidden border border-[#D8D1C0] dark:border-[#243B34] p-0.5">
            <div
              className="h-full rounded-full bg-gradient-to-l from-[#059669] to-[#C59B27] transition-all duration-300"
              style={{ width: `${Math.max(4, categoryPercent)}%` }}
            />
          </div>
        </section>

        {/* قائمة الأذكار مع العداد التفاعلي */}
        <section aria-label="قائمة الأذكار" className="space-y-3.5">
          {filteredAzkar.map((item, idx) => {
            const current = counts[item.id] || 0;
            const isCompleted = current >= item.count;

            return (
              <article
                key={item.id}
                onClick={() => handleIncrement(item)}
                className={`p-4 sm:p-5 rounded-2xl border-2 transition-all duration-200 select-none cursor-pointer flex flex-col justify-between shadow-xs ${
                  isCompleted
                    ? 'bg-[#FAF7F0] dark:bg-[#0F2E26] border-[#059669] dark:border-[#D4AF47]'
                    : 'bg-[#FFFDF8] dark:bg-[#142621] border-[#D8D1C0] dark:border-[#243B34] hover:border-[#059669]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-[#059669] text-[#F6F2E9] text-[11px] font-bold font-mono">
                    ذكر رقم {toArabicDigits(idx + 1)}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => handleCopyDhikr(item, e)}
                      className="px-2.5 py-1 rounded-lg bg-[#F6F2E9] dark:bg-[#0F2E26] text-[#0F2E26] dark:text-[#B8B3A6] border border-[#D8D1C0] dark:border-[#243B34] text-[11px] font-bold flex items-center gap-1 hover:border-[#059669] transition"
                      title="نسخ الذكر"
                    >
                      {copiedId === item.id ? (
                        <>
                          <Check className="w-3 h-3 text-[#059669] dark:text-[#D4AF47]" />
                          <span>تم النسخ</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3 text-[#059669] dark:text-[#D4AF47]" />
                          <span>نسخ</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={(e) => handleReset(item.id, e)}
                      className="p-1.5 rounded-lg bg-[#F6F2E9] dark:bg-[#0F2E26] text-[#545149] dark:text-[#B8B3A6] hover:text-[#0F2E26] dark:hover:text-[#F6F2E9] border border-[#D8D1C0] dark:border-[#243B34] transition"
                      title="إعادة تصفير العداد"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* نص الذكر الكريم */}
                <p className="font-quran text-lg sm:text-xl text-[#0F2E26] dark:text-[#F6F2E9] text-right leading-loose mb-3">
                  {item.text}
                </p>

                {/* فضل الذكر إن وجد */}
                {item.fadl && (
                  <div className="text-xs text-[#545149] dark:text-[#B8B3A6] bg-[#F6F2E9] dark:bg-[#0F2E26]/80 border border-[#D8D1C0] dark:border-[#243B34] rounded-xl p-3 mb-3 text-right leading-relaxed">
                    <span className="font-bold text-[#059669] dark:text-[#D4AF47] ml-1">الفضل:</span>
                    <span>{item.fadl}</span>
                  </div>
                )}

                {/* شريط العداد الرقمي والتكرار */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#D8D1C0] dark:border-[#243B34]">
                  <span className="text-xs text-[#545149] dark:text-[#B8B3A6] font-medium">
                    العدد المطلوب: <strong className="text-[#059669] dark:text-[#D4AF47]">{toArabicDigits(item.count)}</strong>
                  </span>

                  <div
                    className={`px-4 py-1.5 rounded-xl font-mono font-bold text-xs sm:text-sm flex items-center gap-1.5 shadow-xs transition active:scale-95 ${
                      isCompleted
                        ? 'bg-[#059669] text-[#F6F2E9]'
                        : 'bg-[#C59B27] hover:bg-[#b5944d] text-[#0F2E26]'
                    }`}
                  >
                    {isCompleted ? (
                      <>
                        <Check className="w-4 h-4 stroke-[2.5]" />
                        <span>اكتمل ({toArabicDigits(current)} / {toArabicDigits(item.count)})</span>
                      </>
                    ) : (
                      <>
                        <span>اضغط للتسبيح:</span>
                        <span className="text-sm font-bold">
                          {toArabicDigits(current)} / {toArabicDigits(item.count)}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      </main>

      {/* 3. تذييل الصفحة */}
      <footer className="mt-auto border-t border-[#D8D1C0] dark:border-[#243B34] bg-[#FAF7F0] dark:bg-[#0F2E26] px-3 sm:px-6 py-3.5 text-xs text-[#545149] dark:text-[#B8B3A6] shrink-0">
        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <span>اضغط على بطاقة الذكر لزيادة عداد التسبيح تلقائياً</span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-[#059669] hover:bg-[#047857] text-[#F6F2E9] rounded-xl text-xs font-bold transition shadow-xs rwr-focus min-h-[38px]"
          >
            العودة للشاشة الرئيسية
          </button>
        </div>
      </footer>
    </div>
  );
};

