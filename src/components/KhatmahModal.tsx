import React, { useState } from 'react';
import {
  X,
  BookOpen,
  CheckCircle2,
  Plus,
  Trash2,
  ArrowRight,
  TrendingUp
} from 'lucide-react';
import {
  Khatmah,
  getKhatmahs,
  createKhatmah,
  updateKhatmahProgress,
  deleteKhatmah,
  getActiveKhatmahId,
  setActiveKhatmahId
} from '../utils/khatmahTracker';
import { toArabicDigits } from '../utils/arabicNumbers';
import { RuhCardEmblem } from './RuhCardEmblem';

interface KhatmahModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentMushafPage: number;
  onNavigateToPage: (page: number) => void;
}

export const KhatmahModal: React.FC<KhatmahModalProps> = ({
  isOpen,
  onClose,
  currentMushafPage,
  onNavigateToPage
}) => {
  const [khatmahs, setKhatmahs] = useState<Khatmah[]>(() => getKhatmahs());
  const [activeId, setActiveId] = useState<string>(() => getActiveKhatmahId());
  const [showNewForm, setShowNewForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDays, setNewDays] = useState(30);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  if (!isOpen) return null;

  const activeKhatmah = khatmahs.find((k) => k.id === activeId) || khatmahs[0];

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const created = createKhatmah(newTitle.trim(), newDays);
    const updated = getKhatmahs();
    setKhatmahs(updated);
    setActiveId(created.id);
    setNewTitle('');
    setShowNewForm(false);
  };

  const handleSelectActive = (id: string) => {
    setActiveId(id);
    setActiveKhatmahId(id);
  };

  const handleConfirmDelete = (id: string) => {
    const updated = deleteKhatmah(id);
    setKhatmahs(updated);
    setActiveId(getActiveKhatmahId());
    setPendingDeleteId(null);
  };

  const handleSyncWithMushaf = (id: string) => {
    const updated = updateKhatmahProgress(id, currentMushafPage);
    setKhatmahs(updated);
  };

  const handleStepPage = (id: string, delta: number) => {
    const k = khatmahs.find((x) => x.id === id);
    if (!k) return;
    const updated = updateKhatmahProgress(id, k.currentPage + delta);
    setKhatmahs(updated);
  };

  const progressPercent = activeKhatmah
    ? Math.min(100, Math.round((activeKhatmah.currentPage / 604) * 100))
    : 0;
  const remainingPages = activeKhatmah ? 604 - activeKhatmah.currentPage : 0;

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-labelledby="khatmah-page-title"
      className="fixed inset-0 z-50 bg-[#F6F2E9] dark:bg-[#0C1815] text-[#1C1B18] dark:text-[#F6F2E9] overflow-y-auto overflow-x-hidden flex flex-col animate-fade-in"
    >
      {/* شريط الترويسة العلوي الثابت */}
      <header className="sticky top-0 z-30 bg-[#0F2E26]/95 dark:bg-[#10201C]/95 backdrop-blur-md border-b border-[#D8D1C0] px-3 sm:px-6 py-3 shadow-md">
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

            <RuhCardEmblem variant="khatmah-seal" size="sm" />

            <div className="min-w-0 flex-1">
              <h2
                id="khatmah-page-title"
                className="font-bold text-sm sm:text-base text-[#F6F2E9] font-surah-title truncate"
              >
                إدارة الختمات والورد القرآني
              </h2>
              <p className="text-[11px] text-[#B8B3A6] truncate">
                متابعة خطة التلاوة، الورد اليومي، ونسبة الإنجاز حتى إتمام المصحف الشريف
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-[#A82A2A]/25 text-[#B8B3A6] hover:text-red-300 flex items-center justify-center transition shrink-0 rwr-focus"
            title="إغلاق"
            aria-label="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* محتوى الصفحة الكاملة */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5">
        {/* الختمة الحالية النشطة */}
        {activeKhatmah && (
          <section className="rounded-3xl border-2 border-[#C59B27]/65 bg-gradient-to-br from-[#0F2E26] via-[#0E3124] to-[#0A261C] text-[#F6F2E9] p-5 sm:p-6 shadow-lg space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="inline-block text-[11px] font-bold text-[#C59B27] bg-[#C59B27]/15 border border-[#D8D1C0] px-3 py-0.5 rounded-full">
                  الختمة الحالية النشطة
                </span>
                <h3 className="text-xl sm:text-2xl font-bold font-surah-title text-[#F6F2E9] mt-1">
                  {activeKhatmah.title}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => {
                  onNavigateToPage(activeKhatmah.currentPage);
                  onClose();
                }}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#C59B27] hover:bg-[#D4B872] text-[#0A261C] font-bold text-xs sm:text-sm flex items-center gap-1.5 shadow-md active:scale-95 transition"
              >
                <BookOpen className="w-4 h-4" />
                <span>متابعة التلاوة (صفحة {toArabicDigits(activeKhatmah.currentPage)})</span>
              </button>
            </div>

            {/* شريط الإنجاز */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-[#B8B3A6] font-bold">
                <span>تم إنجاز: {toArabicDigits(activeKhatmah.currentPage)} من ٦٠٤ صفحات</span>
                <span className="text-[#C59B27] font-mono text-sm">
                  {toArabicDigits(progressPercent)}٪
                </span>
              </div>
              <div className="w-full h-3 bg-[#10201C] rounded-full overflow-hidden border border-[#D8D1C0] p-0.5">
                <div
                  className="h-full bg-gradient-to-l from-[#059669] to-[#C59B27] rounded-full transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            {/* شبكة المؤشرات التقنية */}
            <div className="grid grid-cols-3 gap-2.5 text-center text-xs">
              <div className="bg-[#10201C]/85 border border-[#D8D1C0] rounded-2xl p-3">
                <span className="block text-[#B8B3A6] text-[10px]">المتبقي للختم</span>
                <span className="font-bold text-base text-[#C59B27]">
                  {toArabicDigits(remainingPages)} <span className="text-[10px]">صفحة</span>
                </span>
              </div>
              <div className="bg-[#10201C]/85 border border-[#D8D1C0] rounded-2xl p-3">
                <span className="block text-[#B8B3A6] text-[10px]">الورد اليومي</span>
                <span className="font-bold text-base text-[#F6F2E9]">
                  {toArabicDigits(activeKhatmah.dailyTargetPages)}{' '}
                  <span className="text-[10px]">صفحة/يوم</span>
                </span>
              </div>
              <div className="bg-[#10201C]/85 border border-[#D8D1C0] rounded-2xl p-3">
                <span className="block text-[#B8B3A6] text-[10px]">الهدف الزمني</span>
                <span className="font-bold text-base text-[#C59B27]">
                  {toArabicDigits(activeKhatmah.targetDays)} <span className="text-[10px]">يوماً</span>
                </span>
              </div>
            </div>

            {/* أدوات التعديل والمزامنة */}
            <div className="pt-3 border-t border-[#D8D1C0] flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[#B8B3A6] font-bold">تعديل سريع:</span>
                <button
                  type="button"
                  onClick={() => handleStepPage(activeKhatmah.id, -1)}
                  disabled={activeKhatmah.currentPage <= 1}
                  className="min-h-[34px] px-3 py-1 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-40 text-[#F6F2E9] font-bold transition"
                >
                  -١ صفحة
                </button>
                <button
                  type="button"
                  onClick={() => handleStepPage(activeKhatmah.id, 1)}
                  disabled={activeKhatmah.currentPage >= 604}
                  className="min-h-[34px] px-3 py-1 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-40 text-[#F6F2E9] font-bold transition"
                >
                  +١ صفحة
                </button>
                <button
                  type="button"
                  onClick={() => handleStepPage(activeKhatmah.id, 10)}
                  disabled={activeKhatmah.currentPage >= 604}
                  className="min-h-[34px] px-3 py-1 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-40 text-[#F6F2E9] font-bold transition"
                >
                  +١٠ صفحات
                </button>
              </div>

              <button
                type="button"
                onClick={() => handleSyncWithMushaf(activeKhatmah.id)}
                className="min-h-[34px] px-3 py-1 rounded-xl bg-[#059669] hover:bg-[#047857] text-[#F6F2E9] border border-[#D8D1C0] font-bold text-xs flex items-center gap-1.5 transition"
                title="مزامنة مع الصفحة المفتوحة حالياً في المصحف"
              >
                <TrendingUp className="w-3.5 h-3.5 text-[#C59B27]" />
                <span>مزامنة مع صفحة المصحف الحالية ({toArabicDigits(currentMushafPage)})</span>
              </button>
            </div>
          </section>
        )}

        {/* نموذج إنشاء ختمة جديدة */}
        {showNewForm ? (
          <form
            onSubmit={handleCreate}
            className="bg-white dark:bg-[#0F2E26]/85 border-2 border-[#D8D1C0] dark:border-[#D4AF47]/40 rounded-3xl p-4 sm:p-5 space-y-4 shadow-xs"
          >
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm sm:text-base text-[#0F2E26] dark:text-[#D4AF47] flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-[#059669] dark:text-[#D4AF47]" />
                <span>إنشاء ختمة قرآنية جديدة</span>
              </h4>
              <button
                type="button"
                onClick={() => setShowNewForm(false)}
                className="text-xs font-bold text-[#545149] dark:text-[#B8B3A6] hover:underline"
              >
                إلغاء
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1C1B18] dark:text-[#B8B3A6] mb-1.5">
                اسم الختمة (مثلاً: ختمة رمضان المبارك، ختمة التدبر، ختمة الوالدين):
              </label>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="اكتب عنواناً مميزاً لختمتك..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F2E9] dark:bg-[#0C1815] border border-[#D8D1C0] dark:border-[#243B34] text-[#0F2E26] dark:text-[#F6F2E9] text-xs sm:text-sm focus:outline-none focus:border-[#059669] dark:focus:border-[#C59B27]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1C1B18] dark:text-[#B8B3A6] mb-1.5">
                المدة المستهدفة للختم بالكامل:
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { days: 15, label: '١٥ يوماً (٤٠ صفحة/يوم)' },
                  { days: 30, label: '٣٠ يوماً (جزء/يوم)' },
                  { days: 60, label: '٦٠ يوماً (١٠ صفحات/يوم)' },
                  { days: 90, label: '٩٠ يوماً (٧ صفحات/يوم)' }
                ].map((item) => (
                  <button
                    key={item.days}
                    type="button"
                    onClick={() => setNewDays(item.days)}
                    className={`p-2.5 rounded-xl text-center text-xs border-2 font-bold transition ${
                      newDays === item.days
                        ? 'bg-[#059669] text-[#F6F2E9] border-[#C59B27]'
                        : 'bg-[#F6F2E9] dark:bg-[#0C1815] border-[#D8D1C0] dark:border-[#243B34] text-[#1C1B18] dark:text-[#B8B3A6]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-1 flex justify-end">
              <button
                type="submit"
                className="min-h-[40px] px-5 py-2 rounded-xl bg-[#059669] hover:bg-[#047857] text-[#F6F2E9] font-bold text-xs shadow-sm active:scale-95 transition"
              >
                حفظ وبدء الختمة
              </button>
            </div>
          </form>
        ) : (
          <div className="flex justify-between items-center">
            <h4 className="font-bold text-sm sm:text-base text-[#0F2E26] dark:text-[#F6F2E9] font-surah-title">
              جميع الختمات المسجلة ({toArabicDigits(khatmahs.length)})
            </h4>
            <button
              type="button"
              onClick={() => setShowNewForm(true)}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#059669] hover:bg-[#047857] border border-[#C59B27]/55 text-[#F6F2E9] text-xs font-bold flex items-center gap-1.5 active:scale-95 transition"
            >
              <Plus className="w-4 h-4 text-[#C59B27]" />
              <span>إضافة ختمة جديدة</span>
            </button>
          </div>
        )}

        {/* قائمة الختمات */}
        <div className="space-y-3">
          {khatmahs.map((k) => {
            const isSelected = k.id === activeId;
            const pct = Math.min(100, Math.round((k.currentPage / 604) * 100));
            const isConfirmingDelete = pendingDeleteId === k.id;

            return (
              <div
                key={k.id}
                onClick={() => handleSelectActive(k.id)}
                className={`p-4 rounded-2xl border-2 transition cursor-pointer flex flex-wrap items-center justify-between gap-3 ${
                  isSelected
                    ? 'bg-white dark:bg-[#0F2E26] border-[#059669] dark:border-[#D4AF47] shadow-sm'
                    : 'bg-[#FAF7F0] dark:bg-[#0F2E26]/60 border-[#D8D1C0] dark:border-[#243B34] hover:border-[#059669]/45'
                }`}
              >
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-sm sm:text-base text-[#0F2E26] dark:text-[#F6F2E9] truncate">
                      {k.title}
                    </span>
                    {isSelected && (
                      <span className="text-[10px] bg-[#059669] text-[#F6F2E9] px-2 py-0.5 rounded-md font-bold">
                        النشطة
                      </span>
                    )}
                    {k.isCompleted && (
                      <span className="text-[10px] bg-[#059669]/20 text-[#059669] dark:text-[#D4AF47] px-2 py-0.5 rounded-md font-bold flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        تمت الختمة
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#545149] dark:text-[#B8B3A6]">
                    <span>
                      الصفحة:{' '}
                      <strong className="text-[#0F2E26] dark:text-[#F6F2E9]">
                        {toArabicDigits(k.currentPage)}
                      </strong>{' '}
                      من ٦٠٤
                    </span>
                    <span>•</span>
                    <span>الهدف: {toArabicDigits(k.targetDays)} يوماً</span>
                    <span>•</span>
                    <span className="text-[#059669] dark:text-[#D4AF47] font-mono font-bold">
                      {toArabicDigits(pct)}٪
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => {
                      onNavigateToPage(k.currentPage);
                      onClose();
                    }}
                    className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-[#F6F2E9] text-xs font-bold transition"
                  >
                    فتح المصحف
                  </button>

                  {khatmahs.length > 1 && (
                    <>
                      {isConfirmingDelete ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleConfirmDelete(k.id)}
                            className="min-h-[36px] px-2.5 py-1 rounded-xl bg-[#A82A2A] text-white text-xs font-bold"
                          >
                            تأكيد الحذف
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDeleteId(null)}
                            className="min-h-[36px] px-2 py-1 rounded-xl bg-[#F6F2E9] dark:bg-[#0C1815] text-xs font-bold"
                          >
                            تراجع
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setPendingDeleteId(k.id)}
                          className="p-2 rounded-xl text-[#A82A2A] dark:text-rose-300 hover:bg-[#A82A2A]/15 transition"
                          title="حذف الختمة"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {/* تذييل الصفحة */}
      <footer className="mt-auto border-t border-[#D8D1C0] dark:border-[#243B34] bg-[#FAF7F0] dark:bg-[#10201C] px-4 py-3">
        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs text-[#545149] dark:text-[#B8B3A6]">
          <span>دعاء ختم القرآن الكريم متاح في قائمة الإجراءات عند بلوغ صفحة ٦٠٤</span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] px-5 py-1.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-[#F6F2E9] font-bold transition"
          >
            العودة للرئيسية
          </button>
        </div>
      </footer>
    </div>
  );
};
