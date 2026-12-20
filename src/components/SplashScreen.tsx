import React, { useEffect, useState } from 'react';
import { DEDICATION_NAME_VOCALIZED } from '../data/dedication';

interface SplashScreenProps {
  onFinish: () => void;
}

/**
 * شاشة افتتاح واحدة موحّدة بالهوية الخضراء والذهبية الهادئة:
 * تجمع الشعار الأصلي واسم التطبيق وبطاقة الإهداء/الدعاء في طبقة واحدة متكاملة
 * بانتقال مباشر سلس للرئيسية خلال ثانيتين كحد أقصى.
 */
export const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish }) => {
  const [isFadingOut, setIsFadingOut] = useState(false);

  useEffect(() => {
    const fadeTimer = setTimeout(() => {
      setIsFadingOut(true);
    }, 1650);

    const finishTimer = setTimeout(() => {
      onFinish();
    }, 2000);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(finishTimer);
    };
  }, [onFinish]);

  return (
    <div
      dir="rtl"
      data-testid="app-splash-screen"
      className={`fixed inset-0 z-[120] flex flex-col items-center justify-center overflow-hidden transition-opacity duration-350 ease-out ${
        isFadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{
        background:
          'radial-gradient(circle at 50% 24%, #1B543E 0%, #103A2B 52%, #0A261C 100%)',
        color: '#F7F1E1',
        paddingTop: 'calc(1.25rem + var(--rwr-safe-top, 0px))',
        paddingBottom: 'calc(1.25rem + var(--rwr-safe-bottom, 0px))',
        paddingLeft: 'calc(1.25rem + var(--rwr-safe-left, 0px))',
        paddingRight: 'calc(1.25rem + var(--rwr-safe-right, 0px))',
      }}
    >
      {/* إطار ذهبي رقيق داخلي موحّد مع الخلفية */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed rounded-[24px] border"
        style={{
          top: 'calc(0.75rem + var(--rwr-safe-top, 0px))',
          bottom: 'calc(0.75rem + var(--rwr-safe-bottom, 0px))',
          left: 'calc(0.75rem + var(--rwr-safe-left, 0px))',
          right: 'calc(0.75rem + var(--rwr-safe-right, 0px))',
          borderColor: 'rgba(209, 174, 98, 0.28)',
        }}
      />

      <div className="relative z-10 w-full max-w-[22rem] flex flex-col items-center text-center gap-5 sm:gap-6">
        {/* الشعار الأصلي الموحّد — بلا دائرة فارغة منفصلة */}
        <div className="flex flex-col items-center gap-3">
          <img
            src="/splash-logo.webp"
            alt="شعار تطبيق روح وريحان"
            width={168}
            height={168}
            decoding="sync"
            fetchPriority="high"
            className="w-32 h-32 sm:w-40 sm:h-40 rounded-full object-cover shadow-[0_14px_38px_rgba(0,0,0,0.34)] ring-2 ring-[#D1AE62]/70"
          />

          <div className="space-y-1">
            <h1
              className="font-surah-title font-bold tracking-normal leading-tight"
              style={{
                color: '#F3DFB0',
                fontSize: 'clamp(1.9rem, 7vw, 2.5rem)',
              }}
            >
              رَوْحٌ وَرَيْحَانٌ
            </h1>
            <p
              className="text-xs sm:text-[13px] font-medium"
              style={{ color: 'rgba(247, 241, 225, 0.78)' }}
            >
              القرآن الكريم · الأذكار · الحديث · المواقيت والقبلة
            </p>
          </div>
        </div>

        {/* فاصل زخرفي ذهبي رقيق */}
        <div className="flex items-center justify-center gap-2.5 w-40" aria-hidden="true">
          <span className="h-px flex-1 bg-[#D1AE62]/45" />
          <span className="w-1.5 h-1.5 rotate-45 bg-[#D1AE62]/85" />
          <span className="h-px flex-1 bg-[#D1AE62]/45" />
        </div>

        {/* بطاقة الإهداء والدعاء مدمجة في نفس شاشة الافتتاح */}
        <div
          className="w-full rounded-[22px] border px-5 py-4 sm:px-6 sm:py-5 space-y-2.5"
          style={{
            backgroundColor: 'rgba(255, 252, 244, 0.06)',
            borderColor: 'rgba(209, 174, 98, 0.34)',
            backdropFilter: 'blur(6px)',
          }}
        >
          <p
            className="text-[11px] font-bold tracking-wide"
            style={{ color: '#DFBA63' }}
          >
            إهداءٌ وصدقةٌ جارية
          </p>

          <p
            className="font-surah-title font-bold text-lg sm:text-[1.28rem] leading-[1.75]"
            style={{ color: '#FAF4E6' }}
          >
            صدقة جارية لوجه الله عز وجل
            <br />
            عن <span className="whitespace-nowrap">{DEDICATION_NAME_VOCALIZED}</span> رحمه الله
          </p>

          <p
            className="text-xs sm:text-[13px] leading-[1.8]"
            style={{ color: 'rgba(247, 241, 225, 0.82)' }}
          >
            اللهم اغفر له وارحمه وعافه واعف عنه وأكرم نزله ووسع مدخله واجعل هذا العمل
            نورًا له في قبره وذخرًا له في ميزان حسناته
          </p>
        </div>
      </div>
    </div>
  );
};
