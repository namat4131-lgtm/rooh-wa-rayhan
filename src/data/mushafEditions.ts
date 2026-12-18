export type MushafEditionId = 'madinah' | 'shamarli';

export interface MushafEditionDefinition {
  id: MushafEditionId;
  kind: 'image';
  name: string;
  shortName: string;
  description: string;
  minPage: number;
  maxPage: number;
  aspectWidth: number;
  aspectHeight: number;
  lastPageStorageKey: string;
  getImageUrl: (page: number) => string;
  supportsAudioAndTarteel: boolean;
}

export interface ShamarliHizbEntry {
  hizb: number;
  page: number;
  juz: number;
  surah: number;
}

const QURAN_FOUNDATION_MADANI_CDN_BASE = 'https://files.quran.app/hafs/madani/width_1024';
const SHAMARLI_RAW_PAGES_BASE =
  'https://raw.githubusercontent.com/namat4131-lgtm/rooh-wa-rayhan-shamarli/main/pages';

export const MUSHAF_EDITION_STORAGE_KEY = 'rwr_mushaf_edition_v1';

/**
 * صفحات بداية السور (1..114) في المصحف الشمرلي الأصلي (522 صفحة: 2..522).
 */
export const SHAMARLI_SURAH_START_PAGES: readonly number[] = [
  2, 3, 42, 64, 87, 105, 123, 144, 153, 169, 181, 193, 204, 210, 216, 221, 233, 243, 253, 260,
  268, 276, 284, 291, 300, 306, 315, 323, 332, 338, 343, 347, 349, 358, 364, 369, 374, 380, 385,
  392, 400, 405, 411, 417, 419, 422, 427, 430, 434, 437, 439, 442, 444, 447, 449, 452, 455, 459,
  462, 465, 468, 469, 470, 472, 474, 476, 478, 480, 482, 484, 486, 488, 490, 491, 493, 494, 496,
  498, 499, 501, 502, 503, 504, 505, 506, 507, 508, 509, 510, 511, 512, 512, 513, 513, 514, 514,
  515, 515, 516, 517, 517, 518, 518, 519, 519, 519, 520, 520, 520, 521, 521, 522, 522, 522,
];

/**
 * صفحات بداية الأجزاء (1..30) في المصحف الشمرلي الأصلي (522 صفحة: 2..522).
 */
export const SHAMARLI_JUZ_START_PAGES: readonly number[] = [
  2, 20, 36, 52, 68, 84, 99, 116, 132, 148, 164, 181, 199, 216, 233, 250, 268, 284, 302, 320,
  336, 353, 370, 388, 404, 423, 440, 459, 478, 498,
];

/**
 * صفحات بداية الأحزاب (1..60) في المصحف الشمرلي الأصلي (522 صفحة: 2..522).
 */
export const SHAMARLI_HIZB_START_PAGES: readonly number[] = [
  2, 12, 20, 28, 36, 44, 52, 60, 68, 76, 84, 92, 99, 108, 116, 123, 132, 141, 148, 157,
  164, 172, 181, 189, 199, 207, 216, 225, 233, 242, 250, 260, 268, 276, 284, 293, 302, 310, 320, 328,
  336, 345, 353, 361, 370, 379, 388, 396, 404, 412, 423, 432, 440, 449, 459, 469, 478, 488, 498, 508,
];

export function getShamarliSurahStartPage(surahNumber: number): number {
  const idx = Math.max(0, Math.min(SHAMARLI_SURAH_START_PAGES.length - 1, Math.floor(surahNumber) - 1));
  return SHAMARLI_SURAH_START_PAGES[idx] ?? 2;
}

export function getShamarliSurahNumberForPage(page: number): number {
  const safePage = Math.max(2, Math.min(522, Math.floor(page) || 2));
  const exactIndex = SHAMARLI_SURAH_START_PAGES.findIndex((startP) => startP === safePage);
  if (exactIndex !== -1) {
    return exactIndex + 1;
  }
  for (let i = SHAMARLI_SURAH_START_PAGES.length - 1; i >= 0; i--) {
    if (SHAMARLI_SURAH_START_PAGES[i] <= safePage) {
      return i + 1;
    }
  }
  return 1;
}

export function getShamarliJuzForPage(page: number): number {
  const safePage = Math.max(2, Math.min(522, Math.floor(page) || 2));
  for (let i = SHAMARLI_JUZ_START_PAGES.length - 1; i >= 0; i--) {
    if (SHAMARLI_JUZ_START_PAGES[i] <= safePage) {
      return i + 1;
    }
  }
  return 1;
}

export const SHAMARLI_60_HIZBS: readonly ShamarliHizbEntry[] = SHAMARLI_HIZB_START_PAGES.map(
  (page, idx) => {
    const hizb = idx + 1;
    return {
      hizb,
      page,
      juz: getShamarliJuzForPage(page),
      surah: getShamarliSurahNumberForPage(page),
    };
  }
);

export function getShamarliHizbForPage(page: number): ShamarliHizbEntry {
  const safePage = Math.max(2, Math.min(522, Math.floor(page) || 2));
  for (let i = SHAMARLI_60_HIZBS.length - 1; i >= 0; i--) {
    if (SHAMARLI_60_HIZBS[i].page <= safePage) {
      return SHAMARLI_60_HIZBS[i];
    }
  }
  return SHAMARLI_60_HIZBS[0];
}

export const MUSHAF_EDITIONS: readonly MushafEditionDefinition[] = [
  {
    id: 'madinah',
    kind: 'image',
    name: 'العثماني (المدينة) 604',
    shortName: 'العثماني (المدينة)',
    description: '٦٠٤ صفحة · مصحف المدينة النبوية',
    minPage: 1,
    maxPage: 604,
    aspectWidth: 1024,
    aspectHeight: 1656,
    lastPageStorageKey: 'rwr_mushaf_last_page_madinah',
    getImageUrl: (page: number) => {
      const safePage = Math.max(1, Math.min(604, Math.floor(page) || 1));
      return `${QURAN_FOUNDATION_MADANI_CDN_BASE}/page${String(safePage).padStart(3, '0')}.png`;
    },
    supportsAudioAndTarteel: true,
  },
  {
    id: 'shamarli',
    kind: 'image',
    name: 'الشمرلي الأصلي 522',
    shortName: 'الشمرلي الأصلي',
    description: '٥٢٢ صفحة · طبعة الشمرلي (٢–٥٢٢)',
    minPage: 2,
    maxPage: 522,
    aspectWidth: 1240,
    aspectHeight: 1754,
    lastPageStorageKey: 'rwr_mushaf_last_page_shamarli',
    getImageUrl: (page: number) => {
      const safePage = Math.max(2, Math.min(522, Math.floor(page) || 2));
      return `${SHAMARLI_RAW_PAGES_BASE}/${String(safePage).padStart(3, '0')}.jpg`;
    },
    supportsAudioAndTarteel: true,
  },
];

export function isValidMushafEditionId(value: unknown): value is MushafEditionId {
  return value === 'madinah' || value === 'shamarli';
}

export function getMushafEdition(id: MushafEditionId): MushafEditionDefinition {
  return MUSHAF_EDITIONS.find((ed) => ed.id === id) || MUSHAF_EDITIONS[0];
}

export function loadSavedMushafEdition(): MushafEditionId {
  try {
    const saved = localStorage.getItem(MUSHAF_EDITION_STORAGE_KEY);
    if (isValidMushafEditionId(saved)) {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return 'madinah';
}

export function saveMushafEdition(id: MushafEditionId): void {
  try {
    localStorage.setItem(MUSHAF_EDITION_STORAGE_KEY, id);
  } catch {
    // ignore storage errors
  }
}

export function loadSavedPageForEdition(id: MushafEditionId): number | null {
  const edition = getMushafEdition(id);
  try {
    const raw = localStorage.getItem(edition.lastPageStorageKey);
    if (!raw) return null;
    const parsed = Number(raw);
    if (!Number.isNaN(parsed) && parsed >= edition.minPage && parsed <= edition.maxPage) {
      return Math.floor(parsed);
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

export function savePageForEdition(id: MushafEditionId, page: number): void {
  const edition = getMushafEdition(id);
  const clamped = Math.max(edition.minPage, Math.min(edition.maxPage, Math.floor(page) || edition.minPage));
  try {
    localStorage.setItem(edition.lastPageStorageKey, String(clamped));
  } catch {
    // ignore storage errors
  }
}
