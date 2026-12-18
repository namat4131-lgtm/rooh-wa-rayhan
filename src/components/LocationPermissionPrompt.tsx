import React, { useState, useEffect, useRef } from 'react';
import {
  LocateFixed,
  MapPin,
  ShieldCheck,
  Loader2,
  AlertCircle,
  RefreshCw,
  X,
} from 'lucide-react';
import { backStack } from '../utils/backStack';
import {
  SavedLocationChoice,
  LocationErrorGuidance,
  getLocationErrorGuidance,
  requestLocalBrowserGeolocation,
  saveGpsLocationLocally,
} from '../utils/locationManager';
import { GlobalLocationPicker } from './GlobalLocationPicker';

interface LocationPermissionPromptProps {
  onLocationResolved: (choice: SavedLocationChoice) => void;
  onClose?: () => void;
}

/**
 * نافذة طلب إذن الموقع عند أول فتح لقسم القبلة أو مواقيت الصلاة فقط.
 * - لا يُطلب الموقع عند فتح التطبيق، ولا تُرسل الإحداثيات لأي جهة خارجية.
 * - عند الرفض أو إغلاق GPS يشرح السبب بخطوات قصيرة مع زري «إعادة طلب الموقع» و«الاختيار اليدوي».
 */
export const LocationPermissionPrompt: React.FC<LocationPermissionPromptProps> = ({
  onLocationResolved,
  onClose,
}) => {
  const [step, setStep] = useState<'ask' | 'error' | 'manual'>('ask');
  const [isLoadingGps, setIsLoadingGps] = useState(false);
  const [errorGuidance, setErrorGuidance] = useState<LocationErrorGuidance | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const unregister = backStack.register(() => {
      if (onCloseRef.current) {
        onCloseRef.current();
        return true;
      }
      return false;
    });
    return unregister;
  }, []);

  useEffect(() => {
    if (!onClose) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseRef.current?.();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const handleAllowGps = async () => {
    setIsLoadingGps(true);
    setErrorGuidance(null);

    const res = await requestLocalBrowserGeolocation();
    setIsLoadingGps(false);

    if (res.ok) {
      try { localStorage.setItem('rwr_location_permission_v1', 'granted'); } catch {}
      const saved = saveGpsLocationLocally(res.lat, res.lng, res.accuracyMeters);
      onLocationResolved(saved);
      return;
    }

    try { localStorage.setItem('rwr_location_permission_v1', 'denied'); } catch {}
    setErrorGuidance(getLocationErrorGuidance(res.reason));
    setStep('error');
  };

  const handleDeclineToManual = () => {
    try { localStorage.setItem('rwr_location_permission_v1', 'declined_manual'); } catch {}
    setErrorGuidance(null);
    setStep('manual');
  };

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-labelledby="location-prompt-title"
      data-testid="location-permission-prompt"
      onClick={() => {
        if (onClose) onClose();
      }}
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 pt-[max(1rem,env(safe-area-inset-top,0px))] pb-[max(1rem,env(safe-area-inset-bottom,0px))] bg-black/45 backdrop-blur-xs animate-fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md rounded-[28px] border p-5 sm:p-6 space-y-4 shadow-2xl max-h-[calc(100dvh-env(safe-area-inset-top,0px)-env(safe-area-inset-bottom,0px)-2rem)] overflow-y-auto"
        style={{
          backgroundColor: 'var(--theme-surface)',
          borderColor: 'var(--theme-border)',
          color: 'var(--theme-text)',
        }}
      >
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة تحديد الموقع"
            className="absolute left-3.5 top-3.5 w-9 h-9 rounded-xl border flex items-center justify-center transition-colors cursor-pointer rwr-focus"
            style={{
              backgroundColor: 'var(--theme-surface-alt)',
              borderColor: 'var(--theme-border)',
              color: 'var(--theme-text-muted)',
            }}
          >
            <X className="w-4 h-4" />
          </button>
        )}
        <div className={`flex items-start gap-3 ${onClose ? 'pl-10' : ''}`}>
          <div
            className="w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0"
            style={{
              backgroundColor:
                step === 'error' ? 'var(--theme-accent-soft)' : 'var(--theme-primary-soft)',
              borderColor: 'var(--theme-border)',
              color: step === 'error' ? 'var(--theme-accent-strong)' : 'var(--theme-primary)',
            }}
          >
            {step === 'error' ? (
              <AlertCircle className="w-6 h-6" />
            ) : step === 'ask' ? (
              <LocateFixed className="w-6 h-6" />
            ) : (
              <MapPin className="w-6 h-6" />
            )}
          </div>

          <div className="space-y-1">
            <h3
              id="location-prompt-title"
              className="font-surah-title font-bold text-xl leading-snug"
              style={{ color: 'var(--theme-text-heading)' }}
            >
              {step === 'error' && errorGuidance
                ? errorGuidance.title
                : step === 'manual'
                  ? 'الاختيار اليدوي للموقع'
                  : 'تحديد الموقع'}
            </h3>
            <p className="text-sm font-semibold leading-relaxed" style={{ color: 'var(--theme-text)' }}>
              {step === 'error' && errorGuidance
                ? errorGuidance.summary
                : 'نحتاج موقعك لتحديد اتجاه القبلة ومواقيت الصلاة بدقة'}
            </p>
          </div>
        </div>

        {/* شرح خطوات التفعيل عند رفض الموقع أو إغلاق GPS */}
        {step === 'error' && errorGuidance && (
          <div
            className="rounded-2xl border p-3.5 space-y-2.5"
            style={{
              backgroundColor: 'var(--theme-accent-soft)',
              borderColor: 'var(--theme-accent)',
            }}
          >
            <ol className="space-y-1.5 text-xs sm:text-[13px] leading-relaxed list-decimal list-inside">
              {errorGuidance.steps.map((s, idx) => (
                <li key={idx} style={{ color: 'var(--theme-text-heading)' }}>
                  {s}
                </li>
              ))}
            </ol>
          </div>
        )}

        <div
          className="rounded-2xl border px-3.5 py-2.5 flex items-center gap-2 text-xs font-medium"
          style={{
            backgroundColor: 'var(--theme-surface-alt)',
            borderColor: 'var(--theme-border)',
            color: 'var(--theme-text-muted)',
          }}
        >
          <ShieldCheck className="w-4 h-4 shrink-0" style={{ color: 'var(--theme-primary)' }} />
          <span>يُستخدم موقعك محلياً على جهازك فقط ولا يُرسل إلى أي جهة خارجية.</span>
        </div>

        {step === 'ask' && (
          <div className="flex flex-col gap-2.5 pt-1">
            <button
              type="button"
              data-testid="location-prompt-allow-gps"
              onClick={handleAllowGps}
              disabled={isLoadingGps}
              className="w-full min-h-[46px] px-4 py-2.5 rounded-2xl inline-flex items-center justify-center gap-2 text-sm font-extrabold transition-all active:scale-[0.98] cursor-pointer rwr-focus disabled:opacity-60"
              style={{
                backgroundColor: 'var(--theme-primary)',
                color: '#FFFFFF',
              }}
            >
              {isLoadingGps ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <LocateFixed className="w-4 h-4" />
              )}
              <span>{isLoadingGps ? 'جاري تحديد موقعك...' : 'موافق — تحديد موقعي تلقائياً'}</span>
            </button>

            <button
              type="button"
              data-testid="location-prompt-decline-manual"
              onClick={handleDeclineToManual}
              disabled={isLoadingGps}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-2xl border inline-flex items-center justify-center gap-2 text-sm font-bold transition-colors active:scale-[0.98] cursor-pointer rwr-focus"
              style={{
                backgroundColor: 'var(--theme-reading-bg)',
                borderColor: 'var(--theme-border)',
                color: 'var(--theme-text-heading)',
              }}
            >
              <MapPin className="w-4 h-4" />
              <span>الاختيار اليدوي للدولة والمحافظة والمدينة</span>
            </button>
          </div>
        )}

        {step === 'error' && (
          <div className="flex flex-col sm:flex-row items-stretch gap-2.5 pt-1">
            <button
              type="button"
              data-testid="location-prompt-retry-gps"
              onClick={handleAllowGps}
              disabled={isLoadingGps}
              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-2xl inline-flex items-center justify-center gap-2 text-sm font-extrabold transition-all active:scale-[0.98] cursor-pointer rwr-focus disabled:opacity-60"
              style={{
                backgroundColor: 'var(--theme-primary)',
                color: '#FFFFFF',
              }}
            >
              {isLoadingGps ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
              <span>إعادة طلب الموقع</span>
            </button>

            <button
              type="button"
              data-testid="location-prompt-choose-manual"
              onClick={handleDeclineToManual}
              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-2xl border inline-flex items-center justify-center gap-2 text-sm font-bold transition-colors active:scale-[0.98] cursor-pointer rwr-focus"
              style={{
                backgroundColor: 'var(--theme-reading-bg)',
                borderColor: 'var(--theme-border)',
                color: 'var(--theme-text-heading)',
              }}
            >
              <MapPin className="w-4 h-4" />
              <span>الاختيار اليدوي</span>
            </button>
          </div>
        )}

        {step === 'manual' && (
          <div className="space-y-3 pt-1 max-h-[60dvh] overflow-y-auto px-0.5">
            <GlobalLocationPicker
              initialCountryCode="SA"
              compact
              showGpsButton={false}
              saveButtonLabel="حفظ هذا الموقع"
              onResolved={onLocationResolved}
            />

            <button
              type="button"
              onClick={handleAllowGps}
              disabled={isLoadingGps}
              className="w-full min-h-[42px] px-3.5 py-2 rounded-2xl border inline-flex items-center justify-center gap-1.5 text-xs font-bold cursor-pointer rwr-focus disabled:opacity-60"
              style={{
                backgroundColor: 'var(--theme-surface-alt)',
                borderColor: 'var(--theme-border)',
                color: 'var(--theme-text-heading)',
              }}
            >
              {isLoadingGps ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
              <span>إعادة طلب الموقع التلقائي (GPS)</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
