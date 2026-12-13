import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Volume2,
  Pause,
  Play,
  Copy,
  Share2,
  X,
  List,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  Search,
  BookOpen,
  Check,
  Heart,
  Bookmark,
  BookmarkPlus,
  SkipBack,
  Pencil,
  Trash2,
  Plus,
  CornerDownLeft,
  Repeat,
  Mic,
  MicOff,
  ArrowRight
} from 'lucide-react';
import {
  IslamicOrnament,
  IslamicArch
} from '../components/IslamicIcons';
import {
  SURAHS_LIST,
  getSurahBannerCirclesMeta,
  getPageSurahBanners
} from '../data/quranData';
import { VirtualList } from '../components/VirtualList';
import { unifiedAudioEngine } from '../utils/unifiedAudioEngine';

const ALL_30_JUZS = Array.from({ length: 30 }, (_, i) => i + 1);
const ALL_604_PAGES = Array.from({ length: 604 }, (_, i) => i + 1);
import {
  LINGUISTIC_OPTIONS,
  LinguisticOption,
  ClassicalTafsirType,
  fetchClassicalTafsir,
  fetchWordMeanings,
  getCachedTafsirSync,
  getCachedWordMeaningsSync,
  preloadPageTafsir,
  getAsbabAlNuzul,
  getAyahIrab,
  stripArabicTashkeel
} from '../data/quranLinguistics';
import {
  RECITERS_LIST,
  QIRAAT_TREE,
  getSurahAudioUrl,
  getReciterAyahOrSurahAudioUrl
} from '../data/recitersData';
import { Reciter, RiwayahItem, Theme } from '../types';
import { sanitizeQuranText, sanitizeIslamicText } from '../utils/arabicTextSanitizer';
import { AyahImageCardModal, SharedAyahItem } from '../components/AyahImageCardModal';
import { QiraatTreeModal } from '../components/QiraatTreeModal';
import { AudioRecitersBottomSheet } from '../components/AudioRecitersBottomSheet';
import { SurahScholarlyModal } from '../components/SurahScholarlyModal';
import { ScholarlyEntryType } from '../data/surahVirtuesAndReasonsDb';
import { apiUrl } from '../utils/apiBase';
import {
  preloadMushafFont,
  useMushafFontReady,
  MUSHAF_FAST_FALLBACK_FONT
} from '../utils/mushafFontLoader';
import { TarteelTrainingOverlay } from '../components/TarteelTrainingOverlay';

export interface BookmarkRecord {
  id: 'red' | 'green' | 'blue' | string;
  colorType: 'red' | 'green' | 'blue';
  title: string;
  colorHex: string;
  bgClass: string;
  borderClass: string;
  textClass: string;
  page: number;
  ayahNumberInSurah: number;
  surahNumber: number;
  surahName: string;
  dateStr: string;
  isCustom?: boolean;
}

export interface FavoriteAyahRecord {
  key: string; // `${surahNumber}:${ayahNumberInSurah}`
  surahNumber: number;
  surahName: string;
  ayahNumberInSurah: number;
  page: number;
  text: string;
  dateStr: string;
}

export interface AyahNoteRecord {
  id: string;
  key: string; // `${surahNumber}:${ayahNumberInSurah}`
  surahNumber: number;
  surahName: string;
  ayahNumberInSurah: number;
  page: number;
  ayahText: string;
  noteText: string;
  updatedAt: string;
}

export interface PageAyah {
  number: number; // global ayah number 1-6236
  numberInSurah: number;
  text: string;
  juz: number;
  hizbQuarter: number;
  surah: {
    number: number;
    name: string;
    englishName: string;
  };
  /** Exact line-by-line Uthmani text map (lineNumber 1..15 -> Uthmani words on that line) */
  byLine?: Record<number, string>;
}

/**
 * Exact Per-Line, Per-Ayah Bounding Segment on the 15-Line Madinah Mushaf Page.
 * Ensures that:
 * - A 1-line Ayah highlights only its exact start-to-end span on that line.
 * - A 2-line or 3-line Ayah highlights each of its line segments without touching neighboring Ayahs.
 * - A short Ayah in the middle of a line highlights ONLY itself and never the rest of the line.
 */
export interface AyahLineSegment {
  key: string;
  verseKey: string; // `${surahNumber}:${ayahNumberInSurah}`
  surahNumber: number;
  ayahNumberInSurah: number;
  lineNumber: number; // 1..15
  topPct: number;
  heightPct: number;
  rightPct: number;
  widthPct: number;
  textUthmani: string;
  ayah: PageAyah;
}

interface MushafViewProps {
  initialPage?: number;
  onBackToSurahList?: () => void;
  onPageChange?: (page: number) => void;
  onPlaySurahAudio?: (
    surahNumber: number,
    surahName: string,
    reciterName: string,
    audioUrl: string
  ) => void;
  isControlsVisible?: boolean;
  onToggleControls?: (visible: boolean) => void;
  theme?: Theme;
}

// Helper to convert western digits to Arabic digits (e.g. 24 -> ٢٤)
export function toArabicDigits(num: number | string): string {
  const arabicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(num).replace(/\d/g, (d) => arabicDigits[parseInt(d, 10)]);
}

/**
 * Canonical Mushaf Page Number Formatter (1 .. 604):
 * Guarantees sequential Western Arabic Numerals (1, 2, 3, 4, 5 ... 604) across all 604 pages,
 * converting any Eastern Arabic-Indic digits if ever present and preventing any ornate circle ligatures.
 */
export function toWesternPageNumber(page: number | string): string {
  const normalized = String(page)
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[^\d]/g, '');
  const parsed = parseInt(normalized, 10);
  const validPage = !isNaN(parsed) ? Math.max(1, Math.min(604, parsed)) : 1;
  return String(validPage);
}

/**
 * Canonical Hizb Number Formatter (1 .. 60):
 * Guarantees clean English Numerals (1, 2, 3, 4 ... 60) across all 604 pages.
 */
export function toEnglishHizbNumber(hizb: number | string): string {
  const normalized = String(hizb)
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[^\d]/g, '');
  const parsed = parseInt(normalized, 10);
  const validHizb = !isNaN(parsed) ? Math.max(1, Math.min(60, parsed)) : 1;
  return String(validHizb);
}

/**
 * Ornate Surah Circle Component (الدائرة الزخرفية لشريط السورة):
 * - Preserves the ornate double-ring golden circle in its exact position and size.
 * - First Circle (right): حرف (ف) ويرمز إلى «فضل السورة».
 * - Second Circle (left): حرف (س) ويرمز إلى «سبب نزول السورة».
 * - Uses an elegant Arabic font in a calm golden color matching the Mushaf.
 */
export const OrnateSurahInfoCircle: React.FC<{
  side: 'right' | 'left';
  revelationLabel?: 'MAKKIYYAH' | 'MADANIYYAH';
  ayatCount?: number;
  isDark: boolean;
  size?: 'sm' | 'md';
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
}> = ({ side, isDark, size = 'sm', onClick }) => {
  const dimClass =
    size === 'md'
      ? 'w-[42px] h-[42px] sm:w-[46px] sm:h-[46px]'
      : 'w-[32px] h-[32px] sm:w-[36px] sm:h-[36px]';
  const letter = side === 'right' ? 'ف' : 'س';
  const titleText = side === 'right' ? 'فضل السورة (ف)' : 'سبب نزول السورة (س)';

  return (
    <button
      type="button"
      dir="rtl"
      data-no-dom-translate="true"
      data-no-page-tap="true"
      data-surah-ornate-circle={side}
      onClick={(e) => {
        e.stopPropagation();
        if (onClick) onClick(e);
      }}
      title={titleText}
      aria-label={titleText}
      className={`relative inline-flex items-center justify-center shrink-0 select-none transition-transform active:scale-95 p-0 m-0 ${
        onClick ? 'cursor-pointer hover:scale-105' : ''
      } ${dimClass}`}
    >
      <svg
        viewBox="0 0 48 48"
        fill="none"
        className={`absolute inset-0 w-full h-full block pointer-events-none ${
          isDark ? 'text-[#c2a46d]' : 'text-[#b3945b]'
        }`}
      >
        <circle
          cx="24"
          cy="24"
          r="22"
          fill={isDark ? '#1c1813' : '#f6efe0'}
          stroke="currentColor"
          strokeWidth="1.7"
        />
        <circle
          cx="24"
          cy="24"
          r="18.5"
          stroke="currentColor"
          strokeWidth="0.95"
          strokeDasharray="2 1.5"
        />
      </svg>
      <span
        style={{
          fontFamily: "'Cairo', 'Tajawal', system-ui, -apple-system, sans-serif",
          lineHeight: 1
        }}
        className={`absolute inset-0 z-10 flex items-center justify-center text-center font-extrabold select-none pointer-events-none ${
          size === 'md'
            ? 'text-[16px] sm:text-[18px]'
            : 'text-[13.5px] sm:text-[15px]'
        } ${isDark ? 'text-[#e3c994]' : 'text-[#6e5227]'}`}
      >
        {letter}
      </span>
    </button>
  );
};

/**
 * Canonical Mushaf Page Number Frame Template (قالب ترقيم صفحات المصحف الأساسي الموحّد لـ 604 صفحة):
 * - Preserves the calm golden geometric rectangle frame as-is.
 * - Completely removes the ornate circular medallions and their decorations.
 * - Renders ONLY the sequential page number in clear Western Arabic Numerals (1, 2, 3 ... 604)
 *   centered dead-center inside the rectangle across all 604 pages.
 */
export const MushafPageNumberBadge: React.FC<{
  page: number;
  isDark: boolean;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
}> = ({ page, isDark, onClick }) => {
  const westernPageStr = toWesternPageNumber(page);
  return (
    <button
      type="button"
      onClick={onClick}
      className="relative inline-flex items-center justify-center w-[92px] sm:w-[102px] h-[32px] sm:h-[34px] cursor-pointer group select-none"
      title="اضغط للانتقال إلى صفحة"
      aria-label={`Page ${westernPageStr}`}
    >
      <svg
        className={`w-full h-full transition-colors ${
          isDark
            ? 'text-[#b99b66] group-hover:text-[#d8bc86]'
            : 'text-[#b39868] group-hover:text-[#8c734b]'
        }`}
        viewBox="0 0 112 34"
        fill="none"
      >
        {/* Outer ornate Islamic geometric rectangular frame ONLY (strictly no circles or stars) */}
        <path
          d="M7 17 L16 4.5 H96 L105 17 L96 29.5 H16 L7 17 Z"
          fill={isDark ? '#1c1914' : '#f6efe0'}
          stroke="currentColor"
          strokeWidth="1.45"
        />
        {/* Subtle geometric diamond finials on right and left tips */}
        <polygon points="7,17 4.5,14.5 2,17 4.5,19.5" fill="currentColor" />
        <polygon points="105,17 107.5,14.5 110,17 107.5,19.5" fill="currentColor" />
      </svg>
      <span
        dir="ltr"
        data-no-dom-translate="true"
        style={{
          fontFamily: "'Cairo', 'Tajawal', system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
          fontVariantNumeric: 'tabular-nums lining-nums',
          fontFeatureSettings: '"calt" 0, "liga" 0, "clig" 0'
        }}
        className={`absolute inset-0 flex items-center justify-center text-center text-[15.5px] sm:text-[16.5px] font-bold leading-none tracking-normal ${
          isDark ? 'text-[#f0e4ca]' : 'text-[#3d311f]'
        }`}
      >
        {westernPageStr}
      </span>
    </button>
  );
};

// Arabic Juz verbal names (الجزء الأول ... الجزء الثلاثون) matching the Madinah Mushaf header
export const ARABIC_JUZ_NAMES: string[] = [
  'الجزء الأول',
  'الجزء الثاني',
  'الجزء الثالث',
  'الجزء الرابع',
  'الجزء الخامس',
  'الجزء السادس',
  'الجزء السابع',
  'الجزء الثامن',
  'الجزء التاسع',
  'الجزء العاشر',
  'الجزء الحادي عشر',
  'الجزء الثاني عشر',
  'الجزء الثالث عشر',
  'الجزء الرابع عشر',
  'الجزء الخامس عشر',
  'الجزء السادس عشر',
  'الجزء السابع عشر',
  'الجزء الثامن عشر',
  'الجزء التاسع عشر',
  'الجزء العشرون',
  'الجزء الحادي والعشرون',
  'الجزء الثاني والعشرون',
  'الجزء الثالث والعشرون',
  'الجزء الرابع والعشرون',
  'الجزء الخامس والعشرون',
  'الجزء السادس والعشرون',
  'الجزء السابع والعشرون',
  'الجزء الثامن والعشرون',
  'الجزء التاسع والعشرون',
  'الجزء الثلاثون'
];

// Canonical 60 Hizbs of the Madinah Mushaf (exact Surah, Ayah, Page, and Juz for each Hizb 1..60)
const MUSHAF_60_HIZBS: Array<{
  hizb: number;
  page: number;
  surah: number;
  ayah: number;
  juz: number;
}> = [
  { hizb: 1, page: 1, surah: 1, ayah: 1, juz: 1 },
  { hizb: 2, page: 11, surah: 2, ayah: 75, juz: 1 },
  { hizb: 3, page: 22, surah: 2, ayah: 142, juz: 2 },
  { hizb: 4, page: 32, surah: 2, ayah: 203, juz: 2 },
  { hizb: 5, page: 42, surah: 2, ayah: 253, juz: 3 },
  { hizb: 6, page: 51, surah: 3, ayah: 15, juz: 3 },
  { hizb: 7, page: 62, surah: 3, ayah: 93, juz: 4 },
  { hizb: 8, page: 72, surah: 3, ayah: 171, juz: 4 },
  { hizb: 9, page: 82, surah: 4, ayah: 24, juz: 5 },
  { hizb: 10, page: 92, surah: 4, ayah: 88, juz: 5 },
  { hizb: 11, page: 102, surah: 4, ayah: 148, juz: 6 },
  { hizb: 12, page: 112, surah: 5, ayah: 27, juz: 6 },
  { hizb: 13, page: 121, surah: 5, ayah: 82, juz: 7 },
  { hizb: 14, page: 132, surah: 6, ayah: 36, juz: 7 },
  { hizb: 15, page: 142, surah: 6, ayah: 111, juz: 8 },
  { hizb: 16, page: 151, surah: 7, ayah: 1, juz: 8 },
  { hizb: 17, page: 162, surah: 7, ayah: 88, juz: 9 },
  { hizb: 18, page: 173, surah: 7, ayah: 171, juz: 9 },
  { hizb: 19, page: 182, surah: 8, ayah: 41, juz: 10 },
  { hizb: 20, page: 192, surah: 9, ayah: 34, juz: 10 },
  { hizb: 21, page: 201, surah: 9, ayah: 93, juz: 11 },
  { hizb: 22, page: 212, surah: 10, ayah: 26, juz: 11 },
  { hizb: 23, page: 222, surah: 11, ayah: 6, juz: 12 },
  { hizb: 24, page: 231, surah: 11, ayah: 84, juz: 12 },
  { hizb: 25, page: 242, surah: 12, ayah: 53, juz: 13 },
  { hizb: 26, page: 252, surah: 13, ayah: 19, juz: 13 },
  { hizb: 27, page: 262, surah: 15, ayah: 1, juz: 14 },
  { hizb: 28, page: 272, surah: 16, ayah: 51, juz: 14 },
  { hizb: 29, page: 282, surah: 17, ayah: 1, juz: 15 },
  { hizb: 30, page: 292, surah: 17, ayah: 99, juz: 15 },
  { hizb: 31, page: 302, surah: 18, ayah: 75, juz: 16 },
  { hizb: 32, page: 312, surah: 20, ayah: 1, juz: 16 },
  { hizb: 33, page: 322, surah: 21, ayah: 1, juz: 17 },
  { hizb: 34, page: 332, surah: 22, ayah: 1, juz: 17 },
  { hizb: 35, page: 342, surah: 23, ayah: 1, juz: 18 },
  { hizb: 36, page: 352, surah: 24, ayah: 21, juz: 18 },
  { hizb: 37, page: 362, surah: 25, ayah: 21, juz: 19 },
  { hizb: 38, page: 371, surah: 26, ayah: 111, juz: 19 },
  { hizb: 39, page: 382, surah: 27, ayah: 56, juz: 20 },
  { hizb: 40, page: 392, surah: 28, ayah: 51, juz: 20 },
  { hizb: 41, page: 402, surah: 29, ayah: 46, juz: 21 },
  { hizb: 42, page: 413, surah: 31, ayah: 22, juz: 21 },
  { hizb: 43, page: 422, surah: 33, ayah: 31, juz: 22 },
  { hizb: 44, page: 431, surah: 34, ayah: 24, juz: 22 },
  { hizb: 45, page: 442, surah: 36, ayah: 28, juz: 23 },
  { hizb: 46, page: 451, surah: 37, ayah: 145, juz: 23 },
  { hizb: 47, page: 462, surah: 39, ayah: 32, juz: 24 },
  { hizb: 48, page: 472, surah: 40, ayah: 41, juz: 24 },
  { hizb: 49, page: 482, surah: 41, ayah: 47, juz: 25 },
  { hizb: 50, page: 491, surah: 43, ayah: 24, juz: 25 },
  { hizb: 51, page: 502, surah: 46, ayah: 1, juz: 26 },
  { hizb: 52, page: 513, surah: 48, ayah: 18, juz: 26 },
  { hizb: 53, page: 522, surah: 51, ayah: 31, juz: 27 },
  { hizb: 54, page: 531, surah: 55, ayah: 1, juz: 27 },
  { hizb: 55, page: 542, surah: 58, ayah: 1, juz: 28 },
  { hizb: 56, page: 553, surah: 62, ayah: 1, juz: 28 },
  { hizb: 57, page: 562, surah: 67, ayah: 1, juz: 29 },
  { hizb: 58, page: 572, surah: 72, ayah: 1, juz: 29 },
  { hizb: 59, page: 582, surah: 78, ayah: 1, juz: 30 },
  { hizb: 60, page: 591, surah: 87, ayah: 1, juz: 30 }
];

function getArabicDate(): string {
  try {
    const today = new Date();
    const y = today.getFullYear();
    const m = today.getMonth() + 1;
    const d = today.getDate();
    return `${toArabicDigits(y)}/${toArabicDigits(m)}/${toArabicDigits(d)}`;
  } catch {
    return '٢٠٢٦/٩/٦';
  }
}

const DEFAULT_COLORED_BOOKMARKS: Record<'red' | 'green' | 'blue', BookmarkRecord> = {
  red: {
    id: 'red',
    colorType: 'red',
    title: 'الفاصل الأحمر',
    colorHex: '#d92d20',
    bgClass: 'bg-rose-500/20 text-rose-300 border-rose-500',
    borderClass: 'border-rose-500',
    textClass: 'text-rose-600',
    page: 100,
    ayahNumberInSurah: 135,
    surahNumber: 4,
    surahName: 'النساء',
    dateStr: '٢٠٢٦/٩/٦'
  },
  green: {
    id: 'green',
    colorType: 'green',
    title: 'الفاصل الأخضر',
    colorHex: '#1b8a4e',
    bgClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500',
    borderClass: 'border-emerald-500',
    textClass: 'text-emerald-600',
    page: 504,
    ayahNumberInSurah: 15,
    surahNumber: 46,
    surahName: 'الأحقاف',
    dateStr: '٢٠٢٦/٩/٦'
  },
  blue: {
    id: 'blue',
    colorType: 'blue',
    title: 'الفاصل الأزرق',
    colorHex: '#2563eb',
    bgClass: 'bg-blue-500/20 text-blue-300 border-blue-500',
    borderClass: 'border-blue-500',
    textClass: 'text-blue-600',
    page: 293,
    ayahNumberInSurah: 1,
    surahNumber: 18,
    surahName: 'الكهف',
    dateStr: '٢٠٢٦/٩/٦'
  }
};

// ============================================================================
// PREBUNDLED INSTANT MUSHAF PAGES WITH EXACT KING FAHD COMPLEX LINE COORDINATES
// (Pages 1, 24, 504, 604 load in 0ms with 100% exact word & line coordinates)
// ============================================================================
const PREBUNDLED_MUSHAF_PAGES: Record<number, PageAyah[]> = {
  1: [
    {
      number: 1,
      numberInSurah: 1,
      text: 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ',
      juz: 1,
      hizbQuarter: 1,
      surah: { number: 1, name: 'الفاتحة', englishName: 'Al-Fatiha' },
      byLine: { 2: 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ ١' }
    },
    {
      number: 2,
      numberInSurah: 2,
      text: 'ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَـٰلَمِينَ',
      juz: 1,
      hizbQuarter: 1,
      surah: { number: 1, name: 'الفاتحة', englishName: 'Al-Fatiha' },
      byLine: { 3: 'ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَـٰلَمِينَ ٢' }
    },
    {
      number: 3,
      numberInSurah: 3,
      text: 'ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ',
      juz: 1,
      hizbQuarter: 1,
      surah: { number: 1, name: 'الفاتحة', englishName: 'Al-Fatiha' },
      byLine: { 4: 'ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ ٣' }
    },
    {
      number: 4,
      numberInSurah: 4,
      text: 'مَـٰلِكِ يَوْمِ ٱلدِّينِ',
      juz: 1,
      hizbQuarter: 1,
      surah: { number: 1, name: 'الفاتحة', englishName: 'Al-Fatiha' },
      byLine: { 4: 'مَـٰلِكِ يَوْمِ ٱلدِّينِ ٤' }
    },
    {
      number: 5,
      numberInSurah: 5,
      text: 'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ',
      juz: 1,
      hizbQuarter: 1,
      surah: { number: 1, name: 'الفاتحة', englishName: 'Al-Fatiha' },
      byLine: { 5: 'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ ٥' }
    },
    {
      number: 6,
      numberInSurah: 6,
      text: 'ٱهْدِنَا ٱلصِّرَٰطَ ٱلْمُسْتَقِيمَ',
      juz: 1,
      hizbQuarter: 1,
      surah: { number: 1, name: 'الفاتحة', englishName: 'Al-Fatiha' },
      byLine: { 5: 'ٱهْدِنَا', 6: 'ٱلصِّرَٰطَ ٱلْمُسْتَقِيمَ ٦' }
    },
    {
      number: 7,
      numberInSurah: 7,
      text: 'صِرَٰطَ ٱلَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ ٱلْمَغْضُوبِ عَلَيْهِمْ وَلَا ٱلضَّآلِّينَ',
      juz: 1,
      hizbQuarter: 1,
      surah: { number: 1, name: 'الفاتحة', englishName: 'Al-Fatiha' },
      byLine: {
        6: 'صِرَٰطَ ٱلَّذِينَ أَنْعَمْتَ',
        7: 'عَلَيْهِمْ غَيْرِ ٱلْمَغْضُوبِ عَلَيْهِمْ',
        8: 'وَلَا ٱلضَّآلِّينَ ٧'
      }
    }
  ],
  24: [
    {
      number: 161,
      numberInSurah: 154,
      text: 'وَلَا تَقُولُوا۟ لِمَن يُقْتَلُ فِى سَبِيلِ ٱللَّهِ أَمْوَٰتٌۢ ۚ بَلْ أَحْيَآءٌۭ وَلَـٰكِن لَّا تَشْعُرُونَ',
      juz: 2,
      hizbQuarter: 10,
      surah: { number: 2, name: 'البقرة', englishName: 'Al-Baqara' },
      byLine: {
        1: 'وَلَا تَقُولُوا۟ لِمَن يُقْتَلُ فِى سَبِيلِ ٱللَّهِ أَمْوَٰتٌۢ ۚ بَلْ أَحْيَآءٌۭ وَلَـٰكِن',
        2: 'لَّا تَشْعُرُونَ ١٥٤'
      }
    },
    {
      number: 162,
      numberInSurah: 155,
      text: 'وَلَنَبْلُوَنَّكُم بِشَىْءٍۢ مِّنَ ٱلْخَوْفِ وَٱلْجُوعِ وَنَقْصٍۢ مِّنَ ٱلْأَمْوَٰلِ وَٱلْأَنفُسِ وَٱلثَّمَرَٰتِ ۗ وَبَشِّرِ ٱلصَّـٰبِرِينَ',
      juz: 2,
      hizbQuarter: 10,
      surah: { number: 2, name: 'البقرة', englishName: 'Al-Baqara' },
      byLine: {
        2: 'وَلَنَبْلُوَنَّكُم بِشَىْءٍۢ مِّنَ ٱلْخَوْفِ وَٱلْجُوعِ',
        3: 'وَنَقْصٍۢ مِّنَ ٱلْأَمْوَٰلِ وَٱلْأَنفُسِ وَٱلثَّمَرَٰتِ ۗ وَبَشِّرِ ٱلصَّـٰبِرِينَ ١٥٥'
      }
    },
    {
      number: 163,
      numberInSurah: 156,
      text: 'ٱلَّذِينَ إِذَآ أَصَـٰبَتْهُم مُّصِيبَةٌۭ قَالُوٓا۟ إِنَّا لِلَّهِ وَإِنَّآ إِلَيْهِ رَٰجِعُونَ',
      juz: 2,
      hizbQuarter: 10,
      surah: { number: 2, name: 'البقرة', englishName: 'Al-Baqara' },
      byLine: {
        4: 'ٱلَّذِينَ إِذَآ أَصَـٰبَتْهُم مُّصِيبَةٌۭ قَالُوٓا۟ إِنَّا لِلَّهِ وَإِنَّآ إِلَيْهِ رَٰجِعُونَ ١٥٦'
      }
    },
    {
      number: 164,
      numberInSurah: 157,
      text: 'أُو۟لَـٰٓئِكَ عَلَيْهِمْ صَلَوَٰتٌۭ مِّن رَّبِّهِمْ وَرَحْمَةٌۭ ۖ وَأُو۟لَـٰٓئِكَ هُمُ ٱلْمُهْتَدُونَ',
      juz: 2,
      hizbQuarter: 10,
      surah: { number: 2, name: 'البقرة', englishName: 'Al-Baqara' },
      byLine: {
        5: 'أُو۟لَـٰٓئِكَ عَلَيْهِمْ صَلَوَٰتٌۭ مِّن رَّبِّهِمْ وَرَحْمَةٌۭ ۖ وَأُو۟لَـٰٓئِكَ',
        6: 'هُمُ ٱلْمُهْتَدُونَ ١٥٧'
      }
    },
    {
      number: 165,
      numberInSurah: 158,
      text: 'إِنَّ ٱلصَّفَا وَٱلْمَرْوَةَ مِن شَعَآئِرِ ٱللَّهِ ۖ فَمَنْ حَجَّ ٱلْبَيْتَ أَوِ ٱعْتَمَرَ فَلَا جُنَاحَ عَلَيْهِ أَن يَطَّوَّفَ بِهِمَا ۚ وَمَن تَطَوَّعَ خَيْرًۭا فَإِنَّ ٱللَّهَ شَاكِرٌ عَلِيمٌ',
      juz: 2,
      hizbQuarter: 11,
      surah: { number: 2, name: 'البقرة', englishName: 'Al-Baqara' },
      byLine: {
        6: '۞ إِنَّ ٱلصَّفَا وَٱلْمَرْوَةَ مِن شَعَآئِرِ ٱللَّهِ ۖ',
        7: 'فَمَنْ حَجَّ ٱلْبَيْتَ أَوِ ٱعْتَمَرَ فَلَا جُنَاحَ عَلَيْهِ أَن يَطَّوَّفَ',
        8: 'بِهِمَا ۚ وَمَن تَطَوَّعَ خَيْرًۭا فَإِنَّ ٱللَّهَ شَاكِرٌ عَلِيمٌ ١٥٨'
      }
    },
    {
      number: 166,
      numberInSurah: 159,
      text: 'إِنَّ ٱلَّذِينَ يَكْتُمُونَ مَآ أَنزَلْنَا مِنَ ٱلْبَيِّنَـٰتِ وَٱلْهُدَىٰ مِنۢ بَعْدِ مَا بَيَّنَّـٰهُ لِلنَّاسِ فِى ٱلْكِتَـٰبِ ۙ أُو۟لَـٰٓئِكَ يَلْعَنُهُمُ ٱللَّهُ وَيَلْعَنُهُمُ ٱللَّـٰعِنُونَ',
      juz: 2,
      hizbQuarter: 11,
      surah: { number: 2, name: 'البقرة', englishName: 'Al-Baqara' },
      byLine: {
        8: 'إِنَّ ٱلَّذِينَ',
        9: 'يَكْتُمُونَ مَآ أَنزَلْنَا مِنَ ٱلْبَيِّنَـٰتِ وَٱلْهُدَىٰ مِنۢ بَعْدِ مَا بَيَّنَّـٰهُ',
        10: 'لِلنَّاسِ فِى ٱلْكِتَـٰبِ ۙ أُو۟لَـٰٓئِكَ يَلْعَنُهُمُ ٱللَّهُ وَيَلْعَنُهُمُ ٱللَّـٰعِنُونَ ١٥٩'
      }
    },
    {
      number: 167,
      numberInSurah: 160,
      text: 'إِلَّا ٱلَّذِينَ تَابُوا۟ وَأَصْلَحُوا۟ وَبَيَّنُوا۟ فَأُو۟لَـٰٓئِكَ أَتُوبُ عَلَيْهِمْ ۚ وَأَنَا ٱلتَّوَّابُ ٱلرَّحِيمُ',
      juz: 2,
      hizbQuarter: 11,
      surah: { number: 2, name: 'البقرة', englishName: 'Al-Baqara' },
      byLine: {
        11: 'إِلَّا ٱلَّذِينَ تَابُوا۟ وَأَصْلَحُوا۟ وَبَيَّنُوا۟ فَأُو۟لَـٰٓئِكَ أَتُوبُ',
        12: 'عَلَيْهِمْ ۚ وَأَنَا ٱلتَّوَّابُ ٱلرَّحِيمُ ١٦٠'
      }
    },
    {
      number: 168,
      numberInSurah: 161,
      text: 'إِنَّ ٱلَّذِينَ كَفَرُوا۟ وَمَاتُوا۟ وَهُمْ كُفَّارٌ أُو۟لَـٰٓئِكَ عَلَيْهِمْ لَعْنَةُ ٱللَّهِ وَٱلْمَلَـٰٓئِكَةِ وَٱلنَّاسِ أَجْمَعِينَ',
      juz: 2,
      hizbQuarter: 11,
      surah: { number: 2, name: 'البقرة', englishName: 'Al-Baqara' },
      byLine: {
        12: 'إِنَّ ٱلَّذِينَ كَفَرُوا۟ وَمَاتُوا۟ وَهُمْ',
        13: 'كُفَّارٌ أُو۟لَـٰٓئِكَ عَلَيْهِمْ لَعْنَةُ ٱللَّهِ وَٱلْمَلَـٰٓئِكَةِ وَٱلنَّاسِ أَجْمَعِينَ ١٦١'
      }
    },
    {
      number: 169,
      numberInSurah: 162,
      text: 'خَـٰلِدِينَ فِيهَا ۖ لَا يُخَفَّفُ عَنْهُمُ ٱلْعَذَابُ وَلَا هُمْ يُنظَرُونَ',
      juz: 2,
      hizbQuarter: 11,
      surah: { number: 2, name: 'البقرة', englishName: 'Al-Baqara' },
      byLine: {
        14: 'خَـٰلِدِينَ فِيهَا ۖ لَا يُخَفَّفُ عَنْهُمُ ٱلْعَذَابُ وَلَا هُمْ يُنظَرُونَ ١٦٢'
      }
    },
    {
      number: 170,
      numberInSurah: 163,
      text: 'وَإِلَـٰهُكُمْ إِلَـٰهٌۭ وَٰحِدٌۭ ۖ لَّآ إِلَـٰهَ إِلَّا هُوَ ٱلرَّحْمَـٰنُ ٱلرَّحِيمُ',
      juz: 2,
      hizbQuarter: 11,
      surah: { number: 2, name: 'البقرة', englishName: 'Al-Baqara' },
      byLine: {
        15: 'وَإِلَـٰهُكُمْ إِلَـٰهٌۭ وَٰحِدٌۭ ۖ لَّآ إِلَـٰهَ إِلَّا هُوَ ٱلرَّحْمَـٰنُ ٱلرَّحِيمُ ١٦٣'
      }
    }
  ],
  504: [
    {
      number: 4525,
      numberInSurah: 15,
      text: 'وَوَصَّيْنَا ٱلْإِنسَـٰنَ بِوَٰلِدَيْهِ إِحْسَـٰنًا ۖ حَمَلَتْهُ أُمُّهُۥ كُرْهًۭا وَوَضَعَتْهُ كُرْهًۭا ۖ وَحَمْلُهُۥ وَفِصَـٰلُهُۥ ثَلَـٰثُونَ شَهْرًا ۚ حَتَّىٰٓ إِذَا بَلَغَ أَشُدَّهُۥ وَبَلَغَ أَرْبَعِينَ سَنَةًۭ قَالَ رَبِّ أَوْزِعْنِىٓ أَنْ أَشْكُرَ نِعْمَتَكَ ٱلَّتِىٓ أَنْعَمْتَ عَلَىَّ وَعَلَىٰ وَٰلِدَىَّ وَأَنْ أَعْمَلَ صَـٰلِحًۭا تَرْضَىٰهُ وَأَصْلِحْ لِى فِى ذُرِّيَّتِىٓ ۖ إِنِّى تُبْتُ إِلَيْكَ وَإِنِّى مِنَ ٱلْمُسْلِمِينَ',
      juz: 26,
      hizbQuarter: 201,
      surah: { number: 46, name: 'الأحقاف', englishName: 'Al-Ahqaf' },
      byLine: {
        1: 'وَوَصَّيْنَا ٱلْإِنسَـٰنَ بِوَٰلِدَيْهِ إِحْسَـٰنًا ۖ حَمَلَتْهُ أُمُّهُۥ كُرْهًۭا وَوَضَعَتْهُ',
        2: 'كُرْهًۭا ۖ وَحَمْلُهُۥ وَفِصَـٰلُهُۥ ثَلَـٰثُونَ شَهْرًا ۚ حَتَّىٰٓ إِذَا بَلَغَ أَشُدَّهُۥ وَبَلَغَ',
        3: 'أَرْبَعِينَ سَنَةًۭ قَالَ رَبِّ أَوْزِعْنِىٓ أَنْ أَشْكُرَ نِعْمَتَكَ ٱلَّتِىٓ أَنْعَمْتَ',
        4: 'عَلَىَّ وَعَلَىٰ وَٰلِدَىَّ وَأَنْ أَعْمَلَ صَـٰلِحًۭا تَرْضَىٰهُ وَأَصْلِحْ لِى فِى',
        5: 'ذُرِّيَّتِىٓ ۖ إِنِّى تُبْتُ إِلَيْكَ وَإِنِّى مِنَ ٱلْمُسْلِمِينَ ١٥'
      }
    },
    {
      number: 4526,
      numberInSurah: 16,
      text: 'أُو۟لَـٰٓئِكَ ٱلَّذِينَ نَتَقَبَّلُ عَنْهُمْ أَحْسَنَ مَا عَمِلُوا۟ وَنَتَجَاوَزُ عَن سَيِّـَٔاتِهِمْ فِىٓ أَصْحَـٰبِ ٱلْجَنَّةِ ۖ وَعْدَ ٱلصِّدْقِ ٱلَّذِى كَانُوا۟ يُوعَدُونَ',
      juz: 26,
      hizbQuarter: 201,
      surah: { number: 46, name: 'الأحقاف', englishName: 'Al-Ahqaf' },
      byLine: {
        5: 'أُو۟لَـٰٓئِكَ ٱلَّذِينَ',
        6: 'نَتَقَبَّلُ عَنْهُمْ أَحْسَنَ مَا عَمِلُوا۟ وَنَتَجَاوَزُ عَن سَيِّـَٔاتِهِمْ فِىٓ أَصْحَـٰبِ',
        7: 'ٱلْجَنَّةِ ۖ وَعْدَ ٱلصِّدْقِ ٱلَّذِى كَانُوا۟ يُوعَدُونَ ١٦'
      }
    },
    {
      number: 4527,
      numberInSurah: 17,
      text: 'وَٱلَّذِى قَالَ لِوَٰلِدَيْهِ أُفٍّۢ لَّكُمَآ أَتَعِدَانِنِىٓ أَنْ أُخْرَجَ وَقَدْ خَلَتِ ٱلْقُرُونُ مِن قَبْلِى وَهُمَا يَسْتَغِيثَانِ ٱللَّهَ وَيْلَكَ ءَامِنْ إِنَّ وَعْدَ ٱللَّهِ حَقٌّۭ فَيَقُولُ مَا هَـٰذَآ إِلَّآ أَسَـٰطِيرُ ٱلْأَوَّلِينَ',
      juz: 26,
      hizbQuarter: 201,
      surah: { number: 46, name: 'الأحقاف', englishName: 'Al-Ahqaf' },
      byLine: {
        7: 'وَٱلَّذِى قَالَ',
        8: 'لِوَٰلِدَيْهِ أُفٍّۢ لَّكُمَآ أَتَعِدَانِنِىٓ أَنْ أُخْرَجَ وَقَدْ خَلَتِ ٱلْقُرُونُ مِن',
        9: 'قَبْلِى وَهُمَا يَسْتَغِيثَانِ ٱللَّهَ وَيْلَكَ ءَامِنْ إِنَّ وَعْدَ ٱللَّهِ حَقٌّۭ فَيَقُولُ',
        10: 'مَا هَـٰذَآ إِلَّآ أَسَـٰطِيرُ ٱلْأَوَّلِينَ ١٧'
      }
    },
    {
      number: 4528,
      numberInSurah: 18,
      text: 'أُو۟لَـٰٓئِكَ ٱلَّذِينَ حَقَّ عَلَيْهِمُ ٱلْقَوْلُ فِىٓ أُمَمٍۢ قَدْ خَلَتْ مِن قَبْلِهِم مِّنَ ٱلْجِنِّ وَٱلْإِنسِ ۖ إِنَّهُمْ كَانُوا۟ خَـٰسِرِينَ',
      juz: 26,
      hizbQuarter: 201,
      surah: { number: 46, name: 'الأحقاف', englishName: 'Al-Ahqaf' },
      byLine: {
        10: 'أُو۟لَـٰٓئِكَ ٱلَّذِينَ حَقَّ عَلَيْهِمُ',
        11: 'ٱلْقَوْلُ فِىٓ أُمَمٍۢ قَدْ خَلَتْ مِن قَبْلِهِم مِّنَ ٱلْجِنِّ وَٱلْإِنسِ ۖ إِنَّهُمْ كَانُوا۟',
        12: 'خَـٰسِرِينَ ١٨'
      }
    },
    {
      number: 4529,
      numberInSurah: 19,
      text: 'وَلِكُلٍّۢ دَرَجَـٰتٌۭ مِّمَّا عَمِلُوا۟ ۖ وَلِيُوَفِّيَهُمْ أَعْمَـٰلَهُمْ وَهُمْ لَا يُظْلَمُونَ',
      juz: 26,
      hizbQuarter: 201,
      surah: { number: 46, name: 'الأحقاف', englishName: 'Al-Ahqaf' },
      byLine: {
        12: 'وَلِكُلٍّۢ دَرَجَـٰتٌۭ مِّمَّا عَمِلُوا۟ ۖ وَلِيُوَفِّيَهُمْ أَعْمَـٰلَهُمْ وَهُمْ',
        13: 'لَا يُظْلَمُونَ ١٩'
      }
    },
    {
      number: 4530,
      numberInSurah: 20,
      text: 'وَيَوْمَ يُعْرَضُ ٱلَّذِينَ كَفَرُوا۟ عَلَى ٱلنَّارِ أَذْهَبْتُمْ طَيِّبَـٰتِكُمْ فِى حَيَاتِكُمُ ٱلدُّنْيَا وَٱسْتَمْتَعْتُم بِهَا فَٱلْيَوْمَ تُجْزَوْنَ عَذَابَ ٱلْهُونِ بِمَا كُنتُمْ تَسْتَكْبِرُونَ فِى ٱلْأَرْضِ بِغَيْرِ ٱلْحَقِّ وَبِمَا كُنتُمْ تَفْسُقُونَ',
      juz: 26,
      hizbQuarter: 201,
      surah: { number: 46, name: 'الأحقاف', englishName: 'Al-Ahqaf' },
      byLine: {
        13: 'وَيَوْمَ يُعْرَضُ ٱلَّذِينَ كَفَرُوا۟ عَلَى ٱلنَّارِ أَذْهَبْتُمْ طَيِّبَـٰتِكُمْ',
        14: 'فِى حَيَاتِكُمُ ٱلدُّنْيَا وَٱسْتَمْتَعْتُم بِهَا فَٱلْيَوْمَ تُجْزَوْنَ عَذَابَ ٱلْهُونِ',
        15: 'بِمَا كُنتُمْ تَسْتَكْبِرُونَ فِى ٱلْأَرْضِ بِغَيْرِ ٱلْحَقِّ وَبِمَا كُنتُمْ تَفْسُقُونَ ٢٠'
      }
    }
  ],
  505: [
    {
      number: 4531,
      numberInSurah: 21,
      text: '۞ وَٱذْكُرْ أَخَا عَادٍ إِذْ أَنذَرَ قَوْمَهُۥ بِٱلْأَحْقَافِ وَقَدْ خَلَتِ ٱلنُّذُرُ مِنۢ بَيْنِ يَدَيْهِ وَمِنْ خَلْفِهِۦٓ أَلَّا تَعْبُدُوٓا۟ إِلَّا ٱللَّهَ إِنِّىٓ أَخَافُ عَلَيْكُمْ عَذَابَ يَوْمٍ عَظِيمٍ',
      juz: 26,
      hizbQuarter: 202,
      surah: { number: 46, name: 'الأحقاف', englishName: 'Al-Ahqaf' },
      byLine: {
        1: '۞ وَٱذْكُرْ أَخَا عَادٍ إِذْ أَنذَرَ قَوْمَهُۥ بِٱلْأَحْقَافِ وَقَدْ خَلَتِ ٱلنُّذُرُ',
        2: 'مِنۢ بَيْنِ يَدَيْهِ وَمِنْ خَلْفِهِۦٓ أَلَّا تَعْبُدُوٓا۟ إِلَّا ٱللَّهَ إِنِّىٓ أَخَافُ عَلَيْكُمْ',
        3: 'عَذَابَ يَوْمٍ عَظِيمٍ ٢١'
      }
    },
    {
      number: 4532,
      numberInSurah: 22,
      text: 'قَالُوٓا۟ أَجِئْتَنَا لِتَأْفِكَنَا عَنْ ءَالِهَتِنَا فَأْتِنَا بِمَا تَعِدُنَآ إِن كُنتَ مِنَ ٱلصَّـٰدِقِينَ',
      juz: 26,
      hizbQuarter: 202,
      surah: { number: 46, name: 'الأحقاف', englishName: 'Al-Ahqaf' },
      byLine: {
        3: 'قَالُوٓا۟ أَجِئْتَنَا لِتَأْفِكَنَا عَنْ ءَالِهَتِنَا فَأْتِنَا',
        4: 'بِمَا تَعِدُنَآ إِن كُنتَ مِنَ ٱلصَّـٰدِقِينَ ٢٢'
      }
    },
    {
      number: 4533,
      numberInSurah: 23,
      text: 'قَالَ إِنَّمَا ٱلْعِلْمُ عِندَ ٱللَّهِ وَأُبَلِّغُكُم مَّآ أُرْسِلْتُ بِهِۦ وَلَـٰكِنِّىٓ أَرَىٰكُمْ قَوْمًا تَجْهَلُونَ',
      juz: 26,
      hizbQuarter: 202,
      surah: { number: 46, name: 'الأحقاف', englishName: 'Al-Ahqaf' },
      byLine: {
        4: 'قَالَ إِنَّمَا ٱلْعِلْمُ عِندَ ٱللَّهِ',
        5: 'وَأُبَلِّغُكُم مَّآ أُرْسِلْتُ بِهِۦ وَلَـٰكِنِّىٓ أَرَىٰكُمْ قَوْمًا تَجْهَلُونَ ٢٣'
      }
    },
    {
      number: 4534,
      numberInSurah: 24,
      text: 'فَلَمَّا رَأَوْهُ عَارِضًا مُّسْتَقْبِلَ أَوْدِيَتِهِمْ قَالُوا۟ هَـٰذَا عَارِضٌ مُّمْنطِرُنَا ۚ بَلْ هُوَ مَا ٱسْتَعْجَلْتُم بِهِۦ ۖ رِيحٌ فِيهَا عَذَابٌ أَلِيمٌ',
      juz: 26,
      hizbQuarter: 202,
      surah: { number: 46, name: 'الأحقاف', englishName: 'Al-Ahqaf' },
      byLine: {
        5: 'فَلَمَّا',
        6: 'رَأَوْهُ عَارِضًا مُّسْتَقْبِلَ أَوْدِيَتِهِمْ قَالُوا۟ هَـٰذَا عَارِضٌ مُّمْنطِرُنَا ۚ',
        7: 'بَلْ هُوَ مَا ٱسْتَعْجَلْتُم بِهِۦ ۖ رِيحٌ فِيهَا عَذَابٌ أَلِيمٌ ٢٤'
      }
    },
    {
      number: 4535,
      numberInSurah: 25,
      text: 'تُدَمِّرُ كُلَّ شَىْءٍۭ بِأَمْرِ رَبِّهَا فَأَصْبَحُوا۟ لَا يُرَىٰٓ إِلَّا مَسَـٰكِنُهُمْ ۚ كَذَٰلِكَ نَجْزِى ٱلْقَوْمَ ٱلْمُجْرِمِينَ',
      juz: 26,
      hizbQuarter: 202,
      surah: { number: 46, name: 'الأحقاف', englishName: 'Al-Ahqaf' },
      byLine: {
        7: 'تُدَمِّرُ كُلَّ',
        8: 'شَىْءٍۭ بِأَمْرِ رَبِّهَا فَأَصْبَحُوا۟ لَا يُرَىٰٓ إِلَّا مَسَـٰكِنُهُمْ ۚ كَذَٰلِكَ نَجْزِى',
        9: 'ٱلْقَوْمَ ٱلْمُجْرِمِينَ ٢٥'
      }
    },
    {
      number: 4536,
      numberInSurah: 26,
      text: 'وَلَقَدْ مَكَّنَّـٰهُمْ فِيمَآ إِن مَّكَّنَّـٰكُمْ فِيهِ وَجَعَلْنَا لَهُمْ سَمْعًا وَأَبْصَـٰرًا وَأَفْـِٔدَةً فَمَآ أَغْنَىٰ عَنْهُمْ سَمْعُهُمْ وَلَآ أَبْصَـٰرُهُمْ وَلَآ أَفْـِٔدَتُهُم مِّن شَىْءٍ إِذْ كَانُوا۟ يَجْحَدُونَ بِـَٔايَـٰتِ ٱللَّهِ وَحَاقَ بِهِم مَّا كَانُوا۟ بِهِۦ يَسْتَهْزِءُونَ',
      juz: 26,
      hizbQuarter: 202,
      surah: { number: 46, name: 'الأحقاف', englishName: 'Al-Ahqaf' },
      byLine: {
        9: 'وَلَقَدْ مَكَّنَّـٰهُمْ فِيمَآ إِن مَّكَّنَّـٰكُمْ فِيهِ',
        10: 'وَجَعَلْنَا لَهُمْ سَمْعًا وَأَبْصَـٰرًا وَأَفْـِٔدَةً فَمَآ أَغْنَىٰ عَنْهُمْ سَمْعُهُمْ',
        11: 'وَلَآ أَبْصَـٰرُهُمْ وَلَآ أَفْـِٔدَتُهُم مِّن شَىْءٍ إِذْ كَانُوا۟ يَجْحَدُونَ بِـَٔايَـٰتِ',
        12: 'ٱللَّهِ وَحَاقَ بِهِم مَّا كَانُوا۟ بِهِۦ يَسْتَهْزِءُونَ ٢٦'
      }
    },
    {
      number: 4537,
      numberInSurah: 27,
      text: 'وَلَقَدْ أَهْلَكْنَا مَا حَوْلَكُم مِّنَ ٱلْقُرَىٰ وَصَرَّفْنَا ٱلْـَٔايَـٰتِ لَعَلَّهُمْ يَرْجِعُونَ',
      juz: 26,
      hizbQuarter: 202,
      surah: { number: 46, name: 'الأحقاف', englishName: 'Al-Ahqaf' },
      byLine: {
        12: 'وَلَقَدْ أَهْلَكْنَا',
        13: 'مَا حَوْلَكُم مِّنَ ٱلْقُرَىٰ وَصَرَّفْنَا ٱلْـَٔايَـٰتِ لَعَلَّهُمْ يَرْجِعُونَ ٢٧'
      }
    },
    {
      number: 4538,
      numberInSurah: 28,
      text: 'فَلَوْلَا نَصَرَهُمُ ٱلَّذِينَ ٱتَّخَذُوا۟ مِن دُونِ ٱللَّهِ قُرْبَانًا ءَالِهَةًۢ ۖ بَلْ ضَلُّوا۟ عَنْهُمْ ۚ وَذَٰلِكَ إِفْكُهُمْ وَمَا كَانُوا۟ يَفْتَرُونَ',
      juz: 26,
      hizbQuarter: 202,
      surah: { number: 46, name: 'الأحقاف', englishName: 'Al-Ahqaf' },
      byLine: {
        14: 'فَلَوْلَا نَصَرَهُمُ ٱلَّذِينَ ٱتَّخَذُوا۟ مِن دُونِ ٱللَّهِ قُرْبَانًا ءَالِهَةًۢ ۖ',
        15: 'بَلْ ضَلُّوا۟ عَنْهُمْ ۚ وَذَٰلكَ إِفْكُهُمْ وَمَا كَانُوا۟ يَفْتَرُونَ ٢٨'
      }
    }
  ],
  604: [
    {
      number: 6222,
      numberInSurah: 1,
      text: 'قُلْ هُوَ ٱللَّهُ أَحَدٌ',
      juz: 30,
      hizbQuarter: 240,
      surah: { number: 112, name: 'الإخلاص', englishName: 'Al-Ikhlas' },
      byLine: { 3: 'قُلْ هُوَ ٱللَّهُ أَحَدٌ ١' }
    },
    {
      number: 6223,
      numberInSurah: 2,
      text: 'ٱللَّهُ ٱلصَّمَدُ',
      juz: 30,
      hizbQuarter: 240,
      surah: { number: 112, name: 'الإخلاص', englishName: 'Al-Ikhlas' },
      byLine: { 3: 'ٱللَّهُ ٱلصَّمَدُ ٢' }
    },
    {
      number: 6224,
      numberInSurah: 3,
      text: 'لَمْ يَلِدْ وَلَمْ يُولَدْ',
      juz: 30,
      hizbQuarter: 240,
      surah: { number: 112, name: 'الإخلاص', englishName: 'Al-Ikhlas' },
      byLine: { 3: 'لَمْ يَلِدْ', 4: 'وَلَمْ يُولَدْ ٣' }
    },
    {
      number: 6225,
      numberInSurah: 4,
      text: 'وَلَمْ يَكُن لَّهُۥ كُفُوًا أَحَدٌۢ',
      juz: 30,
      hizbQuarter: 240,
      surah: { number: 112, name: 'الإخلاص', englishName: 'Al-Ikhlas' },
      byLine: { 4: 'وَلَمْ يَكُن لَّهُۥ كُفُوًا أَحَدٌۢ ٤' }
    },
    {
      number: 6226,
      numberInSurah: 1,
      text: 'قُلْ أَعُوذُ بِرَبِّ ٱلْفَلَقِ',
      juz: 30,
      hizbQuarter: 240,
      surah: { number: 113, name: 'الفلق', englishName: 'Al-Falaq' },
      byLine: { 7: 'قُلْ أَعُوذُ بِرَبِّ ٱلْفَلَقِ ١' }
    },
    {
      number: 6227,
      numberInSurah: 2,
      text: 'مِن شَرِّ مَا خَلَقَ',
      juz: 30,
      hizbQuarter: 240,
      surah: { number: 113, name: 'الفلق', englishName: 'Al-Falaq' },
      byLine: { 7: 'مِن شَرِّ مَا خَلَقَ ٢' }
    },
    {
      number: 6228,
      numberInSurah: 3,
      text: 'وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ',
      juz: 30,
      hizbQuarter: 240,
      surah: { number: 113, name: 'الفلق', englishName: 'Al-Falaq' },
      byLine: { 7: 'وَمِن', 8: 'شَرِّ غَاسِقٍ إِذَا وَقَبَ ٣' }
    },
    {
      number: 6229,
      numberInSurah: 4,
      text: 'وَمِن شَرِّ ٱلنَّفَّـٰثَـٰتِ فِى ٱلْعُقَدِ',
      juz: 30,
      hizbQuarter: 240,
      surah: { number: 113, name: 'الفلق', englishName: 'Al-Falaq' },
      byLine: { 8: 'وَمِن شَرِّ ٱلنَّفَّـٰثَـٰتِ فِى', 9: 'ٱلْعُقَدِ ٤' }
    },
    {
      number: 6230,
      numberInSurah: 5,
      text: 'وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ',
      juz: 30,
      hizbQuarter: 240,
      surah: { number: 113, name: 'الفلق', englishName: 'Al-Falaq' },
      byLine: { 9: 'وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ ٥' }
    },
    {
      number: 6231,
      numberInSurah: 1,
      text: 'قُلْ أَعُوذُ بِرَبِّ ٱلنَّاسِ',
      juz: 30,
      hizbQuarter: 240,
      surah: { number: 114, name: 'الناس', englishName: 'An-Nas' },
      byLine: { 12: 'قُلْ أَعُوذُ بِرَبِّ ٱلنَّاسِ ١' }
    },
    {
      number: 6232,
      numberInSurah: 2,
      text: 'مَلِكِ ٱلنَّاسِ',
      juz: 30,
      hizbQuarter: 240,
      surah: { number: 114, name: 'الناس', englishName: 'An-Nas' },
      byLine: { 12: 'مَلِكِ ٱلنَّاسِ ٢' }
    },
    {
      number: 6233,
      numberInSurah: 3,
      text: 'إِلَـٰهِ ٱلنَّاسِ',
      juz: 30,
      hizbQuarter: 240,
      surah: { number: 114, name: 'الناس', englishName: 'An-Nas' },
      byLine: { 12: 'إِلَـٰهِ', 13: 'ٱلنَّاسِ ٣' }
    },
    {
      number: 6234,
      numberInSurah: 4,
      text: 'مِن شَرِّ ٱلْوَسْوَاسِ ٱلْخَنَّاسِ',
      juz: 30,
      hizbQuarter: 240,
      surah: { number: 114, name: 'الناس', englishName: 'An-Nas' },
      byLine: { 13: 'مِن شَرِّ ٱلْوَسْوَاسِ ٱلْخَنَّاسِ ٤' }
    },
    {
      number: 6235,
      numberInSurah: 5,
      text: 'ٱلَّذِى يُوَسْوِسُ فِى صُدُورِ ٱلنَّاسِ',
      juz: 30,
      hizbQuarter: 240,
      surah: { number: 114, name: 'الناس', englishName: 'An-Nas' },
      byLine: { 13: 'ٱلَّذِى', 14: 'يُوَسْوِسُ فِى صُدُورِ ٱلنَّاسِ ٥' }
    },
    {
      number: 6236,
      numberInSurah: 6,
      text: 'مِنَ ٱلْجِنَّةِ وَٱلنَّاسِ',
      juz: 30,
      hizbQuarter: 240,
      surah: { number: 114, name: 'الناس', englishName: 'An-Nas' },
      byLine: { 15: 'مِنَ ٱلْجِنَّةِ وَٱلنَّاسِ ٦' }
    }
  ]
};

/**
 * Ornate Uthmani Ayah End Medallion (الأقواس المزخرفة التي تحتوي على أرقام الآيات)
 * Designed to integrate inline within the 15-line Uthmani Mushaf flow without breaking line alignment.
 */
export const UthmaniAyahMedallion: React.FC<{
  ayahNumber: number | string;
  className?: string;
}> = ({ ayahNumber, className = 'w-[22px] h-[22px] sm:w-[24px] sm:h-[24px]' }) => {
  const label =
    typeof ayahNumber === 'number' ? toArabicDigits(ayahNumber) : String(ayahNumber).trim();
  return (
    <span
      className={`inline-flex items-center justify-center relative align-middle mx-[3px] select-none shrink-0 ${className}`}
      style={{ verticalAlign: 'middle' }}
      aria-label={`آية ${label}`}
    >
      <svg viewBox="0 0 36 36" className="w-full h-full overflow-visible" fill="none">
        {/* Scalloped 8-point rosette outer frame inspired by Madinah Mushaf */}
        <path
          d="M18 1.8 L22.2 4.6 L27.2 4.2 L29.6 8.6 L33.8 11.4 L32.8 16.3 L34.8 20.9 L31.4 24.7 L30.6 29.6 L25.7 30.8 L22.2 34.4 L18 32.2 L13.8 34.4 L10.3 30.8 L5.4 29.6 L4.6 24.7 L1.2 20.9 L3.2 16.3 L2.2 11.4 L6.4 8.6 L8.8 4.2 L13.8 4.6 Z"
          fill="#f2ead7"
          stroke="#9e8252"
          strokeWidth="1.35"
        />
        {/* Inner double ring */}
        <circle cx="18" cy="18" r="11.6" fill="#fbf8ef" stroke="#b59a6a" strokeWidth="1.05" />
        <circle cx="18" cy="18" r="9.8" stroke="#cbb489" strokeWidth="0.55" strokeDasharray="1.5 1.5" />
        {/* Four cardinal gold dots */}
        <circle cx="18" cy="4.8" r="1.1" fill="#8b6f3e" />
        <circle cx="18" cy="31.2" r="1.1" fill="#8b6f3e" />
        <circle cx="4.8" cy="18" r="1.1" fill="#8b6f3e" />
        <circle cx="31.2" cy="18" r="1.1" fill="#8b6f3e" />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-quran font-extrabold text-[#2b2216] text-[11px] sm:text-[12px] leading-none pt-[1px]">
        {label}
      </span>
    </span>
  );
};

/**
 * Replaces trailing Arabic-Indic verse numbers and Rub' al-Hizb markers (۞) inside a line segment
 * with compact, clearly bordered inline badges that never overlap adjacent letters or diacritics.
 */
function renderTextWithOrnateMedallions(text: string): React.ReactNode {
  const tokens = text.trim().split(/\s+/);
  return tokens.map((tok, i) => {
    const isLast = i === tokens.length - 1;
    if (/^[٠-٩0-9]+$/.test(tok)) {
      return (
        <React.Fragment key={i}>
          <UthmaniAyahMedallion
            ayahNumber={tok}
            className="w-[22px] h-[22px] sm:w-[24px] sm:h-[24px]"
          />
          {!isLast ? ' ' : ''}
        </React.Fragment>
      );
    }
    if (tok === '۞' || tok === '\u06DE') {
      return (
        <React.Fragment key={i}>
          <span
            className="inline-flex items-center justify-center w-[20px] h-[20px] sm:w-[22px] sm:h-[22px] mx-[4px] rounded-[6px] border border-[#9e8252] bg-[#f6efe0] text-[#6e5326] text-[12px] sm:text-[13px] font-bold leading-none select-none shrink-0 align-middle shadow-[inset_0_0_0_1px_rgba(255,255,255,0.6)]"
            style={{ verticalAlign: 'middle' }}
            aria-label="علامة الحزب أو الربع"
          >
            ۞
          </span>
          {!isLast ? ' ' : ''}
        </React.Fragment>
      );
    }
    return (
      <React.Fragment key={i}>
        {tok}
        {!isLast ? ' ' : ''}
      </React.Fragment>
    );
  });
}

// ============================================================================
// TWO-TIER MUSHAF PAGE CACHE (RAM LRU + localStorage) & IMAGE PRELOAD CACHE
// ============================================================================
const mushafPageMemoryCache = new Map<number, PageAyah[]>(
  Object.entries(PREBUNDLED_MUSHAF_PAGES).map(([k, v]) => [Number(k), v])
);
const loadedPageImagesCache = new Set<number>();
const preloadedImageElements = new Map<number, HTMLImageElement>();
const inFlightPageFetchMap = new Map<number, Promise<PageAyah[]>>();

const PAGE_STORAGE_PREFIX = 'nur_mushaf_page_v5_';

function isFakePlaceholderPageAyahs(list: PageAyah[]): boolean {
  if (!Array.isArray(list) || list.length === 0) return true;
  const first = list[0];
  if (!first || typeof first.text !== 'string') return true;
  if (first.byLine) {
    const firstLineText = Object.values(first.byLine)[0] || '';
    if (/^آية\s+[\u0660-\u0669\d]+$/.test(firstLineText.trim())) {
      return true;
    }
  }
  return /^سورة\s+.+—\s+الآية\s+.+\(صفحة\s+/.test(first.text.trim());
}

function sanitizePageAyahsList(list: PageAyah[]): PageAyah[] {
  return list.map((a) => {
    const cleanByLine: Record<number, string> | undefined = a.byLine
      ? Object.fromEntries(
          Object.entries(a.byLine).map(([ln, seg]) => [Number(ln), sanitizeQuranText(seg)])
        )
      : undefined;
    return {
      ...a,
      text: sanitizeQuranText(a.text),
      ...(cleanByLine ? { byLine: cleanByLine } : {})
    };
  });
}

function getCachedMushafPageSync(page: number): PageAyah[] | null {
  if (mushafPageMemoryCache.has(page)) {
    const mem = mushafPageMemoryCache.get(page)!;
    if (!isFakePlaceholderPageAyahs(mem)) return mem;
    mushafPageMemoryCache.delete(page);
  }
  try {
    const raw = localStorage.getItem(PAGE_STORAGE_PREFIX + page);
    if (raw) {
      const parsed = JSON.parse(raw) as PageAyah[];
      if (Array.isArray(parsed) && parsed.length > 0 && !isFakePlaceholderPageAyahs(parsed)) {
        const cleaned = sanitizePageAyahsList(parsed);
        mushafPageMemoryCache.set(page, cleaned);
        return cleaned;
      }
    }
  } catch {
    // ignore
  }
  return null;
}

function getImmediateMushafPageSync(page: number): PageAyah[] {
  return getCachedMushafPageSync(page) || [];
}

function saveMushafPageToCache(page: number, ayahs: PageAyah[]): void {
  if (!ayahs || ayahs.length === 0) return;
  const cleanedAyahs = sanitizePageAyahsList(ayahs);
  // Refresh LRU order and properly evict oldest non-prebundled page when exceeding 80 pages
  if (mushafPageMemoryCache.has(page)) {
    mushafPageMemoryCache.delete(page);
  }
  mushafPageMemoryCache.set(page, cleanedAyahs);
  if (mushafPageMemoryCache.size > 80) {
    for (const k of mushafPageMemoryCache.keys()) {
      if (!PREBUNDLED_MUSHAF_PAGES[k] && k !== page) {
        mushafPageMemoryCache.delete(k);
        break;
      }
    }
  }

  // Persist to localStorage asynchronously off the critical swipe frame
  setTimeout(() => {
    try {
      localStorage.setItem(PAGE_STORAGE_PREFIX + page, JSON.stringify(cleanedAyahs));
    } catch {
      try {
        const toDelete: string[] = [];
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k.startsWith(PAGE_STORAGE_PREFIX)) {
            toDelete.push(k);
            if (toDelete.length >= 20) break;
          }
        }
        toDelete.forEach((k) => localStorage.removeItem(k));
        localStorage.setItem(PAGE_STORAGE_PREFIX + page, JSON.stringify(cleanedAyahs));
      } catch {
        // ignore
      }
    }
  }, 0);
}

/**
 * Select optimal high-clarity Madinah Mushaf page image URL for the user's device screen
 */
function getOptimalMushafImageUrl(page: number): { primary: string; fallback: string } {
  const padPage = String(page).padStart(3, '0');
  const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  const width = typeof window !== 'undefined' ? window.innerWidth || 400 : 400;
  const preferredWidth = width * dpr >= 720 ? 1024 : 800;
  return {
    primary: `https://files.quran.app/hafs/madani/width_${preferredWidth}/page${padPage}.png`,
    fallback: `https://files.quran.app/hafs/madani/width_800/page${padPage}.png`
  };
}

/**
 * Preload a Mushaf page image in the background (capped at 12 images in RAM with clean listener disposal)
 */
function preloadMushafPageImage(page: number): void {
  if (typeof window === 'undefined' || page < 1 || page > 604) return;
  if (loadedPageImagesCache.has(page) || preloadedImageElements.has(page)) return;

  if (preloadedImageElements.size >= 12) {
    const oldestKey = preloadedImageElements.keys().next().value;
    if (oldestKey !== undefined) {
      const oldImg = preloadedImageElements.get(oldestKey);
      if (oldImg) {
        oldImg.onload = null;
        oldImg.onerror = null;
      }
      preloadedImageElements.delete(oldestKey);
    }
  }

  const { primary, fallback } = getOptimalMushafImageUrl(page);
  const img = new Image();
  img.referrerPolicy = 'no-referrer';
  img.onload = () => {
    loadedPageImagesCache.add(page);
    img.onload = null;
    img.onerror = null;
  };
  img.onerror = () => {
    if (img.src !== fallback) {
      img.src = fallback;
    } else {
      img.onload = null;
      img.onerror = null;
    }
  };
  img.src = primary;
  preloadedImageElements.set(page, img);
}

/**
 * Helper to fetch with an AbortController timeout so stalled requests never block the queue
 */
async function fetchJsonWithTimeout(url: string, timeoutMs = 5500): Promise<any | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function mapServerQuranPagePayload(page: number, payload: any): PageAyah[] | null {
  if (!payload || !Array.isArray(payload.ayahs) || payload.ayahs.length === 0) return null;
  return payload.ayahs.map((a: any) => {
    const surahNum = Number(a.surahNumber || a.surah?.number) || 1;
    const surahMeta = SURAHS_LIST.find((s) => s.number === surahNum) || SURAHS_LIST[0];
    const rawByLine = a.byLine && typeof a.byLine === 'object' ? a.byLine : undefined;
    const cleanByLine = rawByLine
      ? Object.fromEntries(
          Object.entries(rawByLine).map(([ln, seg]) => [Number(ln), sanitizeQuranText(String(seg || ''))])
        )
      : undefined;
    return {
      number: Number(a.number) || (page - 1) * 10 + Number(a.numberInSurah || 1),
      numberInSurah: Number(a.numberInSurah) || 1,
      text: sanitizeQuranText(String(a.text || '')),
      juz: Number(a.juz) || Math.min(30, Math.floor((page - 1) / 20) + 1),
      hizbQuarter: Number(a.hizbQuarter) || 1,
      surah: {
        number: surahMeta.number,
        name: surahMeta.name,
        englishName: surahMeta.englishName
      },
      ...(cleanByLine && Object.keys(cleanByLine).length > 0 ? { byLine: cleanByLine } : {})
    };
  });
}

function mapQuranComPayload(page: number, qcomJson: any): PageAyah[] | null {
  if (!Array.isArray(qcomJson?.verses) || qcomJson.verses.length === 0) return null;
  return qcomJson.verses.map((v: any) => {
    const chapterId = Number(v.chapter_id) || Number(String(v.verse_key).split(':')[0]) || 1;
    const verseNum = Number(v.verse_number) || Number(String(v.verse_key).split(':')[1]) || 1;
    const surahMeta = SURAHS_LIST.find((s) => s.number === chapterId) || SURAHS_LIST[0];

    const byLine: Record<number, string> = {};
    const wordStrings: string[] = [];

    if (Array.isArray(v.words)) {
      let lastWordLine = 1;
      for (const w of v.words) {
        if (w.page_number && Number(w.page_number) !== page) continue;
        const rawLn = Number(w.line_number) || lastWordLine || 1;
        const txt = sanitizeQuranText(String(w.text_uthmani || ''));
        if (!txt) continue;
        if (w.char_type_name === 'end') {
          const targetLn = byLine[rawLn] ? rawLn : lastWordLine;
          byLine[targetLn] = byLine[targetLn] ? `${byLine[targetLn]} ${txt}` : txt;
        } else {
          lastWordLine = rawLn;
          byLine[rawLn] = byLine[rawLn] ? `${byLine[rawLn]} ${txt}` : txt;
          wordStrings.push(txt);
        }
      }
    }

    return {
      number: Number(v.id) || (page - 1) * 10 + verseNum,
      numberInSurah: verseNum,
      text: sanitizeQuranText(String(v.text_uthmani || wordStrings.join(' '))),
      juz: Number(v.juz_number) || Math.min(30, Math.floor((page - 1) / 20) + 1),
      hizbQuarter: Number(v.rub_el_hizb_number || v.hizb_number || 1),
      surah: {
        number: surahMeta.number,
        name: surahMeta.name,
        englishName: surahMeta.englishName
      },
      byLine
    };
  });
}

function mapAlQuranCloudPayload(cloudJson: any): PageAyah[] | null {
  if (!Array.isArray(cloudJson?.data?.ayahs) || cloudJson.data.ayahs.length === 0) return null;
  return (cloudJson.data.ayahs as PageAyah[]).map((a) => {
    const surahMeta = SURAHS_LIST.find((s) => s.number === a.surah.number);
    return {
      ...a,
      text: sanitizeQuranText(a.text),
      surah: {
        number: a.surah.number,
        name: surahMeta ? surahMeta.name : a.surah.name,
        englishName: surahMeta ? surahMeta.englishName : a.surah.englishName
      }
    };
  });
}

/**
 * Fetch exact word-by-word & line_number (1..15) data across ALL 604 pages:
 * Races our cached server route (/api/quran/page/:page) with api.quran.com and api.alquran.cloud
 * so real Quran text renders immediately without ever falling back to placeholder text.
 */
async function fetchAndCacheMushafPage(page: number): Promise<PageAyah[]> {
  const cached = getCachedMushafPageSync(page);
  if (cached && cached.some((a) => a.byLine && Object.keys(a.byLine).length > 0)) {
    return cached;
  }

  if (inFlightPageFetchMap.has(page)) {
    return inFlightPageFetchMap.get(page)!;
  }

  const promise = (async (): Promise<PageAyah[]> => {
    const serverAttempt = fetchJsonWithTimeout(apiUrl(`/api/quran/page/${page}`), 4500)
      .then((json) => mapServerQuranPagePayload(page, json))
      .catch(() => null);

    const qcomAttempt = fetchJsonWithTimeout(
      `https://api.quran.com/api/v4/verses/by_page/${page}?words=true&word_fields=text_uthmani,line_number,page_number,position,char_type_name&fields=text_uthmani,chapter_id,juz_number,hizb_number,rub_el_hizb_number&per_page=50`,
      5000
    )
      .then((json) => mapQuranComPayload(page, json))
      .catch(() => null);

    const cloudAttempt = fetchJsonWithTimeout(
      `https://api.alquran.cloud/v1/page/${page}/quran-uthmani`,
      5000
    )
      .then((json) => mapAlQuranCloudPayload(json))
      .catch(() => null);

    // Return the first valid real Quran response immediately
    const firstValid = await new Promise<PageAyah[] | null>((resolve) => {
      let settled = false;
      let remaining = 3;
      const onCandidate = (res: PageAyah[] | null) => {
        remaining--;
        if (!settled && res && res.length > 0) {
          settled = true;
          resolve(res);
          return;
        }
        if (!settled && remaining <= 0) {
          resolve(null);
        }
      };
      void serverAttempt.then(onCandidate);
      void qcomAttempt.then(onCandidate);
      void cloudAttempt.then(onCandidate);
    });

    if (firstValid && firstValid.length > 0) {
      saveMushafPageToCache(page, firstValid);
      // If alquran.cloud won first without byLine, upgrade cache silently when server/qcom finishes
      if (!firstValid.some((a) => a.byLine && Object.keys(a.byLine).length > 0)) {
        void Promise.all([serverAttempt, qcomAttempt]).then(([srvRes, qcRes]) => {
          const richer =
            (srvRes && srvRes.some((a) => a.byLine && Object.keys(a.byLine).length > 0) && srvRes) ||
            (qcRes && qcRes.some((a) => a.byLine && Object.keys(a.byLine).length > 0) && qcRes);
          if (richer) {
            saveMushafPageToCache(page, richer);
          }
        });
      }
      return firstValid;
    }

    if (cached && cached.length > 0) return cached;
    return [];
  })();

  inFlightPageFetchMap.set(page, promise);
  try {
    return await promise;
  } finally {
    inFlightPageFetchMap.delete(page);
  }
}

// Shared offscreen Canvas for exact typographical width measurement of Uthmani words on each line
let sharedMeasureCtx: CanvasRenderingContext2D | null = null;
function measureUthmaniSegmentWeight(text: string): number {
  if (!text) return 1;
  if (typeof document !== 'undefined') {
    if (!sharedMeasureCtx) {
      const c = document.createElement('canvas');
      sharedMeasureCtx = c.getContext('2d');
    }
    if (sharedMeasureCtx) {
      sharedMeasureCtx.font = '32px "UthmanicHafs", "Amiri Quran", "Amiri", serif';
      const w = sharedMeasureCtx.measureText(text).width;
      if (w > 0) return w;
    }
  }
  // Fallback proportional letter count (stripping zero-width harakat)
  const baseChars = text.replace(
    /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08F0-\u08FF]/g,
    ''
  );
  return Math.max(2, baseChars.length);
}

/**
 * Compute Exact Per-Line, Per-Ayah Bounding Segments (AyahLineSegment[]) for any Madinah Mushaf Page.
 * Uses the exact 15-line vertical grid of files.quran.app/hafs/madani (800x1294):
 * - Line L (1..15) topPct = 1.35 + (L - 1) * 6.585, heightPct = 6.45
 * - Active line horizontal span: rightMargin = 3.2%, activeWidth = 92.2%
 */
export function computePageLineSegments(
  page: number,
  ayahs: PageAyah[]
): AyahLineSegment[] {
  if (!ayahs || ayahs.length === 0) return [];

  const LINE_RIGHT_MARGIN_PCT = page <= 2 ? 6.0 : 3.2;
  const LINE_ACTIVE_WIDTH_PCT = page <= 2 ? 88.0 : 92.2;
  const getLineTopPct = (lineNum: number) => 1.35 + (lineNum - 1) * 6.585;
  const LINE_HEIGHT_PCT = 6.45;

  // Check if ayahs have exact `byLine` data from api.quran.com
  const hasExactLineData = ayahs.some(
    (a) => a.byLine && Object.keys(a.byLine).length > 0
  );

  // Map: lineNumber (1..15) -> ordered array of { ayah, textUthmani }
  const linesMap = new Map<
    number,
    Array<{
      ayah: PageAyah;
      verseKey: string;
      textUthmani: string;
      weight: number;
    }>
  >();

  if (hasExactLineData) {
    for (const ayah of ayahs) {
      const verseKey = `${ayah.surah.number}:${ayah.numberInSurah}`;
      const byLine = ayah.byLine || {};
      for (const [lineStr, textSegment] of Object.entries(byLine)) {
        const ln = Number(lineStr);
        if (!ln || ln < 1 || ln > 15) continue;
        if (!linesMap.has(ln)) linesMap.set(ln, []);
        linesMap.get(ln)!.push({
          ayah,
          verseKey,
          textUthmani: textSegment,
          weight: measureUthmaniSegmentWeight(textSegment)
        });
      }
    }
  } else {
    // Fallback proportional distribution across the 15 lines if `byLine` not yet loaded
    const allWordRuns: Array<{ ayah: PageAyah; word: string }> = [];
    for (const ayah of ayahs) {
      const words = ayah.text.trim().split(/\s+/).filter(Boolean);
      for (const w of words) {
        allWordRuns.push({ ayah, word: w });
      }
      allWordRuns.push({
        ayah,
        word: toArabicDigits(ayah.numberInSurah)
      });
    }
    const totalWords = Math.max(1, allWordRuns.length);
    const totalLines = page <= 2 ? 7 : 15;
    const startLine = page === 1 ? 2 : page === 2 ? 3 : 1;

    for (let i = 0; i < allWordRuns.length; i++) {
      const item = allWordRuns[i];
      const relLine = Math.min(
        totalLines - 1,
        Math.floor((i / totalWords) * totalLines)
      );
      const ln = startLine + relLine;
      const verseKey = `${item.ayah.surah.number}:${item.ayah.numberInSurah}`;
      if (!linesMap.has(ln)) linesMap.set(ln, []);
      const arr = linesMap.get(ln)!;
      if (arr.length > 0 && arr[arr.length - 1].verseKey === verseKey) {
        arr[arr.length - 1].textUthmani += ` ${item.word}`;
        arr[arr.length - 1].weight = measureUthmaniSegmentWeight(
          arr[arr.length - 1].textUthmani
        );
      } else {
        arr.push({
          ayah: item.ayah,
          verseKey,
          textUthmani: item.word,
          weight: measureUthmaniSegmentWeight(item.word)
        });
      }
    }
  }

  const segments: AyahLineSegment[] = [];

  for (const [lineNumber, runs] of Array.from(linesMap.entries()).sort(
    (a, b) => a[0] - b[0]
  )) {
    const totalLineWeight = runs.reduce((acc, r) => acc + r.weight, 0) || 1;
    let cursorRightPct = LINE_RIGHT_MARGIN_PCT;

    runs.forEach((run, idx) => {
      const widthPct = (run.weight / totalLineWeight) * LINE_ACTIVE_WIDTH_PCT;
      segments.push({
        key: `${run.verseKey}-L${lineNumber}-${idx}`,
        verseKey: run.verseKey,
        surahNumber: run.ayah.surah.number,
        ayahNumberInSurah: run.ayah.numberInSurah,
        lineNumber,
        topPct: getLineTopPct(lineNumber),
        heightPct: LINE_HEIGHT_PCT,
        rightPct: cursorRightPct,
        widthPct,
        textUthmani: run.textUthmani,
        ayah: run.ayah
      });
      cursorRightPct += widthPct;
    });
  }

  return segments;
}

/**
 * Pure Coordinate Hit-Testing Helper:
 * Finds the exact PageAyah at (xPctFromLeft, yPctFromTop) (0..100) from computed AyahLineSegment[].
 * NEVER assumes or falls back to the first Ayah on the page (ayahs[0]).
 */
export function findAyahInSegments(
  segments: AyahLineSegment[],
  ayahs: PageAyah[],
  xPctFromLeft: number,
  yPctFromTop: number
): PageAyah | null {
  if (!ayahs || ayahs.length === 0 || !segments || segments.length === 0) return null;
  const rightPct = 100 - xPctFromLeft;

  // 1. Exact bounding segment hit
  const exactHit = segments.find(
    (seg) =>
      yPctFromTop >= seg.topPct - 0.6 &&
      yPctFromTop <= seg.topPct + seg.heightPct + 0.6 &&
      rightPct >= seg.rightPct - 1.2 &&
      rightPct <= seg.rightPct + seg.widthPct + 1.2
  );
  if (exactHit) {
    return (
      exactHit.ayah ||
      ayahs.find(
        (a) =>
          a.surah.number === exactHit.surahNumber &&
          a.numberInSurah === exactHit.ayahNumberInSurah
      ) ||
      null
    );
  }

  // 2. Nearest segment on the tapped line (heavily weighting vertical line proximity)
  let bestSeg: AyahLineSegment | null = null;
  let bestScore = Infinity;
  for (const seg of segments) {
    const centerY = seg.topPct + seg.heightPct / 2;
    const dy = Math.abs(yPctFromTop - centerY) * 5.0;
    const dx =
      rightPct >= seg.rightPct && rightPct <= seg.rightPct + seg.widthPct
        ? 0
        : Math.min(
            Math.abs(rightPct - seg.rightPct),
            Math.abs(rightPct - (seg.rightPct + seg.widthPct))
          );
    const score = dy + dx;
    if (score < bestScore) {
      bestScore = score;
      bestSeg = seg;
    }
  }

  if (bestSeg) {
    return (
      bestSeg.ayah ||
      ayahs.find(
        (a) =>
          a.surah.number === bestSeg!.surahNumber &&
          a.numberInSurah === bestSeg!.ayahNumberInSurah
      ) ||
      null
    );
  }

  return null;
}

export const MushafView: React.FC<MushafViewProps> = ({
  initialPage = 504,
  onBackToSurahList,
  onPageChange,
  isControlsVisible: externalControlsVisible,
  onToggleControls,
  theme = 'dark'
}) => {
  // Automatically follow the main app's Dark / Light mode (no separate dark-mode toggle inside Mushaf)
  const [domDark, setDomDark] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : true
  );

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const syncDomTheme = () => {
      setDomDark(document.documentElement.classList.contains('dark'));
    };
    syncDomTheme();
    const observer = new MutationObserver(syncDomTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class']
    });
    return () => observer.disconnect();
  }, [theme]);

  const isDark = theme ? theme === 'dark' : domDark;

  // Current Page (1 - 604)
  const [currentPage, setCurrentPage] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem('nur_mushaf_last_page'));
      if (saved && saved >= 1 && saved <= 604) return saved;
    } catch {
      // ignore
    }
    if (initialPage && initialPage >= 1 && initialPage <= 604) {
      return initialPage;
    }
    return 504;
  });

  // Top/Bottom Mushaf Navigation Bars visibility
  const [internalControlsVisible, setInternalControlsVisible] = useState<boolean>(false);
  const isControlsVisible =
    externalControlsVisible !== undefined ? externalControlsVisible : internalControlsVisible;

  const toggleControls = useCallback(
    (force?: boolean) => {
      const nextVal = force !== undefined ? force : !isControlsVisible;
      setInternalControlsVisible(nextVal);
      if (onToggleControls) {
        onToggleControls(nextVal);
      }
    },
    [isControlsVisible, onToggleControls]
  );

  // Preload & track Mushaf font readiness so text displays immediately with fast fallback then swaps seamlessly
  const isUthmaniFontReady = useMushafFontReady();
  useEffect(() => {
    void preloadMushafFont();
  }, []);

  // Free Tarteel Voice Recitation Training Mode (100% free, independent of normal Mushaf view & audio player)
  const [isTarteelMode, setIsTarteelMode] = useState<boolean>(false);

  // Page ayahs loaded synchronously from cache (never fake «آية» placeholder text!)
  const [pageAyahs, setPageAyahs] = useState<PageAyah[]>(() =>
    getImmediateMushafPageSync(currentPage)
  );
  const [pageAyahsPageNum, setPageAyahsPageNum] = useState<number>(currentPage);
  const [pageImageLoaded, setPageImageLoaded] = useState<boolean>(() =>
    loadedPageImagesCache.has(currentPage)
  );
  const [pageImageError, setPageImageError] = useState<boolean>(false);

  // Selected Ayah & Ayah Bottom Sheet:
  // STRICT RULE: Never auto-select or highlight any Ayah on open or page flip!
  // Only select an Ayah when the user explicitly clicks/taps on it (or jumps to a specific saved bookmark/note/favorite).
  const [selectedAyah, setSelectedAyah] = useState<PageAyah | null>(null);
  const [isAyahSheetOpen, setIsAyahSheetOpen] = useState(false);
  const [sheetExpanded, setSheetExpanded] = useState(false);
  const [sheetDragOffsetY, setSheetDragOffsetY] = useState(0);
  const sheetDragStartYRef = useRef<number | null>(null);
  const sheetStartExpandedRef = useRef<boolean>(false);

  // Sub-modals / Sub-sheets triggered from the Ayah Bottom Sheet
  const [isShareDialogOpen, setIsShareDialogOpen] = useState(false);
  const [isBookmarksSheetOpen, setIsBookmarksSheetOpen] = useState(false);
  const [isPlayUntilOpen, setIsPlayUntilOpen] = useState(false);
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);
  const [isNotesOpen, setIsNotesOpen] = useState(false);
  const [isFavoritesModalOpen, setIsFavoritesModalOpen] = useState(false);

  // Share Dialog State (مطابق للفيديو 00:09 - 00:14)
  const [shareFromAyahNum, setShareFromAyahNum] = useState<number>(1);
  const [shareToAyahNum, setShareToAyahNum] = useState<number>(1);
  const [shareFormat, setShareFormat] = useState<'image' | 'text_tashkeel' | 'text_plain'>('image');
  const [shareIncludeAppAttribution, setShareIncludeAppAttribution] = useState<boolean>(false);
  const [sharedImageAyahsList, setSharedImageAyahsList] = useState<SharedAyahItem[]>([]);
  const [isImageCardModalOpen, setIsImageCardModalOpen] = useState(false);

  // Play Until (تشغيل إلى آية محددة) State
  const [playUntilEndAyahNum, setPlayUntilEndAyahNum] = useState<number>(1);
  const [playRangeRepeatCount, setPlayRangeRepeatCount] = useState<number>(1);
  const [isRangePlaying, setIsRangePlaying] = useState<boolean>(false);
  const playRangeQueueRef = useRef<PageAyah[]>([]);
  const playRangeIndexRef = useRef<number>(0);
  const playRangeRemainingRepeatsRef = useRef<number>(1);

  // Audio & Reciter State
  const [isAudioRecitersOpen, setIsAudioRecitersOpen] = useState(false);
  const [isQiraatModalOpen, setIsQiraatModalOpen] = useState(false);
  const [selectedReciter, setSelectedReciter] = useState<Reciter>(() => RECITERS_LIST[0]);
  const [selectedRiwayah, setSelectedRiwayah] = useState<RiwayahItem>(
    () => QIRAAT_TREE[0].riwayahs[0]
  );
  const [isPlayingAyahAudio, setIsPlayingAyahAudio] = useState(false);
  const [playingAyahNumber, setPlayingAyahNumber] = useState<number | null>(null);
  const handleAyahEndedRef = useRef<() => void>(() => {});

  // Library (المكتبة: التفسير ومعاني الكلمات) State
  const [activeLibraryTab, setActiveLibraryTab] = useState<LinguisticOption>(
    () => LINGUISTIC_OPTIONS[0]
  );
  const [libraryContent, setLibraryContent] = useState<string>('');
  const [libraryIrabData, setLibraryIrabData] = useState<{
    summary: string;
    wordsAnalysis: string;
    sentencesGrammar: string;
  } | null>(null);
  const [isLoadingLibrary, setIsLoadingLibrary] = useState<boolean>(false);
  const [readerFontSize, setReaderFontSize] = useState<number>(20);

  // Modals for Surahs / Ajzaa & Hizbs / Page Jump
  const [isSurahModalOpen, setIsSurahModalOpen] = useState(false);
  const [isJuzModalOpen, setIsJuzModalOpen] = useState(false);
  const [juzModalTab, setJuzModalTab] = useState<'juz' | 'hizb'>('juz');
  const [isJumpModalOpen, setIsJumpModalOpen] = useState(false);
  const [jumpInputValue, setJumpInputValue] = useState('');
  const [surahSearchText, setSurahSearchText] = useState('');

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 2600);
  }, []);

  // ============================================================================
  // 1. THREE INDEPENDENT COLORED BOOKMARKS (الأحمر، الأخضر، الأزرق) + CUSTOM BOOKMARKS
  // ============================================================================
  const [bookmarks, setBookmarks] = useState<Record<'red' | 'green' | 'blue', BookmarkRecord>>(
    () => {
      try {
        const savedV2 = localStorage.getItem('nur_mushaf_colored_bookmarks_v2');
        if (savedV2) {
          const parsed = JSON.parse(savedV2);
          if (parsed.red && parsed.green && parsed.blue) return parsed;
        }
        const legacy = localStorage.getItem('nur_mushaf_colored_bookmarks');
        if (legacy) {
          const old = JSON.parse(legacy);
          return {
            red: {
              ...DEFAULT_COLORED_BOOKMARKS.red,
              ...(old.red || {}),
              id: 'red',
              colorType: 'red',
              title: old.red?.title || 'الفاصل الأحمر'
            },
            green: {
              ...DEFAULT_COLORED_BOOKMARKS.green,
              ...(old.green || {}),
              id: 'green',
              colorType: 'green',
              title:
                old.green?.title && old.green.title !== 'فاصل آخر'
                  ? old.green.title
                  : 'الفاصل الأخضر'
            },
            blue: {
              ...DEFAULT_COLORED_BOOKMARKS.blue,
              ...(old.yellow || {}),
              id: 'blue',
              colorType: 'blue',
              title: 'الفاصل الأزرق',
              colorHex: '#2563eb'
            }
          };
        }
      } catch {
        // ignore
      }
      return DEFAULT_COLORED_BOOKMARKS;
    }
  );

  const [customBookmarks, setCustomBookmarks] = useState<BookmarkRecord[]>(() => {
    try {
      const saved = localStorage.getItem('nur_mushaf_custom_bookmarks');
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return [];
  });

  const [editingBookmarkId, setEditingBookmarkId] = useState<string | null>(null);
  const [editingBookmarkTitle, setEditingBookmarkTitle] = useState<string>('');
  const [newBookmarkTitle, setNewBookmarkTitle] = useState<string>('');
  const [newBookmarkColor, setNewBookmarkColor] = useState<'red' | 'green' | 'blue'>('green');

  const persistBookmarks = (
    nextPrimary: Record<'red' | 'green' | 'blue', BookmarkRecord>,
    nextCustom: BookmarkRecord[] = customBookmarks
  ) => {
    setBookmarks(nextPrimary);
    setCustomBookmarks(nextCustom);
    try {
      localStorage.setItem('nur_mushaf_colored_bookmarks_v2', JSON.stringify(nextPrimary));
      localStorage.setItem(
        'nur_mushaf_colored_bookmarks',
        JSON.stringify({
          red: nextPrimary.red,
          yellow: nextPrimary.blue,
          green: nextPrimary.green
        })
      );
      localStorage.setItem('nur_mushaf_custom_bookmarks', JSON.stringify(nextCustom));
    } catch {
      // ignore
    }
  };

  // ============================================================================
  // 2. FAVORITE AYAHS (المفضلة) & AYAH NOTES (الملاحظات)
  // ============================================================================
  const [favoriteAyahs, setFavoriteAyahs] = useState<Record<string, FavoriteAyahRecord>>(() => {
    try {
      const saved = localStorage.getItem('nur_favorite_ayahs');
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return {};
  });

  const [ayahNotes, setAyahNotes] = useState<Record<string, AyahNoteRecord>>(() => {
    try {
      const saved = localStorage.getItem('nur_mushaf_ayah_notes');
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return {};
  });
  const [noteDraftText, setNoteDraftText] = useState<string>('');

  const getAyahKey = (ayah: PageAyah | null): string => {
    if (!ayah) return '';
    return `${ayah.surah.number}:${ayah.numberInSurah}`;
  };

  const handleToggleFavoriteAyah = (ayah: PageAyah) => {
    const key = getAyahKey(ayah);
    const next = { ...favoriteAyahs };
    if (next[key]) {
      delete next[key];
      showToast(
        `أُزيلت الآية (${ayah.surah.name}: ${toArabicDigits(ayah.numberInSurah)}) من المفضلة`
      );
    } else {
      next[key] = {
        key,
        surahNumber: ayah.surah.number,
        surahName: ayah.surah.name,
        ayahNumberInSurah: ayah.numberInSurah,
        page: currentPage,
        text: ayah.text,
        dateStr: getArabicDate()
      };
      showToast(
        `حُفظت الآية (${ayah.surah.name}: ${toArabicDigits(ayah.numberInSurah)}) في المفضلة`
      );
    }
    setFavoriteAyahs(next);
    try {
      localStorage.setItem('nur_favorite_ayahs', JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleSaveAyahNote = () => {
    if (!selectedAyah) return;
    const key = getAyahKey(selectedAyah);
    const trimmed = noteDraftText.trim();
    const next = { ...ayahNotes };
    if (!trimmed) {
      delete next[key];
      setAyahNotes(next);
      try {
        localStorage.setItem('nur_mushaf_ayah_notes', JSON.stringify(next));
      } catch {
        // ignore
      }
      showToast('تم حذف الملاحظة');
      return;
    }

    next[key] = {
      id: key,
      key,
      surahNumber: selectedAyah.surah.number,
      surahName: selectedAyah.surah.name,
      ayahNumberInSurah: selectedAyah.numberInSurah,
      page: currentPage,
      ayahText: selectedAyah.text,
      noteText: trimmed,
      updatedAt: getArabicDate()
    };
    setAyahNotes(next);
    try {
      localStorage.setItem('nur_mushaf_ayah_notes', JSON.stringify(next));
    } catch {
      // ignore
    }
    showToast(
      `تم حفظ ملاحظتك على ${selectedAyah.surah.name}: ${toArabicDigits(
        selectedAyah.numberInSurah
      )}`
    );
  };

  const handleDeleteAyahNote = (key: string) => {
    const next = { ...ayahNotes };
    delete next[key];
    setAyahNotes(next);
    if (selectedAyah && getAyahKey(selectedAyah) === key) {
      setNoteDraftText('');
    }
    try {
      localStorage.setItem('nur_mushaf_ayah_notes', JSON.stringify(next));
    } catch {
      // ignore
    }
    showToast('تم حذف الملاحظة');
  };

  // Derive canonical Surah (name + order 1..114) and Juz (1..30) accurately and instantaneously for all 604 pages
  const canonicalSurahForPage = useMemo(() => {
    if (selectedAyah && pageAyahsPageNum === currentPage) {
      const found = SURAHS_LIST.find((s) => s.number === selectedAyah.surah.number);
      if (found) return found;
    }
    const startingOnPage = SURAHS_LIST.find((s) => s.pageStart === currentPage);
    if (startingOnPage) return startingOnPage;
    return (
      SURAHS_LIST.slice()
        .reverse()
        .find((s) => s.pageStart <= currentPage) || SURAHS_LIST[0]
    );
  }, [currentPage, selectedAyah, pageAyahsPageNum]);

  const currentSurahName = canonicalSurahForPage.name;
  const currentSurahNumber = canonicalSurahForPage.number;
  const currentSurahCirclesMeta = useMemo(
    () => getSurahBannerCirclesMeta(currentSurahNumber),
    [currentSurahNumber]
  );
  const pageSurahBanners = useMemo(
    () => getPageSurahBanners(currentPage),
    [currentPage]
  );

  // State for (ف) فضل السورة and (س) سبب نزول السورة modal
  const [scholarlyModalState, setScholarlyModalState] = useState<{
    isOpen: boolean;
    surahNumber: number;
    initialTab: ScholarlyEntryType;
  }>({
    isOpen: false,
    surahNumber: 1,
    initialTab: 'virtue'
  });

  const openSurahScholarlyModal = useCallback(
    (surahNum: number, tab: ScholarlyEntryType) => {
      setScholarlyModalState({
        isOpen: true,
        surahNumber: surahNum,
        initialTab: tab
      });
    },
    []
  );

  const currentJuz = useMemo(() => {
    if (selectedAyah && pageAyahsPageNum === currentPage && selectedAyah.juz) {
      return Math.max(1, Math.min(30, selectedAyah.juz));
    }
    const matchingHizb =
      MUSHAF_60_HIZBS.slice()
        .reverse()
        .find((h) => h.page <= currentPage) || MUSHAF_60_HIZBS[0];
    return matchingHizb.juz;
  }, [currentPage, selectedAyah, pageAyahsPageNum]);

  const currentJuzVerbal = ARABIC_JUZ_NAMES[currentJuz - 1] || `الجزء ${toArabicDigits(currentJuz)}`;

  // Compute Exact Per-Line, Per-Word Ayah Segments ONLY when pageAyahs belongs to currentPage
  const pageLineSegments = useMemo(
    () =>
      pageAyahsPageNum === currentPage
        ? computePageLineSegments(currentPage, pageAyahs)
        : [],
    [currentPage, pageAyahs, pageAyahsPageNum]
  );

  // Group segments by lineNumber (1..15) for the instant Uthmani 15-line vector layer
  const grouped15Lines = useMemo(() => {
    const map = new Map<number, AyahLineSegment[]>();
    for (const seg of pageLineSegments) {
      if (!map.has(seg.lineNumber)) map.set(seg.lineNumber, []);
      map.get(seg.lineNumber)!.push(seg);
    }
    return map;
  }, [pageLineSegments]);

  // Exact Hizb calculation (1..60) linked to authentic Quranic positions & dynamic Ayah selection
  const currentHizbMeta = useMemo(() => {
    if (selectedAyah && selectedAyah.hizbQuarter) {
      const hNum = Math.max(1, Math.min(60, Math.ceil(selectedAyah.hizbQuarter / 4)));
      return MUSHAF_60_HIZBS[hNum - 1] || MUSHAF_60_HIZBS[0];
    }
    let matched = MUSHAF_60_HIZBS[0];
    for (const item of MUSHAF_60_HIZBS) {
      if (item.page <= currentPage) {
        matched = item;
      } else {
        break;
      }
    }
    return matched;
  }, [currentPage, selectedAyah]);

  // Detect if a Hizb begins on the current page & find its vertical position (topPct) on the page
  const hizbStartOnPage = useMemo(() => {
    const found = MUSHAF_60_HIZBS.find((h) => h.page === currentPage);
    if (!found) return null;
    const startSeg = pageLineSegments.find(
      (s) => s.surahNumber === found.surah && s.ayahNumberInSurah === found.ayah
    );
    const topPct = startSeg ? Math.min(82, Math.max(10, startSeg.topPct + 1)) : 14;
    return {
      ...found,
      topPct
    };
  }, [currentPage, pageLineSegments]);

  // Exact Hizb & Quarter calculation (1..60 Hizb in English Numerals + Quarter fraction 1/4, 1/2, 3/4)
  const currentHizbQuarterDisplay = useMemo(() => {
    let activeQuarter = 0;

    if (selectedAyah && selectedAyah.hizbQuarter) {
      activeQuarter = selectedAyah.hizbQuarter;
    } else if (pageAyahsPageNum === currentPage && pageAyahs.length > 0) {
      // Check if a new Rub' / Hizb quarter starts on this page, or use the page's primary hizbQuarter
      const quartersOnPage = pageAyahs
        .map((a) => a.hizbQuarter)
        .filter((q): q is number => typeof q === 'number' && q > 0);
      if (quartersOnPage.length > 0) {
        activeQuarter = Math.max(...quartersOnPage);
      }
    }

    if (activeQuarter > 0) {
      const hizbNum = Math.max(1, Math.min(60, Math.ceil(activeQuarter / 4)));
      const englishHizbStr = toEnglishHizbNumber(hizbNum);
      const rem = (activeQuarter - 1) % 4;
      const quarterFraction =
        rem === 1 ? '1/4' : rem === 2 ? '1/2' : rem === 3 ? '3/4' : '';
      const hizbMeta = MUSHAF_60_HIZBS[hizbNum - 1] || currentHizbMeta;
      return {
        hizbNum,
        englishHizbStr,
        quarterFraction,
        fullLabel: quarterFraction
          ? `${quarterFraction} الحزب ${englishHizbStr}`
          : `الحزب ${englishHizbStr}`,
        hizbMeta
      };
    }

    // Synchronous fallback while pageAyahs is loading
    const hizbIdx = MUSHAF_60_HIZBS.findIndex((h) => h.hizb === currentHizbMeta.hizb);
    const nextHizb = MUSHAF_60_HIZBS[hizbIdx + 1];
    const startP = currentHizbMeta.page;
    const endP = nextHizb ? nextHizb.page : 605;
    const span = Math.max(1, endP - startP);
    const rel = Math.max(0, currentPage - startP);
    const approxRem = Math.min(3, Math.floor((rel / span) * 4));
    const quarterFraction =
      approxRem === 1 ? '1/4' : approxRem === 2 ? '1/2' : approxRem === 3 ? '3/4' : '';
    const englishHizbStr = toEnglishHizbNumber(currentHizbMeta.hizb);

    return {
      hizbNum: currentHizbMeta.hizb,
      englishHizbStr,
      quarterFraction,
      fullLabel: quarterFraction
        ? `${quarterFraction} الحزب ${englishHizbStr}`
        : `الحزب ${englishHizbStr}`,
      hizbMeta: currentHizbMeta
    };
  }, [currentPage, selectedAyah, pageAyahs, pageAyahsPageNum, currentHizbMeta]);

  // Fast Page Navigation with Instant Synchronous Cache Lookup and Stable Callback Reference
  const currentPageRef = useRef<number>(currentPage);
  currentPageRef.current = currentPage;

  const onPageChangeRef = useRef(onPageChange);
  onPageChangeRef.current = onPageChange;

  const pendingTargetRef = useRef<{
    page: number;
    ayahNumberInSurah?: number;
    surahNumber?: number;
    position?: 'first' | 'last';
  } | null>(null);
  const pendingTapCoordsRef = useRef<{
    page: number;
    xPctFromLeft: number;
    yPctFromTop: number;
  } | null>(null);
  const prevInitialPageRef = useRef<number | undefined>(initialPage);

  const goToPage = useCallback(
    (
      newPage: number,
      targetAyahNumInSurah?: number,
      targetSurahNum?: number,
      targetPosition?: 'first' | 'last'
    ) => {
      const clamped = Math.max(1, Math.min(604, newPage));
      currentPageRef.current = clamped;
      prevInitialPageRef.current = clamped;
      pendingTapCoordsRef.current = null;
      setCurrentPage(clamped);

      // Check if image was already loaded in this session -> 0ms instant display!
      setPageImageLoaded(loadedPageImagesCache.has(clamped));
      setPageImageError(false);

      const hasExplicitTarget =
        targetAyahNumInSurah !== undefined || targetPosition !== undefined;

      // Synchronously update pageAyahs from cache (never fake «آية» placeholder text)
      const syncCached = getCachedMushafPageSync(clamped);
      const immediateAyahs = syncCached && syncCached.length > 0 ? syncCached : [];

      setPageAyahs(immediateAyahs);
      setPageAyahsPageNum(clamped);

      if (syncCached && syncCached.length > 0) {
        if (hasExplicitTarget) {
          let found: PageAyah | null = null;
          if (targetPosition === 'first') {
            found = syncCached[0] || null;
          } else if (targetPosition === 'last') {
            found = syncCached[syncCached.length - 1] || null;
          } else if (targetAyahNumInSurah !== undefined) {
            found =
              syncCached.find(
                (a) =>
                  (targetSurahNum ? a.surah.number === targetSurahNum : true) &&
                  a.numberInSurah === targetAyahNumInSurah
              ) || null;
          }
          setSelectedAyah(found);
          pendingTargetRef.current = null;
        } else {
          // Normal page flip: ALWAYS clear previous selection and never select any Ayah automatically
          setSelectedAyah(null);
          pendingTargetRef.current = null;
        }
      } else {
        setSelectedAyah(null);
        pendingTargetRef.current = hasExplicitTarget
          ? {
              page: clamped,
              ayahNumberInSurah: targetAyahNumInSurah,
              surahNumber: targetSurahNum,
              position: targetPosition
            }
          : null;
      }

      setIsPlayingAyahAudio(false);
      setIsRangePlaying(false);
      if (!hasExplicitTarget) {
        setIsAyahSheetOpen(false);
        setSheetExpanded(false);
      }
      unifiedAudioEngine.stopSection('mushaf-ayah');

      try {
        localStorage.setItem('nur_mushaf_last_page', String(clamped));
        localStorage.setItem('nur_khitma_page', String(clamped));
      } catch {
        // ignore
      }

      if (onPageChangeRef.current) {
        onPageChangeRef.current(clamped);
      }
    },
    []
  );

  // Sync external initialPage prop changes ONLY when initialPage was changed externally by parent
  useEffect(() => {
    if (
      initialPage &&
      initialPage >= 1 &&
      initialPage <= 604 &&
      prevInitialPageRef.current !== initialPage
    ) {
      prevInitialPageRef.current = initialPage;
      if (currentPageRef.current !== initialPage) {
        goToPage(initialPage);
      }
    }
  }, [initialPage, goToPage]);

  // Priority Current Page Fetch + Lightweight Neighbor Preloading (currentPage + 1, currentPage - 1)
  useEffect(() => {
    let isCancelled = false;
    let preloadTimer: ReturnType<typeof setTimeout> | null = null;

    const loadCurrentAndPreloadNeighbors = async () => {
      const ayahsList = await fetchAndCacheMushafPage(currentPage);
      if (isCancelled || currentPageRef.current !== currentPage) return;

      if (ayahsList && ayahsList.length > 0) {
        setPageAyahs(ayahsList);
        setPageAyahsPageNum(currentPage);

        // 1. If the user tapped on the page while ayahsList was still loading, resolve that exact tap now!
        const pendingTap = pendingTapCoordsRef.current;
        if (pendingTap && pendingTap.page === currentPage) {
          pendingTapCoordsRef.current = null;
          const computedSegs = computePageLineSegments(currentPage, ayahsList);
          const tappedAyah = findAyahInSegments(
            computedSegs,
            ayahsList,
            pendingTap.xPctFromLeft,
            pendingTap.yPctFromTop
          );
          if (tappedAyah) {
            setSelectedAyah(tappedAyah);
            setSheetDragOffsetY(0);
            setIsAyahSheetOpen(true);
          }
        } else {
          // 2. Otherwise, only update selectedAyah if an explicit target (e.g. bookmark/note/favorite jump) was requested,
          //    or if the user had already selected an Ayah on THIS same page. NEVER auto-select ayahsList[0]!
          setSelectedAyah((prev) => {
            const target = pendingTargetRef.current;
            if (target && target.page === currentPage) {
              pendingTargetRef.current = null;
              if (target.position === 'first') return ayahsList[0] || null;
              if (target.position === 'last') return ayahsList[ayahsList.length - 1] || null;
              if (target.ayahNumberInSurah !== undefined) {
                return (
                  ayahsList.find(
                    (a) =>
                      (target.surahNumber ? a.surah.number === target.surahNumber : true) &&
                      a.numberInSurah === target.ayahNumberInSurah
                  ) || null
                );
              }
            }
            if (prev) {
              const updatedPrev = ayahsList.find(
                (a) =>
                  a.surah.number === prev.surah.number &&
                  a.numberInSurah === prev.numberInSurah
              );
              return updatedPrev || null;
            }
            return null;
          });
        }
      }

      // Preload next & previous pages (text + image) quickly in the background while reading current page
      preloadTimer = setTimeout(() => {
        if (isCancelled || currentPageRef.current !== currentPage) return;
        if (currentPage < 604) {
          preloadMushafPageImage(currentPage + 1);
          void fetchAndCacheMushafPage(currentPage + 1);
        }
        if (currentPage + 2 <= 604) {
          void fetchAndCacheMushafPage(currentPage + 2);
        }
        if (currentPage > 1) {
          preloadMushafPageImage(currentPage - 1);
          void fetchAndCacheMushafPage(currentPage - 1);
        }
      }, 120);
    };

    void loadCurrentAndPreloadNeighbors();

    return () => {
      isCancelled = true;
      if (preloadTimer) {
        clearTimeout(preloadTimer);
      }
    };
  }, [currentPage]);

  // ============================================================================
  // 3. INSTANT LIBRARY & TAFSIR LOADER (0ms Synchronous Cache Hit + On-Demand Fetch)
  // ============================================================================
  const loadLibraryData = useCallback(
    async (ayah: PageAyah, option: LinguisticOption) => {
      // 1. Check Synchronous Local Cache First (0ms — no spinner if already cached!)
      if (option.id === 'asbab') {
        const asbabText = getAsbabAlNuzul(
          ayah.surah.number,
          ayah.numberInSurah,
          ayah.surah.name
        );
        setLibraryIrabData(null);
        setLibraryContent(asbabText);
        setIsLoadingLibrary(false);
        return;
      }

      if (option.id === 'irab') {
        const irabObj = getAyahIrab(
          ayah.surah.number,
          ayah.numberInSurah,
          ayah.text,
          ayah.surah.name
        );
        setLibraryContent('');
        setLibraryIrabData(irabObj);
        setIsLoadingLibrary(false);
        return;
      }

      if (option.id === 'maani') {
        const syncMaani = getCachedWordMeaningsSync(
          ayah.surah.number,
          ayah.numberInSurah,
          ayah.text,
          ayah.surah.name
        );
        if (syncMaani) {
          setLibraryIrabData(null);
          setLibraryContent(syncMaani);
          setIsLoadingLibrary(false);
          return;
        }
        setIsLoadingLibrary(true);
        setLibraryIrabData(null);
        const text = await fetchWordMeanings(
          ayah.surah.number,
          ayah.numberInSurah,
          ayah.number,
          ayah.text,
          ayah.surah.name,
          currentPage
        );
        setLibraryContent(text);
        setIsLoadingLibrary(false);
        return;
      }

      const tafsirType = option.id as ClassicalTafsirType;
      const syncTafsir = getCachedTafsirSync(
        tafsirType,
        ayah.surah.number,
        ayah.numberInSurah
      );
      if (syncTafsir) {
        setLibraryIrabData(null);
        setLibraryContent(syncTafsir);
        setIsLoadingLibrary(false);
        // Ensure rest of currentPage is preloaded in background for this Tafsir
        void preloadPageTafsir(tafsirType, currentPage);
        return;
      }

      // 2. Not in local cache yet -> fetch on-demand & cache page batch
      setIsLoadingLibrary(true);
      setLibraryIrabData(null);
      const tafsirText = await fetchClassicalTafsir(
        tafsirType,
        ayah.surah.number,
        ayah.numberInSurah,
        ayah.number,
        currentPage
      );
      setLibraryContent(tafsirText);
      setIsLoadingLibrary(false);
    },
    [currentPage]
  );

  useEffect(() => {
    if (isLibraryOpen && selectedAyah) {
      void loadLibraryData(selectedAyah, activeLibraryTab);
    }
  }, [isLibraryOpen, selectedAyah, activeLibraryTab, loadLibraryData]);

  // Step between Ayahs on the current page (used in Sheet Header & inside Library)
  const handleStepAyah = (direction: 'prev' | 'next') => {
    if (!selectedAyah || pageAyahs.length === 0) return;
    const idx = pageAyahs.findIndex(
      (a) =>
        a.surah.number === selectedAyah.surah.number &&
        a.numberInSurah === selectedAyah.numberInSurah
    );
    if (direction === 'next') {
      if (idx >= 0 && idx < pageAyahs.length - 1) {
        setSelectedAyah(pageAyahs[idx + 1]);
      } else if (currentPage < 604) {
        goToPage(currentPage + 1, undefined, undefined, 'first');
      }
    } else {
      if (idx > 0) {
        setSelectedAyah(pageAyahs[idx - 1]);
      } else if (currentPage > 1) {
        goToPage(currentPage - 1, undefined, undefined, 'last');
      }
    }
  };

  // Play single Ayah or Range of Ayahs
  const handlePlayAyahAudio = (ayah: PageAyah, customReciter?: Reciter, keepRange = false) => {
    const reciterToUse = customReciter || selectedReciter;
    if (!keepRange) {
      setIsRangePlaying(false);
    }

    if (
      isPlayingAyahAudio &&
      playingAyahNumber === ayah.number &&
      !customReciter &&
      !keepRange
    ) {
      unifiedAudioEngine.stopSection('mushaf-ayah');
      setIsPlayingAyahAudio(false);
      return;
    }

    const audioUrl = getReciterAyahOrSurahAudioUrl(
      reciterToUse,
      ayah.surah.number,
      ayah.numberInSurah
    );
    setPlayingAyahNumber(ayah.number);
    setIsPlayingAyahAudio(true);

    const currentIdxInPage = pageAyahs.findIndex(
      (a) => a.surah.number === ayah.surah.number && a.numberInSurah === ayah.numberInSurah
    );

    unifiedAudioEngine.playTrack(
      {
        id: `mushaf-ayah-${ayah.surah.number}-${ayah.numberInSurah}-${reciterToUse.id}`,
        section: 'mushaf-ayah',
        title: `${ayah.surah.name} — آية ${toArabicDigits(ayah.numberInSurah)}`,
        reciterName: reciterToUse.name,
        surahOrDhikrName: ayah.surah.name,
        primaryUrl: audioUrl
      },
      {
        onPlay: () => setIsPlayingAyahAudio(true),
        onPause: () => setIsPlayingAyahAudio(false),
        onEnded: () => handleAyahEndedRef.current(),
        onNext: () => {
          if (currentIdxInPage >= 0 && currentIdxInPage < pageAyahs.length - 1) {
            const nextAyah = pageAyahs[currentIdxInPage + 1];
            setSelectedAyah(nextAyah);
            handlePlayAyahAudio(nextAyah, reciterToUse, keepRange);
          } else {
            const nextSurahNum = Math.min(114, ayah.surah.number + 1);
            const nextSurahMeta = SURAHS_LIST.find((s) => s.number === nextSurahNum);
            if (nextSurahMeta && nextSurahNum !== ayah.surah.number) {
              const nextSurahUrl = getSurahAudioUrl(reciterToUse.server, nextSurahNum);
              unifiedAudioEngine.playTrack(
                {
                  id: `mushaf-surah-${nextSurahNum}-${reciterToUse.id}`,
                  section: 'mushaf-ayah',
                  title: `سورة ${nextSurahMeta.name}`,
                  reciterName: reciterToUse.name,
                  surahOrDhikrName: nextSurahMeta.name,
                  primaryUrl: nextSurahUrl
                },
                {
                  onPlay: () => setIsPlayingAyahAudio(true),
                  onPause: () => setIsPlayingAyahAudio(false),
                  onEnded: () => setIsPlayingAyahAudio(false),
                  onSectionPreempted: () => setIsPlayingAyahAudio(false)
                }
              );
            }
          }
        },
        onPrev: () => {
          if (currentIdxInPage > 0) {
            const prevAyah = pageAyahs[currentIdxInPage - 1];
            setSelectedAyah(prevAyah);
            handlePlayAyahAudio(prevAyah, reciterToUse, keepRange);
          } else {
            unifiedAudioEngine.seekTo(0);
          }
        },
        onError: () => {
          setIsPlayingAyahAudio(false);
          setIsRangePlaying(false);
          showToast('تعذّر تشغيل المقطع الصوتي حالياً، يرجى المحاولة مرة أخرى');
        },
        onSectionPreempted: () => {
          setIsPlayingAyahAudio(false);
          setIsRangePlaying(false);
        }
      }
    );
  };

  const handleAyahAudioEnded = () => {
    if (isRangePlaying && playRangeQueueRef.current.length > 0) {
      const nextIndex = playRangeIndexRef.current + 1;
      if (nextIndex < playRangeQueueRef.current.length) {
        playRangeIndexRef.current = nextIndex;
        const nextAyah = playRangeQueueRef.current[nextIndex];
        setSelectedAyah(nextAyah);
        handlePlayAyahAudio(nextAyah, undefined, true);
        return;
      } else if (playRangeRemainingRepeatsRef.current > 1) {
        playRangeRemainingRepeatsRef.current -= 1;
        playRangeIndexRef.current = 0;
        const firstAyah = playRangeQueueRef.current[0];
        setSelectedAyah(firstAyah);
        handlePlayAyahAudio(firstAyah, undefined, true);
        return;
      }
    }
    setIsRangePlaying(false);
    setIsPlayingAyahAudio(false);
  };
  handleAyahEndedRef.current = handleAyahAudioEnded;

  const handleStartPlayUntil = () => {
    if (!selectedAyah || pageAyahs.length === 0) return;
    const sameSurahAyahs = pageAyahs.filter(
      (a) =>
        a.surah.number === selectedAyah.surah.number &&
        a.numberInSurah >= selectedAyah.numberInSurah &&
        a.numberInSurah <= playUntilEndAyahNum
    );
    const queue = sameSurahAyahs.length > 0 ? sameSurahAyahs : [selectedAyah];
    playRangeQueueRef.current = queue;
    playRangeIndexRef.current = 0;
    playRangeRemainingRepeatsRef.current = playRangeRepeatCount;
    setIsRangePlaying(true);
    setIsPlayUntilOpen(false);
    handlePlayAyahAudio(queue[0], undefined, true);
    showToast(
      `تشغيل من ${selectedAyah.surah.name}: ${toArabicDigits(
        queue[0].numberInSurah
      )} إلى ${toArabicDigits(queue[queue.length - 1].numberInSurah)}`
    );
  };

  // Copy Ayah with or without Tashkeel
  const handleCopyAyah = (ayah: PageAyah, withTashkeel = true) => {
    const rawText = withTashkeel ? ayah.text : stripArabicTashkeel(ayah.text);
    const formatted = `﴿${rawText}﴾\n[${ayah.surah.name}: ${toArabicDigits(ayah.numberInSurah)}]`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(formatted);
    }
    showToast(
      withTashkeel
        ? 'تم نسخ الآية بالتشكيل مع اسم السورة ورقم الآية'
        : 'تم نسخ الآية بدون تشكيل مع اسم السورة ورقم الآية'
    );
  };

  // Save/Set one of the 3 colored bookmarks (الأحمر، الأخضر، الأزرق)
  const handleSetColoredBookmark = (color: 'red' | 'green' | 'blue') => {
    const targetAyah = selectedAyah || (pageAyahs.length > 0 ? pageAyahs[0] : null);
    const updated: BookmarkRecord = {
      ...bookmarks[color],
      page: currentPage,
      ayahNumberInSurah: targetAyah ? targetAyah.numberInSurah : 1,
      surahNumber: targetAyah ? targetAyah.surah.number : currentSurahNumber,
      surahName: targetAyah ? targetAyah.surah.name : currentSurahName,
      dateStr: getArabicDate()
    };

    const nextPrimary = {
      ...bookmarks,
      [color]: updated
    };
    persistBookmarks(nextPrimary, customBookmarks);
    showToast(
      `تم حفظ ${updated.title} عند ${updated.surahName}: ${toArabicDigits(
        updated.ayahNumberInSurah
      )} - الصفحة ${toArabicDigits(currentPage)}`
    );
  };

  const handleClearColoredBookmark = (color: 'red' | 'green' | 'blue') => {
    const cleared: BookmarkRecord = {
      ...bookmarks[color],
      page: 0,
      ayahNumberInSurah: 0,
      surahNumber: 0,
      surahName: 'غير محدد',
      dateStr: '—'
    };
    persistBookmarks({ ...bookmarks, [color]: cleared }, customBookmarks);
    showToast(`تم تفريغ موضع ${bookmarks[color].title}`);
  };

  const handleCreateCustomBookmark = (e: React.FormEvent) => {
    e.preventDefault();
    const targetAyah = selectedAyah || (pageAyahs.length > 0 ? pageAyahs[0] : null);
    const title = newBookmarkTitle.trim() || `فاصل قراءة (${customBookmarks.length + 1})`;
    const colorHex =
      newBookmarkColor === 'red'
        ? '#d92d20'
        : newBookmarkColor === 'blue'
        ? '#2563eb'
        : '#1b8a4e';
    const created: BookmarkRecord = {
      id: `custom-${Date.now()}`,
      colorType: newBookmarkColor,
      title,
      colorHex,
      bgClass: 'bg-emerald-500/20',
      borderClass: 'border-emerald-500',
      textClass: 'text-emerald-600',
      page: currentPage,
      ayahNumberInSurah: targetAyah ? targetAyah.numberInSurah : 1,
      surahNumber: targetAyah ? targetAyah.surah.number : currentSurahNumber,
      surahName: targetAyah ? targetAyah.surah.name : currentSurahName,
      dateStr: getArabicDate(),
      isCustom: true
    };
    const nextCustom = [created, ...customBookmarks];
    persistBookmarks(bookmarks, nextCustom);
    setNewBookmarkTitle('');
    showToast(`تم إنشاء الفاصل «${title}» في الصفحة ${toArabicDigits(currentPage)}`);
  };

  const handleJumpToBookmark = (bm: BookmarkRecord) => {
    if (!bm.page || bm.page < 1) {
      showToast('هذا الفاصل غير محفوظ في صفحة بعد، اضغط حفظ لتثبيته');
      return;
    }
    setIsBookmarksSheetOpen(false);
    setIsAyahSheetOpen(false);
    goToPage(bm.page, bm.ayahNumberInSurah, bm.surahNumber);
    showToast(
      `الانتقال إلى ${bm.title}: ${bm.surahName} (${toArabicDigits(
        bm.ayahNumberInSurah
      )}) - ص ${toArabicDigits(bm.page)}`
    );
  };

  // Open Share Dialog (نافذة المشاركة كما في الفيديو 00:09 - 00:14)
  const handleOpenShareDialog = () => {
    if (!selectedAyah) return;
    setShareFromAyahNum(selectedAyah.numberInSurah);
    setShareToAyahNum(selectedAyah.numberInSurah);
    setShareFormat('image');
    setIsShareDialogOpen(true);
  };

  // Execute Share from the Share Dialog
  const handleExecuteShare = async () => {
    if (!selectedAyah) return;
    const minNum = Math.min(shareFromAyahNum, shareToAyahNum);
    const maxNum = Math.max(shareFromAyahNum, shareToAyahNum);

    const rangeAyahs = pageAyahs.filter(
      (a) =>
        a.surah.number === selectedAyah.surah.number &&
        a.numberInSurah >= minNum &&
        a.numberInSurah <= maxNum
    );
    const listToShare = rangeAyahs.length > 0 ? rangeAyahs : [selectedAyah];

    if (shareFormat === 'image') {
      setSharedImageAyahsList(
        listToShare.map((a) => ({
          numberInSurah: a.numberInSurah,
          text: a.text
        }))
      );
      setIsShareDialogOpen(false);
      setIsImageCardModalOpen(true);
      return;
    }

    const withTashkeel = shareFormat === 'text_tashkeel';
    const versesBody = listToShare
      .map((a) => {
        const t = withTashkeel ? a.text : stripArabicTashkeel(a.text);
        return `${t} (${toArabicDigits(a.numberInSurah)})`;
      })
      .join(' ');

    const rangeRef =
      minNum === maxNum
        ? `[سورة ${selectedAyah.surah.name}: ${toArabicDigits(minNum)}]`
        : `[سورة ${selectedAyah.surah.name}: ${toArabicDigits(minNum)} - ${toArabicDigits(maxNum)}]`;

    const attribution = shareIncludeAppAttribution ? '\n\nبواسطة تطبيق ترجمان القرآن' : '';
    const fullShareText = `﴿ ${versesBody} ﴾\n${rangeRef}${attribution}`;

    if (navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(fullShareText);
      } catch {
        // ignore
      }
    }

    if (navigator.share) {
      try {
        await navigator.share({
          title: `سورة ${selectedAyah.surah.name}`,
          text: fullShareText
        });
        setIsShareDialogOpen(false);
        return;
      } catch {
        // fallback to clipboard toast
      }
    }

    setIsShareDialogOpen(false);
    showToast(
      withTashkeel
        ? 'تم تجهيز ونسخ نص الآيات بالتشكيل للمشاركة'
        : 'تم تجهيز ونسخ نص الآيات بدون تشكيل للمشاركة'
    );
  };

  // ============================================================================
  // 4. EXACT COORDINATE HIT-TESTING & CONTINUOUS TOUCH/SWIPE NAVIGATION ENGINE
  // ============================================================================
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const pageBoxRef = useRef<HTMLDivElement | null>(null);
  const pageImgRef = useRef<HTMLImageElement | null>(null);
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  const touchLastX = useRef<number | null>(null);
  const touchLastY = useRef<number | null>(null);
  const touchStartTime = useRef<number>(0);
  const touchMaxDistanceRef = useRef<number>(0);
  const isPinchGestureRef = useRef<boolean>(false);
  const lastSwipeTimeRef = useRef<number>(0);
  const lastFlipTimeRef = useRef<number>(0);
  const lastTouchTapTimeRef = useRef<number>(0);
  const activePointerIdRef = useRef<number | null>(null);

  // Immediately mark pageImageLoaded = true if the browser already has the image complete in cache
  useEffect(() => {
    const imgEl = pageImgRef.current;
    if (imgEl && imgEl.complete && imgEl.naturalWidth > 0) {
      loadedPageImagesCache.add(currentPage);
      setPageImageLoaded(true);
    }
  }, [currentPage]);

  // Register a single non-passive touchmove listener on the Mushaf viewport so mobile browsers / Android WebViews
  // NEVER claim horizontal swipes as browser navigation or fire touchcancel after 4-6 page flips!
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onNativeTouchMove = (ev: TouchEvent) => {
      if (ev.touches.length === 1 && touchStartX.current !== null && touchStartY.current !== null) {
        touchLastX.current = ev.touches[0].clientX;
        touchLastY.current = ev.touches[0].clientY;
        const dx = touchLastX.current - touchStartX.current;
        const dy = touchLastY.current - touchStartY.current;
        const dist = Math.hypot(dx, dy);
        if (dist > touchMaxDistanceRef.current) {
          touchMaxDistanceRef.current = dist;
        }
        if (ev.cancelable && dist > 6) {
          ev.preventDefault();
        }
      }
    };
    el.addEventListener('touchmove', onNativeTouchMove, { passive: false });
    return () => {
      el.removeEventListener('touchmove', onNativeTouchMove);
    };
  }, []);

  // Reset touch/pointer tracking whenever any modal opens or closes so touch state is always fresh
  useEffect(() => {
    touchStartX.current = null;
    touchStartY.current = null;
    touchLastX.current = null;
    touchLastY.current = null;
    touchMaxDistanceRef.current = 0;
    isPinchGestureRef.current = false;
    activePointerIdRef.current = null;
  }, [
    isLibraryOpen,
    isBookmarksSheetOpen,
    isFavoritesModalOpen,
    isAudioRecitersOpen,
    isSurahModalOpen,
    isJuzModalOpen,
    isJumpModalOpen,
    isShareDialogOpen,
    isPlayUntilOpen,
    isNotesOpen
  ]);

  /**
   * Find exact Ayah from (relX, relY) percentages (0..100) inside the Mushaf Page Box
   * using our computed AyahLineSegment[] coordinates.
   * Never defaults or falls back to the first Ayah on the page.
   */
  const findAyahAtPagePercent = useCallback(
    (xPctFromLeft: number, yPctFromTop: number): PageAyah | null => {
      if (pageAyahsPageNum !== currentPage || pageAyahs.length === 0) return null;
      return findAyahInSegments(pageLineSegments, pageAyahs, xPctFromLeft, yPctFromTop);
    },
    [currentPage, pageAyahsPageNum, pageAyahs, pageLineSegments]
  );

  const handleSelectAyahAndOpenSheet = useCallback(
    (ayah: PageAyah) => {
      setSelectedAyah(ayah);
      setSheetDragOffsetY(0);
      setIsAyahSheetOpen(true);
      // Warm up Muyassar & Ibn Kathir for this page only when user selects an Ayah
      void preloadPageTafsir('muyassar', currentPageRef.current);
      // Coordinate with BottomNav & Top Controls Bar so they never overlap the open Ayah sheet
      if (isControlsVisible) {
        toggleControls(false);
      }
    },
    [isControlsVisible, toggleControls]
  );

  /**
   * Unified 0ms Page Tap / Press Resolver:
   * Invoked directly from handleTouchEnd on mobile touch devices (so slight finger movement never suppresses taps)
   * and from onClick on desktop mouse devices.
   */
  const handlePageTapAtClientCoords = useCallback(
    (clientX: number, clientY: number) => {
      const boxEl = pageBoxRef.current;
      if (!boxEl) return;
      const rect = boxEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      // Ignore taps outside the vertical Mushaf page box (e.g. top header or bottom footer)
      if (clientY < rect.top - 4 || clientY > rect.bottom + 4) return;

      const rawXPct = ((clientX - rect.left) / rect.width) * 100;
      const rawYPct = ((clientY - rect.top) / rect.height) * 100;
      const xPctFromLeft = Math.max(0, Math.min(100, rawXPct));
      const yPctFromTop = Math.max(0, Math.min(100, rawYPct));

      const activePage = currentPageRef.current;

      // Edge tap navigation (rightmost 5.5% = previous page, leftmost 5.5% = next page)
      if (rawXPct > 94.5) {
        if (activePage > 1) goToPage(activePage - 1);
        return;
      }
      if (rawXPct < 5.5) {
        if (activePage < 604) goToPage(activePage + 1);
        return;
      }

      // If pageAyahs for activePage is still being fetched, record the exact tap coordinates to resolve immediately on load
      if (pageAyahsPageNum !== activePage || pageAyahs.length === 0) {
        pendingTapCoordsRef.current = {
          page: activePage,
          xPctFromLeft,
          yPctFromTop
        };
        return;
      }

      const hitAyah = findAyahAtPagePercent(xPctFromLeft, yPctFromTop);
      if (hitAyah) {
        if (
          selectedAyah &&
          selectedAyah.surah.number === hitAyah.surah.number &&
          selectedAyah.numberInSurah === hitAyah.numberInSurah
        ) {
          if (isAyahSheetOpen) {
            setIsAyahSheetOpen(false);
            setSheetExpanded(false);
            setSelectedAyah(null);
          } else {
            setIsAyahSheetOpen(true);
            if (isControlsVisible) toggleControls(false);
          }
        } else {
          handleSelectAyahAndOpenSheet(hitAyah);
        }
      }
    },
    [
      findAyahAtPagePercent,
      goToPage,
      handleSelectAyahAndOpenSheet,
      isAyahSheetOpen,
      isControlsVisible,
      pageAyahs.length,
      pageAyahsPageNum,
      selectedAyah,
      toggleControls
    ]
  );

  /**
   * Single-page flip helper with a minimal 50ms duplicate-event guard so overlapping touch+pointer events
   * never skip 2 pages, while allowing continuous rapid flipping across all 604 pages without ever locking.
   */
  const executeSwipeGesture = useCallback(
    (deltaX: number, deltaY: number) => {
      const now = Date.now();
      const activePage = currentPageRef.current;

      // Horizontal swipe: Page Flip
      // deltaX > 0: finger moved to the RIGHT (السحب بالإصبع إلى اليمين: الانتقال من الصفحة 5 إلى الصفحة 6)
      // deltaX < 0: finger moved to the LEFT (السحب بالإصبع إلى اليسار: الرجوع من الصفحة 6 إلى الصفحة 5)
      if (Math.abs(deltaX) > 26 && Math.abs(deltaX) > Math.abs(deltaY) * 1.08) {
        lastSwipeTimeRef.current = now;
        if (now - lastFlipTimeRef.current < 50) return true;
        lastFlipTimeRef.current = now;

        if (deltaX > 0) {
          if (activePage < 604) goToPage(activePage + 1);
        } else {
          if (activePage > 1) goToPage(activePage - 1);
        }
        return true;
      }

      // Vertical swipe inside the Mushaf page:
      // - Swipe UP (deltaY < -40): Show the Mushaf menu bar if not already visible
      // - Swipe DOWN (deltaY > 40): Hide the Mushaf menu bar if currently visible
      if (
        !isAyahSheetOpen &&
        !isLibraryOpen &&
        Math.abs(deltaY) > 40 &&
        Math.abs(deltaY) > Math.abs(deltaX) * 1.18
      ) {
        lastSwipeTimeRef.current = now;
        if (deltaY < 0) {
          if (!isControlsVisible) {
            toggleControls(true);
          }
        } else {
          if (isControlsVisible) {
            toggleControls(false);
          }
        }
        return true;
      }

      return false;
    },
    [goToPage, isAyahSheetOpen, isLibraryOpen, isControlsVisible, toggleControls]
  );

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length > 1) {
      isPinchGestureRef.current = true;
      touchStartX.current = null;
      touchStartY.current = null;
      touchLastX.current = null;
      touchLastY.current = null;
      touchMaxDistanceRef.current = 0;
      return;
    }
    isPinchGestureRef.current = false;
    const clientX = e.touches[0].clientX;
    const clientY = e.touches[0].clientY;
    touchStartX.current = clientX;
    touchStartY.current = clientY;
    touchLastX.current = clientX;
    touchLastY.current = clientY;
    touchMaxDistanceRef.current = 0;
    touchStartTime.current = Date.now();
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length > 1) {
      isPinchGestureRef.current = true;
      touchStartX.current = null;
      touchStartY.current = null;
      touchLastX.current = null;
      touchLastY.current = null;
      touchMaxDistanceRef.current = 999;
      return;
    }
    if (touchStartX.current !== null && touchStartY.current !== null && e.touches.length === 1) {
      const curX = e.touches[0].clientX;
      const curY = e.touches[0].clientY;
      touchLastX.current = curX;
      touchLastY.current = curY;
      const dx = curX - touchStartX.current;
      const dy = curY - touchStartY.current;
      const dist = Math.hypot(dx, dy);
      if (dist > touchMaxDistanceRef.current) {
        touchMaxDistanceRef.current = dist;
      }
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (isPinchGestureRef.current || touchStartX.current === null) {
      isPinchGestureRef.current = false;
      touchStartX.current = null;
      touchStartY.current = null;
      touchLastX.current = null;
      touchLastY.current = null;
      touchMaxDistanceRef.current = 0;
      return;
    }
    const changedTouch = e.changedTouches && e.changedTouches.length > 0 ? e.changedTouches[0] : null;
    const endX = changedTouch ? changedTouch.clientX : (touchLastX.current ?? touchStartX.current);
    const endY = changedTouch ? changedTouch.clientY : (touchLastY.current ?? (touchStartY.current ?? 0));
    const deltaX = endX - touchStartX.current;
    const deltaY = endY - (touchStartY.current ?? endY);
    const maxMove = Math.max(touchMaxDistanceRef.current, Math.hypot(deltaX, deltaY));
    const elapsed = Date.now() - touchStartTime.current;

    touchStartX.current = null;
    touchStartY.current = null;
    touchLastX.current = null;
    touchLastY.current = null;
    touchMaxDistanceRef.current = 0;

    const didSwipe = executeSwipeGesture(deltaX, deltaY);
    if (!didSwipe && maxMove <= 28 && elapsed < 700) {
      const targetEl = e.target as HTMLElement | null;
      if (
        targetEl &&
        targetEl.closest('button, a, input, select, textarea, [data-no-page-tap="true"]')
      ) {
        return;
      }
      lastTouchTapTimeRef.current = Date.now();
      handlePageTapAtClientCoords(endX, endY);
    }
  };

  const handleTouchCancel = (e: React.TouchEvent) => {
    // If the mobile browser/WebView fired touchcancel after the user already dragged a valid swipe distance,
    // complete the swipe instead of dropping it!
    if (!isPinchGestureRef.current && touchStartX.current !== null) {
      const changedTouch = e.changedTouches && e.changedTouches.length > 0 ? e.changedTouches[0] : null;
      const endX = changedTouch ? changedTouch.clientX : (touchLastX.current ?? touchStartX.current);
      const endY = changedTouch ? changedTouch.clientY : (touchLastY.current ?? (touchStartY.current ?? 0));
      const deltaX = endX - touchStartX.current;
      const deltaY = endY - (touchStartY.current ?? endY);
      executeSwipeGesture(deltaX, deltaY);
    }
    isPinchGestureRef.current = false;
    touchStartX.current = null;
    touchStartY.current = null;
    touchLastX.current = null;
    touchLastY.current = null;
    touchMaxDistanceRef.current = 0;
  };

  // Pointer fallback for mouse/pen/hybrid dragging (ignores native touch pointers when touch handlers already ran)
  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'touch') return;
    if (e.button !== 0) return;
    activePointerIdRef.current = e.pointerId;
    touchStartX.current = e.clientX;
    touchStartY.current = e.clientY;
    touchLastX.current = e.clientX;
    touchLastY.current = e.clientY;
    touchMaxDistanceRef.current = 0;
    touchStartTime.current = Date.now();
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (e.pointerType === 'touch') return;
    if (activePointerIdRef.current !== e.pointerId || touchStartX.current === null) return;
    touchLastX.current = e.clientX;
    touchLastY.current = e.clientY;
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (e.pointerType === 'touch') return;
    if (activePointerIdRef.current !== e.pointerId || touchStartX.current === null) {
      activePointerIdRef.current = null;
      touchStartX.current = null;
      touchStartY.current = null;
      touchLastX.current = null;
      touchLastY.current = null;
      return;
    }
    const deltaX = e.clientX - touchStartX.current;
    const deltaY = e.clientY - (touchStartY.current ?? e.clientY);
    activePointerIdRef.current = null;
    touchStartX.current = null;
    touchStartY.current = null;
    touchLastX.current = null;
    touchLastY.current = null;

    executeSwipeGesture(deltaX, deltaY);
  };

  const handlePointerCancel = (e: React.PointerEvent) => {
    if (e.pointerType === 'touch') return;
    if (activePointerIdRef.current === e.pointerId && touchStartX.current !== null) {
      const endX = touchLastX.current ?? e.clientX;
      const endY = touchLastY.current ?? e.clientY;
      executeSwipeGesture(endX - touchStartX.current, endY - (touchStartY.current ?? endY));
    }
    activePointerIdRef.current = null;
    touchStartX.current = null;
    touchStartY.current = null;
    touchLastX.current = null;
    touchLastY.current = null;
  };

  // Bottom Sheet Drag Handlers (سحب اللوحة لأعلى لتوسيعها أو لأسفل لإغلاقها بسلاسة)
  const handleSheetDragStart = (clientY: number) => {
    sheetDragStartYRef.current = clientY;
    sheetStartExpandedRef.current = sheetExpanded;
  };

  const handleSheetDragMove = (clientY: number) => {
    if (sheetDragStartYRef.current === null) return;
    const deltaY = clientY - sheetDragStartYRef.current;
    setSheetDragOffsetY(deltaY);
  };

  const handleSheetDragEnd = () => {
    if (sheetDragStartYRef.current === null) return;
    const deltaY = sheetDragOffsetY;
    sheetDragStartYRef.current = null;
    setSheetDragOffsetY(0);

    if (deltaY < -50) {
      setSheetExpanded(true);
    } else if (deltaY > 60) {
      if (sheetStartExpandedRef.current) {
        if (deltaY > 165) {
          setIsAyahSheetOpen(false);
          setSheetExpanded(false);
        } else {
          setSheetExpanded(false);
        }
      } else {
        setIsAyahSheetOpen(false);
        setSheetExpanded(false);
      }
    }
  };

  // Jump to specific page input submit
  const handleJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const p = parseInt(jumpInputValue, 10);
    if (!isNaN(p) && p >= 1 && p <= 604) {
      goToPage(p);
      setIsJumpModalOpen(false);
      setJumpInputValue('');
    } else {
      showToast('يرجى إدخال رقم صفحة صحيح بين ١ و ٦٠٤');
    }
  };

  // Optimal high-clarity Mushaf page image URLs
  const { primary: primaryImageUrl, fallback: fallbackImageUrl } = useMemo(
    () => getOptimalMushafImageUrl(currentPage),
    [currentPage]
  );

  // Check which colored ribbons are pinned to this page
  const hasRedRibbon = bookmarks.red.page === currentPage;
  const hasGreenRibbon = bookmarks.green.page === currentPage;
  const hasBlueRibbon = bookmarks.blue.page === currentPage;

  // Active selected verseKey (highlight stays visible when an Ayah is selected or playing)
  const selectedVerseKey = selectedAyah
    ? `${selectedAyah.surah.number}:${selectedAyah.numberInSurah}`
    : '';
  const isHighlightVisible = Boolean(
    selectedAyah && (isAyahSheetOpen || isPlayingAyahAudio || selectedVerseKey)
  );

  const isSelectedAyahFavorited = selectedAyah
    ? Boolean(favoriteAyahs[getAyahKey(selectedAyah)])
    : false;
  const selectedAyahSavedNote = selectedAyah ? ayahNotes[getAyahKey(selectedAyah)] : undefined;

  // Ayahs of the active Surah on the current page (for Share & Play Until selectors)
  const currentSurahAyahsOnPage = selectedAyah
    ? pageAyahs.filter((a) => a.surah.number === selectedAyah.surah.number)
    : pageAyahs;

  return (
    <div
      dir="rtl"
      data-preserve-dir="true"
      data-mushaf-root="true"
      className={`fixed inset-0 z-30 flex flex-col justify-between overflow-hidden select-none transition-colors duration-200 ${
        isDark ? 'bg-[#12110f] text-[#ece6d8]' : 'bg-[#E9F1E2] text-[#141210]'
      }`}
    >
      {/* Floating Feedback Toast */}
      {toastMessage && (
        <div className="fixed top-[calc(3.5rem+env(safe-area-inset-top,0px))] left-1/2 transform -translate-x-1/2 z-[80] bg-[#1f2421]/95 text-[#f7f6f2] px-4 py-2.5 rounded-2xl shadow-xl flex items-center gap-2 text-[13.5px] font-bold pointer-events-none">
          <Check className="w-4 h-4 text-[#22a05b]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Mushaf Controls Bar (Revealed smoothly when swiping up or clicking top header, enlarged +1 step) */}
      <div
        className={`fixed top-0 inset-x-0 z-40 max-w-2xl mx-auto px-3 pt-[calc(env(safe-area-inset-top,0px)+8px)] pb-2 transition-all duration-300 ease-out ${
          isControlsVisible
            ? 'translate-y-0 opacity-100 pointer-events-auto'
            : '-translate-y-full opacity-0 pointer-events-none'
        }`}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className={`p-2.5 rounded-2xl border backdrop-blur-xl shadow-2xl flex items-center justify-between ${
            isDark
              ? 'bg-[#1b1916]/95 border-amber-500/25 text-white'
              : 'bg-[#f5efe0]/95 border-[#d5c49e] text-[#2b2317]'
          }`}
        >
          <button
            onClick={() => {
              if (isControlsVisible) toggleControls(false);
              setIsSurahModalOpen(true);
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border transition-all cursor-pointer ${
              isDark
                ? 'bg-white/5 hover:bg-white/10 text-amber-200 border-white/5'
                : 'bg-white/80 hover:bg-white text-[#5c492b] border-[#dfd1b2]'
            }`}
          >
            <IslamicArch className={`w-4 h-4 ${isDark ? 'text-amber-400' : 'text-[#8b734b]'}`} />
            <div className="text-right">
              <span className="text-[13.5px] sm:text-sm font-extrabold">
                سورة {currentSurahName} {currentSurahNumber}
              </span>
            </div>
            <ChevronDown
              className={`w-4 h-4 mr-0.5 ${isDark ? 'text-neutral-400' : 'text-[#8b734b]'}`}
            />
          </button>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => {
                if (isControlsVisible) toggleControls(false);
                setIsBookmarksSheetOpen(true);
              }}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[13px] sm:text-[13.5px] font-bold border cursor-pointer ${
                isDark
                  ? 'bg-white/5 hover:bg-white/10 text-rose-300 border-white/5'
                  : 'bg-white/80 hover:bg-white text-[#b42318] border-[#dfd1b2]'
              }`}
              title="الفواصل الملونة"
            >
              <Bookmark className="w-4 h-4 fill-current" />
              <span className="hidden sm:inline">الفواصل</span>
            </button>

            <button
              onClick={() => {
                if (isControlsVisible) toggleControls(false);
                setIsFavoritesModalOpen(true);
              }}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[13px] sm:text-[13.5px] font-bold border cursor-pointer ${
                isDark
                  ? 'bg-white/5 hover:bg-white/10 text-emerald-300 border-white/5'
                  : 'bg-white/80 hover:bg-white text-[#1b8a4e] border-[#dfd1b2]'
              }`}
              title="الآيات المفضلة"
            >
              <Heart className="w-4 h-4" />
              <span className="hidden sm:inline">المفضلة</span>
            </button>

            <button
              onClick={() => {
                if (isControlsVisible) toggleControls(false);
                setIsAudioRecitersOpen(true);
              }}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[13px] sm:text-[13.5px] font-bold border cursor-pointer ${
                isDark
                  ? 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-500/30 text-amber-300'
                  : 'bg-[#efe5ce] hover:bg-[#e6d8b8] border-[#cfb98b] text-[#5c492b]'
              }`}
              title="القراء"
            >
              <Volume2 className="w-4 h-4" />
              <span className="hidden sm:inline">القراء</span>
            </button>

            <button
              onClick={() => {
                if (isControlsVisible) toggleControls(false);
                setIsJumpModalOpen(true);
              }}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[13px] sm:text-[13.5px] font-bold border cursor-pointer ${
                isDark
                  ? 'bg-white/5 hover:bg-white/10 text-neutral-200 border-white/5'
                  : 'bg-white/80 hover:bg-white text-[#3d311f] border-[#dfd1b2]'
              }`}
              title="الانتقال إلى صفحة"
            >
              <Search className={`w-4 h-4 ${isDark ? 'text-amber-300' : 'text-[#8b734b]'}`} />
              <span className="hidden sm:inline">انتقال</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => {
                if (isControlsVisible) toggleControls(false);
                setJuzModalTab('juz');
                setIsJuzModalOpen(true);
              }}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[13px] sm:text-[13.5px] font-bold cursor-pointer ${
                isDark
                  ? 'bg-white/5 hover:bg-white/10 text-neutral-300 border-white/5'
                  : 'bg-white/80 hover:bg-white text-[#5c492b] border-[#dfd1b2]'
              }`}
            >
              <span>
                ج {toArabicDigits(currentJuz)} · ح {toEnglishHizbNumber(currentHizbMeta.hizb)}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 ${isDark ? 'text-neutral-400' : 'text-[#8b734b]'}`}
              />
            </button>

            {onBackToSurahList && (
              <button
                onClick={onBackToSurahList}
                className={`p-1.5 rounded-xl border cursor-pointer ${
                  isDark
                    ? 'bg-white/5 hover:bg-white/10 text-neutral-300 hover:text-amber-300 border-white/5'
                    : 'bg-white/80 hover:bg-white text-[#5c492b] hover:text-[#1b8a4e] border-[#dfd1b2]'
                }`}
                title="فهرس السور"
              >
                <List className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* =====================================================================
          MAIN AUTHENTIC MADINAH MUSHAF VIEWPORT
          - Continuous, non-freezing Touch & Pointer swipe engine across all 604 pages
          - Enlarged by one step (+1 step) for optimal eye comfort without clipping any edge or verse
          - Smoothly coordinates bottom padding when BottomNav is visible vs hidden
          - Side Hizb indicator (1..60) with start-of-Hizb marker and one-tap jump to start of Hizb
          - Single outer ornate page-number frame in the exact bottom center of the page
          - Exact Per-Word / Per-Line Ayah Highlighting (1-line, 2-line, 3-line, & short mid-line ayahs)
         ===================================================================== */}
      <div
        ref={viewportRef}
        data-no-dom-translate="true"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchCancel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        style={{
          touchAction: 'none',
          overscrollBehavior: 'none',
          WebkitUserSelect: 'none',
          userSelect: 'none'
        }}
        className={`relative flex-1 min-h-0 w-full h-[100dvh] flex flex-col items-center justify-between overflow-hidden transition-all duration-300 ease-out pl-[env(safe-area-inset-left,0px)] pr-[env(safe-area-inset-right,0px)] ${
          isDark ? 'bg-[#12110f]' : 'bg-[#E9F1E2]'
        } ${
          isControlsVisible
            ? 'pt-[calc(64px+env(safe-area-inset-top,0px))] pb-[calc(68px+env(safe-area-inset-bottom,0px))]'
            : 'pt-[calc(env(safe-area-inset-top,0px)+4px)] pb-[calc(env(safe-area-inset-bottom,0px)+6px)]'
        }`}
      >
        {/* =================================================================
            TOP HEADER OF EVERY MUSHAF PAGE (1..604 WITHOUT EXCEPTION):
            - Right side (جهة اليمين): اسم السورة ورقم ترتيبها (مثال: سورة الكهف 18)
            - Left side (جهة اليسار): رقم الجزء (مثال: الجزء الخامس عشر)
           ================================================================= */}
        <div
          dir="rtl"
          data-no-dom-translate="true"
          data-no-page-tap="true"
          className="relative w-full max-w-[568px] mx-auto px-3 sm:px-4 pt-1 pb-0.5 flex items-center justify-between gap-2 z-25 shrink-0"
        >
          {/* جهة اليمين: اسم السورة ورقم ترتيبها (مثال: سورة الكهف 18) */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (isControlsVisible) toggleControls(false);
              setIsSurahModalOpen(true);
            }}
            title={`سورة ${currentSurahName} ${currentSurahNumber} — اضغط لفتح فهرس السور`}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-[13px] sm:text-[14.5px] font-extrabold transition-colors cursor-pointer select-none ${
              isDark
                ? 'bg-[#1a1713]/90 border-[#b99b66]/35 text-[#e6cf9e] hover:border-[#d4b67d]'
                : 'bg-[#f6efe0]/95 border-[#c8b282] text-[#4a381d] hover:border-[#9e814d]'
            }`}
          >
            <span>سورة {currentSurahName}</span>
            <span
              dir="ltr"
              data-no-dom-translate="true"
              style={{
                fontFamily: "'Cairo', 'Tajawal', system-ui, -apple-system, sans-serif",
                fontVariantNumeric: 'tabular-nums lining-nums'
              }}
              className="font-extrabold"
            >
              {currentSurahNumber}
            </span>
          </button>

          {/* جهة اليسار: رقم الجزء (مثال: الجزء الخامس عشر) */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (isControlsVisible) toggleControls(false);
              setJuzModalTab('juz');
              setIsJuzModalOpen(true);
            }}
            title={`${currentJuzVerbal} — اضغط لفتح فهرس الأجزاء الثلاثين`}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-[13px] sm:text-[14.5px] font-extrabold transition-colors cursor-pointer select-none ${
              isDark
                ? 'bg-[#1a1713]/90 border-[#b99b66]/35 text-[#e6cf9e] hover:border-[#d4b67d]'
                : 'bg-[#f6efe0]/95 border-[#c8b282] text-[#4a381d] hover:border-[#9e814d]'
            }`}
          >
            <span>{currentJuzVerbal}</span>
          </button>
        </div>

        {/* Hanging Colored Bookmark Ribbons at Top Edge (الأحمر، الأخضر، الأزرق) */}
        <div className="absolute top-[calc(2.25rem+env(safe-area-inset-top,0px))] left-6 sm:left-12 z-25 flex items-start gap-1.5 pointer-events-none">
          {hasRedRibbon && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (isControlsVisible) toggleControls(false);
                setIsBookmarksSheetOpen(true);
              }}
              className="pointer-events-auto bg-[#d92d20] text-white w-5.5 sm:w-6 h-8.5 shadow-md rounded-b-md flex items-end justify-center pb-1 transition-transform hover:scale-105"
              title="الفاصل الأحمر محفوظ في هذه الصفحة"
            >
              <Bookmark className="w-3.5 h-3.5 fill-current" />
            </button>
          )}
          {hasGreenRibbon && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (isControlsVisible) toggleControls(false);
                setIsBookmarksSheetOpen(true);
              }}
              className="pointer-events-auto bg-[#1b8a4e] text-white w-5.5 sm:w-6 h-8.5 shadow-md rounded-b-md flex items-end justify-center pb-1 transition-transform hover:scale-105"
              title="الفاصل الأخضر محفوظ في هذه الصفحة"
            >
              <Bookmark className="w-3.5 h-3.5 fill-current" />
            </button>
          )}
          {hasBlueRibbon && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (isControlsVisible) toggleControls(false);
                setIsBookmarksSheetOpen(true);
              }}
              className="pointer-events-auto bg-[#2563eb] text-white w-5.5 sm:w-6 h-8.5 shadow-md rounded-b-md flex items-end justify-center pb-1 transition-transform hover:scale-105"
              title="الفاصل الأزرق محفوظ في هذه الصفحة"
            >
              <Bookmark className="w-3.5 h-3.5 fill-current" />
            </button>
          )}
        </div>

        {/* =================================================================
            MUSHAF PAGE BODY:
            - Unified, permanently mounted pageBoxRef container so touchstart e.target is NEVER detached from the DOM!
            - Enlarged by one step (+1 step) for optimal eye comfort and readability
            - Uses proportional container sizing so ZERO words, verses, or page edges are ever clipped
           ================================================================= */}
        <div className="relative flex-1 min-h-0 w-full max-w-[568px] mx-auto px-1.5 sm:px-3 py-0.5 flex items-center justify-center overflow-hidden">
          <div className="w-full h-full flex items-center justify-center overflow-hidden">
            <div
              ref={pageBoxRef}
              onClick={(e) => {
                if (isTarteelMode) return;
                const now = Date.now();
                // Ignore synthetic click immediately following a touch swipe or native touchEnd tap
                if (
                  now - lastSwipeTimeRef.current < 360 ||
                  now - lastTouchTapTimeRef.current < 480
                ) {
                  return;
                }
                handlePageTapAtClientCoords(e.clientX, e.clientY);
              }}
              className="relative w-full h-full max-w-[calc((100dvh-68px-env(safe-area-inset-top,0px)-env(safe-area-inset-bottom,0px))*0.74)] mx-auto select-none cursor-pointer"
            >
              {/* Free Tarteel Recitation Training Mode Overlay (blank page start -> voice reveals ayahs sequentially) */}
              {isTarteelMode && (
                <TarteelTrainingOverlay
                  currentPage={currentPage}
                  pageAyahs={pageAyahsPageNum === currentPage ? pageAyahs : []}
                  isLoadingPage={pageAyahsPageNum !== currentPage || pageAyahs.length === 0}
                  isDark={isDark}
                  onExit={() => setIsTarteelMode(false)}
                  onGoToPage={(targetPage) => goToPage(targetPage)}
                />
              )}

              {/* 0ms Instant Progressive & Offline 15-Line Vector Layer (immediate fallback Arabic font -> seamless swap to UthmanicHafs, NEVER fake «آية» text) */}
              {!isTarteelMode && (!pageImageLoaded || pageImageError) && pageAyahsPageNum === currentPage && (
                <div
                  data-quran-preserve="true"
                  dir="rtl"
                  className={`absolute inset-0 flex flex-col justify-between py-[1.4%] px-[3.2%] pointer-events-none z-10 ${
                    isDark ? 'bg-[#12110f] text-[#ece6d8]' : 'bg-[#E9F1E2] text-[#141210]'
                  }`}
                >
                  {pageAyahs.length > 0 ? (
                    Array.from({ length: 15 }, (_, idx) => {
                      const lineNum = idx + 1;
                      const segs = grouped15Lines.get(lineNum) || [];
                      return (
                        <div
                          key={lineNum}
                          className={`w-full flex items-center justify-between text-[24.5px] sm:text-[27.5px] leading-[1.75] whitespace-nowrap overflow-visible ${
                            isUthmaniFontReady ? 'font-mushaf-uthmani' : ''
                          } ${isDark ? 'text-[#ece6d8]' : 'text-[#141210]'}`}
                          style={{
                            height: '6.45%',
                            fontFamily: isUthmaniFontReady ? undefined : MUSHAF_FAST_FALLBACK_FONT
                          }}
                        >
                          <div
                            className="w-full text-justify"
                            style={{ textAlignLast: 'justify', wordSpacing: '0.04em' }}
                          >
                            {segs.map((s) => (
                              <span key={s.key}>
                                {renderTextWithOrnateMedallions(s.textUthmani)}{' '}
                              </span>
                            ))}
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    /* Subtle clean shimmer lines during brief initial fetch — NEVER displays fake «آية» text */
                    Array.from({ length: 15 }, (_, idx) => (
                      <div
                        key={`skel-${idx}`}
                        className="w-full flex items-center"
                        style={{ height: '6.45%' }}
                      >
                        <div
                          className={`h-3.5 rounded-full animate-pulse ${
                            isDark ? 'bg-[#2a251d]' : 'bg-[#d6e2cc]'
                          }`}
                          style={{ width: idx === 0 || idx === 14 ? '72%' : '96%' }}
                        />
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Authentic King Fahd Complex Madinah Mushaf Page Image */}
              {!isTarteelMode && !pageImageError && (
                <img
                  ref={pageImgRef}
                  src={primaryImageUrl}
                  alt={`مصحف المدينة المنورة - صفحة ${currentPage}`}
                  referrerPolicy="no-referrer"
                  onLoad={() => {
                    loadedPageImagesCache.add(currentPage);
                    setPageImageLoaded(true);
                  }}
                  onError={(e) => {
                    const imgEl = e.currentTarget;
                    if (imgEl.src !== fallbackImageUrl) {
                      imgEl.src = fallbackImageUrl;
                    } else {
                      setPageImageError(true);
                      setPageImageLoaded(true);
                    }
                  }}
                  style={{
                    filter: isDark
                      ? 'invert(0.92) hue-rotate(180deg) sepia(0.16) contrast(1.04)'
                      : 'none',
                    mixBlendMode: isDark ? 'normal' : 'multiply'
                  }}
                  className={`w-full h-full block object-fill transition-opacity duration-100 pointer-events-none ${
                    pageImageLoaded ? 'opacity-100' : 'opacity-0'
                  }`}
                  loading="eager"
                  draggable={false}
                />
              )}

              {/* EXACT PER-LINE, PER-AYAH BOUNDING SEGMENTS (AyahLineSegment[])
                  CRITICAL: pointer-events-none ensures these dynamic overlays NEVER capture touchstart e.target
                  or abort browser touch streams when unmounted on page flip! */}
              {!isTarteelMode && pageLineSegments.map((seg) => {
                const isThisAyahSelected =
                  isHighlightVisible && seg.verseKey === selectedVerseKey;
                if (!isThisAyahSelected) return null;
                return (
                  <div
                    key={seg.key}
                    data-verse-key={seg.verseKey}
                    data-surah={seg.surahNumber}
                    data-ayah={seg.ayahNumberInSurah}
                    style={{
                      top: `${seg.topPct}%`,
                      height: `${seg.heightPct}%`,
                      right: `${seg.rightPct}%`,
                      width: `${seg.widthPct}%`,
                      backgroundColor: isDark
                        ? 'rgba(214, 180, 98, 0.24)'
                        : 'rgba(196, 174, 120, 0.34)',
                      mixBlendMode: isDark ? 'normal' : 'multiply',
                      boxShadow: isDark
                        ? 'inset 0 0 0 1px rgba(214, 180, 98, 0.36)'
                        : 'inset 0 0 0 1px rgba(168, 142, 85, 0.32)'
                    }}
                    className="absolute rounded-[5px] transition-colors duration-100 pointer-events-none z-20"
                  />
                );
              })}
            </div>
          </div>
        </div>

        {/* =================================================================
            DEDICATED BOTTOM FOOTER ROW (OUTSIDE THE 15 VERSE LINES):
            1. Center: Page Number inside its single ornate Islamic frame (٥٠٥)
            2. Left beside it (matching Screenshot_٢٠٢٦١١١٤_١٧١٠١٧_Ayah.jpg):
               Independent, compact, clearly bordered Hizb & Quarter frame (e.g. ١/٤ الحزب ٥١)
               with crisp readable numbers and ZERO overlap with any verse letter, diacritic, or ayah number!
           ================================================================= */}
        <div
          data-no-page-tap="true"
          className="relative w-full max-w-[568px] mx-auto pt-1 pb-2 flex items-center justify-center px-4 z-20 shrink-0"
        >
          {/* Bottom-Right Controls: Back-to-Home Arrow Button + Free Tarteel Voice Recitation Mic Button */}
          <div className="absolute right-3 sm:right-5 flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              data-testid="mushaf-back-home-btn"
              onClick={(e) => {
                e.stopPropagation();
                if (isTarteelMode) setIsTarteelMode(false);
                if (onBackToSurahList) onBackToSurahList();
              }}
              title="العودة إلى الواجهة الرئيسية"
              aria-label="العودة إلى الواجهة الرئيسية"
              className={`w-[32px] h-[32px] sm:w-[34px] sm:h-[34px] rounded-full border flex items-center justify-center transition-all cursor-pointer select-none ${
                isDark
                  ? 'bg-[#1c1914] border-[#b99b66] text-[#e6cf9e] hover:border-[#d8bc86] shadow-[inset_0_0_0_1.5px_rgba(185,155,102,0.28)]'
                  : 'bg-[#f6efe0] border-[#b39868] text-[#4a381d] hover:border-[#8c734b] shadow-[inset_0_0_0_1.5px_rgba(179,152,104,0.32)]'
              }`}
            >
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              data-testid="tarteel-mic-btn"
              onClick={(e) => {
                e.stopPropagation();
                if (!isTarteelMode) {
                  if (isControlsVisible) toggleControls(false);
                  setIsAyahSheetOpen(false);
                  setSelectedAyah(null);
                }
                setIsTarteelMode((prev) => !prev);
              }}
              title={
                isTarteelMode
                  ? 'إيقاف تدريب الترتيل والعودة للصفحة'
                  : 'تدريب على الترتيل (تسميع صوتي مجاني)'
              }
              aria-label={
                isTarteelMode
                  ? 'إيقاف تدريب الترتيل'
                  : 'بدء تدريب على الترتيل'
              }
              aria-pressed={isTarteelMode}
              className={`w-[32px] h-[32px] sm:w-[34px] sm:h-[34px] rounded-full border flex items-center justify-center transition-all cursor-pointer select-none ${
                isTarteelMode
                  ? 'bg-emerald-600 border-emerald-400 text-white shadow-md ring-4 ring-emerald-500/25'
                  : isDark
                  ? 'bg-[#1c1914] border-[#b99b66] text-[#e6cf9e] hover:border-[#d8bc86] shadow-[inset_0_0_0_1.5px_rgba(185,155,102,0.28)]'
                  : 'bg-[#f6efe0] border-[#b39868] text-[#4a381d] hover:border-[#8c734b] shadow-[inset_0_0_0_1.5px_rgba(179,152,104,0.32)]'
              }`}
            >
              {isTarteelMode ? (
                <MicOff className="w-4 h-4" />
              ) : (
                <Mic className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* Centered Page Number Frame (منتصف أسفل صفحة المصحف تماماً — 1..604 Western Arabic Numerals) */}
          <MushafPageNumberBadge
            page={currentPage}
            isDark={isDark}
            onClick={(e) => {
              e.stopPropagation();
              if (isControlsVisible) toggleControls(false);
              setIsJumpModalOpen(true);
            }}
          />

          {/* Independent, Compact, Clearly Bordered Hizb & Quarter Badge (ترقيم الحزب بالأرقام الإنجليزية الواضحة 1, 2, 3, 4 ... 60) */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              const targetHizb = hizbStartOnPage || currentHizbQuarterDisplay.hizbMeta;
              if (currentPage !== targetHizb.page) {
                goToPage(targetHizb.page, targetHizb.ayah, targetHizb.surah);
                const sName =
                  SURAHS_LIST.find((s) => s.number === targetHizb.surah)?.name || '';
                showToast(
                  `الانتقال إلى بداية الحزب ${toEnglishHizbNumber(targetHizb.hizb)} (سورة ${sName}: الآية ${toArabicDigits(targetHizb.ayah)} - ص ${toWesternPageNumber(targetHizb.page)})`
                );
              } else {
                const startAyahObj = pageAyahs.find(
                  (a) =>
                    a.surah.number === targetHizb.surah &&
                    a.numberInSurah === targetHizb.ayah
                );
                if (
                  startAyahObj &&
                  (!selectedAyah ||
                    selectedAyah.surah.number !== startAyahObj.surah.number ||
                    selectedAyah.numberInSurah !== startAyahObj.numberInSurah)
                ) {
                  setSelectedAyah(startAyahObj);
                  showToast(
                    `بداية الحزب ${toEnglishHizbNumber(targetHizb.hizb)} — سورة ${startAyahObj.surah.name}: الآية ${toArabicDigits(targetHizb.ayah)}`
                  );
                } else {
                  if (isControlsVisible) toggleControls(false);
                  setJuzModalTab('hizb');
                  setIsJuzModalOpen(true);
                }
              }
            }}
            className="absolute left-3 sm:left-5 inline-flex items-center justify-center h-[30px] sm:h-[32px] px-3 cursor-pointer group select-none"
            title={`${currentHizbQuarterDisplay.fullLabel} — اضغط للانتقال إلى بداية الحزب أو فتح فهرس الأحزاب`}
            aria-label={currentHizbQuarterDisplay.fullLabel}
          >
            {/* Neat double-bordered Islamic frame separating the Hizb & Quarter marker clearly */}
            <span
              className={`absolute inset-0 rounded-full border transition-colors ${
                isDark
                  ? 'bg-[#1c1914] border-[#b99b66] group-hover:border-[#d8bc86] shadow-[inset_0_0_0_1.5px_rgba(185,155,102,0.28)]'
                  : 'bg-[#f6efe0] border-[#b39868] group-hover:border-[#8c734b] shadow-[inset_0_0_0_1.5px_rgba(179,152,104,0.32)]'
              }`}
            />
            <span
              style={{
                fontFamily: "'Cairo', 'Tajawal', system-ui, -apple-system, sans-serif",
                fontVariantNumeric: 'tabular-nums lining-nums',
                fontFeatureSettings: '"calt" 0, "liga" 0, "clig" 0'
              }}
              className={`relative z-10 flex items-center gap-1.5 text-[13px] sm:text-[14px] font-bold leading-none whitespace-nowrap ${
                isDark ? 'text-[#f0e4ca]' : 'text-[#3d311f]'
              }`}
            >
              {currentHizbQuarterDisplay.quarterFraction && (
                <>
                  <span
                    dir="ltr"
                    data-no-dom-translate="true"
                    className={`font-extrabold ${
                      isDark ? 'text-[#e5c888]' : 'text-[#6e5225]'
                    }`}
                  >
                    {currentHizbQuarterDisplay.quarterFraction}
                  </span>
                  <span
                    className={`w-[1px] h-3.5 ${
                      isDark ? 'bg-[#b99b66]/45' : 'bg-[#b39868]/55'
                    }`}
                  />
                </>
              )}
              <span className="inline-flex items-center gap-1">
                <span>الحزب</span>
                <span
                  dir="ltr"
                  data-no-dom-translate="true"
                  className="font-extrabold"
                >
                  {currentHizbQuarterDisplay.englishHizbStr}
                </span>
              </span>
            </span>
          </button>
        </div>
      </div>

      {/* =====================================================================
          AYAH DRAGGABLE BOTTOM SHEET (لوحة الآية السفلية - مطابقة للفيديو 00:03 - 00:08)
          - pointer-events-none on outer wrapper so the visible Mushaf page above the sheet
            remains 100% interactive for tapping another Ayah or swiping to flip pages!
         ===================================================================== */}
      {isAyahSheetOpen && selectedAyah && (
        <div
          data-no-page-tap="true"
          className="fixed inset-x-0 bottom-0 z-[70] pointer-events-none flex flex-col justify-end transition-opacity duration-200"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              transform: `translateY(${Math.max(-40, sheetDragOffsetY)}px)`
            }}
            className={`pointer-events-auto w-full max-w-lg mx-auto rounded-t-[28px] border-t shadow-[0_-14px_44px_rgba(0,0,0,0.38)] flex flex-col pb-[max(env(safe-area-inset-bottom,0px),12px)] transition-all duration-200 ease-out ${
              isDark
                ? 'bg-[#191815] border-amber-500/20 text-[#f2ede2]'
                : 'bg-[#f3f2ed] border-[#d5c49e] text-[#1f2421]'
            } ${sheetExpanded ? 'max-h-[88dvh]' : 'max-h-[62dvh]'}`}
          >
            {/* Top Drag Handle + Header Bar (الأحقاف: ١٧ on right | Star & Share on left) */}
            <div
              onTouchStart={(e) => handleSheetDragStart(e.touches[0].clientY)}
              onTouchMove={(e) => handleSheetDragMove(e.touches[0].clientY)}
              onTouchEnd={handleSheetDragEnd}
              onMouseDown={(e) => handleSheetDragStart(e.clientY)}
              onMouseMove={(e) => {
                if (sheetDragStartYRef.current !== null) handleSheetDragMove(e.clientY);
              }}
              onMouseUp={handleSheetDragEnd}
              className={`pt-2.5 pb-3 px-5 border-b cursor-grab active:cursor-grabbing select-none shrink-0 ${
                isDark ? 'border-white/10' : 'border-[#e2e0d8]'
              }`}
            >
              {/* Centered Grab Handle Pill */}
              <div
                onClick={() => setSheetExpanded((prev) => !prev)}
                className={`w-11 h-1.5 rounded-full mx-auto mb-3 cursor-pointer ${
                  isDark ? 'bg-white/20' : 'bg-[#c9c7be]'
                }`}
                title="اسحب لأعلى أو لأسفل"
              />

              <div className="flex items-center justify-between">
                {/* Right Side (RTL): Surah Name : Ayah Number + Subtle Prev/Next Ayah steppers */}
                <div className="flex items-center gap-2">
                  <h3
                    className={`text-[22px] sm:text-[24px] font-bold tracking-tight ${
                      isDark ? 'text-[#f2ede2]' : 'text-[#1f2421]'
                    }`}
                  >
                    {selectedAyah.surah.name}: {toArabicDigits(selectedAyah.numberInSurah)}
                  </h3>
                  <div className="flex items-center gap-0.5 mr-1">
                    <button
                      type="button"
                      onClick={() => handleStepAyah('prev')}
                      className={`p-1.5 rounded-lg cursor-pointer ${
                        isDark
                          ? 'text-neutral-400 hover:text-white hover:bg-white/10'
                          : 'text-[#7a7d78] hover:text-[#1f2421] hover:bg-black/5'
                      }`}
                      title="الآية السابقة"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStepAyah('next')}
                      className={`p-1.5 rounded-lg cursor-pointer ${
                        isDark
                          ? 'text-neutral-400 hover:text-white hover:bg-white/10'
                          : 'text-[#7a7d78] hover:text-[#1f2421] hover:bg-black/5'
                      }`}
                      title="الآية التالية"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {/* Left Side (RTL): Favorite Heart (المفضلة) & Share Icon (المشاركة) in Ayah Green */}
                <div className="flex items-center gap-5">
                  <button
                    type="button"
                    onClick={() => handleToggleFavoriteAyah(selectedAyah)}
                    className="p-1.5 text-[#1b8a4e] hover:opacity-80 active:scale-95 transition-transform cursor-pointer"
                    title="المفضلة"
                  >
                    <Heart
                      className={`w-6 h-6 ${
                        isSelectedAyahFavorited ? 'fill-[#1b8a4e] text-[#1b8a4e]' : ''
                      }`}
                    />
                  </button>

                  <button
                    type="button"
                    onClick={handleOpenShareDialog}
                    className="p-1.5 text-[#1b8a4e] hover:opacity-80 active:scale-95 transition-transform cursor-pointer"
                    title="مشاركة"
                  >
                    <Share2 className="w-6 h-6" />
                  </button>
                </div>
              </div>
            </div>

            {/* Scrollable Sheet Content (Ordered strictly as in the attached video, enlarged +1 step) */}
            <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3">
              {/* CARD 1: الفاصل الأحمر & فاصل آخر... */}
              <div
                className={`rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,0.06)] divide-y overflow-hidden ${
                  isDark ? 'bg-[#22201c] divide-white/10' : 'bg-white divide-[#f0efea]'
                }`}
              >
                {/* 1. الفاصل الأحمر */}
                <div
                  className={`w-full px-4 py-3.5 flex items-center justify-between gap-3 transition-colors ${
                    isDark ? 'hover:bg-white/5' : 'hover:bg-[#faf9f5]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleSetColoredBookmark('red')}
                    className="flex-1 flex items-center gap-3.5 text-right cursor-pointer"
                  >
                    <Bookmark className="w-5 h-5 text-[#d92d20] fill-[#d92d20] shrink-0" />
                    <div className="flex-1">
                      <div
                        className={`text-[17.5px] font-semibold ${
                          isDark ? 'text-[#f2ede2]' : 'text-[#1f2421]'
                        }`}
                      >
                        الفاصل الأحمر
                      </div>
                      <div
                        className={`text-[13.5px] mt-0.5 flex items-center gap-2 ${
                          isDark ? 'text-neutral-400' : 'text-[#7a7d78]'
                        }`}
                      >
                        <span>{bookmarks.red.dateStr}</span>
                        <span>
                          {bookmarks.red.surahName}:{' '}
                          {toArabicDigits(bookmarks.red.ayahNumberInSurah)} - الصفحة{' '}
                          {toArabicDigits(bookmarks.red.page)}
                        </span>
                      </div>
                    </div>
                  </button>

                  {bookmarks.red.page > 0 && bookmarks.red.page !== currentPage && (
                    <button
                      type="button"
                      onClick={() => handleJumpToBookmark(bookmarks.red)}
                      className={`px-3 py-1.5 rounded-lg text-[#1b8a4e] text-[13px] font-bold shrink-0 cursor-pointer ${
                        isDark
                          ? 'bg-white/10 hover:bg-white/15'
                          : 'bg-[#f3f2ed] hover:bg-[#e6e4dc]'
                      }`}
                    >
                      انتقال
                    </button>
                  )}
                </div>

                {/* 2. فاصل آخر... */}
                <button
                  type="button"
                  onClick={() => setIsBookmarksSheetOpen(true)}
                  className={`w-full px-4 py-3.5 flex items-center gap-3.5 text-right transition-colors cursor-pointer ${
                    isDark ? 'hover:bg-white/5' : 'hover:bg-[#faf9f5]'
                  }`}
                >
                  <BookmarkPlus className="w-5 h-5 text-[#1b8a4e] shrink-0" />
                  <div className="flex-1 flex items-center justify-between">
                    <span
                      className={`text-[17.5px] font-medium ${
                        isDark ? 'text-[#f2ede2]' : 'text-[#1f2421]'
                      }`}
                    >
                      فاصل آخر...
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-3 h-3 rounded-full bg-[#d92d20]"
                        title={`الفاصل الأحمر: ص ${toArabicDigits(bookmarks.red.page)}`}
                      />
                      <span
                        className="w-3 h-3 rounded-full bg-[#1b8a4e]"
                        title={`الفاصل الأخضر: ص ${toArabicDigits(bookmarks.green.page)}`}
                      />
                      <span
                        className="w-3 h-3 rounded-full bg-[#2563eb]"
                        title={`الفاصل الأزرق: ص ${toArabicDigits(bookmarks.blue.page)}`}
                      />
                    </div>
                  </div>
                </button>
              </div>

              {/* CARD 2: تلاوة & تشغيل إلى... */}
              <div
                className={`rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,0.06)] divide-y overflow-hidden ${
                  isDark ? 'bg-[#22201c] divide-white/10' : 'bg-white divide-[#f0efea]'
                }`}
              >
                {/* 3. تلاوة */}
                <div
                  className={`w-full px-4 py-3.5 flex items-center justify-between gap-3 transition-colors ${
                    isDark ? 'hover:bg-white/5' : 'hover:bg-[#faf9f5]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handlePlayAyahAudio(selectedAyah)}
                    className="flex-1 flex items-center gap-3.5 text-right cursor-pointer"
                  >
                    {isPlayingAyahAudio && playingAyahNumber === selectedAyah.number ? (
                      <Pause className="w-5 h-5 text-[#1b8a4e] shrink-0" />
                    ) : (
                      <Play className="w-5 h-5 text-[#1b8a4e] shrink-0" />
                    )}
                    <div className="flex-1">
                      <span
                        className={`text-[17.5px] font-medium block ${
                          isDark ? 'text-[#f2ede2]' : 'text-[#1f2421]'
                        }`}
                      >
                        {isPlayingAyahAudio && playingAyahNumber === selectedAyah.number
                          ? 'إيقاف التلاوة'
                          : 'تلاوة'}
                      </span>
                      <span
                        className={`text-[13px] block ${
                          isDark ? 'text-neutral-400' : 'text-[#7a7d78]'
                        }`}
                      >
                        {selectedReciter.name}
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsAudioRecitersOpen(true)}
                    className={`px-3 py-1.5 rounded-lg text-[#1b8a4e] text-[13px] font-semibold shrink-0 cursor-pointer ${
                      isDark
                        ? 'bg-white/10 hover:bg-white/15'
                        : 'bg-[#f3f2ed] hover:bg-[#e6e4dc]'
                    }`}
                  >
                    تغيير القارئ
                  </button>
                </div>

                {/* 4. تشغيل إلى... */}
                <button
                  type="button"
                  onClick={() => {
                    const lastOnPage =
                      currentSurahAyahsOnPage[currentSurahAyahsOnPage.length - 1]
                        ?.numberInSurah || selectedAyah.numberInSurah;
                    setPlayUntilEndAyahNum(Math.max(selectedAyah.numberInSurah, lastOnPage));
                    setIsPlayUntilOpen(true);
                  }}
                  className={`w-full px-4 py-3.5 flex items-center gap-3.5 text-right transition-colors cursor-pointer ${
                    isDark ? 'hover:bg-white/5' : 'hover:bg-[#faf9f5]'
                  }`}
                >
                  <SkipBack className="w-5 h-5 text-[#1b8a4e] shrink-0" />
                  <span
                    className={`text-[17.5px] font-medium ${
                      isDark ? 'text-[#f2ede2]' : 'text-[#1f2421]'
                    }`}
                  >
                    تشغيل إلى...
                  </span>
                </button>
              </div>

              {/* CARD 3: المكتبة (التفسير ومعاني الكلمات) */}
              <div
                className={`rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,0.06)] overflow-hidden ${
                  isDark ? 'bg-[#22201c]' : 'bg-white'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setIsLibraryOpen(true);
                  }}
                  className={`w-full px-4 py-3.5 flex items-center gap-3.5 text-right transition-colors cursor-pointer ${
                    isDark ? 'hover:bg-white/5' : 'hover:bg-[#faf9f5]'
                  }`}
                >
                  <BookOpen className="w-5 h-5 text-[#1b8a4e] shrink-0" />
                  <div>
                    <div
                      className={`text-[17.5px] font-semibold ${
                        isDark ? 'text-[#f2ede2]' : 'text-[#1f2421]'
                      }`}
                    >
                      المكتبة
                    </div>
                    <div
                      className={`text-[13.5px] mt-0.5 ${
                        isDark ? 'text-neutral-400' : 'text-[#7a7d78]'
                      }`}
                    >
                      التفسير ومعاني الكلمات
                    </div>
                  </div>
                </button>
              </div>

              {/* CARD 4: الملاحظات */}
              <div
                className={`rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,0.06)] overflow-hidden ${
                  isDark ? 'bg-[#22201c]' : 'bg-white'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setNoteDraftText(selectedAyahSavedNote?.noteText || '');
                    setIsNotesOpen(true);
                  }}
                  className={`w-full px-4 py-3.5 flex items-center justify-between gap-3.5 text-right transition-colors cursor-pointer ${
                    isDark ? 'hover:bg-white/5' : 'hover:bg-[#faf9f5]'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <Pencil className="w-5 h-5 text-[#1b8a4e] shrink-0" />
                    <div>
                      <div
                        className={`text-[17.5px] font-medium ${
                          isDark ? 'text-[#f2ede2]' : 'text-[#1f2421]'
                        }`}
                      >
                        الملاحظات
                      </div>
                      {selectedAyahSavedNote && (
                        <div className="text-[13px] text-[#1b8a4e] line-clamp-1 mt-0.5">
                          {selectedAyahSavedNote.noteText}
                        </div>
                      )}
                    </div>
                  </div>
                  {Object.keys(ayahNotes).length > 0 && (
                    <span
                      className={`text-[13px] font-mono ${
                        isDark ? 'text-neutral-400' : 'text-[#7a7d78]'
                      }`}
                    >
                      ({toArabicDigits(Object.keys(ayahNotes).length)})
                    </span>
                  )}
                </button>
              </div>

              {/* CARD 5: نسخ الآية بالتشكيل وبدونه */}
              <div
                className={`rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,0.06)] divide-y overflow-hidden ${
                  isDark ? 'bg-[#22201c] divide-white/10' : 'bg-white divide-[#f0efea]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleCopyAyah(selectedAyah, true)}
                  className={`w-full px-4 py-3.5 flex items-center gap-3.5 text-right transition-colors cursor-pointer ${
                    isDark ? 'hover:bg-white/5' : 'hover:bg-[#faf9f5]'
                  }`}
                >
                  <Copy className="w-4.5 h-4.5 text-[#1b8a4e] shrink-0" />
                  <span
                    className={`text-[16.5px] font-medium ${
                      isDark ? 'text-[#f2ede2]' : 'text-[#1f2421]'
                    }`}
                  >
                    نسخ الآية بالتشكيل
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => handleCopyAyah(selectedAyah, false)}
                  className={`w-full px-4 py-3.5 flex items-center gap-3.5 text-right transition-colors cursor-pointer ${
                    isDark ? 'hover:bg-white/5' : 'hover:bg-[#faf9f5]'
                  }`}
                >
                  <Copy
                    className={`w-4.5 h-4.5 shrink-0 ${
                      isDark ? 'text-neutral-400' : 'text-[#7a7d78]'
                    }`}
                  />
                  <span
                    className={`text-[16.5px] font-medium ${
                      isDark ? 'text-[#f2ede2]' : 'text-[#1f2421]'
                    }`}
                  >
                    نسخ الآية بدون تشكيل
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          SHARE DIALOG (نافذة المشاركة كما في الفيديو 00:09 - 00:14 بالضبط)
         ===================================================================== */}
      {isShareDialogOpen && selectedAyah && (
        <div
          onClick={() => setIsShareDialogOpen(false)}
          className="fixed inset-0 z-[60] bg-black/45 flex items-center justify-center p-4 animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[350px] bg-[#f4f3ee] text-[#1f2421] rounded-[24px] p-5 shadow-2xl space-y-4"
          >
            <h3 className="text-center text-[18px] font-bold text-[#1f2421]">مشاركة</h3>

            {/* Range Selector: من / إلى */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="text-center space-y-1">
                <label className="block text-xs text-[#6e716c] font-medium">من</label>
                <div className="relative">
                  <select
                    value={shareFromAyahNum}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setShareFromAyahNum(val);
                      if (shareToAyahNum < val) setShareToAyahNum(val);
                    }}
                    className="w-full appearance-none bg-transparent border-b border-[#d5d3cb] py-1.5 pr-2 pl-6 text-center text-[15px] font-bold text-[#1f2421] focus:outline-none cursor-pointer"
                  >
                    {currentSurahAyahsOnPage.map((a) => (
                      <option key={a.number} value={a.numberInSurah}>
                        {a.surah.name}: {toArabicDigits(a.numberInSurah)}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-[#7a7d78] absolute left-1.5 top-2.5 pointer-events-none" />
                </div>
              </div>

              <div className="text-center space-y-1">
                <label className="block text-xs text-[#6e716c] font-medium">إلى</label>
                <div className="relative">
                  <select
                    value={shareToAyahNum}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setShareToAyahNum(val);
                      if (val < shareFromAyahNum) setShareFromAyahNum(val);
                    }}
                    className="w-full appearance-none bg-transparent border-b border-[#d5d3cb] py-1.5 pr-2 pl-6 text-center text-[15px] font-bold text-[#1f2421] focus:outline-none cursor-pointer"
                  >
                    {currentSurahAyahsOnPage.map((a) => (
                      <option key={a.number} value={a.numberInSurah}>
                        {a.surah.name}: {toArabicDigits(a.numberInSurah)}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-[#7a7d78] absolute left-1.5 top-2.5 pointer-events-none" />
                </div>
              </div>
            </div>

            {/* Radio Options: مشاركة صورة / مشاركة نص / نص بدون تشكيل */}
            <div className="border-t border-b border-[#e2e0d8] py-2 space-y-1">
              {[
                { id: 'image' as const, label: 'مشاركة صورة' },
                { id: 'text_tashkeel' as const, label: 'مشاركة نص' },
                { id: 'text_plain' as const, label: 'نص بدون تشكيل' }
              ].map((opt) => {
                const isSelected = shareFormat === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setShareFormat(opt.id)}
                    className="w-full py-2 px-1 flex items-center gap-3 text-right cursor-pointer"
                  >
                    <span
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${
                        isSelected ? 'border-[#1b8a4e]' : 'border-[#8c8e89]'
                      }`}
                    >
                      {isSelected && <span className="w-2.5 h-2.5 rounded-full bg-[#1b8a4e]" />}
                    </span>
                    <span className="text-[15px] font-medium text-[#1f2421]">{opt.label}</span>
                  </button>
                );
              })}
            </div>

            {/* App Attribution Toggle Row */}
            <div className="flex items-center justify-between gap-3 py-1">
              <div className="text-right">
                <div className="text-[13.5px] font-medium text-[#1f2421]">
                  إضافة &quot;بواسطة تطبيق ترجمان القرآن&quot;
                </div>
                <div className="text-[11.5px] text-[#8a8d88]">ساعدنا في نشر التطبيق.</div>
              </div>

              <button
                type="button"
                onClick={() => setShareIncludeAppAttribution((v) => !v)}
                className={`w-11 h-6 rounded-full relative transition-colors cursor-pointer shrink-0 ${
                  shareIncludeAppAttribution ? 'bg-[#1b8a4e]' : 'bg-[#d0cec7]'
                }`}
              >
                <span
                  className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${
                    shareIncludeAppAttribution ? 'left-0.5' : 'right-0.5'
                  }`}
                />
              </button>
            </div>

            {/* Primary Share Action Button */}
            <button
              type="button"
              onClick={handleExecuteShare}
              className="w-full py-3 rounded-xl bg-white hover:bg-[#faf9f5] active:scale-[0.99] text-[#1b8a4e] font-bold text-[16px] shadow-sm border border-[#e5e3dc] transition-all cursor-pointer"
            >
              مشاركة
            </button>
          </div>
        </div>
      )}

      {/* =====================================================================
          COLORED BOOKMARKS MANAGER (نظام الفواصل الملونة الثلاثة المستقلة + فاصل آخر)
         ===================================================================== */}
      {isBookmarksSheetOpen && (
        <div
          onClick={() => setIsBookmarksSheetOpen(false)}
          className="fixed inset-0 z-[60] bg-black/45 flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-[#f3f2ed] text-[#1f2421] rounded-t-[26px] sm:rounded-[26px] p-5 shadow-2xl max-h-[88dvh] flex flex-col space-y-4"
          >
            <div className="flex items-center justify-between pb-2.5 border-b border-[#e2e0d8]">
              <div>
                <h3 className="text-lg font-bold text-[#1f2421]">الفواصل الملونة</h3>
                <p className="text-xs text-[#7a7d78]">
                  احفظ موضع قراءتك في ٣ فواصل ملونة مستقلة أو أنشئ فاصلاً إضافياً
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsBookmarksSheetOpen(false)}
                className="p-1.5 rounded-full hover:bg-black/5 text-[#7a7d78]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 pr-0.5">
              {/* The 3 Independent Colored Bookmarks: Red, Green, Blue */}
              <div className="bg-white rounded-2xl shadow-xs divide-y divide-[#f0efea] overflow-hidden">
                {(['red', 'green', 'blue'] as const).map((colorKey) => {
                  const bm = bookmarks[colorKey];
                  const iconColor =
                    colorKey === 'red'
                      ? 'text-[#d92d20] fill-[#d92d20]'
                      : colorKey === 'green'
                      ? 'text-[#1b8a4e] fill-[#1b8a4e]'
                      : 'text-[#2563eb] fill-[#2563eb]';
                  const isEditingThis = editingBookmarkId === bm.id;

                  return (
                    <div key={bm.id} className="p-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <Bookmark className={`w-5 h-5 mt-0.5 shrink-0 ${iconColor}`} />
                          <div>
                            {isEditingThis ? (
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="text"
                                  value={editingBookmarkTitle}
                                  onChange={(e) => setEditingBookmarkTitle(e.target.value)}
                                  className="px-2.5 py-1 rounded-lg border border-[#d5d3cb] text-sm font-bold bg-[#faf9f5] focus:outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    const nextTitle =
                                      editingBookmarkTitle.trim() || bm.title;
                                    persistBookmarks({
                                      ...bookmarks,
                                      [colorKey]: { ...bm, title: nextTitle }
                                    });
                                    setEditingBookmarkId(null);
                                    showToast('تم تعديل اسم الفاصل');
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-[#1b8a4e] text-white text-xs font-bold"
                                >
                                  حفظ
                                </button>
                              </div>
                            ) : (
                              <div className="text-[15.5px] font-bold text-[#1f2421]">
                                {bm.title}
                              </div>
                            )}

                            {bm.page > 0 ? (
                              <div className="text-xs text-[#7a7d78] mt-0.5">
                                {bm.dateStr} &nbsp;·&nbsp; سورة {bm.surahName}: الآية{' '}
                                {toArabicDigits(bm.ayahNumberInSurah)} - الصفحة{' '}
                                {toArabicDigits(bm.page)}
                              </div>
                            ) : (
                              <div className="text-xs text-[#9c9e99] mt-0.5">
                                غير محفوظ حالياً — اضغط «حفظ هنا» لتثبيته
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingBookmarkId(bm.id);
                              setEditingBookmarkTitle(bm.title);
                            }}
                            className="p-1.5 rounded-lg text-[#7a7d78] hover:text-[#1f2421] hover:bg-[#f3f2ed] cursor-pointer"
                            title="تعديل اسم الفاصل"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          {bm.page > 0 && (
                            <button
                              type="button"
                              onClick={() => handleClearColoredBookmark(colorKey)}
                              className="p-1.5 rounded-lg text-[#7a7d78] hover:text-[#d92d20] hover:bg-rose-50 cursor-pointer"
                              title="حذف موضع الفاصل"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleSetColoredBookmark(colorKey)}
                          className="flex-1 py-2 px-3 rounded-xl bg-[#1b8a4e] hover:bg-[#15713f] text-white text-xs font-bold transition-colors cursor-pointer"
                        >
                          حفظ في هذا الموضع ({selectedAyah?.surah.name || currentSurahName}:{' '}
                          {toArabicDigits(selectedAyah?.numberInSurah || 1)})
                        </button>

                        {bm.page > 0 && (
                          <button
                            type="button"
                            onClick={() => handleJumpToBookmark(bm)}
                            className="py-2 px-3.5 rounded-xl bg-[#f3f2ed] hover:bg-[#e5e3dc] text-[#1f2421] text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                          >
                            <CornerDownLeft className="w-3.5 h-3.5 text-[#1b8a4e]" />
                            <span>العودة إليه (ص {toArabicDigits(bm.page)})</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Create Another Custom Bookmark (إنشاء فاصل آخر) */}
              <form
                onSubmit={handleCreateCustomBookmark}
                className="bg-white rounded-2xl p-4 shadow-xs space-y-3"
              >
                <div className="text-xs font-bold text-[#1f2421] flex items-center gap-1.5">
                  <Plus className="w-4 h-4 text-[#1b8a4e]" />
                  <span>إنشاء فاصل آخر جديد في الموضع الحالي:</span>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="اسم الفاصل (مثال: ورد المراجعة، ختمة رمضان)..."
                    value={newBookmarkTitle}
                    onChange={(e) => setNewBookmarkTitle(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-xl bg-[#f4f3ee] border border-[#e2e0d8] text-xs text-[#1f2421] focus:outline-none focus:border-[#1b8a4e]"
                  />

                  <div className="flex items-center gap-1 bg-[#f4f3ee] p-1 rounded-xl border border-[#e2e0d8]">
                    {(['red', 'green', 'blue'] as const).map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setNewBookmarkColor(c)}
                        className={`w-6 h-6 rounded-lg flex items-center justify-center transition-transform ${
                          newBookmarkColor === c ? 'scale-110 ring-2 ring-[#1f2421]/30' : 'opacity-60'
                        }`}
                      >
                        <span
                          className={`w-3.5 h-3.5 rounded-full ${
                            c === 'red'
                              ? 'bg-[#d92d20]'
                              : c === 'green'
                              ? 'bg-[#1b8a4e]'
                              : 'bg-[#2563eb]'
                          }`}
                        />
                      </button>
                    ))}
                  </div>

                  <button
                    type="submit"
                    className="px-3.5 py-2 rounded-xl bg-[#1b8a4e] text-white text-xs font-bold shrink-0 cursor-pointer"
                  >
                    إضافة
                  </button>
                </div>
              </form>

              {/* Additional Custom Bookmarks List */}
              {customBookmarks.length > 0 && (
                <div className="bg-white rounded-2xl shadow-xs divide-y divide-[#f0efea] overflow-hidden">
                  {customBookmarks.map((cbm) => (
                    <div
                      key={cbm.id}
                      className="p-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <Bookmark
                          className="w-4 h-4 shrink-0"
                          style={{ color: cbm.colorHex, fill: cbm.colorHex }}
                        />
                        <div>
                          <div className="text-sm font-bold text-[#1f2421]">{cbm.title}</div>
                          <div className="text-[11.5px] text-[#7a7d78]">
                            {cbm.dateStr} · {cbm.surahName}:{' '}
                            {toArabicDigits(cbm.ayahNumberInSurah)} - الصفحة{' '}
                            {toArabicDigits(cbm.page)}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleJumpToBookmark(cbm)}
                          className="px-2.5 py-1 rounded-lg bg-[#f3f2ed] hover:bg-[#e5e3dc] text-[#1b8a4e] text-xs font-bold cursor-pointer"
                        >
                          انتقال
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const filtered = customBookmarks.filter((x) => x.id !== cbm.id);
                            persistBookmarks(bookmarks, filtered);
                            showToast('تم حذف الفاصل');
                          }}
                          className="p-1.5 rounded-lg text-[#7a7d78] hover:text-[#d92d20] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          PLAY UNTIL MODAL (تشغيل إلى آية محددة)
         ===================================================================== */}
      {isPlayUntilOpen && selectedAyah && (
        <div
          onClick={() => setIsPlayUntilOpen(false)}
          className="fixed inset-0 z-[60] bg-black/45 flex items-center justify-center p-4 animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[360px] bg-[#f4f3ee] text-[#1f2421] rounded-[24px] p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#e2e0d8] pb-2.5">
              <h3 className="text-[17px] font-bold text-[#1f2421]">تشغيل إلى آية محددة</h3>
              <button
                type="button"
                onClick={() => setIsPlayUntilOpen(false)}
                className="text-[#7a7d78] hover:text-[#1f2421]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between bg-white p-3 rounded-xl">
                <span className="text-[#7a7d78]">من الآية:</span>
                <span className="font-bold text-[#1f2421]">
                  {selectedAyah.surah.name}: {toArabicDigits(selectedAyah.numberInSurah)}
                </span>
              </div>

              <div className="flex items-center justify-between bg-white p-3 rounded-xl">
                <span className="text-[#7a7d78]">إلى الآية:</span>
                <select
                  value={playUntilEndAyahNum}
                  onChange={(e) => setPlayUntilEndAyahNum(Number(e.target.value))}
                  className="font-bold text-[#1b8a4e] bg-transparent focus:outline-none cursor-pointer"
                >
                  {currentSurahAyahsOnPage
                    .filter((a) => a.numberInSurah >= selectedAyah.numberInSurah)
                    .map((a) => (
                      <option key={a.number} value={a.numberInSurah}>
                        {a.surah.name}: {toArabicDigits(a.numberInSurah)}
                      </option>
                    ))}
                </select>
              </div>

              <div className="flex items-center justify-between bg-white p-3 rounded-xl">
                <span className="text-[#7a7d78] flex items-center gap-1.5">
                  <Repeat className="w-4 h-4 text-[#1b8a4e]" />
                  <span>تكرار النطاق:</span>
                </span>
                <select
                  value={playRangeRepeatCount}
                  onChange={(e) => setPlayRangeRepeatCount(Number(e.target.value))}
                  className="font-bold text-[#1f2421] bg-transparent focus:outline-none cursor-pointer"
                >
                  <option value={1}>مرة واحدة</option>
                  <option value={2}>مرتان</option>
                  <option value={3}>٣ مرات</option>
                  <option value={5}>٥ مرات</option>
                </select>
              </div>

              <div className="flex items-center justify-between bg-white p-3 rounded-xl">
                <span className="text-[#7a7d78]">القارئ:</span>
                <button
                  type="button"
                  onClick={() => setIsAudioRecitersOpen(true)}
                  className="font-bold text-[#1b8a4e] text-xs cursor-pointer"
                >
                  {selectedReciter.name} ▾
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={handleStartPlayUntil}
              className="w-full py-3 rounded-xl bg-[#1b8a4e] hover:bg-[#15713f] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>بدء التلاوة</span>
            </button>
          </div>
        </div>
      )}

      {/* =====================================================================
          LIBRARY MODAL / SHEET (المكتبة: معاني الكلمات، التفسير الميسر، ابن كثير، السعدي، الطبري، القرطبي، البغوي...)
          - تحميل فوري (0ms) من الكاش المحلي دون انتظار
          - التنقل بين الآيات مباشرة من داخل المكتبة دون إعادة تحميل
         ===================================================================== */}
      {/* =====================================================================
          TAFSIR & QURANIC LIBRARY WINDOW (نافذة التفسير وعلوم القرآن الموسّعة)
          - تفتح على مساحة كبيرة تشغل 88% إلى 90% من ارتفاع الشاشة
          - عنوان النافذة في الأعلى مع زر إغلاق واضح وأزرار تكبير/تصغير الخط
          - عرض الآية المحددة في الأعلى داخل مساحة مستقلة وأنيقة بخط المصحف العثماني الأصلي
          - نص التفسير هو العنصر الرئيسي ويأخذ أكبر مساحة ممكنة مع قابلية التمرير العمودي الكامل
          - مصدر التفسير واسم الكتاب والمؤلف في أسفل النافذة بعد انتهاء نص التفسير (وليس فوقه ولا يغطي النص)
          - أزرار الآية السابقة والآية التالية في موضع واضح ومستقل بالأسفل
         ===================================================================== */}
      {isLibraryOpen && selectedAyah && (
        <div
          onClick={() => setIsLibraryOpen(false)}
          className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in"
        >
          <div
            dir="rtl"
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-2xl h-[88dvh] sm:h-[90dvh] max-h-[90dvh] rounded-t-[28px] sm:rounded-[28px] border shadow-2xl flex flex-col overflow-hidden ${
              isDark
                ? 'bg-[#161512] text-[#f2ede2] border-amber-500/20'
                : 'bg-[#fbf9f1] text-[#1f2421] border-[#e3d9c1]'
            }`}
          >
            {/* 1. Top Window Title Bar + Font Controls + Clear Close Button */}
            <div
              className={`flex items-center justify-between gap-2 px-4 sm:px-6 py-3.5 border-b shrink-0 ${
                isDark ? 'bg-[#1d1b17] border-white/10' : 'bg-[#f4efe1] border-[#e3d9c1]'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#1b8a4e]/15 border border-[#1b8a4e]/30 flex items-center justify-center shrink-0">
                  <BookOpen className="w-5 h-5 text-[#1b8a4e]" />
                </div>
                <div className="min-w-0">
                  <h3
                    className={`font-extrabold text-base sm:text-lg truncate ${
                      isDark ? 'text-[#f5efe2]' : 'text-[#1f2421]'
                    }`}
                  >
                    التفسير وعلوم القرآن — {activeLibraryTab.title}
                  </h3>
                  <p className="text-xs text-[#1b8a4e] font-bold">
                    سورة {selectedAyah.surah.name} · الآية{' '}
                    {toArabicDigits(selectedAyah.numberInSurah)} · صفحة{' '}
                    {toArabicDigits(currentPage)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {/* Font Size Controls (A+ / A-) */}
                <div
                  className={`flex items-center gap-1 border px-2 py-1 rounded-xl shadow-2xs ${
                    isDark ? 'bg-[#26231e] border-white/10' : 'bg-white border-[#ded6c1]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setReaderFontSize((p) => Math.max(16, p - 2))}
                    className={`px-1.5 py-0.5 text-xs font-extrabold hover:text-[#1b8a4e] cursor-pointer ${
                      isDark ? 'text-neutral-300' : 'text-[#4a4e48]'
                    }`}
                    title="تصغير خط التفسير"
                  >
                    A-
                  </button>
                  <span
                    className={`text-[11px] font-mono font-bold px-1 ${
                      isDark ? 'text-neutral-400' : 'text-[#7a7d78]'
                    }`}
                  >
                    {toArabicDigits(readerFontSize)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setReaderFontSize((p) => Math.min(30, p + 2))}
                    className={`px-1.5 py-0.5 text-xs font-extrabold hover:text-[#1b8a4e] cursor-pointer ${
                      isDark ? 'text-neutral-300' : 'text-[#4a4e48]'
                    }`}
                    title="تكبير خط التفسير"
                  >
                    A+
                  </button>
                </div>

                {/* Clear Close Button */}
                <button
                  type="button"
                  onClick={() => setIsLibraryOpen(false)}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer shadow-2xs ${
                    isDark
                      ? 'bg-[#26231e] hover:bg-[#312d26] text-[#f2ede2] border-white/10'
                      : 'bg-white hover:bg-[#ebe4d3] text-[#2b261f] border-[#ded6c1]'
                  }`}
                  title="إغلاق نافذة التفسير"
                  aria-label="إغلاق نافذة التفسير"
                >
                  <X className={`w-4 h-4 ${isDark ? 'text-amber-300' : 'text-[#7c6746]'}`} />
                  <span>إغلاق</span>
                </button>
              </div>
            </div>

            {/* 2. Tafsir Book Selector Tabs (عند تغيير التفسير يتغير النص والمصدر معاً) */}
            <div
              className={`px-4 sm:px-6 py-2.5 border-b shrink-0 ${
                isDark ? 'bg-[#1a1814] border-white/10' : 'bg-[#f7f3e7] border-[#e7dec8]'
              }`}
            >
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {LINGUISTIC_OPTIONS.map((opt) => {
                  const isSelected = activeLibraryTab.id === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setActiveLibraryTab(opt)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#1b8a4e] text-white shadow-xs'
                          : isDark
                          ? 'bg-[#25221d] text-neutral-300 border border-white/10 hover:bg-[#2f2b24]'
                          : 'bg-white text-[#4a4e48] border border-[#e0d8c3] hover:bg-[#efe9d8]'
                      }`}
                    >
                      {opt.title}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Selected Ayah in an Independent, Elegant Container at the Top in Original Uthmani Font */}
            <div className="px-4 sm:px-6 pt-3.5 pb-2 shrink-0">
              <div
                className={`px-4 py-3 sm:py-3.5 rounded-2xl border shadow-2xs max-h-[22dvh] overflow-y-auto ${
                  isDark
                    ? 'bg-[#201d18] border-amber-500/25'
                    : 'bg-[#f5efe0] border-[#dccca8]'
                }`}
              >
                <p
                  data-quran-preserve="true"
                  dir="rtl"
                  className={`font-mushaf-uthmani text-[21px] sm:text-[24px] leading-[2.05] text-center ${
                    isDark ? 'text-[#f3ead8]' : 'text-[#141210]'
                  }`}
                >
                  <span>{selectedAyah.text} </span>
                  <UthmaniAyahMedallion
                    ayahNumber={selectedAyah.numberInSurah}
                    className="w-[24px] h-[24px] sm:w-[26px] sm:h-[26px]"
                  />
                </p>
              </div>
            </div>

            {/* 4. Main Scrollable Tafsir Text Area + 5. Source Attribution Placed AFTER the End of the Tafsir Text */}
            <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 py-2.5">
              {isLoadingLibrary ? (
                <div
                  className={`py-16 text-center space-y-3 rounded-2xl border p-6 ${
                    isDark ? 'bg-[#1e1c18] border-white/10' : 'bg-white border-[#e6dfd0]'
                  }`}
                >
                  <IslamicOrnament className="w-8 h-8 text-[#1b8a4e] animate-spin mx-auto" />
                  <p
                    className={`text-sm font-bold ${
                      isDark ? 'text-neutral-300' : 'text-[#5c584f]'
                    }`}
                  >
                    جاري تحضير {activeLibraryTab.title}...
                  </p>
                </div>
              ) : (
                <div
                  className={`rounded-2xl border p-5 sm:p-6 shadow-2xs space-y-6 ${
                    isDark ? 'bg-[#1e1c18] border-white/10' : 'bg-white border-[#e5dec9]'
                  }`}
                >
                  {/* Primary Tafsir / Linguistic Text */}
                  {libraryIrabData ? (
                    <div
                      className={`space-y-4 ${isDark ? 'text-[#ede6d8]' : 'text-[#181614]'}`}
                      style={{ fontSize: `${readerFontSize}px`, lineHeight: 2.05 }}
                    >
                      <div
                        className={`p-4 rounded-2xl border ${
                          isDark
                            ? 'bg-[#26231e] border-white/10'
                            : 'bg-[#fbf9f1] border-[#e7dfc8]'
                        }`}
                      >
                        <h5 className="font-bold text-sm text-[#1b8a4e] mb-1.5">
                          الخلاصة الإعرابية:
                        </h5>
                        <p className="text-justify">{libraryIrabData.summary}</p>
                      </div>
                      <div
                        className={`p-4 rounded-2xl border whitespace-pre-line ${
                          isDark
                            ? 'bg-[#26231e] border-white/10'
                            : 'bg-[#fbf9f1] border-[#e7dfc8]'
                        }`}
                      >
                        <h5 className="font-bold text-sm text-[#1b8a4e] mb-1.5">
                          إعراب المفردات والكلمات:
                        </h5>
                        {libraryIrabData.wordsAnalysis}
                      </div>
                      <div
                        className={`p-4 rounded-2xl border whitespace-pre-line ${
                          isDark
                            ? 'bg-[#26231e] border-white/10'
                            : 'bg-[#fbf9f1] border-[#e7dfc8]'
                        }`}
                      >
                        <h5 className="font-bold text-sm text-[#1b8a4e] mb-1.5">
                          إعراب الجمل وأشباه الجمل:
                        </h5>
                        {libraryIrabData.sentencesGrammar}
                      </div>
                    </div>
                  ) : (
                    <div
                      dir="rtl"
                      className={`text-justify font-sans ${
                        isDark ? 'text-[#ede6d8]' : 'text-[#161513]'
                      }`}
                      style={{ fontSize: `${readerFontSize}px`, lineHeight: 2.05 }}
                    >
                      <p className="whitespace-pre-line">{sanitizeIslamicText(libraryContent)}</p>
                    </div>
                  )}

                  {/* Source Attribution Card Placed Strictly AFTER the End of the Tafsir Text */}
                  <div
                    className={`pt-4 mt-4 border-t-2 border-dashed ${
                      isDark ? 'border-white/10' : 'border-[#e5dec9]'
                    }`}
                  >
                    <div
                      className={`p-4 rounded-2xl border space-y-1.5 ${
                        isDark
                          ? 'bg-[#25221c] border-amber-500/20'
                          : 'bg-[#f6f1e3] border-[#dfd2b5]'
                      }`}
                    >
                      <div className="flex items-center gap-2 text-xs font-extrabold text-[#1b8a4e]">
                        <BookOpen className="w-4 h-4 shrink-0" />
                        <span>مصدر التفسير المعتمد</span>
                      </div>
                      <div
                        className={`text-sm font-extrabold ${
                          isDark ? 'text-[#f3ead8]' : 'text-[#1f2421]'
                        }`}
                      >
                        الكتاب: {activeLibraryTab.title}
                      </div>
                      <div
                        className={`text-xs font-bold ${
                          isDark ? 'text-amber-300/90' : 'text-[#5c492b]'
                        }`}
                      >
                        المؤلف: {activeLibraryTab.author}
                      </div>
                      <div
                        className={`text-xs leading-relaxed ${
                          isDark ? 'text-neutral-300' : 'text-[#6e6658]'
                        }`}
                      >
                        المصدر: {activeLibraryTab.sourceBook}
                      </div>
                      {activeLibraryTab.description && (
                        <div
                          className={`text-[11px] leading-relaxed pt-0.5 ${
                            isDark ? 'text-neutral-400' : 'text-[#7c7365]'
                          }`}
                        >
                          نبذة: {activeLibraryTab.description}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 6. Bottom Navigation Bar: Previous Ayah / Next Ayah / Close (لا يغطي نص التفسير) */}
            <div
              className={`px-4 sm:px-6 py-3 border-t flex items-center justify-between gap-2 shrink-0 ${
                isDark ? 'bg-[#1d1b17] border-white/10' : 'bg-[#f4efe1] border-[#e3d9c1]'
              }`}
            >
              <button
                type="button"
                onClick={() => handleStepAyah('prev')}
                className={`flex-1 sm:flex-initial px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-2xs ${
                  isDark
                    ? 'bg-[#26231e] hover:bg-[#312d26] text-[#f2ede2] border-white/10'
                    : 'bg-white hover:bg-[#ebe4d3] text-[#1f2421] border-[#d8ceb8]'
                }`}
                title="الآية السابقة"
              >
                <ChevronRight className="w-4 h-4 text-[#1b8a4e]" />
                <span>الآية السابقة</span>
              </button>

              <div
                className={`hidden sm:flex items-center gap-1.5 text-xs font-bold ${
                  isDark ? 'text-amber-300/90' : 'text-[#6e5839]'
                }`}
              >
                <span>سورة {selectedAyah.surah.name}</span>
                <span>•</span>
                <span>الآية {toArabicDigits(selectedAyah.numberInSurah)}</span>
              </div>

              <button
                type="button"
                onClick={() => handleStepAyah('next')}
                className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-[#1b8a4e] hover:bg-[#15713f] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-xs"
                title="الآية التالية"
              >
                <span>الآية التالية</span>
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          NOTES MODAL (الملاحظات والتدبر الشخصي على الآيات)
         ===================================================================== */}
      {isNotesOpen && selectedAyah && (
        <div
          onClick={() => setIsNotesOpen(false)}
          className="fixed inset-0 z-[60] bg-black/45 flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-[#f3f2ed] text-[#1f2421] rounded-t-[26px] sm:rounded-[26px] p-5 shadow-2xl max-h-[88dvh] flex flex-col space-y-4"
          >
            <div className="flex items-center justify-between pb-2.5 border-b border-[#e2e0d8]">
              <div className="flex items-center gap-2">
                <Pencil className="w-5 h-5 text-[#1b8a4e]" />
                <div>
                  <h3 className="font-bold text-base text-[#1f2421]">الملاحظات</h3>
                  <p className="text-xs text-[#7a7d78]">
                    {selectedAyah.surah.name}: الآية{' '}
                    {toArabicDigits(selectedAyah.numberInSurah)} (صفحة{' '}
                    {toArabicDigits(currentPage)})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsNotesOpen(false)}
                className="p-1.5 rounded-full hover:bg-black/5 text-[#7a7d78]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-white rounded-2xl p-3.5 border border-[#e5e3dc] space-y-2.5">
              <p
                data-quran-preserve="true"
                dir="rtl"
                className="font-mushaf-uthmani text-base text-[#4a3c28] line-clamp-2"
              >
                ﴿ {selectedAyah.text} ﴾
              </p>
              <textarea
                rows={3}
                value={noteDraftText}
                onChange={(e) => setNoteDraftText(e.target.value)}
                placeholder="اكتب ملاحظتك أو فائدتك التدبرية حول هذه الآية..."
                className="w-full p-3 rounded-xl bg-[#f7f6f1] border border-[#e2e0d8] text-sm text-[#1f2421] focus:outline-none focus:border-[#1b8a4e]"
              />
              <div className="flex items-center justify-end gap-2">
                {selectedAyahSavedNote && (
                  <button
                    type="button"
                    onClick={() => handleDeleteAyahNote(getAyahKey(selectedAyah))}
                    className="px-3 py-2 rounded-xl bg-rose-50 text-[#d92d20] text-xs font-bold cursor-pointer"
                  >
                    حذف الملاحظة
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleSaveAyahNote}
                  className="px-5 py-2 rounded-xl bg-[#1b8a4e] hover:bg-[#15713f] text-white text-xs font-bold cursor-pointer"
                >
                  حفظ الملاحظة
                </button>
              </div>
            </div>

            {/* All Saved Notes List */}
            {Object.values(ayahNotes).length > 0 && (
              <div className="flex-1 overflow-y-auto space-y-2 pr-0.5">
                <div className="text-xs font-bold text-[#7a7d78] px-1">
                  جميع ملاحظاتك المحفوظة ({toArabicDigits(Object.values(ayahNotes).length)}):
                </div>
                {Object.values(ayahNotes).map((n) => (
                  <div
                    key={n.id}
                    className="bg-white rounded-2xl p-3.5 border border-[#e5e3dc] space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#1b8a4e]">
                        سورة {n.surahName}: الآية {toArabicDigits(n.ayahNumberInSurah)} (ص{' '}
                        {toArabicDigits(n.page)})
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setIsNotesOpen(false);
                            setIsAyahSheetOpen(false);
                            goToPage(n.page, n.ayahNumberInSurah, n.surahNumber);
                          }}
                          className="text-xs font-bold text-[#1b8a4e] hover:underline cursor-pointer"
                        >
                          انتقال
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteAyahNote(n.key)}
                          className="text-[#7a7d78] hover:text-[#d92d20] p-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-[#1f2421] leading-relaxed">{n.noteText}</p>
                    <span className="text-[10.5px] text-[#8a8d88] block">{n.updatedAt}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          FAVORITE AYAHS MODAL (الآيات المفضلة المحفوظة)
         ===================================================================== */}
      {isFavoritesModalOpen && (
        <div
          onClick={() => setIsFavoritesModalOpen(false)}
          className="fixed inset-0 z-[60] bg-black/45 flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-[#f3f2ed] text-[#1f2421] rounded-t-[26px] sm:rounded-[26px] p-5 shadow-2xl max-h-[85dvh] flex flex-col space-y-3.5"
          >
            <div className="flex items-center justify-between pb-2.5 border-b border-[#e2e0d8]">
              <div className="flex items-center gap-2">
                <Heart className="w-5 h-5 text-[#1b8a4e] fill-[#1b8a4e]" />
                <h3 className="font-bold text-base text-[#1f2421]">
                  الآيات المفضلة ({toArabicDigits(Object.values(favoriteAyahs).length)})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsFavoritesModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-black/5 text-[#7a7d78]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2.5">
              {Object.values(favoriteAyahs).length === 0 ? (
                <div className="py-12 text-center text-xs text-[#7a7d78]">
                  لم تقم بإضافة آيات إلى المفضلة بعد. اضغط على أيقونة المفضلة في قائمة الآية لحفظها.
                </div>
              ) : (
                Object.values(favoriteAyahs).map((fav) => (
                  <div
                    key={fav.key}
                    className="bg-white rounded-2xl p-3.5 border border-[#e5e3dc] space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#1b8a4e]">
                        سورة {fav.surahName}: الآية {toArabicDigits(fav.ayahNumberInSurah)} · ص{' '}
                        {toArabicDigits(fav.page)}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setIsFavoritesModalOpen(false);
                            setIsAyahSheetOpen(false);
                            goToPage(fav.page, fav.ayahNumberInSurah, fav.surahNumber);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[#f3f2ed] text-[#1b8a4e] text-xs font-bold cursor-pointer"
                        >
                          انتقال
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const next = { ...favoriteAyahs };
                            delete next[fav.key];
                            setFavoriteAyahs(next);
                            localStorage.setItem('nur_favorite_ayahs', JSON.stringify(next));
                          }}
                          className="text-[#7a7d78] hover:text-[#d92d20] p-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <p
                      data-quran-preserve="true"
                      dir="rtl"
                      className="font-mushaf-uthmani text-lg text-[#1f2421] leading-loose"
                    >
                      ﴿ {fav.text} ﴾
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Audio & MP3 Quran Reciters Bottom Sheet */}
      <AudioRecitersBottomSheet
        isOpen={isAudioRecitersOpen}
        onClose={() => setIsAudioRecitersOpen(false)}
        currentSurahNumber={currentSurahNumber}
        currentSurahName={currentSurahName}
        currentAyahNumber={selectedAyah?.numberInSurah}
        selectedReciter={selectedReciter}
        onSelectReciter={(r) => {
          setSelectedReciter(r);
          const targetAyah = selectedAyah || (pageAyahs.length > 0 ? pageAyahs[0] : null);
          if (targetAyah) {
            if (!selectedAyah) setSelectedAyah(targetAyah);
            handlePlayAyahAudio(targetAyah, r);
          } else {
            const playSurahByNumber = (surahNum: number) => {
              const clampedSurah = Math.max(1, Math.min(114, surahNum));
              const surahMeta = SURAHS_LIST.find((s) => s.number === clampedSurah);
              const surahNameLabel = surahMeta?.name || currentSurahName;
              const surahUrl = getSurahAudioUrl(r.server, clampedSurah);
              setIsPlayingAyahAudio(true);
              unifiedAudioEngine.playTrack(
                {
                  id: `mushaf-surah-${clampedSurah}-${r.id}`,
                  section: 'mushaf-ayah',
                  title: `سورة ${surahNameLabel}`,
                  reciterName: r.name,
                  surahOrDhikrName: surahNameLabel,
                  primaryUrl: surahUrl
                },
                {
                  onPlay: () => setIsPlayingAyahAudio(true),
                  onPause: () => setIsPlayingAyahAudio(false),
                  onEnded: () => {
                    if (clampedSurah < 114) {
                      playSurahByNumber(clampedSurah + 1);
                    } else {
                      setIsPlayingAyahAudio(false);
                    }
                  },
                  onNext: () => {
                    if (clampedSurah < 114) playSurahByNumber(clampedSurah + 1);
                  },
                  onPrev: () => {
                    if (clampedSurah > 1) playSurahByNumber(clampedSurah - 1);
                    else unifiedAudioEngine.seekTo(0);
                  },
                  onError: () => setIsPlayingAyahAudio(false),
                  onSectionPreempted: () => setIsPlayingAyahAudio(false)
                }
              );
            };
            playSurahByNumber(currentSurahNumber);
          }
          showToast(`جاري التلاوة بصوت القارئ: ${r.name}`);
        }}
        isPlaying={isPlayingAyahAudio}
        onTogglePlay={() => {
          if (isPlayingAyahAudio) {
            unifiedAudioEngine.stopSection('mushaf-ayah');
            setIsPlayingAyahAudio(false);
            return;
          }
          const targetAyah = selectedAyah || (pageAyahs.length > 0 ? pageAyahs[0] : null);
          if (targetAyah) {
            handlePlayAyahAudio(targetAyah);
          }
        }}
        onOpenQiraatModal={() => setIsQiraatModalOpen(true)}
        activeRiwayahName={selectedRiwayah.name}
      />

      {/* Hierarchical Qira'at Tree Modal */}
      <QiraatTreeModal
        isOpen={isQiraatModalOpen}
        onClose={() => setIsQiraatModalOpen(false)}
        selectedRiwayahId={selectedRiwayah.id}
        onSelectRiwayah={(r) => {
          setSelectedRiwayah(r);
          const matching = RECITERS_LIST.find((rec) => rec.riwayahId === r.id);
          if (matching) {
            setSelectedReciter(matching);
          }
          showToast(`تم تفعيل: ${r.name}`);
        }}
      />

      {/* Ayah Image Card Modal (مشاركة صورة الآية بالرسم العثماني الأصلي) */}
      {selectedAyah && (
        <AyahImageCardModal
          isOpen={isImageCardModalOpen}
          onClose={() => setIsImageCardModalOpen(false)}
          ayahText={selectedAyah.text}
          surahName={selectedAyah.surah.name}
          ayahNumber={
            sharedImageAyahsList.length > 0
              ? sharedImageAyahsList[0].numberInSurah
              : selectedAyah.numberInSurah
          }
          endAyahNumber={
            sharedImageAyahsList.length > 0
              ? sharedImageAyahsList[sharedImageAyahsList.length - 1].numberInSurah
              : selectedAyah.numberInSurah
          }
          ayahsList={sharedImageAyahsList}
          pageNumber={currentPage}
          includeAppAttribution={shareIncludeAppAttribution}
        />
      )}

      {/* Surahs Index Modal (فهرس السور الـ ١١٤ — Virtualized & Ghost-Free) */}
      {isSurahModalOpen && (
        <div
          onClick={() => setIsSurahModalOpen(false)}
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/80"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`border rounded-3xl max-w-lg w-full p-5 shadow-2xl space-y-4 max-h-[85dvh] flex flex-col ${
              isDark
                ? 'bg-[#181613] border-amber-500/30 text-[#f2ede2]'
                : 'bg-[#fffdf9] border-amber-400/60 text-stone-900'
            }`}
          >
            <div
              className={`flex items-center justify-between pb-2.5 border-b ${
                isDark ? 'border-white/10' : 'border-stone-200'
              }`}
            >
              <div className="flex items-center gap-2">
                <IslamicArch className="w-5 h-5 text-amber-600" />
                <h3 className="font-bold text-[15.5px]">
                  فهرس سور القرآن الكريم (١١٤)
                </h3>
              </div>
              <button
                onClick={() => setIsSurahModalOpen(false)}
                className="text-stone-400 hover:text-amber-500 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative">
              <input
                type="text"
                placeholder="ابحث عن اسم السورة أو رقمها..."
                value={surahSearchText}
                onChange={(e) => setSurahSearchText(e.target.value)}
                className={`w-full pr-9 pl-3 py-2.5 rounded-xl border text-[13.5px] focus:outline-none focus:border-amber-500 ${
                  isDark
                    ? 'bg-[#221f1a] border-white/10 text-white'
                    : 'bg-white border-stone-300 text-stone-900'
                }`}
              />
              <Search className="w-4 h-4 text-stone-400 absolute right-3 top-3" />
            </div>

            <VirtualList
              items={SURAHS_LIST.filter(
                (s) =>
                  s.name.includes(surahSearchText) ||
                  s.englishName.toLowerCase().includes(surahSearchText.toLowerCase()) ||
                  String(s.number).includes(surahSearchText)
              )}
              itemHeight={64}
              maxHeight="60dvh"
              className="pr-1 flex-1"
              getKey={(s) => s.number}
              renderItem={(s) => (
                <div className="pb-1.5 h-full">
                  <div
                    onClick={() => {
                      goToPage(s.pageStart);
                      setIsSurahModalOpen(false);
                    }}
                    className={`cursor-pointer h-full flex items-center justify-between px-3 rounded-xl border ${
                      currentSurahNumber === s.number
                        ? isDark
                          ? 'bg-[#2d2517] border-amber-500 text-amber-200 font-bold'
                          : 'bg-[#fdf2d7] border-amber-500 text-amber-950 font-bold'
                        : isDark
                        ? 'bg-[#211e19] border-white/10 hover:bg-[#2a2620] text-neutral-200'
                        : 'bg-white border-stone-200 hover:bg-[#fcf8ee] text-stone-800'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-8 h-8 shrink-0 rounded-lg border flex items-center justify-center font-mono text-[13px] ${
                          isDark
                            ? 'bg-[#2c2518] border-amber-500/30 text-amber-300'
                            : 'bg-amber-100 border-amber-300 text-amber-900'
                        }`}
                      >
                        {s.number}
                      </span>
                      <div className="min-w-0">
                        <h4 className="text-[13.5px] sm:text-sm font-bold truncate">سورة {s.name}</h4>
                        <p className="text-[11.5px] text-stone-500 truncate">
                          {s.revelationType === 'Meccan' ? 'مكية' : 'مدنية'} · {s.numberOfAyahs}{' '}
                          آية
                        </p>
                      </div>
                    </div>

                    <div className="text-left font-mono text-[13px] text-stone-500 shrink-0">
                      <span>ص {toArabicDigits(s.pageStart)}</span>
                    </div>
                  </div>
                </div>
              )}
            />
          </div>
        </div>
      )}

      {/* Ajzaa (30) & Hizbs (60) Index Modal (فهرس الأجزاء الثلاثين والأحزاب الستين — Virtualized & Ghost-Free) */}
      {isJuzModalOpen && (
        <div
          onClick={() => setIsJuzModalOpen(false)}
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/80"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`border rounded-3xl max-w-lg w-full p-5 shadow-2xl space-y-4 max-h-[85dvh] flex flex-col ${
              isDark
                ? 'bg-[#181613] border-amber-500/30 text-[#f2ede2]'
                : 'bg-[#fffdf9] border-amber-400/60 text-stone-900'
            }`}
          >
            <div
              className={`flex items-center justify-between pb-2.5 border-b ${
                isDark ? 'border-white/10' : 'border-stone-200'
              }`}
            >
              <div className="flex items-center gap-2">
                <IslamicArch className="w-5 h-5 text-amber-600" />
                <h3 className="font-bold text-[15.5px]">
                  فهرس الأجزاء (٣٠) والأحزاب (٦٠)
                </h3>
              </div>
              <button
                onClick={() => setIsJuzModalOpen(false)}
                className="text-stone-400 hover:text-amber-500 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Switcher Tabs: الأجزاء (٣٠) | الأحزاب (٦٠) */}
            <div
              className={`grid grid-cols-2 gap-1.5 p-1 rounded-2xl border ${
                isDark ? 'bg-[#211e19] border-white/10' : 'bg-[#f4efe1] border-[#e2d6bc]'
              }`}
            >
              <button
                type="button"
                onClick={() => setJuzModalTab('juz')}
                className={`py-2 rounded-xl text-[13.5px] font-extrabold cursor-pointer ${
                  juzModalTab === 'juz'
                    ? 'bg-[#1b8a4e] text-white shadow-xs'
                    : isDark
                    ? 'text-neutral-300 hover:text-white'
                    : 'text-[#5c492b] hover:text-[#1f2421]'
                }`}
              >
                الأجزاء (٣٠)
              </button>
              <button
                type="button"
                onClick={() => setJuzModalTab('hizb')}
                className={`py-2 rounded-xl text-[13.5px] font-extrabold cursor-pointer ${
                  juzModalTab === 'hizb'
                    ? 'bg-[#1b8a4e] text-white shadow-xs'
                    : isDark
                    ? 'text-neutral-300 hover:text-white'
                    : 'text-[#5c492b] hover:text-[#1f2421]'
                }`}
              >
                الأحزاب (٦٠)
              </button>
            </div>

            {juzModalTab === 'juz' ? (
              <VirtualList
                items={ALL_30_JUZS}
                columns={2}
                itemHeight={84}
                maxHeight="58dvh"
                className="pr-1 flex-1"
                getKey={(jNum) => jNum}
                renderItem={(jNum) => {
                  const hizbFirst = MUSHAF_60_HIZBS[(jNum - 1) * 2];
                  const startPage = hizbFirst ? hizbFirst.page : (jNum - 1) * 20 + 2;
                  const isSelected = currentJuz === jNum;
                  return (
                    <button
                      onClick={() => {
                        goToPage(startPage);
                        setIsJuzModalOpen(false);
                      }}
                      className={`h-full p-3 rounded-2xl border text-right flex flex-col justify-between cursor-pointer ${
                        isSelected
                          ? isDark
                            ? 'bg-[#2d2517] border-amber-500 text-amber-200 font-bold'
                            : 'bg-[#fdf2d7] border-amber-500 text-amber-950 font-bold'
                          : isDark
                          ? 'bg-[#211e19] border-white/10 hover:bg-[#2a2620] text-neutral-200'
                          : 'bg-white border-stone-200 hover:bg-[#fcf8ee] text-stone-800'
                      }`}
                    >
                      <span className="text-[13.5px] font-bold truncate">{ARABIC_JUZ_NAMES[jNum - 1]}</span>
                      <div className="flex items-center justify-between text-[11.5px] text-stone-500 font-mono mt-1.5">
                        <span>
                          الحزبان {toEnglishHizbNumber((jNum - 1) * 2 + 1)}-
                          {toEnglishHizbNumber(jNum * 2)}
                        </span>
                        <span>ص {toWesternPageNumber(startPage)}</span>
                      </div>
                    </button>
                  );
                }}
              />
            ) : (
              <VirtualList
                items={MUSHAF_60_HIZBS}
                columns={2}
                itemHeight={96}
                maxHeight="58dvh"
                className="pr-1 flex-1"
                getKey={(hItem) => hItem.hizb}
                renderItem={(hItem) => {
                  const isSelected = currentHizbMeta.hizb === hItem.hizb;
                  const sName =
                    SURAHS_LIST.find((s) => s.number === hItem.surah)?.name || '';
                  return (
                    <button
                      onClick={() => {
                        goToPage(hItem.page, hItem.ayah, hItem.surah);
                        setIsJuzModalOpen(false);
                        showToast(
                          `الانتقال إلى بداية الحزب ${toEnglishHizbNumber(hItem.hizb)} — سورة ${sName}: الآية ${toArabicDigits(hItem.ayah)} (ص ${toWesternPageNumber(hItem.page)})`
                        );
                      }}
                      className={`h-full p-3 rounded-2xl border text-right flex flex-col justify-between cursor-pointer ${
                        isSelected
                          ? isDark
                            ? 'bg-[#2d2517] border-amber-500 text-amber-200 font-bold'
                            : 'bg-[#fdf2d7] border-amber-500 text-amber-950 font-bold'
                          : isDark
                          ? 'bg-[#211e19] border-white/10 hover:bg-[#2a2620] text-neutral-200'
                          : 'bg-white border-stone-200 hover:bg-[#fcf8ee] text-stone-800'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[13.5px] font-extrabold inline-flex items-center gap-1">
                          <span>الحزب</span>
                          <span dir="ltr" data-no-dom-translate="true">
                            {toEnglishHizbNumber(hItem.hizb)}
                          </span>
                        </span>
                        <span className="text-[11px] px-1.5 py-0.5 rounded-md bg-amber-500/15 text-amber-700 dark:text-amber-300 font-bold">
                          الجزء {toArabicDigits(hItem.juz)}
                        </span>
                      </div>
                      <div className="text-[12.5px] opacity-85 mt-1 truncate">
                        سورة {sName}: الآية {toArabicDigits(hItem.ayah)}
                      </div>
                      <div className="text-[11.5px] text-stone-500 font-mono mt-1 text-left">
                        ص {toWesternPageNumber(hItem.page)}
                      </div>
                    </button>
                  );
                }}
              />
            )}
          </div>
        </div>
      )}

      {/* Jump To Page Modal (Input + Virtualized 604-Page Quick Index) */}
      {isJumpModalOpen && (
        <div
          onClick={() => setIsJumpModalOpen(false)}
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/80"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`border rounded-3xl max-w-md w-full p-5 shadow-2xl space-y-4 max-h-[85dvh] flex flex-col ${
              isDark
                ? 'bg-[#181613] border-amber-500/30 text-[#f2ede2]'
                : 'bg-[#fffdf9] border-amber-400/60 text-stone-900'
            }`}
          >
            <div
              className={`flex items-center justify-between pb-2.5 border-b ${
                isDark ? 'border-white/10' : 'border-stone-200'
              }`}
            >
              <h3 className="font-bold text-[15.5px]">الانتقال إلى صفحة في المصحف (١ – ٦٠٤)</h3>
              <button
                onClick={() => setIsJumpModalOpen(false)}
                className="text-stone-400 hover:text-amber-500 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleJumpSubmit} className="space-y-3">
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="1"
                  max="604"
                  autoFocus
                  placeholder={`أدخل رقم الصفحة (مثلاً: ${currentPage})`}
                  value={jumpInputValue}
                  onChange={(e) => setJumpInputValue(e.target.value)}
                  className={`flex-1 px-4 py-2.5 rounded-xl border font-mono text-center text-lg font-bold focus:outline-none focus:border-amber-500 ${
                    isDark
                      ? 'bg-[#221f1a] border-amber-500/40 text-amber-300'
                      : 'bg-white border-amber-400 text-amber-900'
                  }`}
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#1b8a4e] hover:bg-[#15713f] text-white font-bold text-[13.5px] cursor-pointer shrink-0"
                >
                  انتقال
                </button>
              </div>
            </form>

            <div className="text-[11.5px] font-bold opacity-70">
              أو اختر الصفحة مباشرة من الفهرس السريع:
            </div>

            <VirtualList
              items={ALL_604_PAGES}
              columns={4}
              itemHeight={48}
              maxHeight="44dvh"
              className="pr-1 flex-1"
              getKey={(p) => p}
              renderItem={(pageNum) => {
                const isSelected = currentPage === pageNum;
                return (
                  <button
                    type="button"
                    onClick={() => {
                      goToPage(pageNum);
                      setIsJumpModalOpen(false);
                    }}
                    className={`h-full rounded-xl border font-mono text-xs font-bold flex items-center justify-center cursor-pointer ${
                      isSelected
                        ? isDark
                          ? 'bg-[#2d2517] border-amber-500 text-amber-200'
                          : 'bg-[#fdf2d7] border-amber-500 text-amber-950'
                        : isDark
                        ? 'bg-[#211e19] border-white/10 hover:bg-[#2a2620] text-neutral-200'
                        : 'bg-white border-stone-200 hover:bg-[#fcf8ee] text-stone-800'
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              }}
            />
          </div>
        </div>
      )}

      {/* Surah Virtues (ف) and Reasons for Revelation (س) Modal */}
      <SurahScholarlyModal
        isOpen={scholarlyModalState.isOpen}
        surahNumber={scholarlyModalState.surahNumber}
        initialTab={scholarlyModalState.initialTab}
        isDark={isDark}
        onClose={() =>
          setScholarlyModalState((prev) => ({ ...prev, isOpen: false }))
        }
      />
    </div>
  );
};
