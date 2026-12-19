import {
  ShamarliAyahLoadResult,
  buildDeterministicWaveform,
  formatAudioClock,
} from './shamarliFontService';
import { ColorThemeId, getSavedColorTheme } from './themeSystem';

export type ShamarliCardResolution = '1080x1920' | '2160x3840';

export type ShamarliVideoThemeId = ColorThemeId;

export interface ShamarliVideoThemeSpec {
  id: ShamarliVideoThemeId;
  label: string;
  bgTop: string;
  bgMid: string;
  bgBottom: string;
  glow: string;
  glowMid: string;
  panelBg: string;
  panelBorder: string;
  swatch: string;
}

export const SHAMARLI_VIDEO_THEMES: ShamarliVideoThemeSpec[] = [
  {
    id: 'rose',
    label: 'وردي',
    bgTop: '#361925',
    bgMid: '#24111A',
    bgBottom: '#13080D',
    glow: 'rgba(196, 111, 136, 0.22)',
    glowMid: 'rgba(128, 62, 86, 0.08)',
    panelBg: 'rgba(255, 224, 236, 0.055)',
    panelBorder: 'rgba(201, 162, 75, 0.36)',
    swatch: '#B85F7A',
  },
  {
    id: 'blue',
    label: 'أزرق',
    bgTop: '#16283B',
    bgMid: '#0F1C2A',
    bgBottom: '#081018',
    glow: 'rgba(78, 138, 192, 0.22)',
    glowMid: 'rgba(46, 98, 142, 0.08)',
    panelBg: 'rgba(218, 236, 255, 0.055)',
    panelBorder: 'rgba(201, 162, 75, 0.36)',
    swatch: '#3E79AD',
  },
  {
    id: 'green',
    label: 'أخضر',
    bgTop: '#153125',
    bgMid: '#0E221A',
    bgBottom: '#08140F',
    glow: 'rgba(63, 143, 107, 0.22)',
    glowMid: 'rgba(45, 106, 79, 0.08)',
    panelBg: 'rgba(220, 248, 234, 0.055)',
    panelBorder: 'rgba(201, 162, 75, 0.36)',
    swatch: '#2D6A4F',
  },
  {
    id: 'purple',
    label: 'بنفسجي',
    bgTop: '#261C3B',
    bgMid: '#191228',
    bgBottom: '#0D0916',
    glow: 'rgba(144, 117, 194, 0.22)',
    glowMid: 'rgba(104, 79, 148, 0.08)',
    panelBg: 'rgba(235, 225, 255, 0.055)',
    panelBorder: 'rgba(201, 162, 75, 0.36)',
    swatch: '#7B5EB0',
  },
  {
    id: 'gold',
    label: 'ذهبي',
    bgTop: '#332411',
    bgMid: '#23180B',
    bgBottom: '#140D05',
    glow: 'rgba(201, 162, 75, 0.24)',
    glowMid: 'rgba(148, 111, 45, 0.08)',
    panelBg: 'rgba(255, 242, 210, 0.055)',
    panelBorder: 'rgba(201, 162, 75, 0.42)',
    swatch: '#B89242',
  },
];

const SHAMARLI_VIDEO_THEME_STORAGE_KEY = 'rwr_shamarli_video_theme_v1';
const VALID_SHAMARLI_VIDEO_THEMES = new Set<string>(
  SHAMARLI_VIDEO_THEMES.map((t) => t.id)
);

export function getShamarliVideoThemeSpec(
  themeId?: ShamarliVideoThemeId | null
): ShamarliVideoThemeSpec {
  const match = themeId
    ? SHAMARLI_VIDEO_THEMES.find((t) => t.id === themeId)
    : undefined;
  return match || SHAMARLI_VIDEO_THEMES[2]; // green default matching themeSystem.ts
}

export function getSavedShamarliVideoTheme(): ShamarliVideoThemeId {
  try {
    const saved = localStorage.getItem(SHAMARLI_VIDEO_THEME_STORAGE_KEY);
    if (saved && VALID_SHAMARLI_VIDEO_THEMES.has(saved)) {
      return saved as ShamarliVideoThemeId;
    }
  } catch {
    // ignore storage failures
  }
  return getSavedColorTheme();
}

export function saveShamarliVideoTheme(themeId: ShamarliVideoThemeId): void {
  try {
    if (VALID_SHAMARLI_VIDEO_THEMES.has(themeId)) {
      localStorage.setItem(SHAMARLI_VIDEO_THEME_STORAGE_KEY, themeId);
    }
  } catch {
    // ignore storage failures
  }
}

export interface ShamarliCardRenderOptions {
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  endAyahNumber?: number;
  reciterName?: string;
  glyphResult: ShamarliAyahLoadResult;
  /** عند مشاركة مدى آيات، تُمرَّر جميع نتائج الآيات هنا لعرضها كاملة دون اقتطاع */
  glyphResults?: ShamarliAyahLoadResult[];
  translationText: string | null;
  progress: number; // 0..1
  currentTime: number;
  duration: number;
  resolution?: ShamarliCardResolution;
  logoUrl?: string;
  /** السمة الداكنة المعتمدة للبطاقة والفيديو (نفس السمة في المعاينة والصورة والفيديو) */
  themeId?: ShamarliVideoThemeId;
}

interface GlyphToken {
  glyph: string;
  fontFamily: string;
  ayahNumber: number;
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

function wrapEnglishLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i += 1) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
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

function wrapArabicNoticeLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i += 1) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

function drawCornerOrnament(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  flipX: number,
  flipY: number,
  size: number,
  goldColor: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flipX, flipY);
  ctx.strokeStyle = goldColor;
  ctx.lineWidth = Math.max(1.5, size * 0.045);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.beginPath();
  ctx.moveTo(0, size);
  ctx.lineTo(0, 0);
  ctx.lineTo(size, 0);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(size * 0.22, size * 0.68);
  ctx.quadraticCurveTo(size * 0.22, size * 0.22, size * 0.68, size * 0.22);
  ctx.stroke();

  ctx.fillStyle = goldColor;
  ctx.beginPath();
  ctx.arc(size * 0.16, size * 0.16, size * 0.06, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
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
  } else {
    // بديل هندسي لطيف بشعار هلال ذهبي إذا تعذّر تحميل الصورة
    ctx.fillStyle = '#DFBA63';
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0F3B2E';
    ctx.beginPath();
    ctx.arc(cx + size * 0.1, cy - size * 0.04, size * 0.24, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.beginPath();
  ctx.arc(cx, cy, size / 2 + 1.5 * s, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(201, 162, 75, 0.85)';
  ctx.lineWidth = 2 * s;
  ctx.stroke();
}

export interface ShamarliCardLayoutCache {
  width: number;
  height: number;
  s: number;
  contentWidth: number;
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
  translationFontSize: number;
  translationLineHeight: number;
  gapBetweenAyahAndTranslation: number;
  contentStartY: number;
  waveform: number[];
  surahDisplay: string;
  ayahRangeLabel: string;
  errorReason: string;
}

/**
 * حساب تخطيط البطاقة مسبقاً مرة واحدة (يُستخدم في الرسم الثابت وفي كل إطار من الفيديو بسرعة فائقة وبلا إعادة حساب)
 */
export function prepareShamarliCardLayout(
  ctx: CanvasRenderingContext2D,
  options: ShamarliCardRenderOptions
): ShamarliCardLayoutCache {
  const resolution = options.resolution || '1080x1920';
  const width = resolution === '2160x3840' ? 2160 : 1080;
  const height = resolution === '2160x3840' ? 3840 : 1920;
  const s = width / 1080;
  const contentWidth = width - 160 * s;
  const theme = getShamarliVideoThemeSpec(options.themeId ?? getSavedShamarliVideoTheme());

  const startNum = options.ayahNumber;
  const endNum = options.endAyahNumber && options.endAyahNumber > startNum
    ? options.endAyahNumber
    : startNum;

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

  const centerZoneTop = 270 * s;
  const centerZoneBottom = 1356 * s;
  const availableCenterH = centerZoneBottom - centerZoneTop;

  const translation = options.translationText?.trim() || '';

  let mode: ShamarliCardLayoutCache['mode'] = 'error';
  let glyphLines: ShamarliCardLayoutCache['glyphLines'] = [];
  let glyphFontSize = 104 * s;
  let glyphLineHeight = 148 * s;
  let glyphGap = 10 * s;
  let cropStrips: { canvas: HTMLCanvasElement; width: number; height: number; ayahNumber: number }[] =
    [];
  let cropScale = 1;
  let cropLineGap = 14 * s;
  let ayahBlockHeight = 200 * s;
  let errorReason = '';

  const maxAyahHeight = translation ? availableCenterH * 0.65 : availableCenterH * 0.88;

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

    // تصغير الخط تكيفياً من 108px حتى 22px لتتسع كل الآيات المحددة داخل البطاقة دون أي اقتطاع
    for (let trySize = 108; trySize >= 22; trySize -= 4) {
      const fSize = trySize * s;
      const gap = Math.max(2 * s, trySize * 0.075 * s);
      const lh = fSize * 1.44;
      const wrapped = wrapGlyphLines(ctx, tokens, fSize, contentWidth, gap);
      const h = wrapped.lines.length * lh;
      glyphFontSize = fSize;
      glyphGap = gap;
      glyphLineHeight = lh;
      glyphLines = wrapped.lines;
      ayahBlockHeight = h;
      if (h <= maxAyahHeight) break;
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
    // حالة نادرة تجمع آيات بخطوط وآيات مقصوصة (مثل نهاية آل عمران وبداية النساء)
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
        tempCanvas.width = Math.round(contentWidth);
        const tCtx = tempCanvas.getContext('2d');
        if (tCtx) {
          const fSize = 72 * s;
          const lh = fSize * 1.45;
          const wrapped = wrapGlyphLines(tCtx, tmpTokens, fSize, contentWidth, 6 * s);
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
              dx -= tok.width + 6 * s;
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

  let translationFontSize = 30 * s;
  let translationLineHeight = 44 * s;
  let translationLines: string[] = [];

  if (translation) {
    const remainingForTranslation = Math.max(
      140 * s,
      availableCenterH - ayahBlockHeight - 76 * s
    );
    ctx.direction = 'ltr';
    for (let trySize = 30; trySize >= 14; trySize -= 2) {
      const fSize = trySize * s;
      const lh = fSize * 1.42;
      ctx.font = `400 ${fSize}px Georgia, "Times New Roman", serif`;
      const wrapped = wrapEnglishLines(ctx, translation, contentWidth * 0.96);
      const h = wrapped.length * lh + 34 * s;
      translationFontSize = fSize;
      translationLineHeight = lh;
      translationLines = wrapped;
      if (h <= remainingForTranslation) break;
    }
  }

  const gapBetweenAyahAndTranslation = translation ? 46 * s : 0;
  const translationBlockHeight = translation
    ? translationLines.length * translationLineHeight + 34 * s
    : 0;
  const totalCenterHeight =
    ayahBlockHeight + gapBetweenAyahAndTranslation + translationBlockHeight;
  const contentStartY =
    centerZoneTop + Math.max(0, (availableCenterH - totalCenterHeight) / 2);

  const waveform = buildDeterministicWaveform(
    `${options.surahNumber}:${startNum}-${endNum}`,
    52
  );

  return {
    width,
    height,
    s,
    contentWidth,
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

/**
 * تحديد المستطيل الديناميكي داخل لوحة الصوت (الموجة + شريط التقدم + الأرقام الزمنية)
 * لإعادة رسمه وحده في كل إطار فيديو دون إعادة رسم الخلفية أو الخطوط أو الزخارف.
 */
export function getShamarliDynamicAudioRegion(
  layout: ShamarliCardLayoutCache
): ShamarliDynamicAudioRegion {
  const { width, s, contentWidth } = layout;
  const audioPanelY = 1400 * s;
  const audioPanelW = contentWidth * 0.94;
  const audioPanelH = 264 * s;
  const audioPanelX = (width - audioPanelW) / 2;

  return {
    x: Math.floor(audioPanelX + 20 * s),
    y: Math.floor(audioPanelY + 84 * s),
    w: Math.ceil(audioPanelW - 40 * s),
    h: Math.ceil(audioPanelH - 96 * s),
    audioPanelX,
    audioPanelY,
    audioPanelW,
    audioPanelH,
  };
}

/**
 * رسم الطبقات الثابتة فقط من بطاقة الشمرلي مرة واحدة على لوحة مخزّنة مؤقتاً (Static Layer Cache)
 * لتُنسخ بسرعة فائقة في كل إطار فيديو دون إعادة رسم التدرجات والزخارف والآيات والشعار.
 */
export function drawShamarliStaticLayerToContext(
  ctx: CanvasRenderingContext2D,
  layout: ShamarliCardLayoutCache,
  params: {
    reciterName: string;
    logoImg: HTMLImageElement | null;
    translationText: string | null;
    /** رقم الآية المتلوة حالياً لإضاءتها بالأبيض الساطع وتعتيم بقية الآيات في المدى (null = عرض عادي متساوٍ) */
    activeAyahNumber?: number | null;
  }
): void {
  const { width, height, s, contentWidth, theme } = layout;

  // 1) الخلفية: السمة الداكنة المعتمدة المختارة بتدرّج عميق وإضاءة هادئة خلف الآية
  const bgGrad = ctx.createLinearGradient(0, 0, width * 0.4, height);
  bgGrad.addColorStop(0, theme.bgTop);
  bgGrad.addColorStop(0.45, theme.bgMid);
  bgGrad.addColorStop(1, theme.bgBottom);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  const glow = ctx.createRadialGradient(
    width * 0.5,
    height * 0.41,
    width * 0.05,
    width * 0.5,
    height * 0.41,
    width * 0.65
  );
  glow.addColorStop(0, theme.glow);
  glow.addColorStop(0.55, theme.glowMid);
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // 2) الإطار الذهبي الرفيع المزدوج والزخارف الزاوية الخفيفة
  const outerMargin = 46 * s;
  const innerMargin = 64 * s;
  const goldPrimary = 'rgba(201, 162, 75, 0.85)';
  const goldSoft = 'rgba(201, 162, 75, 0.36)';

  ctx.strokeStyle = goldPrimary;
  ctx.lineWidth = 2.4 * s;
  drawRoundedRect(
    ctx,
    outerMargin,
    outerMargin,
    width - outerMargin * 2,
    height - outerMargin * 2,
    24 * s
  );
  ctx.stroke();

  ctx.strokeStyle = goldSoft;
  ctx.lineWidth = 1.2 * s;
  drawRoundedRect(
    ctx,
    innerMargin,
    innerMargin,
    width - innerMargin * 2,
    height - innerMargin * 2,
    16 * s
  );
  ctx.stroke();

  const cornerSize = 48 * s;
  const cornerInset = 80 * s;
  drawCornerOrnament(ctx, cornerInset, cornerInset, 1, 1, cornerSize, goldPrimary);
  drawCornerOrnament(ctx, width - cornerInset, cornerInset, -1, 1, cornerSize, goldPrimary);
  drawCornerOrnament(ctx, cornerInset, height - cornerInset, 1, -1, cornerSize, goldPrimary);
  drawCornerOrnament(
    ctx,
    width - cornerInset,
    height - cornerInset,
    -1,
    -1,
    cornerSize,
    goldPrimary
  );

  // 3) الترويسة: شعار روح وريحان + اسم التطبيق + اسم السورة ومدى الآيات
  const appHeaderY = 122 * s;
  const headerLogoSize = 44 * s;
  ctx.save();
  const headerBrand = 'تطبيق روح وريحان';
  ctx.direction = 'rtl';
  ctx.font = `700 ${24 * s}px "Tajawal", "Amiri", sans-serif`;
  const hbW = ctx.measureText(headerBrand).width;
  const hbTotal = headerLogoSize + 14 * s + hbW;
  const hbStartX = width / 2 + hbTotal / 2;
  drawLogoBadge(ctx, params.logoImg, hbStartX - headerLogoSize / 2, appHeaderY, headerLogoSize, s);
  ctx.fillStyle = 'rgba(247, 238, 219, 0.88)';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(headerBrand, hbStartX - headerLogoSize - 14 * s, appHeaderY + 1 * s);
  ctx.restore();

  const surahHeaderY = 186 * s;
  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#DFBA63';
  ctx.font = `700 ${36 * s}px "Amiri", "Tajawal", "Noto Naskh Arabic", serif`;
  ctx.fillText(`${layout.surahDisplay}  •  ${layout.ayahRangeLabel}`, width / 2, surahHeaderY);
  ctx.restore();

  // فاصل ذهبي دقيق مع معين صغير في المنتصف
  const dividerY = 234 * s;
  ctx.strokeStyle = 'rgba(201, 162, 75, 0.42)';
  ctx.lineWidth = 1.5 * s;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 190 * s, dividerY);
  ctx.lineTo(width / 2 - 18 * s, dividerY);
  ctx.moveTo(width / 2 + 18 * s, dividerY);
  ctx.lineTo(width / 2 + 190 * s, dividerY);
  ctx.stroke();

  ctx.fillStyle = '#DFBA63';
  ctx.save();
  ctx.translate(width / 2, dividerY);
  ctx.rotate(Math.PI / 4);
  ctx.fillRect(-5 * s, -5 * s, 10 * s, 10 * s);
  ctx.restore();

  // 4) منطقة الآيات بخط الشمرلي (أكبر عنصر في البطاقة) والترجمة الإنجليزية أسفلها
  let cursorY = layout.contentStartY;

  const hasSyncHighlight =
    typeof params.activeAyahNumber === 'number' && params.activeAyahNumber > 0;

  if (layout.mode === 'ready') {
    ctx.save();
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'right';

    for (let li = 0; li < layout.glyphLines.length; li += 1) {
      const line = layout.glyphLines[li];
      const lineY = cursorY + layout.glyphLineHeight * (li + 0.5);
      let drawX = width / 2 + line.width / 2;
      for (const tok of line.tokens) {
        if (hasSyncHighlight) {
          const isActiveTok = tok.ayahNumber === params.activeAyahNumber;
          ctx.fillStyle = isActiveTok ? '#FFFFFF' : 'rgba(247, 238, 219, 0.36)';
          ctx.globalAlpha = isActiveTok ? 1 : 0.42;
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
      if (hasSyncHighlight) {
        ctx.globalAlpha = strip.ayahNumber === params.activeAyahNumber ? 1 : 0.36;
      } else {
        ctx.globalAlpha = 1;
      }
      ctx.drawImage(strip.canvas, drawX, drawY, dw, dh);
      drawY += dh + layout.cropLineGap;
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    cursorY += layout.ayahBlockHeight;
  } else {
    const boxW = contentWidth * 0.9;
    const boxH = layout.ayahBlockHeight;
    const boxX = (width - boxW) / 2;
    const boxY = cursorY;

    ctx.save();
    drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 24 * s);
    ctx.fillStyle = 'rgba(201, 162, 75, 0.08)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(201, 162, 75, 0.42)';
    ctx.lineWidth = 1.6 * s;
    ctx.stroke();

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#DFBA63';
    ctx.font = `700 ${28 * s}px "Tajawal", "Noto Sans Arabic", sans-serif`;
    ctx.fillText('تعذّر التحميل حالياً', width / 2, boxY + 62 * s);

    ctx.fillStyle = 'rgba(247, 238, 219, 0.85)';
    ctx.font = `400 ${22 * s}px "Tajawal", "Noto Sans Arabic", sans-serif`;
    const noticeLines = wrapArabicNoticeLines(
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

  // 5) الترجمة الإنجليزية الكاملة Sahih International أسفل الآية/الآيات
  if (params.translationText && layout.translationLines.length > 0) {
    cursorY += layout.gapBetweenAyahAndTranslation;

    ctx.strokeStyle = 'rgba(201, 162, 75, 0.30)';
    ctx.lineWidth = 1.2 * s;
    ctx.beginPath();
    ctx.moveTo(width / 2 - 90 * s, cursorY - 22 * s);
    ctx.lineTo(width / 2 + 90 * s, cursorY - 22 * s);
    ctx.stroke();

    ctx.save();
    ctx.direction = 'ltr';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#E6D8BE';
    ctx.font = `400 ${layout.translationFontSize}px Georgia, "Times New Roman", serif`;

    layout.translationLines.forEach((line, idx) => {
      ctx.fillText(line, width / 2, cursorY + idx * layout.translationLineHeight);
    });

    ctx.fillStyle = 'rgba(223, 186, 99, 0.78)';
    ctx.font = `500 ${18 * s}px "Georgia", serif`;
    ctx.fillText(
      '— Sahih International',
      width / 2,
      cursorY + layout.translationLines.length * layout.translationLineHeight + 10 * s
    );
    ctx.restore();
  }

  // 6) إطار لوحة الصوت واسم القارئ الثابت
  const region = getShamarliDynamicAudioRegion(layout);
  ctx.save();
  drawRoundedRect(
    ctx,
    region.audioPanelX,
    region.audioPanelY,
    region.audioPanelW,
    region.audioPanelH,
    28 * s
  );
  ctx.fillStyle = theme.panelBg;
  ctx.fill();
  ctx.strokeStyle = theme.panelBorder;
  ctx.lineWidth = 1.4 * s;
  ctx.stroke();

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#F7EEDB';
  ctx.font = `700 ${28 * s}px "Tajawal", "Noto Sans Arabic", sans-serif`;
  ctx.fillText(params.reciterName, width / 2, region.audioPanelY + 50 * s);
  ctx.restore();

  // 7) التذييل: شعار روح وريحان الأصلي + عبارة «بواسطة روح وريحان»
  const footerCenterY = 1768 * s;
  const logoSize = 62 * s;

  ctx.save();
  const labelText = 'بواسطة روح وريحان';
  ctx.direction = 'rtl';
  ctx.font = `700 ${28 * s}px "Amiri", "Tajawal", serif`;
  const labelW = ctx.measureText(labelText).width;
  const totalBrandW = logoSize + 18 * s + labelW;
  const brandStartX = width / 2 + totalBrandW / 2;

  drawLogoBadge(ctx, params.logoImg, brandStartX - logoSize / 2, footerCenterY, logoSize, s);

  ctx.fillStyle = 'rgba(247, 238, 219, 0.90)';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(labelText, brandStartX - logoSize - 18 * s, footerCenterY + 2 * s);
  ctx.restore();
}

/**
 * رسم العناصر المتغيرة فقط في كل إطار (الموجة الصوتية الذهبية + شريط التقدم + الوقت المنقضي والكلي).
 */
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
  const waveW = region.audioPanelW - 92 * s;
  const waveStartX = region.audioPanelX + (region.audioPanelW - waveW) / 2;
  const waveCenterY = region.audioPanelY + 132 * s;
  const maxBarH = 74 * s;
  const step = waveW / barCount;
  const barW = Math.max(4 * s, step * 0.56);

  for (let i = 0; i < barCount; i += 1) {
    const ratio = i / Math.max(1, barCount - 1);
    const isPlayed = clampedProgress > 0 && ratio <= clampedProgress;
    const h = Math.max(10 * s, layout.waveform[i] * maxBarH);
    const bx = waveStartX + i * step + (step - barW) / 2;
    const by = waveCenterY - h / 2;
    drawRoundedRect(ctx, bx, by, barW, h, barW / 2);
    if (isPlayed) {
      const barGrad = ctx.createLinearGradient(0, by, 0, by + h);
      barGrad.addColorStop(0, '#F0CF7B');
      barGrad.addColorStop(1, '#C5963B');
      ctx.fillStyle = barGrad;
    } else {
      ctx.fillStyle = 'rgba(247, 238, 219, 0.24)';
    }
    ctx.fill();
  }

  const trackW = waveW;
  const trackX = waveStartX;
  const trackY = region.audioPanelY + 196 * s;
  const trackH = 6 * s;

  drawRoundedRect(ctx, trackX, trackY, trackW, trackH, trackH / 2);
  ctx.fillStyle = 'rgba(247, 238, 219, 0.18)';
  ctx.fill();

  const fillW = Math.max(trackH, trackW * clampedProgress);
  if (clampedProgress > 0) {
    drawRoundedRect(ctx, trackX, trackY, fillW, trackH, trackH / 2);
    ctx.fillStyle = '#DFBA63';
    ctx.fill();
  }

  const knobX = trackX + trackW * clampedProgress;
  ctx.beginPath();
  ctx.arc(knobX, trackY + trackH / 2, 9 * s, 0, Math.PI * 2);
  ctx.fillStyle = '#F7EEDB';
  ctx.fill();
  ctx.lineWidth = 2.5 * s;
  ctx.strokeStyle = '#C9A24B';
  ctx.stroke();

  ctx.direction = 'ltr';
  ctx.font = `600 ${21 * s}px system-ui, -apple-system, sans-serif`;
  ctx.fillStyle = '#DFBA63';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(formatAudioClock(params.currentTime), trackX, trackY + 18 * s);

  ctx.fillStyle = 'rgba(247, 238, 219, 0.72)';
  ctx.textAlign = 'right';
  ctx.fillText(formatAudioClock(params.duration), trackX + trackW, trackY + 18 * s);
  ctx.restore();
}

/**
 * رسم بطاقة الشمرلي الفاخرة كاملة (متوافق تماماً مع الاستدعاءات السابقة).
 */
export function drawShamarliCardToContext(
  ctx: CanvasRenderingContext2D,
  layout: ShamarliCardLayoutCache,
  params: {
    reciterName: string;
    progress: number;
    currentTime: number;
    duration: number;
    logoImg: HTMLImageElement | null;
    translationText: string | null;
  }
): void {
  drawShamarliStaticLayerToContext(ctx, layout, {
    reciterName: params.reciterName,
    logoImg: params.logoImg,
    translationText: params.translationText,
  });
  drawShamarliDynamicOverlayToContext(ctx, layout, {
    progress: params.progress,
    currentTime: params.currentTime,
    duration: params.duration,
  });
}

/**
 * توليد صورة بطاقة الآية/الآيات العمودية الفاخرة (PNG) بدقة 1080×1920 أو 2160×3840.
 */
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

  const resolution = options.resolution || '1080x1920';
  const width = resolution === '2160x3840' ? 2160 : 1080;
  const height = resolution === '2160x3840' ? 3840 : 1920;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  const logoImg = await loadCardImage(options.logoUrl || '/logo.png');
  const layout = prepareShamarliCardLayout(ctx, options);

  drawShamarliCardToContext(ctx, layout, {
    reciterName: options.reciterName || '',
    progress: options.progress,
    currentTime: options.currentTime,
    duration: options.duration,
    logoImg,
    translationText: options.translationText,
  });

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to export PNG blob'));
      },
      'image/png',
      1.0
    );
  });
}
