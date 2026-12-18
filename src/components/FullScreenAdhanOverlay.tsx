import React, { useEffect, useRef } from 'react';
import { Volume2, Square, Play, MapPin, Clock, BellRing } from 'lucide-react';
import { backStack } from '../utils/backStack';

const APP_LOGO_SRC = '/logo.png';

export interface FullScreenAdhanOverlayProps {
  prayerName: string;
  prayerTimeAr: string;
  cityName: string;
  voiceName: string;
  countryGroup: string;
  isPlaying: boolean;
  autoplayBlocked?: boolean;
  onStop: () => void;
  onReplay: () => void;
}

export const FullScreenAdhanOverlay: React.FC<FullScreenAdhanOverlayProps> = ({
  prayerName,
  prayerTimeAr,
  cityName,
  voiceName,
  countryGroup,
  isPlaying,
  autoplayBlocked = false,
  onStop,
  onReplay,
}) => {
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);
  const onStopRef = useRef(onStop);
  onStopRef.current = onStop;

  useEffect(() => {
    return backStack.register(() => {
      onStopRef.current();
      return true;
    });
  }, []);

  // إبقاء الشاشة مضاءة أثناء عرض تنبيه الأذان الكامل
  useEffect(() => {
    let active = true;
    const requestWakeLock = async () => {
      try {
        if (typeof navigator !== 'undefined' && 'wakeLock' in navigator) {
          const lock = await navigator.wakeLock.request('screen');
          if (active) {
            wakeLockRef.current = lock;
          } else {
            await lock.release();
          }
        }
      } catch {
        // المتصفح لا يدعم Wake Lock أو الشاشة غير نشطة
      }
    };

    void requestWakeLock();

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onStop();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      active = false;
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
    };
  }, [onStop]);

  return (
    <div
      dir="rtl"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="fullscreen-adhan-title"
      data-testid="fullscreen-adhan-overlay"
      data-safe-area-managed="true"
      className="fixed inset-0 z-[100] flex flex-col items-center justify-between pt-[max(2rem,env(safe-area-inset-top,0px))] pb-[max(2rem,env(safe-area-inset-bottom,0px))] pl-[max(1.5rem,env(safe-area-inset-left,0px))] pr-[max(1.5rem,env(safe-area-inset-right,0px))] overflow-y-auto animate-fade-in"
      style={{
        background:
          'radial-gradient(circle at 50% 20%, var(--theme-primary-soft) 0%, var(--theme-bg) 58%, var(--theme-surface-muted) 100%)',
        color: 'var(--theme-text)',
      }}
    >
      {/* الترويسة العلوية */}
      <div className="flex flex-col items-center gap-2 text-center">
        <div
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border text-xs sm:text-sm font-bold"
          style={{
            backgroundColor: 'var(--theme-surface)',
            borderColor: 'var(--theme-border)',
            color: 'var(--theme-primary)',
          }}
        >
          <BellRing className={`w-4 h-4 ${isPlaying ? 'animate-pulse' : ''}`} />
          <span>الله أكبر — حان الآن موعد الأذان</span>
        </div>
      </div>

      {/* القلب الرئيسي: الشعار + اسم الصلاة + الوقت + المؤذن */}
      <div className="w-full max-w-md flex flex-col items-center text-center my-6">
        {/* الشعار داخل إطار هادئ نابض أثناء تشغيل الصوت */}
        <div className="relative mb-6 flex items-center justify-center">
          {isPlaying && (
            <span
              className="absolute inset-[-12px] rounded-full border-2 opacity-35 animate-ping"
              style={{ borderColor: 'var(--theme-primary)' }}
              aria-hidden="true"
            />
          )}
          <div
            className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden border-2 shadow-lg"
            style={{
              borderColor: 'var(--theme-accent)',
              backgroundColor: 'var(--theme-surface)',
            }}
          >
            <img
              src={APP_LOGO_SRC}
              alt="شعار روح وريحان"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover scale-[1.06]"
            />
          </div>
        </div>

        {/* اسم الصلاة */}
        <p
          className="text-sm sm:text-base font-bold mb-1"
          style={{ color: 'var(--theme-text-muted)' }}
        >
          نداء الصلاة
        </p>
        <h2
          id="fullscreen-adhan-title"
          className="font-surah-title font-bold text-4xl sm:text-5xl leading-[1.5] mb-4"
          style={{ color: 'var(--theme-primary)' }}
        >
          صلاة {prayerName}
        </h2>

        {/* وقت الصلاة */}
        <div
          className="w-full rounded-3xl border px-6 py-4 mb-4 shadow-sm flex flex-col items-center gap-1.5"
          style={{
            backgroundColor: 'var(--theme-surface)',
            borderColor: 'var(--theme-border)',
          }}
        >
          <div
            className="flex items-center gap-1.5 text-xs font-bold"
            style={{ color: 'var(--theme-text-muted)' }}
          >
            <Clock className="w-3.5 h-3.5" style={{ color: 'var(--theme-accent-strong)' }} />
            <span>وقت الصلاة</span>
          </div>
          <p
            className="text-3xl sm:text-4xl font-extrabold tracking-wide tabular-nums"
            style={{ color: 'var(--theme-text)' }}
          >
            {prayerTimeAr}
          </p>
          <div
            className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs sm:text-sm font-semibold pt-1"
            style={{ color: 'var(--theme-text-muted)' }}
          >
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" style={{ color: 'var(--theme-primary)' }} />
              {cityName}
            </span>
            <span aria-hidden="true">•</span>
            <span className="inline-flex items-center gap-1">
              <Volume2 className="w-3.5 h-3.5" style={{ color: 'var(--theme-accent-strong)' }} />
              {voiceName} ({countryGroup})
            </span>
          </div>
        </div>

        {/* تنبيه لطيف في حال منع المتصفح التشغيل التلقائي */}
        {autoplayBlocked && !isPlaying && (
          <p
            className="text-xs font-semibold px-4 py-2 rounded-xl border mb-2"
            style={{
              backgroundColor: 'var(--theme-surface-muted)',
              borderColor: 'var(--theme-border)',
              color: 'var(--theme-text-muted)',
            }}
          >
            اضغط «تشغيل الأذان» أدناه للاستماع فوراً إذا كتم النظام التشغيل التلقائي.
          </p>
        )}
      </div>

      {/* أزرار التحكم السفلية: زر الإيقاف البارز + زر إعادة التشغيل عند التوقف */}
      <div className="w-full max-w-sm flex flex-col gap-3">
        {!isPlaying && (
          <button
            type="button"
            onClick={onReplay}
            className="w-full min-h-[54px] rounded-2xl border font-extrabold text-base flex items-center justify-center gap-2.5 shadow-sm transition-transform active:scale-[0.98] cursor-pointer"
            style={{
              backgroundColor: 'var(--theme-surface)',
              borderColor: 'var(--theme-primary)',
              color: 'var(--theme-primary)',
            }}
          >
            <Play className="w-5 h-5 fill-current" />
            <span>تشغيل الأذان</span>
          </button>
        )}

        <button
          type="button"
          data-testid="fullscreen-adhan-stop-btn"
          onClick={onStop}
          className="w-full min-h-[60px] rounded-2xl font-extrabold text-lg flex items-center justify-center gap-2.5 shadow-md transition-transform active:scale-[0.98] cursor-pointer"
          style={{
            backgroundColor: 'var(--theme-primary)',
            color: '#FFFFFF',
          }}
        >
          <Square className="w-5 h-5 fill-current" />
          <span>إيقاف الأذان</span>
        </button>

        <p
          className="text-center text-[11px] font-medium"
          style={{ color: 'var(--theme-text-muted)' }}
        >
          تطبيق روح وريحان — اللهم رب هذه الدعوة التامة والصلاة القائمة
        </p>
      </div>
    </div>
  );
};
