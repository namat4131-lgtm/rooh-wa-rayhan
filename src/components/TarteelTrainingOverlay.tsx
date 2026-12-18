import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Mic,
  MicOff,
  RotateCcw,
  AlertCircle,
  CheckCircle2,
  X,
  ChevronRight,
  ChevronLeft,
  Eye,
  SlidersHorizontal
} from 'lucide-react';
import {
  tokenizeAyahWords,
  evaluateRecitationAgainstAyah,
  saveLastTarteelPage,
  getTarteelColorMode,
  saveTarteelColorMode,
  TarteelColorMode
} from '../utils/tarteelRecitationEngine';
import { MUSHAF_FAST_FALLBACK_FONT, useMushafFontReady } from '../utils/mushafFontLoader';
import { unifiedAudioEngine } from '../utils/unifiedAudioEngine';

export interface TarteelAyahItem {
  number: number;
  numberInSurah: number;
  text: string;
  surah: {
    number: number;
    name: string;
    englishName: string;
  };
}

interface TarteelTrainingOverlayProps {
  currentPage: number;
  pageAyahs: TarteelAyahItem[];
  isLoadingPage: boolean;
  isDark: boolean;
  onExit: () => void;
  onGoToPage: (page: number) => void;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      0: { transcript: string; confidence?: number };
    };
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
  message?: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function toArabicDigitsLocal(num: number): string {
  const digits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(num).replace(/\d/g, (d) => digits[Number(d)]);
}

const TarteelAyahEndMarker: React.FC<{
  ayahNumber: number;
  isDark: boolean;
  isActive?: boolean;
  isRevealed?: boolean;
}> = ({ ayahNumber, isDark, isActive = false, isRevealed = false }) => {
  const label = toArabicDigitsLocal(ayahNumber);
  const numFontSize =
    ayahNumber >= 100
      ? 'text-[9.5px] sm:text-[10px]'
      : ayahNumber >= 10
      ? 'text-[10.5px] sm:text-[11px]'
      : 'text-[11.5px] sm:text-[12px]';

  const outerFill = isActive
    ? isDark
      ? '#064e3b'
      : '#ecfdf5'
    : isDark
    ? '#231f18'
    : '#f2ead7';
  const outerStroke = isActive
    ? isDark
      ? '#34d399'
      : '#047857'
    : isDark
    ? '#b99b66'
    : '#9e8252';
  const innerFill = isActive
    ? isDark
      ? '#0a2e24'
      : '#ffffff'
    : isDark
    ? '#181510'
    : '#fbf8ef';
  const innerStroke = isActive
    ? isDark
      ? '#6ee7b7'
      : '#10b981'
    : isDark
    ? '#9e8252'
    : '#b59a6a';
  const dotFill = isActive
    ? isDark
      ? '#34d399'
      : '#047857'
    : isDark
    ? '#c9ad78'
    : '#8b6f3e';
  const textColorClass = isActive
    ? isDark
      ? 'text-emerald-200'
      : 'text-emerald-900'
    : isDark
    ? isRevealed
      ? 'text-[#f3deb0]'
      : 'text-[#d8bf8c]'
    : isRevealed
    ? 'text-[#2b2216]'
    : 'text-[#5c4520]';

  return (
    <span
      data-testid="tarteel-ayah-end-marker"
      className="inline-flex items-center justify-center relative align-middle mx-[4px] w-[24px] h-[24px] sm:w-[26px] sm:h-[26px] select-none shrink-0"
      style={{ verticalAlign: 'middle' }}
      aria-label={`آية ${label}`}
    >
      <svg viewBox="0 0 36 36" className="w-full h-full overflow-visible" fill="none">
        <path
          d="M18 1.8 L22.2 4.6 L27.2 4.2 L29.6 8.6 L33.8 11.4 L32.8 16.3 L34.8 20.9 L31.4 24.7 L30.6 29.6 L25.7 30.8 L22.2 34.4 L18 32.2 L13.8 34.4 L10.3 30.8 L5.4 29.6 L4.6 24.7 L1.2 20.9 L3.2 16.3 L2.2 11.4 L6.4 8.6 L8.8 4.2 L13.8 4.6 Z"
          fill={outerFill}
          stroke={outerStroke}
          strokeWidth="1.35"
        />
        <circle cx="18" cy="18" r="11.6" fill={innerFill} stroke={innerStroke} strokeWidth="1.05" />
        <circle cx="18" cy="18" r="9.8" stroke={innerStroke} strokeWidth="0.55" strokeDasharray="1.5 1.5" opacity="0.7" />
        <circle cx="18" cy="4.8" r="1.1" fill={dotFill} />
        <circle cx="18" cy="31.2" r="1.1" fill={dotFill} />
        <circle cx="4.8" cy="18" r="1.1" fill={dotFill} />
        <circle cx="31.2" cy="18" r="1.1" fill={dotFill} />
      </svg>
      <span
        className={`absolute inset-0 flex items-center justify-center font-extrabold leading-none pt-[1px] ${numFontSize} ${textColorClass}`}
        style={{ fontFamily: "'Cairo', system-ui, sans-serif" }}
      >
        {label}
      </span>
    </span>
  );
};

/**
 * 100% Free Tarteel-style Voice Recitation Training Overlay
 * - Displays all page ayahs in their exact positions and lengths as blank dashes with end-of-ayah markers & numbers (no verse text visible)
 * - Listens to user voice via microphone and reveals each ayah in place when recited correctly
 * - Alerts immediately with visual highlighting when a recitation mismatch occurs and lets user retry the ayah
 * - Includes an explicit Exit button restoring the full normal Mushaf page
 */
export const TarteelTrainingOverlay: React.FC<TarteelTrainingOverlayProps> = ({
  currentPage,
  pageAyahs,
  isLoadingPage,
  isDark,
  onExit,
  onGoToPage
}) => {
  const isUthmaniReady = useMushafFontReady();

  // Number of fully revealed ayahs on this page (starts at 0 -> blank page!)
  const [revealedCount, setRevealedCount] = useState<number>(0);
  // Word index currently matched within the active (next-to-reveal) ayah
  const [matchedWordIdx, setMatchedWordIdx] = useState<number>(0);
  // Error state when a mismatch occurs
  const [errorState, setErrorState] = useState<{
    wordIndex: number;
    expectedWord: string;
    spokenWord: string | null;
  } | null>(null);
  // Optional brief hint for the first two words of the current ayah
  const [showNextWordHint, setShowNextWordHint] = useState<boolean>(false);
  // Persisted recitation color preference: 'highlighted' (emerald/gold, default) | 'natural' (plain Mushaf color)
  const [colorMode, setColorMode] = useState<TarteelColorMode>(() => getTarteelColorMode());
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  // Live microphone listening state
  const [isListening, setIsListening] = useState<boolean>(false);
  const [micStatusMessage, setMicStatusMessage] = useState<string>('');
  const [lastHeardText, setLastHeardText] = useState<string>('');
  const [speechSupported] = useState<boolean>(() => Boolean(getSpeechRecognitionCtor()));

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const shouldKeepListeningRef = useRef<boolean>(true);
  const restartTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const activeAyahRef = useRef<HTMLSpanElement | null>(null);

  // Refs synced with latest state so SpeechRecognition callbacks never read stale closures
  const revealedCountRef = useRef<number>(revealedCount);
  revealedCountRef.current = revealedCount;
  const matchedWordIdxRef = useRef<number>(matchedWordIdx);
  matchedWordIdxRef.current = matchedWordIdx;

  // Tokenize all ayahs on the current page
  const tokenizedAyahs = useMemo(
    () => pageAyahs.map((a) => tokenizeAyahWords(a.text)),
    [pageAyahs]
  );
  const tokenizedAyahsRef = useRef(tokenizedAyahs);
  tokenizedAyahsRef.current = tokenizedAyahs;

  const isPageCompleted = pageAyahs.length > 0 && revealedCount >= pageAyahs.length;

  // Persist last trained page in localStorage whenever training is active on a page
  useEffect(() => {
    saveLastTarteelPage(currentPage);
  }, [currentPage]);

  // Reset training state and scroll to top when changing Mushaf page
  useEffect(() => {
    setRevealedCount(0);
    setMatchedWordIdx(0);
    setErrorState(null);
    setShowNextWordHint(false);
    setLastHeardText('');
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [currentPage]);

  // Gently keep the currently active ayah in view as the user progresses through the page
  useEffect(() => {
    if (revealedCount > 0 && activeAyahRef.current) {
      activeAyahRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'center'
      });
    } else if (isPageCompleted && scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({
        top: scrollContainerRef.current.scrollHeight,
        behavior: 'smooth'
      });
    }
  }, [revealedCount, isPageCompleted]);

  // Pause any background Quran audio when entering Tarteel voice training mode
  useEffect(() => {
    try {
      unifiedAudioEngine.stopAll();
    } catch {
      // ignore
    }
  }, []);

  const stopRecognition = useCallback(() => {
    shouldKeepListeningRef.current = false;
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    const rec = recognitionRef.current;
    recognitionRef.current = null;
    if (rec) {
      rec.onstart = null;
      rec.onend = null;
      rec.onerror = null;
      rec.onresult = null;
      try {
        rec.stop();
      } catch {
        try {
          rec.abort();
        } catch {
          // ignore
        }
      }
    }
    setIsListening(false);
  }, []);

  const processTranscript = useCallback((transcript: string, isFinal: boolean) => {
    const tokensList = tokenizedAyahsRef.current;
    const activeAyahIdx = revealedCountRef.current;
    if (!tokensList || activeAyahIdx >= tokensList.length) return;

    const currentTokens = tokensList[activeAyahIdx];
    const result = evaluateRecitationAgainstAyah(
      transcript,
      currentTokens,
      matchedWordIdxRef.current,
      isFinal
    );

    if (result.matchedWordCount > matchedWordIdxRef.current) {
      setMatchedWordIdx(result.matchedWordCount);
      setErrorState(null);
      setShowNextWordHint(false);
    }

    if (result.ayahCompleted) {
      setRevealedCount((prev) => Math.min(tokensList.length, prev + 1));
      setMatchedWordIdx(0);
      setErrorState(null);
      setShowNextWordHint(false);
      return;
    }

    if (result.hasError && result.errorWordIndex !== null && result.expectedWord) {
      setErrorState({
        wordIndex: result.errorWordIndex,
        expectedWord: result.expectedWord,
        spokenWord: result.spokenWord
      });
    }
  }, []);

  const startRecognition = useCallback(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setMicStatusMessage('التعرف الصوتي غير مدعوم في هذا المتصفح، يرجى استخدام Chrome أو متصفح حديث.');
      setIsListening(false);
      return;
    }

    // Tear down any previous instance first
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }

    shouldKeepListeningRef.current = true;
    setMicStatusMessage('');

    const rec = new Ctor();
    rec.lang = 'ar-SA';
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onstart = () => {
      try { localStorage.setItem('rwr_mic_permission_v1', 'granted'); } catch {}
      setIsListening(true);
      setMicStatusMessage('');
    };

    rec.onresult = (event: SpeechRecognitionEventLike) => {
      let interimChunk = '';
      let finalChunk = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const txt = res?.[0]?.transcript?.trim() || '';
        if (!txt) continue;
        if (res.isFinal) {
          finalChunk = finalChunk ? `${finalChunk} ${txt}` : txt;
        } else {
          interimChunk = interimChunk ? `${interimChunk} ${txt}` : txt;
        }
      }
      const combined = (finalChunk || interimChunk).trim();
      if (combined) {
        setLastHeardText(combined);
      }
      if (finalChunk) {
        processTranscript(finalChunk, true);
      } else if (interimChunk) {
        processTranscript(interimChunk, false);
      }
    };

    rec.onerror = (event: SpeechRecognitionErrorEventLike) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        shouldKeepListeningRef.current = false;
        setIsListening(false);
        setMicStatusMessage('يرجى السماح بصلاحية الميكروفون من إعدادات المتصفح أو الهاتف للبدء.');
      } else if (event.error === 'audio-capture') {
        shouldKeepListeningRef.current = false;
        setIsListening(false);
        setMicStatusMessage('لم يتم العثور على ميكروفون متاح حالياً.');
      } else if (event.error === 'no-speech' || event.error === 'aborted') {
        // Transient silence — auto-restart handled by onend
      }
    };

    rec.onend = () => {
      setIsListening(false);
      if (shouldKeepListeningRef.current && revealedCountRef.current < tokenizedAyahsRef.current.length) {
        restartTimerRef.current = setTimeout(() => {
          if (shouldKeepListeningRef.current) {
            try {
              rec.start();
            } catch {
              // ignore duplicate start error
            }
          }
        }, 220);
      }
    };

    recognitionRef.current = rec;
    try {
      rec.start();
    } catch {
      setMicStatusMessage('اضغط على زر الميكروفون لتفعيل الاستماع الصوتي.');
      setIsListening(false);
    }
  }, [processTranscript]);

  // Start listening automatically when entering Tarteel training mode; clean up on unmount
  useEffect(() => {
    if (speechSupported) {
      startRecognition();
    } else {
      setMicStatusMessage('المتصفح الحالي لا يدعم التعرف الصوتي (SpeechRecognition).');
    }
    return () => {
      stopRecognition();
    };
  }, [speechSupported, startRecognition, stopRecognition]);

  const handleToggleMic = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isListening) {
      stopRecognition();
    } else {
      startRecognition();
    }
  };

  const handleRetryCurrentAyah = (e: React.MouseEvent) => {
    e.stopPropagation();
    setMatchedWordIdx(0);
    setErrorState(null);
    setShowNextWordHint(false);
    setLastHeardText('');
    if (!isListening && speechSupported) {
      startRecognition();
    }
  };

  const handleExit = (e: React.MouseEvent) => {
    e.stopPropagation();
    stopRecognition();
    onExit();
  };

  const handleSelectColorMode = (mode: TarteelColorMode, e: React.MouseEvent) => {
    e.stopPropagation();
    setColorMode(mode);
    saveTarteelColorMode(mode);
  };

  const currentAyah = !isPageCompleted ? pageAyahs[revealedCount] : null;
  const currentAyahTokens = !isPageCompleted ? tokenizedAyahs[revealedCount] || [] : [];
  // Strictly the first two words of the current ayah (never more than 2 words)
  const hintTwoWords = useMemo(() => {
    if (!currentAyah) return '';
    if (currentAyahTokens.length > 0) {
      return currentAyahTokens
        .slice(0, 2)
        .map((t) => t.display)
        .join(' ');
    }
    return currentAyah.text
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .join(' ');
  }, [currentAyah, currentAyahTokens]);

  return (
    <div
      dir="rtl"
      data-no-page-tap="true"
      data-testid="tarteel-training-overlay"
      onClick={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      onTouchEnd={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      className={`absolute inset-0 z-30 flex flex-col rounded-2xl border overflow-hidden transition-colors ${
        isDark
          ? 'bg-[#141310] border-[#b99b66]/35 text-[#ece6d8]'
          : 'bg-[#E9F1E2] border-[#d8c8a2] text-[#141210]'
      }`}
    >
      {/* Compact Top Training Control Bar */}
      <div
        className={`px-3 py-2 border-b flex items-center justify-between gap-2 shrink-0 ${
          isDark
            ? 'bg-[#1a1814] border-[#b99b66]/25'
            : 'bg-[#f4ede0] border-[#dfd1b2]'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={handleToggleMic}
            title={isListening ? 'إيقاف الاستماع مؤقتاً' : 'تشغيل الاستماع الصوتي'}
            className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-all cursor-pointer ${
              isListening
                ? 'bg-emerald-600 text-white shadow-sm ring-4 ring-emerald-500/20'
                : isDark
                ? 'bg-white/10 text-amber-200 hover:bg-white/15'
                : 'bg-white text-[#5c492b] border border-[#d5c49e] hover:bg-amber-50'
            }`}
          >
            {isListening ? (
              <Mic className="w-4 h-4 animate-pulse" />
            ) : (
              <MicOff className="w-4 h-4" />
            )}
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[12.5px] sm:text-[13px] font-extrabold truncate">
                تدريب الترتيل
              </span>
              <span
                className={`text-[10.5px] font-bold px-1.5 py-0.5 rounded-md ${
                  isDark
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-emerald-100 text-emerald-800'
                }`}
              >
                {toArabicDigitsLocal(revealedCount)} / {toArabicDigitsLocal(pageAyahs.length)}
              </span>
            </div>
            <p
              className={`text-[10.5px] truncate ${
                isDark ? 'text-neutral-400' : 'text-[#6c5b3e]'
              }`}
            >
              {isPageCompleted
                ? 'أتممت تلاوة الصفحة كاملة بنجاح'
                : isListening
                ? 'جاري الاستماع — اقرأ لتظهر الآيات تباعاً'
                : 'الاستماع متوقف — اضغط الميكروفون للمتابعة'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsSettingsOpen((v) => !v);
            }}
            data-testid="tarteel-settings-btn"
            aria-expanded={isSettingsOpen}
            title="إعدادات الترتيل"
            className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-xl text-[11.5px] font-bold border shrink-0 transition-colors cursor-pointer ${
              isSettingsOpen
                ? isDark
                  ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                  : 'bg-emerald-50 border-emerald-500 text-emerald-900'
                : isDark
                ? 'bg-white/5 hover:bg-white/10 border-white/15 text-amber-200'
                : 'bg-white hover:bg-amber-50 border-[#d5c49e] text-[#4a381d]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">إعدادات الترتيل</span>
          </button>

          <button
            type="button"
            onClick={handleExit}
            data-testid="tarteel-exit-btn"
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[12px] font-extrabold border shrink-0 transition-colors cursor-pointer ${
              isDark
                ? 'bg-white/5 hover:bg-white/10 border-white/15 text-amber-200'
                : 'bg-white hover:bg-amber-50 border-[#d5c49e] text-[#4a381d]'
            }`}
          >
            <X className="w-3.5 h-3.5" />
            <span>خروج من التدريب</span>
          </button>
        </div>
      </div>

      {/* Collapsible Tarteel Settings Drawer (Recitation Color Options) */}
      {isSettingsOpen && (
        <div
          data-testid="tarteel-settings-panel"
          className={`px-3 py-2.5 border-b shrink-0 space-y-2 ${
            isDark
              ? 'bg-[#171511] border-[#b99b66]/25 text-[#ece6d8]'
              : 'bg-[#f8f3e8] border-[#dfd1b2] text-[#2b2216]'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[12px] font-extrabold">ألوان التلاوة الصحيحة</span>
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                data-testid="tarteel-color-natural"
                onClick={(e) => handleSelectColorMode('natural', e)}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-[11.5px] font-bold border transition-all cursor-pointer ${
                  colorMode === 'natural'
                    ? isDark
                      ? 'bg-[#2a251c] border-[#d8bf8c] text-[#f3deb0] shadow-xs'
                      : 'bg-white border-[#8b6f3e] text-[#141210] shadow-xs'
                    : isDark
                    ? 'bg-white/5 border-white/10 text-neutral-400 hover:text-neutral-200'
                    : 'bg-white/60 border-[#dfd1b2] text-[#6c5b3e] hover:bg-white'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`w-2.5 h-2.5 rounded-full border ${
                    isDark ? 'bg-[#ece6d8] border-white/30' : 'bg-[#141210] border-black/20'
                  }`}
                />
                <span>طبيعي</span>
              </button>

              <button
                type="button"
                data-testid="tarteel-color-highlighted"
                onClick={(e) => handleSelectColorMode('highlighted', e)}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-[11.5px] font-bold border transition-all cursor-pointer ${
                  colorMode === 'highlighted'
                    ? isDark
                      ? 'bg-emerald-950/60 border-emerald-400 text-emerald-200 shadow-xs'
                      : 'bg-emerald-50 border-emerald-600 text-emerald-900 shadow-xs'
                    : isDark
                    ? 'bg-white/5 border-white/10 text-neutral-400 hover:text-neutral-200'
                    : 'bg-white/60 border-[#dfd1b2] text-[#6c5b3e] hover:bg-white'
                }`}
              >
                <span className="inline-flex items-center gap-0.5" aria-hidden="true">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#c99e44]" />
                </span>
                <span>مميز</span>
              </button>
            </div>
          </div>

          <p className={`text-[10.5px] leading-relaxed ${isDark ? 'text-neutral-400' : 'text-[#6c5b3e]'}`}>
            {colorMode === 'highlighted'
              ? 'الكلمات الصحيحة بالأخضر الزمردي والآية المكتملة بالذهبي الهادئ — وتظهر الأخطاء بالأحمر دائماً.'
              : 'يظهر النص بلون المصحف العادي دون تلوين — وتظهر الأخطاء بالأحمر دائماً.'}
          </p>
        </div>
      )}

      {/* Immediate Error Alert Banner (always red in every color mode when a mistake occurs) */}
      {errorState && !isPageCompleted && (
        <div
          data-testid="tarteel-error-banner"
          className={`px-3 py-2 border-b flex items-center justify-between gap-2 shrink-0 ${
            isDark
              ? 'bg-red-950/80 border-red-500/50 text-red-100'
              : 'bg-red-50 border-red-300 text-red-900'
          }`}
        >
          <div className="flex items-start gap-2 min-w-0">
            <AlertCircle
              className={`w-4 h-4 shrink-0 mt-0.5 ${
                isDark ? 'text-red-400' : 'text-red-600'
              }`}
            />
            <div className="text-[12px] leading-snug min-w-0">
              <div className="font-extrabold">
                خطأ في التلاوة — راجع موضع الكلمة وأعد القراءة
              </div>
              <div className="opacity-95 mt-0.5 flex flex-wrap items-center gap-x-2">
                <span>
                  المطلوب:{' '}
                  <strong
                    data-quran-preserve="true"
                    className={`px-1.5 py-0.5 rounded font-bold ${
                      isDark ? 'bg-red-500/30 text-red-200' : 'bg-red-200/80 text-red-950'
                    }`}
                  >
                    {errorState.expectedWord}
                  </strong>
                </span>
                {errorState.spokenWord && (
                  <span className="opacity-80">
                    (المسموع: {errorState.spokenWord})
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRetryCurrentAyah}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11.5px] font-extrabold shrink-0 transition-colors cursor-pointer ${
              isDark
                ? 'bg-red-600 hover:bg-red-500 text-white'
                : 'bg-red-600 hover:bg-red-700 text-white'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>إعادة الآية</span>
          </button>
        </div>
      )}

      {/* Mic Permission / Support Notice */}
      {micStatusMessage && (
        <div
          className={`px-3 py-2 border-b text-[12px] font-bold flex items-center gap-2 shrink-0 ${
            isDark
              ? 'bg-amber-950/60 border-amber-500/30 text-amber-200'
              : 'bg-amber-50 border-amber-300 text-amber-900'
          }`}
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{micStatusMessage}</span>
        </div>
      )}

      {/* Main Mushaf Training Canvas — Displays Exact-Length Blank Dashes & Ayah End Markers, Revealing Ayahs In Place */}
      <div
        ref={scrollContainerRef}
        className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 py-4 flex flex-col"
      >
        {isLoadingPage && pageAyahs.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center gap-2 opacity-70">
            <div className="w-7 h-7 rounded-full border-2 border-current border-t-transparent animate-spin" />
            <p className="text-xs font-bold">جاري تجهيز آيات الصفحة للتدريب...</p>
          </div>
        ) : (
          <div
            data-quran-preserve="true"
            data-testid="tarteel-page-lines"
            className={`text-[24px] sm:text-[27px] leading-[2.2] text-justify ${
              isUthmaniReady ? 'font-mushaf-uthmani' : ''
            }`}
            style={{
              fontFamily: isUthmaniReady ? undefined : MUSHAF_FAST_FALLBACK_FONT
            }}
          >
            {pageAyahs.map((ayah, ayahIdx) => {
              const isRevealed = ayahIdx < revealedCount;
              const isActive = ayahIdx === revealedCount && !isPageCompleted;
              const tokens = tokenizedAyahs[ayahIdx] || [];
              const displayWords =
                tokens.length > 0
                  ? tokens.map((t) => t.display)
                  : ayah.text.trim().split(/\s+/).filter(Boolean);
              const startsNewSurahMidPage =
                ayahIdx > 0 && ayah.surah.number !== pageAyahs[ayahIdx - 1].surah.number;

              return (
                <React.Fragment key={`${ayah.surah.number}:${ayah.numberInSurah}`}>
                  {startsNewSurahMidPage && (
                    <span
                      aria-hidden="true"
                      className={`block my-3 border-t border-dashed ${
                        isDark ? 'border-[#b99b66]/30' : 'border-[#c9b382]/60'
                      }`}
                    />
                  )}

                  {isRevealed ? (
                    <span
                      data-testid="tarteel-revealed-ayah"
                      className={`inline transition-colors duration-200 ${
                        colorMode === 'highlighted'
                          ? isDark
                            ? 'text-[#dfc07a]'
                            : 'text-[#8c671e]'
                          : ''
                      }`}
                    >
                      <span>{ayah.text}</span>{' '}
                      <TarteelAyahEndMarker
                        ayahNumber={ayah.numberInSurah}
                        isDark={isDark}
                        isRevealed
                      />{' '}
                    </span>
                  ) : isActive ? (
                    <span
                      ref={activeAyahRef}
                      data-testid="tarteel-active-ayah"
                      className="inline"
                    >
                      {displayWords.map((wordText, wIdx) => {
                        if (wIdx < matchedWordIdx) {
                          return (
                            <React.Fragment key={`aw-${wIdx}`}>
                              <span
                                data-testid="tarteel-matched-word"
                                className={`transition-colors duration-150 ${
                                  colorMode === 'highlighted'
                                    ? isDark
                                      ? 'rounded px-0.5 bg-emerald-500/15 text-emerald-400'
                                      : 'rounded px-0.5 bg-emerald-50/90 text-emerald-700'
                                    : ''
                                }`}
                              >
                                {wordText}
                              </span>{' '}
                            </React.Fragment>
                          );
                        }
                        if (errorState && wIdx === errorState.wordIndex) {
                          return (
                            <React.Fragment key={`aw-err-${wIdx}`}>
                              <span
                                data-testid="tarteel-error-highlight"
                                className={`inline-block px-1.5 py-0.5 mx-0.5 rounded-lg border-2 font-bold ${
                                  isDark
                                    ? 'bg-red-500/25 border-red-500 text-red-300'
                                    : 'bg-red-100 border-red-600 text-red-700'
                                }`}
                              >
                                {wordText}
                              </span>{' '}
                            </React.Fragment>
                          );
                        }
                        return (
                          <React.Fragment key={`aw-dash-${wIdx}`}>
                            <span
                              data-testid="tarteel-word-dash"
                              aria-hidden="true"
                              className="relative inline-block align-baseline select-none"
                            >
                              <span className="invisible pointer-events-none select-none">
                                {wordText}
                              </span>
                              <span
                                className={`pointer-events-none absolute inset-x-[1px] top-[58%] h-[2.5px] rounded-full ${
                                  isDark ? 'bg-emerald-400/60' : 'bg-emerald-700/55'
                                }`}
                              />
                            </span>{' '}
                          </React.Fragment>
                        );
                      })}
                      <TarteelAyahEndMarker
                        ayahNumber={ayah.numberInSurah}
                        isDark={isDark}
                        isActive
                      />{' '}
                    </span>
                  ) : (
                    <span
                      data-testid="tarteel-hidden-ayah"
                      className="inline"
                    >
                      {displayWords.map((wordText, wIdx) => (
                        <React.Fragment key={`hw-dash-${wIdx}`}>
                          <span
                            data-testid="tarteel-word-dash"
                            aria-hidden="true"
                            className="relative inline-block align-baseline select-none"
                          >
                            <span className="invisible pointer-events-none select-none">
                              {wordText}
                            </span>
                            <span
                              className={`pointer-events-none absolute inset-x-[1px] top-[58%] h-[2.5px] rounded-full ${
                                isDark ? 'bg-[#b99b66]/40' : 'bg-[#9e8252]/55'
                              }`}
                            />
                          </span>{' '}
                        </React.Fragment>
                      ))}
                      <TarteelAyahEndMarker
                        ayahNumber={ayah.numberInSurah}
                        isDark={isDark}
                      />{' '}
                    </span>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        )}

        {/* Completion Celebration Card when all ayahs on this page are recited */}
        {isPageCompleted && (
          <div
            className={`mt-5 p-3.5 rounded-2xl border flex flex-col sm:flex-row items-center justify-between gap-3 ${
              isDark
                ? 'bg-emerald-950/40 border-emerald-500/35 text-emerald-100'
                : 'bg-emerald-50 border-emerald-300 text-emerald-950'
            }`}
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
              <span className="text-xs sm:text-sm font-extrabold">
                بارك الله فيك! أتممت تدريب الصفحة {toArabicDigitsLocal(currentPage)} بالكامل.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setRevealedCount(0);
                  setMatchedWordIdx(0);
                  setErrorState(null);
                  if (speechSupported) startRecognition();
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                  isDark
                    ? 'bg-white/5 border-white/15 text-emerald-200 hover:bg-white/10'
                    : 'bg-white border-emerald-300 text-emerald-800 hover:bg-emerald-100/60'
                }`}
              >
                إعادة الصفحة
              </button>
              {currentPage < 604 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onGoToPage(currentPage + 1);
                  }}
                  className="px-3 py-1.5 rounded-xl text-xs font-extrabold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                >
                  الصفحة التالية
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Compact Helper Strip (Hint + Retry + Page Navigation) */}
      <div
        className={`px-3 py-2 border-t flex items-center justify-between gap-2 shrink-0 ${
          isDark
            ? 'bg-[#1a1814] border-[#b99b66]/20'
            : 'bg-[#f4ede0] border-[#dfd1b2]'
        }`}
      >
        <div className="flex items-center gap-1.5">
          {!isPageCompleted && currentAyah && (
            <>
              <button
                type="button"
                data-testid="tarteel-hint-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowNextWordHint((v) => !v);
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11.5px] font-bold border cursor-pointer ${
                  isDark
                    ? 'bg-white/5 hover:bg-white/10 border-white/10 text-amber-200'
                    : 'bg-white hover:bg-amber-50 border-[#d5c49e] text-[#5c492b]'
                }`}
              >
                <Eye className="w-3.5 h-3.5 shrink-0" />
                {showNextWordHint && hintTwoWords ? (
                  <span
                    data-quran-preserve="true"
                    data-testid="tarteel-hint-words"
                    dir="rtl"
                    className={isUthmaniReady ? 'font-mushaf-uthmani text-[15px] leading-none' : 'text-[13px]'}
                  >
                    {hintTwoWords}
                  </span>
                ) : (
                  <span>تلميح</span>
                )}
              </button>

              {(matchedWordIdx > 0 || errorState) && (
                <button
                  type="button"
                  onClick={handleRetryCurrentAyah}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11.5px] font-bold border cursor-pointer ${
                    isDark
                      ? 'bg-white/5 hover:bg-white/10 border-white/10 text-neutral-200'
                      : 'bg-white hover:bg-amber-50 border-[#d5c49e] text-[#5c492b]'
                  }`}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>إعادة الآية</span>
                </button>
              )}
            </>
          )}
        </div>

        {/* Page navigation inside Tarteel mode */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={(e) => {
              e.stopPropagation();
              if (currentPage > 1) onGoToPage(currentPage - 1);
            }}
            className={`p-1.5 rounded-lg border disabled:opacity-35 cursor-pointer ${
              isDark
                ? 'bg-white/5 border-white/10 text-amber-200'
                : 'bg-white border-[#d5c49e] text-[#5c492b]'
            }`}
            title="الصفحة السابقة"
            aria-label="الصفحة السابقة"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <span className="text-[11.5px] font-bold px-1">
            ص {toArabicDigitsLocal(currentPage)}
          </span>
          <button
            type="button"
            disabled={currentPage >= 604}
            onClick={(e) => {
              e.stopPropagation();
              if (currentPage < 604) onGoToPage(currentPage + 1);
            }}
            className={`p-1.5 rounded-lg border disabled:opacity-35 cursor-pointer ${
              isDark
                ? 'bg-white/5 border-white/10 text-amber-200'
                : 'bg-white border-[#d5c49e] text-[#5c492b]'
            }`}
            title="الصفحة التالية"
            aria-label="الصفحة التالية"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
