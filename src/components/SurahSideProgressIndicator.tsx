import React, { useState } from 'react';
import {
  Headphones,
  Check,
  ChevronLeft,
  X,
  Volume2,
  RotateCcw,
  BookOpen
} from 'lucide-react';
import { toArabicDigits } from '../utils/arabicNumbers';
import {
  SurahAudioProgressInfo,
  markPageAsRecited,
  unmarkPageAsRecited
} from '../utils/surahProgress';

interface SurahSideProgressIndicatorProps {
  progress: SurahAudioProgressInfo;
  currentPage: number;
  isPlayingAudio: boolean;
  onNavigateToPage: (page: number) => void;
  onRefreshProgress: () => void;
  isNightMode?: boolean;
}

export const SurahSideProgressIndicator: React.FC<SurahSideProgressIndicatorProps> = ({
  progress,
  currentPage,
  isPlayingAudio,
  onNavigateToPage,
  onRefreshProgress,
  isNightMode = false,
}) => {
  const [isOpenDetails, setIsOpenDetails] = useState<boolean>(false);

  const isCurrentPageRecited = progress.recitedPagesList.includes(currentPage);

  const toggleCurrentPageRecited = () => {
    if (isCurrentPageRecited) {
      unmarkPageAsRecited(currentPage);
    } else {
      markPageAsRecited(currentPage);
    }
    onRefreshProgress();
  };

  const resetAll = () => {
    for (let p = progress.startPage; p <= progress.endPage; p++) {
      unmarkPageAsRecited(p);
    }
    onRefreshProgress();
  };

  return (
    <>
      {/* ======================================================== */}
      {/* 1. المؤشر البصري العمودي في الهامش الجانبي للصفحة         */}
      {/* ======================================================== */}
      <div
        className="absolute left-1.5 top-1/2 -translate-y-1/2 z-20 flex flex-col items-center group cursor-pointer select-none"
        onClick={(e) => {
          e.stopPropagation();
          setIsOpenDetails(!isOpenDetails);
        }}
        title={`نسبة اكتمال التلاوة الصوتية لسورة ${progress.surahName}: ${toArabicDigits(progress.percent)}% (${toArabicDigits(progress.recitedPagesCount)} من ${toArabicDigits(progress.totalPages)} صفحة)`}
      >
        {/* شارة رأس المؤشر: أيقونة السماعة أو موجة الصوت مع النسبة */}
        <div
          className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full border-2 flex flex-col items-center justify-center shadow-md transition-all duration-300 transform group-hover:scale-110 active:scale-95 ${
            isPlayingAudio
              ? 'bg-[#059669] border-[#C59B27] text-white ring-4 ring-[#059669]/25 animate-pulse'
              : progress.percent === 100
              ? 'bg-[#059669] border-[#C59B27] text-white'
              : 'bg-[#FFFDF8] dark:bg-[#142621] border-[#C59B27]/70 dark:border-[#D4AF47]/60 text-[#0D9488] dark:text-[#D4AF47]'
          }`}
        >
          {isPlayingAudio ? (
            <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          ) : (
            <Headphones className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          )}
        </div>

        {/* المسار العمودي للشريط في الهامش (الريل) */}
        <div className="relative w-2.5 sm:w-3 h-32 sm:h-44 my-1.5 rounded-full bg-[#FAF7F0]/90 dark:bg-[#10201C]/90 border border-[#D8D1C0] dark:border-[#243B34] overflow-hidden shadow-inner flex flex-col justify-end backdrop-blur-xs">
          
          {/* عمود التعبئة الصوتي الهادئ */}
          <div
            className="w-full bg-gradient-to-t from-[#059669] via-[#0D9488] to-[#C59B27] rounded-full transition-all duration-700 ease-out relative shadow-xs"
            style={{ height: `${Math.max(4, progress.percent)}%` }}
          >
            {/* لمعة لطيفة على قمة العمود */}
            <div className="absolute top-0 left-0 right-0 h-1 bg-white/50 rounded-full" />
          </div>

          {/* علامات شقوق مصغرة تشير لتقسيم صفحات السورة */}
          {progress.totalPages <= 20 && (
            <div className="absolute inset-0 flex flex-col justify-between py-1 pointer-events-none opacity-40">
              {Array.from({ length: progress.totalPages }).map((_, i) => (
                <div key={i} className="w-full h-px bg-[#D8D1C0] dark:bg-[#243B34]" />
              ))}
            </div>
          )}
        </div>

        {/* بطاقة النسبة المئوية أسفل المسار العمودي */}
        <div className="px-1.5 py-0.5 rounded-md bg-[#FFFDF8] dark:bg-[#142621] border border-[#D8D1C0] dark:border-[#243B34] text-[9px] sm:text-[10px] font-bold font-mono text-[#0F2E26] dark:text-[#D4AF47] shadow-xs">
          {toArabicDigits(progress.percent)}%
        </div>

        {/* تلميح عند التحويم */}
        <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none absolute right-full mr-2 top-1/2 -translate-y-1/2 bg-[#FFFDF8]/95 dark:bg-[#142621]/95 text-[#0F2E26] dark:text-[#F6F2E9] border border-[#D8D1C0] dark:border-[#243B34] rounded-xl px-2.5 py-1 text-[11px] whitespace-nowrap shadow-md z-30 font-surah-title">
          <span>اكتمال التلاوة: {toArabicDigits(progress.percent)}%</span>
        </div>
      </div>

      {/* ======================================================== */}
      {/* 2. نافذة منبثقة تفاعلية لتفاصيل التلاوة الصوتية للسورة      */}
      {/* ======================================================== */}
      {isOpenDetails && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-[#0F2E26]/45 dark:bg-black/70 backdrop-blur-sm animate-fade-in select-none"
          onClick={() => setIsOpenDetails(false)}
        >
          <div
            className="relative w-full max-w-sm bg-[#FFFDF8] dark:bg-[#142621] border border-[#D8D1C0] dark:border-[#243B34] rounded-3xl shadow-2xl p-4 text-[#1C1B18] dark:text-[#F6F2E9] space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            {/* الرأس */}
            <div className="flex items-center justify-between pb-2 border-b border-[#D8D1C0] dark:border-[#243B34]">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-[#059669]/12 dark:bg-[#059669]/20 border border-[#D8D1C0] dark:border-[#243B34] flex items-center justify-center text-[#0D9488] dark:text-[#14B8A6] font-bold shadow-xs">
                  <Headphones className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-[#0F2E26] dark:text-[#F6F2E9] font-surah-title text-sm">
                    اكتمال التلاوة الصوتية
                  </h4>
                  <p className="text-[11px] text-[#545149] dark:text-[#B8B3A6]">
                    سورة {progress.surahName} (صفحة {toArabicDigits(progress.startPage)} - {toArabicDigits(progress.endPage)})
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsOpenDetails(false)}
                className="p-1 text-[#545149] dark:text-[#B8B3A6] hover:text-[#0F2E26] dark:hover:text-[#F6F2E9] rounded-lg transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* إحصائيات الإنجاز الصوتي */}
            <div className="p-3 rounded-2xl bg-[#FAF7F0] dark:bg-[#10201C] border border-[#D8D1C0] dark:border-[#243B34] space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#545149] dark:text-[#B8B3A6]">نسبة التلاوة المنجزة:</span>
                <span className="font-bold text-[#C59B27] dark:text-[#D4AF47] font-mono text-sm">
                  {toArabicDigits(progress.percent)}%
                </span>
              </div>

              {/* شريط التقدم الأفقي المكمل */}
              <div className="w-full h-2.5 bg-[#F6F2E9] dark:bg-[#0C1815] rounded-full overflow-hidden border border-[#D8D1C0] dark:border-[#243B34]">
                <div
                  className="h-full bg-gradient-to-r from-[#059669] via-[#0D9488] to-[#C59B27] rounded-full transition-all duration-500"
                  style={{ width: `${progress.percent}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-[11px] text-[#545149] dark:text-[#B8B3A6] pt-1">
                <span>
                  تم الاستماع إلى: <strong className="text-[#059669] dark:text-[#14B8A6] font-mono">{toArabicDigits(progress.recitedPagesCount)}</strong> صفحة
                </span>
                <span>
                  المتبقي: <strong className="text-[#C59B27] dark:text-[#D4AF47] font-mono">{toArabicDigits(progress.totalPages - progress.recitedPagesCount)}</strong> صفحة
                </span>
              </div>
            </div>

            {/* شبكة صفحات السورة وحالة الاستماع لكل صفحة */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-[#0F2E26] dark:text-[#F6F2E9] font-semibold px-1">
                <span>صفحات سورة {progress.surahName}:</span>
                <span className="text-[10px] text-[#545149] dark:text-[#B8B3A6]">انقر على أي صفحة للانتقال إليها</span>
              </div>

              <div className="max-h-44 overflow-y-auto grid grid-cols-5 gap-1.5 p-2 bg-[#FAF7F0] dark:bg-[#10201C] rounded-2xl border border-[#D8D1C0] dark:border-[#243B34]">
                {Array.from({ length: progress.totalPages }).map((_, idx) => {
                  const pNum = progress.startPage + idx;
                  const isRecited = progress.recitedPagesList.includes(pNum);
                  const isCurrent = pNum === currentPage;

                  return (
                    <button
                      key={pNum}
                      onClick={() => {
                        onNavigateToPage(pNum);
                        setIsOpenDetails(false);
                      }}
                      className={`p-1.5 rounded-xl text-xs font-mono font-bold transition flex flex-col items-center justify-center gap-0.5 border ${
                        isCurrent
                          ? 'ring-2 ring-[#C59B27] bg-[#C59B27]/15 text-[#0F2E26] dark:text-[#D4AF47] border-[#C59B27]'
                          : isRecited
                          ? 'bg-[#059669]/12 dark:bg-[#059669]/20 text-[#059669] dark:text-[#14B8A6] border-[#059669]/40 hover:bg-[#059669]/20'
                          : 'bg-[#FFFDF8] dark:bg-[#142621] text-[#545149] dark:text-[#B8B3A6] border-[#D8D1C0] dark:border-[#243B34] hover:border-[#059669]'
                      }`}
                      title={`صفحة ${toArabicDigits(pNum)} - ${isRecited ? 'تم الاستماع لها' : 'لم يتم الاستماع لها بعد'}`}
                    >
                      <span>{toArabicDigits(pNum)}</span>
                      {isRecited ? (
                        <Check className="w-3 h-3 text-[#059669] dark:text-[#14B8A6]" />
                      ) : (
                        <span className="w-1.5 h-1.5 rounded-full bg-[#D8D1C0] dark:bg-[#243B34]" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* أزرار الإجراءات السريعة */}
            <div className="pt-1 flex items-center justify-between gap-2 text-xs">
              <button
                onClick={toggleCurrentPageRecited}
                className="flex-1 py-2 px-2.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white font-bold transition flex items-center justify-center gap-1 active:scale-95"
              >
                <Check className="w-3.5 h-3.5" />
                <span>
                  {isCurrentPageRecited ? 'إلغاء صفحة اليوم' : 'تحديد صفحة اليوم كمستمعة'}
                </span>
              </button>

              <button
                onClick={resetAll}
                className="py-2 px-2.5 rounded-xl bg-[#FAF7F0] dark:bg-[#10201C] hover:bg-[#F6F2E9] dark:hover:bg-[#1B332C] border border-[#D8D1C0] dark:border-[#243B34] text-[#545149] dark:text-[#B8B3A6] transition flex items-center gap-1 active:scale-95"
                title="إعادة ضبط سجل الاستماع لهذه السورة"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>تصفير</span>
              </button>
            </div>

          </div>
        </div>
      )}
    </>
  );
};
