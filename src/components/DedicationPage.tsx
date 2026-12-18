import React, { useState, useEffect } from 'react';
import {
  Copy,
  Check,
  Share2,
  BookOpen,
  Scroll,
  ShieldCheck,
  ArrowRight,
  Link2,
  MessageCircle,
  Sun,
  Moon,
  Image as ImageIcon,
  CheckCircle2
} from 'lucide-react';
import { RuhSvgDefs, RuhCardEmblem } from './RuhCardEmblem';

export interface SupplicationItem {
  id: string;
  category: 'primary' | 'parents' | 'all_muslims' | 'hadith';
  title: string;
  source: string;
  text: string;
  notes?: string;
}

export const DEDICATION_SUPPLICATIONS: SupplicationItem[] = [
  {
    id: 'dedication_primary',
    category: 'primary',
    title: 'إهداء خالص ودعاء للمرحوم بإذن الله',
    source: 'دعاء مأثور مستنبط من السنة النبوية الصحيحة',
    text: 'اللَّهُمَّ اغْفِرْ لِعَبْدِكَ رَمَضَان أَحْمَد الشَّدَّاد، وَارْحَمْهُ، وَعَافِهِ وَاعْفُ عَنْهُ، وَأَكْرِمْ نُزُلَهُ، وَوَسِّعْ مُدْخَلَهُ، وَاغْسِلْهُ بِالْمَاءِ وَالثَّلْجِ وَالْبَرَدِ، وَنَقِّهِ مِنَ الذُّنُوبِ وَالْخَطَايَا كَمَا يُنَقَّى الثَّوْبُ الْأَبْيَضُ مِنَ الدَّنَسِ. اللَّهُمَّ أَبْدِلْهُ دَارًا خَيْرًا مِنْ دَارِهِ، وَأَهْلًا خَيْرًا مِنْ أَهْلِهِ، وَأَدْخِلْهُ الْجَنَّةَ، وَأَعِذْهُ مِنْ عَذَابِ الْقَبْرِ وَمِنْ عَذَابِ النَّارِ، وَاجْعَلْ هَذَا الْعَمَلَ خَالِصًا لِوَجْهِكَ الْكَرِيمِ نُورًا وَرَحْمَةً لَهُ وَلِذُرِّيَّتِهِ وَأَهْلِهِ أَجْمَعِينَ.',
    notes: 'صدقة جارية وعلم ينتفع به بإذن الله تعالى، نسأل الله أن يتقبل من الجميع.'
  },
  {
    id: 'prophetic_funeral_supplication',
    category: 'primary',
    title: 'الدعاء للميت من صحيح السنة النبوية',
    source: 'صحيح مسلم - رقم الحديث: 963 (عن عوف بن مالك رضي الله عنه)',
    text: '«اللَّهُمَّ اغْفِرْ لَهُ وَارْحَمْهُ، وَعَافِهِ وَاعْفُ عَنْهُ، وَأَكْرِمْ نُزُلَهُ، وَوَسِّعْ مُدْخَلَهُ، وَاغْسِلْهُ بِالْمَاءِ وَالثَّلْجِ وَالْبَرَدِ، وَنَقِّهِ مِنَ الْخَطَايَا كَمَا نَقَّيْتَ الثَّوْبَ الْأَبْيَضَ مِنَ الدَّنَسِ، وَأَبْدِلْهُ دَارًا خَيْرًا مِنْ دَارِهِ، وَأَهْلًا خَيْرًا مِنْ أَهْلِهِ، وَأَدْخِلْهُ الْجَنَّةَ، وَأَعِذْهُ مِنْ عَذَابِ الْقَبْرِ، وَمِنْ عَذَابِ النَّارِ»'
  },
  {
    id: 'quran_parents',
    category: 'parents',
    title: 'الدعاء للوالدين من القرآن الكريم',
    source: 'سورة الإسراء - الآية: 24',
    text: '﴿وَقُل رَّبِّ ارْحَمْهُمَا كَمَا رَبَّيَانِي صَغِيرًا﴾'
  },
  {
    id: 'quran_forgiveness_all',
    category: 'parents',
    title: 'دعاء المغفرة للوالدين والمؤمنين',
    source: 'سورة نوح - الآية: 28',
    text: '﴿رَّبِّ اغْفِرْ لِي وَلِوَالِدَيَّ وَلِمَن دَخَلَ بَيْتِيَ مُؤْمِنًا وَلِلْمُؤْمِنِينَ وَالْمُؤْمِنَاتِ﴾'
  },
  {
    id: 'quran_brothers_in_faith',
    category: 'all_muslims',
    title: 'دعاء الاستغفار لمن سبقونا بالإيمان',
    source: 'سورة الحشر - الآية: 10',
    text: '﴿رَبَّنَا اغْفِرْ لَنَا وَلِإِخْوَانِنَا الَّذِينَ سَبَقُونَا بِالْإِيمَانِ وَلَا تَجْعَلْ فِي قُلُوبِنَا غِلًّا لِّلَّذِينَ آمَنُوا رَبَّنَا إِنَّكَ رَءُوفٌ رَّحِيمٌ﴾'
  },
  {
    id: 'hadith_continuous_charity',
    category: 'hadith',
    title: 'فضل الصدقة الجارية والعلم النافع والدعاء',
    source: 'صحيح مسلم - رقم الحديث: 1631 (عن أبي هريرة رضي الله عنه)',
    text: 'قَالَ رَسُولُ اللَّهِ ﷺ: «إِذَا مَاتَ الْإِنْسَانُ انْقَطَعَ عَنْهُ عَمَلُهُ إِلَّا مِنْ ثَلَاثَةٍ: إِلَّا مِنْ صَدَقَةٍ جَارِيَةٍ، أَوْ عِلْمٍ يُنْتَفَعُ بِهِ، أَوْ وَلَدٍ صَالِحٍ يَدْعُو لَهُ»'
  }
];

interface DedicationPageProps {
  onBackToMain: () => void;
  onOpenMushaf?: () => void;
  onOpenShareStudio?: () => void;
  isNightMode: boolean;
  onToggleNightMode?: () => void;
}

export const DedicationPage: React.FC<DedicationPageProps> = ({
  onBackToMain,
  onOpenMushaf,
  onOpenShareStudio,
  isNightMode,
  onToggleNightMode
}) => {
  const [activeTab, setActiveTab] = useState<'all' | 'primary' | 'parents' | 'all_muslims'>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const getDedicationShareUrl = (): string => {
    if (typeof window === 'undefined') return '/dedication';
    return `${window.location.origin}/dedication`;
  };

  const getDedicationShareSummary = (): string => {
    const shareUrl = getDedicationShareUrl();
    return [
      'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ',
      'صَدَقَةٌ جَارِيَةٌ عَنْ رُوحِ المَرْحُومِ بِإِذْنِ اللهِ: رَمَضَان أَحْمَد الشَّدَّاد',
      'اللهم اغفر له وارحمه وعافه واعف عنه وأكرم نزله ووسع مدخله واجعل القرآن العظيم نوراً ورفعةً له في الفردوس الأعلى.',
      '',
      `رابط صفحة الإهداء والمصحف الشريف: ${shareUrl}`
    ].join('\n');
  };

  useEffect(() => {
    const previousTitle = document.title;
    document.title = 'إهداء وصدقة جارية | رَوْحٌ وَرَيْحَانٌ';
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return () => {
      document.title = previousTitle;
    };
  }, []);

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((current) => (current === msg ? null : current));
    }, 3200);
  };

  const handleCopyDirectLink = async () => {
    const url = getDedicationShareUrl();
    try {
      await navigator.clipboard.writeText(url);
      triggerToast('تم نسخ رابط صفحة الإهداء بنجاح');
    } catch {
      triggerToast('تم تجهيز الرابط للمشاركة: ' + url);
    }
  };

  const handleShareDedicationPage = async () => {
    const shareUrl = getDedicationShareUrl();
    const shareText = getDedicationShareSummary();
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'إهداء وصدقة جارية — رَوْحٌ وَرَيْحَانٌ',
          text: shareText,
          url: shareUrl
        });
        triggerToast('تمت مشاركة صفحة الإهداء بنجاح');
        return;
      } catch (err: any) {
        if (err && err.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(shareText);
      triggerToast('تم نسخ نص ورابط الإهداء إلى الحافظة بنجاح');
    } catch {
      handleCopyDirectLink();
    }
  };

  const handleWhatsAppShare = () => {
    const text = encodeURIComponent(getDedicationShareSummary());
    const waUrl = `https://wa.me/?text=${text}`;
    window.location.href = waUrl;
  };

  const handleCopyItem = async (item: SupplicationItem) => {
    const shareUrl = getDedicationShareUrl();
    const textToCopy = `${item.title}\n${item.source}\n\n${item.text}\n\nتطبيق رَوْحٌ وَرَيْحَانٌ — ${shareUrl}`;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopiedId(item.id);
      triggerToast(`تم نسخ «${item.title}» بنجاح`);
      setTimeout(() => setCopiedId(null), 2500);
    } catch {}
  };

  const handleShareItem = async (item: SupplicationItem) => {
    const shareUrl = getDedicationShareUrl();
    const textToShare = `${item.title}\n\n${item.text}\n\nالمصدر: ${item.source}\n${shareUrl}`;
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: item.title,
          text: textToShare,
          url: shareUrl
        });
        return;
      } catch (err: any) {
        if (err && err.name === 'AbortError') return;
      }
    }
    await handleCopyItem(item);
  };

  const filteredItems =
    activeTab === 'all'
      ? DEDICATION_SUPPLICATIONS
      : DEDICATION_SUPPLICATIONS.filter(
          (s) => s.category === activeTab || (activeTab === 'primary' && s.category === 'hadith')
        );

  return (
    <div
      dir="rtl"
      className="min-h-[100dvh] flex flex-col transition-colors duration-300 bg-[#F6F2E9] dark:bg-[#0C1815] text-[#1C1B18] dark:text-[#F6F2E9]"
    >
      <RuhSvgDefs />

      {/* 1. الشريط العلوي المتناغم للصفحة المستقلة (سطر واحد فقط بدون تكديس) */}
      <header
        className="sticky top-0 z-30 pt-[max(0.5rem,env(safe-area-inset-top,0px))] pl-[max(0.75rem,env(safe-area-inset-left,0px))] pr-[max(0.75rem,env(safe-area-inset-right,0px))] backdrop-blur-md border-b shadow-xs"
        style={{
          backgroundColor: 'var(--theme-header)',
          borderColor: 'var(--theme-border)',
          color: 'var(--theme-header-text)',
        }}
      >
        <div className="max-w-4xl mx-auto px-2 sm:px-4 min-h-[56px] py-2 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onBackToMain}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl border text-xs sm:text-sm font-bold flex items-center gap-2 transition active:scale-95 rwr-focus shrink-0 whitespace-nowrap cursor-pointer"
              style={{
                backgroundColor: 'var(--theme-surface)',
                borderColor: 'var(--theme-border)',
                color: 'var(--theme-text-heading)',
              }}
              aria-label="العودة إلى الشاشة الرئيسية"
            >
              <ArrowRight className="w-4 h-4 shrink-0" style={{ color: 'var(--theme-primary)' }} />
              <span>العودة إلى الشاشة الرئيسية</span>
            </button>

            <div className="hidden sm:flex items-center gap-2 min-w-0">
              <RuhCardEmblem variant="waqf-dedication" size="sm" />
              <span className="font-surah-title font-bold text-sm truncate" style={{ color: 'var(--theme-text-muted)' }}>
                صفحة الإهداء والوقف الخيري المستقلة
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onToggleNightMode && (
              <button
                type="button"
                onClick={onToggleNightMode}
                className="min-h-[40px] min-w-[40px] p-2 rounded-xl border flex items-center justify-center transition rwr-focus cursor-pointer"
                style={{
                  backgroundColor: 'var(--theme-surface)',
                  borderColor: 'var(--theme-border)',
                  color: 'var(--theme-accent-strong)',
                }}
                title={isNightMode ? 'تفعيل الوضع الفاتح' : 'تفعيل الوضع الليلي'}
                aria-label="تبديل المظهر الفاتح والداكن"
              >
                {isNightMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            )}

            <button
              type="button"
              onClick={handleCopyDirectLink}
              className="min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition active:scale-95 rwr-focus whitespace-nowrap cursor-pointer"
              style={{
                backgroundColor: 'var(--theme-surface)',
                borderColor: 'var(--theme-border)',
                color: 'var(--theme-text-heading)',
              }}
              title="نسخ الرابط المباشر لصفحة الإهداء"
            >
              <Link2 className="w-4 h-4" style={{ color: 'var(--theme-primary)' }} />
              <span className="hidden sm:inline">نسخ الرابط</span>
            </button>
          </div>
        </div>
      </header>

      {/* إشعار تأكيد النسخ والمشاركة الفورية */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom,0px))] left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-md px-4 py-3 rounded-2xl bg-[#0F2E26] text-[#F6F2E9] border border-[#C59B27] shadow-2xl flex items-center justify-between gap-3 animate-fade-in"
        >
          <div className="flex items-center gap-2.5 text-xs sm:text-sm font-bold">
            <CheckCircle2 className="w-5 h-5 text-[#0A9363] shrink-0" />
            <span>{toastMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="text-xs text-[#C59B27] hover:underline font-semibold shrink-0"
          >
            إغلاق
          </button>
        </div>
      )}

      {/* 2. المحتوى الرئيسي لصفحة الإهداء المستقلة */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-3 sm:px-6 py-5 sm:py-8 pb-[max(2rem,env(safe-area-inset-bottom,0px))] space-y-6">
        {/* بطاقة الإهداء الوقفية الرئيسية — مستوى ارتفاع واحد بدون صناديق متداخلة أو تكرار بصري */}
        <section
          aria-labelledby="dedication-hero-heading"
          className="relative rounded-3xl overflow-hidden border border-[#C59B27]/65 bg-gradient-to-b from-[#0F2E26] via-[#0E3325] to-[#082017] text-[#F6F2E9] px-4 py-6 sm:px-8 sm:py-9 shadow-xl"
        >
          <div className="max-w-2xl mx-auto text-center space-y-5">
            {/* الشعار الوقفي والوصف العلوي الهادئ */}
            <div className="flex flex-col items-center gap-2">
              <RuhCardEmblem variant="waqf-dedication" size="md" />
              <div className="flex items-center justify-center gap-2 text-xs font-semibold text-[#C59B27]">
                <span>وقف خالص لوجه الله تعالى</span>
                <span aria-hidden="true">·</span>
                <span>صدقة جارية وعلم ينتفع به</span>
              </div>
            </div>

            <p className="font-quran text-base sm:text-xl text-[#B8B3A6]">
              بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
            </p>

            {/* القسم المركزي الموحد: العنوان + اسم المرحوم في سطر واحد ومركزي دون أي تكرار بصري */}
            <div className="py-5 border-y border-[#D8D1C0] space-y-3">
              <h1
                id="dedication-hero-heading"
                className="font-surah-title text-sm sm:text-lg font-medium text-[#B8B3A6]"
              >
                صَدَقَةٌ جَارِيَةٌ عَنْ رُوحِ المَرْحُومِ بِإِذْنِ اللهِ تَعَالَى
              </h1>

              {/* اسم المرحوم في سطر واحد ومركزي بارز دون تكرار */}
              <p
                dir="rtl"
                className="w-full text-center font-surah-title font-bold text-[clamp(1.6rem,6.2vw,2.6rem)] text-[#C59B27] tracking-normal whitespace-nowrap leading-snug select-all py-1"
              >
                رَمَضَان أَحْمَد الشَّدَّاد
              </p>

              <p className="font-surah-title text-sm sm:text-base text-[#F6F2E9] font-medium">
                غَفَرَ اللهُ لَهُ وَرَحِمَهُ وَأَسْكَنَهُ فَسِيحَ جَنَّاتِهِ
              </p>
            </div>

            {/* دعاء إهداء الثواب المتناغم دون تكرار الاسم مرة ثانية داخل البطاقة */}
            <p className="text-xs sm:text-sm text-[#B8B3A6] leading-loose max-w-xl mx-auto">
              اللهم اجعل كل تلاوة وآية وتدبّر وذكر في تطبيق «رَوْحٌ وَرَيْحَانٌ» في ميزان حسناته، وفي ميزان حسنات والديه وأهله وذريته وجميع موتى المسلمين، نوراً ورحمةً ورفعةً لهم في الفردوس الأعلى.
            </p>

            {/* أزرار المشاركة المباشرة ونسخ الرابط بتوزيع شبكي تقني متناسق */}
            <div className="pt-1 grid grid-cols-1 sm:grid-cols-3 gap-2.5 max-w-xl mx-auto">
              <button
                type="button"
                onClick={handleShareDedicationPage}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-[#F6F2E9] border border-[#C59B27]/55 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm transition active:scale-95 rwr-focus whitespace-nowrap"
              >
                <Share2 className="w-4 h-4 text-[#C59B27] shrink-0" />
                <span>مشاركة الإهداء</span>
              </button>

              <button
                type="button"
                onClick={handleCopyDirectLink}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#142621] hover:bg-[#163f2e] text-[#F6F2E9] border border-[#C59B27]/55 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm transition active:scale-95 rwr-focus whitespace-nowrap"
              >
                <Copy className="w-4 h-4 text-[#C59B27] shrink-0" />
                <span>نسخ الرابط</span>
              </button>

              <button
                type="button"
                onClick={handleWhatsAppShare}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#142621] hover:bg-[#163f2e] text-[#F6F2E9] border border-[#C59B27]/55 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm transition active:scale-95 rwr-focus whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4 text-[#0A9363] shrink-0" />
                <span>مشاركة عبر واتساب</span>
              </button>
            </div>

            {/* أزرار الانتقال للمصحف الشريف أو تصميم بطاقة الإهداء */}
            <div className="pt-1 flex items-center justify-center gap-2.5 flex-wrap max-w-xl mx-auto">
              {onOpenMushaf && (
                <button
                  type="button"
                  onClick={onOpenMushaf}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-[#C59B27] hover:bg-[#d4b46e] text-[#0F2E26] font-bold text-xs sm:text-sm flex items-center gap-2 shadow-2xs transition active:scale-95 rwr-focus whitespace-nowrap"
                >
                  <BookOpen className="w-4 h-4 shrink-0" />
                  <span>قراءة المصحف الشريف وإهداء الثواب</span>
                </button>
              )}

              {onOpenShareStudio && (
                <button
                  type="button"
                  onClick={onOpenShareStudio}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-[#F6F2E9] border border-[#C59B27]/55 font-bold text-xs sm:text-sm flex items-center gap-2 transition active:scale-95 rwr-focus whitespace-nowrap"
                >
                  <ImageIcon className="w-4 h-4 text-[#C59B27] shrink-0" />
                  <span>تصميم بطاقة الإهداء (صورة للنشر)</span>
                </button>
              )}
            </div>
          </div>
        </section>

        {/* 3. قسم الأدعية المأثورة والآيات القرآنية بتنسيق تحريري صافٍ دون صناديق متداخلة */}
        <section aria-label="الأدعية المأثورة والآيات القرآنية" className="space-y-4">
          <div className="bg-white dark:bg-[#0F2E26]/85 border border-[#D8D1C0] dark:border-[#243B34] rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
            <div className="space-y-0.5">
              <h2 className="text-base sm:text-lg font-bold font-surah-title text-[#0F2E26] dark:text-[#F6F2E9]">
                الأدعية المأثورة والآيات القرآنية للميت والوالدين
              </h2>
              <p className="text-xs text-[#545149] dark:text-[#B8B3A6]">
                نصوص موثقة من القرآن الكريم وصحيح السنة النبوية قابلة للنسخ والمشاركة المباشرة
              </p>
            </div>

            <div className="flex items-center gap-1 bg-[#F6F2E9] dark:bg-[#0C1815] p-1 rounded-xl border border-[#D8D1C0] dark:border-[#243B34] overflow-x-auto scrollbar-none shrink-0">
              {(
                [
                  { id: 'all', label: 'الكل' },
                  { id: 'primary', label: 'دعاء للمرحوم' },
                  { id: 'parents', label: 'بر الوالدين' },
                  { id: 'all_muslims', label: 'عموم المسلمين' }
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-bold transition whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'bg-[#059669] text-[#F6F2E9] shadow-2xs'
                      : 'text-[#545149] dark:text-[#B8B3A6] hover:text-[#0F2E26] dark:hover:text-[#F6F2E9]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5">
            {filteredItems.map((item) => (
              <article
                key={item.id}
                className="rounded-3xl border border-[#D8D1C0] dark:border-[#243B34] bg-white dark:bg-[#071D15] p-5 sm:p-6 shadow-2xs transition hover:border-[#059669] dark:hover:border-[#D4AF47] space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <h3 className="text-sm sm:text-base font-bold text-[#0F2E26] dark:text-[#F6F2E9] flex items-center gap-2">
                      <Scroll className="w-4 h-4 text-[#059669] dark:text-[#D4AF47] shrink-0" />
                      <span className="truncate">{item.title}</span>
                    </h3>
                    <span className="text-xs text-[#545149] dark:text-[#B8B3A6] block font-medium">
                      {item.source}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopyItem(item)}
                      className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#F6F2E9] dark:bg-[#0F2E26] text-[#0F2E26] dark:text-[#F6F2E9] hover:border-[#059669] transition border border-[#D8D1C0] dark:border-[#243B34] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
                      title="نسخ الدعاء"
                      aria-label={`نسخ ${item.title}`}
                    >
                      {copiedId === item.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#0A9363]" />
                          <span>تم النسخ</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-[#059669] dark:text-[#D4AF47]" />
                          <span>نسخ</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleShareItem(item)}
                      className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-[#F6F2E9] transition border border-[#C59B27]/55 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
                      title="مشاركة الدعاء"
                      aria-label={`مشاركة ${item.title}`}
                    >
                      <Share2 className="w-3.5 h-3.5 text-[#C59B27]" />
                      <span>مشاركة</span>
                    </button>
                  </div>
                </div>

                {/* نص الدعاء أو الآية بفواصل هادئة دون صناديق داخلية مكدسة */}
                <div className="pt-3.5 border-t border-[#D8D1C0] dark:border-[#243B34]">
                  <p className="text-base sm:text-lg leading-[2.1] font-quran text-[#0F2E26] dark:text-[#F6F2E9] select-text">
                    {item.text.includes('رَمَضَان أَحْمَد الشَّدَّاد') ? (
                      <>
                        {item.text.split('رَمَضَان أَحْمَد الشَّدَّاد')[0]}
                        <span className="inline-block whitespace-nowrap font-bold text-[#059669] dark:text-[#D4AF47] px-1">
                          رَمَضَان أَحْمَد الشَّدَّاد
                        </span>
                        {item.text.split('رَمَضَان أَحْمَد الشَّدَّاد')[1]}
                      </>
                    ) : (
                      item.text
                    )}
                  </p>
                </div>

                {item.notes && (
                  <p className="text-xs text-[#545149] dark:text-[#B8B3A6] pt-2 border-t border-[#D8D1C0] dark:border-[#243B34] flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-[#059669] dark:text-[#D4AF47] shrink-0" />
                    <span>{item.notes}</span>
                  </p>
                )}
              </article>
            ))}
          </div>
        </section>
      </main>

      {/* 4. تذييل الصفحة المستقلة */}
      <footer className="mt-auto border-t border-[#D8D1C0] dark:border-[#243B34] bg-[#0F2E26] dark:bg-[#071D15] text-[#B8B3A6] py-4 px-4">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <span>
            رَوْحٌ وَرَيْحَانٌ — وقف إسلامي مجاني خالٍ من الإعلانات والاشتراكات والتبرعات
          </span>
          <button
            type="button"
            onClick={onBackToMain}
            className="px-4 py-2 rounded-xl bg-[#059669] hover:bg-[#047857] text-[#F6F2E9] font-bold transition rwr-focus whitespace-nowrap"
          >
            العودة إلى الشاشة الرئيسية
          </button>
        </div>
      </footer>
    </div>
  );
};
