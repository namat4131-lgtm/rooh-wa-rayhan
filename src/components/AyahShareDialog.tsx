import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  ChevronDown,
  Image as ImageIcon,
  FileText,
  Volume2,
  Share2,
  Download,
  Loader2,
  Check,
  Palette,
} from 'lucide-react';
import { Reciter } from '../types';
import {
  SHARE_CARD_THEMES,
  ShareCardThemeId,
  ShareCardPayload,
  formatAyahsListForShare,
  renderShareCardBlob,
  toEasternArabicDigits,
} from '../utils/shareCardGenerator';
import { buildAyahRangeAudioFile } from '../utils/ayahAudioShare';
import {
  SHARE_UNAVAILABLE_MESSAGE,
  buildSafeMediaFileName,
  downloadBlobToDevice,
  shareBlobWithFallback,
  shareFileNatively,
} from '../utils/mediaDownload';
import { ShamarliAudioCard, ShamarliAudioCardAyah } from './ShamarliAudioCard';
import { ROOH_LOGO_DATA_URL } from '../utils/roohLogoData';
import { Clapperboard } from 'lucide-react';

export interface ShareDialogAyahItem {
  number: number;
  numberInSurah: number;
  text: string;
  surah: {
    number: number;
    name: string;
    englishName: string;
  };
}

interface AyahShareDialogProps {
  isOpen: boolean;
  onClose: () => void;
  selectedAyah: ShareDialogAyahItem;
  liveAyah?: ShareDialogAyahItem | null;
  currentSurahAyahsOnPage: ShareDialogAyahItem[];
  pageAyahs: ShareDialogAyahItem[];
  currentPage: number;
  selectedReciter: Reciter;
  isPlayingAudio?: boolean;
  ayahTiming?: { startSec: number; endSec: number } | null;
  onTogglePlayPause?: (displayedAyah: ShamarliAudioCardAyah) => void;
  onOpenReciterPicker?: () => void;
  onNotify: (message: string) => void;
}

const CARD_THEME_STORAGE_KEY = 'rwr_share_card_theme_v1';

function readSavedCardTheme(): ShareCardThemeId {
  try {
    const saved = localStorage.getItem(CARD_THEME_STORAGE_KEY) as ShareCardThemeId | null;
    if (saved && SHARE_CARD_THEMES.some((t) => t.id === saved)) {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return 'emerald_gold';
}

export const AyahShareDialog: React.FC<AyahShareDialogProps> = ({
  isOpen,
  onClose,
  selectedAyah,
  liveAyah,
  currentSurahAyahsOnPage,
  pageAyahs,
  currentPage,
  selectedReciter,
  isPlayingAudio = false,
  ayahTiming = null,
  onTogglePlayPause,
  onOpenReciterPicker,
  onNotify,
}) => {
  const [fromAyahNum, setFromAyahNum] = useState<number>(selectedAyah.numberInSurah);
  const [toAyahNum, setToAyahNum] = useState<number>(selectedAyah.numberInSurah);
  const [shareMode, setShareMode] = useState<'shamarli' | 'image' | 'text' | 'audio'>('shamarli');
  const [cardTheme, setCardTheme] = useState<ShareCardThemeId>(() => readSavedCardTheme());
  const [includeAttribution, setIncludeAttribution] = useState<boolean>(true);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [cardBlob, setCardBlob] = useState<Blob | null>(null);
  const [cardFile, setCardFile] = useState<File | null>(null);
  const [isGeneratingCard, setIsGeneratingCard] = useState<boolean>(false);

  const [isPreparingAudio, setIsPreparingAudio] = useState<boolean>(false);
  const [audioProgressText, setAudioProgressText] = useState<string>('');
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const backdropPointerDownRef = useRef<boolean>(false);
  const [activeCardAyah, setActiveCardAyah] = useState<ShamarliAudioCardAyah>(selectedAyah);
  const [shamarliRange, setShamarliRange] = useState<{ start: number; end: number }>({
    start: selectedAyah.numberInSurah,
    end: selectedAyah.numberInSurah,
  });

  // عند فتح النافذة: اعرض الآية النشطة إن كانت التلاوة تعمل، وإلا فاعرض الآية التي فُتحت عليها النافذة
  useEffect(() => {
    if (!isOpen) return;
    setActiveCardAyah(isPlayingAudio && liveAyah ? liveAyah : selectedAyah);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  // أثناء التلاوة المفتوحة: تابع أي انتقال للآية التالية تلقائياً (حتى عند عبور الصفحة أو السورة)
  useEffect(() => {
    if (!isOpen || !isPlayingAudio || !liveAyah) return;
    setActiveCardAyah(liveAyah);
  }, [isOpen, isPlayingAudio, liveAyah?.surah.number, liveAyah?.numberInSurah]);

  const activeShamarliAyah = activeCardAyah;

  // ضبط نطاق الآيات عند فتح النافذة (الانتقال تلقائياً لنطاق الآية عند الفتح فقط حتى لا نلغي تبويب المستخدم أثناء التلاوة)
  useEffect(() => {
    if (isOpen && selectedAyah && shareMode !== 'shamarli') {
      setFromAyahNum(selectedAyah.numberInSurah);
      setToAyahNum(selectedAyah.numberInSurah);
      setStatusNotice(null);
      setAudioProgressText('');
    }
  }, [isOpen, selectedAyah.number, shareMode]);

  useEffect(() => {
    if (isOpen) {
      setShareMode('shamarli');
    }
  }, [isOpen]);

  // إغلاق بزر Escape
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const handleSelectCardTheme = (themeId: ShareCardThemeId) => {
    setCardTheme(themeId);
    setShareMode('image');
    try {
      localStorage.setItem(CARD_THEME_STORAGE_KEY, themeId);
    } catch {
      // ignore storage errors
    }
  };

  const minNum = Math.min(fromAyahNum, toAyahNum);
  const maxNum = Math.max(fromAyahNum, toAyahNum);

  const listToShare = useMemo(() => {
    const filtered = pageAyahs.filter(
      (a) =>
        a.surah.number === selectedAyah.surah.number &&
        a.numberInSurah >= minNum &&
        a.numberInSurah <= maxNum
    );
    return filtered.length > 0 ? filtered : [selectedAyah];
  }, [pageAyahs, selectedAyah, minNum, maxNum]);

  const surahDisplayName = selectedAyah.surah.name.startsWith('سورة')
    ? selectedAyah.surah.name
    : `سورة ${selectedAyah.surah.name}`;

  const ayahRangeLabel =
    minNum === maxNum
      ? `الآية ${toEasternArabicDigits(minNum)}`
      : `الآيات ${toEasternArabicDigits(minNum)} - ${toEasternArabicDigits(maxNum)}`;

  const fullRangeRef = `${surahDisplayName} · ${ayahRangeLabel}`;
  const formattedVersesBody = useMemo(() => formatAyahsListForShare(listToShare), [listToShare]);

  const cardPayload: ShareCardPayload = useMemo(
    () => ({
      categoryLabel: listToShare.length > 1 ? 'آيات كريمة' : 'آية كريمة',
      title: surahDisplayName,
      subtitle: `${ayahRangeLabel} · الصفحة ${toEasternArabicDigits(currentPage)}`,
      text: formattedVersesBody,
      source: `${fullRangeRef} · الصفحة ${toEasternArabicDigits(currentPage)}`,
      fileName: `rooh_wa_rayhan_${selectedAyah.surah.number}_${minNum}${maxNum !== minNum ? `_${maxNum}` : ''}`,
      useUthmaniFont: true,
      themeId: cardTheme,
      includeAttribution,
    }),
    [
      listToShare.length,
      surahDisplayName,
      ayahRangeLabel,
      currentPage,
      formattedVersesBody,
      fullRangeRef,
      selectedAyah.surah.number,
      minNum,
      maxNum,
      cardTheme,
      includeAttribution,
    ]
  );

  // توليد ومعاينة البطاقة وتجهيز كائن File مسبقاً للحفاظ على تفعيل المستخدم (user-activation) عند الضغط على مشاركة
  useEffect(() => {
    if (!isOpen || shareMode !== 'image') return;

    let cancelled = false;
    setIsGeneratingCard(true);

    renderShareCardBlob(cardPayload)
      .then((blob) => {
        if (cancelled) return;
        setCardBlob(blob);
        if (blob) {
          const safeName = buildSafeMediaFileName(cardPayload.fileName || 'ayah_card', 'png');
          setCardFile(new File([blob], safeName, { type: 'image/png' }));
          const url = URL.createObjectURL(blob);
          setPreviewUrl((prev) => {
            if (prev) URL.revokeObjectURL(prev);
            return url;
          });
        } else {
          setCardFile(null);
        }
      })
      .finally(() => {
        if (!cancelled) setIsGeneratingCard(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, shareMode, cardPayload]);

  // تنظيف رابط المعاينة وكائنات الصورة من الذاكرة عند الإغلاق أو إلغاء التركيب
  useEffect(() => {
    if (!isOpen) {
      setCardBlob(null);
      setCardFile(null);
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
    }
  }, [isOpen]);

  useEffect(() => {
    return () => {
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
    };
  }, []);

  if (!isOpen) return null;

  const formattedPlainShareText = [
    formattedVersesBody,
    `[${fullRangeRef}]`,
    ...(includeAttribution ? ['بواسطة روح وريحان'] : []),
  ].join('\n\n');

  const triggerDownloadBlob = (blob: Blob, fileName: string) => {
    const res = downloadBlobToDevice(blob, fileName);
    if (!res.ok) {
      setStatusNotice(res.error || 'تعذّر بدء تنزيل الملف.');
    }
    return res.ok;
  };

  const handleSaveCardOnly = async () => {
    const blob = cardBlob || (await renderShareCardBlob(cardPayload));
    if (!blob) {
      setStatusNotice('تعذّر تجهيز صورة البطاقة.');
      return;
    }
    const fileName = buildSafeMediaFileName(cardPayload.fileName || 'ayah_card', 'png');
    if (triggerDownloadBlob(blob, fileName)) {
      setStatusNotice('تم إرسال صورة البطاقة إلى مجلد التنزيلات (Downloads).');
      onNotify('تم حفظ بطاقة الآيات على جهازك بنجاح');
    }
  };

  const handleExecutePrimaryShare = async () => {
    setStatusNotice(null);

    // 1. مشاركة صورة (البطاقة الاحترافية) عبر الإجراء الموحّد دون await مسبق يكسر user-activation
    if (shareMode === 'image') {
      let blobToShare = cardBlob;
      let fileNameToShare =
        cardFile?.name || buildSafeMediaFileName(cardPayload.fileName || 'ayah_card', 'png');
      if (!blobToShare) {
        const rendered = await renderShareCardBlob(cardPayload);
        if (!rendered) {
          setStatusNotice('تعذّر تجهيز صورة البطاقة حالياً.');
          return;
        }
        blobToShare = rendered;
        fileNameToShare = buildSafeMediaFileName(cardPayload.fileName || 'ayah_card', 'png');
        const nextFile = new File([rendered], fileNameToShare, { type: 'image/png' });
        setCardBlob(rendered);
        setCardFile(nextFile);
      }

      const rawSurahName = selectedAyah.surah.name.replace(/^سورة\s+/, '').trim();
      const shareResult = await shareBlobWithFallback({
        blob: blobToShare,
        fileName: fileNameToShare,
        mimeType: 'image/png',
        title: `سورة ${rawSurahName} — ${ayahRangeLabel}`,
        text: `${fullRangeRef} — بواسطة روح وريحان`,
        fallbackToast: SHARE_UNAVAILABLE_MESSAGE,
        onToast: onNotify,
      });
      if (shareResult === 'shared') {
        onClose();
      }
      return;
    }

    // 2. مشاركة نص
    if (shareMode === 'text') {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        try {
          await navigator.clipboard.writeText(formattedPlainShareText);
        } catch {
          // ignore
        }
      }

      if (typeof navigator !== 'undefined' && navigator.share) {
        try {
          await navigator.share({
            title: fullRangeRef,
            text: formattedPlainShareText,
          });
          onClose();
          return;
        } catch (err) {
          if (err instanceof DOMException && err.name === 'AbortError') return;
        }
      }

      onNotify('تم نسخ نص الآيات للمشاركة');
      onClose();
      return;
    }

    // 3. مشاركة مسموعة (ملف MP3 لتلاوة الآيات المحددة بصوت القارئ المختار)
    if (isPreparingAudio) return;
    setIsPreparingAudio(true);
    setAudioProgressText(
      listToShare.length > 1
        ? `جاري تجهيز التلاوة (٠ / ${toEasternArabicDigits(listToShare.length)})...`
        : 'جاري تجهيز ملف التلاوة الصوتي...'
    );

    try {
      const result = await buildAyahRangeAudioFile(
        listToShare,
        selectedReciter,
        (done, total) => {
          setAudioProgressText(
            total > 1
              ? `جاري تجهيز التلاوة (${toEasternArabicDigits(done)} / ${toEasternArabicDigits(total)})...`
              : 'جاري تجهيز ملف التلاوة الصوتي...'
          );
        }
      );

      const audioCaptionLines = [
        `تلاوة ${fullRangeRef}`,
        `بصوت القارئ: ${selectedReciter.name}`,
        formattedVersesBody,
      ];
      if (includeAttribution) {
        audioCaptionLines.push('بواسطة روح وريحان');
      }
      const audioCaption = audioCaptionLines.join('\n\n');

      if (result.blob) {
        const audioFile = new File([result.blob], result.fileName, {
          type: 'audio/mpeg',
        });

        const audioShareRes = await shareFileNatively(audioFile);
        if (audioShareRes === 'shared') {
          onClose();
          return;
        }
        if (audioShareRes === 'aborted') {
          return;
        }

        if (triggerDownloadBlob(result.blob, result.fileName)) {
          onNotify('تم تجهيز وحفظ ملف التلاوة الصوتي (MP3) للمشاركة');
        }
        onClose();
        return;
      }

      // في حال تعذر جلب الملف المباشر بسبب قيود الشبكة، نشارك رابط التلاوة مع النص
      const fallbackText = `${audioCaption}\n\nرابط التلاوة:\n${result.fallbackUrl}`;
      if (typeof navigator !== 'undefined' && navigator.share) {
        try {
          await navigator.share({
            title: `${fullRangeRef} — ${selectedReciter.name}`,
            text: fallbackText,
          });
          onClose();
          return;
        } catch (err) {
          if (err instanceof DOMException && err.name === 'AbortError') return;
        }
      }

      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        try {
          await navigator.clipboard.writeText(fallbackText);
        } catch {
          // ignore
        }
      }
      setStatusNotice('تعذّر تحميل ملف التلاوة حالياً؛ تم نسخ تفاصيل التلاوة ورابطها.');
    } finally {
      setIsPreparingAudio(false);
      setAudioProgressText('');
    }
  };

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ayah-share-dialog-title"
      data-testid="ayah-share-dialog"
      data-safe-area-managed="true"
      onPointerDown={(e) => {
        backdropPointerDownRef.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        const shouldClose =
          e.isTrusted &&
          backdropPointerDownRef.current &&
          e.target === e.currentTarget;
        backdropPointerDownRef.current = false;
        if (shouldClose) {
          onClose();
        }
      }}
      className="fixed inset-0 z-[75] bg-black/55 backdrop-blur-[2px] flex items-end sm:items-center justify-center px-0 pt-[max(0.5rem,var(--rwr-safe-top,0px))] pb-[calc(0.875rem_+_var(--rwr-safe-bottom,0px))] sm:p-4 sm:pt-[max(1rem,var(--rwr-safe-top,0px))] sm:pb-[max(1rem,var(--rwr-safe-bottom,0px))] animate-fade-in"
    >
      <div
        data-no-safe-scroll-pad="true"
        onPointerDown={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-[440px] max-h-[calc(100dvh-var(--rwr-safe-top,0px)-var(--rwr-safe-bottom,0px)-1.75rem)] overflow-y-auto overscroll-contain rounded-[28px] border px-4 pt-4 pb-5 sm:p-5 shadow-2xl space-y-4"
        style={{
          backgroundColor: 'var(--theme-surface)',
          borderColor: 'var(--theme-border)',
          color: 'var(--theme-text)',
        }}
      >
        {/* مقبض الجوال */}
        <div
          className="w-10 h-1.5 rounded-full mx-auto sm:hidden opacity-35"
          style={{ backgroundColor: 'var(--theme-text-muted)' }}
          aria-hidden="true"
        />

        {/* الترويسة مع شعار روح وريحان */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={ROOH_LOGO_DATA_URL}
              alt="شعار روح وريحان"
              className="w-9 h-9 rounded-full object-cover border shrink-0"
              style={{ borderColor: 'var(--theme-border)' }}
            />
            <div className="min-w-0">
              <h3
                id="ayah-share-dialog-title"
                className="font-surah-title font-bold text-xl leading-snug truncate"
                style={{ color: 'var(--theme-text-heading)' }}
              >
                مشاركة الآيات
              </h3>
              <p className="text-[11.5px] truncate" style={{ color: 'var(--theme-text-muted)' }}>
                {shareMode === 'shamarli'
                  ? `${
                      activeShamarliAyah.surah.name.startsWith('سورة')
                        ? activeShamarliAyah.surah.name
                        : `سورة ${activeShamarliAyah.surah.name}`
                    } — ${
                      shamarliRange.end > shamarliRange.start
                        ? `الآيات ${toEasternArabicDigits(shamarliRange.start)} - ${toEasternArabicDigits(shamarliRange.end)}`
                        : `الآية ${toEasternArabicDigits(activeShamarliAyah.numberInSurah)}`
                    }`
                  : fullRangeRef}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة المشاركة"
            className="w-9 h-9 rounded-2xl border flex items-center justify-center cursor-pointer rwr-focus shrink-0"
            style={{
              backgroundColor: 'var(--theme-surface-alt)',
              borderColor: 'var(--theme-border)',
              color: 'var(--theme-text-muted)',
            }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* اختيار النطاق: من / إلى (لأنماط الصورة والنص والصوت الكلاسيكية) */}
        {shareMode !== 'shamarli' && (
        <div
          className="grid grid-cols-2 gap-3 p-3 rounded-2xl border"
          style={{
            backgroundColor: 'var(--theme-surface-alt)',
            borderColor: 'var(--theme-border)',
          }}
        >
          <div className="space-y-1">
            <label
              className="block text-[11px] font-bold text-center"
              style={{ color: 'var(--theme-text-muted)' }}
            >
              من
            </label>
            <div className="relative">
              <select
                value={fromAyahNum}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setFromAyahNum(val);
                  if (toAyahNum < val) setToAyahNum(val);
                }}
                className="w-full appearance-none rounded-xl border py-1.5 pr-2.5 pl-7 text-center text-[13.5px] font-bold cursor-pointer rwr-focus"
                style={{
                  backgroundColor: 'var(--theme-surface)',
                  borderColor: 'var(--theme-border)',
                  color: 'var(--theme-text-heading)',
                }}
              >
                {currentSurahAyahsOnPage.map((a) => (
                  <option key={a.number} value={a.numberInSurah}>
                    {a.surah.name}: {toEasternArabicDigits(a.numberInSurah)}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="w-3.5 h-3.5 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none"
                style={{ color: 'var(--theme-text-muted)' }}
              />
            </div>
          </div>

          <div className="space-y-1">
            <label
              className="block text-[11px] font-bold text-center"
              style={{ color: 'var(--theme-text-muted)' }}
            >
              إلى
            </label>
            <div className="relative">
              <select
                value={toAyahNum}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setToAyahNum(val);
                  if (val < fromAyahNum) setFromAyahNum(val);
                }}
                className="w-full appearance-none rounded-xl border py-1.5 pr-2.5 pl-7 text-center text-[13.5px] font-bold cursor-pointer rwr-focus"
                style={{
                  backgroundColor: 'var(--theme-surface)',
                  borderColor: 'var(--theme-border)',
                  color: 'var(--theme-text-heading)',
                }}
              >
                {currentSurahAyahsOnPage.map((a) => (
                  <option key={a.number} value={a.numberInSurah}>
                    {a.surah.name}: {toEasternArabicDigits(a.numberInSurah)}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="w-3.5 h-3.5 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none"
                style={{ color: 'var(--theme-text-muted)' }}
              />
            </div>
          </div>
        </div>
        )}

        {/* خيارات المشاركة: بطاقة الشمرلي الفاخرة / صورة / نص / تلاوة مسموعة */}
        {false && (<><div className="grid grid-cols-4 gap-1.5" role="radiogroup" aria-label="نوع المشاركة">
          {[
            { id: 'shamarli' as const, label: 'الشمرلي', Icon: Clapperboard },
            { id: 'image' as const, label: 'صورة', Icon: ImageIcon },
            { id: 'text' as const, label: 'نص', Icon: FileText },
            { id: 'audio' as const, label: 'صوت', Icon: Volume2 },
          ].map(({ id, label, Icon }) => {
            const isSelected = shareMode === id;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                data-testid={`share-mode-${id}`}
                onClick={() => setShareMode(id)}
                className="min-h-[52px] px-1.5 py-2 rounded-2xl border flex flex-col items-center justify-center gap-1 text-[11px] font-bold transition-all cursor-pointer rwr-focus"
                style={
                  isSelected
                    ? id === 'shamarli'
                      ? {
                          backgroundColor: '#2B1A12',
                          borderColor: '#C9A24B',
                          color: '#DFBA63',
                        }
                      : {
                          backgroundColor: 'var(--theme-primary)',
                          borderColor: 'var(--theme-primary)',
                          color: '#FFFFFF',
                        }
                    : {
                        backgroundColor: 'var(--theme-surface-alt)',
                        borderColor: 'var(--theme-border)',
                        color: 'var(--theme-text-heading)',
                      }
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="leading-tight text-center">{label}</span>
              </button>
            );
          })}
        </div>

        </>)} {shareMode === 'shamarli' && (
          <ShamarliAudioCard
            ayah={activeShamarliAyah}
            reciter={selectedReciter}
            isPlaying={isPlayingAudio}
            ayahTiming={ayahTiming}
            onTogglePlayPause={onTogglePlayPause}
            onRangeChange={(start, end) =>
              setShamarliRange((prev) =>
                prev.start === start && prev.end === end ? prev : { start, end }
              )
            }
            onNotify={onNotify}
            showExportControls
          />
        )}

        {/* سمات البطاقة (٥ سمات لونية هادئة بتحديث فوري للمعاينة) */}
        {shareMode === 'image' && (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span
              className="text-xs font-extrabold inline-flex items-center gap-1.5"
              style={{ color: 'var(--theme-text-heading)' }}
            >
              <Palette className="w-3.5 h-3.5" style={{ color: 'var(--theme-primary)' }} />
              <span>سمات البطاقة</span>
            </span>
            <span className="text-[11px] font-semibold" style={{ color: 'var(--theme-text-muted)' }}>
              {SHARE_CARD_THEMES.find((t) => t.id === cardTheme)?.label}
            </span>
          </div>

          <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label="سمات البطاقة">
            {SHARE_CARD_THEMES.map((themeItem) => {
              const isSelected = cardTheme === themeItem.id;
              return (
                <button
                  key={themeItem.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  data-testid={`card-theme-${themeItem.id}`}
                  onClick={() => handleSelectCardTheme(themeItem.id)}
                  className="rounded-xl border p-1.5 flex flex-col items-center gap-1.5 transition-all cursor-pointer rwr-focus"
                  style={{
                    backgroundColor: isSelected
                      ? 'var(--theme-primary-soft)'
                      : 'var(--theme-surface-alt)',
                    borderColor: isSelected ? 'var(--theme-primary)' : 'var(--theme-border)',
                  }}
                >
                  <span
                    className="w-7 h-7 rounded-full border-2 flex items-center justify-center relative overflow-hidden shrink-0"
                    style={{
                      background: `linear-gradient(135deg, ${themeItem.swatchPrimary} 55%, ${themeItem.swatchAccent} 55%)`,
                      borderColor: isSelected ? 'var(--theme-primary)' : 'rgba(0,0,0,0.12)',
                    }}
                  >
                    {isSelected && <Check className="w-3.5 h-3.5 text-white drop-shadow" />}
                  </span>
                  <span
                    className="text-[10px] font-bold leading-tight text-center line-clamp-2"
                    style={{ color: 'var(--theme-text-heading)' }}
                  >
                    {themeItem.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        )}

        {/* المعاينة الفورية حسب نوع المشاركة */}
        {shareMode === 'image' && (
          <div
            className="rounded-2xl border overflow-hidden flex items-center justify-center min-h-[210px] max-h-[38vh]"
            style={{
              backgroundColor: 'var(--theme-surface-alt)',
              borderColor: 'var(--theme-border)',
            }}
          >
            {isGeneratingCard || !previewUrl ? (
              <div
                className="py-10 flex flex-col items-center gap-2 text-xs font-semibold"
                style={{ color: 'var(--theme-text-muted)' }}
              >
                <Loader2 className="w-5 h-5 animate-spin" style={{ color: 'var(--theme-primary)' }} />
                <span>جاري تحديث معاينة البطاقة...</span>
              </div>
            ) : (
              <img
                src={previewUrl}
                alt={`معاينة بطاقة ${fullRangeRef}`}
                className="w-full h-auto max-h-[38vh] object-contain"
              />
            )}
          </div>
        )}

        {shareMode === 'text' && (
          <div
            className="rounded-2xl border p-3.5 space-y-2 max-h-[34vh] overflow-y-auto text-right"
            style={{
              backgroundColor: 'var(--theme-surface-alt)',
              borderColor: 'var(--theme-border)',
            }}
          >
            <p
              data-quran-preserve="true"
              className="font-mushaf-uthmani text-[18px] leading-[2.05]"
              style={{ color: 'var(--theme-text-heading)' }}
            >
              {formattedVersesBody}
            </p>
            <p className="text-[11.5px] font-bold" style={{ color: 'var(--theme-primary)' }}>
              [{fullRangeRef}]
            </p>
            {includeAttribution && (
              <p className="text-[11px] font-semibold" style={{ color: 'var(--theme-text-muted)' }}>
                بواسطة روح وريحان
              </p>
            )}
          </div>
        )}

        {shareMode === 'audio' && (
          <div
            className="rounded-2xl border p-3.5 space-y-2.5"
            style={{
              backgroundColor: 'var(--theme-surface-alt)',
              borderColor: 'var(--theme-border)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: 'var(--theme-primary-soft)',
                    color: 'var(--theme-primary)',
                  }}
                >
                  <Volume2 className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p
                    className="text-xs sm:text-[13px] font-extrabold truncate"
                    style={{ color: 'var(--theme-text-heading)' }}
                  >
                    {fullRangeRef}
                  </p>
                  <p className="text-[11.5px] truncate" style={{ color: 'var(--theme-text-muted)' }}>
                    بصوت القارئ: {selectedReciter.name}
                  </p>
                </div>
              </div>

              {onOpenReciterPicker && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenReciterPicker();
                  }}
                  className="px-2.5 py-1.5 rounded-xl border text-[11px] font-bold shrink-0 cursor-pointer rwr-focus"
                  style={{
                    backgroundColor: 'var(--theme-surface)',
                    borderColor: 'var(--theme-border)',
                    color: 'var(--theme-primary)',
                  }}
                >
                  تغيير القارئ
                </button>
              )}
            </div>

            <p className="text-[11.5px] leading-relaxed" style={{ color: 'var(--theme-text-muted)' }}>
              سيتم تجهيز ملف صوتي (MP3) لتلاوة {ayahRangeLabel} من {surahDisplayName} بصوت القارئ المختار ومشاركته مباشرة عبر تطبيقات جهازك.
            </p>

            {audioProgressText && (
              <div
                className="flex items-center gap-2 text-xs font-bold pt-1"
                style={{ color: 'var(--theme-primary)' }}
              >
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                <span>{audioProgressText}</span>
              </div>
            )}
          </div>
        )}

        {/* خيار إضافة عبارة «بواسطة روح وريحان» وأزرار التنفيذ للأنماط الكلاسيكية */}
        {shareMode !== 'shamarli' && (
        <>
        <div
          className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-2xl border"
          style={{
            backgroundColor: 'var(--theme-surface-alt)',
            borderColor: 'var(--theme-border)',
          }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={ROOH_LOGO_DATA_URL}
              alt="شعار روح وريحان"
              className="w-7 h-7 rounded-full object-cover border shrink-0"
              style={{ borderColor: 'var(--theme-border)' }}
            />
            <div className="text-right min-w-0">
              <div
                className="text-[12.5px] font-bold leading-snug"
                style={{ color: 'var(--theme-text-heading)' }}
              >
                إضافة «بواسطة روح وريحان»
              </div>
              <div className="text-[11px]" style={{ color: 'var(--theme-text-muted)' }}>
                مع شعار روح وريحان أسفل البطاقة والنص
              </div>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={includeAttribution}
            aria-label="إضافة بواسطة روح وريحان"
            onClick={() => setIncludeAttribution((v) => !v)}
            className="w-11 h-6 rounded-full relative transition-colors cursor-pointer shrink-0 rwr-focus"
            style={{
              backgroundColor: includeAttribution ? 'var(--theme-primary)' : 'var(--theme-border)',
            }}
          >
            <span
              className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${
                includeAttribution ? 'left-0.5' : 'right-0.5'
              }`}
            />
          </button>
        </div>

        {statusNotice && (
          <p
            className="text-xs font-bold text-center px-3 py-2 rounded-xl border"
            style={{
              backgroundColor: 'var(--theme-primary-soft)',
              borderColor: 'var(--theme-primary)',
              color: 'var(--theme-primary)',
            }}
          >
            {statusNotice}
          </p>
        )}

        {/* أزرار التنفيذ */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            data-testid="ayah-share-submit-btn"
            disabled={(shareMode === 'image' && isGeneratingCard) || isPreparingAudio}
            onClick={() => void handleExecutePrimaryShare()}
            className="flex-1 min-h-[48px] px-4 rounded-2xl text-sm font-extrabold flex items-center justify-center gap-2 transition-transform active:scale-[0.99] cursor-pointer rwr-focus disabled:opacity-55"
            style={{
              backgroundColor: 'var(--theme-primary)',
              color: '#FFFFFF',
            }}
          >
            {isPreparingAudio ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            ) : (
              <Share2 className="w-4 h-4 shrink-0" />
            )}
            <span>
              {shareMode === 'image'
                ? 'مشاركة البطاقة'
                : shareMode === 'text'
                  ? 'مشاركة النص'
                  : isPreparingAudio
                    ? 'جاري تجهيز التلاوة...'
                    : 'مشاركة التلاوة المسموعة'}
            </span>
          </button>

          {shareMode === 'image' && (
            <button
              type="button"
              data-testid="ayah-share-download-btn"
              disabled={isGeneratingCard}
              onClick={() => void handleSaveCardOnly()}
              aria-label="حفظ صورة البطاقة"
              title="حفظ صورة البطاقة"
              className="min-h-[48px] px-3.5 rounded-2xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer rwr-focus disabled:opacity-55 shrink-0"
              style={{
                backgroundColor: 'var(--theme-surface-alt)',
                borderColor: 'var(--theme-border)',
                color: 'var(--theme-text-heading)',
              }}
            >
              <Download className="w-4 h-4" style={{ color: 'var(--theme-primary)' }} />
              <span>حفظ</span>
            </button>
          )}
        </div>
        </>
        )}
      </div>
    </div>
  );
};
