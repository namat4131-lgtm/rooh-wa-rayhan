export type AyahHighlightColor = 'yellow' | 'green' | 'blue';

export interface AyahHighlightRecord {
  key: string;
  surahNumber: number;
  ayahNumber: number;
  page: number;
  surahName?: string;
  color: AyahHighlightColor;
  updatedAt: number;
}

const HIGHLIGHTS_STORAGE_KEY = 'rwr_ayah_highlights_v1';

export const AYAH_HIGHLIGHT_COLORS: Array<{
  id: AyahHighlightColor;
  labelAr: string;
  swatchClass: string;
  activeBtnClass: string;
  dayHighlightClass: string;
  nightHighlightClass: string;
}> = [
  {
    id: 'yellow',
    labelAr: 'أصفر',
    swatchClass: 'bg-amber-400 border-amber-600',
    activeBtnClass: 'bg-amber-400/25 border-amber-500 text-amber-950 dark:text-amber-200 ring-1 ring-amber-500',
    dayHighlightClass: 'bg-[#FDE047]/45 text-[#16241D] ring-1 ring-[#CA8A04]/50',
    nightHighlightClass: 'bg-[#EAB308]/28 text-[#FEF9C3] ring-1 ring-[#FACC15]/55',
  },
  {
    id: 'green',
    labelAr: 'أخضر',
    swatchClass: 'bg-emerald-500 border-emerald-700',
    activeBtnClass: 'bg-emerald-500/25 border-emerald-500 text-emerald-950 dark:text-emerald-200 ring-1 ring-emerald-500',
    dayHighlightClass: 'bg-[#34D399]/35 text-[#064E3B] ring-1 ring-[#059669]/50',
    nightHighlightClass: 'bg-[#10B981]/28 text-[#D1FAE5] ring-1 ring-[#34D399]/55',
  },
  {
    id: 'blue',
    labelAr: 'أزرق',
    swatchClass: 'bg-sky-500 border-sky-700',
    activeBtnClass: 'bg-sky-500/25 border-sky-500 text-sky-950 dark:text-sky-200 ring-1 ring-sky-500',
    dayHighlightClass: 'bg-[#38BDF8]/32 text-[#0C4A6E] ring-1 ring-[#0284C7]/45',
    nightHighlightClass: 'bg-[#0EA5E9]/28 text-[#E0F2FE] ring-1 ring-[#38BDF8]/55',
  },
];

export function getAyahHighlightKey(surahNumber: number, ayahNumber: number): string {
  return `${surahNumber}:${ayahNumber}`;
}

export function getAllAyahHighlights(): Record<string, AyahHighlightRecord> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(HIGHLIGHTS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return parsed as Record<string, AyahHighlightRecord>;
    }
  } catch {}
  return {};
}

export function getAyahHighlightColor(
  surahNumber: number,
  ayahNumber: number
): AyahHighlightColor | null {
  const all = getAllAyahHighlights();
  const key = getAyahHighlightKey(surahNumber, ayahNumber);
  return all[key]?.color || null;
}

export function setAyahHighlightColor(
  surahNumber: number,
  ayahNumber: number,
  page: number,
  color: AyahHighlightColor | null,
  surahName?: string
): Record<string, AyahHighlightRecord> {
  const all = getAllAyahHighlights();
  const key = getAyahHighlightKey(surahNumber, ayahNumber);

  if (color === null) {
    delete all[key];
  } else {
    all[key] = {
      key,
      surahNumber,
      ayahNumber,
      page,
      surahName,
      color,
      updatedAt: Date.now(),
    };
  }

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(HIGHLIGHTS_STORAGE_KEY, JSON.stringify(all));
    } catch {}
    window.dispatchEvent(
      new CustomEvent('rwr-ayah-highlights-changed', {
        detail: { key, color, all },
      })
    );
  }

  return { ...all };
}

export function getAyahHighlightStyleClasses(
  color: AyahHighlightColor | null | undefined,
  isNightMode: boolean
): string {
  if (!color) return '';
  const found = AYAH_HIGHLIGHT_COLORS.find((c) => c.id === color);
  if (!found) return '';
  return isNightMode ? found.nightHighlightClass : found.dayHighlightClass;
}
