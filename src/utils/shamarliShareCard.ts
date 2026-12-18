import {
  ShamarliAyahLoadResult,
  buildDeterministicWaveform,
  formatAudioClock,
} from './shamarliFontService';

export type ShamarliCardResolution = '1080x1920' | '2160x3840';

export interface ShamarliCardRenderOptions {
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  reciterName: string;
  glyphResult: ShamarliAyahLoadResult;
  translationText: string | null;
  progress: number; // 0..1
  currentTime: number;
  duration: number;
  resolution?: ShamarliCardResolution;
  logoUrl?: string;
}

interface GlyphToken {
  glyph: string;
  fontFamily: string;
}

function toArabicDigits(value: number | string): string {
  const map = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(value).replace(/\d/g, (d) => map[Number(d)] ?? d);
}

function loadImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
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
): { lines: { tokens: { glyph: string; fontFamily: string; width: number }[]; width: number }[] } {
  const lines: { tokens: { glyph: string; fontFamily: string; width: number }[]; width: number }[] =
    [];
  let currentLine: { glyph: string; fontFamily: string; width: number }[] = [];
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

  // زاوية ذهبية بسيطة مزدوجة مستوحاة من الزخارف الإسلامية الهادئة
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

/**
 * توليد بطاقة الآية العمودية الفاخرة (شوكولاتة داكنة + إطار ذهبي + خط الشمرلي + Sahih International + موجة صوتية متزامنة)
 * بالمقاسات الدقيقة: 1080×1920 أو 2160×3840 (4K رأسي).
 */
export interface ShamarliVideoSegment { image: Blob; audioUrls: string[]; }
export async function recordShamarliVideoFile(segments: ShamarliVideoSegment[], fileName: string): Promise<File> {
  if (!segments.length) throw new Error('لا توجد مقاطع للفيديو');
  const canvas = document.createElement('canvas'); canvas.width = 1080; canvas.height = 1920;
  const ctx = canvas.getContext('2d'); if (!ctx) throw new Error('تعذر إنشاء لوحة الفيديو');
  const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
  const audioCtx = new AudioCtx(); const dest = audioCtx.createMediaStreamDestination();
  const videoStream = (canvas as any).captureStream(30) as MediaStream;
  const stream = new MediaStream([...videoStream.getVideoTracks(), ...dest.stream.getAudioTracks()]);
  const mimeType = ['video/mp4;codecs=avc1,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm'].find((m) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m)) || '';
  const recorder = new MediaRecorder(stream, mimeType ? { mimeType, videoBitsPerSecond: 8000000, audioBitsPerSecond: 192000 } : undefined);
  const chunks: BlobPart[] = []; recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
  const stopped = new Promise<void>((resolve) => { recorder.onstop = () => resolve(); });
  const draw = async (blob: Blob) => { const bmp = await createImageBitmap(blob); ctx.fillStyle = '#2B1A12'; ctx.fillRect(0,0,1080,1920); const scale = Math.max(1080 / bmp.width, 1920 / bmp.height); const w = bmp.width * scale; const h = bmp.height * scale; ctx.drawImage(bmp, (1080 - w) / 2, (1920 - h) / 2, w, h); ctx.fillStyle = 'rgba(43,26,18,0.82)'; ctx.fillRect(0, 1780, 1080, 140); ctx.fillStyle = '#F7EEDB'; ctx.font = '700 44px sans-serif'; ctx.textAlign = 'center'; ctx.direction = 'rtl'; ctx.fillText('بواسطة تطبيق روح وريحان', 540, 1870); bmp.close(); };
  await draw(segments[0].image); recorder.start(250);
  try {
    for (const segment of segments) {
      await draw(segment.image);
      let played = false;
      for (const url of segment.audioUrls) {
        try {
          const res = await fetch(url); if (!res.ok) continue;
          const buf = await audioCtx.decodeAudioData(await res.arrayBuffer());
          const src = audioCtx.createBufferSource(); src.buffer = buf; src.connect(dest);
          const timer = window.setInterval(() => { void draw(segment.image); }, 500);
          await new Promise<void>((resolve) => { src.onended = () => resolve(); src.start(); });
          window.clearInterval(timer); played = true; break;
        } catch {}
      }
      if (!played) await new Promise((r) => setTimeout(r, 3000));
    }
  } finally { recorder.stop(); await stopped; await audioCtx.close().catch(() => undefined); }
  const type = recorder.mimeType || mimeType || 'video/webm';
  const ext = type.includes('mp4') ? 'mp4' : 'webm';
  return new File(chunks, fileName.replace(/\.(mp4|webm)$/i, '') + '.' + ext, { type });
}
export async function renderShamarliCardBlob(
  options: ShamarliCardRenderOptions
): Promise<Blob> {
  const resolution = options.resolution || '1080x1920';
  const width = resolution === '2160x3840' ? 2160 : 1080;
  const height = resolution === '2160x3840' ? 3840 : 1920;
  const s = width / 1080;

  if (typeof document !== 'undefined' && document.fonts) {
    try {
      await document.fonts.ready;
    } catch {
      // ignore
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  // 1) الخلفية: شوكولاتة داكنة فاخرة بتدرّج عميق وإضاءة دافئة خافتة خلف الآية
  const bgGrad = ctx.createLinearGradient(0, 0, width * 0.4, height);
  bgGrad.addColorStop(0, '#2B1A12');
  bgGrad.addColorStop(0.45, '#1F130D');
  bgGrad.addColorStop(1, '#120A06');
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
  glow.addColorStop(0, 'rgba(201, 162, 75, 0.14)');
  glow.addColorStop(0.55, 'rgba(130, 82, 42, 0.06)');
  glow.addColorStop(1, 'rgba(18, 10, 6, 0)');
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
  drawCornerOrnament(ctx, width - cornerInset, height - cornerInset, -1, -1, cornerSize, goldPrimary);

  // 3) الترويسة: اسم السورة ورقم الآية (خفيفة وراقية)
  const contentWidth = width - 170 * s;
  const surahHeaderY = 178 * s;

  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#DFBA63';
  ctx.font = `700 ${36 * s}px "Amiri", "Tajawal", "Noto Naskh Arabic", serif`;
  const surahDisplay = options.surahName.startsWith('سورة')
    ? options.surahName
    : `سورة ${options.surahName}`;
  ctx.fillText(
    `${surahDisplay}  •  الآية ${toArabicDigits(options.ayahNumber)}`,
    width / 2,
    surahHeaderY
  );
  ctx.restore();

  // فاصل ذهبي دقيق مع معين صغير في المنتصف
  const dividerY = 232 * s;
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

  // 4) منطقة الآية والترجمة (الآية هي أكبر عنصر على البطاقة)
  const centerZoneTop = 278 * s;
  const centerZoneBottom = 1350 * s;
  const availableCenterH = centerZoneBottom - centerZoneTop;

  const translation = options.translationText?.trim() || '';
  const isShamarliReady = options.glyphResult.status === 'ready';
  const isShamarliCrop = options.glyphResult.status === 'crop';

  let ayahBlockHeight = 0;
  let glyphFontSize = 104 * s;
  let glyphLineHeight = 148 * s;
  let glyphLines: { tokens: { glyph: string; fontFamily: string; width: number }[]; width: number }[] =
    [];
  let glyphGap = 10 * s;

  let cropScale = 1;
  let cropLineGap = 14;

  let translationFontSize = 31 * s;
  let translationLineHeight = 46 * s;
  let translationLines: string[] = [];

  if (options.glyphResult.status === 'ready') {
    const tokens: GlyphToken[] = [];
    for (const seg of options.glyphResult.segments) {
      for (const glyph of seg.glyphs) {
        tokens.push({ glyph, fontFamily: seg.fontFamily });
      }
    }

    // ضبط حجم خط الشمرلي والترجمة تكيفياً لتفادي أي قص مهما طال النص
    const maxAyahHeight = translation ? availableCenterH * 0.64 : availableCenterH * 0.85;
    for (let trySize = 112; trySize >= 44; trySize -= 6) {
      const fSize = trySize * s;
      const gap = Math.max(4 * s, trySize * 0.08 * s);
      const lh = fSize * 1.48;
      const wrapped = wrapGlyphLines(ctx, tokens, fSize, contentWidth, gap);
      const h = wrapped.lines.length * lh;
      glyphFontSize = fSize;
      glyphGap = gap;
      glyphLineHeight = lh;
      glyphLines = wrapped.lines;
      ayahBlockHeight = h;
      if (h <= maxAyahHeight) break;
    }
  } else if (options.glyphResult.status === 'crop') {
    const { strips, lineGap } = options.glyphResult.crop;
    const maxStripW = Math.max(1, ...strips.map((st) => st.width));
    const totalRawH =
      strips.reduce((acc, st) => acc + st.height, 0) +
      lineGap * Math.max(0, strips.length - 1);
    const maxAyahHeight = translation ? availableCenterH * 0.66 : availableCenterH * 0.86;
    const maxUpscale = (strips.length === 1 ? 2.15 : 1.38) * s;
    cropScale = Math.min(maxUpscale, contentWidth / maxStripW, maxAyahHeight / Math.max(1, totalRawH));
    cropLineGap = lineGap * cropScale;
    ayahBlockHeight = Math.max(96 * s, totalRawH * cropScale);
  } else {
    ayahBlockHeight = 200 * s;
  }

  if (translation) {
    const remainingForTranslation = Math.max(150 * s, availableCenterH - ayahBlockHeight - 92 * s);
    ctx.direction = 'ltr';
    for (let trySize = 32; trySize >= 19; trySize -= 2) {
      const fSize = trySize * s;
      const lh = fSize * 1.5;
      ctx.font = `400 ${fSize}px Georgia, "Times New Roman", serif`;
      const wrapped = wrapEnglishLines(ctx, translation, contentWidth * 0.94);
      const h = wrapped.length * lh + 38 * s;
      translationFontSize = fSize;
      translationLineHeight = lh;
      translationLines = wrapped;
      if (h <= remainingForTranslation) break;
    }
  }

  const gapBetweenAyahAndTranslation = translation ? 56 * s : 0;
  const translationBlockHeight = translation
    ? translationLines.length * translationLineHeight + 38 * s
    : 0;
  const totalCenterHeight = ayahBlockHeight + gapBetweenAyahAndTranslation + translationBlockHeight;
  let cursorY = centerZoneTop + Math.max(0, (availableCenterH - totalCenterHeight) / 2);

  if (isShamarliReady) {
    // رسم رموز الشمرلي RTL بترتيب القراءة الأصلي (كل رمز بخط صفحته الفعلي)
    ctx.save();
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#F7EEDB';

    for (let li = 0; li < glyphLines.length; li += 1) {
      const line = glyphLines[li];
      const lineY = cursorY + glyphLineHeight * (li + 0.5);
      // نبدأ من اليمين بحيث يكون السطر متمركزاً أفقياً تماماً
      let drawX = width / 2 + line.width / 2;
      for (const tok of line.tokens) {
        ctx.font = `${glyphFontSize}px "${tok.fontFamily}"`;
        ctx.fillText(tok.glyph, drawX, lineY);
        drawX -= tok.width + glyphGap;
      }
    }
    ctx.restore();
    cursorY += ayahBlockHeight;
  } else if (isShamarliCrop && options.glyphResult.status === 'crop') {
    // رسم سطور الآية المقتصة من المصحف الشمرلي الأصلي 522 بالحبر العاجي الفاتح (#F7EEDB)
    const { strips } = options.glyphResult.crop;
    const totalDrawH =
      strips.reduce((acc, st) => acc + st.height * cropScale, 0) +
      cropLineGap * Math.max(0, strips.length - 1);
    let drawY = cursorY + Math.max(0, (ayahBlockHeight - totalDrawH) / 2);

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    for (const strip of strips) {
      const dw = strip.width * cropScale;
      const dh = strip.height * cropScale;
      const drawX = (width - dw) / 2;
      ctx.drawImage(strip.canvas, drawX, drawY, dw, dh);
      drawY += dh + cropLineGap;
    }
    ctx.restore();
    cursorY += ayahBlockHeight;
  } else {
    // حالة تعذّر الشبكة فقط
    const boxW = contentWidth * 0.9;
    const boxH = ayahBlockHeight;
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
    const noticeMsg =
      options.glyphResult.status === 'error'
        ? options.glyphResult.reason
        : 'تحقّق من الاتصال بالإنترنت وحاول مرة أخرى.';
    const noticeLines = wrapArabicNoticeLines(ctx, noticeMsg, boxW - 70 * s);
    noticeLines.slice(0, 3).forEach((nLine, idx) => {
      ctx.fillText(nLine, width / 2, boxY + 114 * s + idx * 34 * s);
    });
    ctx.restore();
    cursorY += ayahBlockHeight;
  }

  // 5) الترجمة الإنجليزية الكاملة Sahih International مباشرة أسفل الآية
  if (translation && translationLines.length > 0) {
    cursorY += gapBetweenAyahAndTranslation;

    // فاصل دقيق بين الآية والترجمة
    ctx.strokeStyle = 'rgba(201, 162, 75, 0.30)';
    ctx.lineWidth = 1.2 * s;
    ctx.beginPath();
    ctx.moveTo(width / 2 - 90 * s, cursorY - 26 * s);
    ctx.lineTo(width / 2 + 90 * s, cursorY - 26 * s);
    ctx.stroke();

    ctx.save();
    ctx.direction = 'ltr';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#E6D8BE';
    ctx.font = `400 ${translationFontSize}px Georgia, "Times New Roman", serif`;

    translationLines.forEach((line, idx) => {
      ctx.fillText(line, width / 2, cursorY + idx * translationLineHeight);
    });

    ctx.fillStyle = 'rgba(223, 186, 99, 0.78)';
    ctx.font = `500 ${19 * s}px "Georgia", serif`;
    ctx.fillText(
      '— Sahih International',
      width / 2,
      cursorY + translationLines.length * translationLineHeight + 12 * s
    );
    ctx.restore();
  }

  // 6) منطقة القارئ والموجة الصوتية الذهبية المتزامنة مع التلاوة
  const clampedProgress = Math.max(0, Math.min(1, Number.isFinite(options.progress) ? options.progress : 0));
  const audioPanelY = 1400 * s;
  const audioPanelW = contentWidth * 0.94;
  const audioPanelH = 264 * s;
  const audioPanelX = (width - audioPanelW) / 2;

  ctx.save();
  drawRoundedRect(ctx, audioPanelX, audioPanelY, audioPanelW, audioPanelH, 28 * s);
  ctx.fillStyle = 'rgba(255, 244, 224, 0.045)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(201, 162, 75, 0.34)';
  ctx.lineWidth = 1.4 * s;
  ctx.stroke();

  // اسم القارئ الفعلي
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#F7EEDB';
  ctx.font = `700 ${28 * s}px "Tajawal", "Noto Sans Arabic", sans-serif`;
  ctx.fillText(options.reciterName, width / 2, audioPanelY + 50 * s);

  // الموجة الصوتية الأنيقة (الجزء المتلوّ باللون الذهبي)
  const barCount = 52;
  const waveform = buildDeterministicWaveform(
    `${options.surahNumber}:${options.ayahNumber}`,
    barCount
  );
  const waveW = audioPanelW - 92 * s;
  const waveStartX = audioPanelX + (audioPanelW - waveW) / 2;
  const waveCenterY = audioPanelY + 132 * s;
  const maxBarH = 74 * s;
  const step = waveW / barCount;
  const barW = Math.max(4 * s, step * 0.56);

  for (let i = 0; i < barCount; i += 1) {
    const ratio = i / Math.max(1, barCount - 1);
    const isPlayed = ratio <= clampedProgress;
    const h = Math.max(10 * s, waveform[i] * maxBarH);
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

  // شريط التقدم الرفيع + نقطة ذهبية + التوقيت
  const trackW = waveW;
  const trackX = waveStartX;
  const trackY = audioPanelY + 196 * s;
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
  ctx.font = `500 ${21 * s}px system-ui, -apple-system, sans-serif`;
  ctx.fillStyle = '#DFBA63';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(formatAudioClock(options.currentTime), trackX, trackY + 18 * s);

  ctx.fillStyle = 'rgba(247, 238, 219, 0.72)';
  ctx.textAlign = 'right';
  ctx.fillText(formatAudioClock(options.duration), trackX + trackW, trackY + 18 * s);
  ctx.restore();

  // 7) التذييل: شعار روح وريحان الأصلي (أخضر وذهبي) + الاسم بحجم هادئ لا ينافس الآية
  const footerCenterY = 1766 * s;
  const logoImg = await loadImage(options.logoUrl || '/logo.png');
  const logoSize = 68 * s;

  ctx.save();
  const labelText = 'رَوْحٌ وَرَيْحَانٌ';
  ctx.direction = 'rtl';
  ctx.font = `700 ${28 * s}px "Amiri", "Tajawal", serif`;
  const labelW = ctx.measureText(labelText).width;
  const totalBrandW = logoSize + 18 * s + labelW;
  const brandStartX = width / 2 + totalBrandW / 2;

  // الشعار الدائري الأصلي على يمين الاسم
  const logoCx = brandStartX - logoSize / 2;
  const logoCy = footerCenterY;

  ctx.save();
  ctx.beginPath();
  ctx.arc(logoCx, logoCy, logoSize / 2, 0, Math.PI * 2);
  ctx.fillStyle = '#0F3B2E';
  ctx.fill();
  ctx.clip();
  if (logoImg) {
    ctx.drawImage(
      logoImg,
      logoCx - logoSize / 2,
      logoCy - logoSize / 2,
      logoSize,
      logoSize
    );
  }
  ctx.restore();

  ctx.beginPath();
  ctx.arc(logoCx, logoCy, logoSize / 2 + 1.5 * s, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(201, 162, 75, 0.85)';
  ctx.lineWidth = 2 * s;
  ctx.stroke();

  // اسم التطبيق بخط هادئ بجوار الشعار
  ctx.fillStyle = 'rgba(247, 238, 219, 0.88)';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(labelText, brandStartX - logoSize - 18 * s, footerCenterY + 2 * s);
  ctx.restore();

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
