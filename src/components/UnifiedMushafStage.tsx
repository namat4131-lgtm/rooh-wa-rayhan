import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Bookmark,
  Loader2,
  Mic,
  MicOff,
  Palette,
  RotateCcw,
  Search,
  Volume2,
} from 'lucide-react';
import type { MushafEditionDefinition } from '../data/mushafEditions';
import type {
  AyahLineSegment,
  MushafPageCrop,
  PageAyah,
} from '../utils/mushafLayoutHelpers';
import { TarteelTrainingOverlay } from './TarteelTrainingOverlay';

export interface UnifiedMushafStageProps {
  edition: MushafEditionDefinition;
  currentPage: number;
  isControlsVisible: boolean;
  isTarteelMode: boolean;
  currentJuzVerbal: string;
  currentSurahName: string;
  currentSurahNumber: number;
  hizbNum: number;
  quarterFraction?: string;
  hizbFullLabel?: string;
  hasRedRibbon: boolean;
  hasGreenRibbon: boolean;
  hasBlueRibbon: boolean;
  croppedAspectWidth: number;
  croppedAspectHeight: number;
  pageCrop: MushafPageCrop;
  currentPageImageUrl: string;
  pageImageStatus: 'loading' | 'loaded' | 'error';
  pageImageRetry: number;
  pngOverlaySegments: AyahLineSegment[];
  selectedVerseKey: string;
  isHighlightVisible: boolean;
  isAudioPlaying?: boolean;
  ayahBookmarksMap?: Record<string, Array<'red' | 'green' | 'blue'>>;
  pageAyahs: PageAyah[];
  toArabicDigits: (value: number | string) => string;
  toWesternPageNumber: (page: number) => string;
  viewportRef: React.RefObject<HTMLDivElement | null>;
  pageBoxRef: React.RefObject<HTMLDivElement | null>;
  mushafImgRef: React.RefObject<HTMLImageElement | null>;
  onTouchStart: (e: React.TouchEvent) => void;
  onTouchMove: (e: React.TouchEvent) => void;
  onTouchEnd: (e: React.TouchEvent) => void;
  onTouchCancel: (e: React.TouchEvent) => void;
  onPointerDown: (e: React.PointerEvent) => void;
  onPointerMove: (e: React.PointerEvent) => void;
  onPointerUp: (e: React.PointerEvent) => void;
  onPointerCancel: (e: React.PointerEvent) => void;
  onViewportClick: (e: React.MouseEvent<HTMLDivElement>) => void;
  onOpenJuzModal: () => void;
  onOpenSurahModal: () => void;
  onOpenHizb: () => void;
  onOpenVirtue: () => void;
  onOpenReason: () => void;
  onBack: () => void;
  onToggleTarteel: () => void;
  onOpenAudio: () => void;
  onOpenJumpModal: () => void;
  onOpenTafsir: () => void;
  onOpenThemesModal: () => void;
  onOpenBookmarksSheet: () => void;
  onExitTarteel: () => void;
  onGoToPage: (targetPage: number) => void;
  onImageLoad: () => void;
  onImageError: (e: React.SyntheticEvent<HTMLImageElement>) => void;
  onRetryImage: () => void;
  onToggleAyah: (ayah: PageAyah) => void;
  onOpenSearch: () => void;
}

/**
 * واجهة القراءة الموحّدة لجميع المصاحف:
 * - تزيل الإطار الخارجي والهوامش الجانبية الكبيرة لتملأ صفحة المصحف أكبر مساحة ممكنة مع حفظ النسبة الأصلية.
 * - تفتح صفحة المصحف وحدها بلا أشرطة ظاهرة وبلا حجز مساحة فارغة.
 * - تُظهر/تُخفي الشريط العلوي (الجزء، السورة وترتيبها، الحزب، ودائرتي ف وس) والشريط السفلي (عودة، ميكروفون، رقم الصفحة في المنتصف، السمات) بنقرة واحدة.
 */
export const UnifiedMushafStage: React.FC<UnifiedMushafStageProps> = ({
  edition,
  currentPage,
  isControlsVisible,
  isTarteelMode,
  currentJuzVerbal,
  currentSurahName,
  currentSurahNumber,
  hizbNum,
  quarterFraction,
  hizbFullLabel,
  hasRedRibbon,
  hasGreenRibbon,
  hasBlueRibbon,
  croppedAspectWidth,
  croppedAspectHeight,
  pageCrop,
  currentPageImageUrl,
  pageImageStatus,
  pageImageRetry,
  pngOverlaySegments,
  selectedVerseKey,
  isHighlightVisible,
  isAudioPlaying,
  ayahBookmarksMap,
  pageAyahs,
  toArabicDigits,
  toWesternPageNumber,
  viewportRef,
  pageBoxRef,
  mushafImgRef,
  onTouchStart,
  onTouchMove,
  onTouchEnd,
  onTouchCancel,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  onViewportClick,
  onOpenJuzModal,
  onOpenSurahModal,
  onOpenHizb,
  onOpenVirtue,
  onOpenReason,
  onBack,
  onToggleTarteel,
  onOpenAudio,
  onOpenJumpModal,
  onOpenTafsir,
  onOpenThemesModal,
  onOpenBookmarksSheet,
  onExitTarteel,
  onGoToPage,
  onImageLoad,
  onImageError,
  onRetryImage,
  onToggleAyah,
  onOpenSearch,
}) => {
  const isShamarliEdition = edition.id === 'shamarli';
  const westernPageStr = toWesternPageNumber(currentPage);
  const arabicPageStr = toArabicDigits(currentPage);

  return (
    <div
      ref={viewportRef}
      data-no-dom-translate="true"
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      onTouchCancel={onTouchCancel}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onDoubleClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      onClick={onViewportClick}
      style={{
        touchAction: 'pan-y',
        overscrollBehavior: 'none',
        WebkitUserSelect: 'none',
        userSelect: 'none',
        backgroundColor: 'var(--mushaf-bg, #FAF5E8)',
        paddingTop: 'max(0.25rem, var(--rwr-safe-top, 0px))',
        paddingBottom: 'max(0.375rem, var(--rwr-safe-bottom, 0px))',
        paddingLeft: 'var(--rwr-safe-left, 0px)',
        paddingRight: 'var(--rwr-safe-right, 0px)',
      }}
      className="relative flex-1 min-h-0 w-full h-[100dvh] flex flex-col items-stretch justify-between overflow-hidden box-border"
    >
      {/* 1. الشريط العلوي الموحّد داخل المساحة الفارغة أعلى صفحة المصحف وأسفل شريط الحالة */}
      <header
        dir="rtl"
        data-testid="mushaf-top-bar"
        data-no-dom-translate="true"
        data-no-page-tap="true"
        aria-hidden={!isControlsVisible}
        style={
          isControlsVisible
            ? {
                backgroundColor: 'var(--mushaf-bar-bg, rgba(244, 235, 215, 0.97))',
                borderColor: 'var(--mushaf-bar-border, #C5B58B)',
                color: 'var(--mushaf-meta-text, #263628)',
              }
            : undefined
        }
        className={`shrink-0 overflow-hidden transition-all duration-200 flex flex-wrap sm:flex-nowrap items-center justify-between gap-1.5 sm:gap-2 ${
          isControlsVisible
            ? 'min-h-[44px] py-1.5 px-2.5 sm:px-3.5 mx-2 sm:mx-4 mt-1 mb-0.5 rounded-2xl border opacity-100 visible pointer-events-auto shadow-xs'
            : 'h-0 min-h-0 p-0 m-0 border-0 opacity-0 invisible pointer-events-none'
        }`}
      >
        {/* اليمين: زر رجوع واضح + اسم السورة ورقمها بشكل مدمج */}
        <div className="flex items-center gap-1.5 min-w-0 flex-1 overflow-hidden">
          <button
            type="button"
            data-testid="mushaf-top-back-btn"
            tabIndex={isControlsVisible ? 0 : -1}
            onClick={(e) => {
              e.stopPropagation();
              onBack();
            }}
            title="العودة"
            aria-label="العودة"
            style={{
              backgroundColor: 'var(--mushaf-bar-btn-bg, #FCF8EE)',
              borderColor: 'var(--mushaf-meta-border, #C7AE77)',
              color: 'var(--mushaf-meta-text, #263628)',
            }}
            className="w-[32px] h-[32px] rounded-full border flex items-center justify-center shrink-0 cursor-pointer select-none transition-colors hover:brightness-95 active:scale-95"
          >
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            data-testid="mushaf-top-juz-corner"
            tabIndex={isControlsVisible ? 0 : -1}
            onClick={(e) => {
              e.stopPropagation();
              onOpenJuzModal();
            }}
            title={`${currentJuzVerbal} — اضغط لفتح فهرس الأجزاء`}
            className="hidden sm:inline-flex items-center h-[32px] px-2.5 rounded-xl border text-[12px] font-extrabold whitespace-nowrap shrink-0 cursor-pointer select-none transition-colors hover:brightness-95 active:scale-95"
            style={{
              backgroundColor: 'var(--mushaf-bar-btn-bg, #FCF8EE)',
              borderColor: 'var(--mushaf-meta-border, #C7AE77)',
              color: 'var(--mushaf-meta-text, #263628)',
            }}
          >
            <span className="truncate">{currentJuzVerbal}</span>
          </button>

          <button
            type="button"
            data-testid="mushaf-top-surah-corner"
            tabIndex={isControlsVisible ? 0 : -1}
            onClick={(e) => {
              e.stopPropagation();
              onOpenSurahModal();
            }}
            title={`سورة ${currentSurahName} (${toArabicDigits(currentSurahNumber)}) — اضغط لفتح فهرس السور`}
            className="inline-flex items-center justify-center gap-1 h-[32px] px-2 sm:px-3 rounded-xl border text-[11.5px] sm:text-[13px] font-extrabold min-w-0 flex-1 max-w-[200px] sm:max-w-xs cursor-pointer select-none transition-colors hover:brightness-95 active:scale-95"
            style={{
              backgroundColor: 'var(--mushaf-bar-btn-bg, #FCF8EE)',
              borderColor: 'var(--mushaf-meta-border, #C7AE77)',
              color: 'var(--mushaf-meta-text, #263628)',
            }}
          >
            <span className="font-surah-title text-[12.5px] sm:text-[14.5px] leading-none truncate">
              سورة {currentSurahName}
            </span>
            <span
              dir="ltr"
              data-no-dom-translate="true"
              className="text-[10.5px] font-extrabold opacity-75 shrink-0"
            >
              {toArabicDigits(currentSurahNumber)}
            </span>
          </button>
        </div>

        {/* اليسار: الحزب الحالي + دائرتا (ف) و(س) الصغيرتان */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            data-testid="mushaf-hizb-badge"
            tabIndex={isControlsVisible ? 0 : -1}
            onClick={(e) => {
              e.stopPropagation();
              onOpenHizb();
            }}
            title={hizbFullLabel || `الحزب ${toArabicDigits(hizbNum)}`}
            aria-label={hizbFullLabel || `الحزب ${toArabicDigits(hizbNum)}`}
            className="inline-flex items-center gap-1 h-[32px] px-2 sm:px-2.5 rounded-xl border text-[11px] sm:text-[12px] font-extrabold whitespace-nowrap cursor-pointer select-none transition-colors hover:brightness-95 active:scale-95"
            style={{
              backgroundColor: 'var(--mushaf-bar-btn-bg, #FCF8EE)',
              borderColor: 'var(--mushaf-meta-border, #C7AE77)',
              color: 'var(--mushaf-meta-text, #263628)',
            }}
          >
            <span className="text-[#1B6B3A]">الحزب {toArabicDigits(hizbNum)}</span>
            {quarterFraction && <span className="opacity-80 hidden sm:inline">({quarterFraction})</span>}
          </button>

          {/* دائرة (ف) لفضل السورة */}
          <button
            type="button"
            data-testid="mushaf-top-virtue-btn"
            tabIndex={isControlsVisible ? 0 : -1}
            onClick={(e) => {
              e.stopPropagation();
              onOpenVirtue();
            }}
            title={`فضل سورة ${currentSurahName} (ف)`}
            aria-label={`فضل سورة ${currentSurahName}`}
            style={{
              backgroundColor: 'var(--mushaf-bar-btn-bg, #FCF8EE)',
              borderColor: 'var(--mushaf-meta-border, #C7AE77)',
              color: '#1B6B3A',
            }}
            className="w-[30px] h-[30px] sm:w-[32px] sm:h-[32px] rounded-full border flex items-center justify-center text-[12px] sm:text-[13px] font-extrabold leading-none cursor-pointer select-none hover:brightness-95 active:scale-95 transition-all shrink-0"
          >
            ف
          </button>

          {/* دائرة (س) لسبب النزول */}
          <button
            type="button"
            data-testid="mushaf-top-reason-btn"
            tabIndex={isControlsVisible ? 0 : -1}
            onClick={(e) => {
              e.stopPropagation();
              onOpenReason();
            }}
            title={`سبب نزول سورة ${currentSurahName} (س)`}
            aria-label={`سبب نزول سورة ${currentSurahName}`}
            style={{
              backgroundColor: 'var(--mushaf-bar-btn-bg, #FCF8EE)',
              borderColor: 'var(--mushaf-meta-border, #C7AE77)',
              color: '#1B6B3A',
            }}
            className="w-[30px] h-[30px] sm:w-[32px] sm:h-[32px] rounded-full border flex items-center justify-center text-[12px] sm:text-[13px] font-extrabold leading-none cursor-pointer select-none hover:brightness-95 active:scale-95 transition-all shrink-0"
          >
            س
          </button>
        </div>
      </header>

      {/* 2. منطقة عرض صفحة المصحف الكاملة في المنتصف (تتكيّف تلقائياً مع المساحة الآمنة بين الشريطين) */}
      <div
        data-testid="mushaf-page-stage"
        style={{ containerType: 'size' }}
        className="relative flex-1 min-h-0 w-full flex items-center justify-center overflow-hidden"
      >
        {/* شرائط الفواصل الملونة المعلّقة عند أعلى منطقة الصفحة مباشرةً */}
        {(hasRedRibbon || hasGreenRibbon || hasBlueRibbon) && (
          <div className="absolute top-0 left-3 sm:left-6 z-25 flex items-start gap-1.5 pointer-events-none transition-all duration-200">
            {hasRedRibbon && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenBookmarksSheet();
                }}
                className="pointer-events-auto bg-[#d92d20] text-white w-4.5 h-7 shadow-md rounded-b-md flex items-end justify-center pb-1 transition-transform hover:scale-105 cursor-pointer"
                title="الفاصل الأحمر محفوظ في هذه الصفحة"
              >
                <Bookmark className="w-3 h-3 fill-current" />
              </button>
            )}
            {hasGreenRibbon && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenBookmarksSheet();
                }}
                className="pointer-events-auto bg-[#1b8a4e] text-white w-4.5 h-7 shadow-md rounded-b-md flex items-end justify-center pb-1 transition-transform hover:scale-105 cursor-pointer"
                title="الفاصل الأخضر محفوظ في هذه الصفحة"
              >
                <Bookmark className="w-3 h-3 fill-current" />
              </button>
            )}
            {hasBlueRibbon && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenBookmarksSheet();
                }}
                className="pointer-events-auto bg-[#2563eb] text-white w-4.5 h-7 shadow-md rounded-b-md flex items-end justify-center pb-1 transition-transform hover:scale-105 cursor-pointer"
                title="الفاصل الأزرق محفوظ في هذه الصفحة"
              >
                <Bookmark className="w-3 h-3 fill-current" />
              </button>
            )}
          </div>
        )}
        <div
          ref={pageBoxRef}
          data-mushaf-page="true"
          style={{
            width: `min(100cqw, calc(100cqh * ${croppedAspectWidth} / ${croppedAspectHeight}))`,
            height: `min(100cqh, calc(100cqw * ${croppedAspectHeight} / ${croppedAspectWidth}))`,
            backgroundColor: 'var(--mushaf-bg, #FAF5E8)',
          }}
          className="relative overflow-hidden select-none cursor-pointer transition-colors duration-200"
        >
          {isTarteelMode ? (
            <TarteelTrainingOverlay
              currentPage={currentPage}
              pageAyahs={pageAyahs}
              isLoadingPage={pageAyahs.length === 0}
              isDark={false}
              onExit={onExitTarteel}
              onGoToPage={onGoToPage}
            />
          ) : (
            <div
              dir="ltr"
              data-testid="mushaf-crop-viewport"
              className="relative w-full h-full overflow-hidden"
              style={{ backgroundColor: 'var(--mushaf-bg, #FAF5E8)' }}
            >
              <div
                data-testid="mushaf-crop-canvas"
                className="relative"
                style={{
                  width: `${(100 / pageCrop.keptWidthPct) * 100}%`,
                  height: `${(100 / pageCrop.keptHeightPct) * 100}%`,
                  marginLeft: `-${(pageCrop.leftPct / pageCrop.keptWidthPct) * 100}%`,
                  marginTop: `-${(pageCrop.topPct / pageCrop.keptHeightPct) * 100}%`,
                }}
              >
                {/* طبقة تمييز الآية المحددة أو التي تُتلى الآن (في مصحف المدينة) */}
                {!isShamarliEdition && (
                  <div
                    data-testid="mushaf-ayah-highlight-layer"
                    className="absolute inset-0 pointer-events-none z-10"
                  >
                    {pngOverlaySegments.map((seg) => {
                      const isThisSelected =
                        isHighlightVisible && seg.verseKey === selectedVerseKey;
                      const bmColors = ayahBookmarksMap?.[seg.verseKey] || [];
                      if (!isThisSelected && bmColors.length === 0) return null;
                      const primaryBm = bmColors[0];
                      const bmBg =
                        primaryBm === 'red'
                          ? 'rgba(217, 45, 32, 0.14)'
                          : primaryBm === 'green'
                          ? 'rgba(27, 138, 78, 0.16)'
                          : primaryBm === 'blue'
                          ? 'rgba(37, 99, 235, 0.14)'
                          : undefined;
                      const bmRing =
                        primaryBm === 'red'
                          ? 'inset 0 0 0 1px rgba(217, 45, 32, 0.35)'
                          : primaryBm === 'green'
                          ? 'inset 0 0 0 1px rgba(27, 138, 78, 0.35)'
                          : primaryBm === 'blue'
                          ? 'inset 0 0 0 1px rgba(37, 99, 235, 0.35)'
                          : undefined;
                      return (
                        <div
                          key={seg.key}
                          style={{
                            top: `${seg.topPct}%`,
                            height: `${seg.heightPct}%`,
                            right: `${seg.rightPct}%`,
                            width: `${seg.widthPct}%`,
                            backgroundColor: isThisSelected
                              ? isAudioPlaying
                                ? 'rgba(27, 138, 78, 0.22)'
                                : 'var(--mushaf-highlight, rgba(181, 140, 58, 0.22))'
                              : bmBg,
                            boxShadow: isThisSelected
                              ? isAudioPlaying
                                ? 'inset 0 0 0 1.5px rgba(27, 138, 78, 0.45)'
                                : 'inset 0 0 0 1px rgba(158, 123, 50, 0.42)'
                              : bmRing,
                          }}
                          className="absolute rounded-[6px] transition-all duration-200 ease-out"
                        />
                      );
                    })}
                  </div>
                )}

                {/* صورة صفحة المصحف الأصلية كما هي بدون تغيير النص أو توزيع الأسطر */}
                <img
                  ref={mushafImgRef}
                  key={`${edition.id}-${currentPage}-${pageImageRetry}`}
                  data-testid="mushaf-page-image"
                  src={currentPageImageUrl}
                  alt={`${edition.name} - صفحة ${arabicPageStr}`}
                  referrerPolicy="no-referrer"
                  decoding="async"
                  draggable={false}
                  onLoad={onImageLoad}
                  onError={onImageError}
                  style={{
                    mixBlendMode: 'multiply',
                  }}
                  className={`w-full h-full block object-fill select-none pointer-events-none transition-opacity duration-150 ${
                    pageImageStatus === 'loaded' ? 'opacity-100' : 'opacity-0'
                  }`}
                />

                {/* طبقة النقر على الآيات سطراً بسطر (في مصحف المدينة) */}
                {!isShamarliEdition && pngOverlaySegments.length > 0 && (
                  <div
                    data-testid="mushaf-ayah-tap-overlay"
                    className="absolute inset-0 z-20"
                  >
                    {pngOverlaySegments.map((seg) => (
                      <button
                        key={`tap-${seg.key}`}
                        type="button"
                        data-verse-key={seg.verseKey}
                        data-surah={seg.surahNumber}
                        data-ayah={seg.ayahNumberInSurah}
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleAyah(seg.ayah);
                        }}
                        aria-label={`سورة ${seg.ayah.surah.name} الآية ${toArabicDigits(
                          seg.ayahNumberInSurah
                        )}`}
                        style={{
                          top: `${seg.topPct}%`,
                          height: `${seg.heightPct}%`,
                          right: `${seg.rightPct}%`,
                          width: `${seg.widthPct}%`,
                        }}
                        className="absolute bg-transparent cursor-pointer focus:outline-none"
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* حالة التحميل أو خطأ الاتصال */}
              {pageImageStatus === 'loading' && (
                <div
                  data-testid="mushaf-img-loading"
                  className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-2 pointer-events-none"
                  style={{ backgroundColor: 'var(--mushaf-bg, #FAF5E8)' }}
                >
                  <Loader2 className="w-7 h-7 animate-spin text-[#1B6B3A]" />
                  <span
                    className="text-xs font-bold"
                    style={{ color: 'var(--mushaf-meta-muted, #655432)' }}
                  >
                    جاري تحميل الصفحة {arabicPageStr}...
                  </span>
                </div>
              )}

              {pageImageStatus === 'error' && (
                <div
                  data-testid="mushaf-img-error"
                  className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 p-4 text-center"
                  style={{ backgroundColor: 'var(--mushaf-bg, #FAF5E8)' }}
                >
                  <p
                    className="text-sm font-bold"
                    style={{ color: 'var(--mushaf-ink, #16120C)' }}
                  >
                    تعذّر تحميل صورة الصفحة {arabicPageStr}
                  </p>
                  <button
                    type="button"
                    data-testid="mushaf-img-retry-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRetryImage();
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1B6B3A] hover:bg-[#15552E] text-white text-xs font-extrabold cursor-pointer shadow-sm"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>إعادة المحاولة</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 3. الشريط السفلي الموحّد داخل المساحة الفارغة أسفل صفحة المصحف وفوق شريط التنقل السفلي */}
      <footer
        dir="rtl"
        data-testid="mushaf-bottom-bar"
        data-no-dom-translate="true"
        data-no-page-tap="true"
        aria-hidden={!isControlsVisible}
        style={
          isControlsVisible
            ? {
                backgroundColor: 'var(--mushaf-bar-bg, rgba(244, 235, 215, 0.96))',
                borderColor: 'var(--mushaf-bar-border, #C5B58B)',
                color: 'var(--mushaf-meta-text, #263628)',
              }
            : undefined
        }
        className={`shrink-0 overflow-hidden transition-all duration-200 grid grid-cols-[1fr_auto_1fr] items-center gap-1.5 sm:gap-2 ${
          isControlsVisible
            ? 'min-h-[48px] py-1.5 px-2.5 sm:px-4 mx-2 sm:mx-4 mb-1 mt-0.5 rounded-2xl border opacity-100 visible pointer-events-auto shadow-sm'
            : 'h-0 min-h-0 p-0 m-0 border-0 opacity-0 invisible pointer-events-none'
        }`}
      >
        {/* اليمين: سهم الرجوع + الميكروفون + الصوت */}
        <div className="justify-self-start flex items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            data-testid="mushaf-back-btn"
            tabIndex={isControlsVisible ? 0 : -1}
            onClick={(e) => {
              e.stopPropagation();
              onBack();
            }}
            title="العودة إلى القائمة الرئيسية"
            aria-label="العودة إلى القائمة الرئيسية"
            style={{
              backgroundColor: 'var(--mushaf-bar-btn-bg, #FCF8EE)',
              borderColor: 'var(--mushaf-meta-border, #C7AE77)',
              color: 'var(--mushaf-meta-text, #263628)',
            }}
            className="w-[34px] h-[34px] sm:w-[36px] sm:h-[36px] rounded-full border flex items-center justify-center hover:brightness-95 active:scale-95 transition-all cursor-pointer select-none shadow-2xs shrink-0"
          >
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            data-testid="tarteel-mic-btn"
            tabIndex={isControlsVisible ? 0 : -1}
            onClick={(e) => {
              e.stopPropagation();
              onToggleTarteel();
            }}
            title={
              isTarteelMode
                ? 'إيقاف التلاوة والعودة للصفحة'
                : 'الميكروفون للتلاوة'
            }
            aria-label={isTarteelMode ? 'إيقاف التلاوة' : 'تشغيل الميكروفون للتلاوة'}
            aria-pressed={isTarteelMode}
            style={
              isTarteelMode
                ? undefined
                : {
                    backgroundColor: 'var(--mushaf-bar-btn-bg, #FCF8EE)',
                    borderColor: 'var(--mushaf-meta-border, #C7AE77)',
                    color: '#1B6B3A',
                  }
            }
            className={`w-[34px] h-[34px] sm:w-[36px] sm:h-[36px] rounded-full border flex items-center justify-center transition-all cursor-pointer select-none shadow-2xs active:scale-95 shrink-0 ${
              isTarteelMode
                ? 'bg-[#1B6B3A] border-[#14532D] text-white ring-2 ring-emerald-500/30'
                : 'hover:brightness-95'
            }`}
          >
            {isTarteelMode ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>

          <button
            type="button"
            data-testid="mushaf-audio-btn"
            tabIndex={isControlsVisible ? 0 : -1}
            onClick={(e) => {
              e.stopPropagation();
              onOpenAudio();
            }}
            title="التلاوة الصوتية والقراء"
            aria-label="التلاوة الصوتية والقراء"
            aria-pressed={Boolean(isAudioPlaying)}
            style={
              isAudioPlaying
                ? undefined
                : {
                    backgroundColor: 'var(--mushaf-bar-btn-bg, #FCF8EE)',
                    borderColor: 'var(--mushaf-meta-border, #C7AE77)',
                    color: '#1B6B3A',
                  }
            }
            className={`w-[34px] h-[34px] sm:w-[36px] sm:h-[36px] rounded-full border flex items-center justify-center transition-all cursor-pointer select-none shadow-2xs active:scale-95 shrink-0 ${
              isAudioPlaying
                ? 'bg-[#1B6B3A] border-[#14532D] text-white ring-2 ring-emerald-500/30'
                : 'hover:brightness-95'
            }`}
          >
            <Volume2 className="w-4 h-4" />
          </button>
        </div>

        {/* المنتصف: رقم الصفحة */}
        <button
          type="button"
          data-testid="mushaf-page-oval"
          tabIndex={isControlsVisible ? 0 : -1}
          onClick={(e) => {
            e.stopPropagation();
            onOpenJumpModal();
          }}
          style={{
            backgroundColor: 'var(--mushaf-bar-btn-bg, #FCF8EE)',
            borderColor: 'var(--mushaf-meta-border, #C7AE77)',
            color: 'var(--mushaf-ink, #16120C)',
          }}
          className="justify-self-center inline-flex items-center justify-center min-w-[64px] sm:min-w-[74px] h-[32px] px-3.5 sm:px-4 rounded-full border shadow-2xs cursor-pointer group select-none transition-transform active:scale-95 hover:brightness-95"
          title="اضغط للانتقال إلى صفحة أو البحث"
          aria-label={`صفحة ${arabicPageStr} (${westernPageStr})`}
        >
          <span
            dir="ltr"
            data-no-dom-translate="true"
            style={{
              fontFamily:
                "'Cairo', 'Tajawal', system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
              fontVariantNumeric: 'tabular-nums lining-nums',
              fontFeatureSettings: '"calt" 0, "liga" 0, "clig" 0',
            }}
            className="text-[13.5px] sm:text-[14.5px] font-extrabold leading-none tracking-normal text-[#1B6B3A]"
          >
            {westernPageStr}
          </span>
        </button>

        {/* اليسار: التفسير + الإعدادات والسمات */}
        <div className="justify-self-end flex items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            data-testid="mushaf-tafsir-btn"
            tabIndex={isControlsVisible ? 0 : -1}
            onClick={(e) => {
              e.stopPropagation();
              onOpenTafsir();
            }}
            title="التفسير وعلوم القرآن"
            aria-label="التفسير وعلوم القرآن"
            style={{
              backgroundColor: 'var(--mushaf-bar-btn-bg, #FCF8EE)',
              borderColor: 'var(--mushaf-meta-border, #C7AE77)',
              color: '#1B6B3A',
            }}
            className="w-[34px] h-[34px] sm:w-[36px] sm:h-[36px] rounded-full border flex items-center justify-center hover:brightness-95 active:scale-95 transition-all cursor-pointer select-none shadow-2xs shrink-0"
          >
            <BookOpen className="w-4 h-4" />
          </button>

          <button
            type="button"
            data-testid="mushaf-theme-btn"
            tabIndex={isControlsVisible ? 0 : -1}
            onClick={(e) => {
              e.stopPropagation();
              onOpenThemesModal();
            }}
            title="الإعدادات والسمات وطبعة المصحف"
            aria-label="الإعدادات والسمات وطبعة المصحف"
            style={{
              backgroundColor: 'var(--mushaf-bar-btn-bg, #FCF8EE)',
              borderColor: 'var(--mushaf-meta-border, #C7AE77)',
              color: '#1B6B3A',
            }}
            className="w-[34px] h-[34px] sm:w-[36px] sm:h-[36px] rounded-full border flex items-center justify-center hover:brightness-95 active:scale-95 transition-all cursor-pointer select-none shadow-2xs shrink-0"
          >
            <Palette className="w-4 h-4" />
          </button>

          <button
            type="button"
            data-testid="mushaf-search-btn"
            tabIndex={isControlsVisible ? 0 : -1}
            onClick={(e) => {
              e.stopPropagation();
              onOpenSearch();
            }}
            title="البحث عن آية في القرآن الكريم"
            aria-label="البحث عن آية في القرآن الكريم"
            style={{
              backgroundColor: 'var(--mushaf-bar-btn-bg, #FCF8EE)',
              borderColor: 'var(--mushaf-meta-border, #C7AE77)',
              color: '#1B6B3A',
            }}
            className="w-[34px] h-[34px] sm:w-[36px] sm:h-[36px] rounded-full border flex items-center justify-center hover:brightness-95 active:scale-95 transition-all cursor-pointer select-none shadow-2xs shrink-0"
          >
            <Search className="w-4 h-4" />
          </button>
        </div>
      </footer>
    </div>
  );
};
