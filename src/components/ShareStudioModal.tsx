import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Share2,
  Download,
  Copy,
  Check,
  Image as ImageIcon,
  BookOpen,
  Scroll,
  Heart,
  Sun,
  ArrowRight
} from 'lucide-react';
import { RuhCardEmblem } from './RuhCardEmblem';
import {
  formatAyahWithMarker,
  toEasternArabicDigits,
} from '../utils/shareCardGenerator';
import {
  IMAGE_SHARE_FALLBACK_TOAST,
  buildSafeMediaFileName,
  downloadBlobToDevice,
  shareBlobWithFallback,
} from '../utils/mediaDownload';

export type ShareCardCategory = 'ayah' | 'hadith' | 'zikr' | 'dedication';
export type ShareCardTheme = 'emerald' | 'ivory' | 'night';
export type ShareCardAspect = 'square' | 'story';

interface SharePresetItem {
  id: string;
  category: ShareCardCategory;
  header: string;
  body: string;
  source: string;
}

const SHARE_PRESETS: SharePresetItem[] = [
  {
    id: 'ayah_rayhan',
    category: 'ayah',
    header: 'آية كريمة من القرآن العظيم',
    body: 'فَأَمَّا إِن كَانَ مِنَ ٱلْمُقَرَّبِينَ ﴿٨٨﴾ فَرَوْحٌ وَرَيْحَانٌ وَجَنَّتُ نَعِيمٍ ﴿٨٩﴾',
    source: 'سورة الواقعة — الآيتان ٨٨ - ٨٩'
  },
  {
    id: 'ayah_tuma_ninah',
    category: 'ayah',
    header: 'آية الطمأنينة والسكينة',
    body: 'ٱلَّذِينَ ءَامَنُوا۟ وَتَطْمَئِنُّ قُلُوبُهُم بِذِكْرِ ٱللَّهِ ۗ أَلَا بِذِكْرِ ٱللَّهِ تَطْمَئِنُّ ٱلْقُلُوبُ ﴿٢٨﴾',
    source: 'سورة الرعد — الآية ٢٨'
  },
  {
    id: 'hadith_charity',
    category: 'hadith',
    header: 'من جوامع الكلم النبوي الشريف',
    body: 'قَالَ رَسُولُ اللَّهِ ﷺ: «إِذَا مَاتَ الْإِنْسَانُ انْقَطَعَ عَنْهُ عَمَلُهُ إِلَّا مِنْ ثَلَاثَةٍ: إِلَّا مِنْ صَدَقَةٍ جَارِيَةٍ، أَوْ عِلْمٍ يُنْتَفَعُ بِهِ، أَوْ وَلَدٍ صَالِحٍ يَدْعُو لَهُ»',
    source: 'صحيح مسلم — عن أبي هريرة رضي الله عنه'
  },
  {
    id: 'zikr_morning',
    category: 'zikr',
    header: 'من أذكار الصباح والمساء المأثورة',
    body: '«سُبْحَانَ اللَّهِ وَبِحَمْدِهِ: عَدَدَ خَلْقِهِ، وَرِضَا نَفْسِهِ، وَزِنَةَ عَرْشِهِ، وَمِدَادَ كَلِمَاتِهِ»',
    source: 'صحيح مسلم — عن جويرية رضي الله عنها'
  },
  {
    id: 'dedication_endowment',
    category: 'dedication',
    header: 'صَدَقَةٌ جَارِيَةٌ عَنْ رُوحِ المَرْحُومِ بِإِذْنِ اللهِ',
    body: 'رَمَضَان أَحْمَد الشَّدَّاد\nاللَّهُمَّ اغْفِرْ لَهُ وَارْحَمْهُ، وَعَافِهِ وَاعْفُ عَنْهُ، وَأَكْرِمْ نُزُلَهُ، وَوَسِّعْ مُدْخَلَهُ، وَاجْعَلِ القُرْآنَ العَظِيمَ نُوراً وَرَحْمَةً لَهُ فِي الفِرْدَوْسِ الأَعْلَى.',
    source: 'وقف لوجه الله تعالى • تطبيق رَوْحٌ وَرَيْحَانٌ'
  }
];

interface ShareStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialCategory?: ShareCardCategory;
  customAyah?: {
    text: string;
    surahName: string;
    ayahNumber: number;
  };
}

export const ShareStudioModal: React.FC<ShareStudioModalProps> = ({
  isOpen,
  onClose,
  initialCategory = 'ayah',
  customAyah
}) => {
  const [selectedCategory, setSelectedCategory] = useState<ShareCardCategory>(initialCategory);
  const [selectedTheme, setSelectedTheme] = useState<ShareCardTheme>('emerald');
  const [selectedAspect, setSelectedAspect] = useState<ShareCardAspect>('square');
  const [selectedPresetId, setSelectedPresetId] = useState<string>('ayah_rayhan');
  const [copiedText, setCopiedText] = useState<boolean>(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const preparedBlobRef = useRef<Blob | null>(null);
  const preparedFileRef = useRef<File | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showTransientToast = (msg: string) => {
    setStatusNotice(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setStatusNotice((curr) => (curr === msg ? null : curr));
      toastTimerRef.current = null;
    }, 3600);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (isOpen) {
      setSelectedCategory(initialCategory);
      const matching = SHARE_PRESETS.find((p) => p.category === initialCategory);
      if (matching) {
        setSelectedPresetId(matching.id);
      }
    }
  }, [isOpen, initialCategory]);

  const activeItem: SharePresetItem = React.useMemo(() => {
    if (customAyah && selectedCategory === 'ayah' && selectedPresetId === 'custom_ayah') {
      return {
        id: 'custom_ayah',
        category: 'ayah',
        header: `سورة ${customAyah.surahName}`,
        body: formatAyahWithMarker(customAyah.text, customAyah.ayahNumber),
        source: `سورة ${customAyah.surahName} — الآية ${toEasternArabicDigits(customAyah.ayahNumber)}`
      };
    }
    return (
      SHARE_PRESETS.find((p) => p.id === selectedPresetId) ||
      SHARE_PRESETS.find((p) => p.category === selectedCategory) ||
      SHARE_PRESETS[0]
    );
  }, [customAyah, selectedCategory, selectedPresetId]);

  // رسم البطاقة بدقة عالية على Canvas وتجهيز ملف PNG مسبقاً للحفاظ على user-activation عند المشاركة
  useEffect(() => {
    if (!isOpen || !canvasRef.current) return;
    let cancelled = false;
    preparedBlobRef.current = null;
    preparedFileRef.current = null;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const drawCard = () => {
      if (cancelled) return;
      const width = 1080;
    const height = selectedAspect === 'story' ? 1920 : 1080;
    canvas.width = width;
    canvas.height = height;

    const palette =
      selectedTheme === 'ivory'
        ? {
            bgStart: '#F6F2E9',
            bgEnd: '#EDE6D0',
            border: '#059669',
            accent: '#059669',
            textMain: '#0F2E26',
            textSub: '#41574B'
          }
        : selectedTheme === 'night'
        ? {
            bgStart: '#0A261C',
            bgEnd: '#061510',
            border: '#C59B27',
            accent: '#C59B27',
            textMain: '#F6F2E9',
            textSub: '#D8D1C0'
          }
        : {
            bgStart: '#0F2E26',
            bgEnd: '#0A261C',
            border: '#C59B27',
            accent: '#C59B27',
            textMain: '#F6F2E9',
            textSub: '#D8D1C0'
          };

    // خلفية البطاقة
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, palette.bgStart);
    grad.addColorStop(1, palette.bgEnd);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // الإطار الهندسي المزدوج
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 6;
    ctx.strokeRect(48, 48, width - 96, height - 96);

    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 2;
    ctx.strokeRect(66, 66, width - 132, height - 132);

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';

    // الترويسة العلوية
    ctx.fillStyle = palette.accent;
    ctx.font = 'bold 34px Cairo, sans-serif';
    ctx.fillText(activeItem.header, width / 2, selectedAspect === 'story' ? 240 : 175);

    // خط زخرفي فاصل
    ctx.beginPath();
    ctx.moveTo(width / 2 - 160, selectedAspect === 'story' ? 280 : 210);
    ctx.lineTo(width / 2 + 160, selectedAspect === 'story' ? 280 : 210);
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 2;
    ctx.stroke();

    // النص الرئيسي مع التفاف الأسطر المتوازن
    ctx.fillStyle = palette.textMain;
    ctx.font = 'bold 46px Amiri, serif';
    const maxLineWidth = width - 220;
    const paragraphs = activeItem.body.split('\n');
    const lines: string[] = [];

    for (const para of paragraphs) {
      const words = para.split(' ');
      let currentLine = '';
      for (const word of words) {
        const testLine = currentLine ? `${currentLine} ${word}` : word;
        const metrics = ctx.measureText(testLine);
        if (metrics.width > maxLineWidth && currentLine) {
          lines.push(currentLine);
          currentLine = word;
        } else {
          currentLine = testLine;
        }
      }
      if (currentLine) lines.push(currentLine);
    }

    const lineHeight = 84;
    const totalTextHeight = lines.length * lineHeight;
    let startY = (height - totalTextHeight) / 2 + 20;

    for (const line of lines) {
      ctx.fillText(line, width / 2, startY);
      startY += lineHeight;
    }

    // المصدر
    ctx.fillStyle = palette.accent;
    ctx.font = 'bold 30px Cairo, sans-serif';
    ctx.fillText(activeItem.source, width / 2, height - (selectedAspect === 'story' ? 220 : 155));

      // التذييل الوقفي
      ctx.fillStyle = palette.textSub;
      ctx.font = '24px Cairo, sans-serif';
      ctx.fillText(
        'رَوْحٌ وَرَيْحَانٌ | وقف لوجه الله تعالى • صدقة جارية',
        width / 2,
        height - (selectedAspect === 'story' ? 140 : 100)
      );

      canvas.toBlob(
        (blob) => {
          if (cancelled || !blob) return;
          const fileName = buildSafeMediaFileName(`ruh-wa-rayhan-${activeItem.id}-${selectedAspect}`, 'png');
          preparedBlobRef.current = blob;
          preparedFileRef.current = new File([blob], fileName, { type: 'image/png' });
        },
        'image/png',
        0.96
      );
    };

    if (typeof document !== 'undefined' && document.fonts) {
      Promise.allSettled([
        document.fonts.ready,
        typeof document.fonts.load === 'function' ? document.fonts.load('700 46px "Amiri"') : Promise.resolve(),
        typeof document.fonts.load === 'function' ? document.fonts.load('700 32px "Cairo"') : Promise.resolve(),
      ]).finally(drawCard);
    } else {
      drawCard();
    }

    return () => {
      cancelled = true;
    };
  }, [isOpen, activeItem, selectedTheme, selectedAspect]);

  if (!isOpen) return null;

  const getFormattedShareText = () => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const linkSuffix =
      activeItem.category === 'dedication' ? `${origin}/dedication` : origin;
    return `${activeItem.header}\n\n${activeItem.body}\n\n[${activeItem.source}]\nرَوْحٌ وَرَيْحَانٌ — ${linkSuffix}`;
  };

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(getFormattedShareText());
      setCopiedText(true);
      setStatusNotice('تم نسخ النص الموثق إلى الحافظة بنجاح');
      setTimeout(() => setCopiedText(false), 2500);
    } catch {}
  };

  const handleDownloadCard = () => {
    const fileName = buildSafeMediaFileName(`ruh-wa-rayhan-${activeItem.id}-${selectedAspect}`, 'png');
    if (preparedBlobRef.current) {
      const res = downloadBlobToDevice(preparedBlobRef.current, fileName);
      setStatusNotice(
        res.ok
          ? 'تم إرسال بطاقة النشر عالية الدقة (PNG) إلى مجلد التنزيلات (Downloads).'
          : res.error || 'تعذّر تنزيل البطاقة.'
      );
      return;
    }
    if (!canvasRef.current) return;
    canvasRef.current.toBlob((blob) => {
      if (!blob) {
        setStatusNotice('تعذّر تنزيل البطاقة.');
        return;
      }
      preparedBlobRef.current = blob;
      preparedFileRef.current = new File([blob], fileName, { type: 'image/png' });
      const res = downloadBlobToDevice(blob, fileName);
      setStatusNotice(
        res.ok
          ? 'تم إرسال بطاقة النشر عالية الدقة (PNG) إلى مجلد التنزيلات (Downloads).'
          : res.error || 'تعذّر تنزيل البطاقة.'
      );
    }, 'image/png', 0.96);
  };

  const handleShareCard = async () => {
    const blobToShare = preparedBlobRef.current;
    const fileName =
      preparedFileRef.current?.name ||
      buildSafeMediaFileName(`ruh-wa-rayhan-${activeItem.id}-${selectedAspect}`, 'png');
    if (blobToShare) {
      const res = await shareBlobWithFallback({
        blob: blobToShare,
        fileName,
        mimeType: 'image/png',
        title: activeItem.header,
        text: `${activeItem.body}\n[${activeItem.source}]\nبواسطة روح وريحان`,
        fallbackToast: IMAGE_SHARE_FALLBACK_TOAST,
        onToast: showTransientToast,
      });
      if (res === 'shared') {
        showTransientToast('تمت مشاركة البطاقة المصورة بنجاح');
      }
      return;
    }

    showTransientToast('جارٍ تجهيز البطاقة، اضغط مرة أخرى بعد لحظة أو استخدم زر التنزيل.');
  };

  return (
    <div
      dir="rtl"
      data-safe-area-managed="true"
      className="fixed inset-0 z-50 bg-[#F6F2E9] dark:bg-[#0C1815] text-[#1C1B18] dark:text-[#F6F2E9] overflow-y-auto overflow-x-hidden flex flex-col pb-[max(1.5rem,var(--rwr-safe-bottom,0px))] animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-studio-title"
    >
      {/* الترويسة الثابتة */}
      <header className="sticky top-0 z-30 px-3 sm:px-6 pt-[max(0.75rem,var(--rwr-safe-top,0px))] pb-3 pl-[max(0.75rem,var(--rwr-safe-left,0px))] pr-[max(0.75rem,var(--rwr-safe-right,0px))] bg-[#0F2E26]/95 dark:bg-[#10201C]/95 backdrop-blur-md border-b border-[#D8D1C0] shadow-md text-[#F6F2E9]">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-[#F6F2E9] text-xs font-bold flex items-center gap-1.5 border border-[#C59B27]/55 transition shrink-0 rwr-focus"
              title="العودة للرئيسية"
              aria-label="العودة للرئيسية"
            >
              <ArrowRight className="w-4 h-4 text-[#C59B27]" />
              <span>العودة</span>
            </button>

            <RuhCardEmblem variant="share-studio" size="sm" />

            <div className="min-w-0 flex-1">
              <h2 id="share-studio-title" className="text-sm sm:text-base font-bold truncate">
                استوديو النشر والمشاركة الدعوية
              </h2>
              <p className="text-[11px] text-[#B8B3A6] truncate">
                تصميم ومشاركة بطاقات الآيات والأحاديث والأذكار والإهداء بهوية رَوْحٌ وَرَيْحَانٌ
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl text-[#B8B3A6] hover:text-red-300 bg-white/10 hover:bg-[#A82A2A]/25 flex items-center justify-center transition shrink-0 rwr-focus"
            aria-label="إغلاق استوديو النشر"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* جسم الاستوديو الكامل */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5">
          {statusNotice && (
            <div className="px-4 py-2.5 rounded-xl bg-[#059669] text-[#F6F2E9] text-xs font-bold flex items-center justify-between">
              <span>{statusNotice}</span>
              <button
                type="button"
                onClick={() => setStatusNotice(null)}
                className="text-[#C59B27] hover:underline"
              >
                إغلاق
              </button>
            </div>
          )}

          {/* اختيار نوع المحتوى */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(
              [
                { id: 'ayah', label: 'آية قرآنية', icon: BookOpen },
                { id: 'hadith', label: 'حديث نبوي', icon: Scroll },
                { id: 'zikr', label: 'ذكر ودعاء', icon: Sun },
                { id: 'dedication', label: 'بطاقة الإهداء', icon: Heart }
              ] as const
            ).map((cat) => {
              const Icon = cat.icon;
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat.id);
                    const preset = SHARE_PRESETS.find((p) => p.category === cat.id);
                    if (preset) setSelectedPresetId(preset.id);
                  }}
                  className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition ${
                    isSelected
                      ? 'bg-[#059669] text-[#F6F2E9] border-[#C59B27] shadow-sm'
                      : 'bg-[#FAF7F0] dark:bg-[#142621] text-[#1C1B18] dark:text-[#B8B3A6] border-[#D8D1C0] dark:border-[#243B34]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>

          {/* خيارات المظهر والأبعاد */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#FAF7F0]/80 dark:bg-[#142621] border border-[#D8D1C0] dark:border-[#243B34]">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold">لون البطاقة:</span>
              {(
                [
                  { id: 'emerald', label: 'زمردي ملكي' },
                  { id: 'ivory', label: 'رقّ عاجي' },
                  { id: 'night', label: 'ليلي مذهّب' }
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedTheme(t.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold border transition ${
                    selectedTheme === t.id
                      ? 'bg-[#0F2E26] text-[#C59B27] border-[#C59B27]'
                      : 'bg-white/70 dark:bg-[#0F2E26]/50 border-transparent'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-bold">المقاس:</span>
              <button
                type="button"
                onClick={() => setSelectedAspect('square')}
                className={`px-3 py-1 rounded-lg text-xs font-bold border transition ${
                  selectedAspect === 'square'
                    ? 'bg-[#059669] text-[#F6F2E9] border-[#C59B27]'
                    : 'bg-white/70 dark:bg-[#0F2E26]/50 border-transparent'
                }`}
              >
                مربع (1:1)
              </button>
              <button
                type="button"
                onClick={() => setSelectedAspect('story')}
                className={`px-3 py-1 rounded-lg text-xs font-bold border transition ${
                  selectedAspect === 'story'
                    ? 'bg-[#059669] text-[#F6F2E9] border-[#C59B27]'
                    : 'bg-white/70 dark:bg-[#0F2E26]/50 border-transparent'
                }`}
              >
                قصة / حالة (9:16)
              </button>
            </div>
          </div>

          {/* معاينة حية للبطاقة */}
          <div className="flex flex-col items-center justify-center p-4 rounded-2xl bg-black/10 dark:bg-black/30 border border-[#D8D1C0]">
            <canvas
              ref={canvasRef}
              className={`rounded-2xl shadow-xl border border-[#C59B27]/55 ${
                selectedAspect === 'story' ? 'max-h-[340px] w-auto' : 'max-h-[290px] w-auto'
              }`}
            />
          </div>

          {/* أزرار الإجراءات الصريحة */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={handleShareCard}
              className="min-h-[46px] px-4 py-2.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-[#F6F2E9] font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md transition active:scale-95"
            >
              <Share2 className="w-4 h-4 text-[#C59B27]" />
              <span>مشاركة البطاقة الآن</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadCard}
              className="min-h-[46px] px-4 py-2.5 rounded-xl bg-[#0F2E26] hover:bg-[#142621] text-[#F6F2E9] border border-[#C59B27]/55 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md transition active:scale-95"
            >
              <Download className="w-4 h-4 text-[#C59B27]" />
              <span>تنزيل كصورة (PNG)</span>
            </button>

            <button
              type="button"
              onClick={handleCopyText}
              className="min-h-[46px] px-4 py-2.5 rounded-xl bg-[#FAF7F0] dark:bg-[#142621] text-[#0F2E26] dark:text-[#F6F2E9] border border-[#D8D1C0] dark:border-[#D4AF47]/40 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition active:scale-95"
            >
              {copiedText ? (
                <>
                  <Check className="w-4 h-4 text-[#0A9363]" />
                  <span>تم نسخ النص</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>نسخ النص الموثق</span>
                </>
              )}
            </button>
        </div>
      </main>
    </div>
  );
};
