import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { X, Share2, FileText, Download, Loader2, Check, Palette } from 'lucide-react';
import { backStack } from '../utils/backStack';
import {
  ShareCardPayload,
  ShareCardThemeId,
  SHARE_CARD_THEMES,
  OPEN_SHARE_CARD_EVENT,
  formatSharePlainText,
  renderShareCardBlob,
} from '../utils/shareCardGenerator';
import {
  buildSafeMediaFileName,
  downloadBlobToDevice,
  shareFileNatively,
} from '../utils/mediaDownload';

const CARD_THEME_STORAGE_KEY = 'rwr_share_card_theme_v1';

function readSavedTheme(): ShareCardThemeId {
  try {
    const saved = localStorage.getItem(CARD_THEME_STORAGE_KEY) as ShareCardThemeId | null;
    if (saved && SHARE_CARD_THEMES.some((t) => t.id === saved)) return saved;
  } catch {
    // ignore
  }
  return 'emerald_gold';
}

export const ShareCardModal: React.FC = () => {
  const [payload, setPayload] = useState<ShareCardPayload | null>(null);
  const [selectedTheme, setSelectedTheme] = useState<ShareCardThemeId>(() => readSavedTheme());
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [cardBlob, setCardBlob] = useState<Blob | null>(null);
  const [cardFile, setCardFile] = useState<File | null>(null);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const closeModal = useCallback(() => {
    setPayload(null);
    setCardBlob(null);
    setCardFile(null);
    setFeedback(null);
  }, []);

  // الاستماع لطلبات المشاركة من جميع أقسام التطبيق
  useEffect(() => {
    const handleOpen = (e: Event) => {
      const customEvent = e as CustomEvent<ShareCardPayload>;
      if (customEvent.detail) {
        setFeedback(null);
        setPayload(customEvent.detail);
        if (customEvent.detail.themeId) {
          setSelectedTheme(customEvent.detail.themeId);
        } else {
          setSelectedTheme(readSavedTheme());
        }
      }
    };
    window.addEventListener(OPEN_SHARE_CARD_EVENT, handleOpen);
    return () => window.removeEventListener(OPEN_SHARE_CARD_EVENT, handleOpen);
  }, []);

  // تسجيل في مكدّس الرجوع المركزي طالما نافذة المشاركة مفتوحة
  useEffect(() => {
    if (!payload) return;
    return backStack.register(() => {
      closeModal();
      return true;
    });
  }, [payload, closeModal]);

  // إغلاق بزر Escape
  useEffect(() => {
    if (!payload) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeModal();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [payload, closeModal]);

  const effectivePayload = useMemo<ShareCardPayload | null>(() => {
    if (!payload) return null;
    return {
      ...payload,
      themeId: selectedTheme,
      includeAttribution: payload.includeAttribution !== false,
    };
  }, [payload, selectedTheme]);

  // توليد معاينة البطاقة المصممة وتجهيز File مسبقاً فور الفتح أو تغيير السمة للحفاظ على تفعيل المستخدم
  useEffect(() => {
    if (!effectivePayload) {
      setCardBlob(null);
      setCardFile(null);
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      return;
    }

    let cancelled = false;
    setIsGenerating(true);

    renderShareCardBlob(effectivePayload)
      .then((blob) => {
        if (cancelled) return;
        setCardBlob(blob);
        if (blob) {
          const safeFileName = buildSafeMediaFileName(
            effectivePayload.fileName || 'rooh-wa-rayhan-card',
            'png'
          );
          setCardFile(new File([blob], safeFileName, { type: 'image/png' }));
          const url = URL.createObjectURL(blob);
          setPreviewUrl((prev) => {
            if (prev) URL.revokeObjectURL(prev);
            return url;
          });
        } else {
          setCardFile(null);
        }
      })
      .finally(() => {
        if (!cancelled) setIsGenerating(false);
      });

    return () => {
      cancelled = true;
    };
  }, [effectivePayload]);

  const showStatus = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => {
      setFeedback((curr) => (curr === msg ? null : curr));
    }, 3200);
  };

  const triggerDownload = (blob: Blob, baseName: string) => {
    const fileName = buildSafeMediaFileName(baseName, 'png');
    const res = downloadBlobToDevice(blob, fileName);
    if (!res.ok) {
      showStatus(res.error || 'تعذّر حفظ البطاقة.');
    }
    return res.ok;
  };

  if (!effectivePayload) return null;

  const safeBaseName = (effectivePayload.fileName || 'rooh-wa-rayhan-card').replace(/[^\w\u0600-\u06FF-]+/g, '_');

  const handleSelectTheme = (id: ShareCardThemeId) => {
    setSelectedTheme(id);
    try {
      localStorage.setItem(CARD_THEME_STORAGE_KEY, id);
    } catch {
      // ignore
    }
  };

  const handleShareAsImage = async () => {
    let fileToShare = cardFile;
    if (!fileToShare) {
      const rendered = await renderShareCardBlob(effectivePayload);
      if (!rendered) {
        showStatus('تعذّر تجهيز صورة البطاقة.');
        return;
      }
      const fileName = buildSafeMediaFileName(safeBaseName, 'png');
      fileToShare = new File([rendered], fileName, { type: 'image/png' });
      setCardBlob(rendered);
      setCardFile(fileToShare);
    }

    const shareRes = await shareFileNatively(fileToShare);
    if (shareRes === 'shared' || shareRes === 'aborted') {
      return;
    }

    if (shareRes === 'unsupported') {
      showStatus('مشاركة الصور مباشرة غير مدعومة في هذا المتصفح — اضغط «حفظ الصورة» لتنزيلها ومشاركتها.');
    } else {
      showStatus('تعذّر فتح قائمة المشاركة حالياً — اضغط «حفظ الصورة» لتنزيلها ومشاركتها.');
    }
  };

  const handleShareAsText = async () => {
    const text = formatSharePlainText(effectivePayload);

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: effectivePayload.title || effectivePayload.categoryLabel || 'تطبيق روح وريحان',
          text,
        });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
      }
    }

    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(text);
        showStatus('تم نسخ النص للمشاركة.');
        return;
      } catch {
        // fallback below
      }
    }

    showStatus('تعذّرت المشاركة المباشرة في هذا المتصفح.');
  };

  const handleDownloadOnly = async () => {
    const blob = cardBlob || (await renderShareCardBlob(effectivePayload));
    if (!blob) return;
    if (triggerDownload(blob, safeBaseName)) {
      showStatus('تم إرسال البطاقة إلى مجلد التنزيلات (Downloads).');
    }
  };

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-card-modal-title"
      data-testid="share-card-modal"
      className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50 backdrop-blur-[2px] animate-fade-in"
      onClick={closeModal}
    >
      <div
        className="w-full sm:max-w-md max-h-[92vh] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] border p-4 sm:p-5 space-y-4 shadow-2xl"
        style={{
          backgroundColor: 'var(--theme-surface)',
          borderColor: 'var(--theme-border)',
          color: 'var(--theme-text)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* مقبض ناعم على الجوال */}
        <div
          className="w-10 h-1.5 rounded-full mx-auto sm:hidden opacity-35"
          style={{ backgroundColor: 'var(--theme-text-muted)' }}
          aria-hidden="true"
        />

        {/* رأس النافذة */}
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2
              id="share-card-modal-title"
              className="font-surah-title font-bold text-xl leading-snug"
              style={{ color: 'var(--theme-text-heading)' }}
            >
              مشاركة {effectivePayload.categoryLabel}
            </h2>
            <p className="text-[11.5px]" style={{ color: 'var(--theme-text-muted)' }}>
              شاركها كبطاقة مصممة أو كنص عبر تطبيقات هاتفك
            </p>
          </div>

          <button
            type="button"
            onClick={closeModal}
            aria-label="إغلاق نافذة المشاركة"
            className="w-10 h-10 rounded-2xl border flex items-center justify-center cursor-pointer rwr-focus shrink-0"
            style={{
              backgroundColor: 'var(--theme-surface-alt)',
              borderColor: 'var(--theme-border)',
              color: 'var(--theme-text-muted)',
            }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* سمات البطاقة الهادئة */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11.5px]">
            <span
              className="font-bold inline-flex items-center gap-1.5"
              style={{ color: 'var(--theme-text-heading)' }}
            >
              <Palette className="w-3.5 h-3.5" style={{ color: 'var(--theme-primary)' }} />
              <span>سمات البطاقة</span>
            </span>
            <span style={{ color: 'var(--theme-text-muted)' }}>
              {SHARE_CARD_THEMES.find((t) => t.id === selectedTheme)?.label}
            </span>
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {SHARE_CARD_THEMES.map((t) => {
              const active = selectedTheme === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleSelectTheme(t.id)}
                  className="rounded-xl border p-1.5 flex flex-col items-center gap-1 cursor-pointer rwr-focus"
                  style={{
                    backgroundColor: active
                      ? 'var(--theme-primary-soft)'
                      : 'var(--theme-surface-alt)',
                    borderColor: active ? 'var(--theme-primary)' : 'var(--theme-border)',
                  }}
                >
                  <span
                    className="w-6 h-6 rounded-full border flex items-center justify-center shrink-0"
                    style={{
                      background: `linear-gradient(135deg, ${t.swatchPrimary} 55%, ${t.swatchAccent} 55%)`,
                      borderColor: active ? 'var(--theme-primary)' : 'rgba(0,0,0,0.12)',
                    }}
                  >
                    {active && <Check className="w-3 h-3 text-white" />}
                  </span>
                  <span
                    className="text-[9.5px] font-bold leading-tight text-center line-clamp-1"
                    style={{ color: 'var(--theme-text-heading)' }}
                  >
                    {t.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* معاينة البطاقة المصممة */}
        <div
          className="rounded-2xl border overflow-hidden flex items-center justify-center min-h-[220px] max-h-[42vh]"
          style={{
            backgroundColor: 'var(--theme-surface-alt)',
            borderColor: 'var(--theme-border)',
          }}
        >
          {isGenerating || !previewUrl ? (
            <div className="py-12 flex flex-col items-center gap-2.5 text-xs font-semibold" style={{ color: 'var(--theme-text-muted)' }}>
              <Loader2 className="w-6 h-6 animate-spin" style={{ color: 'var(--theme-primary)' }} />
              <span>جاري تصميم بطاقة المشاركة...</span>
            </div>
          ) : (
            <img
              src={previewUrl}
              alt={`بطاقة مشاركة ${effectivePayload.categoryLabel}`}
              className="w-full h-auto max-h-[42vh] object-contain"
            />
          )}
        </div>

        {feedback && (
          <div
            className="rounded-xl border px-3 py-2 text-xs font-bold flex items-center justify-center gap-1.5"
            style={{
              backgroundColor: 'var(--theme-primary-soft)',
              borderColor: 'var(--theme-primary)',
              color: 'var(--theme-primary)',
            }}
          >
            <Check className="w-4 h-4 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}

        {/* أزرار المشاركة */}
        <div className="space-y-2.5">
          <button
            type="button"
            data-testid="share-as-image-btn"
            disabled={isGenerating}
            onClick={() => void handleShareAsImage()}
            className="w-full min-h-[48px] px-4 rounded-2xl text-sm font-extrabold flex items-center justify-center gap-2 transition-transform active:scale-[0.99] cursor-pointer rwr-focus disabled:opacity-50"
            style={{
              backgroundColor: 'var(--theme-primary)',
              color: '#FFFFFF',
            }}
          >
            <Share2 className="w-4 h-4 shrink-0" />
            <span>مشاركة كبطاقة مصممة</span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              data-testid="share-as-text-btn"
              onClick={() => void handleShareAsText()}
              className="min-h-[46px] px-3 rounded-2xl border text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors active:scale-[0.98] cursor-pointer rwr-focus"
              style={{
                backgroundColor: 'var(--theme-surface-alt)',
                borderColor: 'var(--theme-border)',
                color: 'var(--theme-text-heading)',
              }}
            >
              <FileText className="w-4 h-4 shrink-0" style={{ color: 'var(--theme-primary)' }} />
              <span>مشاركة كنص</span>
            </button>

            <button
              type="button"
              data-testid="download-share-card-btn"
              disabled={isGenerating}
              onClick={() => void handleDownloadOnly()}
              className="min-h-[46px] px-3 rounded-2xl border text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors active:scale-[0.98] cursor-pointer rwr-focus disabled:opacity-50"
              style={{
                backgroundColor: 'var(--theme-surface-alt)',
                borderColor: 'var(--theme-border)',
                color: 'var(--theme-text-heading)',
              }}
            >
              <Download className="w-4 h-4 shrink-0" style={{ color: 'var(--theme-accent-strong)' }} />
              <span>حفظ الصورة</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
