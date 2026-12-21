export type NativeFileShareResult = 'shared' | 'aborted' | 'downloaded' | 'unsupported' | 'failed';

export interface RoohBridgeInterface {
  shareFile?: (base64: string, fileName: string, mimeType: string) => unknown;
  saveToGallery?: (
    base64: string,
    fileName: string,
    mimeType: string
  ) => boolean | string | number | Promise<boolean | string | number> | unknown;
}

function getRoohBridge(): RoohBridgeInterface | null {
  if (typeof window === 'undefined') return null;
  const candidate = (window as unknown as { RoohBridge?: RoohBridgeInterface }).RoohBridge;
  return candidate && typeof candidate === 'object' ? candidate : null;
}

/**
 * جسر APK الفعلي (v7): الغلاف الأصلي يعرّف window.RoohNative ببروتوكول
 * beginFile/appendChunk/finishShare/finishSave، ويحقن navigator.share عند
 * انتهاء تحميل الصفحة. الاعتماد على الحقن وحده فشل على هاتف المالك
 * («المشاركة غير متاحة هنا»)، لذا نكشف RoohNative مباشرة من كود الويب.
 */
export interface RoohNativeInterface {
  beginFile: (id: string, fileName: string, mimeType: string) => void;
  appendChunk: (id: string, base64: string) => void;
  finishShare: (id: string, title: string, text: string) => void;
  finishSave: (id: string) => void;
  abortFile?: (id: string) => void;
  shareText?: (title: string, text: string, url: string) => void;
}

export function getRoohNative(): RoohNativeInterface | null {
  if (typeof window === 'undefined') return null;
  const candidate = (window as unknown as { RoohNative?: RoohNativeInterface }).RoohNative;
  return candidate &&
    typeof candidate.beginFile === 'function' &&
    typeof candidate.appendChunk === 'function' &&
    typeof candidate.finishShare === 'function' &&
    typeof candidate.finishSave === 'function'
    ? candidate
    : null;
}

let nativeSeq = 0;

/** إرسال الملف الكامل مقطعاً إلى الجسر الأصلي ثم مشاركته أو حفظه بالمعرض. */
export async function sendFileViaRoohNative(
  blob: Blob,
  fileName: string,
  mimeType: string,
  mode: 'share' | 'save',
  meta?: ShareFileMeta
): Promise<boolean> {
  const native = getRoohNative();
  if (!native) return false;
  const id = `rooh-${++nativeSeq}-${Date.now()}`;
  const win = window as unknown as {
    __tjShareDone?: (id: string, ok: boolean, msg: string) => void;
  };
  try {
    const buffer = await blob.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    native.beginFile(id, fileName, mimeType);
    const STEP = 196608;
    for (let i = 0; i < bytes.length; i += STEP) {
      const sub = bytes.subarray(i, Math.min(i + STEP, bytes.length));
      let binary = '';
      for (let j = 0; j < sub.length; j += 32768) {
        binary += String.fromCharCode.apply(
          null,
          Array.from(sub.subarray(j, Math.min(j + 32768, sub.length)))
        );
      }
      native.appendChunk(id, btoa(binary));
    }
    return await new Promise<boolean>((resolve) => {
      const previous = win.__tjShareDone;
      let settled = false;
      const finish = (ok: boolean) => {
        if (settled) return;
        settled = true;
        win.__tjShareDone = previous;
        resolve(ok);
      };
      win.__tjShareDone = (doneId, ok, msg) => {
        if (doneId === id) finish(ok);
        else if (previous) previous(doneId, ok, msg);
      };
      if (mode === 'save') native.finishSave(id);
      else native.finishShare(id, meta?.title || '', meta?.text || '');
      // ورقة المشاركة قد تبقى مفتوحة؛ عدم وصول إشارة خلال المهلة لا يعني فشلاً.
      window.setTimeout(() => finish(true), 20000);
    });
  } catch {
    try {
      native.abortFile?.(id);
    } catch {
      // ignore
    }
    return false;
  }
}

/**
 * يحوّل الملف الكامل (Blob) إلى نص Base64 دون أي قصّ أو اقتطاع.
 */
export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        reject(new Error('تعذّر تحويل الملف إلى Base64.'));
        return;
      }
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(reader.error || new Error('فشلت قراءة الملف.'));
    reader.readAsDataURL(blob);
  });
}

export interface BlobDownloadResult {
  ok: boolean;
  method?: 'bridge' | 'browser';
  error?: string;
}

export interface ShareFileMeta {
  title?: string;
  text?: string;
}

export interface ShareBlobWithFallbackOptions {
  blob: Blob;
  fileName: string;
  mimeType: string;
  title: string;
  text: string;
  fallbackToast?: string;
  onToast?: (message: string) => void;
}

export const SHARE_UNAVAILABLE_MESSAGE = 'المشاركة غير متاحة هنا';

const pendingRevokeTimers = new Set<number>();

function scheduleRevokeObjectUrl(url: string, delayMs = 60000): void {
  if (typeof window === 'undefined') return;
  const timerId = window.setTimeout(() => {
    pendingRevokeTimers.delete(timerId);
    try {
      URL.revokeObjectURL(url);
    } catch {
      // ignore
    }
  }, delayMs);
  pendingRevokeTimers.add(timerId);
}

function isAbortError(err: unknown): boolean {
  return (
    (typeof DOMException !== 'undefined' && err instanceof DOMException && err.name === 'AbortError') ||
    (err instanceof Error && err.name === 'AbortError') ||
    (typeof err === 'object' && err !== null && (err as { name?: unknown }).name === 'AbortError')
  );
}

function inferExtensionForMime(baseMime: string): string | null {
  switch (baseMime) {
    case 'video/mp4':
      return 'mp4';
    case 'video/webm':
      return 'webm';
    case 'image/png':
      return 'png';
    case 'image/jpeg':
      return 'jpg';
    case 'image/webp':
      return 'webp';
    case 'audio/mpeg':
      return 'mp3';
    case 'audio/mp4':
      return 'm4a';
    default:
      return null;
  }
}

function normalizeFileNameExtension(fileName: string, ext: string): string {
  const cleanExt = ext.replace(/^\./, '');
  if (!cleanExt) return fileName;
  if (/\.[a-z0-9]+$/i.test(fileName)) {
    return fileName.replace(/\.[a-z0-9]+$/i, `.${cleanExt}`);
  }
  return `${fileName}.${cleanExt}`;
}

function normalizeMimeAndName(
  blob: Blob,
  fileName: string,
  mimeType: string
): { fileName: string; mimeType: string } {
  const rawMime = (mimeType || blob.type || '').trim();
  const baseMime = rawMime.split(';')[0].trim().toLowerCase() || 'application/octet-stream';
  const expectedExt = inferExtensionForMime(baseMime);
  const normalizedName = expectedExt
    ? normalizeFileNameExtension(fileName, expectedExt)
    : fileName;
  return { fileName: normalizedName, mimeType: baseMime };
}

/**
 * يبني قائمة مرشّحي الملف للمشاركة بشكل متزامن تماماً:
 * 1) الملف كما هو بنوع المصدر الأصلي.
 * 2) عند وجود باراميتر codecs (مثل video/mp4;codecs=...) أو عدم تطابق الامتداد،
 *    يُضيف نسخة مُطبَّعة بلا باراميتر وامتداد مطابق لتوافق متصفحات أندرويد.
 */
function buildShareFileCandidates(blob: Blob, fileName: string, mimeType: string): File[] {
  const rawMime = (mimeType || blob.type || '').trim();
  const primaryFile = new File([blob], fileName, { type: rawMime || undefined });
  const candidates: File[] = [primaryFile];

  const baseMime = rawMime.split(';')[0].trim().toLowerCase();
  if (baseMime) {
    const expectedExt = inferExtensionForMime(baseMime);
    const normalizedName = expectedExt ? normalizeFileNameExtension(fileName, expectedExt) : fileName;
    if (baseMime !== rawMime || normalizedName !== fileName) {
      candidates.push(new File([blob], normalizedName, { type: baseMime }));
    }
  }

  return candidates;
}

function pickShareableFile(candidates: File[]): File | null {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
    return null;
  }
  if (typeof navigator.canShare !== 'function') {
    return null;
  }
  for (const candidate of candidates) {
    try {
      if (navigator.canShare({ files: [candidate] })) {
        return candidate;
      }
    } catch {
      // ignore and try next candidate
    }
  }
  return null;
}

/**
 * تنزيل Blob مباشرة عبر المتصفح إلى مجلد التنزيلات (Downloads) في الجهاز
 * دون تخزينه داخل IndexedDB أو OPFS أو Cache API ودون إنشاء نسخ وسيطة.
 */
export function downloadBlobToDevice(blob: Blob | null | undefined, fileName: string): BlobDownloadResult {
  if (!blob || blob.size === 0) {
    return { ok: false, method: 'browser', error: 'الملف غير جاهز للتنزيل حالياً.' };
  }
  if (typeof document === 'undefined' || typeof URL === 'undefined' || !URL.createObjectURL) {
    return { ok: false, method: 'browser', error: 'هذا المتصفح لا يدعم تنزيل الملفات مباشرة.' };
  }

  let objectUrl: string | null = null;
  let anchor: HTMLAnchorElement | null = null;
  try {
    objectUrl = URL.createObjectURL(blob);
    anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = fileName;
    anchor.rel = 'noopener';
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    anchor = null;
    scheduleRevokeObjectUrl(objectUrl, 150);
    return { ok: true, method: 'browser' };
  } catch {
    if (anchor) {
      try {
        anchor.remove();
      } catch {
        // ignore
      }
    }
    if (objectUrl) {
      try {
        URL.revokeObjectURL(objectUrl);
      } catch {
        // ignore
      }
    }
    return { ok: false, method: 'browser', error: 'تعذّر بدء تنزيل الملف في هذا المتصفح.' };
  }
}

/**
 * حفظ الملف في معرض الصور/التنزيلات (وظيفة زر التنزيل فقط — لا يُستدعى أبداً من زر المشاركة):
 * 1) يستدعي RoohBridge.saveToGallery(base64, fileName, mimeType) داخل غلاف APK إن وُجد.
 * 2) وإلا ينزّل الملف عبر المتصفح.
 */
export async function saveFileToGalleryOrDownload(options: {
  blob: Blob | null | undefined;
  fileName: string;
  mimeType: string;
}): Promise<BlobDownloadResult> {
  const { blob, fileName, mimeType } = options;
  if (!blob || blob.size === 0) {
    return { ok: false, error: 'الملف غير جاهز للحفظ حالياً.' };
  }

  if (getRoohNative()) {
    const normalized = normalizeMimeAndName(blob, fileName, mimeType);
    const ok = await sendFileViaRoohNative(blob, normalized.fileName, normalized.mimeType, 'save');
    return ok
      ? { ok: true, method: 'bridge' }
      : { ok: false, method: 'bridge', error: 'تعذّر حفظ الملف في معرض الصور.' };
  }

  const bridge = getRoohBridge();
  if (bridge && typeof bridge.saveToGallery === 'function') {
    try {
      const normalized = normalizeMimeAndName(blob, fileName, mimeType);
      const base64 = await blobToBase64(blob);
      const rawRes = await Promise.resolve(
        bridge.saveToGallery(base64, normalized.fileName, normalized.mimeType)
      );
      const ok =
        rawRes === true ||
        rawRes === 1 ||
        rawRes === 'ok' ||
        rawRes === 'OK' ||
        rawRes === 'success' ||
        rawRes === 'true';
      return ok
        ? { ok: true, method: 'bridge' }
        : { ok: false, method: 'bridge', error: 'تعذّر حفظ الملف في معرض الصور.' };
    } catch {
      return { ok: false, method: 'bridge', error: 'تعذّر حفظ الملف في معرض الصور.' };
    }
  }

  return downloadBlobToDevice(blob, fileName);
}

/**
 * فحص حقيقي لدعم مشاركة ملف معيّن عبر الجسر الأصلي أو Web Share API.
 */
export function canShareFileNatively(file: File): boolean {
  if (getRoohNative()) return true;
  const bridge = getRoohBridge();
  if (bridge && typeof bridge.shareFile === 'function') return true;
  const candidates = buildShareFileCandidates(file, file.name, file.type);
  return pickShareableFile(candidates) !== null;
}

/**
 * مشاركة ملف صورة/فيديو/صوت فعلي فقط (دون أي تنزيل إطلاقاً).
 */
export async function shareFileNatively(
  file: File,
  meta?: ShareFileMeta
): Promise<NativeFileShareResult> {
  if (getRoohNative()) {
    const normalized = normalizeMimeAndName(file, file.name, file.type);
    const ok = await sendFileViaRoohNative(file, normalized.fileName, normalized.mimeType, 'share', meta);
    return ok ? 'shared' : 'failed';
  }
  const bridge = getRoohBridge();
  if (bridge && typeof bridge.shareFile === 'function') {
    try {
      const normalized = normalizeMimeAndName(file, file.name, file.type);
      const base64 = await blobToBase64(file);
      bridge.shareFile(base64, normalized.fileName, normalized.mimeType);
      return 'shared';
    } catch {
      return 'failed';
    }
  }

  const candidates = buildShareFileCandidates(file, file.name, file.type);
  const selectedFile = pickShareableFile(candidates);
  if (!selectedFile) {
    return 'unsupported';
  }
  const shareData: ShareData = {
    ...(meta?.title ? { title: meta.title } : {}),
    ...(meta?.text ? { text: meta.text } : {}),
    files: [selectedFile],
  };
  try {
    await navigator.share(shareData);
    return 'shared';
  } catch (err) {
    if (isAbortError(err)) {
      return 'aborted';
    }
    return 'failed';
  }
}

/**
 * مشاركة الملف الفعلي (صورة/فيديو) فقط — ممنوع منعاً باتاً أي سقوط إلى التنزيل:
 * 1) يستدعي RoohBridge.shareFile(base64, fileName, mimeType) داخل غلاف APK إن وُجد.
 * 2) وإلا يستدعي Web Share API بالملف نفسه (navigator.canShare({ files })).
 * 3) وإلا يعيد 'unsupported' مع رسالة صادقة «المشاركة غير متاحة هنا» دون أي تنزيل.
 */
export async function shareFileOnly({
  blob,
  fileName,
  mimeType,
  title,
  text,
  onToast,
}: ShareBlobWithFallbackOptions): Promise<'shared' | 'aborted' | 'unsupported' | 'failed'> {
  if (!blob || blob.size === 0) {
    onToast?.(SHARE_UNAVAILABLE_MESSAGE);
    return 'failed';
  }

  if (getRoohNative()) {
    const normalized = normalizeMimeAndName(blob, fileName, mimeType);
    const ok = await sendFileViaRoohNative(blob, normalized.fileName, normalized.mimeType, 'share', {
      title,
      text,
    });
    if (ok) return 'shared';
    onToast?.(SHARE_UNAVAILABLE_MESSAGE);
    return 'failed';
  }

  const bridge = getRoohBridge();
  if (bridge && typeof bridge.shareFile === 'function') {
    try {
      const normalized = normalizeMimeAndName(blob, fileName, mimeType);
      const base64 = await blobToBase64(blob);
      bridge.shareFile(base64, normalized.fileName, normalized.mimeType);
      return 'shared';
    } catch {
      onToast?.(SHARE_UNAVAILABLE_MESSAGE);
      return 'failed';
    }
  }

  const candidates = buildShareFileCandidates(blob, fileName, mimeType);
  const selectedFile = pickShareableFile(candidates);

  if (selectedFile) {
    try {
      await navigator.share({
        title,
        text,
        files: [selectedFile],
      });
      return 'shared';
    } catch (err) {
      if (isAbortError(err)) {
        return 'aborted';
      }
      onToast?.(SHARE_UNAVAILABLE_MESSAGE);
      return 'failed';
    }
  }

  onToast?.(SHARE_UNAVAILABLE_MESSAGE);
  return 'unsupported';
}

/**
 * اسم التوافق السابق — يمرّر مباشرة إلى shareFileOnly بلا أي تنزيل إطلاقاً.
 */
export async function shareBlobWithFallback(
  options: ShareBlobWithFallbackOptions
): Promise<'shared' | 'aborted' | 'unsupported' | 'failed'> {
  return shareFileOnly(options);
}

export function buildSafeMediaFileName(baseName: string, ext: string): string {
  const cleanBase = baseName.replace(/[^\w\u0600-\u06FF-]+/g, '_').replace(/^_+|_+$/g, '') || 'rooh_wa_rayhan';
  const cleanExt = ext.replace(/^\./, '') || 'png';
  return `${cleanBase}.${cleanExt}`;
}

export function getVideoFileExtension(mimeType: string): 'mp4' | 'webm' {
  return mimeType.toLowerCase().includes('mp4') ? 'mp4' : 'webm';
}

/**
 * حفظ الفيديو في معرض الصور/التنزيلات (وظيفة الحفظ فقط، يمرّر إلى saveFileToGalleryOrDownload).
 */
export async function saveVideoToGallery(
  blob: Blob,
  fileName: string
): Promise<BlobDownloadResult> {
  return saveFileToGalleryOrDownload({
    blob,
    fileName,
    mimeType: blob.type || 'video/mp4',
  });
}

