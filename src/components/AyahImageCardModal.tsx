import React, { useState, useRef, useEffect } from 'react';
import { X, Download, Share2, Copy, Check } from 'lucide-react';
import { toArabicDigits } from '../views/MushafView';
import {
  IMAGE_SHARE_FALLBACK_TOAST,
  buildSafeMediaFileName,
  downloadBlobToDevice,
  shareBlobWithFallback,
} from '../utils/mediaDownload';

export interface SharedAyahItem {
  numberInSurah: number;
  text: string;
}

interface AyahImageCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  ayahText: string;
  surahName: string;
  ayahNumber: number;
  endAyahNumber?: number;
  ayahsList?: SharedAyahItem[];
  pageNumber: number;
  includeAppAttribution?: boolean;
}

// Cache the loaded FontFace so we only load UthmanicHafs once into document.fonts
let uthmaniFontLoadedPromise: Promise<void> | null = null;

async function ensureUthmaniMushafFontLoaded(): Promise<void> {
  if (typeof window === 'undefined' || !('FontFace' in window)) return;
  if (!uthmaniFontLoadedPromise) {
    uthmaniFontLoadedPromise = (async () => {
      try {
        const font = new FontFace(
          'UthmanicHafs',
          'url(/fonts/UthmanicHafs1Ver18.woff2) format("woff2")'
        );
        const loaded = await font.load();
        document.fonts.add(loaded);
        await document.fonts.ready;
      } catch {
        // Fallback if FontFace already registered via CSS
        if (document.fonts) {
          await document.fonts.ready;
        }
      }
    })();
  }
  return uthmaniFontLoadedPromise;
}

export const AyahImageCardModal: React.FC<AyahImageCardModalProps> = ({
  isOpen,
  onClose,
  ayahText,
  surahName,
  ayahNumber,
  endAyahNumber,
  ayahsList,
  pageNumber,
  includeAppAttribution = true
}) => {
  const [isCopied, setIsCopied] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [shareNotice, setShareNotice] = useState<string | null>(null);
  const [preparedFile, setPreparedFile] = useState<File | null>(null);
  const preparedBlobRef = useRef<Blob | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);

  const showTransientNotice = (message: string) => {
    setShareNotice(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setShareNotice((curr) => (curr === message ? null : curr));
      toastTimerRef.current = null;
    }, 3600);
  };

  useEffect(() => {
    if (isOpen) {
      void ensureUthmaniMushafFontLoaded();
    } else {
      preparedBlobRef.current = null;
      setPreparedFile(null);
      setShareNotice(null);
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = null;
      }
    }
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = null;
      }
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const effectiveAyahs: SharedAyahItem[] =
    ayahsList && ayahsList.length > 0
      ? ayahsList
      : [{ numberInSurah: ayahNumber, text: ayahText }];

  const firstAyahNum = effectiveAyahs[0]?.numberInSurah || ayahNumber;
  const lastAyahNum =
    endAyahNumber ||
    effectiveAyahs[effectiveAyahs.length - 1]?.numberInSurah ||
    ayahNumber;

  const formattedSurahTitle = surahName.startsWith('سورة')
    ? surahName
    : `سُورَةُ ${surahName}`;

  const rangeLabel =
    firstAyahNum === lastAyahNum
      ? `الآية ${toArabicDigits(firstAyahNum)}`
      : `الآيات ${toArabicDigits(firstAyahNum)} - ${toArabicDigits(lastAyahNum)}`;

  /**
   * Build high-resolution Canvas using the exact King Fahd Complex Madinah Mushaf Uthmani font ('UthmanicHafs')
   * Preserves all Uthmani glyphs, Tashkeel, Waqf signs, and ornate Ayah number medallions (۝).
   */
  const buildMushafImageBlob = async (): Promise<Blob | null> => {
    await ensureUthmaniMushafFontLoaded();

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const width = 1600;
    const isLongContent =
      effectiveAyahs.length > 1 ||
      effectiveAyahs.reduce((acc, a) => acc + a.text.length, 0) > 220;
    const fontSize = isLongContent ? 48 : 56;
    const lineHeight = isLongContent ? 102 : 118;

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `${fontSize}px "UthmanicHafs", "Amiri Quran", "Scheherazade New", serif`;

    // Build full Uthmani tokens with ornate Ayah end medallions (١٧ renders as ornate medallion in UthmanicHafs)
    const tokens: Array<{ word: string; isMedallion?: boolean; ayahNumStr?: string }> = [];
    for (const item of effectiveAyahs) {
      const words = item.text.trim().split(/\s+/).filter(Boolean);
      for (const w of words) {
        tokens.push({ word: w });
      }
      tokens.push({
        word: toArabicDigits(item.numberInSurah),
        isMedallion: true,
        ayahNumStr: toArabicDigits(item.numberInSurah)
      });
    }

    const maxTextWidth = width - 240;
    const lines: Array<Array<{ word: string; isMedallion?: boolean; ayahNumStr?: string }>> = [];
    let currentLine: Array<{ word: string; isMedallion?: boolean; ayahNumStr?: string }> = [];

    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      const testLine = [...currentLine, tok];
      const testStr = testLine
        .map((t) => (t.isMedallion ? ` ﴿${t.word}﴾ ` : t.word))
        .join(' ');
      const metrics = ctx.measureText(testStr);

      // Never orphan an Ayah medallion onto a new line by itself if it can stay with its last word
      if (metrics.width > maxTextWidth && currentLine.length > 0 && !tok.isMedallion) {
        lines.push(currentLine);
        currentLine = [tok];
      } else {
        currentLine.push(tok);
      }
    }
    if (currentLine.length > 0) {
      lines.push(currentLine);
    }

    const bannerY = 55;
    const bannerH = 125;
    const footerH = includeAppAttribution ? 115 : 85;
    const totalBlockHeight = lines.length * lineHeight;
    const height = Math.max(920, bannerY + bannerH + totalBlockHeight + footerH + 150);

    canvas.width = width;
    canvas.height = height;

    // 1. Authentic Madinah Mushaf warm cream parchment background (#fbf8ee)
    ctx.fillStyle = '#fbf8ee';
    ctx.fillRect(0, 0, width, height);

    // Subtle outer Mushaf frame border
    ctx.strokeStyle = '#c9b38c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(28, 28, width - 56, height - 56, 24);
    ctx.stroke();

    ctx.strokeStyle = '#dfd0b4';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(36, 36, width - 72, height - 72, 18);
    ctx.stroke();

    // 2. Top Ornate Surah Header Banner
    const bannerX = 75;
    const bannerW = width - 150;
    const radius = 18;

    ctx.fillStyle = '#f3ebe0';
    ctx.strokeStyle = '#7c6240';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(bannerX, bannerY, bannerW, bannerH, radius);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#9c815b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(bannerX + 6, bannerY + 6, bannerW - 12, bannerH - 12, radius - 4);
    ctx.stroke();

    // Symmetrical floral arabesque scrollwork on left and right flanks
    const drawArabesqueFlank = (startX: number, direction: 1 | -1) => {
      ctx.save();
      ctx.strokeStyle = '#c4af8f';
      ctx.fillStyle = '#e5d7c3';
      ctx.lineWidth = 2.2;
      const centerY = bannerY + bannerH / 2;

      for (let i = 0; i < 4; i++) {
        const cx = startX + direction * (50 + i * 95);
        ctx.beginPath();
        ctx.arc(cx, centerY, 21, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(cx, centerY, 11, 0, Math.PI * 2);
        ctx.stroke();

        for (let a = 0; a < 8; a++) {
          const angle = (a * Math.PI) / 4;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(angle) * 11, centerY + Math.sin(angle) * 11);
          ctx.lineTo(cx + Math.cos(angle) * 21, centerY + Math.sin(angle) * 21);
          ctx.stroke();
        }
      }
      ctx.restore();
    };

    drawArabesqueFlank(bannerX + 24, 1);
    drawArabesqueFlank(bannerX + bannerW - 24, -1);

    // Center Cartouche for Surah Name
    const cartoucheW = 420;
    const cartoucheH = 92;
    const cartoucheX = (width - cartoucheW) / 2;
    const cartoucheY = bannerY + (bannerH - cartoucheH) / 2;

    ctx.fillStyle = '#fbf6ec';
    ctx.strokeStyle = '#7c6240';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(cartoucheX, cartoucheY, cartoucheW, cartoucheH, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#181512';
    ctx.font = 'bold 46px "UthmanicHafs", "Amiri Quran", "Amiri", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.direction = 'rtl';
    ctx.fillText(formattedSurahTitle, width / 2, bannerY + bannerH / 2);

    // 3. Draw Quranic Verses in Authentic King Fahd Complex Uthmani Script ('UthmanicHafs')
    ctx.fillStyle = '#141210';
    ctx.font = `${fontSize}px "UthmanicHafs", "Amiri Quran", "Scheherazade New", serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.direction = 'rtl';

    const contentAreaTop = bannerY + bannerH + 55;
    const contentAreaBottom = height - footerH - 45;
    const startY =
      contentAreaTop +
      Math.max(
        lineHeight / 2,
        (contentAreaBottom - contentAreaTop - totalBlockHeight) / 2 + lineHeight / 2
      );

    for (let k = 0; k < lines.length; k++) {
      const yPos = startY + k * lineHeight;
      const lineStr = lines[k]
        .map((t) => (t.isMedallion ? `﴿${t.word}﴾` : t.word))
        .join(' ');
      ctx.fillText(lineStr, width / 2, yPos);
    }

    // 4. Ornate Bottom Reference Badge (Surah Name + Ayah Number + Page Number)
    const footerY = height - footerH;
    ctx.fillStyle = '#6e5839';
    ctx.font = 'bold 26px "Cairo", "Amiri", sans-serif';
    ctx.fillText(
      `سورة ${surahName} · ${rangeLabel} · الصفحة ${toArabicDigits(pageNumber)}`,
      width / 2,
      footerY + 18
    );

    if (includeAppAttribution) {
      ctx.fillStyle = '#1b8a4e';
      ctx.font = 'bold 22px "Cairo", sans-serif';
      ctx.fillText('بواسطة تطبيق روح وريحان', width / 2, footerY + 54);
    }

    return new Promise<Blob | null>((resolve) => {
      canvas.toBlob((blob) => resolve(blob), 'image/png', 1.0);
    });
  };

  const ensurePreparedImage = async (): Promise<{ blob: Blob; file: File } | null> => {
    if (preparedBlobRef.current && preparedFile) {
      return { blob: preparedBlobRef.current, file: preparedFile };
    }
    const blob = await buildMushafImageBlob();
    if (!blob) return null;
    const fileName = buildSafeMediaFileName(
      `Ayah_${surahName}_${firstAyahNum}${lastAyahNum !== firstAyahNum ? `-${lastAyahNum}` : ''}`,
      'png'
    );
    const file = new File([blob], fileName, { type: 'image/png' });
    preparedBlobRef.current = blob;
    setPreparedFile(file);
    return { blob, file };
  };

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setShareNotice(null);
    preparedBlobRef.current = null;
    setPreparedFile(null);
    void buildMushafImageBlob().then((blob) => {
      if (cancelled || !blob) return;
      const fileName = buildSafeMediaFileName(
        `Ayah_${surahName}_${firstAyahNum}${lastAyahNum !== firstAyahNum ? `-${lastAyahNum}` : ''}`,
        'png'
      );
      preparedBlobRef.current = blob;
      setPreparedFile(new File([blob], fileName, { type: 'image/png' }));
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, surahName, firstAyahNum, lastAyahNum, pageNumber, includeAppAttribution, effectiveAyahs.length]);

  const handleDownloadImage = async () => {
    if (isGenerating) return;
    setIsGenerating(true);
    setShareNotice(null);
    try {
      const prepared = await ensurePreparedImage();
      if (!prepared) {
        setShareNotice('تعذّر تجهيز صورة الآية.');
        return;
      }
      const res = downloadBlobToDevice(prepared.blob, prepared.file.name);
      if (res.ok) {
        setShareNotice('تم إرسال الصورة إلى مجلد التنزيلات (Downloads).');
      } else {
        setShareNotice(res.error || 'تعذّر حفظ الصورة.');
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const handleShareImageOrText = async () => {
    if (isGenerating) return;
    setShareNotice(null);

    const rawSurahName = surahName.replace(/^سورة\s+/, '').trim();
    const shareTitle = `سورة ${rawSurahName} — ${rangeLabel}`;
    const shareText = `سورة ${rawSurahName} ${rangeLabel} — بواسطة روح وريحان`;

    // استخدام الملف الجاهز مسبقاً للحفاظ على user-activation داخل نقرة المستخدم
    let blobToShare = preparedBlobRef.current;
    let fileNameToShare =
      preparedFile?.name ||
      buildSafeMediaFileName(
        `Ayah_${surahName}_${firstAyahNum}${lastAyahNum !== firstAyahNum ? `-${lastAyahNum}` : ''}`,
        'png'
      );

    if (!blobToShare) {
      setIsGenerating(true);
      try {
        const prepared = await ensurePreparedImage();
        if (!prepared) {
          showTransientNotice('تعذّر تجهيز صورة الآية.');
          return;
        }
        blobToShare = prepared.blob;
        fileNameToShare = prepared.file.name;
      } finally {
        setIsGenerating(false);
      }
    }

    await shareBlobWithFallback({
      blob: blobToShare,
      fileName: fileNameToShare,
      mimeType: 'image/png',
      title: shareTitle,
      text: shareText,
      fallbackToast: IMAGE_SHARE_FALLBACK_TOAST,
      onToast: showTransientNotice,
    });
  };

  const handleCopyText = () => {
    const body = effectiveAyahs
      .map((a) => `${a.text.trim()} ﴿${toArabicDigits(a.numberInSurah)}﴾`)
      .join(' ');
    const attribution = includeAppAttribution ? '\n— تطبيق روح وريحان' : '';
    const textToCopy = `${body}\n[سورة ${surahName}: ${rangeLabel}]${attribution}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(textToCopy);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="مشاركة صورة الآية بالرسم العثماني الأصلي"
      data-safe-area-managed="true"
      onClick={onClose}
      className="fixed inset-0 z-[70] flex items-center justify-center p-2 pt-[max(0.75rem,var(--rwr-safe-top,0px))] pb-[max(0.75rem,var(--rwr-safe-bottom,0px))] pl-[max(0.75rem,var(--rwr-safe-left,0px))] pr-[max(0.75rem,var(--rwr-safe-right,0px))] sm:p-4 bg-black/75 backdrop-blur-md animate-fade-in"
    >
      <div
        data-no-safe-scroll-pad="true"
        onClick={(e) => e.stopPropagation()}
        className="bg-[#fffdf9] dark:bg-[#181316] text-stone-900 dark:text-stone-100 border border-amber-400/60 dark:border-amber-500/30 rounded-3xl max-w-2xl w-full p-4 sm:p-5 shadow-2xl space-y-4 max-h-[calc(100dvh-var(--rwr-safe-top,0px)-var(--rwr-safe-bottom,0px)-1.5rem)] flex flex-col animate-slide-up"
      >
        {/* Top Dialog Bar */}
        <div className="flex items-center justify-between pb-3 border-b border-stone-200 dark:border-white/10">
          <div>
            <h3 className="font-extrabold text-sm sm:text-base text-stone-900 dark:text-amber-200">
              مشاركة صورة الآية بالرسم العثماني الأصلي
            </h3>
            <p className="text-[11px] text-stone-600 dark:text-stone-400">
              سورة {surahName} · {rangeLabel} · الصفحة {toArabicDigits(pageNumber)} (خط مصحف المدينة المنورة)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Live Mushaf Image Card Preview in Official UthmanicHafs Font */}
        <div className="flex-1 overflow-y-auto pr-1 flex items-center justify-center">
          <div
            ref={cardRef}
            className="w-full min-h-[290px] bg-[#fbf8ee] text-[#141210] rounded-2xl shadow-xl p-4 sm:p-7 flex flex-col justify-between items-center border-2 border-[#c9b38c] relative select-text"
          >
            {/* 1. Ornate Quranic Surah Header Banner */}
            <div className="w-full max-w-xl mx-auto rounded-xl border-2 border-[#7c6240] bg-[#f3ebe0] px-3 py-2 flex items-center justify-between shadow-xs relative overflow-hidden">
              <div className="hidden sm:flex items-center gap-1 opacity-75">
                <svg className="w-28 h-8 text-[#a88a5f]" viewBox="0 0 140 36" fill="none" stroke="currentColor">
                  <circle cx="20" cy="18" r="12" fill="#e7dac7" strokeWidth="1.5" />
                  <circle cx="20" cy="18" r="6" strokeWidth="1.2" />
                  <circle cx="55" cy="18" r="12" fill="#e7dac7" strokeWidth="1.5" />
                  <circle cx="55" cy="18" r="6" strokeWidth="1.2" />
                  <circle cx="90" cy="18" r="12" fill="#e7dac7" strokeWidth="1.5" />
                  <circle cx="90" cy="18" r="6" strokeWidth="1.2" />
                  <path d="M5 18 C 25 2, 45 34, 65 18 C 85 2, 105 34, 135 18" strokeWidth="1.6" />
                </svg>
              </div>

              <div className="mx-auto px-6 sm:px-10 py-1 rounded-lg border border-[#7c6240] bg-[#fbf6ec] shadow-inner text-center">
                <h2
                  data-quran-preserve="true"
                  className="font-mushaf-uthmani text-xl sm:text-2xl text-[#181512] font-bold tracking-wide"
                >
                  {formattedSurahTitle}
                </h2>
              </div>

              <div className="hidden sm:flex items-center gap-1 opacity-75 transform scale-x-[-1]">
                <svg className="w-28 h-8 text-[#a88a5f]" viewBox="0 0 140 36" fill="none" stroke="currentColor">
                  <circle cx="20" cy="18" r="12" fill="#e7dac7" strokeWidth="1.5" />
                  <circle cx="20" cy="18" r="6" strokeWidth="1.2" />
                  <circle cx="55" cy="18" r="12" fill="#e7dac7" strokeWidth="1.5" />
                  <circle cx="55" cy="18" r="6" strokeWidth="1.2" />
                  <circle cx="90" cy="18" r="12" fill="#e7dac7" strokeWidth="1.5" />
                  <circle cx="90" cy="18" r="6" strokeWidth="1.2" />
                  <path d="M5 18 C 25 2, 45 34, 65 18 C 85 2, 105 34, 135 18" strokeWidth="1.6" />
                </svg>
              </div>
            </div>

            {/* 2. Authentic King Fahd Complex Uthmani Verse Text with Ornate Ayah Medallions */}
            <div className="my-auto py-5 px-2 sm:px-6 text-center w-full">
              <p
                data-quran-preserve="true"
                dir="rtl"
                className="font-mushaf-uthmani text-[23px] sm:text-[29px] md:text-[33px] text-[#141210] leading-[2.25] tracking-normal text-center"
              >
                {effectiveAyahs.map((item) => (
                  <React.Fragment key={item.numberInSurah}>
                    <span>{item.text} </span>
                    <span className="inline-flex items-center justify-center mx-1 font-surah-title text-[#6e5634] select-none">
                      ﴿{toArabicDigits(item.numberInSurah)}﴾
                    </span>{' '}
                  </React.Fragment>
                ))}
              </p>
            </div>

            {/* 3. Elegant Footer Metadata */}
            <div className="w-full pt-2.5 border-t border-[#dfd0b4] flex flex-col items-center justify-center gap-0.5 text-center">
              <span className="text-xs sm:text-sm font-bold text-[#6e5839]">
                سورة {surahName} · {rangeLabel} · الصفحة {toArabicDigits(pageNumber)}
              </span>
              {includeAppAttribution && (
                <span className="text-[11px] font-bold text-[#1b8a4e]">
                  بواسطة تطبيق روح وريحان
                </span>
              )}
            </div>
          </div>
        </div>

        {shareNotice && (
          <p className="text-xs font-bold text-center px-3 py-2 rounded-xl bg-amber-500/15 text-amber-800 dark:text-amber-200 border border-amber-500/35">
            {shareNotice}
          </p>
        )}

        {/* Action Buttons */}
        <div className="grid grid-cols-3 gap-2.5 pt-2 border-t border-stone-200 dark:border-white/10">
          <button
            type="button"
            onClick={handleDownloadImage}
            disabled={isGenerating}
            className="py-2.5 px-3 rounded-xl bg-[#1b8a4e] hover:bg-[#15713f] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md active:scale-95 transition-all cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>{isGenerating ? 'جاري التجهيز...' : 'حفظ كصورة (PNG)'}</span>
          </button>

          <button
            type="button"
            onClick={handleShareImageOrText}
            disabled={isGenerating}
            className="py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md active:scale-95 transition-all cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
            <span>مشاركة الصورة</span>
          </button>

          <button
            type="button"
            onClick={handleCopyText}
            className="py-2.5 px-3 rounded-xl bg-stone-100 dark:bg-white/10 hover:bg-stone-200 dark:hover:bg-white/15 text-stone-800 dark:text-stone-100 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 border border-stone-200 dark:border-white/10 active:scale-95 transition-all cursor-pointer"
          >
            {isCopied ? (
              <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <Copy className="w-4 h-4 text-amber-700 dark:text-amber-400" />
            )}
            <span>{isCopied ? 'تم النسخ' : 'نسخ النص'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
