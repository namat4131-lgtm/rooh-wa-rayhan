import { ROOH_LOGO_DATA_URL } from './roohLogoData';

export type ShareCardThemeId =
  | 'emerald_gold'
  | 'cream_brown'
  | 'night_navy'
  | 'calm_rose'
  | 'calm_violet';

export interface ShareCardThemeSpec {
  id: ShareCardThemeId;
  label: string;
  swatchPrimary: string;
  swatchAccent: string;
  bgTop: string;
  bgMid: string;
  bgBottom: string;
  glowColor: string;
  outerFrame: string;
  innerFrame: string;
  cornerFill: string;
  dividerColor: string;
  categoryColor: string;
  titleColor: string;
  subtitleColor: string;
  textColor: string;
  markerColor: string;
  extraColor: string;
  sourceColor: string;
  footerBrandColor: string;
  logoBorderColor: string;
}

export const SHARE_CARD_THEMES: ShareCardThemeSpec[] = [
  {
    id: 'emerald_gold',
    label: 'زمردي وذهبي',
    swatchPrimary: '#175B43',
    swatchAccent: '#C5A25D',
    bgTop: '#FAFBF7',
    bgMid: '#F3F7F2',
    bgBottom: '#EBF2EC',
    glowColor: 'rgba(23, 91, 67, 0.08)',
    outerFrame: '#C5A25D',
    innerFrame: 'rgba(23, 91, 67, 0.28)',
    cornerFill: '#C5A25D',
    dividerColor: 'rgba(197, 162, 93, 0.6)',
    categoryColor: '#8B6D36',
    titleColor: '#144D39',
    subtitleColor: '#4E6B5E',
    textColor: '#16241E',
    markerColor: '#9E7B3B',
    extraColor: '#3E5249',
    sourceColor: '#7A6032',
    footerBrandColor: '#144D39',
    logoBorderColor: '#C5A25D',
  },
  {
    id: 'cream_brown',
    label: 'كريمي وبني',
    swatchPrimary: '#6B4C31',
    swatchAccent: '#C7A97A',
    bgTop: '#FDF9F2',
    bgMid: '#F7EFE2',
    bgBottom: '#EFE4D2',
    glowColor: 'rgba(139, 98, 57, 0.08)',
    outerFrame: '#B89564',
    innerFrame: 'rgba(107, 76, 49, 0.26)',
    cornerFill: '#B89564',
    dividerColor: 'rgba(184, 149, 100, 0.58)',
    categoryColor: '#8A6741',
    titleColor: '#5B3E25',
    subtitleColor: '#7A624B',
    textColor: '#261C14',
    markerColor: '#966F42',
    extraColor: '#544335',
    sourceColor: '#7A5B3A',
    footerBrandColor: '#5B3E25',
    logoBorderColor: '#B89564',
  },
  {
    id: 'night_navy',
    label: 'ليلي وكحلي',
    swatchPrimary: '#14243A',
    swatchAccent: '#D8B978',
    bgTop: '#0E1A2B',
    bgMid: '#132338',
    bgBottom: '#182C45',
    glowColor: 'rgba(216, 185, 120, 0.09)',
    outerFrame: 'rgba(216, 185, 120, 0.72)',
    innerFrame: 'rgba(216, 185, 120, 0.28)',
    cornerFill: '#D8B978',
    dividerColor: 'rgba(216, 185, 120, 0.45)',
    categoryColor: '#D8B978',
    titleColor: '#F3DFB0',
    subtitleColor: '#B7C4D6',
    textColor: '#F6F3EB',
    markerColor: '#E0C27F',
    extraColor: '#CBD4E1',
    sourceColor: '#D8B978',
    footerBrandColor: '#F3DFB0',
    logoBorderColor: '#D8B978',
  },
  {
    id: 'calm_rose',
    label: 'وردي هادئ',
    swatchPrimary: '#8C4E60',
    swatchAccent: '#D4A5B0',
    bgTop: '#FDF7F8',
    bgMid: '#F8EEF0',
    bgBottom: '#F2E4E8',
    glowColor: 'rgba(140, 78, 96, 0.07)',
    outerFrame: '#C5919E',
    innerFrame: 'rgba(140, 78, 96, 0.24)',
    cornerFill: '#C5919E',
    dividerColor: 'rgba(197, 145, 158, 0.56)',
    categoryColor: '#8C4E60',
    titleColor: '#6F3A4A',
    subtitleColor: '#7E5E67',
    textColor: '#291B20',
    markerColor: '#9E5C6F',
    extraColor: '#5B4249',
    sourceColor: '#824C5C',
    footerBrandColor: '#6F3A4A',
    logoBorderColor: '#C5919E',
  },
  {
    id: 'calm_violet',
    label: 'بنفسجي هادئ',
    swatchPrimary: '#5D4785',
    swatchAccent: '#B5A1D4',
    bgTop: '#FAF8FD',
    bgMid: '#F2EEF8',
    bgBottom: '#EAE3F4',
    glowColor: 'rgba(93, 71, 133, 0.07)',
    outerFrame: '#A38EC4',
    innerFrame: 'rgba(93, 71, 133, 0.24)',
    cornerFill: '#A38EC4',
    dividerColor: 'rgba(163, 142, 196, 0.56)',
    categoryColor: '#6A5294',
    titleColor: '#4B3770',
    subtitleColor: '#6B5D82',
    textColor: '#211A2D',
    markerColor: '#7B61A6',
    extraColor: '#4F4463',
    sourceColor: '#654F8C',
    footerBrandColor: '#4B3770',
    logoBorderColor: '#A38EC4',
  },
];

export function getShareCardThemeSpec(themeId?: ShareCardThemeId): ShareCardThemeSpec {
  return (
    SHARE_CARD_THEMES.find((t) => t.id === themeId) || SHARE_CARD_THEMES[0]
  );
}

export interface ShareCardPayload {
  categoryLabel: string;
  title?: string;
  subtitle?: string;
  text: string;
  extraText?: string;
  source?: string;
  fileName?: string;
  useUthmaniFont?: boolean;
  themeId?: ShareCardThemeId;
  includeAttribution?: boolean;
}

const EASTERN_ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
const AYAH_MARKER_TOKEN_REGEX = /^﴿[٠-٩]+﴾$/;
const AYAH_MARKER_SPLIT_REGEX = /(﴿[٠-٩]+﴾)/g;
const HAS_AYAH_MARKER_REGEX = /﴿[٠-٩]+﴾/;

export function toEasternArabicDigits(num: number | string): string {
  return String(num).replace(/\d/g, (d) => EASTERN_ARABIC_DIGITS[Number(d)]);
}

function easternToWesternDigits(str: string): string {
  return str.replace(/[٠-٩]/g, (d) => String(EASTERN_ARABIC_DIGITS.indexOf(d)));
}

export function formatAyahEndMarker(ayahNumber: number | string): string {
  return `﴿${toEasternArabicDigits(ayahNumber)}﴾`;
}

export function formatAyahWithMarker(text: string, ayahNumber: number | string): string {
  const cleaned = text
    .trim()
    .replace(/^[﴿\s]+/, '')
    .replace(/[﴾۝\s]+$/, '')
    .replace(/\s*﴿[٠-٩0-9]+﴾\s*$/, '')
    .trim();
  return `${cleaned} ${formatAyahEndMarker(ayahNumber)}`;
}

export function formatAyahsListForShare(
  ayahs: Array<{ text: string; numberInSurah: number }>,
  transformText?: (text: string) => string
): string {
  return ayahs
    .map((a) => {
      const base = transformText ? transformText(a.text) : a.text;
      return formatAyahWithMarker(base, a.numberInSurah);
    })
    .join(' ');
}

/**
 * تنسيق النصوص القرآنية المضمّنة في الأذكار أو الأدعية بحيث يظهر رقم كل آية بعدها داخل علامة نهاية الآية ﴿١﴾
 * دون اختراع أي رقم غير موثق في المصدر
 */
export function enrichQuranTextWithAyahNumbers(text: string, source?: string): string {
  const trimmed = text.trim();
  if (!trimmed || HAS_AYAH_MARKER_REGEX.test(trimmed)) {
    return trimmed;
  }

  const normalizedSource = easternToWesternDigits(source || '');

  // حالة وجود علامة ۝ الفاصلة بين الآيات المتتالية (مثل السور القصيرة أو آيتين متتاليتين)
  if (trimmed.includes('۝')) {
    let startAyah: number | null = null;
    const rangeMatch = normalizedSource.match(/(\d+)\s*[-–—]\s*(\d+)/);
    if (rangeMatch) {
      startAyah = Number(rangeMatch[1]);
    } else if (
      /سورة\s+(الفاتحة|الإخلاص|الاخلاص|الفلق|الناس|الكافرون|الزلزلة|الشرح|قريش|الكوثر|العصر)/.test(
        normalizedSource
      )
    ) {
      startAyah = 1;
    }

    if (startAyah && startAyah >= 1) {
      const prefixMatch = trimmed.match(/^([^﴿]*?)\s*﴿([\s\S]+?)﴾\.?$/);
      const prefix = prefixMatch ? prefixMatch[1].replace(/[:：]\s*$/, '').trim() : '';
      const inner = prefixMatch ? prefixMatch[2] : trimmed;
      const parts = inner
        .split('۝')
        .map((p) => p.trim())
        .filter(Boolean);

      if (parts.length > 0) {
        const numbered = parts
          .map((p, idx) => `${p} ${formatAyahEndMarker(startAyah! + idx)}`)
          .join(' ');
        return prefix ? `${prefix}\n${numbered}` : numbered;
      }
    }
  }

  // حالة آية مفردة مذكور رقمها صراحةً في المصدر (مثل: البقرة: 255 أو آل عمران: 8)
  const isHadithRef = /(رواه|صحيح|سنن|مسند|موطأ|حديث|رقم\s*\d+)/.test(normalizedSource);
  const singleRefMatch = normalizedSource.match(/:\s*(\d+)(?!\s*[-–—]\s*\d+)/);
  if (singleRefMatch && !isHadithRef) {
    const ayahNum = Number(singleRefMatch[1]);
    if (ayahNum >= 1 && ayahNum <= 286) {
      const wrappedMatch = trimmed.match(/^([^﴿]*?)\s*﴿([\s\S]+?)﴾\.?$/);
      if (wrappedMatch) {
        const prefix = wrappedMatch[1].replace(/[:：]\s*$/, '').trim();
        const body = wrappedMatch[2].trim();
        const formatted = `${body} ${formatAyahEndMarker(ayahNum)}`;
        return prefix ? `${prefix}\n${formatted}` : formatted;
      }
      return `${trimmed.replace(/\.$/, '')} ${formatAyahEndMarker(ayahNum)}`;
    }
  }

  return trimmed;
}

export const OPEN_SHARE_CARD_EVENT = 'rwr-open-share-card';

export function openShareCard(payload: ShareCardPayload): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<ShareCardPayload>(OPEN_SHARE_CARD_EVENT, { detail: payload })
  );
}

export function formatSharePlainText(payload: ShareCardPayload): string {
  const parts: string[] = [];
  if (payload.title && payload.subtitle) {
    parts.push(`${payload.title} · ${payload.subtitle}`);
  } else if (payload.title) {
    parts.push(`${payload.categoryLabel} — ${payload.title}`);
  } else if (payload.categoryLabel) {
    parts.push(payload.categoryLabel);
  }
  parts.push(payload.text.trim());
  if (payload.extraText && payload.extraText.trim()) {
    parts.push(payload.extraText.trim());
  }
  if (payload.source && payload.source.trim()) {
    parts.push(`المصدر: ${payload.source.trim()}`);
  }
  if (payload.includeAttribution !== false) {
    parts.push('بواسطة تطبيق روح وريحان');
  }
  return parts.join('\n\n');
}

let cachedLogoImage: HTMLImageElement | null = null;

function loadLogoImage(): Promise<HTMLImageElement | null> {
  if (cachedLogoImage && cachedLogoImage.complete && cachedLogoImage.naturalWidth > 0) {
    return Promise.resolve(cachedLogoImage);
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      cachedLogoImage = img;
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = ROOH_LOGO_DATA_URL;
  });
}

function measureStyledLineSegments(
  ctx: CanvasRenderingContext2D,
  line: string,
  verseFont: string,
  markerFont: string,
  spaceGap: number
): { segments: Array<{ text: string; isMarker: boolean; width: number }>; totalWidth: number } {
  const rawParts = line
    .split(AYAH_MARKER_SPLIT_REGEX)
    .map((s) => s.trim())
    .filter(Boolean);

  const segments: Array<{ text: string; isMarker: boolean; width: number }> = [];
  let totalWidth = 0;

  for (let i = 0; i < rawParts.length; i++) {
    const part = rawParts[i];
    const isMarker = AYAH_MARKER_TOKEN_REGEX.test(part);
    ctx.font = isMarker ? markerFont : verseFont;
    const width = ctx.measureText(part).width;
    segments.push({ text: part, isMarker, width });
    totalWidth += width;
    if (i < rawParts.length - 1) {
      totalWidth += spaceGap;
    }
  }

  return { segments, totalWidth };
}

function measureLineWidth(
  ctx: CanvasRenderingContext2D,
  line: string,
  verseFont: string,
  markerFont?: string,
  spaceGap = 10
): number {
  if (markerFont && HAS_AYAH_MARKER_REGEX.test(line)) {
    return measureStyledLineSegments(ctx, line, verseFont, markerFont, spaceGap).totalWidth;
  }
  ctx.font = verseFont;
  return ctx.measureText(line).width;
}

function wrapArabicParagraphs(
  ctx: CanvasRenderingContext2D,
  rawText: string,
  maxWidth: number,
  verseFont: string,
  markerFont?: string,
  spaceGap = 10
): string[] {
  const paragraphs = rawText
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((p) => p.trim())
    .filter(Boolean);

  const lines: string[] = [];

  for (let pIdx = 0; pIdx < paragraphs.length; pIdx++) {
    const words = paragraphs[pIdx].split(/\s+/).filter(Boolean);
    let currentLine = '';

    for (const word of words) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      if (measureLineWidth(ctx, candidate, verseFont, markerFont, spaceGap) <= maxWidth) {
        currentLine = candidate;
      } else {
        if (currentLine) {
          // لا نترك علامة نهاية الآية ﴿١﴾ يتيمة وحدها في بداية سطر جديد، بل ننقلها مع آخر كلمة قبلها
          if (AYAH_MARKER_TOKEN_REGEX.test(word)) {
            const prevWords = currentLine.split(' ');
            if (prevWords.length > 1) {
              const lastWord = prevWords.pop()!;
              lines.push(prevWords.join(' '));
              currentLine = `${lastWord} ${word}`;
              continue;
            }
          }
          lines.push(currentLine);
          currentLine = word;
        } else {
          lines.push(word);
          currentLine = '';
        }
      }
    }

    if (currentLine) {
      lines.push(currentLine);
    }

    if (pIdx < paragraphs.length - 1) {
      lines.push('');
    }
  }

  return lines;
}

function drawCircularLogo(
  ctx: CanvasRenderingContext2D,
  logoImg: HTMLImageElement | null,
  cx: number,
  cy: number,
  radius: number,
  borderColor: string,
  borderWidth = 2.5
): void {
  if (!logoImg) return;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();
  ctx.drawImage(
    logoImg,
    cx - radius * 1.04,
    cy - radius * 1.04,
    radius * 2.08,
    radius * 2.08
  );
  ctx.restore();

  ctx.strokeStyle = borderColor;
  ctx.lineWidth = borderWidth;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();
}

function drawIslamicCornerOrnament(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dirX: 1 | -1,
  dirY: 1 | -1,
  strokeColor: string,
  fillColor: string
): void {
  ctx.save();
  ctx.strokeStyle = strokeColor;
  ctx.fillStyle = fillColor;
  ctx.lineWidth = 2;

  // قوس هندسي رقيق في الزاوية
  const arm = 42;
  ctx.beginPath();
  ctx.moveTo(x + dirX * 4, y + dirY * arm);
  ctx.lineTo(x + dirX * 4, y + dirY * 14);
  ctx.quadraticCurveTo(x + dirX * 4, y + dirY * 4, x + dirX * 14, y + dirY * 4);
  ctx.lineTo(x + dirX * arm, y + dirY * 4);
  ctx.stroke();

  // ماسة إسلامية صغيرة متزنة في قلب الزاوية
  const dx = x + dirX * 20;
  const dy = y + dirY * 20;
  ctx.beginPath();
  ctx.moveTo(dx, dy - 7);
  ctx.lineTo(dx + 7, dy);
  ctx.lineTo(dx, dy + 7);
  ctx.lineTo(dx - 7, dy);
  ctx.closePath();
  ctx.fill();

  // نقطتان زخرفيتان على طرفي القوس
  ctx.beginPath();
  ctx.arc(x + dirX * (arm + 8), y + dirY * 4, 2.6, 0, Math.PI * 2);
  ctx.arc(x + dirX * 4, y + dirY * (arm + 8), 2.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawOrnamentalDivider(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  y: number,
  halfSpan: number,
  lineColor: string,
  diamondColor: string
): void {
  ctx.save();
  ctx.strokeStyle = lineColor;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(centerX - halfSpan, y);
  ctx.lineTo(centerX - 16, y);
  ctx.moveTo(centerX + 16, y);
  ctx.lineTo(centerX + halfSpan, y);
  ctx.stroke();

  ctx.fillStyle = diamondColor;
  ctx.beginPath();
  ctx.moveTo(centerX, y - 6);
  ctx.lineTo(centerX + 6, y);
  ctx.lineTo(centerX, y + 6);
  ctx.lineTo(centerX - 6, y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * توليد بطاقة مشاركة احترافية بـ 5 سمات هادئة وإطار إسلامي مزخرف
 * تضمن عدم خروج النص عن البطاقة مهما طالت الآيات عبر التصغير التلقائي للخط.
 */
export async function renderShareCardBlob(payload: ShareCardPayload): Promise<Blob | null> {
  if (typeof document === 'undefined') return null;

  try {
    if (document.fonts) {
      const fontLoads: Promise<unknown>[] = [document.fonts.ready];
      if (typeof document.fonts.load === 'function') {
        if (payload.useUthmaniFont) {
          fontLoads.push(document.fonts.load('400 48px "UthmanicHafs"'));
        }
        fontLoads.push(document.fonts.load('600 42px "Amiri"'));
        fontLoads.push(document.fonts.load('600 28px "Cairo"'));
      }
      await Promise.allSettled(fontLoads);
      await document.fonts.ready;
    }
  } catch {
    // ignore font readiness issues
  }

  const logoImg = await loadLogoImage();
  const theme = getShareCardThemeSpec(payload.themeId);
  const showAttribution = payload.includeAttribution !== false;

  const width = 1080;
  const outerPad = 52;
  const contentMaxWidth = width - outerPad * 2 - 128;

  const mainFontFamily = payload.useUthmaniFont
    ? '"UthmanicHafs", "Amiri", "Scheherazade New", serif'
    : '"Amiri", "Scheherazade New", "Cairo", serif';

  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d');
  if (!mCtx) return null;
  mCtx.direction = 'rtl';

  const hasSurahHeader = Boolean(payload.title);
  const headerAreaH = hasSurahHeader ? (payload.subtitle ? 228 : 196) : 168;
  const footerAreaH = showAttribution ? 164 : 74;

  const extraFontSize = 27;
  const extraLineHeight = 46;
  const sourceFontSize = 24;
  const sourceLineHeight = 40;
  const extraFont = `500 ${extraFontSize}px "Cairo", "Amiri", sans-serif`;
  const sourceFont = `600 ${sourceFontSize}px "Cairo", "Amiri", sans-serif`;

  const extraLines =
    payload.extraText && payload.extraText.trim()
      ? wrapArabicParagraphs(mCtx, payload.extraText.trim(), contentMaxWidth, extraFont)
      : [];

  // إذا كان اسم السورة ورقم الآية ظاهراً في الأعلى نكتفي بالمصدر عند الحاجة (أو للآيات غير القرآنية)
  const shouldDrawBottomSource =
    Boolean(payload.source && payload.source.trim()) && !payload.subtitle;
  const sourceLines = shouldDrawBottomSource
    ? wrapArabicParagraphs(mCtx, `المصدر: ${payload.source!.trim()}`, contentMaxWidth, sourceFont)
    : [];

  const extraBlockH =
    extraLines.length > 0
      ? 30 + extraLines.reduce((acc, l) => acc + (l === '' ? 20 : extraLineHeight), 0)
      : 0;
  const sourceBlockH =
    sourceLines.length > 0 ? 34 + sourceLines.length * sourceLineHeight : 0;

  // نختار حجم الخط الأمثل تلقائياً داخل أبعاد متناسقة للتواصل الاجتماعي (4:5 = 1080x1350،
  // وتتسع بسلاسة حتى 1080x1920 للآيات الطويلة جداً مع التصغير التلقائي حتى لا يخرج أي حرف عن الإطار)
  const targetDefaultHeight = 1350;
  const maxCardHeight = 1920;

  let mainFontSize = payload.useUthmaniFont ? 54 : 48;
  const minFontSize = 24;
  let mainLineHeight = Math.round(mainFontSize * 1.9);
  let mainVerseFont = '';
  let ayahMarkerFont = '';
  let ayahMarkerGap = 12;
  let bodyLines: string[] = [];
  let bodyBlockH = 0;

  const computeLayoutForFontSize = (size: number) => {
    const lh = Math.round(size * (payload.useUthmaniFont ? 1.92 : 1.82));
    const vFont = `${payload.useUthmaniFont ? '400' : '600'} ${size}px ${mainFontFamily}`;
    const mFont = `600 ${Math.round(size * 0.88)}px "Amiri", "Scheherazade New", "Cairo", serif`;
    const gap = Math.max(8, Math.round(size * 0.24));
    const lines = wrapArabicParagraphs(mCtx, payload.text, contentMaxWidth, vFont, mFont, gap);
    const blockH = lines.reduce(
      (acc, line) => acc + (line === '' ? Math.round(lh * 0.52) : lh),
      0
    );
    return { lh, vFont, mFont, gap, lines, blockH };
  };

  // المرحلة 1: نحاول أولاً ملاءمة النص داخل الارتفاع المثالي 1350px بتصغير الخط تدريجياً حتى 30px
  const preferredContentBudget =
    targetDefaultHeight - outerPad * 2 - headerAreaH - footerAreaH - extraBlockH - sourceBlockH - 72;

  let chosen = computeLayoutForFontSize(mainFontSize);
  while (chosen.blockH > preferredContentBudget && mainFontSize > 30) {
    mainFontSize -= 2;
    chosen = computeLayoutForFontSize(mainFontSize);
  }

  // المرحلة 2: إذا كان النص طويلاً جداً، نستمر بتصغير الخط حتى minFontSize ليبقى داخل حد 1920px المضمون
  const maxContentBudget =
    maxCardHeight - outerPad * 2 - headerAreaH - footerAreaH - extraBlockH - sourceBlockH - 72;

  while (chosen.blockH > maxContentBudget && mainFontSize > minFontSize) {
    mainFontSize -= 2;
    chosen = computeLayoutForFontSize(mainFontSize);
  }

  mainLineHeight = chosen.lh;
  mainVerseFont = chosen.vFont;
  ayahMarkerFont = chosen.mFont;
  ayahMarkerGap = chosen.gap;
  bodyLines = chosen.lines;
  bodyBlockH = chosen.blockH;

  const requiredHeight =
    outerPad * 2 + headerAreaH + bodyBlockH + extraBlockH + sourceBlockH + footerAreaH + 84;
  const height = Math.max(targetDefaultHeight, Math.min(2600, requiredHeight));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.direction = 'rtl';

  // 1. الخلفية المتدرجة الهادئة وفق السمة المختارة
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, theme.bgTop);
  bgGrad.addColorStop(0.5, theme.bgMid);
  bgGrad.addColorStop(1, theme.bgBottom);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // هالة نورانية ناعمة في الأعلى
  const topGlow = ctx.createRadialGradient(width / 2, 180, 20, width / 2, 180, 520);
  topGlow.addColorStop(0, theme.glowColor);
  topGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = topGlow;
  ctx.fillRect(0, 0, width, 640);

  // 2. الإطار المزخرف الرفيع بزوايا إسلامية
  const frameX = outerPad;
  const frameY = outerPad;
  const frameW = width - outerPad * 2;
  const frameH = height - outerPad * 2;

  ctx.strokeStyle = theme.outerFrame;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(frameX, frameY, frameW, frameH, 30);
  ctx.stroke();

  ctx.strokeStyle = theme.innerFrame;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.roundRect(frameX + 14, frameY + 14, frameW - 28, frameH - 28, 22);
  ctx.stroke();

  drawIslamicCornerOrnament(ctx, frameX + 22, frameY + 22, 1, 1, theme.outerFrame, theme.cornerFill);
  drawIslamicCornerOrnament(ctx, frameX + frameW - 22, frameY + 22, -1, 1, theme.outerFrame, theme.cornerFill);
  drawIslamicCornerOrnament(ctx, frameX + 22, frameY + frameH - 22, 1, -1, theme.outerFrame, theme.cornerFill);
  drawIslamicCornerOrnament(ctx, frameX + frameW - 22, frameY + frameH - 22, -1, -1, theme.outerFrame, theme.cornerFill);

  // 3. ترويسة البطاقة العلوية: شعار روح وريحان صغير + اسم السورة + رقم الآيات
  let cursorY = frameY + 66;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // شعار صغير أنيق في أعلى البطاقة
  drawCircularLogo(ctx, logoImg, width / 2, cursorY, 28, theme.logoBorderColor, 2.2);
  cursorY += 56;

  if (payload.title) {
    ctx.fillStyle = theme.titleColor;
    ctx.font = '700 44px "Amiri", "Cairo", serif';
    ctx.fillText(payload.title, width / 2, cursorY);
    cursorY += 46;

    if (payload.subtitle) {
      ctx.fillStyle = theme.subtitleColor;
      ctx.font = '600 25px "Cairo", "Amiri", sans-serif';
      ctx.fillText(payload.subtitle, width / 2, cursorY);
      cursorY += 36;
    } else if (payload.categoryLabel) {
      ctx.fillStyle = theme.categoryColor;
      ctx.font = '600 23px "Cairo", "Amiri", sans-serif';
      ctx.fillText(payload.categoryLabel, width / 2, cursorY);
      cursorY += 34;
    }
  } else {
    ctx.fillStyle = theme.titleColor;
    ctx.font = '700 32px "Cairo", "Amiri", sans-serif';
    ctx.fillText(payload.categoryLabel || 'روح وريحان', width / 2, cursorY);
    cursorY += 44;
  }

  drawOrnamentalDivider(ctx, width / 2, cursorY + 4, 210, theme.dividerColor, theme.cornerFill);
  cursorY += 26;

  // حساب التمركز الرأسي المتزن للآيات والمحتوى بين الترويسة والتذييل
  const contentZoneTop = cursorY;
  const contentZoneBottom = frameY + frameH - footerAreaH;
  const totalContentH = bodyBlockH + extraBlockH + sourceBlockH;
  const availableH = Math.max(totalContentH, contentZoneBottom - contentZoneTop);
  let drawY = contentZoneTop + Math.max(16, (availableH - totalContentH) / 2);

  // 4. النص الرئيسي في الوسط بخط المصحف الكبير الواضح مع رقم كل آية بعدها ﴿١﴾
  for (const line of bodyLines) {
    if (line === '') {
      drawY += Math.round(mainLineHeight * 0.52);
      continue;
    }
    drawY += mainLineHeight / 2;

    if (HAS_AYAH_MARKER_REGEX.test(line)) {
      const { segments, totalWidth } = measureStyledLineSegments(
        ctx,
        line,
        mainVerseFont,
        ayahMarkerFont,
        ayahMarkerGap
      );
      let cursorRightX = width / 2 + totalWidth / 2;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.direction = 'rtl';
      for (const seg of segments) {
        ctx.font = seg.isMarker ? ayahMarkerFont : mainVerseFont;
        ctx.fillStyle = seg.isMarker ? theme.markerColor : theme.textColor;
        ctx.fillText(seg.text, cursorRightX - seg.width / 2, drawY);
        cursorRightX -= seg.width + ayahMarkerGap;
      }
    } else {
      ctx.fillStyle = theme.textColor;
      ctx.font = mainVerseFont;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(line, width / 2, drawY);
    }

    drawY += mainLineHeight / 2;
  }

  // 5. النص الإضافي (المعنى أو الفضل) إن وُجد
  if (extraLines.length > 0) {
    drawY += 26;
    ctx.fillStyle = theme.extraColor;
    ctx.font = extraFont;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const line of extraLines) {
      if (line === '') {
        drawY += 20;
        continue;
      }
      drawY += extraLineHeight / 2;
      ctx.fillText(line, width / 2, drawY);
      drawY += extraLineHeight / 2;
    }
  }

  // 6. المصدر للأقسام غير القرآنية أو عند عدم وجود عنوان فرعي
  if (sourceLines.length > 0) {
    drawY += 28;
    ctx.fillStyle = theme.sourceColor;
    ctx.font = sourceFont;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const line of sourceLines) {
      drawY += sourceLineHeight / 2;
      ctx.fillText(line, width / 2, drawY);
      drawY += sourceLineHeight / 2;
    }
  }

  // 7. التذييل السفلي: شعار روح وريحان وعبارة «تطبيق روح وريحان»
  if (showAttribution) {
    const dividerY = frameY + frameH - footerAreaH + 16;
    drawOrnamentalDivider(
      ctx,
      width / 2,
      dividerY,
      frameW / 2 - 92,
      theme.dividerColor,
      theme.cornerFill
    );

    const footerCenterY = dividerY + (frameY + frameH - dividerY) / 2 - 4;
    const logoRadius = 34;

    ctx.font = '700 30px "Amiri", "Cairo", serif';
    const brandLabel = 'تطبيق روح وريحان';
    const brandTextW = ctx.measureText(brandLabel).width;
    const gapBetween = 16;
    const totalBrandW = logoRadius * 2 + gapBetween + brandTextW;

    const groupRightEdge = width / 2 + totalBrandW / 2;
    const logoCenterX = groupRightEdge - logoRadius;
    const textCenterX = logoCenterX - logoRadius - gapBetween - brandTextW / 2;

    drawCircularLogo(ctx, logoImg, logoCenterX, footerCenterY, logoRadius, theme.logoBorderColor, 2.4);

    ctx.fillStyle = theme.footerBrandColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(brandLabel, textCenterX, footerCenterY + 2);
  }

  return new Promise<Blob | null>((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png', 0.96);
  });
}
