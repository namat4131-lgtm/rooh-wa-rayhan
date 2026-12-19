import React, { useState, useEffect, useMemo, useRef } from 'react';
import { backStack } from '../utils/backStack';
import {
  ArrowRight,
  BookOpen,
  Search,
  Copy,
  Check,
  X,
  BookMarked,
  Loader2,
  AlertCircle,
  ChevronRight,
  ChevronLeft,
  Share2,
  Download,
  Trash2,
  ShieldCheck,
  HardDrive,
  Info,
} from 'lucide-react';
import { HadithBookId } from '../data/canonicalHadiths';
import {
  LICENSED_HADITH_SPECS,
  HADITH_LICENSED_NOTICE,
  LicensedHadithBundle,
  LicensedHadithRecord,
  getBookSpec,
  formatBytesArabic,
  loadCachedLicensedHadithBook,
  downloadLicensedHadithBook,
  deleteLicensedHadithBook,
  getAllDownloadedBookIds,
  normalizeArabicForSearch,
  cleanHadithMatnDisplay,
} from '../services/licensedHadithService';
import { openShareCard } from '../utils/shareCardGenerator';

interface HadithBookViewProps {
  bookId: HadithBookId;
  initialHadithNumber?: number | null;
  onSelectBook: (id: HadithBookId) => void;
  onBack: () => void;
}

const PAGE_SIZE = 25;

export const HadithBookView: React.FC<HadithBookViewProps> = ({
  bookId,
  initialHadithNumber = null,
  onSelectBook,
  onBack,
}) => {
  const [bundle, setBundle] = useState<LicensedHadithBundle | null>(null);
  const [isCheckingCache, setIsCheckingCache] = useState<boolean>(true);
  const [isDownloading, setIsDownloading] = useState<boolean>(false);
  const [downloadProgress, setDownloadProgress] = useState<{
    percent: number;
    stage: string;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [downloadedIds, setDownloadedIds] = useState<HadithBookId[]>([]);
  const [confirmDelete, setConfirmDelete] = useState<boolean>(false);

  useEffect(() => {
    if (!confirmDelete) return;
    return backStack.register(() => {
      setConfirmDelete(false);
      return true;
    });
  }, [confirmDelete]);

  const [displayMode, setDisplayMode] = useState<'matn' | 'full'>('matn');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [highlightedHadithNumber, setHighlightedHadithNumber] = useState<number | null>(
    initialHadithNumber
  );
  const [copiedNum, setCopiedNum] = useState<number | null>(null);

  const highlightedCardRef = useRef<HTMLElement | null>(null);
  const activeBookIdRef = useRef<HadithBookId>(bookId);
  activeBookIdRef.current = bookId;

  const activeSpec = useMemo(() => getBookSpec(bookId), [bookId]);

  // مزامنة قائمة الكتب المحفوظة على الجهاز (فحص محلي فقط دون أي طلب شبكة)
  useEffect(() => {
    let active = true;
    const syncDownloaded = () => {
      getAllDownloadedBookIds()
        .then((ids) => {
          if (active) setDownloadedIds(ids);
        })
        .catch(() => {});
    };
    syncDownloaded();
    window.addEventListener('rwr-licensed-hadith-changed', syncDownloaded);
    return () => {
      active = false;
      window.removeEventListener('rwr-licensed-hadith-changed', syncDownloaded);
    };
  }, []);

  // فحص Cache Storage فقط عند فتح أي كتاب — لا يوجد أي تنزيل تلقائي من الشبكة
  useEffect(() => {
    let cancelled = false;
    setIsCheckingCache(true);
    setBundle(null);
    setErrorMsg(null);
    setConfirmDelete(false);
    setDownloadProgress(null);
    setSearchQuery('');
    setCurrentPage(1);

    loadCachedLicensedHadithBook(bookId)
      .then((cached) => {
        if (cancelled) return;
        setBundle(cached);
        setIsCheckingCache(false);
      })
      .catch(() => {
        if (cancelled) return;
        setBundle(null);
        setIsCheckingCache(false);
      });

    return () => {
      cancelled = true;
    };
  }, [bookId]);

  // الانتقال المباشر إلى رقم الحديث المحدد عند الفتح من نتيجة بحث
  useEffect(() => {
    setHighlightedHadithNumber(initialHadithNumber ?? null);
  }, [initialHadithNumber, bookId]);

  useEffect(() => {
    if (!bundle || !initialHadithNumber) return;
    const targetIndex = bundle.records.findIndex((r) => r.n === initialHadithNumber);
    if (targetIndex >= 0) {
      setSearchQuery('');
      setCurrentPage(Math.floor(targetIndex / PAGE_SIZE) + 1);
      setHighlightedHadithNumber(initialHadithNumber);
    }
  }, [bundle, initialHadithNumber]);

  useEffect(() => {
    if (!highlightedHadithNumber || !highlightedCardRef.current) return;
    highlightedCardRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [highlightedHadithNumber, currentPage, bundle]);

  const handleConfirmDownload = async () => {
    if (isDownloading) return;
    const requestedBookId = bookId;
    setIsDownloading(true);
    setErrorMsg(null);
    setDownloadProgress({ percent: 5, stage: `جاري بدء تنزيل ${activeSpec.titleAr}...` });

    try {
      const downloaded = await downloadLicensedHadithBook(requestedBookId, (prog) => {
        if (activeBookIdRef.current === requestedBookId) {
          setDownloadProgress(prog);
        }
      });
      if (activeBookIdRef.current !== requestedBookId) return;
      setBundle(downloaded);
      setDownloadProgress(null);
      setCurrentPage(1);
    } catch (err) {
      if (activeBookIdRef.current !== requestedBookId) return;
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'تعذّر تنزيل الحزمة أو التحقق من بصمتها. تحقق من الاتصال ثم أعد المحاولة.';
      setErrorMsg(message);
      setDownloadProgress(null);
    } finally {
      if (activeBookIdRef.current === requestedBookId) {
        setIsDownloading(false);
      }
    }
  };

  const handleDeleteBundle = async () => {
    await deleteLicensedHadithBook(bookId);
    setBundle(null);
    setConfirmDelete(false);
    setSearchQuery('');
    setCurrentPage(1);
    setHighlightedHadithNumber(null);
  };

  const filteredRecords = useMemo<LicensedHadithRecord[]>(() => {
    if (!bundle) return [];
    const list = bundle.records;
    const normQ = normalizeArabicForSearch(searchQuery);
    if (!normQ) return list;

    const isPureNum = /^\d+$/.test(normQ);
    const tokens = normQ.split(' ').filter(Boolean);

    return list.filter((rec) => {
      const numStr = String(rec.n);
      if (isPureNum) {
        return numStr === normQ || numStr.startsWith(normQ);
      }
      const haystack = normalizeArabicForSearch(
        `${cleanHadithMatnDisplay(rec.matn)} ${cleanHadithMatnDisplay(rec.text)} ${numStr}`
      );
      return tokens.every((tk) => haystack.includes(tk));
    });
  }, [bundle, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);

  const visibleRecords = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredRecords.slice(start, start + PAGE_SIZE);
  }, [filteredRecords, safePage]);

  const hasAnyMatnField = useMemo(() => {
    if (!bundle) return false;
    return bundle.records.slice(0, 20).some((r) => Boolean(r.matn && r.matn.trim()));
  }, [bundle]);

  const getRecordTextForDisplay = (rec: LicensedHadithRecord): string => {
    const cleanedMatn = cleanHadithMatnDisplay(rec.matn);
    const cleanedText = cleanHadithMatnDisplay(rec.text);
    if (displayMode === 'matn' && cleanedMatn) {
      return cleanedMatn;
    }
    return cleanedText || cleanedMatn;
  };

  const buildCopyText = (rec: LicensedHadithRecord): string => {
    const text = getRecordTextForDisplay(rec);
    const attribution = bundle?.source.attribution || activeSpec.attribution;
    const changes = bundle?.source.changes ? `التعديلات: ${bundle.source.changes}` : null;

    const lines = [
      text,
      '',
      `— ${bundle?.book.titleAr || activeSpec.titleAr} · حديث رقم ${rec.n} (ترقيم المصدر)`,
      `المصدر والترخيص: ${attribution}`,
      ...(changes ? [changes] : []),
      'بواسطة تطبيق روح وريحان',
    ];
    return lines.join('\n');
  };

  const handleCopyHadith = async (rec: LicensedHadithRecord) => {
    try {
      await navigator.clipboard.writeText(buildCopyText(rec));
      setCopiedNum(rec.n);
      setTimeout(() => setCopiedNum((prev) => (prev === rec.n ? null : prev)), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div dir="rtl" className="w-full max-w-2xl mx-auto px-4 sm:px-6 pt-5 pb-10 space-y-4">
      {/* شريط العنوان والرجوع */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[42px] px-3.5 rounded-xl border inline-flex items-center gap-2 text-sm font-bold transition-colors active:scale-95 cursor-pointer rwr-focus shrink-0"
          style={{
            backgroundColor: 'var(--theme-surface)',
            borderColor: 'var(--theme-border)',
            color: 'var(--theme-text-heading)',
          }}
        >
          <ArrowRight className="w-4 h-4" />
          <span>الرئيسية</span>
        </button>

        <div className="flex items-center gap-2 min-w-0">
          <BookOpen className="w-5 h-5 shrink-0" style={{ color: 'var(--theme-primary)' }} />
          <h2
            className="font-surah-title font-bold text-xl sm:text-2xl truncate"
            style={{ color: 'var(--theme-text-heading)' }}
          >
            {activeSpec.titleAr}
          </h2>
        </div>

        <div className="w-[76px] shrink-0" aria-hidden="true" />
      </div>

      {/* شريط التبديل بين الكتب الثمانية */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {LICENSED_HADITH_SPECS.map((spec) => {
          const isActive = spec.id === bookId;
          const isSaved = downloadedIds.includes(spec.id);
          return (
            <button
              key={spec.id}
              type="button"
              onClick={() => onSelectBook(spec.id)}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl border text-xs sm:text-[13px] font-bold whitespace-nowrap transition-colors cursor-pointer rwr-focus shrink-0 inline-flex items-center gap-1.5"
              style={{
                backgroundColor: isActive ? 'var(--theme-primary)' : 'var(--theme-surface)',
                borderColor: isActive ? 'var(--theme-primary)' : 'var(--theme-border)',
                color: isActive ? '#FFFFFF' : 'var(--theme-text)',
              }}
            >
              <span>{spec.shortTitleAr}</span>
              {isSaved && (
                <HardDrive
                  className="w-3.5 h-3.5 shrink-0"
                  style={{ color: isActive ? '#FFFFFF' : 'var(--theme-primary)' }}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* حالة فحص التخزين المحلي */}
      {isCheckingCache ? (
        <div
          className="rounded-[24px] border p-10 flex flex-col items-center justify-center gap-3 text-center"
          style={{
            backgroundColor: 'var(--theme-surface)',
            borderColor: 'var(--theme-border)',
          }}
        >
          <Loader2 className="w-7 h-7 animate-spin" style={{ color: 'var(--theme-primary)' }} />
          <p className="text-sm font-bold" style={{ color: 'var(--theme-text-heading)' }}>
            جاري التحقق من وجود حزمة {activeSpec.titleAr} على جهازك...
          </p>
        </div>
      ) : !bundle ? (
        /* بطاقة الموافقة الصريحة قبل تنزيل الحزمة المرخصة */
        <section
          data-testid={`hadith-consent-card-${bookId}`}
          className="rounded-[24px] border p-5 sm:p-6 space-y-4 shadow-[0_8px_24px_-16px_rgba(20,30,22,0.12)]"
          style={{
            backgroundColor: 'var(--theme-surface)',
            borderColor: 'var(--theme-border)',
          }}
        >
          <div className="flex items-start gap-3">
            <div
              className="w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'var(--theme-primary-soft)',
                borderColor: 'var(--theme-border)',
                color: 'var(--theme-primary)',
              }}
            >
              <Download className="w-5 h-5" />
            </div>
            <div className="space-y-1 min-w-0">
              <h3
                className="font-surah-title font-bold text-lg sm:text-xl leading-snug"
                style={{ color: 'var(--theme-text-heading)' }}
              >
                {activeSpec.titleAr} — حزمة متون مرخصة
              </h3>
              <p className="text-xs sm:text-[13px]" style={{ color: 'var(--theme-text-muted)' }}>
                {activeSpec.authorAr}
              </p>
            </div>
          </div>

          {/* تفاصيل الحجم والعدد والترخيص قبل الموافقة */}
          <div
            className="rounded-2xl border p-4 space-y-2.5 text-xs sm:text-[13px]"
            style={{
              backgroundColor: 'var(--theme-reading-bg)',
              borderColor: 'var(--theme-border)',
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold" style={{ color: 'var(--theme-text-muted)' }}>
                حجم الحزمة المطلوب تنزيلها:
              </span>
              <span
                className="font-extrabold tabular-nums"
                style={{ color: 'var(--theme-text-heading)' }}
              >
                {formatBytesArabic(activeSpec.sizeBytes)}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold" style={{ color: 'var(--theme-text-muted)' }}>
                عدد المتون في الحزمة:
              </span>
              <span
                className="font-extrabold tabular-nums"
                style={{ color: 'var(--theme-text-heading)' }}
              >
                {activeSpec.recordCount.toLocaleString('en-US')} حديث
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold" style={{ color: 'var(--theme-text-muted)' }}>
                المصدر والترخيص:
              </span>
              <span className="font-extrabold" style={{ color: 'var(--theme-primary)' }}>
                {activeSpec.sourceLabel} ({activeSpec.licenseLabel})
              </span>
            </div>

            {activeSpec.parts && activeSpec.parts.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold" style={{ color: 'var(--theme-text-muted)' }}>
                  طريقة التنزيل:
                </span>
                <span className="font-bold" style={{ color: 'var(--theme-text-heading)' }}>
                  {activeSpec.parts.length} أجزاء مع تحقق SHA-256 لكل جزء وللحزمة كاملةً
                </span>
              </div>
            )}

            <p
              className="pt-2 border-t leading-relaxed text-[12px]"
              style={{ borderColor: 'var(--theme-border)', color: 'var(--theme-text)' }}
            >
              {activeSpec.attribution}
            </p>
          </div>

          {/* التنبيه الصريح بخصوص الأبواب والدرجات والترقيم */}
          <div
            className="rounded-2xl border p-3.5 flex items-start gap-2.5 text-xs leading-relaxed"
            style={{
              backgroundColor: 'var(--theme-accent-soft)',
              borderColor: 'var(--theme-accent)',
              color: 'var(--theme-text-heading)',
            }}
          >
            <Info
              className="w-4 h-4 shrink-0 mt-0.5"
              style={{ color: 'var(--theme-accent-strong)' }}
            />
            <span>{HADITH_LICENSED_NOTICE}</span>
          </div>

          {/* تنويه الخصوصية وعدم التنزيل التلقائي */}
          <p className="text-[12px] leading-relaxed" style={{ color: 'var(--theme-text-muted)' }}>
            لا تُضمّن هذه البيانات داخل حزمة التطبيق ولا تُنزّل تلقائياً. عند الضغط على زر الموافقة،
            تُنزّل الحزمة إلى ذاكرة جهازك، ويُتحقق من بصمتها الرقمية (SHA-256) قبل حفظها للقراءة
            والبحث دون إنترنت، ويمكنك حذفها في أي وقت.
          </p>

          {errorMsg && (
            <div
              className="rounded-xl border p-3 flex items-start gap-2 text-xs font-bold"
              style={{
                backgroundColor: 'var(--theme-surface-alt)',
                borderColor: 'var(--theme-accent-strong)',
                color: 'var(--theme-accent-strong)',
              }}
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {isDownloading && downloadProgress ? (
            <div className="space-y-2.5 pt-1">
              <div className="flex items-center justify-between gap-2 text-xs font-bold">
                <span className="inline-flex items-center gap-2" style={{ color: 'var(--theme-text-heading)' }}>
                  <Loader2 className="w-4 h-4 animate-spin" style={{ color: 'var(--theme-primary)' }} />
                  {downloadProgress.stage}
                </span>
                <span className="tabular-nums" style={{ color: 'var(--theme-primary)' }}>
                  {downloadProgress.percent}%
                </span>
              </div>
              <div
                className="w-full h-2.5 rounded-full overflow-hidden border"
                style={{
                  backgroundColor: 'var(--theme-reading-bg)',
                  borderColor: 'var(--theme-border)',
                }}
              >
                <div
                  className="h-full transition-all duration-300"
                  style={{
                    width: `${downloadProgress.percent}%`,
                    backgroundColor: 'var(--theme-primary)',
                  }}
                />
              </div>
            </div>
          ) : (
            <button
              type="button"
              data-testid={`hadith-confirm-download-${bookId}`}
              onClick={handleConfirmDownload}
              className="w-full min-h-[48px] px-5 py-3 rounded-2xl inline-flex items-center justify-center gap-2 text-sm font-extrabold transition-all active:scale-[0.99] cursor-pointer rwr-focus shadow-sm"
              style={{
                backgroundColor: 'var(--theme-primary)',
                color: '#FFFFFF',
              }}
            >
              <Download className="w-4 h-4" />
              <span>
                تنزيل الحزمة والتحقق منها ({(activeSpec.sizeBytes / (1024 * 1024)).toFixed(2)} ميجابايت)
              </span>
            </button>
          )}
        </section>
      ) : (
        /* عرض الحزمة بعد تنزيلها والتحقق منها على جهاز المستخدم */
        <>
          <section
            className="rounded-[24px] border p-4 sm:p-5 space-y-3.5 shadow-[0_8px_24px_-16px_rgba(20,30,22,0.12)]"
            style={{
              backgroundColor: 'var(--theme-surface)',
              borderColor: 'var(--theme-border)',
            }}
          >
            <div className="flex flex-wrap items-start justify-between gap-2.5">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-1 rounded-lg"
                    style={{
                      backgroundColor: 'var(--theme-primary-soft)',
                      color: 'var(--theme-primary)',
                    }}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>محفوظة على الجهاز • موثّقة بـ SHA-256</span>
                  </span>
                  <span
                    className="text-[11px] font-bold px-2.5 py-1 rounded-lg border tabular-nums"
                    style={{
                      backgroundColor: 'var(--theme-surface-alt)',
                      borderColor: 'var(--theme-border)',
                      color: 'var(--theme-text-heading)',
                    }}
                  >
                    {bundle.records.length.toLocaleString('en-US')} حديث
                  </span>
                </div>
                <p className="text-[12px]" style={{ color: 'var(--theme-text-muted)' }}>
                  {activeSpec.authorAr}
                </p>
              </div>

              {/* حذف الحزمة لتوفير المساحة */}
              {confirmDelete ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleDeleteBundle}
                    className="min-h-[34px] px-3 py-1 rounded-lg text-xs font-extrabold cursor-pointer rwr-focus"
                    style={{
                      backgroundColor: '#A82A2A',
                      color: '#FFFFFF',
                    }}
                  >
                    تأكيد الحذف
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="min-h-[34px] px-2.5 py-1 rounded-lg border text-xs font-bold cursor-pointer rwr-focus"
                    style={{
                      backgroundColor: 'var(--theme-surface-alt)',
                      borderColor: 'var(--theme-border)',
                      color: 'var(--theme-text)',
                    }}
                  >
                    إلغاء
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  data-testid={`hadith-delete-bundle-${bookId}`}
                  onClick={() => setConfirmDelete(true)}
                  className="min-h-[34px] px-3 py-1 rounded-lg border inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer rwr-focus"
                  style={{
                    backgroundColor: 'var(--theme-surface-alt)',
                    borderColor: 'var(--theme-border)',
                    color: 'var(--theme-text-muted)',
                  }}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>حذف الحزمة</span>
                </button>
              )}
            </div>

            {/* إشعار الطبقات المعلقة (بلا أبواب ولا درجات) */}
            <div
              className="rounded-xl border px-3 py-2.5 text-[11.5px] leading-relaxed flex items-start gap-2"
              style={{
                backgroundColor: 'var(--theme-accent-soft)',
                borderColor: 'var(--theme-accent)',
                color: 'var(--theme-text-heading)',
              }}
            >
              <Info
                className="w-3.5 h-3.5 shrink-0 mt-0.5"
                style={{ color: 'var(--theme-accent-strong)' }}
              />
              <span>{HADITH_LICENSED_NOTICE}</span>
            </div>

            {/* البحث + تبديل المتن/النص الكامل */}
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search
                  className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  style={{ color: 'var(--theme-text-muted)' }}
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                    setHighlightedHadithNumber(null);
                  }}
                  placeholder={`ابحث في ${activeSpec.shortTitleAr} (النص أو رقم المصدر)...`}
                  className="w-full min-h-[44px] rounded-xl border pr-10 pl-9 py-2 text-sm rwr-focus"
                  style={{
                    backgroundColor: 'var(--theme-reading-bg)',
                    borderColor: 'var(--theme-border)',
                    color: 'var(--theme-text-heading)',
                  }}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setCurrentPage(1);
                    }}
                    aria-label="مسح البحث"
                    className="w-8 h-8 rounded-lg flex items-center justify-center absolute left-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
                    style={{ color: 'var(--theme-text-muted)' }}
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {hasAnyMatnField && (
                <div
                  className="inline-flex rounded-xl border p-1 shrink-0"
                  style={{
                    backgroundColor: 'var(--theme-reading-bg)',
                    borderColor: 'var(--theme-border)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setDisplayMode('matn')}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors"
                    style={{
                      backgroundColor:
                        displayMode === 'matn' ? 'var(--theme-primary)' : 'transparent',
                      color: displayMode === 'matn' ? '#FFFFFF' : 'var(--theme-text)',
                    }}
                  >
                    المتن فقط
                  </button>
                  <button
                    type="button"
                    onClick={() => setDisplayMode('full')}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors"
                    style={{
                      backgroundColor:
                        displayMode === 'full' ? 'var(--theme-primary)' : 'transparent',
                      color: displayMode === 'full' ? '#FFFFFF' : 'var(--theme-text)',
                    }}
                  >
                    النص الكامل
                  </button>
                </div>
              )}
            </div>

            {/* إحصائية النتائج + بيانات المصدر */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold tabular-nums" style={{ color: 'var(--theme-text-muted)' }}>
                {searchQuery
                  ? `النتائج المطابقة: ${filteredRecords.length.toLocaleString('en-US')} حديث`
                  : `إجمالي المتون: ${bundle.records.length.toLocaleString('en-US')} حديث`}
              </span>
              <span className="font-bold tabular-nums" style={{ color: 'var(--theme-text-muted)' }}>
                صفحة {safePage} من {totalPages}
              </span>
            </div>

            <p
              className="text-[11px] leading-relaxed pt-2 border-t"
              style={{ borderColor: 'var(--theme-border)', color: 'var(--theme-text-muted)' }}
            >
              {bundle.source.attribution}
              {bundle.source.changes ? ` — ${bundle.source.changes}` : ''}
            </p>
          </section>

          {visibleRecords.length === 0 ? (
            <div
              className="rounded-[24px] border p-8 text-center space-y-2"
              style={{
                backgroundColor: 'var(--theme-surface)',
                borderColor: 'var(--theme-border)',
              }}
            >
              <BookMarked
                className="w-8 h-8 mx-auto opacity-60"
                style={{ color: 'var(--theme-text-muted)' }}
              />
              <p className="text-sm font-bold" style={{ color: 'var(--theme-text-heading)' }}>
                لم يُعثر على أحاديث مطابقة في {activeSpec.shortTitleAr}
              </p>
              <p className="text-xs" style={{ color: 'var(--theme-text-muted)' }}>
                جرّب البحث بكلمة أخرى أو برقم المصدر.
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-3.5">
                {visibleRecords.map((rec) => {
                  const isHighlighted = highlightedHadithNumber === rec.n;
                  const isCopied = copiedNum === rec.n;
                  const textToShow = getRecordTextForDisplay(rec);

                  return (
                    <article
                      key={`${bookId}-${rec.n}`}
                      ref={isHighlighted ? highlightedCardRef : null}
                      data-hadith-number={rec.n}
                      className="rounded-[24px] border p-4 sm:p-5 space-y-3 shadow-[0_8px_24px_-16px_rgba(20,30,22,0.1)] transition-all"
                      style={{
                        backgroundColor: 'var(--theme-surface)',
                        borderColor: isHighlighted ? 'var(--theme-primary)' : 'var(--theme-border)',
                        boxShadow: isHighlighted
                          ? '0 0 0 2px var(--theme-primary-soft), 0 10px 26px -14px rgba(20,40,28,0.22)'
                          : undefined,
                      }}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className="text-xs font-extrabold px-2.5 py-1 rounded-lg tabular-nums"
                          style={{
                            backgroundColor: 'var(--theme-primary-soft)',
                            color: 'var(--theme-primary)',
                          }}
                        >
                          حديث {rec.n} (ترقيم المصدر)
                        </span>
                        <span
                          className="text-[11px] font-semibold"
                          style={{ color: 'var(--theme-text-muted)' }}
                        >
                          {bundle.source.license || activeSpec.licenseLabel}
                        </span>
                      </div>

                      <div
                        className="rounded-2xl border px-4 py-3.5"
                        style={{
                          backgroundColor: 'var(--theme-reading-bg)',
                          borderColor: 'var(--theme-border)',
                        }}
                      >
                        <p
                          className="font-surah-title text-[18.5px] sm:text-[20px] leading-[2.05] font-medium whitespace-pre-line select-text"
                          style={{ color: 'var(--theme-text-heading)' }}
                        >
                          {textToShow}
                        </p>
                      </div>

                      <div
                        className="pt-2.5 border-t flex flex-wrap items-center justify-between gap-2"
                        style={{ borderColor: 'var(--theme-border)' }}
                      >
                        <span
                          className="text-[11px] font-semibold truncate max-w-[55%]"
                          style={{ color: 'var(--theme-text-muted)' }}
                        >
                          {bundle.book.titleAr || activeSpec.titleAr}
                        </span>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            data-testid={`share-hadith-${bookId}-${rec.n}`}
                            onClick={() => {
                              openShareCard({
                                categoryLabel: 'حديث شريف',
                                text: textToShow,
                                source: `${bundle.book.titleAr || activeSpec.titleAr} — حديث ${rec.n} (ترقيم المصدر) · ${bundle.source.attribution}`,
                                fileName: `hadith_${bookId}_${rec.n}`,
                              });
                            }}
                            className="min-h-[34px] px-3 py-1 rounded-lg border inline-flex items-center gap-1.5 text-xs font-extrabold transition-colors cursor-pointer rwr-focus"
                            style={{
                              backgroundColor: 'var(--theme-primary-soft)',
                              borderColor: 'var(--theme-primary)',
                              color: 'var(--theme-primary)',
                            }}
                            aria-label={`مشاركة حديث ${rec.n}`}
                          >
                            <Share2 className="w-3.5 h-3.5" />
                            <span>مشاركة</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleCopyHadith(rec)}
                            className="min-h-[34px] px-3 py-1 rounded-lg border inline-flex items-center gap-1.5 text-xs font-bold transition-colors cursor-pointer rwr-focus"
                            style={{
                              backgroundColor: isCopied
                                ? 'var(--theme-primary)'
                                : 'var(--theme-surface-alt)',
                              borderColor: isCopied ? 'var(--theme-primary)' : 'var(--theme-border)',
                              color: isCopied ? '#FFFFFF' : 'var(--theme-text)',
                            }}
                          >
                            {isCopied ? (
                              <Check className="w-3.5 h-3.5" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            <span>{isCopied ? 'تم النسخ' : 'نسخ الحديث'}</span>
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              {totalPages > 1 && (
                <nav
                  aria-label="التنقل بين صفحات الأحاديث"
                  className="rounded-2xl border p-3 flex items-center justify-between gap-2"
                  style={{
                    backgroundColor: 'var(--theme-surface)',
                    borderColor: 'var(--theme-border)',
                  }}
                >
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => {
                      setCurrentPage((p) => Math.max(1, p - 1));
                      setHighlightedHadithNumber(null);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="min-h-[40px] px-3.5 rounded-xl border inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold disabled:opacity-40 cursor-pointer rwr-focus"
                    style={{
                      backgroundColor: 'var(--theme-surface-alt)',
                      borderColor: 'var(--theme-border)',
                      color: 'var(--theme-text-heading)',
                    }}
                  >
                    <ChevronRight className="w-4 h-4" />
                    <span>السابق</span>
                  </button>

                  <span
                    className="text-xs sm:text-sm font-extrabold tabular-nums"
                    style={{ color: 'var(--theme-text-heading)' }}
                  >
                    {safePage} / {totalPages}
                  </span>

                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => {
                      setCurrentPage((p) => Math.min(totalPages, p + 1));
                      setHighlightedHadithNumber(null);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="min-h-[40px] px-3.5 rounded-xl border inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold disabled:opacity-40 cursor-pointer rwr-focus"
                    style={{
                      backgroundColor: 'var(--theme-surface-alt)',
                      borderColor: 'var(--theme-border)',
                      color: 'var(--theme-text-heading)',
                    }}
                  >
                    <span>التالي</span>
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                </nav>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
};
