import React, { useState, useEffect, useCallback } from 'react';
import { X, BookOpen, Copy, Check, Plus, Minus, Loader2, RotateCcw, AlertCircle } from 'lucide-react';
import { PageTafsirItem, PageMeta } from '../types/quran';
import { getPageTafsir, MUYASSAR_ATTRIBUTION } from '../utils/tafsirStorage';
import { toArabicDigits } from '../utils/arabicNumbers';
import { normalizeTafsirDisplayText } from '../services/licensedTafsirService';

interface TafsirModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentPage: number;
  pageMeta: PageMeta | undefined;
}

export const TafsirModal: React.FC<TafsirModalProps> = ({
  isOpen,
  onClose,
  currentPage,
  pageMeta,
}) => {
  const [tafsirItems, setTafsirItems] = useState<PageTafsirItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fontSize, setFontSize] = useState<number>(18);
  const [copiedAyah, setCopiedAyah] = useState<number | null>(null);

  const loadPage = useCallback(() => {
    let cancelled = false;
    setIsLoading(true);
    setErrorMsg(null);

    getPageTafsir(currentPage)
      .then((items) => {
        if (cancelled) return;
        setTafsirItems(items);
        setIsLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setTafsirItems([]);
        setErrorMsg(
          err instanceof Error && err.message
            ? err.message
            : 'تعذّر تحميل التفسير الميسر لهذه الصفحة ولا توجد نسخة محفوظة محلياً. تحقق من الاتصال ثم أعد المحاولة.'
        );
        setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [currentPage]);

  useEffect(() => {
    if (!isOpen) return;
    return loadPage();
  }, [isOpen, loadPage]);

  const copyTafsir = (item: PageTafsirItem) => {
    const cleanTafsir = normalizeTafsirDisplayText(item.tafsir || '');
    const text = `﴿ ${item.ayahText} ﴾\n[سورة ${item.surahName}: ${item.ayahNumber}]\n\nالتفسير الميسر:\n${cleanTafsir}\n(${MUYASSAR_ATTRIBUTION})\n\nبواسطة تطبيق روح وريحان`;
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedAyah(item.ayahNumber);
    setTimeout(() => setCopiedAyah(null), 2500);
  };

  if (!isOpen) return null;

  return (
    <div
      data-safe-area-managed="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-2 pt-[max(0.75rem,var(--rwr-safe-top,0px))] pb-[max(0.75rem,var(--rwr-safe-bottom,0px))] pl-[max(0.5rem,var(--rwr-safe-left,0px))] pr-[max(0.5rem,var(--rwr-safe-right,0px))] sm:p-4 animate-fade-in overflow-x-hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tafsir-title"
    >
      <div className="bg-[#FFFDF8] dark:bg-[#142621] border-2 border-[#D8D1C0] dark:border-[#D4AF47]/40 rounded-2xl sm:rounded-3xl w-full max-w-2xl max-h-[calc(100dvh-var(--rwr-safe-top,0px)-var(--rwr-safe-bottom,0px)-1rem)] h-[min(92dvh,calc(100dvh-var(--rwr-safe-top,0px)-var(--rwr-safe-bottom,0px)-1rem))] flex flex-col shadow-2xl overflow-hidden text-[#1C1B18] dark:text-[#F6F2E9] transition-colors">
        {/* ترويسة نافذة التفسير */}
        <div className="p-3 sm:p-4 border-b border-[#D8D1C0] dark:border-[#243B34] flex items-center justify-between gap-2 bg-[#FAF7F0] dark:bg-[#10201C] shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-[#059669] text-[#F6F2E9] flex items-center justify-center font-bold shadow-md ring-1 ring-[#C59B27]/30 shrink-0">
              <BookOpen className="w-4 h-4 sm:w-5 sm:h-5 text-[#F6F2E9]" />
            </div>
            <div className="min-w-0 flex-1">
              <h3 id="tafsir-title" className="font-bold text-sm sm:text-lg text-[#0F2E26] dark:text-[#F6F2E9] font-surah-title truncate">
                التفسير الميسر — صفحة {toArabicDigits(currentPage)}
              </h3>
              <p className="text-[11px] sm:text-xs text-[#059669] dark:text-[#B8B3A6] font-semibold mt-0.5 truncate">
                سورة {pageMeta?.surahName || '...'} • الجزء {toArabicDigits(pageMeta?.juz || 1)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="flex items-center bg-[#FFFDF8] dark:bg-[#10201C] rounded-xl border border-[#D8D1C0] dark:border-[#D4AF47]/40 p-0.5 text-xs shadow-xs">
              <button
                onClick={() => setFontSize((f) => Math.max(14, f - 2))}
                className="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center rounded-lg text-[#545149] dark:text-[#B8B3A6] hover:bg-[#059669]/10 dark:hover:bg-[#059669]/30 hover:text-[#059669] dark:hover:text-[#F6F2E9] transition rwr-focus"
                title="تصغير خط التفسير"
                aria-label="تصغير خط التفسير"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="px-1.5 sm:px-2 text-xs font-mono font-bold text-[#0F2E26] dark:text-[#D4AF47]">
                {toArabicDigits(fontSize)}
              </span>
              <button
                onClick={() => setFontSize((f) => Math.min(28, f + 2))}
                className="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center rounded-lg text-[#545149] dark:text-[#B8B3A6] hover:bg-[#059669]/10 dark:hover:bg-[#059669]/30 hover:text-[#059669] dark:hover:text-[#F6F2E9] transition rwr-focus"
                title="تكبير خط التفسير"
                aria-label="تكبير خط التفسير"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              onClick={onClose}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-[#545149] dark:text-[#B8B3A6] hover:bg-[#A82A2A]/10 hover:text-[#A82A2A] dark:hover:bg-[#A82A2A]/20 dark:hover:text-red-400 transition rwr-focus shrink-0"
              title="إغلاق النافذة"
              aria-label="إغلاق النافذة"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* محتوى آيات الصفحة وتفسيرها الميسر */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-5 space-y-4">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center h-48 gap-3">
              <Loader2 className="w-8 h-8 text-[#059669] dark:text-[#D4AF47] animate-spin" />
              <p className="text-xs font-semibold text-[#059669] dark:text-[#D4AF47]">
                جاري تحميل التفسير الميسر للصفحة عند الطلب...
              </p>
            </div>
          ) : errorMsg ? (
            <div className="flex flex-col items-center justify-center h-56 gap-3 text-center px-4">
              <AlertCircle className="w-8 h-8 text-amber-600 dark:text-amber-400" />
              <p className="text-sm font-bold text-[#0F2E26] dark:text-[#F6F2E9] leading-relaxed">
                {errorMsg}
              </p>
              <button
                type="button"
                onClick={loadPage}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-bold transition rwr-focus"
              >
                <RotateCcw className="w-4 h-4" />
                <span>إعادة المحاولة</span>
              </button>
            </div>
          ) : tafsirItems.length === 0 ? (
            <div className="text-center py-12 text-[#545149] dark:text-[#B8B3A6]">
              <p className="text-sm">لا يتوفر تفسير مسجل لهذه الصفحة حالياً</p>
            </div>
          ) : (
            tafsirItems.map((item) => (
              <div
                key={`${item.surahNumber}-${item.ayahNumber}`}
                className="bg-white dark:bg-[#051E16] border border-[#D8D1C0] dark:border-[#243B34] rounded-2xl p-3.5 sm:p-5 shadow-xs text-right space-y-3 transition hover:border-[#059669]/45 dark:hover:border-[#D4AF47]/60"
              >
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#D8D1C0] dark:border-[#243B34]">
                  <div className="flex items-center gap-2">
                    <span className="w-8 h-8 rounded-xl bg-[#F6F2E9] dark:bg-[#0C1815] text-[#059669] dark:text-[#D4AF47] border border-[#D8D1C0] dark:border-[#D4AF47]/40 flex items-center justify-center font-bold text-xs font-mono shrink-0 shadow-xs">
                      {toArabicDigits(item.ayahNumber)}
                    </span>
                    <span className="text-xs font-bold text-[#059669] dark:text-[#B8B3A6]">
                      سورة {item.surahName} • الآية {toArabicDigits(item.ayahNumber)}
                    </span>
                  </div>

                  <button
                    onClick={() => copyTafsir(item)}
                    className={`px-2.5 py-1.5 rounded-xl transition shrink-0 flex items-center gap-1.5 text-xs font-semibold rwr-focus ${
                      copiedAyah === item.ayahNumber
                        ? 'bg-[#059669]/15 text-[#0F2E26] dark:text-[#F6F2E9] border border-[#0A9363]/40'
                        : 'bg-[#F6F2E9]/70 dark:bg-[#142621] text-[#545149] dark:text-[#B8B3A6] hover:text-[#059669] dark:hover:text-[#C59B27] hover:bg-[#059669]/10 dark:hover:bg-[#059669]/20 border border-[#D8D1C0] dark:border-[#243B34]'
                    }`}
                    title="نسخ الآية الكريمة وتفسيرها الميسر مع المصدر والترخيص"
                    aria-label={`نسخ تفسير الآية ${item.ayahNumber}`}
                  >
                    {copiedAyah === item.ayahNumber ? (
                      <span className="flex items-center gap-1 text-[11px] font-bold text-[#0F2E26] dark:text-[#F6F2E9]">
                        <Check className="w-3.5 h-3.5 text-[#0A9363]" />
                        <span>تم النسخ</span>
                      </span>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>نسخ</span>
                      </>
                    )}
                  </button>
                </div>

                <p
                  className="font-quran font-bold text-[#0F2E26] dark:text-[#F6F2E9] w-full leading-loose text-right select-text break-words pb-3 border-b border-[#D8D1C0] dark:border-[#243B34]"
                  style={{ fontSize: `${fontSize + 4}px` }}
                >
                  ﴿ {item.ayahText} ﴾
                </p>

                <div className="space-y-1.5">
                  <span className="text-[11px] font-bold text-[#059669] dark:text-[#B8B3A6] block">
                    التفسير الميسر:
                  </span>
                  <p
                    className="text-[#1C1B18] dark:text-[#EAE3CF] w-full leading-relaxed font-sans text-right select-text break-words whitespace-pre-line"
                    style={{ fontSize: `${fontSize}px` }}
                  >
                    {normalizeTafsirDisplayText(item.tafsir || '')}
                  </p>
                </div>

                <p className="text-[11px] text-[#545149] dark:text-[#B8B3A6] pt-2 border-t border-dashed border-[#D8D1C0] dark:border-[#243B34] leading-relaxed">
                  {MUYASSAR_ATTRIBUTION}
                </p>
              </div>
            ))
          )}
        </div>

        {/* تذييل النافذة */}
        <div className="p-3 sm:p-4 pb-[max(0.875rem,calc(var(--rwr-safe-bottom,0px)+0.5rem))] sm:pb-4 border-t border-[#D8D1C0] dark:border-[#243B34] flex flex-wrap items-center justify-between gap-2 bg-[#FAF7F0] dark:bg-[#10201C] text-xs text-[#545149] dark:text-[#B8B3A6] shrink-0">
          <span className="font-medium text-[11px] leading-snug flex-1 min-w-[200px]">
            {MUYASSAR_ATTRIBUTION}
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2 bg-[#059669] hover:bg-[#047857] text-[#F6F2E9] rounded-xl text-xs font-bold transition shadow-xs rwr-focus min-h-[38px]"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
