import React, { useEffect, useState } from 'react';

interface SplashScreenProps {
  onFinish: () => void;
}

/**
 * شاشة بداية هادئة تعرض شعار التطبيق وعبارة الصدقة الجارية لمدة ثانيتين ثم تختفي تلقائياً
 */
export const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish }) => {
  const [isFadingOut, setIsFadingOut] = useState(false);

  useEffect(() => {
    const fadeTimer = setTimeout(() => {
      setIsFadingOut(true);
    }, 1750);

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
      className={`fixed inset-0 z-[120] flex flex-col items-center justify-center px-6 text-center transition-opacity duration-250 ${
        isFadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{
        backgroundColor: 'var(--theme-bg)',
        color: 'var(--theme-text)',
      }}
    >
      <div className="flex flex-col items-center max-w-sm space-y-6">
        <div
          className="w-36 h-36 sm:w-44 sm:h-44 rounded-full overflow-hidden border-2 shadow-xl"
          style={{
            borderColor: 'var(--theme-accent)',
            backgroundColor: 'var(--theme-surface)',
          }}
        >
          <img
            src="/logo.png"
            alt="شعار تطبيق روح وريحان"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover scale-[1.06]"
          />
        </div>

        <p
          className="font-surah-title font-bold text-xl sm:text-2xl leading-[1.9]"
          style={{ color: 'var(--theme-text-heading)' }}
        >
          صدقة جارية لوجه الله عز وجل عن رمضان أحمد الشداد رحمه الله
        </p>
      </div>
    </div>
  );
};
