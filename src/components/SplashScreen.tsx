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
      className={`fixed inset-0 z-[120] flex flex-col items-center justify-center px-6 pt-[env(safe-area-inset-top,0px)] pb-[env(safe-area-inset-bottom,0px)] text-center transition-opacity duration-250 ${
        isFadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{
        backgroundColor: 'var(--theme-bg)',
        color: 'var(--theme-text)',
      }}
    >
      <img
        src="/logo.png"
        alt="شعار تطبيق روح وريحان"
        referrerPolicy="no-referrer"
        className="w-36 h-36 sm:w-44 sm:h-44 rounded-full object-cover border-2 mb-6"
        style={{ borderColor: 'var(--theme-accent)' }}
      />

      <p
        className="font-surah-title font-bold text-xl sm:text-2xl leading-[1.9] max-w-sm"
        style={{ color: 'var(--theme-text-heading)' }}
      >
        صدقة جارية لوجه الله عز وجل عن رمضان أحمد الشداد رحمه الله
      </p>
    </div>
  );
};
