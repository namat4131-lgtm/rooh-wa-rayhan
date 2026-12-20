import type { ShamarliVideoThemeSpec } from './shamarliShareCard';

export interface ImportedThemeData {
  id: 'custom';
  label: string;
  spec: ShamarliVideoThemeSpec;
  palette: string[];
  createdAt: number;
}

const IMPORTED_THEME_STORAGE_KEY = 'rwr_studio_imported_theme_v1';

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function rgbToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [clampByte(r), clampByte(g), clampByte(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

function mixRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
}

function luminance([r, g, b]: [number, number, number]): number {
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

function saturation([r, g, b]: [number, number, number]): number {
  const max = Math.max(r, g, b) / 255;
  const min = Math.min(r, g, b) / 255;
  if (max === 0) return 0;
  return (max - min) / max;
}

/**
 * يستخرج لوحة ألوان مهيمنة من أي بكسل RGB مصغّر (قابلة للاختبار مباشرة دون DOM).
 */
export function buildThemeFromRgbaPixels(
  data: Uint8ClampedArray,
  label = 'سمة مستوردة'
): ImportedThemeData {
  const buckets = new Map<
    string,
    { r: number; g: number; b: number; count: number; score: number }
  >();

  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a < 128) continue;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    const qr = Math.floor(r / 24) * 24 + 12;
    const qg = Math.floor(g / 24) * 24 + 12;
    const qb = Math.floor(b / 24) * 24 + 12;
    const key = `${qr},${qg},${qb}`;
    const existing = buckets.get(key);
    if (existing) {
      existing.r += r;
      existing.g += g;
      existing.b += b;
      existing.count += 1;
    } else {
      buckets.set(key, { r, g, b, count: 1, score: 0 });
    }
  }

  const ranked = Array.from(buckets.values())
    .map((b) => {
      const avg: [number, number, number] = [
        b.r / b.count,
        b.g / b.count,
        b.b / b.count,
      ];
      const sat = saturation(avg);
      const lum = luminance(avg);
      // نفضّل الألوان الغنية والمتوازنة (غير شديدة البياض ولا شديدة السواد)
      const midWeight = 1 - Math.abs(lum - 0.45) * 0.9;
      return {
        avg,
        count: b.count,
        sat,
        lum,
        score: b.count * (0.45 + sat * 1.15) * Math.max(0.25, midWeight),
      };
    })
    .sort((a, b) => b.score - a.score);

  const primaryRaw: [number, number, number] = ranked[0]?.avg || [26, 72, 56];
  // اختيار لون تمييز متباين قليلاً
  let accentRaw: [number, number, number] = [223, 186, 99];
  for (const cand of ranked.slice(1)) {
    const dist =
      Math.abs(cand.avg[0] - primaryRaw[0]) +
      Math.abs(cand.avg[1] - primaryRaw[1]) +
      Math.abs(cand.avg[2] - primaryRaw[2]);
    if (dist > 110 && cand.lum > 0.35 && cand.sat > 0.25) {
      accentRaw = cand.avg;
      break;
    }
  }

  // ضمان تباين عالٍ ومريح لقراءة الآيات باللون العاجي/الأبيض
  const black: [number, number, number] = [6, 8, 10];
  const cardTopRgb = mixRgb(primaryRaw, black, luminance(primaryRaw) > 0.55 ? 0.68 : 0.42);
  const cardBottomRgb = mixRgb(cardTopRgb, black, 0.48);
  const bgTopRgb = mixRgb(primaryRaw, black, 0.66);
  const bgMidRgb = mixRgb(bgTopRgb, black, 0.36);
  const bgBottomRgb = mixRgb(bgMidRgb, black, 0.45);
  const accentTuned =
    luminance(accentRaw) < 0.52
      ? mixRgb(accentRaw, [248, 224, 152], 0.45)
      : accentRaw;

  const palette: string[] = [];
  for (const item of ranked) {
    const hex = rgbToHex(item.avg[0], item.avg[1], item.avg[2]);
    if (!palette.includes(hex)) {
      palette.push(hex);
      if (palette.length >= 5) break;
    }
  }
  if (palette.length === 0) {
    palette.push(rgbToHex(primaryRaw[0], primaryRaw[1], primaryRaw[2]));
  }

  const spec: ShamarliVideoThemeSpec = {
    id: 'custom' as ShamarliVideoThemeSpec['id'],
    label,
    bgTop: rgbToHex(bgTopRgb[0], bgTopRgb[1], bgTopRgb[2]),
    bgMid: rgbToHex(bgMidRgb[0], bgMidRgb[1], bgMidRgb[2]),
    bgBottom: rgbToHex(bgBottomRgb[0], bgBottomRgb[1], bgBottomRgb[2]),
    cardInnerTop: rgbToHex(cardTopRgb[0], cardTopRgb[1], cardTopRgb[2]),
    cardInnerBottom: rgbToHex(cardBottomRgb[0], cardBottomRgb[1], cardBottomRgb[2]),
    glow: `rgba(${clampByte(primaryRaw[0])}, ${clampByte(primaryRaw[1])}, ${clampByte(primaryRaw[2])}, 0.28)`,
    glowMid: `rgba(${clampByte(primaryRaw[0])}, ${clampByte(primaryRaw[1])}, ${clampByte(primaryRaw[2])}, 0.1)`,
    panelBg: 'rgba(255, 250, 240, 0.065)',
    panelBorder: `rgba(${clampByte(accentTuned[0])}, ${clampByte(accentTuned[1])}, ${clampByte(accentTuned[2])}, 0.52)`,
    swatch: rgbToHex(primaryRaw[0], primaryRaw[1], primaryRaw[2]),
    accent: rgbToHex(accentTuned[0], accentTuned[1], accentTuned[2]),
  };

  return {
    id: 'custom',
    label,
    spec,
    palette,
    createdAt: Date.now(),
  };
}

export async function extractThemeFromImageFile(file: File): Promise<ImportedThemeData> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('تعذّر قراءة الصورة المختارة.'));
      el.src = objectUrl;
    });

    const sampleSize = 64;
    const canvas = document.createElement('canvas');
    canvas.width = sampleSize;
    canvas.height = sampleSize;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('تعذّر تحليل ألوان الصورة على هذا المتصفح.');
    }
    ctx.drawImage(img, 0, 0, sampleSize, sampleSize);
    const imgData = ctx.getImageData(0, 0, sampleSize, sampleSize);
    return buildThemeFromRgbaPixels(imgData.data, 'سمة مستوردة');
  } finally {
    try {
      URL.revokeObjectURL(objectUrl);
    } catch {
      // ignore
    }
  }
}

export function getSavedImportedTheme(): ImportedThemeData | null {
  try {
    const raw = localStorage.getItem(IMPORTED_THEME_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ImportedThemeData;
    if (
      parsed &&
      parsed.id === 'custom' &&
      parsed.spec &&
      typeof parsed.spec.bgTop === 'string' &&
      Array.isArray(parsed.palette)
    ) {
      return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

export function saveImportedTheme(theme: ImportedThemeData | null): boolean {
  try {
    if (!theme) {
      localStorage.removeItem(IMPORTED_THEME_STORAGE_KEY);
      return true;
    }
    localStorage.setItem(IMPORTED_THEME_STORAGE_KEY, JSON.stringify(theme));
    return true;
  } catch {
    return false;
  }
}
