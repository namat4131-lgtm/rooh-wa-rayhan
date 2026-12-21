import {
  ShamarliAyahLoadResult,
  buildDeterministicWaveform,
  formatAudioClock,
} from './shamarliFontService';
import { getSavedColorTheme } from './themeSystem';
import { ROOH_LOGO_DATA_URL } from './roohLogoData';

export type ShamarliCardResolution = '540x960' | '720x1280' | '1080x1920' | '2160x3840';

// الشعار مضمّن بالحزمة (data URL) حتى لا تظهر دائرة فارغة عند فشل الشبكة/الكاش على الهاتف.
export const OFFICIAL_ROOH_LOGO_URL = ROOH_LOGO_DATA_URL;
export const OFFICIAL_ROOH_LOGO_PREVIEW_URL = ROOH_LOGO_DATA_URL;

export type ShamarliVideoThemeId =
  | 'rose'
  | 'blue'
  | 'green'
  | 'purple'
  | 'gold'
  | 'emerald'
  | 'teal'
  | 'navy'
  | 'indigo'
  | 'slate'
  | 'bronze'
  | 'olive'
  | 'forest'
  | 'maroon'
  | 'plum'
  | 'amber'
  | 'charcoal'
  | 'cypress'
  | 'midnight'
  | 'copper'
  | 'obsidian';

export interface ShamarliVideoThemeSpec {
  id: ShamarliVideoThemeId;
  label: string;
  bgTop: string;
  bgMid: string;
  bgBottom: string;
  cardInnerTop: string;
  cardInnerBottom: string;
  glow: string;
  glowMid: string;
  panelBg: string;
  panelBorder: string;
  swatch: string;
  accent: string;
}

/**
 * 21 سمة لونية داكنة وغنية مرتّبة 7 + 7 + 7 لتطابق طلب المالك حرفياً.
 * تحتفظ بالمعرّفات الخمسة الأصلية (rose, blue, green, purple, gold) لضمان توافق الإعدادات المحفوظة.
 */
export const SHAMARLI_VIDEO_THEMES: ShamarliVideoThemeSpec[] = [
  // الصف 1 (7): الأخضريات والزمرديات
  {
    id: 'green',
    label: 'أخضر روح',
    bgTop: '#10241A',
    bgMid: '#0A1912',
    bgBottom: '#060F0B',
    cardInnerTop: '#193C2C',
    cardInnerBottom: '#0E241A',
    glow: 'rgba(63, 143, 107, 0.24)',
    glowMid: 'rgba(45, 106, 79, 0.08)',
    panelBg: 'rgba(220, 248, 234, 0.06)',
    panelBorder: 'rgba(201, 162, 75, 0.48)',
    swatch: '#1F6F4E',
    accent: '#DFBA63',
  },
  {
    id: 'emerald',
    label: 'زمردي',
    bgTop: '#0E2B24',
    bgMid: '#091E19',
    bgBottom: '#05110E',
    cardInnerTop: '#16453A',
    cardInnerBottom: '#0C2822',
    glow: 'rgba(46, 163, 128, 0.22)',
    glowMid: 'rgba(30, 118, 92, 0.08)',
    panelBg: 'rgba(210, 248, 238, 0.06)',
    panelBorder: 'rgba(201, 162, 75, 0.48)',
    swatch: '#14856B',
    accent: '#DFBA63',
  },
  {
    id: 'forest',
    label: 'غابي',
    bgTop: '#152517',
    bgMid: '#0F1B10',
    bgBottom: '#081009',
    cardInnerTop: '#243F27',
    cardInnerBottom: '#142416',
    glow: 'rgba(84, 148, 86, 0.2)',
    glowMid: 'rgba(54, 98, 56, 0.08)',
    panelBg: 'rgba(224, 245, 224, 0.06)',
    panelBorder: 'rgba(201, 162, 75, 0.46)',
    swatch: '#2E6B38',
    accent: '#DFBA63',
  },
  {
    id: 'olive',
    label: 'زيتوني',
    bgTop: '#202212',
    bgMid: '#16180C',
    bgBottom: '#0C0D07',
    cardInnerTop: '#36391E',
    cardInnerBottom: '#1F2111',
    glow: 'rgba(154, 160, 76, 0.2)',
    glowMid: 'rgba(104, 108, 48, 0.08)',
    panelBg: 'rgba(242, 242, 212, 0.06)',
    panelBorder: 'rgba(201, 162, 75, 0.48)',
    swatch: '#6F752F',
    accent: '#E2C36F',
  },
  {
    id: 'cypress',
    label: 'سروي',
    bgTop: '#0E2424',
    bgMid: '#091919',
    bgBottom: '#050E0E',
    cardInnerTop: '#183C3C',
    cardInnerBottom: '#0E2424',
    glow: 'rgba(66, 152, 150, 0.22)',
    glowMid: 'rgba(42, 102, 100, 0.08)',
    panelBg: 'rgba(216, 244, 244, 0.06)',
    panelBorder: 'rgba(201, 162, 75, 0.46)',
    swatch: '#1F6D6E',
    accent: '#DFBA63',
  },
  {
    id: 'teal',
    label: 'فيروزي',
    bgTop: '#0D2730',
    bgMid: '#091C22',
    bgBottom: '#051014',
    cardInnerTop: '#16414F',
    cardInnerBottom: '#0C262E',
    glow: 'rgba(60, 156, 184, 0.22)',
    glowMid: 'rgba(38, 106, 128, 0.08)',
    panelBg: 'rgba(216, 244, 252, 0.06)',
    panelBorder: 'rgba(201, 162, 75, 0.46)',
    swatch: '#1B7B94',
    accent: '#DFBA63',
  },
  {
    id: 'blue',
    label: 'أزرق سماوي',
    bgTop: '#102033',
    bgMid: '#0A1624',
    bgBottom: '#060D16',
    cardInnerTop: '#193554',
    cardInnerBottom: '#0E1F32',
    glow: 'rgba(78, 138, 192, 0.24)',
    glowMid: 'rgba(46, 98, 142, 0.08)',
    panelBg: 'rgba(218, 236, 255, 0.06)',
    panelBorder: 'rgba(201, 162, 75, 0.48)',
    swatch: '#2C6CA6',
    accent: '#DFBA63',
  },

  // الصف 2 (7): الكحليات والبنفسجيات والوردي
  {
    id: 'navy',
    label: 'كحلي ملكي',
    bgTop: '#091C36',
    bgMid: '#071427',
    bgBottom: '#040B16',
    cardInnerTop: '#102F59',
    cardInnerBottom: '#091D38',
    glow: 'rgba(62, 118, 194, 0.24)',
    glowMid: 'rgba(36, 72, 132, 0.08)',
    panelBg: 'rgba(214, 230, 255, 0.06)',
    panelBorder: 'rgba(201, 162, 75, 0.5)',
    swatch: '#16427C',
    accent: '#DFBA63',
  },
  {
    id: 'midnight',
    label: 'ليل داكن',
    bgTop: '#11162E',
    bgMid: '#0B0F20',
    bgBottom: '#060812',
    cardInnerTop: '#1D274D',
    cardInnerBottom: '#111730',
    glow: 'rgba(92, 110, 196, 0.22)',
    glowMid: 'rgba(56, 70, 136, 0.08)',
    panelBg: 'rgba(220, 226, 255, 0.06)',
    panelBorder: 'rgba(201, 162, 75, 0.46)',
    swatch: '#2F407D',
    accent: '#DFBA63',
  },
  {
    id: 'indigo',
    label: 'نيلي',
    bgTop: '#1A1838',
    bgMid: '#121127',
    bgBottom: '#0A0917',
    cardInnerTop: '#2C285C',
    cardInnerBottom: '#191738',
    glow: 'rgba(116, 108, 206, 0.22)',
    glowMid: 'rgba(72, 66, 148, 0.08)',
    panelBg: 'rgba(228, 224, 255, 0.06)',
    panelBorder: 'rgba(201, 162, 75, 0.46)',
    swatch: '#4D4599',
    accent: '#DFBA63',
  },
  {
    id: 'purple',
    label: 'بنفسجي',
    bgTop: '#241838',
    bgMid: '#181026',
    bgBottom: '#0D0816',
    cardInnerTop: '#3A275A',
    cardInnerBottom: '#221636',
    glow: 'rgba(144, 117, 194, 0.24)',
    glowMid: 'rgba(104, 79, 148, 0.08)',
    panelBg: 'rgba(235, 225, 255, 0.06)',
    panelBorder: 'rgba(201, 162, 75, 0.48)',
    swatch: '#7B5EB0',
    accent: '#DFBA63',
  },
  {
    id: 'plum',
    label: 'برقوقي',
    bgTop: '#2C152B',
    bgMid: '#1E0E1D',
    bgBottom: '#110811',
    cardInnerTop: '#482246',
    cardInnerBottom: '#2A1429',
    glow: 'rgba(176, 98, 170, 0.22)',
    glowMid: 'rgba(122, 62, 118, 0.08)',
    panelBg: 'rgba(248, 224, 246, 0.06)',
    panelBorder: 'rgba(201, 162, 75, 0.48)',
    swatch: '#8C3F86',
    accent: '#DFBA63',
  },
  {
    id: 'rose',
    label: 'وردي',
    bgTop: '#301521',
    bgMid: '#210E17',
    bgBottom: '#12070C',
    cardInnerTop: '#4D2335',
    cardInnerBottom: '#2E141F',
    glow: 'rgba(196, 111, 136, 0.24)',
    glowMid: 'rgba(128, 62, 86, 0.08)',
    panelBg: 'rgba(255, 224, 236, 0.06)',
    panelBorder: 'rgba(201, 162, 75, 0.48)',
    swatch: '#B85F7A',
    accent: '#DFBA63',
  },
  {
    id: 'maroon',
    label: 'عنابي',
    bgTop: '#2E1216',
    bgMid: '#1F0C0F',
    bgBottom: '#120708',
    cardInnerTop: '#4A1E24',
    cardInnerBottom: '#2B1115',
    glow: 'rgba(182, 82, 92, 0.22)',
    glowMid: 'rgba(126, 48, 56, 0.08)',
    panelBg: 'rgba(255, 224, 226, 0.06)',
    panelBorder: 'rgba(201, 162, 75, 0.48)',
    swatch: '#8E2B37',
    accent: '#DFBA63',
  },

  // الصف 3 (7): الذهبيات والنحاسيات والأحجار الداكنة
  {
    id: 'gold',
    label: 'ذهبي داكن',
    bgTop: '#241B0D',
    bgMid: '#181209',
    bgBottom: '#0D0A04',
    cardInnerTop: '#45351A',
    cardInnerBottom: '#271E0F',
    glow: 'rgba(201, 162, 75, 0.26)',
    glowMid: 'rgba(148, 111, 45, 0.08)',
    panelBg: 'rgba(255, 242, 210, 0.06)',
    panelBorder: 'rgba(201, 162, 75, 0.56)',
    swatch: '#B89242',
    accent: '#E8C973',
  },
  {
    id: 'amber',
    label: 'عنبري',
    bgTop: '#2D1C0B',
    bgMid: '#1F1307',
    bgBottom: '#120B04',
    cardInnerTop: '#4C3013',
    cardInnerBottom: '#2B1B0A',
    glow: 'rgba(218, 146, 56, 0.22)',
    glowMid: 'rgba(156, 98, 32, 0.08)',
    panelBg: 'rgba(255, 236, 206, 0.06)',
    panelBorder: 'rgba(218, 165, 72, 0.5)',
    swatch: '#C27A25',
    accent: '#E8C56E',
  },
  {
    id: 'bronze',
    label: 'برونزي',
    bgTop: '#261A12',
    bgMid: '#1A120C',
    bgBottom: '#0E0A07',
    cardInnerTop: '#422D1F',
    cardInnerBottom: '#261A12',
    glow: 'rgba(182, 132, 92, 0.22)',
    glowMid: 'rgba(128, 86, 56, 0.08)',
    panelBg: 'rgba(248, 234, 220, 0.06)',
    panelBorder: 'rgba(201, 162, 75, 0.48)',
    swatch: '#96643F',
    accent: '#DFBA63',
  },
  {
    id: 'copper',
    label: 'نحاسي',
    bgTop: '#2B1712',
    bgMid: '#1E100C',
    bgBottom: '#110907',
    cardInnerTop: '#4A271E',
    cardInnerBottom: '#2B1611',
    glow: 'rgba(198, 114, 82, 0.22)',
    glowMid: 'rgba(138, 72, 48, 0.08)',
    panelBg: 'rgba(252, 228, 218, 0.06)',
    panelBorder: 'rgba(201, 162, 75, 0.48)',
    swatch: '#A6543A',
    accent: '#DFBA63',
  },
  {
    id: 'slate',
    label: 'أردوازي',
    bgTop: '#1A222B',
    bgMid: '#12181E',
    bgBottom: '#0A0E12',
    cardInnerTop: '#2B3846',
    cardInnerBottom: '#182028',
    glow: 'rgba(126, 152, 178, 0.2)',
    glowMid: 'rgba(84, 104, 126, 0.08)',
    panelBg: 'rgba(224, 234, 245, 0.06)',
    panelBorder: 'rgba(201, 162, 75, 0.45)',
    swatch: '#536A80',
    accent: '#DFBA63',
  },
  {
    id: 'charcoal',
    label: 'فحمي',
    bgTop: '#1C1D1F',
    bgMid: '#131416',
    bgBottom: '#0A0B0C',
    cardInnerTop: '#2E3033',
    cardInnerBottom: '#1B1C1E',
    glow: 'rgba(160, 160, 160, 0.16)',
    glowMid: 'rgba(104, 104, 104, 0.06)',
    panelBg: 'rgba(240, 240, 240, 0.06)',
    panelBorder: 'rgba(201, 162, 75, 0.46)',
    swatch: '#4C5054',
    accent: '#DFBA63',
  },
  {
    id: 'obsidian',
    label: 'سبجي أسود',
    bgTop: '#14110C',
    bgMid: '#0D0B08',
    bgBottom: '#050403',
    cardInnerTop: '#2B2418',
    cardInnerBottom: '#17130C',
    glow: 'rgba(201, 162, 75, 0.18)',
    glowMid: 'rgba(128, 96, 38, 0.06)',
    panelBg: 'rgba(255, 242, 212, 0.055)',
    panelBorder: 'rgba(201, 162, 75, 0.5)',
    swatch: '#1F1B14',
    accent: '#DFBA63',
  },
];

const SHAMARLI_VIDEO_THEME_STORAGE_KEY = 'rwr_shamarli_video_theme_v1';
const STUDIO_CUSTOM_BG_STORAGE_KEY = 'rwr_studio_custom_bg_v1';
const STUDIO_BG_BRIGHTNESS_STORAGE_KEY = 'rwr_studio_bg_brightness_v1';
const DEFAULT_STUDIO_BG_BRIGHTNESS_PCT = 50;
const VALID_SHAMARLI_VIDEO_THEMES = new Set<string>(
  SHAMARLI_VIDEO_THEMES.map((t) => t.id)
);

export function getShamarliVideoThemeSpec(
  themeId?: ShamarliVideoThemeId | 'custom' | null,
  customThemeSpec?: ShamarliVideoThemeSpec | null
): ShamarliVideoThemeSpec {
  if (themeId === 'custom' && customThemeSpec) {
    return customThemeSpec;
  }
  const match = themeId
    ? SHAMARLI_VIDEO_THEMES.find((t) => t.id === themeId)
    : undefined;
  return match || SHAMARLI_VIDEO_THEMES[0];
}

export function getSavedShamarliVideoTheme(): ShamarliVideoThemeId | 'custom' {
  try {
    const saved = localStorage.getItem(SHAMARLI_VIDEO_THEME_STORAGE_KEY);
    if (saved === 'custom' || (saved && VALID_SHAMARLI_VIDEO_THEMES.has(saved))) {
      return saved as ShamarliVideoThemeId | 'custom';
    }
  } catch {
    // ignore storage failures
  }
  const appTheme = getSavedColorTheme();
  return VALID_SHAMARLI_VIDEO_THEMES.has(appTheme)
    ? (appTheme as ShamarliVideoThemeId)
    : 'gold';
}

export function saveShamarliVideoTheme(themeId: ShamarliVideoThemeId | 'custom'): void {
  try {
    if (themeId === 'custom' || VALID_SHAMARLI_VIDEO_THEMES.has(themeId)) {
      localStorage.setItem(SHAMARLI_VIDEO_THEME_STORAGE_KEY, themeId);
    }
  } catch {
    // ignore storage failures
  }
}

export function getSavedStudioCustomBg(): string | null {
  try {
    const val = localStorage.getItem(STUDIO_CUSTOM_BG_STORAGE_KEY);
    return val && val.startsWith('data:image/') ? val : null;
  } catch {
    return null;
  }
}

export function saveStudioCustomBg(dataUrl: string | null): boolean {
  try {
    if (!dataUrl) {
      localStorage.removeItem(STUDIO_CUSTOM_BG_STORAGE_KEY);
      return true;
    }
    localStorage.setItem(STUDIO_CUSTOM_BG_STORAGE_KEY, dataUrl);
    return true;
  } catch {
    return false;
  }
}

export function clampStudioBgBrightness(pct: number): number {
  if (!Number.isFinite(pct)) return DEFAULT_STUDIO_BG_BRIGHTNESS_PCT;
  return Math.max(0, Math.min(100, Math.round(pct)));
}

/**
 * تحويل نسبة السطوع (0% معتم جداً → 100% ساطع بالكامل) إلى شفافية طبقة التعتيم السوداء.
 */
export function bgBrightnessToOverlayAlpha(pct: number): number {
  const safe = clampStudioBgBrightness(pct);
  return Number(Math.max(0.04, Math.min(0.92, 1 - (safe / 100) * 0.92)).toFixed(3));
}

export function bgBrightnessToInnerCardAlpha(pct: number): number {
  const overlay = bgBrightnessToOverlayAlpha(pct);
  return Number(Math.max(0.24, Math.min(0.76, 0.24 + overlay * 0.5)).toFixed(3));
}

export function getSavedStudioBgBrightness(): number {
  try {
    const raw = localStorage.getItem(STUDIO_BG_BRIGHTNESS_STORAGE_KEY);
    if (raw === null || raw === '') return DEFAULT_STUDIO_BG_BRIGHTNESS_PCT;
    const parsed = Number(raw);
    return clampStudioBgBrightness(parsed);
  } catch {
    return DEFAULT_STUDIO_BG_BRIGHTNESS_PCT;
  }
}

export function saveStudioBgBrightness(pct: number): boolean {
  try {
    localStorage.setItem(
      STUDIO_BG_BRIGHTNESS_STORAGE_KEY,
      String(clampStudioBgBrightness(pct))
    );
    return true;
  } catch {
    return false;
  }
}

export type CardBackgroundMediaSource =
  | HTMLImageElement
  | HTMLVideoElement
  | HTMLCanvasElement;

export interface ShamarliCardRenderOptions {
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  endAyahNumber?: number;
  reciterName?: string;
  glyphResult: ShamarliAyahLoadResult;
  glyphResults?: ShamarliAyahLoadResult[];
  translationText: string | null;
  translationDir?: 'ltr' | 'rtl';
  translationAttribution?: string | null;
  progress: number;
  currentTime: number;
  duration: number;
  resolution?: ShamarliCardResolution;
  logoUrl?: string;
  themeId?: ShamarliVideoThemeId | 'custom';
  customThemeSpec?: ShamarliVideoThemeSpec | null;
  customBgDataUrl?: string | null;
  customBgSource?: CardBackgroundMediaSource | null;
  bgBrightnessPct?: number;
}

interface GlyphToken {
  glyph: string;
  fontFamily: string;
  ayahNumber: number;
}

function getResolutionDimensions(res?: ShamarliCardResolution): { width: number; height: number } {
  switch (res) {
    case '540x960':
      return { width: 540, height: 960 };
    case '720x1280':
      return { width: 720, height: 1280 };
    case '2160x3840':
      return { width: 2160, height: 3840 };
    case '1080x1920':
    default:
      return { width: 1080, height: 1920 };
  }
}

function toArabicDigits(value: number | string): string {
  const map = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(value).replace(/\d/g, (d) => map[Number(d)] ?? d);
}

export function loadCardImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    let settled = false;
    const finish = (result: HTMLImageElement | null) => {
      if (settled) return;
      settled = true;
      if (typeof window !== 'undefined') window.clearTimeout(timer);
      img.onload = null;
      img.onerror = null;
      resolve(result);
    };
    const timer =
      typeof window !== 'undefined' ? window.setTimeout(() => finish(null), 6000) : 0;
    img.onload = () => finish(img);
    img.onerror = () => finish(null);
    img.src = url;
  });
}

export function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  source: CardBackgroundMediaSource,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  const iw =
    'videoWidth' in source && source.videoWidth
      ? source.videoWidth
      : 'naturalWidth' in source && source.naturalWidth
      ? source.naturalWidth
      : source.width;
  const ih =
    'videoHeight' in source && source.videoHeight
      ? source.videoHeight
      : 'naturalHeight' in source && source.naturalHeight
      ? source.naturalHeight
      : source.height;
  if (!iw || !ih) return;
  const scale = Math.max(w / iw, h / ih);
  const sw = w / scale;
  const sh = h / scale;
  const sx = (iw - sw) / 2;
  const sy = (ih - sh) / 2;
  ctx.drawImage(source, sx, sy, sw, sh, x, y, w, h);
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];

  const pushLongToken = (token: string): string => {
    let chunk = '';
    for (const ch of Array.from(token)) {
      const next = chunk + ch;
      if (chunk && ctx.measureText(next).width > maxWidth) {
        lines.push(chunk);
        chunk = ch;
      } else {
        chunk = next;
      }
    }
    return chunk;
  };

  let current =
    ctx.measureText(words[0]).width > maxWidth ? pushLongToken(words[0]) : words[0];

  for (let i = 1; i < words.length; i += 1) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current =
        ctx.measureText(words[i]).width > maxWidth ? pushLongToken(words[i]) : words[i];
    }
  }
  if (current) lines.push(current);
  return lines;
}

function wrapGlyphLines(
  ctx: CanvasRenderingContext2D,
  tokens: GlyphToken[],
  fontSize: number,
  maxWidth: number,
  glyphGap: number
): {
  lines: {
    tokens: { glyph: string; fontFamily: string; width: number; ayahNumber: number }[];
    width: number;
  }[];
} {
  const lines: {
    tokens: { glyph: string; fontFamily: string; width: number; ayahNumber: number }[];
    width: number;
  }[] = [];
  let currentLine: { glyph: string; fontFamily: string; width: number; ayahNumber: number }[] = [];
  let currentWidth = 0;

  for (const token of tokens) {
    ctx.font = `${fontSize}px "${token.fontFamily}"`;
    const measured = ctx.measureText(token.glyph).width;
    const tokenWidth = Math.max(fontSize * 0.25, measured);
    const addedWidth = currentLine.length === 0 ? tokenWidth : glyphGap + tokenWidth;

    if (currentLine.length > 0 && currentWidth + addedWidth > maxWidth) {
      lines.push({ tokens: currentLine, width: currentWidth });
      currentLine = [{ ...token, width: tokenWidth }];
      currentWidth = tokenWidth;
    } else {
      currentLine.push({ ...token, width: tokenWidth });
      currentWidth += addedWidth;
    }
  }

  if (currentLine.length > 0) {
    lines.push({ tokens: currentLine, width: currentWidth });
  }
  return { lines };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawLogoBadge(
  ctx: CanvasRenderingContext2D,
  logoImg: HTMLImageElement | null,
  cx: number,
  cy: number,
  size: number,
  s: number
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, size / 2, 0, Math.PI * 2);
  ctx.fillStyle = '#0F3B2E';
  ctx.fill();
  ctx.clip();
  if (logoImg) {
    ctx.drawImage(logoImg, cx - size / 2, cy - size / 2, size, size);
  }
  ctx.restore();

  ctx.beginPath();
  ctx.arc(cx, cy, size / 2 + 1.5 * s, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(201, 162, 75, 0.9)';
  ctx.lineWidth = Math.max(1.2, 2.2 * s);
  ctx.stroke();
}

export interface ShamarliCardLayoutCache {
  width: number;
  height: number;
  s: number;
  contentWidth: number;
  innerX: number;
  innerY: number;
  innerW: number;
  innerH: number;
  theme: ShamarliVideoThemeSpec;
  mode: 'ready' | 'crop' | 'mixed' | 'error';
  glyphLines: {
    tokens: { glyph: string; fontFamily: string; width: number; ayahNumber: number }[];
    width: number;
  }[];
  glyphFontSize: number;
  glyphLineHeight: number;
  glyphGap: number;
  cropStrips: { canvas: HTMLCanvasElement; width: number; height: number; ayahNumber: number }[];
  cropScale: number;
  cropLineGap: number;
  ayahBlockHeight: number;
  translationLines: string[];
  translationDir: 'ltr' | 'rtl';
  translationFontSize: number;
  translationLineHeight: number;
  gapBetweenAyahAndTranslation: number;
  contentStartY: number;
  waveform: number[];
  surahDisplay: string;
  ayahRangeLabel: string;
  errorReason: string;
}

export function prepareShamarliCardLayout(
  ctx: CanvasRenderingContext2D,
  options: ShamarliCardRenderOptions
): ShamarliCardLayoutCache {
  const { width, height } = getResolutionDimensions(options.resolution);
  const s = width / 1080;
  const innerX = 64 * s;
  const innerY = 264 * s;
  const innerW = width - innerX * 2;
  const innerH = 1446 * s;
  const contentWidth = innerW - 96 * s;
  const theme = getShamarliVideoThemeSpec(
    options.themeId ?? getSavedShamarliVideoTheme(),
    options.customThemeSpec
  );

  const startNum = options.ayahNumber;
  const endNum =
    options.endAyahNumber && options.endAyahNumber > startNum ? options.endAyahNumber : startNum;

  const surahDisplay = options.surahName.startsWith('سورة')
    ? options.surahName
    : `سورة ${options.surahName}`;
  const ayahRangeLabel =
    endNum > startNum
      ? `الآيات ${toArabicDigits(startNum)} – ${toArabicDigits(endNum)}`
      : `الآية ${toArabicDigits(startNum)}`;

  const items =
    options.glyphResults && options.glyphResults.length > 0
      ? options.glyphResults
      : [options.glyphResult];

  const allReady = items.every((it) => it.status === 'ready');
  const allCrop = items.every((it) => it.status === 'crop');
  const hasError = items.some((it) => it.status === 'error');

  const centerZoneTop = innerY + 70 * s;
  const centerZoneBottom = innerY + innerH - 340 * s;
  const availableCenterH = Math.max(200 * s, centerZoneBottom - centerZoneTop);

  const translation = options.translationText?.trim() || '';
  const translationDir: 'ltr' | 'rtl' = options.translationDir || 'ltr';

  let mode: ShamarliCardLayoutCache['mode'] = 'error';
  let glyphLines: ShamarliCardLayoutCache['glyphLines'] = [];
  let glyphFontSize = 104 * s;
  let glyphLineHeight = 152 * s;
  let glyphGap = 10 * s;
  let cropStrips: { canvas: HTMLCanvasElement; width: number; height: number; ayahNumber: number }[] =
    [];
  let cropScale = 1;
  let cropLineGap = 14 * s;
  let ayahBlockHeight = 200 * s;
  let errorReason = '';

  const maxAyahHeight = translation ? availableCenterH * 0.62 : availableCenterH * 0.88;

  if (hasError && !allReady && !allCrop) {
    const errItem = items.find((it) => it.status === 'error');
    errorReason =
      errItem && errItem.status === 'error'
        ? errItem.reason
        : 'تحقّق من الاتصال بالإنترنت وحاول مرة أخرى.';
    mode = 'error';
    ayahBlockHeight = 200 * s;
  } else if (allReady) {
    mode = 'ready';
    const tokens: GlyphToken[] = [];
    for (let itemIdx = 0; itemIdx < items.length; itemIdx += 1) {
      const it = items[itemIdx];
      if (it.status !== 'ready') continue;
      const itemAyahNum = startNum + itemIdx;
      for (const seg of it.segments) {
        for (const glyph of seg.glyphs) {
          tokens.push({ glyph, fontFamily: seg.fontFamily, ayahNumber: itemAyahNum });
        }
      }
    }

    const safeMaxW = Math.max(40 * s, contentWidth - 12 * s);
    for (let trySize = 104; trySize >= 12; trySize -= trySize > 40 ? 4 : 2) {
      const fSize = trySize * s;
      const gap = Math.max(1.2 * s, trySize * 0.075 * s);
      const lh = fSize * 1.52;
      const wrapped = wrapGlyphLines(ctx, tokens, fSize, safeMaxW, gap);
      const maxLineW = wrapped.lines.reduce((m, l) => Math.max(m, l.width), 0);
      const h = wrapped.lines.length * lh;
      glyphFontSize = fSize;
      glyphGap = gap;
      glyphLineHeight = lh;
      glyphLines = wrapped.lines;
      ayahBlockHeight = h;
      if (h <= maxAyahHeight && maxLineW <= safeMaxW) break;
    }
  } else if (allCrop) {
    mode = 'crop';
    const allStrips: {
      canvas: HTMLCanvasElement;
      width: number;
      height: number;
      ayahNumber: number;
    }[] = [];
    let baseGap = 14;
    for (let itemIdx = 0; itemIdx < items.length; itemIdx += 1) {
      const it = items[itemIdx];
      if (it.status !== 'crop') continue;
      const itemAyahNum = startNum + itemIdx;
      baseGap = it.crop.lineGap || baseGap;
      for (const st of it.crop.strips) {
        allStrips.push({
          canvas: st.canvas,
          width: st.width,
          height: st.height,
          ayahNumber: itemAyahNum,
        });
      }
    }
    cropStrips = allStrips;
    const maxStripW = Math.max(1, ...allStrips.map((st) => st.width));
    const totalRawH =
      allStrips.reduce((acc, st) => acc + st.height, 0) +
      baseGap * Math.max(0, allStrips.length - 1);
    const maxUpscale = (allStrips.length === 1 ? 2.1 : allStrips.length <= 3 ? 1.35 : 1.05) * s;
    cropScale = Math.min(
      maxUpscale,
      contentWidth / maxStripW,
      maxAyahHeight / Math.max(1, totalRawH)
    );
    cropLineGap = baseGap * cropScale;
    ayahBlockHeight = Math.max(88 * s, totalRawH * cropScale);
  } else {
    mode = 'crop';
    const allStrips: {
      canvas: HTMLCanvasElement;
      width: number;
      height: number;
      ayahNumber: number;
    }[] = [];
    for (let itemIdx = 0; itemIdx < items.length; itemIdx += 1) {
      const it = items[itemIdx];
      const itemAyahNum = startNum + itemIdx;
      if (it.status === 'crop') {
        for (const st of it.crop.strips) {
          allStrips.push({
            canvas: st.canvas,
            width: st.width,
            height: st.height,
            ayahNumber: itemAyahNum,
          });
        }
      } else if (it.status === 'ready') {
        const tmpTokens: GlyphToken[] = [];
        for (const seg of it.segments) {
          for (const g of seg.glyphs) {
            tmpTokens.push({ glyph: g, fontFamily: seg.fontFamily, ayahNumber: itemAyahNum });
          }
        }
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = Math.max(1, Math.round(contentWidth));
        const tCtx = tempCanvas.getContext('2d');
        if (tCtx) {
          const safeW = Math.max(40 * s, contentWidth - 12 * s);
          const fSize = (tmpTokens.length > 40 ? 44 : tmpTokens.length > 20 ? 56 : 72) * s;
          const lh = fSize * 1.52;
          const gap = Math.max(1.5 * s, fSize * 0.075);
          const wrapped = wrapGlyphLines(tCtx, tmpTokens, fSize, safeW, gap);
          tempCanvas.height = Math.max(1, Math.round(wrapped.lines.length * lh));
          tCtx.textBaseline = 'middle';
          tCtx.textAlign = 'right';
          tCtx.fillStyle = '#F7EEDB';
          for (let li = 0; li < wrapped.lines.length; li++) {
            const line = wrapped.lines[li];
            let dx = tempCanvas.width / 2 + line.width / 2;
            const ly = lh * (li + 0.5);
            for (const tok of line.tokens) {
              tCtx.font = `${fSize}px "${tok.fontFamily}"`;
              tCtx.fillText(tok.glyph, dx, ly);
              dx -= tok.width + gap;
            }
          }
          allStrips.push({
            canvas: tempCanvas,
            width: tempCanvas.width,
            height: tempCanvas.height,
            ayahNumber: itemAyahNum,
          });
        }
      }
    }
    cropStrips = allStrips;
    const maxStripW = Math.max(1, ...allStrips.map((st) => st.width));
    const baseGap = 14;
    const totalRawH =
      allStrips.reduce((acc, st) => acc + st.height, 0) +
      baseGap * Math.max(0, allStrips.length - 1);
    cropScale = Math.min(1.2 * s, contentWidth / maxStripW, maxAyahHeight / Math.max(1, totalRawH));
    cropLineGap = baseGap * cropScale;
    ayahBlockHeight = Math.max(88 * s, totalRawH * cropScale);
  }

  let translationFontSize = 32 * s;
  let translationLineHeight = 48 * s;
  let translationLines: string[] = [];

  if (translation) {
    const remainingForTranslation = Math.max(
      120 * s,
      availableCenterH - ayahBlockHeight - 80 * s
    );
    ctx.direction = translationDir;
    for (let trySize = 32; trySize >= 16; trySize -= 2) {
      const fSize = trySize * s;
      const lh = fSize * 1.48;
      ctx.font =
        translationDir === 'rtl'
          ? `400 ${fSize}px "Tajawal", "Amiri", sans-serif`
          : `400 ${fSize}px "Georgia", "Times New Roman", serif`;
      const wrapped = wrapTextLines(ctx, translation, contentWidth * 0.94);
      const h = wrapped.length * lh + 34 * s;
      translationFontSize = fSize;
      translationLineHeight = lh;
      translationLines = wrapped;
      if (h <= remainingForTranslation) break;
    }
  }

  const gapBetweenAyahAndTranslation = translation ? 56 * s : 0;
  const translationBlockHeight = translation
    ? translationLines.length * translationLineHeight + 34 * s
    : 0;
  const totalCenterHeight =
    ayahBlockHeight + gapBetweenAyahAndTranslation + translationBlockHeight;
  const contentStartY =
    centerZoneTop + Math.max(0, (availableCenterH - totalCenterHeight) / 2);

  const waveform = buildDeterministicWaveform(
    `${options.surahNumber}:${startNum}-${endNum}`,
    48
  );

  return {
    width,
    height,
    s,
    contentWidth,
    innerX,
    innerY,
    innerW,
    innerH,
    theme,
    mode,
    glyphLines,
    glyphFontSize,
    glyphLineHeight,
    glyphGap,
    cropStrips,
    cropScale,
    cropLineGap,
    ayahBlockHeight,
    translationLines,
    translationDir,
    translationFontSize,
    translationLineHeight,
    gapBetweenAyahAndTranslation,
    contentStartY,
    waveform,
    surahDisplay,
    ayahRangeLabel,
    errorReason,
  };
}

export interface ShamarliDynamicAudioRegion {
  x: number;
  y: number;
  w: number;
  h: number;
  audioPanelX: number;
  audioPanelY: number;
  audioPanelW: number;
  audioPanelH: number;
}

export function getShamarliDynamicAudioRegion(
  layout: ShamarliCardLayoutCache
): ShamarliDynamicAudioRegion {
  const { s, innerX, innerY, innerW, innerH } = layout;
  const audioPanelW = innerW - 60 * s;
  const audioPanelH = 228 * s;
  const audioPanelX = innerX + 30 * s;
  const audioPanelY = innerY + innerH - audioPanelH - 22 * s;

  return {
    x: Math.floor(audioPanelX + 12 * s),
    y: Math.floor(audioPanelY + 82 * s),
    w: Math.ceil(audioPanelW - 24 * s),
    h: Math.ceil(audioPanelH - 86 * s),
    audioPanelX,
    audioPanelY,
    audioPanelW,
    audioPanelH,
  };
}

export function drawShamarliStaticLayerToContext(
  ctx: CanvasRenderingContext2D,
  layout: ShamarliCardLayoutCache,
  params: {
    reciterName: string;
    logoImg: HTMLImageElement | null;
    customBgImg?: CardBackgroundMediaSource | null;
    bgBrightnessPct?: number;
    transparentBackground?: boolean;
    translationText: string | null;
    translationAttribution?: string | null;
    activeAyahNumber?: number | null;
  }
): void {
  const { width, height, s, innerX, innerY, innerW, innerH, contentWidth, theme } = layout;
  const hasCustomMedia = Boolean(params.customBgImg || params.transparentBackground);
  const brightnessPct =
    typeof params.bgBrightnessPct === 'number'
      ? params.bgBrightnessPct
      : DEFAULT_STUDIO_BG_BRIGHTNESS_PCT;

  // 1) الإطار الخارجي الداكن العميق (أو خلفية صورة/فيديو مخصصة بدرجة السطوع المثبتة)
  if (params.transparentBackground) {
    ctx.clearRect(0, 0, width, height);
  } else if (params.customBgImg) {
    drawCoverImage(ctx, params.customBgImg, 0, 0, width, height);
    ctx.fillStyle = `rgba(0, 0, 0, ${bgBrightnessToOverlayAlpha(brightnessPct)})`;
    ctx.fillRect(0, 0, width, height);
  } else {
    const outerGrad = ctx.createLinearGradient(0, 0, 0, height);
    outerGrad.addColorStop(0, theme.bgTop);
    outerGrad.addColorStop(0.5, theme.bgMid);
    outerGrad.addColorStop(1, theme.bgBottom);
    ctx.fillStyle = outerGrad;
    ctx.fillRect(0, 0, width, height);
  }

  // إطار ذهبي خارجي رفيع
  ctx.strokeStyle = 'rgba(201, 162, 75, 0.32)';
  ctx.lineWidth = Math.max(1, 2 * s);
  drawRoundedRect(ctx, 18 * s, 18 * s, width - 36 * s, height - 36 * s, 38 * s);
  ctx.stroke();

  // 2) الترويسة العليا: الشعار الرسمي + «تطبيق روح وريحان» (مطابق للنموذج المعتمد)
  const topLogoSize = 104 * s;
  const topLogoCenterY = 114 * s;
  drawLogoBadge(ctx, params.logoImg, width / 2, topLogoCenterY, topLogoSize, s);

  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 ${34 * s}px "Tajawal", "Amiri", sans-serif`;
  ctx.fillText('تطبيق روح وريحان', width / 2, 206 * s);
  ctx.restore();

  // 3) البطاقة الداخلية ذات الإطار الذهبي الرفيع
  ctx.save();
  drawRoundedRect(ctx, innerX, innerY, innerW, innerH, 32 * s);
  if (hasCustomMedia) {
    ctx.fillStyle = `rgba(10, 14, 18, ${bgBrightnessToInnerCardAlpha(brightnessPct)})`;
  } else {
    const innerGrad = ctx.createLinearGradient(0, innerY, 0, innerY + innerH);
    innerGrad.addColorStop(0, theme.cardInnerTop);
    innerGrad.addColorStop(1, theme.cardInnerBottom);
    ctx.fillStyle = innerGrad;
  }
  ctx.fill();

  ctx.strokeStyle = 'rgba(201, 162, 75, 0.72)';
  ctx.lineWidth = Math.max(1.2, 2.2 * s);
  ctx.stroke();
  ctx.restore();

  // توهج خفيف خلف الآية
  const glow = ctx.createRadialGradient(
    width * 0.5,
    innerY + innerH * 0.34,
    width * 0.04,
    width * 0.5,
    innerY + innerH * 0.34,
    width * 0.55
  );
  glow.addColorStop(0, theme.glow);
  glow.addColorStop(0.6, theme.glowMid);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(innerX, innerY, innerW, innerH);

  // 4) الآية بخط الشمرلي (المتلوّة مضيئة وباقي الآيات خافتة أثناء التلاوة)
  let cursorY = layout.contentStartY;
  const hasSyncHighlight =
    typeof params.activeAyahNumber === 'number' && params.activeAyahNumber > 0;

  if (layout.mode === 'ready') {
    ctx.save();
    ctx.beginPath();
    ctx.rect(innerX + 18 * s, innerY + 18 * s, innerW - 36 * s, innerH - 320 * s);
    ctx.clip();
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'right';
    for (let li = 0; li < layout.glyphLines.length; li += 1) {
      const line = layout.glyphLines[li];
      const lineY = cursorY + layout.glyphLineHeight * (li + 0.5);
      let drawX = width / 2 + line.width / 2;
      for (const tok of line.tokens) {
        if (hasSyncHighlight) {
          const isActiveTok = tok.ayahNumber === params.activeAyahNumber;
          ctx.fillStyle = isActiveTok ? '#FFFFFF' : 'rgba(247, 238, 219, 0.34)';
          ctx.globalAlpha = isActiveTok ? 1 : 0.4;
        } else {
          ctx.fillStyle = '#F7EEDB';
          ctx.globalAlpha = 1;
        }
        ctx.font = `${layout.glyphFontSize}px "${tok.fontFamily}"`;
        ctx.fillText(tok.glyph, drawX, lineY);
        drawX -= tok.width + layout.glyphGap;
      }
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    cursorY += layout.ayahBlockHeight;
  } else if (layout.mode === 'crop') {
    const totalDrawH =
      layout.cropStrips.reduce((acc, st) => acc + st.height * layout.cropScale, 0) +
      layout.cropLineGap * Math.max(0, layout.cropStrips.length - 1);
    let drawY = cursorY + Math.max(0, (layout.ayahBlockHeight - totalDrawH) / 2);

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    for (const strip of layout.cropStrips) {
      const dw = strip.width * layout.cropScale;
      const dh = strip.height * layout.cropScale;
      const drawX = (width - dw) / 2;
      ctx.globalAlpha =
        hasSyncHighlight && strip.ayahNumber !== params.activeAyahNumber ? 0.34 : 1;
      ctx.drawImage(strip.canvas, drawX, drawY, dw, dh);
      drawY += dh + layout.cropLineGap;
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    cursorY += layout.ayahBlockHeight;
  } else {
    const boxW = contentWidth * 0.92;
    const boxH = layout.ayahBlockHeight;
    const boxX = (width - boxW) / 2;
    const boxY = cursorY;

    ctx.save();
    drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 24 * s);
    ctx.fillStyle = 'rgba(201, 162, 75, 0.08)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(201, 162, 75, 0.42)';
    ctx.lineWidth = Math.max(1, 1.6 * s);
    ctx.stroke();

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#DFBA63';
    ctx.font = `700 ${28 * s}px "Tajawal", sans-serif`;
    ctx.fillText('تعذّر التحميل حالياً', width / 2, boxY + 62 * s);

    ctx.fillStyle = 'rgba(247, 238, 219, 0.85)';
    ctx.font = `400 ${22 * s}px "Tajawal", sans-serif`;
    const noticeLines = wrapTextLines(
      ctx,
      layout.errorReason || 'تحقّق من الاتصال بالإنترنت وحاول مرة أخرى.',
      boxW - 70 * s
    );
    noticeLines.slice(0, 3).forEach((nLine, idx) => {
      ctx.fillText(nLine, width / 2, boxY + 114 * s + idx * 34 * s);
    });
    ctx.restore();
    cursorY += layout.ayahBlockHeight;
  }

  // 5) خط ذهبي رفيع + الترجمة المرخّصة أسفل الآية (إن وُجدت محلياً بعد تنزيلها عند الطلب)
  if (params.translationText && layout.translationLines.length > 0) {
    cursorY += layout.gapBetweenAyahAndTranslation;

    ctx.strokeStyle = 'rgba(201, 162, 75, 0.4)';
    ctx.lineWidth = Math.max(1, 1.6 * s);
    ctx.beginPath();
    ctx.moveTo(innerX + 70 * s, cursorY - 26 * s);
    ctx.lineTo(innerX + innerW - 70 * s, cursorY - 26 * s);
    ctx.stroke();

    ctx.save();
    ctx.direction = layout.translationDir;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#F2ECE0';
    ctx.font =
      layout.translationDir === 'rtl'
        ? `400 ${layout.translationFontSize}px "Tajawal", "Amiri", sans-serif`
        : `400 ${layout.translationFontSize}px "Georgia", "Times New Roman", serif`;

    layout.translationLines.forEach((line, idx) => {
      ctx.fillText(line, width / 2, cursorY + idx * layout.translationLineHeight);
    });

    if (params.translationAttribution) {
      ctx.fillStyle = 'rgba(223, 186, 99, 0.8)';
      ctx.font = `500 ${18 * s}px "Tajawal", sans-serif`;
      ctx.fillText(
        params.translationAttribution,
        width / 2,
        cursorY + layout.translationLines.length * layout.translationLineHeight + 12 * s
      );
    }
    ctx.restore();
  }

  // 6) شارة اسم السورة ورقم الآية + اسم القارئ داخل أسفل البطاقة الداخلية
  const region = getShamarliDynamicAudioRegion(layout);
  const pillText = `${layout.surahDisplay}  ${layout.ayahRangeLabel}`;
  ctx.save();
  ctx.direction = 'rtl';
  ctx.font = `700 ${26 * s}px "Tajawal", "Amiri", sans-serif`;
  const pillTextW = ctx.measureText(pillText).width;
  const pillW = Math.min(innerW - 100 * s, pillTextW + 68 * s);
  const pillH = 54 * s;
  const pillX = (width - pillW) / 2;
  const pillY = region.audioPanelY - 56 * s;

  drawRoundedRect(ctx, pillX, pillY, pillW, pillH, pillH / 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(223, 186, 99, 0.85)';
  ctx.lineWidth = Math.max(1.2, 2 * s);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#F5DA8A';
  ctx.fillText(pillText, width / 2, pillY + pillH / 2 + 1 * s);
  ctx.restore();

  // اسم القارئ
  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(247, 238, 219, 0.88)';
  ctx.font = `600 ${26 * s}px "Tajawal", sans-serif`;
  const reciterLine = params.reciterName ? `بصوت القارئ ${params.reciterName}` : '';
  ctx.fillText(reciterLine, width / 2, region.audioPanelY + 46 * s);
  ctx.restore();

  // 7) الختم السفلي: الشعار الرسمي قريب من عبارة «بواسطة تطبيق روح وريحان»
  const footerCenterY = 1806 * s;
  const logoSize = 62 * s;
  ctx.save();
  const labelText = 'بواسطة تطبيق روح وريحان';
  ctx.direction = 'rtl';
  ctx.font = `700 ${28 * s}px "Tajawal", "Amiri", sans-serif`;
  const labelW = ctx.measureText(labelText).width;
  const gapLogoLabel = 14 * s;
  const totalBrandW = logoSize + gapLogoLabel + labelW;
  const brandStartX = width / 2 + totalBrandW / 2;

  drawLogoBadge(ctx, params.logoImg, brandStartX - logoSize / 2, footerCenterY, logoSize, s);
  ctx.fillStyle = 'rgba(247, 238, 219, 0.94)';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(labelText, brandStartX - logoSize - gapLogoLabel, footerCenterY + 1 * s);
  ctx.restore();
}

export function drawShamarliDynamicOverlayToContext(
  ctx: CanvasRenderingContext2D,
  layout: ShamarliCardLayoutCache,
  params: {
    progress: number;
    currentTime: number;
    duration: number;
  }
): void {
  const { s } = layout;
  const region = getShamarliDynamicAudioRegion(layout);
  const clampedProgress = Math.max(
    0,
    Math.min(1, Number.isFinite(params.progress) ? params.progress : 0)
  );

  ctx.save();
  const barCount = layout.waveform.length;
  const waveW = region.audioPanelW - 36 * s;
  const waveStartX = region.audioPanelX + (region.audioPanelW - waveW) / 2;
  const waveCenterY = region.audioPanelY + 124 * s;
  const maxBarH = 68 * s;
  const step = waveW / barCount;
  const barW = Math.max(2 * s, step * 0.56);

  for (let i = 0; i < barCount; i += 1) {
    const ratio = i / Math.max(1, barCount - 1);
    const isPlayed = clampedProgress > 0 && ratio <= clampedProgress;
    const h = Math.max(8 * s, layout.waveform[i] * maxBarH);
    const bx = waveStartX + i * step + (step - barW) / 2;
    const by = waveCenterY - h / 2;
    drawRoundedRect(ctx, bx, by, barW, h, barW / 2);
    if (isPlayed) {
      const barGrad = ctx.createLinearGradient(0, by, 0, by + h);
      barGrad.addColorStop(0, '#F6DA84');
      barGrad.addColorStop(1, '#C5963B');
      ctx.fillStyle = barGrad;
    } else {
      ctx.fillStyle = 'rgba(247, 238, 219, 0.28)';
    }
    ctx.fill();
  }

  const trackW = waveW;
  const trackX = waveStartX;
  const trackY = region.audioPanelY + 184 * s;
  const trackH = Math.max(2, 6 * s);

  drawRoundedRect(ctx, trackX, trackY, trackW, trackH, trackH / 2);
  ctx.fillStyle = 'rgba(247, 238, 219, 0.2)';
  ctx.fill();

  const fillW = Math.max(trackH, trackW * clampedProgress);
  if (clampedProgress > 0) {
    drawRoundedRect(ctx, trackX, trackY, fillW, trackH, trackH / 2);
    ctx.fillStyle = '#E5BE5C';
    ctx.fill();
  }

  const knobX = trackX + trackW * clampedProgress;
  ctx.beginPath();
  ctx.arc(knobX, trackY + trackH / 2, Math.max(3, 8 * s), 0, Math.PI * 2);
  ctx.fillStyle = '#FFF8E1';
  ctx.fill();
  ctx.lineWidth = Math.max(1, 2.2 * s);
  ctx.strokeStyle = '#C9A24B';
  ctx.stroke();

  ctx.direction = 'ltr';
  ctx.font = `600 ${21 * s}px system-ui, -apple-system, sans-serif`;
  ctx.fillStyle = '#DFBA63';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(formatAudioClock(params.currentTime), trackX, trackY + 16 * s);

  ctx.fillStyle = 'rgba(247, 238, 219, 0.78)';
  ctx.textAlign = 'right';
  ctx.fillText(formatAudioClock(params.duration), trackX + trackW, trackY + 16 * s);
  ctx.restore();
}

export function drawShamarliCardToContext(
  ctx: CanvasRenderingContext2D,
  layout: ShamarliCardLayoutCache,
  params: {
    reciterName: string;
    progress: number;
    currentTime: number;
    duration: number;
    logoImg: HTMLImageElement | null;
    customBgImg?: CardBackgroundMediaSource | null;
    bgBrightnessPct?: number;
    translationText: string | null;
    translationAttribution?: string | null;
  }
): void {
  drawShamarliStaticLayerToContext(ctx, layout, {
    reciterName: params.reciterName,
    logoImg: params.logoImg,
    customBgImg: params.customBgImg,
    bgBrightnessPct: params.bgBrightnessPct,
    translationText: params.translationText,
    translationAttribution: params.translationAttribution,
  });
  drawShamarliDynamicOverlayToContext(ctx, layout, {
    progress: params.progress,
    currentTime: params.currentTime,
    duration: params.duration,
  });
}

export async function renderShamarliCardBlob(
  options: ShamarliCardRenderOptions
): Promise<Blob> {
  if (typeof document !== 'undefined' && document.fonts) {
    try {
      await document.fonts.ready;
    } catch {
      // ignore
    }
  }

  const { width, height } = getResolutionDimensions(options.resolution);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  const [logoImg, loadedBgImg] = await Promise.all([
    loadCardImage(options.logoUrl || OFFICIAL_ROOH_LOGO_URL),
    !options.customBgSource && options.customBgDataUrl
      ? loadCardImage(options.customBgDataUrl)
      : Promise.resolve(null),
  ]);

  const layout = prepareShamarliCardLayout(ctx, options);
  drawShamarliCardToContext(ctx, layout, {
    reciterName: options.reciterName || '',
    progress: options.progress,
    currentTime: options.currentTime,
    duration: options.duration,
    logoImg,
    customBgImg: options.customBgSource || loadedBgImg,
    bgBrightnessPct: options.bgBrightnessPct,
    translationText: options.translationText,
    translationAttribution: options.translationAttribution,
  });

  try {
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Failed to export PNG blob'));
        },
        'image/png',
        0.95
      );
    });
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}
