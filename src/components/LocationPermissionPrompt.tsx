import React, { useState, useEffect, useRef } from 'react';
import {
  LocateFixed,
  MapPin,
  Loader2,
  AlertCircle,
  RefreshCw,
  X,
  Search,
} from 'lucide-react';
import { backStack } from '../utils/backStack';
import {
  SavedLocationChoice,
  LocationErrorGuidance,
  getLocationErrorGuidance,
  requestLocalBrowserGeolocation,
  resolveAndSaveGpsLocation,
  getSavedLocationChoice,
} from '../utils/locationManager';
import { GlobalLocationPicker } from './GlobalLocationPicker';

interface LocationPermissionPromptProps {
  onLocationResolved: (choice: SavedLocationChoice) => void;
  onClose?: () => void;
}

/**
 * نافذة اختيار المدينة ومواقيت الصلاة الدقيقة المطابقة للنموذج المطلوب.
 */
export const LocationPermissionPrompt: React.FC<LocationPermissionPromptProps> = ({
  onLocationResolved,
  onClose,
}) => {
  const [step, setStep] = useState<'ask' | 'error' | 'manual'>('ask');
  const [isLoadingGps, setIsLoadingGps] = useState(false);
  const [errorGuidance, setErrorGuidance] = useState<LocationErrorGuidance | null>(null);
  const [savedLoc] = useState(() => getSavedLocationChoice());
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

  const handleAllowGps = async () => {
    setIsLoadingGps(true);
    setErrorGuidance(null);

    const res = await requestLocalBrowserGeolocation();
    if (res.ok) {
      try { localStorage.setItem('rwr_location_permission_v1', 'granted'); } catch {}
      const saved = await resolveAndSaveGpsLocation(res.lat, res.lng, res.accuracyMeters);
      setIsLoadingGps(false);
      onLocationResolved(saved);
      return;
    }

    setIsLoadingGps(false);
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
      data-safe-area-managed="true"
      onClick={() => {
        if (onClose) onClose();
      }}
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 pt-[max(1rem,var(--rwr-safe-top,0px))] pb-[max(1.5rem,var(--rwr-safe-bottom,0px))] pl-[max(1rem,var(--rwr-safe-left,0px))] pr-[max(1rem,var(--rwr-safe-right,0px))] bg-black/50 backdrop-blur-xs animate-fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md rounded-[28px] border p-6 space-y-5 shadow-2xl max-h-[calc(100dvh-var(--rwr-safe-top,0px)-var(--rwr-safe-bottom,0px)-2rem)] overflow-y-auto"
        style={{
          backgroundColor: '#FAF7F0',
          borderColor: '#D8D1C0',
          color: '#16221B',
        }}
      >
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="absolute left-4 top-4 w-8 h-8 rounded-full border border-[#D8D1C0] bg-white/80 hover:bg-white flex items-center justify-center text-[#4A5E50] transition-colors cursor-pointer shadow-2xs"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        {/* رأس النافذة: الشعار والعنوان والوصف */}
        <div className="text-center space-y-3 pt-2">
          <div className="flex justify-center">
            <img src="/logo.png" alt="روح وريحان" className="w-12 h-12 object-contain drop-shadow-sm" onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }} />
          </div>

          <div className="flex justify-center">
            <div className="w-14 h-14 rounded-full bg-[#E6F4EA] border border-[#C5E1A5] flex items-center justify-center text-[#1B6B3A] shadow-inner">
              <MapPin className="w-7 h-7" />
            </div>
          </div>

          <div className="space-y-1">
            <h3
              id="location-prompt-title"
              className="text-2xl font-bold font-surah-title text-[#0F3D2E]"
            >
              اختيار المدينة
            </h3>
            <p className="text-xs font-semibold text-[#4A5E50]">
              اختر مدينتك لعرض مواقيت الصلاة بدقة
            </p>
          </div>
        </div>

        {step === 'ask' && (
          <div className="space-y-4 pt-1">
            {/* زر استخدام موقعي GPS */}
            <button
              type="button"
              data-testid="location-prompt-allow-gps"
              onClick={handleAllowGps}
              disabled={isLoadingGps}
              className="w-full min-h-[50px] px-4 py-3 rounded-2xl bg-[#059669] hover:bg-[#047857] text-white text-sm font-extrabold flex items-center justify-between shadow-md transition-all active:scale-[0.98] cursor-pointer disabled:opacity-70"
            >
              <span className="flex items-center gap-2">
                {isLoadingGps ? <Loader2 className="w-5 h-5 animate-spin" /> : <LocateFixed className="w-5 h-5 text-[#FFD700]" />}
                <span>{isLoadingGps ? 'جاري تحديد الموقع...' : 'استخدام موقعي GPS'}</span>
              </span>
              <LocateFixed className="w-5 h-5 opacity-80" />
            </button>

            {/* زر البحث عن مدينة */}
            <button
              type="button"
              onClick={handleDeclineToManual}
              className="w-full min-h-[48px] px-4 py-3 rounded-2xl border border-[#D8D1C0] bg-white hover:bg-[#F3F7EE] text-[#4A5E50] text-sm font-bold flex items-center gap-2.5 transition-colors cursor-pointer shadow-2xs"
            >
              <Search className="w-4 h-4 text-[#059669]" />
              <span className="flex-1 text-right">ابحث عن مدينة...</span>
            </button>

            {/* بطاقة المدينة الحالية */}
            {savedLoc && (
              <div className="rounded-2xl border border-[#D8D1C0] bg-white p-3.5 flex items-center justify-between gap-3 shadow-2xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[#E6F4EA] flex items-center justify-center text-[#059669] shrink-0">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 text-right">
                    <p className="text-[11px] font-bold text-[#4A5E50]">المدينة الحالية</p>
                    <p className="text-xs font-extrabold text-[#0F3D2E] truncate">
                      {savedLoc.cityName}, {savedLoc.countryName}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleDeclineToManual}
                  className="px-3 py-1.5 rounded-xl border border-[#059669]/40 bg-[#E6F4EA]/60 hover:bg-[#E6F4EA] text-[#059669] text-xs font-extrabold shrink-0 cursor-pointer transition-colors"
                >
                  تغيير
                </button>
              </div>
            )}
          </div>
        )}

        {step === 'error' && (
          <div className="space-y-3 pt-1">
            {errorGuidance && (
              <div className="rounded-2xl border border-amber-300 bg-amber-50 p-3.5 space-y-2 text-xs text-amber-900">
                <p className="font-bold flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
                  <span>{errorGuidance.title}</span>
                </p>
                <p className="opacity-90">{errorGuidance.summary}</p>
                <ol className="list-decimal list-inside space-y-1 pr-1 text-[11.5px]">
                  {errorGuidance.steps.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ol>
              </div>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleAllowGps}
                disabled={isLoadingGps}
                className="flex-1 min-h-[46px] rounded-xl bg-[#059669] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {isLoadingGps ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                <span>إعادة المحاولة</span>
              </button>
              <button
                type="button"
                onClick={handleDeclineToManual}
                className="flex-1 min-h-[46px] rounded-xl border border-[#D8D1C0] bg-white text-[#0F3D2E] text-xs font-bold cursor-pointer"
              >
                الاختيار اليدوي
              </button>
            </div>
          </div>
        )}

        {step === 'manual' && (
          <div className="space-y-3 pt-1 max-h-[55dvh] overflow-y-auto">
            <GlobalLocationPicker
              initialCountryCode={savedLoc?.countryCode || 'SA'}
              compact
              showGpsButton={false}
              saveButtonLabel="حفظ هذه المدينة"
              onResolved={onLocationResolved}
            />
            <button
              type="button"
              onClick={() => setStep('ask')}
              className="w-full min-h-[40px] rounded-xl border border-[#D8D1C0] bg-white text-[#4A5E50] text-xs font-bold cursor-pointer"
            >
              العودة
            </button>
          </div>
        )}

        {/* زر تأجيل الآن */}
        {onClose && (
          <div className="pt-2 text-center">
            <button
              type="button"
              onClick={onClose}
              className="text-xs font-bold text-[#4A5E50] hover:text-[#0F3D2E] underline underline-offset-4 cursor-pointer transition-colors"
            >
              تأجيل الآن
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
