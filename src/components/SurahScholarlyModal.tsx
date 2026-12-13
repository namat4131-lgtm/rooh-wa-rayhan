import React, { useState, useEffect } from 'react';
import { X, BookOpen, ShieldCheck, CheckCircle2, Info } from 'lucide-react';
import { SURAHS_LIST } from '../data/quranData';
import {
  ScholarlyEntryType,
  SurahScholarlyRecord,
  getApprovedSurahScholarlyRecords,
  NO_AUTHENTIC_VIRTUE_MESSAGE,
  NO_AUTHENTIC_REASON_MESSAGE
} from '../data/surahVirtuesAndReasonsDb';

interface SurahScholarlyModalProps {
  isOpen: boolean;
  surahNumber: number;
  initialTab: ScholarlyEntryType;
  isDark: boolean;
  onClose: () => void;
}

export const SurahScholarlyModal: React.FC<SurahScholarlyModalProps> = ({
  isOpen,
  surahNumber,
  initialTab,
  isDark,
  onClose
}) => {
  const [activeTab, setActiveTab] = useState<ScholarlyEntryType>(initialTab);
  const [records, setRecords] = useState<SurahScholarlyRecord[]>([]);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab, surahNumber, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    setRecords(getApprovedSurahScholarlyRecords(surahNumber, activeTab));
  }, [isOpen, surahNumber, activeTab]);

  if (!isOpen) return null;

  const surahMeta =
    SURAHS_LIST.find((s) => s.number === surahNumber) || SURAHS_LIST[0];

  const fullSurahRecords = records.filter((r) => r.scope === 'full-surah');
  const specificAyatRecords = records.filter((r) => r.scope === 'specific-ayat');

  return (
    <div
      data-no-page-tap="true"
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
      className="fixed inset-0 z-[95] flex items-center justify-center p-3 sm:p-5 bg-black/70 backdrop-blur-xs animate-fade-in"
      dir="rtl"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-xl max-h-[86dvh] rounded-3xl border shadow-2xl flex flex-col overflow-hidden transition-colors ${
          isDark
            ? 'bg-[#191612] border-[#b99b66]/40 text-[#efe6d5]'
            : 'bg-[#fdfbf5] border-[#c8b282] text-[#2b2317]'
        }`}
      >
        {/* Modal Header */}
        <div
          className={`px-5 py-4 border-b flex items-center justify-between gap-3 shrink-0 ${
            isDark
              ? 'bg-[#211d17] border-[#b99b66]/25'
              : 'bg-[#f5eedc] border-[#d9c7a0]'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              style={{
                fontFamily: "'Cairo', 'Tajawal', system-ui, -apple-system, sans-serif",
                lineHeight: 1
              }}
              className={`w-10 h-10 rounded-full border-2 inline-flex items-center justify-center text-center text-lg font-extrabold shrink-0 select-none ${
                isDark
                  ? 'bg-[#14120f] border-[#c8ab75] text-[#e6cf9e]'
                  : 'bg-[#fbf7ec] border-[#a88952] text-[#5c451e]'
              }`}
            >
              {activeTab === 'virtue' ? 'ف' : 'س'}
            </div>
            <div>
              <h3 className="font-quran text-xl sm:text-2xl font-bold leading-tight">
                سُورَةُ {surahMeta.name} {surahMeta.number}
              </h3>
              <p
                className={`text-xs font-semibold mt-0.5 ${
                  isDark ? 'text-[#c4b28f]' : 'text-[#6e5836]'
                }`}
              >
                {activeTab === 'virtue'
                  ? 'فضل السورة وما صحّ فيها وفي آياتها من الأحاديث الثابتة'
                  : 'سبب نزول السورة أو آياتها من الروايات الصحيحة المسندة'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className={`p-2 rounded-full border transition-colors cursor-pointer ${
              isDark
                ? 'bg-white/5 border-white/10 text-neutral-300 hover:bg-white/10'
                : 'bg-white/80 border-[#d6c49e] text-[#5c451e] hover:bg-white'
            }`}
            title="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Switch Tabs: (ف) فضل السورة | (س) سبب النزول */}
        <div
          className={`px-5 py-2.5 border-b grid grid-cols-2 gap-2.5 shrink-0 ${
            isDark
              ? 'bg-[#15130f] border-white/10'
              : 'bg-[#f8f3e6] border-[#e2d4b5]'
          }`}
        >
          <button
            type="button"
            onClick={() => setActiveTab('virtue')}
            className={`py-2 px-3 rounded-2xl border text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 transition-all cursor-pointer ${
              activeTab === 'virtue'
                ? isDark
                  ? 'bg-[#b99b66]/25 border-[#d4b475] text-[#f3e3be] shadow-xs'
                  : 'bg-[#e8dbc0] border-[#9c7e47] text-[#3b2c14] shadow-xs'
                : isDark
                ? 'bg-white/[0.03] border-white/10 text-neutral-400 hover:text-neutral-200'
                : 'bg-white/60 border-[#dfd1b4] text-[#736041] hover:text-[#3b2c14]'
            }`}
          >
            <span
              style={{
                fontFamily: "'Cairo', 'Tajawal', system-ui, -apple-system, sans-serif",
                lineHeight: 1
              }}
              className="w-6 h-6 rounded-full border border-current inline-flex items-center justify-center text-center text-sm font-extrabold leading-none shrink-0"
            >
              ف
            </span>
            <span>فضل السورة</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('reason')}
            className={`py-2 px-3 rounded-2xl border text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 transition-all cursor-pointer ${
              activeTab === 'reason'
                ? isDark
                  ? 'bg-[#b99b66]/25 border-[#d4b475] text-[#f3e3be] shadow-xs'
                  : 'bg-[#e8dbc0] border-[#9c7e47] text-[#3b2c14] shadow-xs'
                : isDark
                ? 'bg-white/[0.03] border-white/10 text-neutral-400 hover:text-neutral-200'
                : 'bg-white/60 border-[#dfd1b4] text-[#736041] hover:text-[#3b2c14]'
            }`}
          >
            <span
              style={{
                fontFamily: "'Cairo', 'Tajawal', system-ui, -apple-system, sans-serif",
                lineHeight: 1
              }}
              className="w-6 h-6 rounded-full border border-current inline-flex items-center justify-center text-center text-sm font-extrabold leading-none shrink-0"
            >
              س
            </span>
            <span>سبب نزول السورة</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {records.length === 0 ? (
            /* Exact Scientific Honesty Statement when no authentic report is established */
            <div
              className={`rounded-2xl border p-6 text-center space-y-3 ${
                isDark
                  ? 'bg-[#201c16] border-[#b99b66]/30'
                  : 'bg-[#f7f1e1] border-[#d5c39c]'
              }`}
            >
              <div
                className={`w-12 h-12 rounded-2xl border mx-auto flex items-center justify-center ${
                  isDark
                    ? 'bg-[#b99b66]/15 border-[#b99b66]/35 text-[#e2c792]'
                    : 'bg-[#ebe0c5] border-[#b39868] text-[#6b5226]'
                }`}
              >
                <ShieldCheck className="w-6 h-6" />
              </div>

              <p
                className={`text-sm sm:text-base font-extrabold leading-relaxed ${
                  isDark ? 'text-[#f2e5c7]' : 'text-[#3b2c14]'
                }`}
              >
                {activeTab === 'virtue'
                  ? NO_AUTHENTIC_VIRTUE_MESSAGE
                  : NO_AUTHENTIC_REASON_MESSAGE}
              </p>

              <p
                className={`text-xs leading-relaxed max-w-md mx-auto ${
                  isDark ? 'text-[#b5a689]' : 'text-[#6e5d40]'
                }`}
              >
                {activeTab === 'virtue'
                  ? 'التزاماً بالمنهج العلمي لأئمة الحديث، لا نثبت في فضائل السور إلا ما صحّ أو حسُن إسناده، ولا نعتمد الأحاديث الضعيفة أو الموضوعة أو نخلط بين فضل القرآن العام وفضل السورة الخاص.'
                  : 'التزاماً بالضوابط الحديثية في أسباب النزول، لا نورد إلا الروايات المسندة الثابتة الصريحة، ولا نعرض المراسيل الضعيفة أو الاستنباطات التفسيرية على أنها أسباب نزول ثابتة.'}
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {/* 1. Full Surah Scope Section */}
              {fullSurahRecords.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                    <h4
                      className={`text-xs sm:text-sm font-extrabold ${
                        isDark ? 'text-[#e6cf9e]' : 'text-[#5c451e]'
                      }`}
                    >
                      {activeTab === 'virtue'
                        ? 'أولاً: ما ثبت في فضل السورة كاملة'
                        : 'أولاً: ما ثبت في سبب نزول السورة عموماً'}
                    </h4>
                  </div>

                  {fullSurahRecords.map((rec) => (
                    <ScholarlyRecordCard key={rec.id} record={rec} isDark={isDark} />
                  ))}
                </div>
              )}

              {/* 2. Specific Ayat Scope Section */}
              {specificAyatRecords.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    <h4
                      className={`text-xs sm:text-sm font-extrabold ${
                        isDark ? 'text-[#e6cf9e]' : 'text-[#5c451e]'
                      }`}
                    >
                      {activeTab === 'virtue'
                        ? 'ثانياً: ما ثبت في فضل آيات محددة من السورة'
                        : 'ثانياً: ما ثبت في سبب نزول آيات محددة من السورة'}
                    </h4>
                  </div>

                  {specificAyatRecords.map((rec) => (
                    <ScholarlyRecordCard key={rec.id} record={rec} isDark={isDark} />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div
          className={`px-5 py-3 border-t text-[11px] flex items-center justify-between gap-2 shrink-0 ${
            isDark
              ? 'bg-[#15130f] border-white/10 text-[#a89a7e]'
              : 'bg-[#f5eedc] border-[#dfd1b4] text-[#6e5d40]'
          }`}
        >
          <div className="flex items-center gap-1.5 font-semibold">
            <Info className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span>
              المصادر المعتمدة: صحيح البخاري، صحيح مسلم، السنن والمسند، وتفاسير الطبري وابن كثير والقرطبي بأحكام المحققين.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

const ScholarlyRecordCard: React.FC<{
  record: SurahScholarlyRecord;
  isDark: boolean;
}> = ({ record, isDark }) => {
  return (
    <div
      className={`rounded-2xl border p-4 space-y-3 transition-colors ${
        isDark
          ? 'bg-[#211d17] border-[#b99b66]/30'
          : 'bg-[#faf6eb] border-[#d6c49e]'
      }`}
    >
      {/* Scope Badge & Grade Badge */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-black/10 dark:border-white/10">
        <span
          className={`text-xs font-extrabold px-2.5 py-1 rounded-xl border ${
            record.scope === 'full-surah'
              ? isDark
                ? 'bg-amber-500/15 border-amber-500/35 text-amber-200'
                : 'bg-amber-100 border-amber-300 text-amber-950'
              : isDark
              ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-200'
              : 'bg-emerald-100 border-emerald-300 text-emerald-950'
          }`}
        >
          {record.ayatScopeLabel}
        </span>

        <span
          className={`inline-flex items-center gap-1 text-xs font-extrabold px-2.5 py-1 rounded-xl border ${
            isDark
              ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
              : 'bg-emerald-50 border-emerald-400 text-emerald-900'
          }`}
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>الدرجة: {record.grade}</span>
        </span>
      </div>

      {/* Full Hadith / Narration Text */}
      <p
        className={`font-quran text-base sm:text-lg leading-[2.05] text-justify ${
          isDark ? 'text-[#f5ebd6]' : 'text-[#1f1910]'
        }`}
      >
        {record.narrationText}
      </p>

      {/* Documented Metadata Grid */}
      <div
        className={`rounded-xl border p-3 text-xs space-y-1.5 ${
          isDark
            ? 'bg-[#16130f] border-white/10 text-[#d8cbb0]'
            : 'bg-[#f2ead7] border-[#d8c7a3] text-[#4a3b22]'
        }`}
      >
        <div>
          <span className="font-extrabold text-amber-600 dark:text-amber-300">
            الصحابي الراوي:{' '}
          </span>
          <span className="font-semibold">{record.companionNarrator}</span>
        </div>

        <div>
          <span className="font-extrabold text-amber-600 dark:text-amber-300">
            المصدر الأصلي ورقم الحديث:{' '}
          </span>
          <span className="font-semibold">
            {record.sourceBook} — {record.hadithOrPageNumber}
          </span>
        </div>

        <div>
          <span className="font-extrabold text-amber-600 dark:text-amber-300">
            حكم العالم المصحح / المحسن:{' '}
          </span>
          <span className="font-semibold">{record.gradingScholarAndRef}</span>
        </div>

        <div className="pt-1 border-t border-black/10 dark:border-white/10 flex items-center gap-1.5 text-[11px] opacity-85">
          <BookOpen className="w-3.5 h-3.5 text-amber-500 shrink-0" />
          <span>مرجع التوثيق والتحقق: {record.verificationReference}</span>
        </div>
      </div>
    </div>
  );
};
