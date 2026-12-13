import React from 'react';
import {
  List,
  BookOpen,
  Volume2,
  Moon,
  Sun,
  Bookmark,
  Home
} from 'lucide-react';
import { PageMeta } from '../types/quran';
import { toArabicDigits } from '../utils/arabicNumbers';

interface MushafHeaderProps {
  pageMeta: PageMeta | undefined;
  currentPage: number;
  onOpenIndex: () => void;
  onOpenTafsir: () => void;
  isPlayingAudio: boolean;
  onToggleAudio: () => void;
  isNightMode: boolean;
  onToggleNightMode: () => void;
  isBookmarked: boolean;
  onToggleBookmark: () => void;
  isOnline: boolean;
  onBackToDashboard?: () => void;
}

export const MushafHeader: React.FC<MushafHeaderProps> = ({
  pageMeta,
  currentPage,
  onOpenIndex,
  onOpenTafsir,
  isPlayingAudio,
  onToggleAudio,
  isNightMode,
  onToggleNightMode,
  isBookmarked,
  onToggleBookmark,
  isOnline,
  onBackToDashboard,
}) => {
  return (
    <header className="z-30 bg-[#FFFDF8]/95 dark:bg-[#10201C]/95 backdrop-blur-md border-b border-[#D8D1C0] dark:border-[#243B34] text-[#1C1B18] dark:text-[#F6F2E9] px-2 sm:px-4 py-2 shadow-sm select-none">
      {/* شبكة ثلاثية الأعمدة: يمين معزول، منتصف معزول، يسار معزول لضمان عدم حدوث أي تداخل */}
      <div className="max-w-4xl mx-auto grid grid-cols-[auto_1fr_auto] items-center gap-1.5 sm:gap-2">
        
        {/* الجانب الأيمن: زر العودة للرئيسية + زر الفهرس */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 justify-start">
          {onBackToDashboard && (
            <button
              onClick={onBackToDashboard}
              className="flex items-center gap-1 px-2 py-1.5 sm:px-2.5 sm:py-1.5 rounded-xl bg-[#FAF7F0] dark:bg-[#142621] hover:bg-[#F6F2E9] dark:hover:bg-[#1B332C] text-[#0F2E26] dark:text-[#F6F2E9] border border-[#D8D1C0] dark:border-[#243B34] text-xs font-semibold transition active:scale-95 shrink-0"
              title="العودة للواجهة الرئيسية (البطاقات)"
            >
              <Home className="w-3.5 h-3.5 text-[#0D9488] dark:text-[#14B8A6]" />
              <span className="hidden xs:inline">الرئيسية</span>
            </button>
          )}

          <button
            onClick={onOpenIndex}
            className="flex items-center gap-1 px-2 py-1.5 sm:px-2.5 sm:py-1.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white border border-[#059669] text-xs font-bold shadow-xs active:scale-95 transition shrink-0"
            title="فتح فهرس السور والأجزاء"
          >
            <List className="w-3.5 h-3.5" />
            <span>الفهرس</span>
          </button>
        </div>

        {/* المنتصف: عنوان السورة ورقم الصفحة - معزول تماماً ومستحيل يتداخل أو يغطي الأزرار */}
        <div className="min-w-0 text-center flex flex-col items-center justify-center px-1 overflow-hidden">
          <h2 className="font-surah-title font-bold text-xs sm:text-sm md:text-base text-[#0F2E26] dark:text-[#F6F2E9] tracking-wide truncate max-w-full">
            سُورَةُ {pageMeta?.surahName || 'الفَاتِحَةِ'}
          </h2>
          <span className="text-[10px] text-[#545149] dark:text-[#B8B3A6] font-medium truncate max-w-full">
            صفحة {toArabicDigits(currentPage)} من ٦٠٤
          </span>
        </div>

        {/* الجانب الأيسر: شريط أدوات القراءة (تفسير، صوت، ليلي، علامة) */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 justify-end">
          {/* زر التفسير الميسر */}
          <button
            onClick={onOpenTafsir}
            className="flex items-center gap-1 px-2 py-1.5 rounded-xl bg-[#FAF7F0] dark:bg-[#142621] hover:bg-[#F6F2E9] dark:hover:bg-[#1B332C] text-[#0F2E26] dark:text-[#D4AF47] border border-[#D8D1C0] dark:border-[#243B34] text-xs font-bold transition active:scale-95 shadow-xs"
            title="عرض التفسير الميسر لآيات هذه الصفحة"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#0D9488] dark:text-[#14B8A6]" />
            <span className="hidden md:inline">التفسير</span>
          </button>

          {/* زر المشغل الصوتي */}
          <button
            onClick={onToggleAudio}
            className={`p-1.5 sm:p-2 rounded-xl border transition active:scale-95 shadow-xs ${
              isPlayingAudio
                ? 'bg-[#059669] text-white border-[#059669] animate-pulse'
                : 'bg-[#FAF7F0] dark:bg-[#142621] hover:bg-[#F6F2E9] dark:hover:bg-[#1B332C] text-[#0D9488] dark:text-[#14B8A6] border-[#D8D1C0] dark:border-[#243B34]'
            }`}
            title={isPlayingAudio ? 'إيقاف التلاوة' : 'استماع لتلاوة الصفحة'}
          >
            <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>

          {/* زر القراءة الليلية */}
          <button
            onClick={onToggleNightMode}
            className={`p-1.5 sm:p-2 rounded-xl border transition active:scale-95 ${
              isNightMode
                ? 'bg-[#C59B27] text-white border-[#C59B27]'
                : 'bg-[#FAF7F0] dark:bg-[#142621] hover:bg-[#F6F2E9] dark:hover:bg-[#1B332C] text-[#C59B27] dark:text-[#D4AF47] border-[#D8D1C0] dark:border-[#243B34]'
            }`}
            title={isNightMode ? 'العودة للوضع العادي' : 'تفعيل الوضع الليلي المريح'}
          >
            {isNightMode ? <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
          </button>

          {/* زر حفظ العلامة المرجعية */}
          <button
            onClick={onToggleBookmark}
            className={`p-1.5 sm:p-2 rounded-xl border transition active:scale-95 ${
              isBookmarked
                ? 'bg-[#C59B27] text-white border-[#C59B27]'
                : 'bg-[#FAF7F0] dark:bg-[#142621] hover:bg-[#F6F2E9] dark:hover:bg-[#1B332C] text-[#545149] dark:text-[#B8B3A6] border-[#D8D1C0] dark:border-[#243B34]'
            }`}
            title={isBookmarked ? 'الصفحة محفوظة في العلامات' : 'حفظ كعلامة مرجعية'}
          >
            <Bookmark className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${isBookmarked ? 'fill-current' : ''}`} />
          </button>
        </div>

      </div>
    </header>
  );
};
