/**
 * نافذة البحث الإسلامي الموحد (UnifiedSearchModal)
 * توفر بحثاً مركزياً في: القرآن، التفسير الميسر، الحديث النبوي، غريب القرآن، الأذكار، والسيرة
 * مع تبديل النطاقات، والتحكم الصريح في المطابقة المرنة، وسجل البحث، والانتقال النمطي الصارم
 */

import React, { useState, useEffect, useRef, useTransition } from 'react';
import {
  Search,
  X,
  Clock,
  Trash2,
  CheckCircle2,
  SlidersHorizontal,
  BookOpen,
  Scroll,
  Layers,
  Heart,
  ExternalLink,
  Compass,
  AlertCircle
} from 'lucide-react';
import { SearchDomain, SearchNavigationPayload, UnifiedSearchResultItem } from '../types/searchNavigation';
import { searchUnifiedIslamicContent } from '../services/unifiedSearchService';
import {
  getSearchHistory,
  addSearchHistoryQuery,
  removeSearchHistoryEntry,
  clearSearchHistory,
  SearchHistoryEntry
} from '../repositories/searchHistoryRepository';

interface UnifiedSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateToResult: (payload: SearchNavigationPayload) => void;
}

export const UnifiedSearchModal: React.FC<UnifiedSearchModalProps> = ({
  isOpen,
  onClose,
  onNavigateToResult
}) => {
  const [query, setQuery] = useState('');
  const [selectedDomain, setSelectedDomain] = useState<SearchDomain | 'all'>('all');
  const [allowFlexible, setAllowFlexible] = useState(false);
  const [results, setResults] = useState<UnifiedSearchResultItem[]>([]);
  const [history, setHistory] = useState<SearchHistoryEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [executionTime, setExecutionTime] = useState<number | null>(null);
  const [confirmClearHistory, setConfirmClearHistory] = useState(false);
  const [isPending, startTransition] = useTransition();

  const inputRef = useRef<HTMLInputElement>(null);
  const debounceTimerRef = useRef<any>(null);

  useEffect(() => {
    if (isOpen) {
      setHistory(getSearchHistory());
      setConfirmClearHistory(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setIsLoading(false);
      setExecutionTime(null);
      return;
    }

    setIsLoading(true);
    debounceTimerRef.current = setTimeout(() => {
      startTransition(async () => {
        const res = await searchUnifiedIslamicContent(trimmed, {
          domain: selectedDomain,
          allowFlexible: allowFlexible,
          maxResults: 40
        });

        if (!res.isCancelled) {
          setResults(res.results);
          setExecutionTime(res.executionTimeMs);
          setIsLoading(false);
        }
      });
    }, 280);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [query, selectedDomain, allowFlexible]);

  if (!isOpen) return null;

  const handleSelectHistory = (hQuery: string) => {
    setQuery(hQuery);
  };

  const handleExecuteNavigate = (item: UnifiedSearchResultItem) => {
    addSearchHistoryQuery(query || item.title);
    setHistory(getSearchHistory());
    onNavigateToResult(item.navigationPayload);
    onClose();
  };

  const handleClearHistory = () => {
    clearSearchHistory();
    setHistory([]);
    setConfirmClearHistory(false);
  };

  const domainTabs: { id: SearchDomain | 'all'; label: string; icon: React.ReactNode }[] = [
    { id: 'all', label: 'الكل', icon: <Layers className="w-4 h-4 ml-1.5" /> },
    { id: 'quran', label: 'القرآن الكريم', icon: <BookOpen className="w-4 h-4 ml-1.5" /> },
    { id: 'tafsir', label: 'التفسير الميسر', icon: <Scroll className="w-4 h-4 ml-1.5" /> },
    { id: 'hadith', label: 'السنة النبوية', icon: <Compass className="w-4 h-4 ml-1.5" /> },
    { id: 'lexicon', label: 'معجم الغريب', icon: <Layers className="w-4 h-4 ml-1.5" /> },
    { id: 'azkar', label: 'الأذكار', icon: <Heart className="w-4 h-4 ml-1.5" /> },
    { id: 'seerah', label: 'السيرة', icon: <BookOpen className="w-4 h-4 ml-1.5" /> }
  ];

  const conservativeList = results.filter((r) => r.matchType === 'conservative');
  const flexibleList = results.filter((r) => r.matchType === 'flexible');

  return (
    <div
      data-safe-area-managed="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 pt-[max(0.75rem,var(--rwr-safe-top,0px))] pb-[max(0.75rem,var(--rwr-safe-bottom,0px))] pl-[max(0.5rem,var(--rwr-safe-left,0px))] pr-[max(0.5rem,var(--rwr-safe-right,0px))] sm:p-4 bg-black/60 backdrop-blur-sm"
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label="البحث الإسلامي الموحد"
    >
      <div className="bg-[#0F2E26] text-[#F6F2E9] w-full max-w-2xl rounded-2xl shadow-2xl border border-[#4F936C]/40 flex flex-col max-h-[calc(100dvh-var(--rwr-safe-top,0px)-var(--rwr-safe-bottom,0px)-1.5rem)] h-[min(90dvh,calc(100dvh-var(--rwr-safe-top,0px)-var(--rwr-safe-bottom,0px)-1.5rem))] overflow-hidden">
        {/* رأس النافذة */}
        <div className="p-4 border-b border-[#4F936C]/30 flex items-center justify-between bg-[#142621]">
          <div className="flex items-center space-x-2 space-x-reverse">
            <div className="w-9 h-9 rounded-xl bg-[#059669]/40 flex items-center justify-center border border-[#4F936C]/50">
              <Search className="w-5 h-5 text-[#C59B27]" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#F6F2E9]">البحث الإسلامي الموحد</h2>
              <p className="text-xs text-[#B8B3A6]">بحث شامل في القرآن والسنة والتفسير والأذكار والمعجم</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-[#B8B3A6] hover:text-[#F6F2E9] hover:bg-[#0F2E26] rounded-xl transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-[#C59B27]"
            aria-label="إغلاق النافذة"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* حقل الإدخال الرئيسي */}
        <div className="p-4 bg-[#0F2E26] border-b border-[#4F936C]/20">
          <div className="relative flex items-center">
            <Search className="absolute right-3.5 w-5 h-5 text-[#C59B27] pointer-events-none" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="اكتب كلمة أو آية أو حديثاً أو حكماً للبحث..."
              className="w-full pl-11 pr-11 py-3 bg-[#142621] border border-[#4F936C]/40 rounded-xl text-[#F6F2E9] placeholder-[#D1C7AC]/60 focus:outline-none focus:ring-2 focus:ring-[#C59B27] focus:border-[#C59B27] transition-all text-sm font-medium"
            />
            {query && (
              <button
                onClick={() => setQuery('')}
                className="absolute left-3 p-1.5 text-[#B8B3A6] hover:text-[#F6F2E9] rounded-lg transition-colors"
                aria-label="مسح النص"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* فلاتر النطاق */}
          <div className="flex items-center gap-1.5 overflow-x-auto py-2.5 mt-2 no-scrollbar">
            {domainTabs.map((tab) => {
              const active = selectedDomain === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setSelectedDomain(tab.id)}
                  className={`flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all min-h-[36px] ${
                    active
                      ? 'bg-[#059669] text-white shadow-sm border border-[#C59B27]/55'
                      : 'bg-[#142621] text-[#B8B3A6] hover:bg-[#142621]/80 border border-[#4F936C]/20'
                  }`}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* تبديل المطابقة المرنة */}
          <div className="flex items-center justify-between pt-2 border-t border-[#4F936C]/20 mt-1">
            <label className="flex items-center space-x-2 space-x-reverse cursor-pointer select-none text-xs text-[#B8B3A6]">
              <input
                type="checkbox"
                checked={allowFlexible}
                onChange={(e) => setAllowFlexible(e.target.checked)}
                className="w-4 h-4 rounded text-[#059669] focus:ring-[#C59B27] bg-[#142621] border-[#4F936C]/50"
              />
              <span>تفعيل المطابقة المرنة التقريبية (ة ↔ ه، ى ↔ ي)</span>
            </label>
            {executionTime !== null && (
              <span className="text-[11px] text-[#B8B3A6]/70">
                استغرق البحث {executionTime} م.ث • {results.length} نتيجة
              </span>
            )}
          </div>
        </div>

        {/* جسم النافذة: النتائج أو سجل البحث */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {isLoading && (
            <div className="py-12 flex flex-col items-center justify-center text-[#B8B3A6] space-y-3">
              <div className="w-7 h-7 border-2 border-[#C59B27] border-t-transparent rounded-full animate-spin" />
              <p className="text-xs">جاري الفهرسة والتصفية المجدولة للنصوص...</p>
            </div>
          )}

          {!isLoading && query.trim().length >= 2 && results.length === 0 && (
            <div className="py-12 flex flex-col items-center justify-center text-center text-[#B8B3A6] space-y-2">
              <AlertCircle className="w-8 h-8 text-[#C59B27]/80" />
              <p className="font-semibold text-sm text-[#F6F2E9]">لم يتم العثور على نتائج مطابقة لـ «{query}»</p>
              <p className="text-xs text-[#B8B3A6]/80 max-w-sm">
                {!allowFlexible
                  ? 'جرب تفعيل خيار «المطابقة المرنة» للبحث عن الألفاظ المتقاربة، أو تأكد من خلو الكلمة من الخطأ الإملائي.'
                  : 'جرب البحث بجذر الكلمة أو بمرادفها، أو اختر تصنيف «الكل» لتوسيع دائرة البحث.'}
              </p>
            </div>
          )}

          {/* عرض نتائج المطابقة المحافظة (الأساسية) */}
          {!isLoading && conservativeList.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs text-[#C59B27] font-bold pb-1 border-b border-[#4F936C]/20">
                <span>نتائج مطابقة تامة ومحافظة ({conservativeList.length})</span>
                <span className="text-[11px] font-normal text-[#B8B3A6]">تحافظ على الرسم والإملاء</span>
              </div>
              {conservativeList.map((item) => (
                <div
                  key={item.id}
                  onClick={() => handleExecuteNavigate(item)}
                  className="p-3 bg-[#142621] hover:bg-[#059669]/20 border border-[#4F936C]/30 hover:border-[#C59B27]/55 rounded-xl cursor-pointer transition-all flex flex-col space-y-1.5 focus:outline-none focus:ring-2 focus:ring-[#C59B27]"
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleExecuteNavigate(item);
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#F6F2E9]">{item.title}</span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#059669]/50 text-[#F6F2E9] border border-[#4F936C]/40">
                      {item.badgeText}
                    </span>
                  </div>
                  <p className="text-xs text-[#B8B3A6] font-arabic line-clamp-2 leading-relaxed">
                    {item.snippet}
                  </p>
                  <div className="flex items-center justify-between text-[11px] text-[#C59B27]">
                    <span>{item.subtitle}</span>
                    <span className="flex items-center hover:underline">
                      عرض في الموضع <ExternalLink className="w-3 h-3 mr-1" />
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* عرض نتائج المطابقة المرنة التقريبية (منفصلة وموسومة) */}
          {!isLoading && allowFlexible && flexibleList.length > 0 && (
            <div className="space-y-2.5 pt-4">
              <div className="flex items-center justify-between text-xs text-[#C59B27] font-bold pb-1 border-b border-[#4F936C]/20">
                <span>نتائج مطابقة تقريبية مرنة ({flexibleList.length})</span>
                <span className="text-[11px] font-normal text-[#B8B3A6]">تقريب الأحرف المتشابهة</span>
              </div>
              {flexibleList.map((item) => (
                <div
                  key={item.id}
                  onClick={() => handleExecuteNavigate(item)}
                  className="p-3 bg-[#142621]/80 hover:bg-[#059669]/20 border border-amber-600/30 hover:border-[#C59B27]/55 rounded-xl cursor-pointer transition-all flex flex-col space-y-1.5 focus:outline-none focus:ring-2 focus:ring-[#C59B27]"
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleExecuteNavigate(item);
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#F6F2E9]">{item.title}</span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-amber-900/50 text-amber-200 border border-amber-600/40">
                      {item.badgeText}
                    </span>
                  </div>
                  <p className="text-xs text-[#B8B3A6] font-arabic line-clamp-2 leading-relaxed">
                    {item.snippet}
                  </p>
                  <div className="flex items-center justify-between text-[11px] text-amber-300">
                    <span>{item.subtitle}</span>
                    <span className="flex items-center hover:underline">
                      عرض في الموضع <ExternalLink className="w-3 h-3 mr-1" />
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* سجل البحث عند فراغ حقل الإدخال */}
          {query.trim().length < 2 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-[#B8B3A6] pb-1 border-b border-[#4F936C]/20">
                <span className="flex items-center font-bold text-[#F6F2E9]">
                  <Clock className="w-4 h-4 ml-1.5 text-[#C59B27]" />
                  عمليات البحث الأخيرة
                </span>
                {history.length > 0 && !confirmClearHistory && (
                  <button
                    onClick={() => setConfirmClearHistory(true)}
                    className="text-xs text-rose-300 hover:text-rose-200 flex items-center transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5 ml-1" />
                    مسح السجل
                  </button>
                )}
                {confirmClearHistory && (
                  <div className="flex items-center space-x-2 space-x-reverse text-xs">
                    <span className="text-rose-300">تأكيد المسح؟</span>
                    <button
                      onClick={handleClearHistory}
                      className="px-2 py-0.5 bg-rose-700 hover:bg-rose-600 text-white rounded font-bold"
                    >
                      نعم
                    </button>
                    <button
                      onClick={() => setConfirmClearHistory(false)}
                      className="px-2 py-0.5 bg-[#142621] hover:bg-[#0F2E26] text-[#B8B3A6] rounded"
                    >
                      إلغاء
                    </button>
                  </div>
                )}
              </div>

              {history.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#B8B3A6]/70">
                  لا توجد عمليات بحث سابقة محفوظة. ابدأ بكتابة استعلامك للبحث الفوري.
                </div>
              ) : (
                <div className="space-y-1.5">
                  {history.map((entry) => (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between p-2.5 bg-[#142621] hover:bg-[#059669]/20 border border-[#4F936C]/20 rounded-xl transition-colors group"
                    >
                      <button
                        onClick={() => handleSelectHistory(entry.query)}
                        className="flex-1 text-right text-xs text-[#F6F2E9] hover:text-[#C59B27] flex items-center"
                      >
                        <Clock className="w-3.5 h-3.5 ml-2 text-[#B8B3A6]/60" />
                        {entry.query}
                      </button>
                      <button
                        onClick={() => {
                          removeSearchHistoryEntry(entry.id);
                          setHistory(getSearchHistory());
                        }}
                        className="p-1 text-[#B8B3A6]/50 hover:text-rose-300 transition-colors"
                        aria-label="حذف هذا الاستعلام"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* تذييل النافذة */}
        <div className="p-3 pb-[max(0.75rem,calc(var(--rwr-safe-bottom,0px)+0.5rem))] bg-[#142621] border-t border-[#4F936C]/20 flex items-center justify-between text-xs text-[#B8B3A6]">
          <span className="flex items-center">
            <CheckCircle2 className="w-3.5 h-3.5 ml-1 text-[#059669]" />
            فهرسة موثقة للمصادر الإسلامية المعتمدة
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-[#0F2E26] hover:bg-[#059669] text-[#F6F2E9] rounded-lg transition-colors font-semibold"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
