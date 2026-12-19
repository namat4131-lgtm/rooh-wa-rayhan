import React, { useState } from 'react';
import { X, Heart, Copy, Check, Share2, Scroll, ShieldCheck } from 'lucide-react';

interface DedicationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenStandalonePage?: () => void;
}

interface SupplicationItem {
  id: string;
  category: 'primary' | 'parents' | 'all_muslims' | 'hadith';
  title: string;
  source: string;
  text: string;
  translation?: string;
  notes?: string;
}

const SUPPLICATIONS: SupplicationItem[] = [
  {
    id: 'dedication_primary',
    category: 'primary',
    title: 'إهداء خالص ودعاء للمرحوم بإذن الله',
    source: 'دعاء مأثور مستنبط من السنة النبوية الصحيحة',
    text: 'اللَّهُمَّ اغْفِرْ لِعَبْدِكَ رَمَضَان أَحْمَد الشَّدَّاد، وَارْحَمْهُ، وَعَافِهِ وَاعْفُ عَنْهُ، وَأَكْرِمْ نُزُلَهُ، وَوَسِّعْ مُدْخَلَهُ، وَاغْسِلْهُ بِالْمَاءِ وَالثَّلْجِ وَالْبَرَدِ، وَنَقِّهِ مِنَ الذُّنُوبِ وَالْخَطَايَا كَمَا يُنَقَّى الثَّوْبُ الْأَبْيَضُ مِنَ الدَّنَسِ. اللَّهُمَّ أَبْدِلْهُ دَارًا خَيْرًا مِنْ دَارِهِ، وَأَهْلًا خَيْرًا مِنْ أَهْلِهِ، وَأَدْخِلْهُ الْجَنَّةَ، وَأَعِذْهُ مِنْ عَذَابِ الْقَبْرِ وَمِنْ عَذَابِ النَّارِ، وَاجْعَلْ هَذَا الْعَمَلَ خَالِصًا لِوَجْهِكَ الْكَرِيمِ نُورًا وَرَحْمَةً لَهُ.',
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

export const DedicationModal: React.FC<DedicationModalProps> = ({
  isOpen,
  onClose,
  onOpenStandalonePage
}) => {
  const [activeTab, setActiveTab] = useState<'all' | 'primary' | 'parents' | 'all_muslims'>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleCopy = (item: SupplicationItem) => {
    const textToCopy = `${item.title}\n${item.source}\n\n${item.text}\n\nتطبيق رَوْحٌ وَرَيْحَانٌ`;
    navigator.clipboard.writeText(textToCopy);
    setCopiedId(item.id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  const handleShare = async (item: SupplicationItem) => {
    const textToShare = `${item.title}\n\n${item.text}\n\nالمصدر: ${item.source}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: item.title,
          text: textToShare
        });
      } catch {
        handleCopy(item);
      }
    } else {
      handleCopy(item);
    }
  };

  const filteredItems = activeTab === 'all' 
    ? SUPPLICATIONS 
    : SUPPLICATIONS.filter(s => s.category === activeTab || (activeTab === 'primary' && s.category === 'hadith'));

  return (
    <div 
      data-safe-area-managed="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 pt-[max(0.75rem,var(--rwr-safe-top,0px))] pb-[max(0.75rem,var(--rwr-safe-bottom,0px))] pl-[max(0.75rem,var(--rwr-safe-left,0px))] pr-[max(0.75rem,var(--rwr-safe-right,0px))] bg-black/60 backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dedication-title"
    >
      <div 
        className="w-full max-w-2xl max-h-[calc(100dvh-var(--rwr-safe-top,0px)-var(--rwr-safe-bottom,0px)-1.5rem)] flex flex-col rounded-2xl shadow-2xl overflow-hidden border border-[#C59B27]/55"
        style={{ backgroundColor: '#F5F0DF', color: '#25352C' }}
      >
        {/* ترويسة الصفحة */}
        <div 
          className="relative px-6 py-5 border-b border-[#D8D1C0] text-white flex items-center justify-between"
          style={{ backgroundColor: '#123D2D' }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#059669]/40 border border-[#C59B27]/55 flex items-center justify-center text-[#C59B27] shrink-0">
              <Heart className="w-5 h-5 fill-current" />
            </div>
            <div className="min-w-0">
              <h2 id="dedication-title" className="text-lg sm:text-xl font-bold text-[#F6F2E9] tracking-wide">
                إهداء ودعاء للمرحوم بإذن الله
              </h2>
              <p className="text-xs sm:text-sm text-[#B8B3A6] mt-0.5 whitespace-nowrap overflow-x-auto scrollbar-none">
                رمضان أحمد الشداد — ولجميع موتى المسلمين
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-[#B8B3A6] hover:text-white hover:bg-white/10 transition-colors rwr-focus shrink-0"
            aria-label="إغلاق نافذة الإهداء"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* بطاقة التكريم والإهداء النبيل (طبقة واحدة هادئة مع الشعار) */}
        <div className="p-4 sm:p-5 border-b border-[#D8D1C0] shrink-0">
          <div className="text-center max-w-lg mx-auto space-y-2.5">
            <img
              src="/logo.png"
              alt="شعار تطبيق روح وريحان"
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-full object-cover mx-auto border border-[#C59B27]/60 shadow-sm"
            />
            <p className="text-xs font-semibold text-[#0F2E26]">
              وقف لوجه الله تعالى • صدقة جارية
            </p>
            <p className="font-surah-title font-bold text-xl sm:text-2xl text-[#059669] whitespace-nowrap">
              رَمَضَان أَحْمَد الشَّدَّاد
            </p>
            <p className="text-xs sm:text-sm font-medium leading-relaxed text-[#1C1B18]">
              اللهم اجعل كل تلاوة وآية وتدبّر في هذا التطبيق في ميزان حسناته، وتغمّده بواسع رحمتك ورضوانك، واغفر لوالديه ولجميع موتى المسلمين.
            </p>
            {onOpenStandalonePage && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenStandalonePage();
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-[#F6F2E9] text-xs font-bold transition shadow-xs"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>فتح صفحة الإهداء المستقلة القابلة للمشاركة (/dedication)</span>
                </button>
              </div>
            )}
          </div>

          {/* تبويبات التصفح الهادئة */}
          <div className="flex items-center justify-center gap-2 mt-4 pt-3 border-t border-[#D8D1C0] flex-wrap">
            <button
              onClick={() => setActiveTab('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'all'
                  ? 'bg-[#0F2E26] text-[#F6F2E9] shadow-sm'
                  : 'bg-white/70 text-[#545149] hover:bg-white'
              }`}
            >
              جميع الأدعية والآيات
            </button>
            <button
              onClick={() => setActiveTab('primary')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'primary'
                  ? 'bg-[#0F2E26] text-[#F6F2E9] shadow-sm'
                  : 'bg-white/70 text-[#545149] hover:bg-white'
              }`}
            >
              دعاء للمرحوم
            </button>
            <button
              onClick={() => setActiveTab('parents')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'parents'
                  ? 'bg-[#0F2E26] text-[#F6F2E9] shadow-sm'
                  : 'bg-white/70 text-[#545149] hover:bg-white'
              }`}
            >
              بر الوالدين
            </button>
            <button
              onClick={() => setActiveTab('all_muslims')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'all_muslims'
                  ? 'bg-[#0F2E26] text-[#F6F2E9] shadow-sm'
                  : 'bg-white/70 text-[#545149] hover:bg-white'
              }`}
            >
              عموم موتى المسلمين
            </button>
          </div>
        </div>

        {/* قائمة الأدعية المأثورة والآيات المحكمة */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {filteredItems.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-[#D8D1C0] bg-white/80 p-4 sm:p-5 shadow-sm transition-all hover:border-[#059669]/45 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3 mb-2.5">
                <div>
                  <h3 className="text-base font-bold text-[#0F2E26] flex items-center gap-2">
                    <Scroll className="w-4 h-4 text-[#059669]" />
                    {item.title}
                  </h3>
                  <span className="text-xs text-[#545149] mt-0.5 block font-medium">
                    {item.source}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => handleCopy(item)}
                    className="p-2 rounded-lg bg-[#F6F2E9] text-[#0F2E26] hover:bg-[#FAF7F0] transition-colors border border-[#D8D1C0]"
                    title="نسخ الدعاء"
                    aria-label={`نسخ ${item.title}`}
                  >
                    {copiedId === item.id ? (
                      <span className="flex items-center gap-1 text-xs text-[#059669] font-semibold">
                        <Check className="w-3.5 h-3.5" />
                        تم النسخ
                      </span>
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>

                  <button
                    onClick={() => handleShare(item)}
                    className="p-2 rounded-lg bg-[#F6F2E9] text-[#0F2E26] hover:bg-[#FAF7F0] transition-colors border border-[#D8D1C0]"
                    title="مشاركة الدعاء"
                    aria-label={`مشاركة ${item.title}`}
                  >
                    <Share2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* نص الدعاء أو الآية بالرسم القرآني والتشكيل الدقيق */}
              <div className="mt-3 p-3.5 rounded-lg bg-[#F6F2E9]/60 border-r-4 border-[#059669] text-[#1C1B18]">
                <p className="text-base sm:text-lg leading-loose font-serif text-justify select-text">
                  {item.text}
                </p>
              </div>

              {item.notes && (
                <p className="text-xs text-[#545149] mt-2 italic flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#059669]" />
                  {item.notes}
                </p>
              )}
            </div>
          ))}
        </div>

        {/* تذييل الصفحة - لا تبرعات ولا روابط دفع */}
        <div 
          className="px-6 py-3.5 pb-[max(0.875rem,var(--rwr-safe-bottom,0px))] border-t border-[#D8D1C0] text-center flex items-center justify-between shrink-0"
          style={{ backgroundColor: '#123D2D', color: '#D1C7AC' }}
        >
          <span className="text-xs">
            رَوْحٌ وَرَيْحَانٌ — تطبيق مجاني خالي من الإعلانات والتبرعات
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-[#059669] text-[#F6F2E9] hover:bg-[#047857] text-xs font-semibold transition-colors rwr-focus shrink-0"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
