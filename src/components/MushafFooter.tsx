import React from 'react';
import { ChevronRight, ChevronLeft, ChevronsRight, ChevronsLeft } from 'lucide-react';
import { PageMeta } from '../types/quran';
import { toArabicDigits } from '../utils/arabicNumbers';

interface MushafFooterProps {
  currentPage: number;
  onPageChange: (page: number) => void;
  pageMeta: PageMeta | undefined;
}

export const MushafFooter: React.FC<MushafFooterProps> = ({
  currentPage,
  onPageChange,
  pageMeta,
}) => {
  return (
    <footer className="z-30 bg-[#FFFDF8]/95 dark:bg-[#10201C]/95 backdrop-blur-md border-t border-[#D8D1C0] dark:border-[#243B34] text-[#1C1B18] dark:text-[#F6F2E9] px-3 sm:px-6 py-2 select-none shadow-sm">
      <div className="max-w-3xl mx-auto flex flex-col gap-1.5">
        
        {/* شريط التمرير السريع للانتقال بين صفحات المصحف الـ 604 */}
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono text-[#545149] dark:text-[#B8B3A6] font-bold w-7 text-right">
            ١
          </span>
          <input
            type="range"
            min="1"
            max="604"
            value={currentPage}
            onChange={(e) => onPageChange(parseInt(e.target.value, 10))}
            className="flex-1 h-2 bg-[#D8D1C0] dark:bg-[#243B34] rounded-lg appearance-none cursor-pointer accent-[#059669]"
            title={`الانتقال إلى صفحة ${currentPage}`}
          />
          <span className="text-[11px] font-mono text-[#545149] dark:text-[#B8B3A6] font-bold w-9 text-left">
            ٦٠٤
          </span>
        </div>

        {/* أزرار التنقل الدقيقة والعدد */}
        <div className="flex items-center justify-between text-xs">
          {/* الانتقال 10 صفحات للخلف */}
          <div className="flex items-center gap-1">
            <button
              onClick={() => onPageChange(Math.max(1, currentPage - 10))}
              disabled={currentPage <= 1}
              className="px-2 py-1 rounded-lg bg-[#FAF7F0] dark:bg-[#142621] hover:bg-[#F6F2E9] dark:hover:bg-[#1B332C] border border-[#D8D1C0] dark:border-[#243B34] text-[#0F2E26] dark:text-[#D4AF47] disabled:opacity-30 disabled:cursor-not-allowed transition"
              title="تراجع 10 صفحات"
            >
              <ChevronsRight className="w-3.5 h-3.5 inline" />
              <span className="text-[10px] mr-0.5">١٠-</span>
            </button>

            <button
              onClick={() => onPageChange(currentPage - 1)}
              disabled={currentPage <= 1}
              className="px-2.5 py-1 rounded-lg bg-[#059669] hover:bg-[#047857] text-white disabled:opacity-30 disabled:cursor-not-allowed transition flex items-center gap-1 font-bold"
            >
              <ChevronRight className="w-3.5 h-3.5" />
              <span>السابقة</span>
            </button>
          </div>

          {/* رقم الصفحة الحالي مزخرف */}
          <div className="flex items-center gap-2">
            <span className="text-sm sm:text-base font-bold font-surah-title text-[#C59B27] dark:text-[#D4AF47] tracking-wider bg-[#FAF7F0] dark:bg-[#142621] px-4 py-0.5 rounded-full border border-[#C59B27]/50 dark:border-[#D4AF47]/45">
              ﴿ {toArabicDigits(currentPage)} ﴾
            </span>
          </div>

          {/* الانتقال 10 صفحات للأمام */}
          <div className="flex items-center gap-1">
            <button
              onClick={() => onPageChange(currentPage + 1)}
              disabled={currentPage >= 604}
              className="px-2.5 py-1 rounded-lg bg-[#059669] hover:bg-[#047857] text-white disabled:opacity-30 disabled:cursor-not-allowed transition flex items-center gap-1 font-bold"
            >
              <span>التالية</span>
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={() => onPageChange(Math.min(604, currentPage + 10))}
              disabled={currentPage >= 604}
              className="px-2 py-1 rounded-lg bg-[#FAF7F0] dark:bg-[#142621] hover:bg-[#F6F2E9] dark:hover:bg-[#1B332C] border border-[#D8D1C0] dark:border-[#243B34] text-[#0F2E26] dark:text-[#D4AF47] disabled:opacity-30 disabled:cursor-not-allowed transition"
              title="تقدم 10 صفحات"
            >
              <span className="text-[10px] ml-0.5">١٠+</span>
              <ChevronsLeft className="w-3.5 h-3.5 inline" />
            </button>
          </div>
        </div>

      </div>
    </footer>
  );
};
