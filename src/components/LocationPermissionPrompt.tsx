import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  LocateFixed,
  MapPin,
  ShieldCheck,
  Loader2,
  AlertCircle,
  Check,
  RefreshCw,
  X,
} from 'lucide-react';
import { backStack } from '../utils/backStack';
import { ARAB_COUNTRIES } from '../data/arabLocations';
import {
  SavedLocationChoice,
  LocationErrorGuidance,
  getLocationErrorGuidance,
  requestLocalBrowserGeolocation,
  saveGpsLocationLocally,
  saveManualArabLocationLocally,
} from '../utils/locationManager';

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

  const [countryId, setCountryId] = useState<string>(ARAB_COUNTRIES[0].id);
  const [governorateId, setGovernorateId] = useState<string>(
    ARAB_COUNTRIES[0].governorates[0].id
  );
  const [cityId, setCityId] = useState<string>(
    ARAB_COUNTRIES[0].governorates[0].cities[0].id
  );

  const selectedCountry = useMemo(
    () => ARAB_COUNTRIES.find((c) => c.id === countryId) || ARAB_COUNTRIES[0],
    [countryId]
  );

  const selectedGovernorate = useMemo(
    () =>
      selectedCountry.governorates.find((g) => g.id === governorateId) ||
      selectedCountry.governorates[0],
    [selectedCountry, governorateId]
  );

  const handleAllowGps = async () => {
    setIsLoadingGps(true);
    setErrorGuidance(null);

    const res = await requestLocalBrowserGeolocation();
    setIsLoadingGps(false);

    if (res.ok) {
      const saved = saveGpsLocationLocally(res.lat, res.lng);
      onLocationResolved(saved);
      return;
    }

    setErrorGuidance(getLocationErrorGuidance(res.reason));
    setStep('error');
  };

  const handleDeclineToManual = () => {
    setErrorGuidance(null);
    setStep('manual');
  };

  const handleCountryChange = (nextCountryId: string) => {
    const c = ARAB_COUNTRIES.find((item) => item.id === nextCountryId);
    if (!c) return;
    setCountryId(c.id);
    setGovernorateId(c.governorates[0].id);
    setCityId(c.governorates[0].cities[0].id);
  };

  const handleGovernorateChange = (nextGovId: string) => {
    const g = selectedCountry.governorates.find((item) => item.id === nextGovId);
    if (!g) return;
    setGovernorateId(g.id);
    setCityId(g.cities[0].id);
  };

  const handleSaveManual = () => {
    const saved = saveManualArabLocationLocally(countryId, governorateId, cityId);
    onLocationResolved(saved);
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
          <div className="space-y-3 pt-1">
            <label className="block space-y-1">
              <span className="block text-xs font-bold" style={{ color: 'var(--theme-text-muted)' }}>
                ١. الدولة العربية
              </span>
              <select
                value={countryId}
                onChange={(e) => handleCountryChange(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border px-3 py-2 text-sm font-semibold rwr-focus cursor-pointer"
                style={{
                  backgroundColor: 'var(--theme-reading-bg)',
                  borderColor: 'var(--theme-border)',
                  color: 'var(--theme-text-heading)',
                }}
              >
                {ARAB_COUNTRIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="block text-xs font-bold" style={{ color: 'var(--theme-text-muted)' }}>
                ٢. المحافظة / المنطقة
              </span>
              <select
                value={governorateId}
                onChange={(e) => handleGovernorateChange(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border px-3 py-2 text-sm font-semibold rwr-focus cursor-pointer"
                style={{
                  backgroundColor: 'var(--theme-reading-bg)',
                  borderColor: 'var(--theme-border)',
                  color: 'var(--theme-text-heading)',
                }}
              >
                {selectedCountry.governorates.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="block text-xs font-bold" style={{ color: 'var(--theme-text-muted)' }}>
                ٣. المدينة
              </span>
              <select
                value={cityId}
                onChange={(e) => setCityId(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border px-3 py-2 text-sm font-semibold rwr-focus cursor-pointer"
                style={{
                  backgroundColor: 'var(--theme-reading-bg)',
                  borderColor: 'var(--theme-border)',
                  color: 'var(--theme-text-heading)',
                }}
              >
                {selectedGovernorate.cities.map((ct) => (
                  <option key={ct.id} value={ct.id}>
                    {ct.name}
                  </option>
                ))}
              </select>
            </label>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                data-testid="location-prompt-save-manual"
                onClick={handleSaveManual}
                className="flex-1 min-h-[44px] px-4 py-2 rounded-2xl inline-flex items-center justify-center gap-2 text-sm font-extrabold transition-all active:scale-[0.98] cursor-pointer rwr-focus"
                style={{
                  backgroundColor: 'var(--theme-primary)',
                  color: '#FFFFFF',
                }}
              >
                <Check className="w-4 h-4" />
                <span>حفظ الاختيار</span>
              </button>

              <button
                type="button"
                onClick={handleAllowGps}
                disabled={isLoadingGps}
                className="min-h-[44px] px-3.5 py-2 rounded-2xl border inline-flex items-center justify-center gap-1.5 text-xs font-bold cursor-pointer rwr-focus"
                style={{
                  backgroundColor: 'var(--theme-surface-alt)',
                  borderColor: 'var(--theme-border)',
                  color: 'var(--theme-text-heading)',
                }}
                title="إعادة طلب الموقع عبر GPS"
              >
                <RefreshCw className="w-4 h-4" />
                <span>إعادة طلب الموقع</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
