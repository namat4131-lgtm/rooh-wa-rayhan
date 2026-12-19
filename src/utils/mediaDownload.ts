export type NativeFileShareResult = 'shared' | 'aborted' | 'downloaded' | 'unsupported' | 'failed';

export interface BlobDownloadResult {
  ok: boolean;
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
  fallbackToast: string;
  onToast?: (message: string) => void;
}

export const VIDEO_SHARE_FALLBACK_TOAST =
  'المشاركة المباشرة غير مدعومة في هذا المتصفح، تم تنزيل الفيديو — يمكنك مشاركته من مجلد التنزيلات';

export const IMAGE_SHARE_FALLBACK_TOAST =
  'المشاركة المباشرة غير مدعومة في هذا المتصفح، تم تنزيل الصورة — يمكنك مشاركتها من مجلد التنزيلات';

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
 * يلغي Object URL فور بدء التنزيل (تأخير دقيق جدًا لضمان فتح مجرى التنزيل في Chromium/Android WebView).
 */
export function downloadBlobToDevice(blob: Blob | null | undefined, fileName: string): BlobDownloadResult {
  if (!blob || blob.size === 0) {
    return { ok: false, error: 'الملف غير جاهز للتنزيل حالياً.' };
  }
  if (typeof document === 'undefined' || typeof URL === 'undefined' || !URL.createObjectURL) {
    return { ok: false, error: 'هذا المتصفح لا يدعم تنزيل الملفات مباشرة.' };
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
    return { ok: true };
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
    return { ok: false, error: 'تعذّر بدء تنزيل الملف في هذا المتصفح.' };
  }
}

/**
 * فحص حقيقي لدعم مشاركة ملف معيّن عبر Web Share API مع التحقق من نسخة MIME المطبّعة.
 */
export function canShareFileNatively(file: File): boolean {
  const candidates = buildShareFileCandidates(file, file.name, file.type);
  return pickShareableFile(candidates) !== null;
}

/**
 * مشاركة ملف صورة/فيديو/صوت جاهز مسبقاً (للحفاظ على تفعيل المستخدم user-activation).
 * يجرّب الملف الأصلي أولاً ثم نسخة بنوع MIME مُطبَّع بلا باراميتر codecs متزامناً قبل أي await.
 * يتجاهل AbortError بصمت تام.
 */
export async function shareFileNatively(
  file: File,
  meta?: ShareFileMeta
): Promise<NativeFileShareResult> {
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
 * الإجراء الموحّد لمشاركة بطاقة أو فيديو مسموع:
 * يبني الملف لحظة النقر متزامناً (مع بديل MIME بلا باراميتر codecs عند الحاجة)،
 * يستدعي navigator.canShare({ files }) ثم navigator.share({ title, text, files }) مباشرة قبل أي await،
 * يتجاهل AbortError بصمت، وعند عدم الدعم أو الخطأ ينزّل الملف تلقائياً ويُظهر تنبيهاً عابراً (toast).
 */
export async function shareBlobWithFallback({
  blob,
  fileName,
  mimeType,
  title,
  text,
  fallbackToast,
  onToast,
}: ShareBlobWithFallbackOptions): Promise<'shared' | 'aborted' | 'downloaded' | 'failed'> {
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
    }
  }

  const downloadName = selectedFile ? selectedFile.name : fileName;
  const dl = downloadBlobToDevice(blob, downloadName);
  if (dl.ok) {
    onToast?.(fallbackToast);
    return 'downloaded';
  }
  return 'failed';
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
 * حفظ الفيديو بحيث يظهر في الاستديو/المعرض على الهاتف:
 * المتصفح لا يستطيع الكتابة مباشرة في MediaStore، لذلك على الهاتف نفتح
 * ورقة مشاركة النظام بالملف نفسه ليختار المستخدم «حفظ في الجهاز/الصور»،
 * وعلى الحاسوب أو عند تعذر المشاركة ننزّل الملف مباشرة (MP4 يُفهرس في المعرض).
 */
export async function saveVideoToGallery(
  blob: Blob,
  fileName: string,
): Promise<BlobDownloadResult> {
  const isMobile =
    typeof navigator !== 'undefined' &&
    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  if (isMobile && typeof navigator !== 'undefined' && 'share' in navigator) {
    try {
      const file = new File([blob], fileName, {
        type: blob.type || 'video/mp4',
      });
      const nav = navigator as Navigator & {
        canShare?: (data: ShareData) => boolean;
      };
      if (!nav.canShare || nav.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'حفظ الفيديو في المعرض',
        });
        return { ok: true };
      }
    } catch (err) {
      if (isAbortError(err)) return { ok: false, error: 'aborted' };
    }
  }
  return downloadBlobToDevice(blob, fileName);
}
