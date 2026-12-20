import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronLeft,
  Clapperboard,
  Copy,
  Download,
  Image as ImageIcon,
  Loader2,
  Palette,
  RotateCcw,
  Search,
  Share2,
  Trash2,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import { SURAHS_LIST } from '../data/quranData';
import { RECITERS_LIST } from '../data/recitersData';
import { Reciter } from '../types';
import { searchQuran, SearchResult } from '../utils/arabicSearch';
import { getSurahAyahsLocal } from '../utils/pageAyahs';
import {
  ShamarliAyahLoadResult,
  buildDeterministicWaveform,
  formatAudioClock,
  loadShamarliAyahGlyphs,
} from '../utils/shamarliFontService';
import {
  OFFICIAL_ROOH_LOGO_PREVIEW_URL,
  OFFICIAL_ROOH_LOGO_URL,
  SHAMARLI_VIDEO_THEMES,
  ShamarliVideoThemeId,
  getSavedShamarliVideoTheme,
  getSavedStudioCustomBg,
  getShamarliVideoThemeSpec,
  renderShamarliCardBlob,
  saveShamarliVideoTheme,
  saveStudioCustomBg,
} from '../utils/shamarliShareCard';
import {
  AyahVideoProgress,
  EXPORT_QUALITY_OPTIONS,
  ExportQualityId,
  GeneratedAyahVideo,
  estimateExportSizeLabel,
  generateShamarliRangeVideo,
  getSavedExportQuality,
  probeAyahRangeAudioInfo,
  saveExportQuality,
} from '../utils/ayahVideoGenerator';
import {
  KING_FAHD_TRANSLATIONS,
  KingFahdTranslationLangId,
  deleteKingFahdTranslationPack,
  downloadKingFahdTranslationPack,
  formatBytesAr,
  getDownloadedTranslationInfo,
  getSavedStudioTranslationLang,
  getTranslatedAyahOffline,
  getTranslationSpec,
  saveStudioTranslationLang,
} from '../services/kingFahdTranslations';
import {
  buildSafeMediaFileName,
  downloadBlobToDevice,
  shareBlobWithFallback,
} from '../utils/mediaDownload';
import { formatAyahWithMarker } from '../utils/shareCardGenerator';

interface DesignStudioViewProps {
  onBack: () => void;
}

const DEFAULT_SURAH = 2; // البقرة
const DEFAULT_START_AYAH = 153;
const DEFAULT_END_AYAH = 153;
const MAX_CUSTOM_BG_BYTES = 1_500_000; // compress to <= 1.5MB data URL for local persistence

function toArabicDigits(value: number | string): string {
  const map = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(value).replace(/\d/g, (d) => map[Number(d)] ?? d);
}

function getGlobalOffsetBeforeSurah(surahNumber: number): number {
  let sum = 0;
  for (const s of SURAHS_LIST) {
    if (s.number >= surahNumber) break;
    sum += s.numberOfAyahs;
  }
  return sum;
}

function loadSavedReciter(): Reciter {
  try {
    const savedId = localStorage.getItem('rwr_selected_reciter_id');
    if (savedId) {
      const found = RECITERS_LIST.find((r) => r.id === savedId);
      if (found) return found;
    }
  } catch {
    // ignore
  }
  return (
    RECITERS_LIST.find((r) => r.everyAyahFolder?.includes('Alafasy')) ||
    RECITERS_LIST[0]
  );
}

/**
 * تصغير صورة الخلفية المخصصة لتُحفظ بأمان في الذاكرة المحلية وتعمل بسرعة على الهواتف الضعيفة.
 */
function compressImageFileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const maxW = 900;
        const maxH = 1600;
        const scale = Math.min(1, maxW / img.naturalWidth, maxH / img.naturalHeight);
        const w = Math.max(1, Math.round(img.naturalWidth * scale));
        const h = Math.max(1, Math.round(img.naturalHeight * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('تعذّر قراءة الصورة'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        canvas.width = 0;
        canvas.height = 0;
        resolve(dataUrl);
      } catch (e) {
        reject(e);
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('تعذّر تحميل ملف الصورة المحدد'));
    };
    img.src = objectUrl;
  });
}

const ShamarliCropStripCanvas: React.FC<{
  stripCanvas: HTMLCanvasElement;
  dimmed: boolean;
}> = ({ stripCanvas, dimmed }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const target = ref.current;
    if (!target) return;
    target.width = stripCanvas.width;
    target.height = stripCanvas.height;
    const ctx = target.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, target.width, target.height);
      ctx.drawImage(stripCanvas, 0, 0);
    }
  }, [stripCanvas]);

  return (
    <canvas
      ref={ref}
      className={`max-w-full h-auto block mx-auto transition-opacity duration-200 ${
        dimmed ? 'opacity-35' : 'opacity-100'
      }`}
    />
  );
};

interface ShamarliPreviewToken {
  key: string;
  glyph: string;
  fontFamily: string;
  ayahNumber: number;
}

function getInitialPreviewFontPx(totalGlyphs: number, hasTranslationSlot: boolean): number {
  const maxBase = hasTranslationSlot ? 24 : 28;
  if (totalGlyphs <= 6) return maxBase;
  if (totalGlyphs <= 14) return Math.min(maxBase, 24);
  if (totalGlyphs <= 28) return Math.min(maxBase, 20);
  if (totalGlyphs <= 55) return 17;
  if (totalGlyphs <= 95) return 14;
  return 11.5;
}

/**
 * عارض معاينة آمن لرموز خط الشمرلي:
 * يعرض كل رمز كلمة مستقلاً داخل حاوية RTL مرنة تلتف تلقائياً على أسطر متعددة،
 * ثم يضبط حجم الخط تلقائياً بناءً على العرض والارتفاع الفعليين للحاوية لضمان عدم الفيض أو القصّ أبداً.
 */
const ShamarliPreviewGlyphs: React.FC<{
  glyphResults: ShamarliAyahLoadResult[];
  startAyah: number;
  hasTranslationSlot: boolean;
  activeAyahNumber?: number | null;
}> = ({ glyphResults, startAyah, hasTranslationSlot, activeAyahNumber = null }) => {
  const boxRef = useRef<HTMLDivElement | null>(null);

  const tokens = useMemo<ShamarliPreviewToken[]>(() => {
    const out: ShamarliPreviewToken[] = [];
    glyphResults.forEach((res, rIdx) => {
      if (res.status !== 'ready') return;
      const ayahNum = startAyah + rIdx;
      res.segments.forEach((seg, sIdx) => {
        seg.glyphs.forEach((glyph, gIdx) => {
          out.push({
            key: `${rIdx}-${sIdx}-${gIdx}`,
            glyph,
            fontFamily: seg.fontFamily,
            ayahNumber: ayahNum,
          });
        });
      });
    });
    return out;
  }, [glyphResults, startAyah]);

  const maxAllowedH = hasTranslationSlot ? 190 : 250;
  const [fontPx, setFontPx] = useState<number>(() =>
    getInitialPreviewFontPx(tokens.length, hasTranslationSlot)
  );
  const [fitGeneration, setFitGeneration] = useState(0);

  // إعادة التهيئة عند تغيّر الآيات المختارة أو وجود شريط الترجمة
  useEffect(() => {
    setFontPx(getInitialPreviewFontPx(tokens.length, hasTranslationSlot));
    setFitGeneration((g) => g + 1);
  }, [tokens, hasTranslationSlot]);

  // إعادة القياس بعد اكتمال تحميل الخطوط وعند تغيّر عرض الحاوية
  useEffect(() => {
    let cancelled = false;
    if (typeof document !== 'undefined' && document.fonts) {
      void document.fonts.ready.then(() => {
        if (!cancelled) setFitGeneration((g) => g + 1);
      });
    }
    const el = boxRef.current;
    if (!el || typeof ResizeObserver === 'undefined') {
      return () => {
        cancelled = true;
      };
    }
    const ro = new ResizeObserver(() => {
      if (!cancelled) setFitGeneration((g) => g + 1);
    });
    ro.observe(el);
    return () => {
      cancelled = true;
      ro.disconnect();
    };
  }, []);

  // تصغير حجم الخط تدريجياً حتى تلتف الآية بالكامل داخل الإطار عرضاً وارتفاعاً بلا أي قصّ أو فيض
  useEffect(() => {
    const el = boxRef.current;
    if (!el || tokens.length === 0) return;

    const rafId = window.requestAnimationFrame(() => {
      const boxRect = el.getBoundingClientRect();
      if (boxRect.width <= 0) return;
      const children = Array.from(el.children) as HTMLElement[];
      const hasOverflowX =
        el.scrollWidth > el.clientWidth + 1 ||
        children.some(
          (ch) => ch.getBoundingClientRect().right > boxRect.right + 1 || ch.getBoundingClientRect().left < boxRect.left - 1
        );
      const hasOverflowY = el.scrollHeight > maxAllowedH + 2;

      if ((hasOverflowX || hasOverflowY) && fontPx > 8) {
        const nextPx = Math.max(8, Number((fontPx - (fontPx > 16 ? 1.5 : 0.8)).toFixed(1)));
        if (nextPx < fontPx) {
          setFontPx(nextPx);
        }
      }
    });

    return () => window.cancelAnimationFrame(rafId);
  }, [fontPx, fitGeneration, tokens, maxAllowedH]);

  const hasSyncHighlight = typeof activeAyahNumber === 'number' && activeAyahNumber > 0;
  const gapX = Math.max(1.5, Math.round(fontPx * 0.1 * 10) / 10);
  const gapY = Math.max(2.5, Math.round(fontPx * 0.28 * 10) / 10);

  return (
    <div
      ref={boxRef}
      dir="rtl"
      className="w-full max-w-full min-w-0 flex flex-wrap items-center justify-center content-center overflow-hidden px-1 py-1"
      style={{
        columnGap: `${gapX}px`,
        rowGap: `${gapY}px`,
        maxHeight: `${maxAllowedH}px`,
      }}
    >
      {tokens.map((tok) => {
        const isActive = !hasSyncHighlight || tok.ayahNumber === activeAyahNumber;
        return (
          <span
            key={tok.key}
            data-ayah-num={tok.ayahNumber}
            className="inline-block max-w-full leading-[1.35] transition-opacity duration-200 select-none"
            style={{
              fontFamily: `"${tok.fontFamily}"`,
              fontSize: `${fontPx}px`,
              color: hasSyncHighlight ? (isActive ? '#FFFFFF' : 'rgba(247, 238, 219, 0.36)') : '#FFF7E4',
              opacity: isActive ? 1 : 0.4,
            }}
          >
            {tok.glyph}
          </span>
        );
      })}
    </div>
  );
};

export const DesignStudioView: React.FC<DesignStudioViewProps> = ({ onBack }) => {
  const [surahNumber, setSurahNumber] = useState<number>(DEFAULT_SURAH);
  const [startAyah, setStartAyah] = useState<number>(DEFAULT_START_AYAH);
  const [endAyah, setEndAyah] = useState<number>(DEFAULT_END_AYAH);

  // البحث عن آية
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [showSearchDropdown, setShowSearchDropdown] = useState<boolean>(false);
  const searchWrapRef = useRef<HTMLDivElement | null>(null);

  // السمة والخلفية المخصصة
  const [themeId, setThemeId] = useState<ShamarliVideoThemeId>(() =>
    getSavedShamarliVideoTheme()
  );
  const [isThemesOpen, setIsThemesOpen] = useState<boolean>(false);
  const [customBgDataUrl, setCustomBgDataUrl] = useState<string | null>(() =>
    getSavedStudioCustomBg()
  );
  const [exportQuality, setExportQuality] = useState<ExportQualityId>(() =>
    getSavedExportQuality()
  );

  // لغة الترجمة المختارة (حزم مرخّصة مستقلة تُنزَّل عند الطلب فقط)
  const [translationLang, setTranslationLang] = useState<KingFahdTranslationLangId>(() =>
    getSavedStudioTranslationLang()
  );
  const [langPackState, setLangPackState] = useState<{
    downloaded: boolean;
    sizeBytes: number;
    downloading: boolean;
    progress: number;
    message: string | null;
  }>({
    downloaded: false,
    sizeBytes: 0,
    downloading: false,
    progress: 0,
    message: null,
  });
  const [translationText, setTranslationText] = useState<string | null>(null);

  // القارئ (يحفظ نفس اختيار المستخدم العام)
  const [selectedReciter, setSelectedReciter] = useState<Reciter>(() => loadSavedReciter());

  // نصوص وخط الشمرلي للمعاينة الفورية
  const [glyphResults, setGlyphResults] = useState<ShamarliAyahLoadResult[]>([]);
  const [isLoadingGlyphs, setIsLoadingGlyphs] = useState<boolean>(true);
  const [localAyahTexts, setLocalAyahTexts] = useState<Map<number, string>>(new Map());
  const [audioDuration, setAudioDuration] = useState<number>(0);
  const [resolvedReciterName, setResolvedReciterName] = useState<string>(() =>
    loadSavedReciter().name
  );

  // توليد الفيديو / المشاركة / النسخ
  const [videoStep, setVideoStep] = useState<'idle' | 'generating' | 'done' | 'error'>('idle');
  const [videoProgress, setVideoProgress] = useState<AyahVideoProgress | null>(null);
  const [videoError, setVideoError] = useState<string | null>(null);
  const [generatedVideo, setGeneratedVideo] = useState<GeneratedAyahVideo | null>(null);
  const [generatedVideoUrl, setGeneratedVideoUrl] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const [isExportingImage, setIsExportingImage] = useState<boolean>(false);
  const [actionNotice, setActionNotice] = useState<{
    kind: 'ok' | 'err';
    text: string;
  } | null>(null);

  const surahMeta = useMemo(
    () => SURAHS_LIST.find((s) => s.number === surahNumber) || SURAHS_LIST[0],
    [surahNumber]
  );

  const ayahNumbers = useMemo(() => {
    const safeStart = Math.max(1, Math.min(surahMeta.numberOfAyahs, startAyah));
    const safeEnd = Math.max(safeStart, Math.min(surahMeta.numberOfAyahs, endAyah));
    return Array.from({ length: safeEnd - safeStart + 1 }, (_, i) => safeStart + i);
  }, [surahMeta.numberOfAyahs, startAyah, endAyah]);

  const theme = useMemo(() => getShamarliVideoThemeSpec(themeId), [themeId]);
  const selectedLangSpec = useMemo(
    () => getTranslationSpec(translationLang),
    [translationLang]
  );

  const waveform = useMemo(
    () =>
      buildDeterministicWaveform(
        `${surahNumber}:${ayahNumbers[0]}-${ayahNumbers[ayahNumbers.length - 1]}`,
        42
      ),
    [surahNumber, ayahNumbers]
  );

  const showNotice = useCallback((kind: 'ok' | 'err', text: string) => {
    setActionNotice({ kind, text });
    window.setTimeout(() => {
      setActionNotice((prev) => (prev?.text === text ? null : prev));
    }, 3400);
  }, []);

  const clearGeneratedVideo = useCallback(() => {
    setGeneratedVideoUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setGeneratedVideo(null);
  }, []);

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      setGeneratedVideoUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
    };
  }, []);

  // إغلاق منسدل البحث عند النقر خارجه
  useEffect(() => {
    if (!showSearchDropdown) return;
    const onDown = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setShowSearchDropdown(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [showSearchDropdown]);

  // البحث الفوري في القرآن الكريم
  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }
    let cancelled = false;
    setIsSearching(true);
    const t = window.setTimeout(() => {
      void searchQuran(q, 18)
        .then((res) => {
          if (cancelled) return;
          setSearchResults(res);
          setIsSearching(false);
          setShowSearchDropdown(true);
        })
        .catch(() => {
          if (!cancelled) {
            setSearchResults([]);
            setIsSearching(false);
          }
        });
    }, 180);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [searchQuery]);

  // تحميل نصوص السورة محلياً للنسخ والمشاركة النصية
  useEffect(() => {
    let cancelled = false;
    void getSurahAyahsLocal(surahNumber).then((items) => {
      if (cancelled) return;
      const map = new Map<number, string>();
      for (const it of items) {
        map.set(it.ayahNumber, it.text);
      }
      setLocalAyahTexts(map);
    });
    return () => {
      cancelled = true;
    };
  }, [surahNumber]);

  // تحميل رسم خط/قصاصات الشمرلي فوراً عند تغيير الآية
  useEffect(() => {
    let cancelled = false;
    setIsLoadingGlyphs(true);
    setGlyphResults([]);
    void Promise.all(ayahNumbers.map((n) => loadShamarliAyahGlyphs(surahNumber, n))).then(
      (results) => {
        if (cancelled) return;
        setGlyphResults(results);
        setIsLoadingGlyphs(false);
      }
    );
    return () => {
      cancelled = true;
    };
  }, [surahNumber, ayahNumbers]);

  // قياس المدة الصوتية الفعلية لمدى الآيات
  useEffect(() => {
    let cancelled = false;
    const ctrl = new AbortController();
    setAudioDuration(0);
    setResolvedReciterName(selectedReciter.name);
    void probeAyahRangeAudioInfo({
      surahNumber,
      startAyah: ayahNumbers[0],
      endAyah: ayahNumbers[ayahNumbers.length - 1],
      globalStartOffset: getGlobalOffsetBeforeSurah(surahNumber),
      reciter: selectedReciter,
      signal: ctrl.signal,
    }).then((info) => {
      if (cancelled) return;
      setAudioDuration(info.duration);
      setResolvedReciterName(info.resolvedReciterName || selectedReciter.name);
    });
    return () => {
      cancelled = true;
      ctrl.abort();
    };
  }, [surahNumber, ayahNumbers, selectedReciter]);

  // التحقق من حالة حزمة الترجمة المختارة (لا تنزيل تلقائي أبداً)
  useEffect(() => {
    let cancelled = false;
    setTranslationText(null);
    if (translationLang === 'none') {
      setLangPackState({
        downloaded: false,
        sizeBytes: 0,
        downloading: false,
        progress: 0,
        message: null,
      });
      return;
    }
    const spec = getTranslationSpec(translationLang);
    if (!spec) return;
    if (!spec.available) {
      setLangPackState({
        downloaded: false,
        sizeBytes: 0,
        downloading: false,
        progress: 0,
        message: spec.statusMessageAr,
      });
      return;
    }
    void getDownloadedTranslationInfo(translationLang).then(async (info) => {
      if (cancelled) return;
      setLangPackState({
        downloaded: info.downloaded,
        sizeBytes: info.sizeBytes,
        downloading: false,
        progress: 0,
        message: null,
      });
      if (info.downloaded) {
        const texts = await Promise.all(
          ayahNumbers.map((n) => getTranslatedAyahOffline(translationLang, surahNumber, n))
        );
        if (cancelled) return;
        const merged = texts
          .map((t, idx) => {
            const clean = t?.trim();
            if (!clean) return '';
            return ayahNumbers.length > 1 ? `(${ayahNumbers[idx]}) ${clean}` : clean;
          })
          .filter(Boolean)
          .join(' ');
        setTranslationText(merged || null);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [translationLang, surahNumber, ayahNumbers]);

  const handleSurahChange = (nextSurah: number) => {
    const meta = SURAHS_LIST.find((s) => s.number === nextSurah) || SURAHS_LIST[0];
    setSurahNumber(meta.number);
    setStartAyah(1);
    setEndAyah(1);
    clearGeneratedVideo();
    setVideoStep('idle');
  };

  const handleStartAyahChange = (val: number) => {
    const safe = Math.max(1, Math.min(surahMeta.numberOfAyahs, val));
    setStartAyah(safe);
    if (endAyah < safe) setEndAyah(safe);
    clearGeneratedVideo();
    setVideoStep('idle');
  };

  const handleEndAyahChange = (val: number) => {
    const safe = Math.max(startAyah, Math.min(surahMeta.numberOfAyahs, val));
    setEndAyah(safe);
    clearGeneratedVideo();
    setVideoStep('idle');
  };

  const handlePickSearchResult = (res: SearchResult) => {
    setSurahNumber(res.surahNumber);
    setStartAyah(res.ayahNumber);
    setEndAyah(res.ayahNumber);
    setShowSearchDropdown(false);
    setSearchQuery('');
    clearGeneratedVideo();
    setVideoStep('idle');
  };

  const handleSelectTheme = (nextTheme: ShamarliVideoThemeId) => {
    setThemeId(nextTheme);
    saveShamarliVideoTheme(nextTheme);
    // الرجوع إلى خلفية لونية واضحة من السمات إذا كانت هناك صورة خلفية مخصصة
    if (customBgDataUrl) {
      setCustomBgDataUrl(null);
      saveStudioCustomBg(null);
    }
  };

  const handlePickBgFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    const isImageMime = file.type ? file.type.startsWith('image/') : false;
    const isImageExt = /\.(png|jpe?g|webp|gif|bmp|heic|heif)$/i.test(file.name || '');
    if (!isImageMime && !isImageExt) {
      input.value = '';
      showNotice('err', 'يرجى اختيار ملف صورة صالح.');
      return;
    }
    try {
      const dataUrl = await compressImageFileToDataUrl(file);
      if (dataUrl.length > MAX_CUSTOM_BG_BYTES * 1.4) {
        showNotice('err', 'حجم الصورة كبير جداً. اختر صورة أصغر.');
        return;
      }
      setCustomBgDataUrl(dataUrl);
      const saved = saveStudioCustomBg(dataUrl);
      clearGeneratedVideo();
      setVideoStep('idle');
      showNotice(
        'ok',
        saved
          ? 'تم تطبيق صورة الخلفية وحفظها محلياً.'
          : 'تم تطبيق صورة الخلفية لهذه الجلسة (مساحة التخزين ممتلئة).'
      );
    } catch {
      showNotice('err', 'تعذّر قراءة صورة الخلفية المختارة.');
    } finally {
      input.value = '';
    }
  };

  const handleRemoveBgFile = () => {
    setCustomBgDataUrl(null);
    saveStudioCustomBg(null);
    clearGeneratedVideo();
    setVideoStep('idle');
    showNotice('ok', 'تمت إزالة صورة الخلفية المخصصة.');
  };

  const handleSelectExportQuality = (next: ExportQualityId) => {
    setExportQuality(next);
    saveExportQuality(next);
    clearGeneratedVideo();
    setVideoStep('idle');
  };

  const handleSelectReciter = (reciterId: string) => {
    const found = RECITERS_LIST.find((r) => r.id === reciterId);
    if (!found) return;
    setSelectedReciter(found);
    setResolvedReciterName(found.name);
    clearGeneratedVideo();
    setVideoStep('idle');
    try {
      localStorage.setItem('rwr_selected_reciter_id', found.id);
    } catch {
      // ignore
    }
  };

  const handleSelectTranslationLang = (next: KingFahdTranslationLangId) => {
    setTranslationLang(next);
    saveStudioTranslationLang(next);
  };

  const handleDownloadLangPack = async () => {
    if (translationLang === 'none') return;
    setLangPackState((prev) => ({ ...prev, downloading: true, progress: 5, message: null }));
    const res = await downloadKingFahdTranslationPack(translationLang, {
      onProgress: (pct) => setLangPackState((prev) => ({ ...prev, progress: pct })),
    });
    if (res.ok) {
      setLangPackState({
        downloaded: true,
        sizeBytes: res.sizeBytes,
        downloading: false,
        progress: 100,
        message: 'تم تنزيل الترجمة وحفظها للعمل بدون إنترنت.',
      });
      // إظهار ترجمة الآية المختارة فوراً بعد اكتمال التنزيل
      const texts = await Promise.all(
        ayahNumbers.map((n) => getTranslatedAyahOffline(translationLang, surahNumber, n))
      );
      const merged = texts
        .map((t, idx) => {
          const clean = t?.trim();
          if (!clean) return '';
          return ayahNumbers.length > 1 ? `(${ayahNumbers[idx]}) ${clean}` : clean;
        })
        .filter(Boolean)
        .join(' ');
      setTranslationText(merged || null);
    } else {
      setLangPackState((prev) => ({
        ...prev,
        downloading: false,
        message: res.error || 'تعذّر التنزيل.',
      }));
    }
  };

  const handleDeleteLangPack = async () => {
    if (translationLang === 'none') return;
    await deleteKingFahdTranslationPack(translationLang);
    setTranslationText(null);
    setLangPackState({
      downloaded: false,
      sizeBytes: 0,
      downloading: false,
      progress: 0,
      message: 'تم حذف حزمة الترجمة من الجهاز.',
    });
  };

  const buildCopyText = useCallback(() => {
    const parts: string[] = [];
    for (const n of ayahNumbers) {
      const txt = localAyahTexts.get(n);
      if (txt) {
        parts.push(formatAyahWithMarker(txt, n));
      }
    }
    const body = parts.join(' ');
    const rangeLabel =
      ayahNumbers.length > 1
        ? `الآيات ${toArabicDigits(ayahNumbers[0])}–${toArabicDigits(
            ayahNumbers[ayahNumbers.length - 1]
          )}`
        : `الآية ${toArabicDigits(ayahNumbers[0])}`;
    return `${body}\n[سورة ${surahMeta.name} — ${rangeLabel}]\nبواسطة تطبيق روح وريحان`;
  }, [ayahNumbers, localAyahTexts, surahMeta.name]);

  // 1) توليد الفيديو المسموع (مع جودة تكيفية للهواتف الضعيفة + خيار إعادة المحاولة بجودة أخف)
  const handleGenerateVideo = async (forceLighter = false) => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    clearGeneratedVideo();
    setVideoError(null);
    setVideoStep('generating');
    const ctrl = new AbortController();
    abortControllerRef.current = ctrl;

    try {
      const videoQualityOverride =
        exportQuality === 'video-720'
          ? '720x1280'
          : exportQuality === 'video-1080'
          ? '1080x1920'
          : undefined;
      const result = await generateShamarliRangeVideo({
        surahNumber,
        surahName: surahMeta.name,
        startAyah: ayahNumbers[0],
        endAyah: ayahNumbers[ayahNumbers.length - 1],
        globalStartOffset: getGlobalOffsetBeforeSurah(surahNumber),
        reciter: selectedReciter,
        reciterLabel: resolvedReciterName || selectedReciter.name,
        logoUrl: OFFICIAL_ROOH_LOGO_URL,
        themeId,
        translationLangId: translationLang,
        customBgDataUrl,
        videoQualityOverride,
        forceLighter,
        signal: ctrl.signal,
        onProgress: (prog) => setVideoProgress(prog),
      });
      if (ctrl.signal.aborted) return;
      const url = URL.createObjectURL(result.blob);
      setGeneratedVideo(result);
      setGeneratedVideoUrl(url);
      setVideoStep('done');
    } catch (err) {
      if (ctrl.signal.aborted || (err instanceof Error && err.name === 'AbortError')) {
        setVideoStep('idle');
        setVideoProgress(null);
        showNotice('ok', 'تم إلغاء توليد الفيديو.');
        return;
      }
      setVideoError(
        err instanceof Error
          ? err.message
          : 'تعذّر إكمال توليد الفيديو حالياً. جرّب جودة أخف.'
      );
      setVideoStep('error');
    } finally {
      if (abortControllerRef.current === ctrl) {
        abortControllerRef.current = null;
      }
    }
  };

  const handleCancelVideo = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
  };

  const handleShareGeneratedVideo = async () => {
    if (!generatedVideo) return;
    const outcome = await shareBlobWithFallback({
      blob: generatedVideo.blob,
      fileName: generatedVideo.fileName,
      mimeType: generatedVideo.mimeType,
      title: `سورة ${surahMeta.name}`,
      text: `سورة ${surahMeta.name} — بواسطة تطبيق روح وريحان`,
      fallbackToast: 'تم تنزيل الفيديو على جهازك لمشاركته.',
    });
    if (outcome === 'downloaded') {
      showNotice('ok', 'تم تنزيل الفيديو على جهازك لمشاركته.');
    }
  };

  const handleDownloadGeneratedVideo = () => {
    if (!generatedVideo) return;
    downloadBlobToDevice(generatedVideo.blob, generatedVideo.fileName);
    showNotice('ok', 'تم حفظ الفيديو في مجلد التنزيلات.');
  };

  // 2) مشاركة بطاقة صورة
  const handleShareImageCard = async () => {
    if (glyphResults.length === 0) {
      showNotice('err', 'جارٍ تجهيز رسم الآية، حاول بعد لحظة.');
      return;
    }
    setIsExportingImage(true);
    try {
      const blob = await renderShamarliCardBlob({
        surahNumber,
        surahName: surahMeta.name,
        ayahNumber: ayahNumbers[0],
        endAyahNumber: ayahNumbers[ayahNumbers.length - 1],
        reciterName: resolvedReciterName || selectedReciter.name,
        glyphResult: glyphResults[0],
        glyphResults,
        translationText: selectedLangSpec?.available ? translationText : null,
        translationDir: selectedLangSpec?.dir || 'ltr',
        translationAttribution:
          selectedLangSpec?.available && translationText
            ? selectedLangSpec.editionTitle
            : null,
        progress: 0.35,
        currentTime: audioDuration > 0 ? audioDuration * 0.35 : 0,
        duration: audioDuration,
        resolution: exportQuality === 'image-2160' ? '2160x3840' : '1080x1920',
        logoUrl: OFFICIAL_ROOH_LOGO_URL,
        themeId,
        customBgDataUrl,
      });
      const imageDimsLabel = exportQuality === 'image-2160' ? '2160×3840' : '1080×1920';
      const fileName = buildSafeMediaFileName(
        `rooh-wa-rayhan-${surahNumber}-${ayahNumbers[0]}-${imageDimsLabel}`,
        'png'
      );
      const outcome = await shareBlobWithFallback({
        blob,
        fileName,
        mimeType: 'image/png',
        title: `سورة ${surahMeta.name}`,
        text: `سورة ${surahMeta.name} — بواسطة تطبيق روح وريحان`,
        fallbackToast: `تم تنزيل بطاقة الصورة (${imageDimsLabel}) على جهازك لمشاركتها.`,
      });
      showNotice(
        'ok',
        outcome === 'shared'
          ? `تمت مشاركة بطاقة الصورة (${imageDimsLabel}).`
          : `تم تنزيل بطاقة الصورة (${imageDimsLabel}) على جهازك.`
      );
    } catch {
      showNotice('err', 'تعذّر إنشاء بطاقة الصورة حالياً.');
    } finally {
      setIsExportingImage(false);
    }
  };

  // 3) نسخ نص الآية
  const handleCopyText = async () => {
    const text = buildCopyText();
    if (!text.trim()) {
      showNotice('err', 'تعذّر تجهيز نص الآية بعد.');
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      showNotice('ok', 'تم نسخ نص الآية.');
    } catch {
      showNotice('err', 'تعذّر النسخ التلقائي.');
    }
  };

  // 4) مشاركة نصية
  const handleShareText = async () => {
    const text = buildCopyText();
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `سورة ${surahMeta.name}`,
          text,
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }
    await handleCopyText();
  };

  const rangePillLabel =
    ayahNumbers.length > 1
      ? `سورة ${surahMeta.name}  الآيات ${toArabicDigits(ayahNumbers[0])}–${toArabicDigits(
          ayahNumbers[ayahNumbers.length - 1]
        )}`
      : `سورة ${surahMeta.name}  الآية ${toArabicDigits(ayahNumbers[0])}`;

  const allGlyphsReady =
    glyphResults.length > 0 && glyphResults.every((g) => g.status === 'ready');
  const anyGlyphCrop = glyphResults.some((g) => g.status === 'crop');

  return (
    <div
      dir="rtl"
      className="min-h-[100dvh] w-full flex flex-col"
      style={{ backgroundColor: '#F5F0E6', color: '#1A261E' }}
    >
      {/* الترويسة الكحلية المعتمدة بحد ذهبي سفلي وزر رجوع يساراً */}
      <header
        style={{
          backgroundColor: '#0B2F5B',
          borderBottom: '3px solid #C9A24B',
          paddingTop: 'max(0.75rem, var(--rwr-safe-top, 0px))',
          paddingLeft: 'max(1rem, var(--rwr-safe-left, 0px))',
          paddingRight: 'max(1rem, var(--rwr-safe-right, 0px))',
        }}
        className="sticky top-0 z-30 pb-3 text-white shadow-md"
      >
        <div className="max-w-lg mx-auto flex items-center justify-between gap-3">
          <div className="text-right min-w-0">
            <h1 className="text-xl sm:text-2xl font-extrabold leading-tight">
              مستودع التصميم
            </h1>
            <p className="text-xs text-white/80 font-medium mt-0.5">
              صمّم بطاقة أو فيديو آية وشاركه
            </p>
          </div>
          <button
            type="button"
            onClick={onBack}
            aria-label="العودة"
            className="w-10 h-10 rounded-full border border-white/30 bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0 cursor-pointer active:scale-95 transition-transform"
          >
            <ChevronLeft className="w-5 h-5 text-white" />
          </button>
        </div>
      </header>

      <div
        className="flex-1 w-full max-w-lg mx-auto px-3 sm:px-4 pt-3 space-y-3"
        style={{ paddingBottom: 'max(1.5rem, var(--rwr-safe-bottom, 0px))' }}
      >
        {/* 1) بطاقة اختيار الآية (بحث عن آية | اسم السورة | من آية | إلى آية) */}
        <section
          ref={searchWrapRef}
          className="relative rounded-2xl border border-[#D8CEB6] bg-[#FCF9F2] p-3 shadow-xs space-y-2"
        >
          <h2 className="text-sm font-extrabold text-[#16251C]">اختيار الآية</h2>
          <div className="grid grid-cols-12 gap-1.5 items-stretch">
            {/* بحث عن آية */}
            <div className="col-span-5 relative flex flex-col justify-center rounded-xl border border-[#D8CEB6] bg-white px-2.5 py-1.5">
              <label className="text-[10px] font-bold text-[#6E6A5E] leading-none mb-0.5">
                بحث عن آية
              </label>
              <div className="flex items-center gap-1">
                <Search className="w-3.5 h-3.5 text-[#7A7465] shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onFocus={() => searchResults.length > 0 && setShowSearchDropdown(true)}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="كلمات من الآية"
                  className="w-full min-w-0 bg-transparent text-xs font-bold text-[#1A261E] placeholder:text-[#9D9788] focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSearchResults([]);
                      setShowSearchDropdown(false);
                    }}
                    className="text-[#8A8475] cursor-pointer"
                    aria-label="مسح البحث"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>

            {/* اسم السورة */}
            <div className="col-span-3 flex flex-col justify-center rounded-xl border border-[#D8CEB6] bg-white px-2 py-1.5">
              <label className="text-[10px] font-bold text-[#6E6A5E] leading-none mb-0.5">
                اسم السورة
              </label>
              <select
                value={surahNumber}
                onChange={(e) => handleSurahChange(Number(e.target.value))}
                className="w-full min-w-0 bg-transparent text-xs font-extrabold text-[#1A261E] focus:outline-none cursor-pointer"
              >
                {SURAHS_LIST.map((s) => (
                  <option key={s.number} value={s.number}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            {/* من آية */}
            <div className="col-span-2 flex flex-col justify-center rounded-xl border border-[#D8CEB6] bg-white px-1.5 py-1.5">
              <label className="text-[10px] font-bold text-[#6E6A5E] leading-none mb-0.5 text-center">
                من آية
              </label>
              <select
                value={startAyah}
                onChange={(e) => handleStartAyahChange(Number(e.target.value))}
                className="w-full bg-transparent text-xs font-extrabold text-[#1A261E] text-center focus:outline-none cursor-pointer tabular-nums"
              >
                {Array.from({ length: surahMeta.numberOfAyahs }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>

            {/* إلى آية */}
            <div className="col-span-2 flex flex-col justify-center rounded-xl border border-[#D8CEB6] bg-white px-1.5 py-1.5">
              <label className="text-[10px] font-bold text-[#6E6A5E] leading-none mb-0.5 text-center">
                إلى آية
              </label>
              <select
                value={endAyah}
                onChange={(e) => handleEndAyahChange(Number(e.target.value))}
                className="w-full bg-transparent text-xs font-extrabold text-[#1A261E] text-center focus:outline-none cursor-pointer tabular-nums"
              >
                {Array.from(
                  { length: surahMeta.numberOfAyahs - startAyah + 1 },
                  (_, i) => startAyah + i
                ).map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* نتائج البحث الفوري */}
          {showSearchDropdown && (searchQuery.trim().length >= 2) && (
            <div className="absolute left-3 right-3 top-full mt-1 z-40 max-h-60 overflow-y-auto rounded-2xl border border-[#C9A24B]/60 bg-white shadow-xl divide-y divide-[#EFEAE0]">
              {isSearching ? (
                <div className="p-3 text-center text-xs font-bold text-[#6E6A5E] flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-[#0F5A38]" />
                  <span>جارٍ البحث...</span>
                </div>
              ) : searchResults.length === 0 ? (
                <div className="p-3 text-center text-xs text-[#6E6A5E]">
                  لا توجد نتائج مطابقة.
                </div>
              ) : (
                searchResults.map((res) => (
                  <button
                    key={`${res.surahNumber}:${res.ayahNumber}`}
                    type="button"
                    onClick={() => handlePickSearchResult(res)}
                    className="w-full text-right p-2.5 hover:bg-[#F5F0E6] transition-colors cursor-pointer"
                  >
                    <div className="text-[11px] font-extrabold text-[#0F5A38]">
                      سورة {res.surahName} · الآية {toArabicDigits(res.ayahNumber)}
                    </div>
                    <div className="text-xs text-[#1A261E] line-clamp-1 mt-0.5">
                      {res.text}
                    </div>
                  </button>
                ))
              )}
            </div>
          )}
        </section>

        {/* 2) بطاقة المعاينة الحية المطابقة للنموذج المعتمد */}
        <section className="flex justify-center">
          <div
            style={{
              background: customBgDataUrl
                ? `linear-gradient(rgba(0,0,0,0.52), rgba(0,0,0,0.58)), url(${customBgDataUrl}) center/cover no-repeat`
                : `linear-gradient(180deg, ${theme.bgTop}, ${theme.bgMid} 50%, ${theme.bgBottom})`,
            }}
            className="w-full max-w-[290px] overflow-hidden rounded-[22px] border border-[#C9A24B]/55 p-3 shadow-xl flex flex-col items-center gap-2 text-white"
          >
            {/* الشعار الرسمي أعلى البطاقة + تطبيق روح وريحان */}
            <div className="flex flex-col items-center gap-1 pt-0.5 shrink-0">
              <div className="w-11 h-11 rounded-full overflow-hidden border-2 border-[#C9A24B] bg-[#0F3B2E] shadow-sm">
                <img
                  src={OFFICIAL_ROOH_LOGO_PREVIEW_URL}
                  alt="شعار روح وريحان"
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="text-xs font-extrabold tracking-wide text-white">
                تطبيق روح وريحان
              </span>
            </div>

            {/* الإطار الداخلي الذهبي */}
            <div
              style={{
                background: customBgDataUrl
                  ? 'rgba(10, 14, 18, 0.55)'
                  : `linear-gradient(180deg, ${theme.cardInnerTop}, ${theme.cardInnerBottom})`,
                borderColor: 'rgba(201, 162, 75, 0.78)',
              }}
              className="w-full min-w-0 overflow-hidden rounded-[16px] border px-3 py-4 flex flex-col items-center gap-3 min-h-[260px] justify-between"
            >
              {/* نص الآية بخط الشمرلي */}
              <div className="w-full min-w-0 max-w-full overflow-hidden flex-1 flex flex-col items-center justify-center text-center min-h-[108px]">
                {isLoadingGlyphs ? (
                  <Loader2 className="w-6 h-6 animate-spin text-[#DFBA63]" />
                ) : allGlyphsReady ? (
                  <ShamarliPreviewGlyphs
                    glyphResults={glyphResults}
                    startAyah={ayahNumbers[0]}
                    hasTranslationSlot={translationLang !== 'none'}
                    activeAyahNumber={videoStep === 'generating' ? videoProgress?.currentAyah ?? null : null}
                  />
                ) : anyGlyphCrop ? (
                  <div className="w-full max-w-full overflow-hidden space-y-1">
                    {glyphResults.map((res, idx) => {
                      const itemAyahNum = ayahNumbers[0] + idx;
                      const isDimmed =
                        videoStep === 'generating' &&
                        typeof videoProgress?.currentAyah === 'number' &&
                        videoProgress.currentAyah !== itemAyahNum;
                      if (res.status === 'crop') {
                        return res.crop.strips.map((st, sIdx) => (
                          <ShamarliCropStripCanvas
                            key={`${idx}-${sIdx}`}
                            stripCanvas={st.canvas}
                            dimmed={isDimmed}
                          />
                        ));
                      }
                      if (res.status === 'ready') {
                        return (
                          <ShamarliPreviewGlyphs
                            key={`ready-${idx}`}
                            glyphResults={[res]}
                            startAyah={itemAyahNum}
                            hasTranslationSlot={translationLang !== 'none'}
                            activeAyahNumber={videoStep === 'generating' ? videoProgress?.currentAyah ?? null : null}
                          />
                        );
                      }
                      return null;
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-[#DFBA63] font-semibold">
                    تعذّر تحميل رسم الآية حالياً — تحقّق من الاتصال.
                  </p>
                )}

                {/* خط ذهبي رفيع + الترجمة المرخّصة (إن توفرت محلياً) */}
                {translationLang !== 'none' && (
                  <>
                    <div className="w-4/5 h-px bg-[#C9A24B]/45 my-3" />
                    {translationText && selectedLangSpec?.available ? (
                      <p
                        dir={selectedLangSpec.dir}
                        className="max-w-full text-[11px] leading-relaxed text-[#F2ECE0] break-words px-1"
                      >
                        {translationText}
                      </p>
                    ) : (
                      <p className="text-[10.5px] leading-relaxed text-[#F5DA8A]/90 px-1">
                        {langPackState.message ||
                          selectedLangSpec?.statusMessageAr ||
                          'الترجمة غير متوفرة بعد.'}
                      </p>
                    )}
                  </>
                )}
              </div>

              {/* شارة اسم السورة ورقم الآية + اسم القارئ + الموجة الصوتية */}
              <div className="w-full flex flex-col items-center gap-1.5 pt-1">
                <div className="px-3 py-0.5 rounded-full border border-[#DFBA63]/80 bg-black/25 text-[10.5px] font-bold text-[#F5DA8A]">
                  {rangePillLabel}
                </div>
                <div className="text-[10px] font-semibold text-white/85">
                  بصوت القارئ {resolvedReciterName || selectedReciter.name}
                </div>

                {/* الموجة الصوتية */}
                <div className="w-full flex items-center justify-between gap-[2px] h-7 px-1">
                  {waveform.map((h, i) => (
                    <span
                      key={i}
                      style={{
                        height: `${Math.max(20, Math.round(h * 100))}%`,
                        backgroundColor:
                          i < 12 ? '#E5BE5C' : 'rgba(247, 238, 219, 0.28)',
                      }}
                      className="flex-1 rounded-full"
                    />
                  ))}
                </div>

                {/* شريط التقدم والوقت */}
                <div className="w-full px-1 space-y-0.5">
                  <div className="w-full h-1 rounded-full bg-white/20 overflow-hidden relative">
                    <div className="h-full w-1/4 bg-[#E5BE5C] rounded-full" />
                  </div>
                  <div
                    dir="ltr"
                    className="flex items-center justify-between text-[9px] font-semibold tabular-nums text-[#DFBA63]"
                  >
                    <span>0:00</span>
                    <span className="text-white/75">
                      {formatAudioClock(audioDuration)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* الختم السفلي: الشعار الرسمي قريب من «بواسطة تطبيق روح وريحان» */}
            <div className="flex items-center justify-center gap-1.5 pt-0.5 pb-0.5">
              <span className="text-[10.5px] font-bold text-white/95">
                بواسطة تطبيق روح وريحان
              </span>
              <div className="w-5 h-5 rounded-full overflow-hidden border border-[#C9A24B] bg-[#0F3B2E] shrink-0">
                <img
                  src={OFFICIAL_ROOH_LOGO_PREVIEW_URL}
                  alt=""
                  aria-hidden="true"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {/* 3) صف «السمات» بجانب «لغة ترجمة الآية» */}
        <section className="space-y-2">
          <div className="flex items-stretch gap-2">
            {/* لغة ترجمة الآية */}
            <div className="flex-1 flex flex-col justify-center rounded-xl border border-[#D8CEB6] bg-[#FCF9F2] px-3 py-2">
              <label className="text-[11px] font-extrabold text-[#1A261E] flex items-center justify-between">
                <span>لغة ترجمة الآية</span>
                <ChevronDown className="w-3.5 h-3.5 text-[#5D5748]" />
              </label>
              <select
                value={translationLang}
                onChange={(e) =>
                  handleSelectTranslationLang(e.target.value as KingFahdTranslationLangId)
                }
                className="w-full bg-transparent text-xs font-semibold text-[#4B4639] mt-0.5 focus:outline-none cursor-pointer"
              >
                <option value="none">بدون ترجمة</option>
                {KING_FAHD_TRANSLATIONS.map((lang) => (
                  <option key={lang.id} value={lang.id}>
                    {lang.nameAr} — {lang.available ? 'متوفرة للتنزيل' : 'غير متوفرة بعد'}
                  </option>
                ))}
              </select>
            </div>

            {/* أيقونة السمات الصغيرة فقط بجانب لغة الترجمة */}
            <button
              type="button"
              onClick={() => setIsThemesOpen((p) => !p)}
              style={{
                backgroundColor: '#0B2F5B',
                borderColor: '#C9A24B',
              }}
              className="shrink-0 w-11 self-center aspect-square rounded-xl border-2 text-white flex items-center justify-center shadow-sm cursor-pointer active:scale-95 transition-transform"
              aria-label="السمات"
              title="السمات"
              aria-expanded={isThemesOpen}
            >
              <Palette className="w-5 h-5 text-[#F5DA8A]" aria-hidden="true" />
            </button>
          </div>

          {/* شريط 21 لوناً مرتبة 7 + 7 + 7 + خلفية من اختيار ملف */}
          {isThemesOpen && (
            <div className="rounded-2xl border border-[#C9A24B]/60 bg-[#FCF9F2] p-3 shadow-sm space-y-3">
              <div className="grid grid-cols-7 gap-2 justify-items-center">
                {SHAMARLI_VIDEO_THEMES.map((spec) => {
                  const selected = spec.id === themeId;
                  return (
                    <button
                      key={spec.id}
                      type="button"
                      onClick={() => handleSelectTheme(spec.id)}
                      title={spec.label}
                      aria-label={spec.label}
                      style={{ backgroundColor: spec.swatch }}
                      className={`w-8 h-8 rounded-full flex items-center justify-center transition-transform cursor-pointer border-2 ${
                        selected
                          ? 'border-[#C9A24B] scale-110 ring-2 ring-[#0B2F5B]/40'
                          : 'border-white/70 hover:scale-105'
                      }`}
                    >
                      {selected && <Check className="w-4 h-4 text-white drop-shadow" />}
                    </button>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-[#E6DEC9] flex items-center gap-2">
                <label className="relative flex-1 min-h-[40px] px-3 rounded-xl border border-[#0B2F5B]/30 bg-white hover:bg-[#F3EFE6] text-xs font-bold text-[#0B2F5B] flex items-center justify-center gap-1.5 cursor-pointer overflow-hidden select-none active:scale-[0.99] transition-transform">
                  <Upload className="w-4 h-4 pointer-events-none shrink-0" aria-hidden="true" />
                  <span className="pointer-events-none">خلفية من اختيار ملف</span>
                  <input
                    type="file"
                    accept="image/*"
                    aria-label="خلفية من اختيار ملف"
                    onChange={handlePickBgFile}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    style={{ fontSize: '16px' }}
                  />
                </label>
                {customBgDataUrl && (
                  <button
                    type="button"
                    onClick={handleRemoveBgFile}
                    className="min-h-[40px] px-3 rounded-xl border border-rose-200 bg-rose-50 text-xs font-bold text-rose-700 flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>إزالة</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* حالة لغة الترجمة المختارة (تنزيل بالحجم أو حذف + اسم المترجم والمصدر) */}
          {selectedLangSpec && (
            <div className="rounded-xl border border-[#D8CEB6] bg-[#FCF9F2] p-2.5 text-xs space-y-2">
              {!selectedLangSpec.available ? (
                <div className="flex items-start gap-2 text-[#6B4F12]">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#B5892E]" />
                  <span>
                    <strong>{selectedLangSpec.nameAr}:</strong>{' '}
                    {selectedLangSpec.statusMessageAr}
                  </span>
                </div>
              ) : langPackState.downloaded ? (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#0F5A38]">
                      {selectedLangSpec.nameAr} محفوظة محلياً (
                      {formatBytesAr(langPackState.sizeBytes)})
                    </span>
                    <button
                      type="button"
                      onClick={handleDeleteLangPack}
                      className="px-2.5 py-1 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 font-bold flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>حذف</span>
                    </button>
                  </div>
                  <p className="text-[10.5px] text-[#5D5748]" dir="ltr">
                    {selectedLangSpec.editionTitle}
                  </p>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#4B4639]">
                      الحجم قبل التنزيل:{' '}
                      {formatBytesAr(selectedLangSpec.estimatedSizeBytes)}
                    </span>
                    <button
                      type="button"
                      disabled={langPackState.downloading}
                      onClick={handleDownloadLangPack}
                      className="px-3 py-1.5 rounded-lg bg-[#0F5A38] text-white font-bold flex items-center gap-1 cursor-pointer disabled:opacity-60 shrink-0"
                    >
                      {langPackState.downloading ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>{langPackState.progress}%</span>
                        </>
                      ) : (
                        <>
                          <Download className="w-3.5 h-3.5" />
                          <span>تنزيل الترجمة</span>
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-[10.5px] text-[#5D5748]" dir="ltr">
                    {selectedLangSpec.editionTitle}
                  </p>
                  {langPackState.message && (
                    <p className="text-[11px] font-semibold text-rose-700">
                      {langPackState.message}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </section>

        {/* 4) اختيار القارئ */}
        <section className="rounded-xl border border-[#D8CEB6] bg-[#FCF9F2] px-3 py-2">
          <label className="text-[11px] font-extrabold text-[#1A261E] flex items-center justify-between">
            <span>اختيار القارئ</span>
            <ChevronDown className="w-3.5 h-3.5 text-[#5D5748]" />
          </label>
          <select
            value={selectedReciter.id}
            onChange={(e) => handleSelectReciter(e.target.value)}
            className="w-full bg-transparent text-xs font-semibold text-[#4B4639] mt-0.5 focus:outline-none cursor-pointer"
          >
            {RECITERS_LIST.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </section>

        {/* 4-ب) جودة التصدير (فيديو وصورة) مع الحجم التقريبي */}
        <section className="rounded-xl border border-[#D8CEB6] bg-[#FCF9F2] px-3 py-2 space-y-1">
          <label
            htmlFor="studio-export-quality"
            className="text-[11px] font-extrabold text-[#1A261E] flex items-center justify-between"
          >
            <span>جودة التصدير</span>
            <ChevronDown className="w-3.5 h-3.5 text-[#5D5748]" />
          </label>
          <select
            id="studio-export-quality"
            value={exportQuality}
            onChange={(e) => handleSelectExportQuality(e.target.value as ExportQualityId)}
            className="w-full bg-transparent text-xs font-semibold text-[#4B4639] focus:outline-none cursor-pointer"
          >
            {EXPORT_QUALITY_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
          <div className="text-[10.5px] font-semibold text-[#6E6A5E]">
            {estimateExportSizeLabel(exportQuality, audioDuration)}
          </div>
        </section>

        {/* إشعار حالة الإجراء */}
        {actionNotice && (
          <div
            className={`rounded-xl px-3 py-2 text-xs font-bold text-center border ${
              actionNotice.kind === 'ok'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-700'
            }`}
          >
            {actionNotice.text}
          </div>
        )}

        {/* 5) أزرار الإجراءات الأربعة فقط (بلا أي تكرار) */}
        {videoStep === 'generating' && videoProgress ? (
          <section className="rounded-2xl border border-[#C9A24B] bg-[#0B2F5B] p-4 text-white space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs font-bold">
              <span>{videoProgress.statusText}</span>
              <span className="tabular-nums text-[#F5DA8A]">
                {videoProgress.percent}%
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-white/15 overflow-hidden">
              <div
                style={{ width: `${Math.max(2, videoProgress.percent)}%` }}
                className="h-full bg-[#DFBA63] rounded-full transition-all duration-150"
              />
            </div>
            <div
              dir="ltr"
              className="flex items-center justify-between text-[11px] text-white/80 tabular-nums"
            >
              <span>{formatAudioClock(videoProgress.elapsedSec)}</span>
              <span>{formatAudioClock(videoProgress.totalSec)}</span>
            </div>
            <button
              type="button"
              onClick={handleCancelVideo}
              className="w-full min-h-[42px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer"
            >
              <XCircle className="w-4 h-4" />
              <span>إلغاء</span>
            </button>
          </section>
        ) : videoStep === 'done' && generatedVideo && generatedVideoUrl ? (
          <section className="rounded-2xl border border-[#C9A24B] bg-[#FCF9F2] p-3.5 space-y-2.5">
            <video
              src={generatedVideoUrl}
              controls
              playsInline
              className="w-full max-h-64 rounded-xl bg-black"
            />
            <div className="text-[11px] font-semibold text-[#5B5546] text-center">
              {generatedVideo.profileLabel} ({generatedVideo.width}×{generatedVideo.height}) · المدة{' '}
              {formatAudioClock(generatedVideo.duration)}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleShareGeneratedVideo}
                className="min-h-[42px] rounded-xl bg-[#0F7B50] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                <span>مشاركة الفيديو</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadGeneratedVideo}
                className="min-h-[42px] rounded-xl border border-[#0F7B50] text-[#0F7B50] bg-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>تنزيل الفيديو</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                clearGeneratedVideo();
                setVideoStep('idle');
              }}
              className="w-full py-1.5 text-xs font-bold text-[#5D5748] cursor-pointer"
            >
              العودة للأزرار
            </button>
          </section>
        ) : videoStep === 'error' ? (
          <section className="rounded-2xl border border-rose-300 bg-rose-50 p-3.5 space-y-2.5 text-center">
            <p className="text-xs font-bold text-rose-800">{videoError}</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleGenerateVideo(true)}
                className="min-h-[42px] rounded-xl bg-[#0F7B50] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>إعادة بجودة أخف</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setVideoError(null);
                  setVideoStep('idle');
                }}
                className="min-h-[42px] rounded-xl border border-rose-300 bg-white text-rose-700 text-xs font-extrabold cursor-pointer"
              >
                إغلاق
              </button>
            </div>
          </section>
        ) : (
          <section className="grid grid-cols-2 gap-2.5 pt-1">
            {/* 1. توليد الفيديو المسموع */}
            <button
              type="button"
              onClick={() => handleGenerateVideo(false)}
              className="min-h-[46px] px-3 rounded-xl bg-[#0F7B50] hover:bg-[#0B6340] text-white text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 shadow-sm cursor-pointer active:scale-[0.99]"
            >
              <Clapperboard className="w-4 h-4 shrink-0" />
              <span>توليد الفيديو المسموع</span>
            </button>

            {/* 2. مشاركة بطاقة صورة */}
            <button
              type="button"
              disabled={isExportingImage}
              onClick={handleShareImageCard}
              className="min-h-[46px] px-3 rounded-xl border-2 border-[#0F7B50] bg-white hover:bg-emerald-50 text-[#0F7B50] text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 active:scale-[0.99]"
            >
              {isExportingImage ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              ) : (
                <ImageIcon className="w-4 h-4 shrink-0" />
              )}
              <span>مشاركة بطاقة صورة</span>
            </button>

            {/* 3. نسخ نص الآية */}
            <button
              type="button"
              onClick={handleCopyText}
              className="min-h-[46px] px-3 rounded-xl border border-[#D8CEB6] bg-white hover:bg-[#FAF6EE] text-[#1A261E] text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.99]"
            >
              <Copy className="w-4 h-4 shrink-0 text-[#0F7B50]" />
              <span>نسخ نص الآية</span>
            </button>

            {/* 4. مشاركة نصية */}
            <button
              type="button"
              onClick={handleShareText}
              className="min-h-[46px] px-3 rounded-xl border border-[#D8CEB6] bg-white hover:bg-[#FAF6EE] text-[#1A261E] text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.99]"
            >
              <Share2 className="w-4 h-4 shrink-0 text-[#0F7B50]" />
              <span>مشاركة نصية</span>
            </button>
          </section>
        )}
      </div>
    </div>
  );
};
