import React, { useState, useEffect } from 'react';
import {
  X,
  Bookmark as BookmarkIcon,
  BookOpen,
  Headphones,
  Heart,
  Award,
  Download,
  Trash2,
  Clock,
  ArrowLeft,
  UserCheck,
  CheckCircle2,
  Volume2,
  Mic,
  Play,
  Plus,
  Check,
  Search
} from 'lucide-react';
import { UserSpaceRepository, UserSpaceData, FAVORITE_RECITERS_EVENT } from '../repositories/userSpaceRepository';
import { RECITERS } from '../data/reciters';
import { toArabicDigits } from '../utils/arabicNumbers';
import { normalizeArabic } from '../utils/arabicSearch';
import { Reciter } from '../types/quran';

interface UserSpaceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateToPage: (page: number) => void;
  selectedReciter?: Reciter;
  onSelectReciter?: (reciter: Reciter, startPlayback?: boolean) => void;
  onOpenRecitersModal?: () => void;
  onOpenKhatmahModal?: () => void;
  onOpenHadithModal?: () => void;
  onOpenDownloadsModal?: () => void;
  onOpenMemorizationModal?: () => void;
  onBookmarksChanged?: () => void;
}

type TabType = 'overview' | 'reciters' | 'bookmarks' | 'history' | 'khatmah' | 'favorites' | 'downloads';

export const UserSpaceModal: React.FC<UserSpaceModalProps> = ({
  isOpen,
  onClose,
  onNavigateToPage,
  selectedReciter,
  onSelectReciter,
  onOpenRecitersModal,
  onOpenKhatmahModal,
  onOpenHadithModal,
  onOpenDownloadsModal,
  onBookmarksChanged
}) => {
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [data, setData] = useState<UserSpaceData>(UserSpaceRepository.getOverview());
  const [showClearHistoryConfirm, setShowClearHistoryConfirm] = useState<boolean>(false);
  const [reciterActionNotice, setReciterActionNotice] = useState<string | null>(null);
  const [reciterSearch, setReciterSearch] = useState<string>('');

  // تحديث البيانات عند فتح النافذة أو تغير القراء المفضلين
  useEffect(() => {
    if (isOpen) {
      setData(UserSpaceRepository.getOverview());
      setShowClearHistoryConfirm(false);
    }

    const handleSync = () => {
      setData(UserSpaceRepository.getOverview());
    };

    window.addEventListener(FAVORITE_RECITERS_EVENT, handleSync);
    window.addEventListener('rwr-bookmarks-changed', handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener(FAVORITE_RECITERS_EVENT, handleSync);
      window.removeEventListener('rwr-bookmarks-changed', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const showTemporaryNotice = (msg: string) => {
    setReciterActionNotice(msg);
    window.setTimeout(() => {
      setReciterActionNotice((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const handleToggleFavoriteReciter = (e: React.MouseEvent, reciter: Reciter) => {
    e.stopPropagation();
    const updatedIds = UserSpaceRepository.toggleFavoriteReciter(reciter.id);
    setData(UserSpaceRepository.getOverview());
    const isNowFav = updatedIds.includes(reciter.id);
    showTemporaryNotice(
      isNowFav
        ? `تم حفظ "${reciter.name}" في قائمة قرائك المفضلين`
        : `تمت إزالة "${reciter.name}" من القراء المفضلين`
    );
  };

  const handleActivateReciter = (reciter: Reciter, startPlayback = false) => {
    onSelectReciter?.(reciter, startPlayback);
    if (startPlayback) {
      onNavigateToPage(data.lastPage);
      onClose();
    } else {
      showTemporaryNotice(`تم اعتماد "${reciter.name}" قارئاً للتلاوة`);
    }
  };

  const handleJumpToPage = (pageNumber: number) => {
    onNavigateToPage(pageNumber);
    onClose();
  };

  const handleRemoveBookmark = (e: React.MouseEvent, pageNumber: number) => {
    e.stopPropagation();
    UserSpaceRepository.deleteBookmark(pageNumber);
    setData(UserSpaceRepository.getOverview());
    window.dispatchEvent(new CustomEvent('rwr-bookmarks-changed'));
    onBookmarksChanged?.();
  };

  const handleClearHistory = () => {
    UserSpaceRepository.clearHistory();
    setData(UserSpaceRepository.getOverview());
    setShowClearHistoryConfirm(false);
  };

  const handleRemoveHistoryItem = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    UserSpaceRepository.removeHistoryItem(id);
    setData(UserSpaceRepository.getOverview());
  };

  const handleRemoveFavorite = (e: React.MouseEvent, hadithId: string) => {
    e.stopPropagation();
    UserSpaceRepository.toggleFavorite(hadithId);
    setData(UserSpaceRepository.getOverview());
  };

  const formatTimestamp = (ts: number): string => {
    try {
      const date = new Date(ts);
      return date.toLocaleDateString('ar-SA', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return '';
    }
  };

  const nonFavoriteReciters = RECITERS.filter(
    (r) => !data.favoriteReciterIds.includes(r.id)
  );
  const normalizedReciterQuery = normalizeArabic(reciterSearch).toLowerCase();
  const filteredNonFavoriteReciters = normalizedReciterQuery
    ? nonFavoriteReciters.filter(
        (r) =>
          normalizeArabic(r.name).toLowerCase().includes(normalizedReciterQuery) ||
          normalizeArabic(r.subname || '').toLowerCase().includes(normalizedReciterQuery) ||
          Boolean(r.moshafType && normalizeArabic(r.moshafType).toLowerCase().includes(normalizedReciterQuery))
      )
    : nonFavoriteReciters;

  return (
    <div
      data-safe-area-managed="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 pt-[max(0.75rem,var(--rwr-safe-top,0px))] pb-[max(0.75rem,var(--rwr-safe-bottom,0px))] pl-[max(0.75rem,var(--rwr-safe-left,0px))] pr-[max(0.75rem,var(--rwr-safe-right,0px))] bg-black/60 backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="user-space-title"
    >
      <div
        className="w-full max-w-4xl max-h-[calc(100dvh-var(--rwr-safe-top,0px)-var(--rwr-safe-bottom,0px)-1.5rem)] flex flex-col rounded-2xl shadow-2xl overflow-hidden border border-[#C59B27]/55"
        style={{ backgroundColor: '#F6F2E9', color: '#1C1B18' }}
      >
        {/* ترويسة مساحة المستخدم */}
        <div
          className="px-6 py-5 border-b border-[#D8D1C0] text-white flex items-center justify-between"
          style={{ backgroundColor: '#0F2E26' }}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#059669]/40 border border-[#C59B27]/55 flex items-center justify-center text-[#C59B27]">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 id="user-space-title" className="text-xl font-bold text-[#F6F2E9] tracking-wide">
                مساحتي — مساحة المستخدم الموحدة
              </h2>
              <p className="text-xs text-[#B8B3A6] mt-0.5">
                القراء المفضلون • حفظ القراءة • العلامات • الختمات • سجل الاستماع
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-[#B8B3A6] hover:text-white hover:bg-white/10 transition-colors rwr-focus"
            aria-label="إغلاق مساحة المستخدم"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* شريط التبويبات الموحد */}
        <div className="px-4 sm:px-6 py-2.5 border-b border-[#D8D1C0] bg-[#FAF7F0] flex items-center gap-2 overflow-x-auto scrollbar-none">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
              activeTab === 'overview'
                ? 'bg-[#0F2E26] text-[#F6F2E9] shadow-sm'
                : 'bg-white/60 text-[#545149] hover:bg-white'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            نظرة عامة
          </button>

          <button
            onClick={() => setActiveTab('reciters')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
              activeTab === 'reciters'
                ? 'bg-[#0F2E26] text-[#F6F2E9] shadow-sm'
                : 'bg-white/60 text-[#545149] hover:bg-white'
            }`}
          >
            <Mic className="w-3.5 h-3.5" />
            القراء المفضلون ({toArabicDigits(data.favoriteReciters.length)})
          </button>

          <button
            onClick={() => setActiveTab('bookmarks')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
              activeTab === 'bookmarks'
                ? 'bg-[#0F2E26] text-[#F6F2E9] shadow-sm'
                : 'bg-white/60 text-[#545149] hover:bg-white'
            }`}
          >
            <BookmarkIcon className="w-3.5 h-3.5" />
            العلامات ({toArabicDigits(data.bookmarks.length)})
          </button>

          <button
            onClick={() => setActiveTab('history')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
              activeTab === 'history'
                ? 'bg-[#0F2E26] text-[#F6F2E9] shadow-sm'
                : 'bg-white/60 text-[#545149] hover:bg-white'
            }`}
          >
            <Headphones className="w-3.5 h-3.5" />
            سجل الاستماع ({toArabicDigits(data.listeningHistory.length)})
          </button>

          <button
            onClick={() => setActiveTab('khatmah')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
              activeTab === 'khatmah'
                ? 'bg-[#0F2E26] text-[#F6F2E9] shadow-sm'
                : 'bg-white/60 text-[#545149] hover:bg-white'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            الختمات ({toArabicDigits(data.khatmahs.length)})
          </button>

          <button
            onClick={() => setActiveTab('favorites')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
              activeTab === 'favorites'
                ? 'bg-[#0F2E26] text-[#F6F2E9] shadow-sm'
                : 'bg-white/60 text-[#545149] hover:bg-white'
            }`}
          >
            <Heart className="w-3.5 h-3.5" />
            المفضلة ({toArabicDigits(data.favoriteHadiths.length + data.favoriteReciters.length)})
          </button>

          <button
            onClick={() => setActiveTab('downloads')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
              activeTab === 'downloads'
                ? 'bg-[#0F2E26] text-[#F6F2E9] shadow-sm'
                : 'bg-white/60 text-[#545149] hover:bg-white'
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            التنزيلات
          </button>
        </div>

        {/* إشعار التفاعل السريع */}
        {reciterActionNotice && (
          <div className="mx-4 sm:mx-6 mt-3 px-4 py-2 rounded-xl bg-[#059669] text-[#F6F2E9] text-xs font-semibold flex items-center justify-between shadow-sm animate-fade-in">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#C59B27] shrink-0" />
              {reciterActionNotice}
            </span>
          </div>
        )}

        {/* محتوى التبويبات */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {/* تبويب النظرة العامة */}
          {activeTab === 'overview' && (
            <div className="space-y-5">
              {/* بطاقة متابعة القراءة السريعة */}
              <div className="rounded-xl border border-[#D8D1C0] bg-white/90 p-5 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="space-y-1 text-center sm:text-right">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#059669]/10 text-[#059669] text-xs font-semibold">
                    <BookOpen className="w-3.5 h-3.5" />
                    آخر موضع قراءة محفوظ
                  </div>
                  <h3 className="text-xl font-bold text-[#0F2E26]">
                    الصفحة {toArabicDigits(data.lastPage)} من المصحف الشريف
                  </h3>
                  <p className="text-xs text-[#545149]">
                    {selectedReciter ? (
                      <span>القارئ النشط حالياً: <strong className="text-[#0F2E26]">{selectedReciter.name}</strong></span>
                    ) : (
                      <span>المفتاح المعتمد: <code className="bg-[#FAF7F0] px-1.5 py-0.5 rounded text-[11px]">ruh_wa_rihan_last_page_v3</code></span>
                    )}
                  </p>
                </div>

                <button
                  onClick={() => handleJumpToPage(data.lastPage)}
                  className="px-5 py-2.5 rounded-xl bg-[#059669] text-[#F6F2E9] hover:bg-[#047857] font-semibold text-sm transition-all flex items-center gap-2 shadow-sm rwr-focus"
                >
                  <span>متابعة التلاوة الآن</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
              </div>

              {/* شبكة الإحصائيات السريعة */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div
                  onClick={() => setActiveTab('reciters')}
                  className="p-4 rounded-xl border border-[#C59B27]/55 bg-white/90 hover:bg-white cursor-pointer transition-all shadow-sm text-center"
                >
                  <Mic className="w-5 h-5 mx-auto text-[#059669] mb-1" />
                  <span className="text-2xl font-bold text-[#0F2E26]">{toArabicDigits(data.favoriteReciters.length)}</span>
                  <p className="text-xs text-[#545149] mt-0.5 font-medium">قراء مفضلون</p>
                </div>

                <div
                  onClick={() => setActiveTab('bookmarks')}
                  className="p-4 rounded-xl border border-[#D8D1C0] bg-white/80 hover:bg-white cursor-pointer transition-all shadow-sm text-center"
                >
                  <BookmarkIcon className="w-5 h-5 mx-auto text-[#059669] mb-1" />
                  <span className="text-2xl font-bold text-[#0F2E26]">{toArabicDigits(data.bookmarks.length)}</span>
                  <p className="text-xs text-[#545149] mt-0.5 font-medium">علامات محفوظة</p>
                </div>

                <div
                  onClick={() => setActiveTab('history')}
                  className="p-4 rounded-xl border border-[#D8D1C0] bg-white/80 hover:bg-white cursor-pointer transition-all shadow-sm text-center"
                >
                  <Headphones className="w-5 h-5 mx-auto text-[#059669] mb-1" />
                  <span className="text-2xl font-bold text-[#0F2E26]">{toArabicDigits(data.listeningHistory.length)}</span>
                  <p className="text-xs text-[#545149] mt-0.5 font-medium">تسجيلات استماع</p>
                </div>

                <div
                  onClick={() => setActiveTab('khatmah')}
                  className="p-4 rounded-xl border border-[#D8D1C0] bg-white/80 hover:bg-white cursor-pointer transition-all shadow-sm text-center"
                >
                  <Award className="w-5 h-5 mx-auto text-[#059669] mb-1" />
                  <span className="text-2xl font-bold text-[#0F2E26]">{toArabicDigits(data.khatmahs.length)}</span>
                  <p className="text-xs text-[#545149] mt-0.5 font-medium">ختمات جارية</p>
                </div>

                <div
                  onClick={() => setActiveTab('favorites')}
                  className="p-4 rounded-xl border border-[#D8D1C0] bg-white/80 hover:bg-white cursor-pointer transition-all shadow-sm text-center col-span-2 sm:col-span-1"
                >
                  <Heart className="w-5 h-5 mx-auto text-[#059669] mb-1" />
                  <span className="text-2xl font-bold text-[#0F2E26]">{toArabicDigits(data.favoriteHadiths.length)}</span>
                  <p className="text-xs text-[#545149] mt-0.5 font-medium">أحاديث مفضلة</p>
                </div>
              </div>

              {/* قسم القراء المفضلين للوصول المباشر دون بحث */}
              <div className="rounded-xl border border-[#C59B27]/55 bg-white/85 p-4 space-y-3 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold text-[#0F2E26] flex items-center gap-2">
                      <Mic className="w-4 h-4 text-[#059669]" />
                      قرائي المفضلون — وصول مباشر دون بحث
                    </h4>
                    <p className="text-[11px] text-[#545149] mt-0.5">
                      اختر قارئك المفضل بضغطة واحدة لبدء التلاوة فوراً
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveTab('reciters')}
                    className="text-xs text-[#059669] hover:underline font-semibold flex items-center gap-1"
                  >
                    <span>إدارة القراء المفضلين ({toArabicDigits(data.favoriteReciters.length)})</span>
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                </div>

                {data.favoriteReciters.length === 0 ? (
                  <div className="p-4 rounded-xl bg-[#FAF7F0]/60 border border-[#D8D1C0] space-y-3">
                    <p className="text-xs text-[#0F2E26] font-semibold">
                      لم تقم بحفظ قراء في مفضلتك بعد. اختر من القراء الأكثر استماعاً لإضافتهم فوراً إلى مساحتك:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {RECITERS.slice(0, 6).map((reciter) => (
                        <button
                          key={reciter.id}
                          onClick={(e) => handleToggleFavoriteReciter(e, reciter)}
                          className="px-3 py-1.5 rounded-lg bg-white hover:bg-[#059669] text-[#0F2E26] hover:text-[#F6F2E9] border border-[#D8D1C0] text-xs font-semibold transition-all flex items-center gap-1.5 shadow-xs"
                        >
                          <Plus className="w-3.5 h-3.5 text-[#C59B27]" />
                          <span>{reciter.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {data.favoriteReciters.map((reciter) => {
                      const isCurrent = selectedReciter?.id === reciter.id;
                      return (
                        <div
                          key={reciter.id}
                          className={`p-3 rounded-xl border transition-all flex items-center justify-between gap-2 ${
                            isCurrent
                              ? 'border-[#059669] bg-[#059669]/5 shadow-xs'
                              : 'border-[#D8D1C0] bg-white hover:border-[#059669]/45'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <p className="text-xs font-bold text-[#0F2E26] truncate">
                                {reciter.name}
                              </p>
                              {isCurrent && (
                                <span className="px-1.5 py-0.5 rounded bg-[#059669] text-[#F6F2E9] text-[10px] font-bold shrink-0">
                                  النشط
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-[#545149] truncate mt-0.5">
                              {reciter.moshafType || reciter.subname}
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {!isCurrent && (
                              <button
                                onClick={() => handleActivateReciter(reciter, false)}
                                className="px-2.5 py-1.5 rounded-lg border border-[#D8D1C0] text-[#059669] hover:bg-[#059669]/10 text-[11px] font-semibold transition-colors"
                                title="اعتماد كقارئ حالي"
                              >
                                اعتماد
                              </button>
                            )}
                            <button
                              onClick={() => handleActivateReciter(reciter, true)}
                              className="px-2.5 py-1.5 rounded-lg bg-[#059669] text-[#F6F2E9] hover:bg-[#047857] text-[11px] font-semibold flex items-center gap-1 transition-colors shadow-xs"
                              title="بدء الاستماع الآن"
                            >
                              <Play className="w-3 h-3 fill-current" />
                              <span>تلاوة</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* أحدث علامات المصحف */}
              <div className="rounded-xl border border-[#D8D1C0] bg-white/70 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-[#0F2E26] flex items-center gap-2">
                    <BookmarkIcon className="w-4 h-4 text-[#059669]" />
                    أحدث العلامات المرجعية
                  </h4>
                  <button
                    onClick={() => setActiveTab('bookmarks')}
                    className="text-xs text-[#059669] hover:underline font-semibold"
                  >
                    عرض الكل ({toArabicDigits(data.bookmarks.length)})
                  </button>
                </div>

                {data.bookmarks.length === 0 ? (
                  <p className="text-xs text-[#545149] text-center py-4 italic">
                    لم تحفظ أي علامات بعد. يمكنك وضع علامة على أي صفحة أثناء قراءة المصحف.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {data.bookmarks.slice(0, 4).map((b) => (
                      <div
                        key={b.pageNumber}
                        onClick={() => handleJumpToPage(b.pageNumber)}
                        className="p-3 rounded-lg border border-[#D8D1C0] bg-white hover:border-[#059669] cursor-pointer transition-all flex items-center justify-between"
                      >
                        <div>
                          <p className="text-xs font-bold text-[#0F2E26]">
                            صفحة {toArabicDigits(b.pageNumber)} — {b.surahName}
                          </p>
                          <p className="text-[11px] text-[#545149]">الجزء {toArabicDigits(b.juzNumber)}</p>
                        </div>
                        <ArrowLeft className="w-4 h-4 text-[#059669]" />
                      </div>
                    ))}
                  </div>
                    )}
                  </>
                )}
              </div>
            </div>
          )}

          {/* تبويب القراء المفضلين */}
          {activeTab === 'reciters' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#D8D1C0]">
                <div>
                  <h3 className="text-base font-bold text-[#0F2E26] flex items-center gap-2">
                    <Mic className="w-4 h-4 text-[#059669]" />
                    قائمة القراء المفضلين للوصول المباشر
                  </h3>
                  <p className="text-xs text-[#545149] mt-0.5">
                    المفتاح: <code className="bg-[#FAF7F0] px-1 rounded text-[11px]">rwr_favorite_reciters_v1</code> • احفظ قراءك المفضلين هنا لاختيارهم وتشغيل تلاواتهم بضغطة واحدة دون بحث
                  </p>
                </div>

                {onOpenRecitersModal && (
                  <button
                    onClick={() => {
                      onClose();
                      onOpenRecitersModal();
                    }}
                    className="px-3.5 py-2 rounded-xl bg-[#0F2E26] text-[#F6F2E9] hover:bg-[#059669] text-xs font-semibold transition-colors flex items-center gap-1.5 self-start sm:self-auto shrink-0"
                  >
                    <Headphones className="w-3.5 h-3.5 text-[#C59B27]" />
                    <span>مكتبة القراء الكاملة</span>
                  </button>
                )}
              </div>

              {/* قائمة القراء المحفوظين في المفضلة */}
              {data.favoriteReciters.length === 0 ? (
                <div className="text-center py-8 px-4 bg-white/70 rounded-xl border border-dashed border-[#C59B27]/55 space-y-2">
                  <Mic className="w-10 h-10 mx-auto text-[#059669] opacity-60" />
                  <p className="text-sm font-bold text-[#0F2E26]">
                    قائمة قرائك المفضلين فارغة حالياً
                  </p>
                  <p className="text-xs text-[#545149] max-w-md mx-auto">
                    اختر قراءك المفضلين من القائمة بالأسفل لحفظهم في «مساحتي» والوصول إليهم مباشرة في أي وقت دون الحاجة للبحث.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-[#059669] uppercase tracking-wider">
                      قراؤك المحفوظون ({toArabicDigits(data.favoriteReciters.length)})
                    </h4>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {data.favoriteReciters.map((reciter) => {
                      const isCurrent = selectedReciter?.id === reciter.id;
                      return (
                        <div
                          key={reciter.id}
                          className={`p-4 rounded-xl border transition-all flex flex-col justify-between gap-3 shadow-sm ${
                            isCurrent
                              ? 'border-[#059669] bg-white ring-1 ring-[#059669]/30'
                              : 'border-[#D8D1C0] bg-white hover:border-[#059669]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-start gap-3 min-w-0">
                              <div className="w-10 h-10 rounded-xl bg-[#059669]/10 border border-[#C59B27]/55 text-[#059669] flex items-center justify-center shrink-0 mt-0.5">
                                <Mic className="w-5 h-5" />
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h5 className="text-sm font-bold text-[#0F2E26]">
                                    {reciter.name}
                                  </h5>
                                  {isCurrent && (
                                    <span className="px-2 py-0.5 rounded-md bg-[#059669] text-[#F6F2E9] text-[10px] font-bold">
                                      القارئ الحالي
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs text-[#545149] mt-0.5 line-clamp-1">
                                  {reciter.subname}
                                </p>
                                {reciter.moshafType && (
                                  <span className="inline-block mt-1.5 text-[11px] bg-[#FAF7F0] text-[#0F2E26] px-2 py-0.5 rounded-md font-medium">
                                    {reciter.moshafType}
                                  </span>
                                )}
                              </div>
                            </div>

                            <button
                              onClick={(e) => handleToggleFavoriteReciter(e, reciter)}
                              className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors shrink-0"
                              title="إزالة من القراء المفضلين"
                              aria-label={`إزالة ${reciter.name} من المفضلة`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="flex items-center gap-2 pt-2 border-t border-[#EDE6D0]">
                            <button
                              onClick={() => handleActivateReciter(reciter, true)}
                              className="flex-1 py-2 px-3 rounded-lg bg-[#059669] text-[#F6F2E9] hover:bg-[#047857] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors shadow-xs"
                            >
                              <Play className="w-3.5 h-3.5 fill-current" />
                              <span>تشغيل التلاوة الآن</span>
                            </button>

                            <button
                              onClick={() => handleActivateReciter(reciter, false)}
                              disabled={isCurrent}
                              className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition-colors ${
                                isCurrent
                                  ? 'bg-[#FAF7F0] text-[#545149] cursor-default'
                                  : 'border border-[#059669]/45 text-[#059669] hover:bg-[#059669]/10'
                              }`}
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>{isCurrent ? 'معتمد حالياً' : 'اعتماد القارئ'}</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* قسم إضافة قراء آخرين إلى المفضلة مباشرة من داخل مساحتي */}
              <div className="rounded-xl border border-[#D8D1C0] bg-white/80 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-[#0F2E26]">
                      إضافة سريعة لقراء آخرين إلى مفضلتك
                    </h4>
                    <p className="text-xs text-[#545149]">
                      اضغط على «حفظ في المفضلة» بجوار أي قارئ لإضافته فوراً إلى قسم مساحتي
                    </p>
                  </div>
                </div>

                {nonFavoriteReciters.length === 0 ? (
                  <p className="text-xs text-[#059669] font-semibold text-center py-3">
                    تم حفظ جميع القراء المتاحين في قائمتك المفضلة.
                  </p>
                ) : (
                  <>
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 text-[#059669] pointer-events-none" />
                      <input
                        type="text"
                        value={reciterSearch}
                        onChange={(e) => setReciterSearch(e.target.value)}
                        placeholder="ابحث عن قارئ..."
                        aria-label="بحث عن قارئ"
                        className="w-full h-9 pr-8 pl-8 rounded-xl border border-[#D8D1C0] bg-white text-xs text-[#0F2E26] placeholder:text-[#7A7465] focus:outline-none focus:border-[#059669]"
                      />
                      {reciterSearch && (
                        <button
                          type="button"
                          onClick={() => setReciterSearch('')}
                          aria-label="مسح البحث"
                          className="w-6 h-6 rounded-md text-[#545149] flex items-center justify-center absolute left-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    {filteredNonFavoriteReciters.length === 0 ? (
                      <p className="text-xs text-[#545149] font-semibold text-center py-4">
                        لا يوجد قارئ مطابق للبحث.
                      </p>
                    ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto pr-1">
                    {filteredNonFavoriteReciters.map((reciter) => (
                      <div
                        key={reciter.id}
                        className="p-3 rounded-xl border border-[#D8D1C0] bg-white hover:border-[#059669]/45 transition-all flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#0F2E26] truncate">
                            {reciter.name}
                          </p>
                          <p className="text-[11px] text-[#545149] truncate">
                            {reciter.moshafType || reciter.subname}
                          </p>
                        </div>

                        <button
                          onClick={(e) => handleToggleFavoriteReciter(e, reciter)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#FAF7F0] hover:bg-[#059669] text-[#0F2E26] hover:text-[#F6F2E9] text-xs font-semibold transition-colors flex items-center gap-1 shrink-0"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>حفظ في المفضلة</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* تبويب العلامات المرجعية */}
          {activeTab === 'bookmarks' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-[#0F2E26]">علامات المصحف الشريف</h3>
                  <p className="text-xs text-[#545149]">
                    المفتاح: <code className="bg-[#FAF7F0] px-1 rounded text-[11px]">ruh_wa_rihan_page_bookmarks_v3</code>
                  </p>
                </div>
              </div>

              {data.bookmarks.length === 0 ? (
                <div className="text-center py-12 bg-white/60 rounded-xl border border-dashed border-[#D8D1C0]">
                  <BookmarkIcon className="w-10 h-10 mx-auto text-[#4F936C] mb-2 opacity-50" />
                  <p className="text-sm font-semibold text-[#0F2E26]">لا توجد فواصل أو علامات محفوظة</p>
                  <p className="text-xs text-[#545149] mt-1">اضغط على زر الفاصلة في شريط المصحف أثناء القراءة لحفظ الصفحة.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {data.bookmarks.map((b) => (
                    <div
                      key={b.pageNumber}
                      onClick={() => handleJumpToPage(b.pageNumber)}
                      className="p-4 rounded-xl border border-[#D8D1C0] bg-white hover:shadow-md hover:border-[#059669] cursor-pointer transition-all flex items-center justify-between group"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="w-7 h-7 rounded-lg bg-[#059669]/10 text-[#059669] flex items-center justify-center font-bold text-xs">
                            {toArabicDigits(b.pageNumber)}
                          </span>
                          <span className="text-sm font-bold text-[#0F2E26]">{b.surahName}</span>
                        </div>
                        <p className="text-xs text-[#545149]">
                          الجزء {toArabicDigits(b.juzNumber)} • {formatTimestamp(b.timestamp)}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={(e) => handleRemoveBookmark(e, b.pageNumber)}
                          className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 opacity-80 group-hover:opacity-100 transition-all"
                          title="حذف العلامة"
                          aria-label={`حذف علامة صفحة ${b.pageNumber}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                        <ArrowLeft className="w-4 h-4 text-[#059669]" />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* تبويب سجل الاستماع */}
          {activeTab === 'history' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-[#D8D1C0]">
                <div>
                  <h3 className="text-base font-bold text-[#0F2E26]">سجل الاستماع الصوتي</h3>
                  <p className="text-xs text-[#545149]">
                    المفتاح: <code className="bg-[#FAF7F0] px-1 rounded text-[11px]">rwr_listening_history_v1</code> (آخر {toArabicDigits(20)} تسجيل مرتبة بالأحدث)
                  </p>
                </div>

                {data.listeningHistory.length > 0 && (
                  <div>
                    {!showClearHistoryConfirm ? (
                      <button
                        onClick={() => setShowClearHistoryConfirm(true)}
                        className="px-3 py-1.5 rounded-lg border border-rose-300 text-rose-700 hover:bg-rose-50 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        مسح سجل الاستماع
                      </button>
                    ) : (
                      <div className="flex items-center gap-2 bg-rose-50 p-1.5 rounded-lg border border-rose-200">
                        <span className="text-xs text-rose-800 font-semibold">تأكيد مسح السجل؟</span>
                        <button
                          onClick={handleClearHistory}
                          className="px-2.5 py-1 rounded bg-rose-600 text-white text-xs font-bold hover:bg-rose-700"
                        >
                          نعم، امسح
                        </button>
                        <button
                          onClick={() => setShowClearHistoryConfirm(false)}
                          className="px-2 py-1 rounded bg-slate-200 text-slate-800 text-xs hover:bg-slate-300"
                        >
                          إلغاء
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {data.listeningHistory.length === 0 ? (
                <div className="text-center py-12 bg-white/60 rounded-xl border border-dashed border-[#D8D1C0]">
                  <Headphones className="w-10 h-10 mx-auto text-[#4F936C] mb-2 opacity-50" />
                  <p className="text-sm font-semibold text-[#0F2E26]">سجل الاستماع فارغ حالياً</p>
                  <p className="text-xs text-[#545149] mt-1">عند تشغيل التلاوات القرآنية، سيتم تدوين آخر 20 تلاوة هنا تلقائياً.</p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {data.listeningHistory.map((item) => (
                    <div
                      key={item.id}
                      className="p-3.5 rounded-xl border border-[#D8D1C0] bg-white hover:border-[#059669] transition-all flex items-center justify-between gap-3 shadow-sm"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-[#059669]/10 text-[#059669] flex items-center justify-center shrink-0">
                          <Volume2 className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-[#0F2E26]">{item.surahName}</span>
                            {item.ayahRange && (
                              <span className="text-xs bg-[#FAF7F0] text-[#0F2E26] px-2 py-0.5 rounded-full font-semibold">
                                {item.ayahRange}
                              </span>
                            )}
                            {item.pageNumber && (
                              <span className="text-xs bg-[#059669]/10 text-[#059669] px-2 py-0.5 rounded-full font-semibold">
                                صفحة {toArabicDigits(item.pageNumber)}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#545149] mt-0.5 flex items-center gap-2">
                            <span>القارئ: {item.reciterName}</span>
                            <span>•</span>
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {formatTimestamp(item.timestamp)}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {item.pageNumber && (
                          <button
                            onClick={() => handleJumpToPage(item.pageNumber!)}
                            className="px-2.5 py-1.5 rounded-lg bg-[#059669] text-[#F6F2E9] hover:bg-[#047857] text-xs font-semibold flex items-center gap-1 transition-colors"
                          >
                            <span>فتح الصفحة</span>
                            <ArrowLeft className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          onClick={(e) => handleRemoveHistoryItem(e, item.id)}
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors"
                          title="حذف من السجل"
                          aria-label="حذف هذا العنصر"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* تبويب الختمات */}
          {activeTab === 'khatmah' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-[#D8D1C0]">
                <div>
                  <h3 className="text-base font-bold text-[#0F2E26]">ختمات القرآن الكريم</h3>
                  <p className="text-xs text-[#545149]">
                    المفاتيح: <code className="bg-[#FAF7F0] px-1 rounded text-[11px]">rwr_khatmahs_v1</code> و <code className="bg-[#FAF7F0] px-1 rounded text-[11px]">rwr_active_khatmah_id_v1</code>
                  </p>
                </div>
                {onOpenKhatmahModal && (
                  <button
                    onClick={() => {
                      onClose();
                      onOpenKhatmahModal();
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#059669] text-[#F6F2E9] hover:bg-[#047857] text-xs font-semibold transition-colors flex items-center gap-1"
                  >
                    <span>إدارة الختمات بالتفصيل</span>
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="space-y-3">
                {data.khatmahs.map((k) => {
                  const percent = Math.min(100, Math.round((k.currentPage / k.totalPages) * 100));
                  return (
                    <div
                      key={k.id}
                      className="p-4 rounded-xl border border-[#D8D1C0] bg-white space-y-3 shadow-sm"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="text-sm font-bold text-[#0F2E26] flex items-center gap-2">
                            <Award className="w-4 h-4 text-[#059669]" />
                            {k.title}
                          </h4>
                          <p className="text-xs text-[#545149] mt-0.5">
                            المستهدف: {toArabicDigits(k.targetDays)} يوماً • الورد اليومي: {toArabicDigits(k.dailyTargetPages)} صفحة
                          </p>
                        </div>
                        <span className="text-xs font-bold text-[#059669] bg-[#059669]/10 px-2.5 py-1 rounded-full">
                          {toArabicDigits(percent)}%
                        </span>
                      </div>

                      {/* شريط التقدم */}
                      <div className="w-full bg-[#FAF7F0] h-2.5 rounded-full overflow-hidden">
                        <div
                          className="bg-[#059669] h-full transition-all duration-500 rounded-full"
                          style={{ width: `${percent}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between text-xs text-[#545149]">
                        <span>الصفحة الحالية: {toArabicDigits(k.currentPage)} من {toArabicDigits(k.totalPages)}</span>
                        <button
                          onClick={() => handleJumpToPage(k.currentPage)}
                          className="text-[#059669] font-semibold hover:underline flex items-center gap-1"
                        >
                          <span>متابعة القراءة</span>
                          <ArrowLeft className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* تبويب المفضلة (القراء والأحاديث) */}
          {activeTab === 'favorites' && (
            <div className="space-y-5">
              {/* بطاقة القراء المفضلين داخل تبويب المفضلة */}
              <div className="rounded-xl border border-[#C59B27]/55 bg-white p-4 space-y-3 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-[#0F2E26] flex items-center gap-2">
                      <Mic className="w-4 h-4 text-[#059669]" />
                      القراء المفضلون ({toArabicDigits(data.favoriteReciters.length)})
                    </h3>
                    <p className="text-xs text-[#545149]">
                      وصول مباشر لقرائك المفضلين دون الحاجة للبحث
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveTab('reciters')}
                    className="px-3 py-1.5 rounded-lg bg-[#059669] text-[#F6F2E9] hover:bg-[#047857] text-xs font-semibold transition-colors flex items-center gap-1"
                  >
                    <span>إدارة وإضافة القراء</span>
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                </div>

                {data.favoriteReciters.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {data.favoriteReciters.map((reciter) => (
                      <button
                        key={reciter.id}
                        onClick={() => handleActivateReciter(reciter, true)}
                        className="px-3 py-1.5 rounded-lg bg-[#FAF7F0]/70 hover:bg-[#059669] text-[#0F2E26] hover:text-[#F6F2E9] border border-[#D8D1C0] text-xs font-semibold transition-all flex items-center gap-1.5"
                      >
                        <Play className="w-3 h-3 fill-current" />
                        <span>{reciter.name}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pb-2 border-b border-[#D8D1C0]">
                <div>
                  <h3 className="text-base font-bold text-[#0F2E26]">الأحاديث النبوية المفضلة</h3>
                  <p className="text-xs text-[#545149]">
                    المفتاح: <code className="bg-[#FAF7F0] px-1 rounded text-[11px]">rwr_favorite_hadiths_v1</code>
                  </p>
                </div>
                {onOpenHadithModal && (
                  <button
                    onClick={() => {
                      onClose();
                      onOpenHadithModal();
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#059669] text-[#F6F2E9] hover:bg-[#047857] text-xs font-semibold transition-colors flex items-center gap-1"
                  >
                    <span>فتح مكتبة الأحاديث</span>
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {data.favoriteHadiths.length === 0 ? (
                <div className="text-center py-12 bg-white/60 rounded-xl border border-dashed border-[#D8D1C0]">
                  <Heart className="w-10 h-10 mx-auto text-[#4F936C] mb-2 opacity-50" />
                  <p className="text-sm font-semibold text-[#0F2E26]">لا توجد أحاديث في المفضلة</p>
                  <p className="text-xs text-[#545149] mt-1">اضغط على رمز القلب بجوار أي حديث في نافذة الأحاديث لحفظه هنا.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {data.favoriteHadiths.map((h) => (
                    <div
                      key={h.id}
                      className="p-4 rounded-xl border border-[#D8D1C0] bg-white space-y-2 shadow-sm"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#059669] bg-[#059669]/10 px-2.5 py-0.5 rounded">
                          {h.bookNameAr}{typeof h.hadithNumber === 'number' ? ` • حديث رقم ${toArabicDigits(h.hadithNumber)}` : ` • ${h.chapter}`}
                        </span>
                        <button
                          onClick={(e) => handleRemoveFavorite(e, h.id)}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                          title="إزالة من المفضلة"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="text-sm font-serif leading-relaxed text-[#1C1B18]">
                        {h.matn}
                      </p>
                      <p className="text-xs text-[#545149] italic">
                        الراوي: {h.narrator} — حكم الحديث: {h.grading}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* تبويب التنزيلات وإدارة التخزين */}
          {activeTab === 'downloads' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-[#D8D1C0]">
                <div>
                  <h3 className="text-base font-bold text-[#0F2E26]">التنزيلات وإدارة التخزين دون اتصال</h3>
                  <p className="text-xs text-[#545149]">
                    المساحة التقديرية المشغولة حالياً: {data.downloadStorageSizeMB.toFixed(2)} ميجابايت
                  </p>
                </div>
                {onOpenDownloadsModal && (
                  <button
                    onClick={() => {
                      onClose();
                      onOpenDownloadsModal();
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#059669] text-[#F6F2E9] hover:bg-[#047857] text-xs font-semibold transition-colors flex items-center gap-1"
                  >
                    <span>فتح مدير التحميلات</span>
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="p-4 rounded-xl border border-[#D8D1C0] bg-white space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Download className="w-4 h-4 text-[#059669]" />
                    <span className="text-sm font-bold text-[#0F2E26]">العناصر المنزلة</span>
                  </div>
                  <span className="text-xs text-[#545149]">
                    {toArabicDigits(data.downloads.length)} عنصر
                  </span>
                </div>

                {data.downloads.length === 0 ? (
                  <p className="text-xs text-[#545149] italic py-2">
                    تصفح المصحف وقراءته يعملان دون اتصال بالإنترنت افتراضياً. التلاوات الصوتية يمكن تنزيلها لاحقاً.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {data.downloads.map(d => (
                      <div key={d.id} className="p-2.5 rounded-lg bg-[#FAF7F0]/50 text-xs flex items-center justify-between">
                        <span>{d.title}</span>
                        <span className="text-[#545149]">{d.sizeFormatted}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* تذييل مساحة المستخدم */}
        <div
          className="px-6 py-3.5 border-t border-[#D8D1C0] text-center flex items-center justify-between"
          style={{ backgroundColor: '#0F2E26', color: '#D8D1C0' }}
        >
          <span className="text-xs">
            رَوْحٌ وَرَيْحَانٌ — جميع بياناتك محفوظة محلياً في جهازك بأمان تام
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-[#059669] text-[#F6F2E9] hover:bg-[#047857] text-xs font-semibold transition-colors rwr-focus"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
