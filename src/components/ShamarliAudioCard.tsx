import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Loader2, Pause, Play, Share2, Volume2, AlertCircle } from 'lucide-react';
import { Reciter } from '../types';
import {
  ShamarliAyahLoadResult,
  buildDeterministicWaveform,
  fetchSahihInternational,
  formatAudioClock,
  loadShamarliAyahGlyphs,
} from '../utils/shamarliFontService';
import {
  ShamarliCardResolution,
  renderShamarliCardBlob,  recordShamarliVideoFile,
} from '../utils/shamarliShareCard';
import { buildAyahRangeAudioFile, getAyahAudioUrlCandidates } from '../utils/ayahAudioShare';
import { SURAHS_LIST } from '../data/surahs-list';
import { unifiedAudioEngine } from '../utils/unifiedAudioEngine';

export interface ShamarliAudioCardAyah {
  number: number;
  numberInSurah: number;
  surah: {
    number: number;
    name: string;
    englishName: string;
  };
}

interface ShamarliAudioCardProps {
  ayah: ShamarliAudioCardAyah;
  reciter: Reciter;
  isPlaying?: boolean;
  ayahTiming?: { startSec: number; endSec: number } | null;
  onTogglePlayPause?: (displayedAyah: ShamarliAudioCardAyah) => void;
  onNotify: (message: string) => void;
  showExportControls?: boolean;
}

function toArabicDigits(value: number | string): string {
  const map = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(value).replace(/\d/g, (d) => map[Number(d)] ?? d);
}

const WAVE_BAR_COUNT = 44;

export const ShamarliAudioCard: React.FC<ShamarliAudioCardProps> = ({
  ayah,
  reciter,
  isPlaying = false,
  ayahTiming = null,
  onTogglePlayPause,
  onNotify,
  showExportControls = true,
}) => {
  const [glyphResult, setGlyphResult] = useState<ShamarliAyahLoadResult | null>(null);
  const [isLoadingGlyphs, setIsLoadingGlyphs] = useState<boolean>(true);
  const [translation, setTranslation] = useState<string | null>(null);
  const [isLoadingTranslation, setIsLoadingTranslation] = useState<boolean>(true);

  const [resolution, setResolution] = useState<ShamarliCardResolution>('1080x1920');
  const [isExportingImage, setIsExportingImage] = useState<boolean>(false);
  const [isPreparingAudio, setIsPreparingAudio] = useState<boolean>(false);
  const [isExportingVideo, setIsExportingVideo] = useState<boolean>(false);
  const [endAyahSel, setEndAyahSel] = useState<number>(ayah.numberInSurah); useEffect(() => { setEndAyahSel(ayah.numberInSurah); }, [ayah.surah.number, ayah.numberInSurah]); const surahAyahCount = SURAHS_LIST.find((s) => s.number === ayah.surah.number)?.numberOfAyahs ?? ayah.numberInSurah; const selectedEndAyah = Math.max(ayah.numberInSurah, Math.min(endAyahSel, surahAyahCount));
  
  const [audioNotice, setAudioNotice] = useState<string | null>(null);

  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [enginePlaying, setEnginePlaying] = useState<boolean>(false);
  const [activeReciterLabel, setActiveReciterLabel] = useState<string>(reciter.name);

  const rafRef = useRef<number | null>(null);

  const surahNum = ayah.surah.number;
  const ayahNum = ayah.numberInSurah;
  const surahDisplay = ayah.surah.name.startsWith('سورة')
    ? ayah.surah.name
    : `سورة ${ayah.surah.name}`;

  // تحميل رموز خط الشمرلي وترجمة Sahih International عند الطلب فور تغيّر الآية
  useEffect(() => {
    let cancelled = false;
    setIsLoadingGlyphs(true);
    setGlyphResult(null);
    setIsLoadingTranslation(true);
    setTranslation(null);

    void loadShamarliAyahGlyphs(surahNum, ayahNum).then((res) => {
      if (cancelled) return;
      setGlyphResult(res);
      setIsLoadingGlyphs(false);
    });

    void fetchSahihInternational(surahNum, ayahNum).then((txt) => {
      if (cancelled) return;
      setTranslation(txt);
      setIsLoadingTranslation(false);
    });

    return () => {
      cancelled = true;
    };
  }, [surahNum, ayahNum]);

  // مزامنة الموجة الصوتية وشريط التقدم والوقت واسم القارئ الفعلي مع مشغل الصوت
  useEffect(() => {
    let mounted = true;
    const applySnapshot = () => {
      const snap = unifiedAudioEngine.getPlaybackSnapshot();
      const isMushafActive = snap.section === 'mushaf-ayah';
      if (isMushafActive) {
        if (ayahTiming && ayahTiming.endSec > ayahTiming.startSec) {
          const segDur = ayahTiming.endSec - ayahTiming.startSec;
          const segCur = Math.max(0, Math.min(segDur, snap.currentTime - ayahTiming.startSec));
          setCurrentTime(segCur);
          setDuration(segDur);
        } else {
          setCurrentTime(snap.currentTime);
          setDuration(snap.duration);
        }
        setEnginePlaying(snap.isPlaying);
        setActiveReciterLabel(snap.reciterName || reciter.name);
        return snap.isPlaying;
      }
      setCurrentTime(0);
      setDuration(0);
      setEnginePlaying(false);
      setActiveReciterLabel(reciter.name);
      return false;
    };

    const tick = () => {
      if (!mounted) return;
      const active = applySnapshot();
      if (active) {
        rafRef.current = window.requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
      }
    };

    tick();
    const interval = window.setInterval(() => {
      if (!mounted) return;
      const active = applySnapshot();
      if (active && rafRef.current === null) {
        rafRef.current = window.requestAnimationFrame(tick);
      }
    }, 100);

    return () => {
      mounted = false;
      window.clearInterval(interval);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [reciter.name, isPlaying, surahNum, ayahNum, ayahTiming?.startSec, ayahTiming?.endSec]);

  const progress = useMemo(() => {
    if (duration <= 0 || !Number.isFinite(duration)) return 0;
    return Math.max(0, Math.min(1, currentTime / duration));
  }, [currentTime, duration]);

  const waveform = useMemo(
    () => buildDeterministicWaveform(`${surahNum}:${ayahNum}`, WAVE_BAR_COUNT),
    [surahNum, ayahNum]
  );

  const effectivePlaying = enginePlaying || isPlaying;

  const handleSeekRatio = (ratio: number) => {
    if (duration <= 0) return;
    const clamped = Math.max(0, Math.min(1, ratio));
    const offset = ayahTiming && ayahTiming.endSec > ayahTiming.startSec ? ayahTiming.startSec : 0;
    const targetSec = offset + clamped * duration;
    unifiedAudioEngine.seekTo(targetSec);
    setCurrentTime(clamped * duration);
  };

  const triggerBlobDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    window.setTimeout(() => {
      a.remove();
      URL.revokeObjectURL(url);
    }, 5000);
  };

  const buildCurrentCardBlob = async (targetRes: ShamarliCardResolution) => {
    const ensuredGlyphs =
      glyphResult ?? (await loadShamarliAyahGlyphs(surahNum, ayahNum));
    const ensuredTranslation =
      translation !== null
        ? translation
        : await fetchSahihInternational(surahNum, ayahNum);

    return renderShamarliCardBlob({
      surahNumber: surahNum,
      surahName: ayah.surah.name,
      ayahNumber: ayahNum,
      reciterName: activeReciterLabel,
      glyphResult: ensuredGlyphs,
      translationText: ensuredTranslation,
      progress,
      currentTime,
      duration,
      resolution: targetRes,
      logoUrl: '/logo.png',
    });
  };

  const handleShareImage = async () => {
    setIsExportingImage(true);
    try {
      const blob = await buildCurrentCardBlob(resolution);
      const filename = `rooh-shamarli-${surahNum}-${ayahNum}-${resolution}.png`;
      const file = new File([blob], filename, { type: 'image/png' });

      if (
        typeof navigator !== 'undefined' &&
        navigator.share &&
        (!navigator.canShare || navigator.canShare({ files: [file] }))
      ) {
        try {
          await navigator.share({
            files: [file],
            title: `${surahDisplay} — الآية ${toArabicDigits(ayahNum)}`,
          });
          onNotify('تمت مشاركة بطاقة الشمرلي بنجاح');
          return;
        } catch (err) {
          if (err instanceof Error && err.name === 'AbortError') return;
        }
      }

      triggerBlobDownload(blob, filename);
      onNotify(`تم حفظ البطاقة بدقة ${resolution}`);
    } catch {
      onNotify('تعذّر تصدير البطاقة حالياً، يرجى المحاولة مرة أخرى');
    } finally {
      setIsExportingImage(false);
    }
  };

  const handleSaveImage = async () => {
    setIsExportingImage(true);
    try {
      const blob = await buildCurrentCardBlob(resolution);
      const filename = `rooh-shamarli-${surahNum}-${ayahNum}-${resolution}.png`;
      triggerBlobDownload(blob, filename);
      onNotify(`تم تنزيل الصورة (${resolution})`);
    } catch {
      onNotify('تعذّر حفظ صورة البطاقة حالياً');
    } finally {
      setIsExportingImage(false);
    }
  };

  const handleExportVideo = async () => {
    setIsExportingVideo(true); setAudioNotice(selectedEndAyah === ayahNum ? 'جارٍ إنشاء الفيديو المسموع لهذه الآية...' : 'جارٍ إنشاء الفيديو المسموع للآيات المحددة فقط...');
    try {
      const surahMeta = SURAHS_LIST.find((s) => s.number === surahNum);
      const endAyah = selectedEndAyah; // الآيات المحددة فقط: ١ أو ٢ أو أكثر حسب اختيار «إلى الآية»
      const globalStart = SURAHS_LIST.filter((s) => s.number < surahNum).reduce((sum, s) => sum + s.numberOfAyahs, 0);
      const segments = [];
      for (let n = ayahNum; n <= endAyah; n += 1) {
        const [glyphs, trans] = await Promise.all([loadShamarliAyahGlyphs(surahNum, n), fetchSahihInternational(surahNum, n)]);
        const image = await renderShamarliCardBlob({ surahNumber: surahNum, surahName: ayah.surah.name, ayahNumber: n, reciterName: activeReciterLabel, glyphResult: glyphs, translationText: trans, progress: 0, currentTime: 0, duration: 0, resolution: '1080x1920', logoUrl: '/logo.png' });
        segments.push({ image, audioUrls: getAyahAudioUrlCandidates(reciter, surahNum, n, globalStart + n) });
      }
      const file = await recordShamarliVideoFile(segments, `rooh-rayhan-${surahNum}-${ayahNum}-to-${endAyah}`);
      const nav = navigator as any;
      if (nav.canShare && nav.canShare({ files: [file] })) { await nav.share({ files: [file], title: 'روح وريحان' }); }
      else { triggerBlobDownload(file, file.name); }
      setAudioNotice('تم إنشاء الفيديو المسموع بنجاح.');
    } catch (err) { console.error(err); setAudioNotice('تعذر إنشاء الفيديو في هذا المتصفح.'); }
    finally { setIsExportingVideo(false); }
  };

  const handleShareAudio = async () => {
    setIsPreparingAudio(true);
    setAudioNotice('جاري تجهيز المقطع الصوتي...');
    try {
      const result = await buildAyahRangeAudioFile(
        [
          {
            number: ayah.number,
            numberInSurah: ayahNum,
            surah: {
              number: surahNum,
              name: ayah.surah.name,
            },
          },
        ],
        reciter,
        (completed, total) => setAudioNotice(`جاري تجهيز الصوت (${completed}/${total})...`)
      );

      if (!result.blob) {
        setAudioNotice('تعذّر تجهيز المقطع الصوتي لهذا القارئ حالياً.');
        onNotify('تعذّر تحميل ملف التلاوة لهذه الآية حالياً');
        return;
      }

      const file = new File([result.blob], result.fileName, { type: 'audio/mpeg' });

      if (
        typeof navigator !== 'undefined' &&
        navigator.share &&
        (!navigator.canShare || navigator.canShare({ files: [file] }))
      ) {
        try {
          await navigator.share({
            files: [file],
            title: `${surahDisplay} — الآية ${toArabicDigits(ayahNum)} (${reciter.name})`,
          });
          setAudioNotice(null);
          onNotify('تمت مشاركة المقطع الصوتي');
          return;
        } catch (err) {
          if (err instanceof Error && err.name === 'AbortError') {
            setAudioNotice(null);
            return;
          }
        }
      }

      triggerBlobDownload(result.blob, result.fileName);
      setAudioNotice(
        result.usedFallbackReciter
          ? 'تم تنزيل المقطع الصوتي (بقارئ بديل متاح للمشاركة).'
          : 'تم تنزيل المقطع الصوتي على جهازك'
      );
      onNotify('تم حفظ المقطع الصوتي للمشاركة');
    } catch {
      setAudioNotice('تعذّر تجهيز المقطع الصوتي لهذا القارئ حالياً.');
      onNotify('تعذّر مشاركة الصوت لهذه الآية حالياً');
    } finally {
      setIsPreparingAudio(false);
    }
  };

  return (
    <div className="space-y-3">
      {/* البطاقة الفاخرة ذات خلفية الشوكولاتة الداكنة والإطار الذهبي الرفيع */}
      <div
        className="relative w-full mx-auto max-w-[400px] rounded-[24px] p-3.5 sm:p-4 overflow-hidden shadow-[0_24px_55px_-20px_rgba(12,6,3,0.75)] select-none"
        style={{
          background:
            'radial-gradient(circle at 50% 38%, rgba(201,162,75,0.16) 0%, rgba(130,82,42,0.05) 45%, rgba(18,10,6,0) 75%), linear-gradient(155deg, #2B1A12 0%, #1F130D 48%, #120A06 100%)',
          border: '1.5px solid rgba(201,162,75,0.72)',
        }}
      >
        {/* الإطار الداخلي الرفيع مع زخارف الزوايا البسيطة */}
        <div
          className="relative rounded-[18px] px-4 py-5 sm:px-5 sm:py-6 flex flex-col justify-between gap-4 min-h-[490px]"
          style={{
            border: '1px solid rgba(201,162,75,0.34)',
          }}
        >
          {/* زخارف الزوايا الذهبية الدقيقة */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2 right-2 w-4 h-4 border-t-[1.5px] border-r-[1.5px] border-[#DFBA63]/75 rounded-tr-[4px]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2 left-2 w-4 h-4 border-t-[1.5px] border-l-[1.5px] border-[#DFBA63]/75 rounded-tl-[4px]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-2 right-2 w-4 h-4 border-b-[1.5px] border-r-[1.5px] border-[#DFBA63]/75 rounded-br-[4px]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-2 left-2 w-4 h-4 border-b-[1.5px] border-l-[1.5px] border-[#DFBA63]/75 rounded-bl-[4px]"
          />

          {/* اسم السورة ورقم الآية */}
          <div className="text-center space-y-2 pt-1">
            <p
              dir="rtl"
              className="text-sm sm:text-[15px] font-bold font-surah-title tracking-wide"
              style={{ color: '#DFBA63' }}
            >
              {surahDisplay} • الآية {toArabicDigits(ayahNum)}
            </p>
            <div className="flex items-center justify-center gap-2">
              <span className="h-px w-12 bg-[#C9A24B]/40" />
              <span className="w-1.5 h-1.5 rotate-45 bg-[#DFBA63]" />
              <span className="h-px w-12 bg-[#C9A24B]/40" />
            </div>
          </div>

          {/* منطقة الآية بخط الشمرلي (أكبر عنصر في البطاقة) والترجمة الإنجليزية أسفلها */}
          <div className="flex-1 flex flex-col items-center justify-center gap-4 my-1">
            {isLoadingGlyphs ? (
              <div className="py-8 flex flex-col items-center gap-2 text-[#DFBA63]">
                <Loader2 className="w-6 h-6 animate-spin" />
                <span className="text-xs text-[#F7EEDB]/75">جاري تحميل الآية بالشمرلي...</span>
              </div>
            ) : glyphResult?.status === 'ready' ? (
              <div
                dir="rtl"
                className="w-full text-center leading-[1.85] break-words px-1"
                style={{
                  color: '#F7EEDB',
                  fontSize: 'clamp(1.75rem, 6.2vw, 2.35rem)',
                }}
              >
                {glyphResult.segments.map((seg, sIdx) => (
                  <span
                    key={`${seg.fontFile}-${sIdx}`}
                    style={{ fontFamily: `"${seg.fontFamily}"` }}
                  >
                    {seg.text}
                  </span>
                ))}
              </div>
            ) : glyphResult?.status === 'crop' ? (
              <div className="w-full flex items-center justify-center px-1 py-1">
                <img
                  src={glyphResult.crop.dataUrl}
                  alt={`${surahDisplay} — الآية ${toArabicDigits(ayahNum)}`}
                  draggable={false}
                  className="max-w-full w-auto object-contain select-none"
                  style={{
                    maxHeight:
                      glyphResult.crop.strips.length <= 1
                        ? '92px'
                        : glyphResult.crop.strips.length <= 3
                          ? '200px'
                          : '265px',
                  }}
                />
              </div>
            ) : (
              <div
                dir="rtl"
                className="w-full rounded-2xl border px-3.5 py-4 text-center space-y-1.5"
                style={{
                  borderColor: 'rgba(201,162,75,0.42)',
                  backgroundColor: 'rgba(201,162,75,0.08)',
                }}
              >
                <div className="flex items-center justify-center gap-1.5 text-[#DFBA63]">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span className="text-xs sm:text-[13px] font-bold">
                    تعذّر تحميل الآية حالياً
                  </span>
                </div>
                <p className="text-[11px] leading-relaxed text-[#F7EEDB]/80">
                  {glyphResult?.reason || 'تحقّق من الاتصال بالإنترنت وحاول مرة أخرى.'}
                </p>
              </div>
            )}

            {/* فاصل رفيع والترجمة الإنجليزية الكاملة Sahih International */}
            <div className="w-full text-center space-y-1.5 pt-1">
              <div className="mx-auto h-px w-16 bg-[#C9A24B]/30 mb-2" />
              {isLoadingTranslation ? (
                <p className="text-[11px] text-[#E6D8BE]/60" dir="ltr">
                  Loading Sahih International translation...
                </p>
              ) : translation ? (
                <>
                  <p
                    dir="ltr"
                    className="text-[12.5px] sm:text-[13.5px] leading-relaxed font-serif"
                    style={{ color: '#E6D8BE' }}
                  >
                    {translation}
                  </p>
                  <p
                    dir="ltr"
                    className="text-[10px] tracking-wider uppercase"
                    style={{ color: 'rgba(223,186,99,0.78)' }}
                  >
                    — Sahih International
                  </p>
                </>
              ) : (
                <p className="text-[11px] text-[#E6D8BE]/60" dir="ltr">
                  English translation unavailable offline
                </p>
              )}
            </div>
          </div>

          {/* منطقة القارئ والموجة الصوتية الذهبية المتزامنة مع التلاوة */}
          <div
            className="rounded-2xl border px-3.5 py-3 space-y-2.5"
            style={{
              backgroundColor: 'rgba(255,244,224,0.045)',
              borderColor: 'rgba(201,162,75,0.32)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              {onTogglePlayPause ? (
                <button
                  type="button"
                  data-testid="shamarli-card-play-btn"
                  onPointerDown={(e) => e.stopPropagation()}
                  onTouchStart={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onTogglePlayPause(ayah);
                  }}
                  aria-label={effectivePlaying ? 'إيقاف مؤقت' : 'تشغيل التلاوة'}
                  className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition active:scale-95 cursor-pointer"
                  style={{
                    backgroundColor: '#DFBA63',
                    color: '#1F130D',
                  }}
                >
                  {effectivePlaying ? (
                    <Pause className="w-3.5 h-3.5 fill-current" />
                  ) : (
                    <Play className="w-3.5 h-3.5 fill-current translate-x-[0.5px]" />
                  )}
                </button>
              ) : (
                <span className="w-2 h-2 rounded-full bg-[#DFBA63] shrink-0" />
              )}
              <p
                dir="rtl"
                className="text-xs font-bold truncate flex-1 text-center"
                style={{ color: '#F7EEDB' }}
              >
                {activeReciterLabel}
              </p>
              {onTogglePlayPause ? (
                <span className="w-8 shrink-0" />
              ) : (
                <span className="w-2 shrink-0" />
              )}
            </div>

            {/* الموجة الصوتية التفاعلية: الجزء المتلوّ ذهبي */}
            <div
              dir="ltr"
              role="slider"
              aria-label="تقدم التلاوة"
              aria-valuemin={0}
              aria-valuemax={Math.max(1, Math.round(duration))}
              aria-valuenow={Math.round(currentTime)}
              tabIndex={0}
              onPointerDown={(e) => e.stopPropagation()}
              onTouchStart={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                const rect = e.currentTarget.getBoundingClientRect();
                if (rect.width > 0) {
                  handleSeekRatio((e.clientX - rect.left) / rect.width);
                }
              }}
              className="flex items-center justify-between gap-[2px] h-10 cursor-pointer"
            >
              {waveform.map((amp, idx) => {
                const ratio = idx / Math.max(1, WAVE_BAR_COUNT - 1);
                const played = progress > 0 && ratio <= progress;
                return (
                  <span
                    key={idx}
                    className="flex-1 rounded-full transition-colors duration-150"
                    style={{
                      height: `${Math.max(18, Math.round(amp * 100))}%`,
                      background: played
                        ? 'linear-gradient(180deg, #F0CF7B 0%, #C5963B 100%)'
                        : 'rgba(247,238,219,0.24)',
                    }}
                  />
                );
              })}
            </div>

            {/* شريط التقدم والوقت المنقضي / الإجمالي */}
            <div dir="ltr" className="space-y-1">
              <div className="relative h-1.5 rounded-full bg-[#F7EEDB]/15 overflow-hidden">
                <div
                  className="absolute inset-y-0 left-0 rounded-full bg-[#DFBA63] transition-all duration-150"
                  style={{ width: `${Math.round(progress * 1000) / 10}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[10.5px] font-medium tabular-nums">
                <span style={{ color: '#DFBA63' }}>{formatAudioClock(currentTime)}</span>
                <span style={{ color: 'rgba(247,238,219,0.72)' }}>
                  {formatAudioClock(duration)}
                </span>
              </div>
            </div>
          </div>

          {/* الشعار الأصلي (أخضر وذهبي) + اسم التطبيق الصغير */}
          <div className="flex items-center justify-center gap-2 pt-0.5">
            <div
              className="w-7 h-7 rounded-full overflow-hidden border shrink-0"
              style={{
                borderColor: 'rgba(201,162,75,0.85)',
                backgroundColor: '#0F3B2E',
              }}
            >
              <img
                src="/logo.png"
                alt="شعار روح وريحان"
                className="w-full h-full object-cover scale-[1.06]"
              />
            </div>
            <span
              className="text-xs font-surah-title font-bold"
              style={{ color: 'rgba(247,238,219,0.88)' }}
            >
              رَوْحٌ وَرَيْحَانٌ — بواسطة روح وريحان
            </span>
          </div>
        </div>
      </div>

      {/* خيارات الدقة والمشاركة (1080×1920 و 2160×3840 4K + مشاركة الصوت) */}
      {showExportControls && (
        <div className="space-y-2.5 max-w-[400px] mx-auto">
          {false && (<><div className="grid grid-cols-2 gap-1.5 rounded-xl bg-black/5 dark:bg-white/5 p-1 border border-[#d6c9b2]/60 dark:border-white/10">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setResolution('1080x1920');
              }}
              className={`py-1.5 px-2 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                resolution === '1080x1920'
                  ? 'bg-[#2B1A12] text-[#DFBA63] shadow-sm border border-[#C9A24B]/50'
                  : 'text-[#5b665f] dark:text-[#b8c4bc]'
              }`}
            >
              1080×1920 (ستوري)
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setResolution('2160x3840');
              }}
              className={`py-1.5 px-2 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                resolution === '2160x3840'
                  ? 'bg-[#2B1A12] text-[#DFBA63] shadow-sm border border-[#C9A24B]/50'
                  : 'text-[#5b665f] dark:text-[#b8c4bc]'
              }`}
            >
              2160×3840 (4K رأسي)
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={isExportingImage}
              onClick={(e) => {
                e.stopPropagation();
                void handleShareImage();
              }}
              className="min-h-[44px] px-3 py-2 rounded-xl bg-[#2B1A12] hover:bg-[#3A2419] text-[#F7EEDB] border border-[#C9A24B]/70 text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-[0.98] disabled:opacity-60 cursor-pointer"
            >
              {isExportingImage ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#DFBA63]" />
              ) : (
                <Share2 className="w-4 h-4 text-[#DFBA63]" />
              )}
              <span>مشاركة البطاقة</span>
            </button>

            <button
              type="button"
              disabled={isExportingImage}
              onClick={(e) => {
                e.stopPropagation();
                void handleSaveImage();
              }}
              className="min-h-[44px] px-3 py-2 rounded-xl bg-[#FAF7F0] hover:bg-[#F1ECE0] dark:bg-[#1e2621] text-[#2B1A12] dark:text-[#F7EEDB] border border-[#C9A24B]/50 text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-[0.98] disabled:opacity-60 cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#B88C2F]" />
              <span>حفظ PNG</span>
            </button>
          </div>

          <button
            type="button"
            disabled={isPreparingAudio}
            onClick={(e) => {
              e.stopPropagation();
              void handleShareAudio();
            }}
            className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#0F3B2E] hover:bg-[#155240] text-[#F7EEDB] border border-[#C9A24B]/55 text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-[0.98] disabled:opacity-60 cursor-pointer"
          >
            {isPreparingAudio ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#DFBA63]" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#DFBA63]" />
            )}
            <span>مشاركة المقطع الصوتي ({reciter.name})</span>
          </button>

          
            </>) }<label className="flex items-center justify-between gap-3 rounded-xl border border-[#d6c9b2]/70 dark:border-white/10 bg-black/5 dark:bg-white/5 px-3 py-2"><span className="text-sm font-bold">إلى الآية <span className="text-xs font-medium opacity-70">({toArabicDigits(selectedEndAyah - ayahNum + 1)} {selectedEndAyah === ayahNum ? 'آية واحدة' : 'آيات'})</span></span><select aria-label="إلى الآية" value={selectedEndAyah} onChange={(e) => setEndAyahSel(Number(e.target.value))} onClick={(e) => e.stopPropagation()} className="min-h-[40px] rounded-lg border border-[#C9A24B]/60 bg-white dark:bg-[#1e2621] px-3 text-sm font-bold cursor-pointer">{Array.from({ length: Math.max(1, surahAyahCount - ayahNum + 1) }, (_, i) => ayahNum + i).map((n) => (<option key={n} value={n}>{toArabicDigits(n)}{n === ayahNum ? ' (آية واحدة)' : ''}</option>))}</select></label><button type="button" disabled={isExportingVideo} style={{ backgroundColor: '#1a7f4b', color: '#ffffff' }} onClick={(e) => { e.stopPropagation(); void handleExportVideo(); }} className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#2B1A12] hover:bg-[#3A2419] text-[#F7EEDB] border border-[#C9A24B]/70 text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-[0.98] disabled:opacity-60 cursor-pointer">{isExportingVideo ? <Loader2 className="w-4 h-4 animate-spin text-[#DFBA63]" /> : <Download className="w-4 h-4 text-[#DFBA63]" />}<span>توليد الفيديو المسموع</span></button>
        <button type="button" onClick={async (e) => { e.stopPropagation(); let texts = ''; try { const r = await fetch('https://api.alquran.cloud/v1/surah/' + surahNum + '/quran-uthmani'); const j = await r.json(); texts = ((j && j.data && j.data.ayahs) || []).filter((a: any) => a.numberInSurah >= ayahNum && a.numberInSurah <= selectedEndAyah).map((a: any) => a.text + ' (' + toArabicDigits(a.numberInSurah) + ')').join(' '); } catch { texts = ''; } const rangeLabel = selectedEndAyah > ayahNum ? 'الآيات ' + toArabicDigits(ayahNum) + ' إلى ' + toArabicDigits(selectedEndAyah) : 'الآية ' + toArabicDigits(ayahNum); const nl = String.fromCharCode(10); const shareText = (texts || (ayah as any).text || '') + nl + surahDisplay + ' — ' + rangeLabel + nl + 'بواسطة روح وريحان'; try { if (navigator.share) { await navigator.share({ title: 'روح وريحان', text: shareText }); } else { await navigator.clipboard.writeText(shareText); onNotify('تم نسخ النص للمشاركة'); } } catch { /* إلغاء المستخدم */ } }} className="w-full min-h-[48px] px-3 py-2.5 rounded-xl bg-[#2B1A12] hover:bg-[#3A2419] text-[#F7EEDB] border border-[#C9A24B]/50 font-bold text-sm flex items-center justify-center gap-2 transition active:scale-[0.99] cursor-pointer"><Share2 className="w-4 h-4 text-[#DFBA63]" /><span>مشاركة نصية</span></button>
            {audioNotice && (
            <p className="text-[11px] text-center text-[#5b665f] dark:text-[#d6c9b2]">
              {audioNotice}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
