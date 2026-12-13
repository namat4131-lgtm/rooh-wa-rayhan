import React, { useEffect, useState } from 'react';
import { RuhSvgDefs, RuhCardEmblem } from './RuhCardEmblem';

interface SplashScreenProps {
  onDismiss: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onDismiss }) => {
  const [isFading, setIsFading] = useState(false);
  const onDismissRef = React.useRef(onDismiss);

  useEffect(() => {
    onDismissRef.current = onDismiss;
  }, [onDismiss]);

  useEffect(() => {
    // تختفي الشاشة تلقائياً بعد ثانيتين وتنتقل للواجهة الرئيسية بسلاسة دون إعادة ضبط المؤقت عند تحديث المكون الأب
    let fadeTimer: ReturnType<typeof setTimeout> | null = null;
    const timer = setTimeout(() => {
      setIsFading(true);
      fadeTimer = setTimeout(() => onDismissRef.current(), 400);
    }, 2000);

    return () => {
      clearTimeout(timer);
      if (fadeTimer) clearTimeout(fadeTimer);
    };
  }, []);

  const handleTap = () => {
    setIsFading(true);
    setTimeout(() => onDismissRef.current(), 300);
  };

  return (
    <div
      onClick={handleTap}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center p-6 bg-[#F6F2E9] dark:bg-[#0C1815] text-[#1C1B18] dark:text-[#F6F2E9] cursor-pointer select-none transition-opacity duration-400 ${
        isFading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <RuhSvgDefs />
      {/* زخرفة إسلامية هادئة في الخلفية */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(5,150,105,0.06)_0%,transparent_70%)] pointer-events-none" />

      {/* بطاقة الإهداء الهادئة */}
      <div className="relative z-10 w-full max-w-md bg-[#FFFDF8] dark:bg-[#142621] border border-[#C59B27]/55 dark:border-[#D4AF47]/45 rounded-3xl p-7 text-center shadow-lg">
        
        {/* شعار المحراب وأوراق الريحان في أعلى شاشة البداية */}
        <div className="flex justify-center items-center gap-3 mb-4 text-[#C59B27] dark:text-[#D4AF47]">
          <span className="h-[1px] w-12 bg-gradient-to-r from-transparent to-[#C59B27]" />
          <RuhCardEmblem variant="mushaf-rayhan" size="lg" />
          <span className="h-[1px] w-12 bg-gradient-to-l from-transparent to-[#C59B27]" />
        </div>

        {/* النص الثابت والمطلوب بدقة */}
        <div className="space-y-4">
          <p className="text-xs sm:text-sm font-semibold text-[#0D9488] dark:text-[#14B8A6] tracking-wider">
            بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
          </p>

          <div className="py-3 px-3.5 rounded-2xl bg-[#FAF7F0] dark:bg-[#10201C] border border-[#D8D1C0] dark:border-[#243B34]">
            <h1 className="font-surah-title font-bold text-base sm:text-xl text-[#0F2E26] dark:text-[#F6F2E9] leading-relaxed">
              صَدَقَةٌ جَارِيَةٌ عَنْ رُوحِ المَرْحُومِ بِإِذْنِ اللهِ:
            </h1>
            <h2 className="font-surah-title font-bold text-xl sm:text-3xl text-[#C59B27] dark:text-[#D4AF47] mt-2 py-1.5 tracking-wide border-y border-[#D8D1C0] dark:border-[#243B34] whitespace-nowrap">
              رَمَضَان أَحْمَد الشَّدَّاد
            </h2>
            <p className="font-surah-title text-sm sm:text-lg text-[#0F2E26] dark:text-[#F6F2E9] mt-2 font-medium">
              غَفَرَ اللهُ لَهُ وَرَحِمَهُ وَأَسْكَنَهُ فَسِيحَ جَنَّاتِهِ
            </p>
          </div>

          <p className="text-xs text-[#545149] dark:text-[#B8B3A6] leading-relaxed font-sans px-2">
            اللهم اجعل كل حرفٍ يُقرأ في هذا المصحف نوراً له في قبره، ومغفرةً لذنوبه، ورفعةً في درجاته، وجزاه الله عنّا خير الجزاء.
          </p>
        </div>

        {/* مؤشر الدخول التلقائي */}
        <div className="mt-6 pt-4 border-t border-[#D8D1C0] dark:border-[#243B34] flex items-center justify-between text-[11px] text-[#545149] dark:text-[#B8B3A6]">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#059669] animate-ping" />
            جاري فتح المصحف...
          </span>
          <span className="text-[#059669] dark:text-[#D4AF47] font-semibold hover:underline">
            اضغط للمتابعة فوراً ↵
          </span>
        </div>
      </div>

      {/* وسم التطبيق في الأسفل */}
      <div className="mt-8 text-center text-xs text-[#545149] dark:text-[#B8B3A6]">
        روح وريحان: القرآن الكريم بدون انترنت
      </div>
    </div>
  );
};
