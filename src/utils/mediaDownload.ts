export type NativeFileShareResult = 'shared' | 'aborted' | 'unsupported' | 'failed';

export interface BlobDownloadResult {
  ok: boolean;
  error?: string;
}

const pendingRevokeTimers = new Set<number>();

function scheduleRevokeObjectUrl(url: string, delayMs = 150): void {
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
 * فحص حقيقي لدعم مشاركة ملف معيّن عبر Web Share API.
 * يجب استدعاؤها مع { files: [file] } فقط دون خلط حقول قد ترفضها بعض إصدارات Android WebView.
 */
export function canShareFileNatively(file: File): boolean {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
    return false;
  }
  if (typeof navigator.canShare !== 'function') {
    return true;
  }
  try {
    return navigator.canShare({ files: [file] });
  } catch {
    return false;
  }
}

/**
 * مشاركة ملف صورة/فيديو/صوت جاهز مسبقاً (للحفاظ على تفعيل المستخدم user-activation).
 * يُستدعى navigator.share({ files: [file] }) بشكل مباشر دون await قبل النداء.
 * يتجاهل AbortError بصمت تام ولا يعرض أي رسالة خطأ عند إلغاء المستخدم.
 */
export async function shareFileNatively(file: File): Promise<NativeFileShareResult> {
  if (!canShareFileNatively(file)) {
    return 'unsupported';
  }
  try {
    await navigator.share({ files: [file] });
    return 'shared';
  } catch (err) {
    if (
      (typeof DOMException !== 'undefined' && err instanceof DOMException && err.name === 'AbortError') ||
      (err instanceof Error && err.name === 'AbortError')
    ) {
      return 'aborted';
    }
    return 'failed';
  }
}

export function buildSafeMediaFileName(baseName: string, ext: string): string {
  const cleanBase = baseName.replace(/[^\w\u0600-\u06FF-]+/g, '_').replace(/^_+|_+$/g, '') || 'rooh_wa_rayhan';
  const cleanExt = ext.replace(/^\./, '') || 'png';
  return `${cleanBase}.${cleanExt}`;
}

export function getVideoFileExtension(mimeType: string): 'mp4' | 'webm' {
  return mimeType.toLowerCase().includes('mp4') ? 'mp4' : 'webm';
}
