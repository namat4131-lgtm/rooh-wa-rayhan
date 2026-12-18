import React, { useState, useEffect } from 'react';
import { ArrowRight, RotateCcw, Vibrate, VolumeX, CheckCircle2, Info } from 'lucide-react';

interface TasbihViewProps {
  onBack: () => void;
}

interface DhikrOption {
  id: string;
  label: string;
  sublabel: string;
}

const DHIKR_OPTIONS: DhikrOption[] = [
  { id: 'subhanallah', label: 'سُبْحَانَ اللَّهِ', sublabel: 'تنزيه لله وتعظيم' },
  { id: 'alhamdulillah', label: 'الْحَمْدُ لِلَّهِ', sublabel: 'ثناء وشكر لله' },
  { id: 'allahuakbar', label: 'اللَّهُ أَكْبَرُ', sublabel: 'تكبير وتعظيم' },
  { id: 'lailahaillallah', label: 'لَا إِلَهَ إِلَّا اللَّهُ', sublabel: 'أفضل الذكر' },
  { id: 'istighfar', label: 'أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ', sublabel: 'استغفار وتوبة' },
  {
    id: 'subhanallah-wabihamdih',
    label: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ',
    sublabel: 'كلمتان حبيبتان إلى الرحمن',
  },
  {
    id: 'hawqalah',
    label: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ',
    sublabel: 'كنز من كنوز الجنة',
  },
  {
    id: 'salawat',
    label: 'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ',
    sublabel: 'الصلاة على النبي ﷺ',
  },
];

const TARGET_GOALS = [33, 100, 1000] as const;
type TargetGoal = (typeof TARGET_GOALS)[number];

interface TasbihStorageState {
  selectedDhikrId: string;
  target: TargetGoal;
  count: number;
  totalCount: number;
  vibrationEnabled: boolean;
}

const TASBIH_STORAGE_KEY = 'ruh_tasbih_state_v1';

function loadTasbihState(): TasbihStorageState {
  try {
    const raw = localStorage.getItem(TASBIH_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<TasbihStorageState>;
      const validTarget = TARGET_GOALS.includes(parsed.target as TargetGoal)
        ? (parsed.target as TargetGoal)
        : 33;
      const validDhikr = DHIKR_OPTIONS.some((d) => d.id === parsed.selectedDhikrId)
        ? (parsed.selectedDhikrId as string)
        : DHIKR_OPTIONS[0].id;
      return {
        selectedDhikrId: validDhikr,
        target: validTarget,
        count: typeof parsed.count === 'number' && parsed.count >= 0 ? parsed.count : 0,
        totalCount:
          typeof parsed.totalCount === 'number' && parsed.totalCount >= 0 ? parsed.totalCount : 0,
        vibrationEnabled: parsed.vibrationEnabled !== false,
      };
    }
  } catch {
    // fallback to defaults
  }

  return {
    selectedDhikrId: DHIKR_OPTIONS[0].id,
    target: 33,
    count: 0,
    totalCount: 0,
    vibrationEnabled: true,
  };
}

export const TasbihView: React.FC<TasbihViewProps> = ({ onBack }) => {
  const [state, setState] = useState<TasbihStorageState>(() => loadTasbihState());
  const [justCompleted, setJustCompleted] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(TASBIH_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage errors
    }
  }, [state]);

  const activeDhikr =
    DHIKR_OPTIONS.find((d) => d.id === state.selectedDhikrId) || DHIKR_OPTIONS[0];

  const handleTap = () => {
    setState((prev) => {
      const nextCount = prev.count + 1;
      const reachedGoal = nextCount === prev.target;

      if (prev.vibrationEnabled && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          if (reachedGoal) {
            navigator.vibrate([120, 60, 180]);
          } else {
            navigator.vibrate(16);
          }
        } catch {
          // ignore unsupported vibrate errors
        }
      }

      if (reachedGoal) {
        setJustCompleted(true);
        setTimeout(() => setJustCompleted(false), 3200);
      }

      return {
        ...prev,
        count: nextCount,
        totalCount: prev.totalCount + 1,
      };
    });
  };

  const handleReset = () => {
    setJustCompleted(false);
    setState((prev) => ({
      ...prev,
      count: 0,
    }));
  };

  const handleSelectTarget = (target: TargetGoal) => {
    setJustCompleted(false);
    setState((prev) => ({
      ...prev,
      target,
      count: prev.count >= target ? 0 : prev.count,
    }));
  };

  const handleSelectDhikr = (dhikrId: string) => {
    setJustCompleted(false);
    setState((prev) => ({
      ...prev,
      selectedDhikrId: dhikrId,
      count: 0,
    }));
  };

  // حساب نسبة التقدم لدائرة SVG
  const radius = 104;
  const circumference = 2 * Math.PI * radius;
  const progressRatio = Math.min(1, state.count / state.target);
  const strokeDashoffset = circumference * (1 - progressRatio);
  const completedRounds = Math.floor(state.count / state.target);

  return (
    <div dir="rtl" className="w-full max-w-2xl mx-auto px-4 sm:px-6 pt-5 pb-10 space-y-4">
      {/* شريط العنوان والرجوع */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[42px] px-3.5 rounded-xl border inline-flex items-center gap-2 text-sm font-bold transition-colors active:scale-95 cursor-pointer rwr-focus"
          style={{
            backgroundColor: 'var(--theme-surface)',
            borderColor: 'var(--theme-border)',
            color: 'var(--theme-text-heading)',
          }}
        >
          <ArrowRight className="w-4 h-4" />
          <span>الرئيسية</span>
        </button>

        <h2
          className="font-surah-title font-bold text-xl sm:text-2xl"
          style={{ color: 'var(--theme-text-heading)' }}
        >
          السبحة
        </h2>

        <span
          className="min-h-[38px] px-3 rounded-xl border inline-flex items-center text-xs font-bold tabular-nums"
          style={{
            backgroundColor: 'var(--theme-surface)',
            borderColor: 'var(--theme-border)',
            color: 'var(--theme-text-muted)',
          }}
          title="مجموع التسبيحات المحفوظة"
        >
          المجموع: {state.totalCount.toLocaleString('ar-EG')}
        </span>
      </div>

      {/* شريط اختيار الذكر */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {DHIKR_OPTIONS.map((dhikr) => {
          const isSelected = dhikr.id === state.selectedDhikrId;
          return (
            <button
              key={dhikr.id}
              type="button"
              onClick={() => handleSelectDhikr(dhikr.id)}
              className="min-h-[40px] px-3.5 py-2 rounded-xl border text-xs sm:text-[13px] font-bold whitespace-nowrap transition-colors cursor-pointer rwr-focus shrink-0"
              style={{
                backgroundColor: isSelected ? 'var(--theme-primary)' : 'var(--theme-surface)',
                borderColor: isSelected ? 'var(--theme-primary)' : 'var(--theme-border)',
                color: isSelected ? '#FFFFFF' : 'var(--theme-text)',
              }}
            >
              {dhikr.label}
            </button>
          );
        })}
      </div>

      {/* البطاقة الرئيسية للسبحة اللمسية */}
      <section
        aria-label="عداد التسبيح اللمسي"
        className="rounded-[28px] border p-5 sm:p-7 flex flex-col items-center gap-5 shadow-[0_10px_28px_-16px_rgba(20,30,22,0.14)]"
        style={{
          backgroundColor: 'var(--theme-surface)',
          borderColor: 'var(--theme-border)',
        }}
      >
        {/* الذكر المختار */}
        <div className="text-center space-y-1 max-w-md">
          <p
            className="font-surah-title font-bold text-2xl sm:text-[26px] leading-relaxed"
            style={{ color: 'var(--theme-text-heading)' }}
          >
            {activeDhikr.label}
          </p>
          <p className="text-xs font-semibold" style={{ color: 'var(--theme-text-muted)' }}>
            {activeDhikr.sublabel}
          </p>
        </div>

        {/* اختيار الهدف: 33 / 100 / 1000 */}
        <div
          className="inline-flex items-center gap-1.5 p-1 rounded-2xl border"
          style={{
            backgroundColor: 'var(--theme-reading-bg)',
            borderColor: 'var(--theme-border)',
          }}
          role="group"
          aria-label="اختيار هدف التسبيح"
        >
          {TARGET_GOALS.map((goal) => {
            const isSelected = state.target === goal;
            return (
              <button
                key={goal}
                type="button"
                onClick={() => handleSelectTarget(goal)}
                className="min-w-[66px] min-h-[38px] px-3.5 rounded-xl text-xs sm:text-sm font-extrabold tabular-nums transition-all cursor-pointer rwr-focus"
                style={{
                  backgroundColor: isSelected ? 'var(--theme-primary)' : 'transparent',
                  color: isSelected ? '#FFFFFF' : 'var(--theme-text-muted)',
                }}
              >
                {goal}
              </button>
            );
          })}
        </div>

        {/* الدائرة اللمسية الرئيسية مع حلقة التقدم */}
        <button
          type="button"
          data-testid="tasbih-tap-circle"
          onClick={handleTap}
          aria-label={`تسبيح — العدد الحالي ${state.count} من ${state.target}`}
          className="relative w-60 h-60 sm:w-64 sm:h-64 rounded-full flex items-center justify-center select-none transition-transform duration-100 active:scale-[0.95] cursor-pointer rwr-focus"
          style={{
            backgroundColor: 'var(--theme-reading-bg)',
            boxShadow: 'inset 0 2px 14px rgba(0,0,0,0.04), 0 12px 28px -16px rgba(20,40,28,0.22)',
          }}
        >
          <svg
            viewBox="0 0 240 240"
            className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
            aria-hidden="true"
          >
            <circle
              cx="120"
              cy="120"
              r={radius}
              fill="none"
              stroke="var(--theme-border)"
              strokeWidth="10"
            />
            <circle
              cx="120"
              cy="120"
              r={radius}
              fill="none"
              stroke={state.count >= state.target ? 'var(--theme-accent)' : 'var(--theme-primary)'}
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-all duration-200"
            />
          </svg>

          <div className="relative z-10 flex flex-col items-center justify-center text-center">
            <span
              className="text-5xl sm:text-6xl font-extrabold tabular-nums leading-none"
              style={{ color: 'var(--theme-text-heading)' }}
            >
              {state.count}
            </span>
            <span
              className="mt-2 text-xs sm:text-sm font-bold tabular-nums"
              style={{ color: 'var(--theme-primary)' }}
            >
              الهدف: {state.target}
            </span>
            <span
              className="mt-1 text-[11px] font-medium"
              style={{ color: 'var(--theme-text-muted)' }}
            >
              اضغط للتسبيح
            </span>
          </div>
        </button>

        {/* رسالة إتمام الهدف */}
        {justCompleted ? (
          <div
            className="px-4 py-2 rounded-2xl border inline-flex items-center gap-2 text-xs sm:text-sm font-extrabold animate-fade-in"
            style={{
              backgroundColor: 'var(--theme-primary-soft)',
              borderColor: 'var(--theme-primary)',
              color: 'var(--theme-primary)',
            }}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>تقبّل الله! أتممت {state.target} تسبيحة</span>
          </div>
        ) : completedRounds > 0 ? (
          <p className="text-xs font-bold tabular-nums" style={{ color: 'var(--theme-accent-strong)' }}>
            أتممت {completedRounds} {completedRounds === 1 ? 'دورة' : 'دورات'} من {state.target}
          </p>
        ) : null}

        {/* أزرار التصفير والاهتزاز */}
        <div className="w-full flex items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={handleReset}
            className="min-h-[42px] px-4 py-2 rounded-xl border inline-flex items-center gap-2 text-xs sm:text-sm font-bold transition-colors active:scale-95 cursor-pointer rwr-focus"
            style={{
              backgroundColor: 'var(--theme-surface-alt)',
              borderColor: 'var(--theme-border)',
              color: 'var(--theme-text-heading)',
            }}
          >
            <RotateCcw className="w-4 h-4" />
            <span>تصفير</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setState((prev) => ({
                ...prev,
                vibrationEnabled: !prev.vibrationEnabled,
              }))
            }
            className="min-h-[42px] px-4 py-2 rounded-xl border inline-flex items-center gap-2 text-xs sm:text-sm font-bold transition-colors active:scale-95 cursor-pointer rwr-focus"
            style={{
              backgroundColor: state.vibrationEnabled
                ? 'var(--theme-primary-soft)'
                : 'var(--theme-surface-alt)',
              borderColor: state.vibrationEnabled ? 'var(--theme-primary)' : 'var(--theme-border)',
              color: state.vibrationEnabled ? 'var(--theme-primary)' : 'var(--theme-text-muted)',
            }}
          >
            {state.vibrationEnabled ? (
              <Vibrate className="w-4 h-4" />
            ) : (
              <VolumeX className="w-4 h-4" />
            )}
            <span>{state.vibrationEnabled ? 'الاهتزاز مفعّل' : 'الاهتزاز متوقف'}</span>
          </button>
        </div>
      </section>

      {/* تنبيه لطيف وموثوق بأن التسبيح بالأصابع أفضل */}
      <aside
        aria-label="تذكير بسنة التسبيح بالأصابع"
        className="rounded-[22px] border p-4 flex items-start gap-3"
        style={{
          backgroundColor: 'var(--theme-surface-alt)',
          borderColor: 'var(--theme-border)',
        }}
      >
        <div
          className="w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 mt-0.5"
          style={{
            backgroundColor: 'var(--theme-surface)',
            borderColor: 'var(--theme-border)',
            color: 'var(--theme-accent-strong)',
          }}
        >
          <Info className="w-4 h-4" />
        </div>
        <div className="space-y-1">
          <p className="text-xs sm:text-[13.5px] font-extrabold" style={{ color: 'var(--theme-text-heading)' }}>
            تذكير: التسبيح بالأصابع أفضل وأعظم أجراً
          </p>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--theme-text-muted)' }}>
            الأفضل عقد التسبيح بالأنامل اتباعاً للسنة النبوية؛ فعن يُسَيرَة رضي الله عنها أن النبي ﷺ قال: «اعقدن بالأنامل فإنهن مسؤولات مستنطقات» (رواه أبو داود والترمذي).
          </p>
        </div>
      </aside>
    </div>
  );
};
