import { TafsirSource } from './extendedTafsirStorage';

export type MushafPaperColorId =
  | 'cream'
  | 'classic-ivory'
  | 'sand'
  | 'sage'
  | 'sky-mist'
  | 'pure-white';

export type MushafInkColorId =
  | 'classic-black'
  | 'deep-emerald'
  | 'warm-sepia'
  | 'deep-navy';

export type MushafFrameColorId =
  | 'emerald'
  | 'gold'
  | 'sky'
  | 'bronze'
  | 'slate';

export type MushafFrameStyleId =
  | 'ornate'
  | 'classic-double'
  | 'andalusi'
  | 'minimal';

export type MushafNavigationMode =
  | 'swipe-flip'
  | 'tap-buttons'
  | 'vertical-scroll';

export type MushafOrientation = 'portrait' | 'landscape';

export type MushafRenderMode = 'image' | 'text';

export interface MushafSettings {
  paperColor: MushafPaperColorId;
  inkColor: MushafInkColorId;
  frameColor: MushafFrameColorId;
  frameStyle: MushafFrameStyleId;
  showFrame: boolean;
  displayScale: number; // 0.80 .. 1.60
  navigationMode: MushafNavigationMode;
  orientation: MushafOrientation;
  showInlineTafsir: boolean;
  inlineTafsirSource: TafsirSource;
  renderMode: MushafRenderMode;
}

export const DEFAULT_MUSHAF_SETTINGS: MushafSettings = {
  paperColor: 'cream',
  inkColor: 'classic-black',
  frameColor: 'emerald',
  frameStyle: 'ornate',
  showFrame: true,
  displayScale: 1.0,
  navigationMode: 'swipe-flip',
  orientation: 'portrait',
  showInlineTafsir: false,
  inlineTafsirSource: 'muyassar',
  renderMode: 'image',
};

const MUSHAF_SETTINGS_STORAGE_KEY = 'rwr_mushaf_settings_v2';

export interface MushafPaperPreset {
  id: MushafPaperColorId;
  nameAr: string;
  bgHex: string;
  nightBgHex: string;
  previewBorder: string;
}

export const MUSHAF_PAPER_PRESETS: MushafPaperPreset[] = [
  {
    id: 'cream',
    nameAr: 'كريمي الملك فهد',
    bgHex: '#F7F3E8',
    nightBgHex: '#0C1815',
    previewBorder: '#B8A26A',
  },
  {
    id: 'classic-ivory',
    nameAr: 'عاجي كلاسيكي',
    bgHex: '#FAF7F0',
    nightBgHex: '#10201C',
    previewBorder: '#D8D1C0',
  },
  {
    id: 'sand',
    nameAr: 'رملي دافئ',
    bgHex: '#F6F2E9',
    nightBgHex: '#142621',
    previewBorder: '#D8D1C0',
  },
  {
    id: 'sage',
    nameAr: 'أخضر هادئ',
    bgHex: '#EEF5F1',
    nightBgHex: '#0D1E18',
    previewBorder: '#B9D6C6',
  },
  {
    id: 'sky-mist',
    nameAr: 'سماوي ناعم',
    bgHex: '#EFF5F9',
    nightBgHex: '#0F1B24',
    previewBorder: '#BDD2E0',
  },
  {
    id: 'pure-white',
    nameAr: 'أبيض ناصع',
    bgHex: '#FFFFFF',
    nightBgHex: '#12181B',
    previewBorder: '#D8D1C0',
  },
];

export interface MushafInkPreset {
  id: MushafInkColorId;
  nameAr: string;
  dayHex: string;
  nightHex: string;
  /** CSS filter applied to transparent/white black-ink King Fahd PNG in day mode */
  dayImageFilter: string;
  /** CSS filter applied to PNG in night mode */
  nightImageFilter: string;
}

export const MUSHAF_INK_PRESETS: MushafInkPreset[] = [
  {
    id: 'classic-black',
    nameAr: 'أسود تقليدي',
    dayHex: '#1C1B18',
    nightHex: '#F6F2E9',
    dayImageFilter: 'contrast(1.06) brightness(0.98)',
    nightImageFilter: 'invert(0.91) hue-rotate(176deg) sepia(0.14) contrast(1.06) brightness(0.96)',
  },
  {
    id: 'deep-emerald',
    nameAr: 'زمردي داكن',
    dayHex: '#0F2E26',
    nightHex: '#D9ECE2',
    dayImageFilter: 'sepia(1) hue-rotate(115deg) saturate(1.45) brightness(0.55) contrast(1.18)',
    nightImageFilter: 'invert(0.92) sepia(0.28) hue-rotate(105deg) saturate(0.95) brightness(0.98)',
  },
  {
    id: 'warm-sepia',
    nameAr: 'بني مخطوطي',
    dayHex: '#3B2818',
    nightHex: '#EEDDC2',
    dayImageFilter: 'sepia(1) hue-rotate(352deg) saturate(1.25) brightness(0.58) contrast(1.16)',
    nightImageFilter: 'invert(0.91) sepia(0.32) hue-rotate(355deg) saturate(1.05) brightness(0.95)',
  },
  {
    id: 'deep-navy',
    nameAr: 'كحلي هادئ',
    dayHex: '#173049',
    nightHex: '#D8E7F4',
    dayImageFilter: 'sepia(1) hue-rotate(178deg) saturate(1.55) brightness(0.56) contrast(1.18)',
    nightImageFilter: 'invert(0.92) sepia(0.25) hue-rotate(172deg) saturate(1.05) brightness(0.97)',
  },
];

export interface MushafFrameColorPreset {
  id: MushafFrameColorId;
  nameAr: string;
  primary: string;
  band: string;
  accent: string;
  soft: string;
  nightPrimary: string;
  nightBand: string;
}

export const MUSHAF_FRAME_COLORS: MushafFrameColorPreset[] = [
  {
    id: 'emerald',
    nameAr: 'زمردي',
    primary: '#0F2E26',
    band: '#0D9488',
    accent: '#C59B27',
    soft: '#D8D1C0',
    nightPrimary: '#D4AF47',
    nightBand: '#142621',
  },
  {
    id: 'gold',
    nameAr: 'ذهبي عتيق',
    primary: '#7D5E29',
    band: '#B08A45',
    accent: '#E6C87A',
    soft: '#EBD9B2',
    nightPrimary: '#D9BC77',
    nightBand: '#4A391C',
  },
  {
    id: 'sky',
    nameAr: 'سماوي هادئ',
    primary: '#1D4766',
    band: '#2F6A93',
    accent: '#B9D6EA',
    soft: '#CBE1F0',
    nightPrimary: '#8FBCD9',
    nightBand: '#16354C',
  },
  {
    id: 'bronze',
    nameAr: 'رملي برونزي',
    primary: '#6B4C32',
    band: '#946E4C',
    accent: '#D8B98E',
    soft: '#E6D4BC',
    nightPrimary: '#D4B48C',
    nightBand: '#3F2D1E',
  },
  {
    id: 'slate',
    nameAr: 'رمادي راقٍ',
    primary: '#3B4A45',
    band: '#5A6D66',
    accent: '#B8C5BF',
    soft: '#CFDAD5',
    nightPrimary: '#AABAB3',
    nightBand: '#25312D',
  },
];

export const MUSHAF_FRAME_STYLES: Array<{
  id: MushafFrameStyleId;
  nameAr: string;
  descAr: string;
}> = [
  { id: 'ornate', nameAr: 'زخرفة المدينة', descAr: 'إطار مزخرف بالورود والأغصان على طراز مجمع الملك فهد' },
  { id: 'classic-double', nameAr: 'مزدوج كلاسيكي', descAr: 'خطوط مزدوجة أنيقة بأركان هندسية هادئة' },
  { id: 'andalusi', nameAr: 'أندلسي هندسي', descAr: 'نقش هندسي ثماني مستوحى من المصاحف الأندلسية' },
  { id: 'minimal', nameAr: 'إطار خطي هادئ', descAr: 'حدود رفيعة بسيطة لأكبر مساحة عرض ممكنة' },
];

export function getMushafSettings(): MushafSettings {
  try {
    const raw = localStorage.getItem(MUSHAF_SETTINGS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<MushafSettings>;
      return {
        ...DEFAULT_MUSHAF_SETTINGS,
        ...parsed,
        displayScale:
          typeof parsed.displayScale === 'number' &&
          parsed.displayScale >= 0.75 &&
          parsed.displayScale <= 1.65
            ? parsed.displayScale
            : DEFAULT_MUSHAF_SETTINGS.displayScale,
      };
    }
  } catch {}
  return { ...DEFAULT_MUSHAF_SETTINGS };
}

export function saveMushafSettings(settings: MushafSettings): MushafSettings {
  const sanitized: MushafSettings = {
    ...DEFAULT_MUSHAF_SETTINGS,
    ...settings,
    displayScale: Math.round(Math.max(0.8, Math.min(1.6, settings.displayScale)) * 100) / 100,
  };
  try {
    localStorage.setItem(MUSHAF_SETTINGS_STORAGE_KEY, JSON.stringify(sanitized));
    localStorage.setItem(
      'rwr_mushaf_scroll_mode_v1',
      sanitized.navigationMode === 'vertical-scroll' ? 'vertical-scroll' : 'page-flip'
    );
  } catch {}
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent<MushafSettings>('rwr-mushaf-settings-changed', { detail: sanitized })
    );
  }
  return sanitized;
}

export function resetMushafSettings(): MushafSettings {
  return saveMushafSettings({ ...DEFAULT_MUSHAF_SETTINGS });
}

export function getPaperPreset(id: MushafPaperColorId): MushafPaperPreset {
  return MUSHAF_PAPER_PRESETS.find((p) => p.id === id) || MUSHAF_PAPER_PRESETS[0];
}

export function getInkPreset(id: MushafInkColorId): MushafInkPreset {
  return MUSHAF_INK_PRESETS.find((p) => p.id === id) || MUSHAF_INK_PRESETS[0];
}

export function getFrameColorPreset(id: MushafFrameColorId): MushafFrameColorPreset {
  return MUSHAF_FRAME_COLORS.find((p) => p.id === id) || MUSHAF_FRAME_COLORS[0];
}

/* ===================================================================== */
/* محرك تحميل صفحات مصحف المدينة النبوية عالية الدقة (مجمع الملك فهد)     */
/* ===================================================================== */
export const MUSHAF_PAGE_IMAGE_CDNS: Array<(page: number, pad: string) => string> = [
  (_page, pad) => `https://files.quran.app/hafs/madani/width_1024/page${pad}.png`,
  (_page, pad) => `https://cdn.jsdelivr.net/gh/GovarJabbar/Quran-PNG@master/${pad}.png`,
  (page) => `https://quran.ksu.edu.sa/png_big/${page}.png`,
];

let activeCdnIdx = 0;
const resolvedUrlCache = new Map<number, string>();
const decodedImgCache = new Map<number, HTMLImageElement>();
const inflightPreloads = new Map<number, Promise<string | null>>();

export function getMushafPageImageUrl(page: number, cdnOffset: number = 0): string {
  const clamped = Math.max(1, Math.min(604, page));
  if (cdnOffset === 0) {
    const cached = resolvedUrlCache.get(clamped);
    if (cached) return cached;
  }
  const pad = String(clamped).padStart(3, '0');
  const idx = (activeCdnIdx + cdnOffset) % MUSHAF_PAGE_IMAGE_CDNS.length;
  return MUSHAF_PAGE_IMAGE_CDNS[idx](clamped, pad);
}

export function markMushafPageUrlResolved(page: number, url: string, cdnIdxUsed?: number): void {
  resolvedUrlCache.set(page, url);
  if (typeof cdnIdxUsed === 'number') {
    activeCdnIdx = cdnIdxUsed % MUSHAF_PAGE_IMAGE_CDNS.length;
  }
}

export function preloadMushafPageImage(page: number): Promise<string | null> {
  if (page < 1 || page > 604 || typeof window === 'undefined') {
    return Promise.resolve(null);
  }
  const existing = resolvedUrlCache.get(page);
  if (existing) return Promise.resolve(existing);

  const running = inflightPreloads.get(page);
  if (running) return running;

  const task = new Promise<string | null>((resolve) => {
    let attempt = 0;
    const tryProvider = (providerIdx: number) => {
      const pad = String(page).padStart(3, '0');
      const url = MUSHAF_PAGE_IMAGE_CDNS[providerIdx % MUSHAF_PAGE_IMAGE_CDNS.length](page, pad);
      const img = new Image();
      img.decoding = 'async';
      img.referrerPolicy = 'no-referrer';
      img.onload = () => {
        activeCdnIdx = providerIdx % MUSHAF_PAGE_IMAGE_CDNS.length;
        resolvedUrlCache.set(page, url);
        decodedImgCache.set(page, img);
        if (decodedImgCache.size > 30) {
          const oldest = decodedImgCache.keys().next().value;
          if (oldest !== undefined) decodedImgCache.delete(oldest);
        }
        if (typeof img.decode === 'function') {
          img.decode().catch(() => {}).finally(() => {
            inflightPreloads.delete(page);
            resolve(url);
          });
        } else {
          inflightPreloads.delete(page);
          resolve(url);
        }
      };
      img.onerror = () => {
        attempt += 1;
        if (attempt < MUSHAF_PAGE_IMAGE_CDNS.length) {
          tryProvider(providerIdx + 1);
        } else {
          inflightPreloads.delete(page);
          resolve(null);
        }
      };
      img.src = url;
    };
    tryProvider(activeCdnIdx);
  });

  inflightPreloads.set(page, task);
  return task;
}

export function preloadSurroundingMushafPages(centerPage: number): void {
  const offsets = [0, 1, -1, 2, -2, 3];
  for (const offset of offsets) {
    const p = centerPage + offset;
    if (p >= 1 && p <= 604) {
      preloadMushafPageImage(p);
    }
  }
}
