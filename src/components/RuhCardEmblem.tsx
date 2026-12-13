import React, { useEffect, useState } from 'react';

export type RuhEmblemVariant =
  | 'mushaf-rayhan'
  | 'waqf-dedication'
  | 'prayer-qibla'
  | 'adhan-minaret'
  | 'hadith-sunnah'
  | 'azkar-lantern'
  | 'seerah-madinah'
  | 'hifz-crown'
  | 'khatmah-seal'
  | 'share-studio'
  | 'library-center'
  | 'azkar-bell'
  | 'qibla-compass'
  | 'conn-online'
  | 'conn-offline'
  | 'conn-auto'
  | 'verified-seal'
  | 'nav-arrow-left';

export type RuhEmblemSize = '2xs' | 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export type RuhEmblemTone =
  | 'emerald'
  | 'gold'
  | 'rayhan'
  | 'amber'
  | 'teal'
  | 'ivory';

export type RuhEmblemFrame = 'auto' | 'mihrab' | 'rosette';

interface RuhCardEmblemProps {
  variant: RuhEmblemVariant;
  size?: RuhEmblemSize;
  tone?: RuhEmblemTone;
  frame?: RuhEmblemFrame;
  className?: string;
}

export const EMBLEM_SPRITE_URL = '/assets/emblems/ruh-emblems-sprite.svg';
const EMBLEM_CACHE_NAME = 'rwr-emblems-sprite-cache-v2';
const LEGACY_EMBLEM_CACHE_NAME = 'rwr-emblems-sprite-cache-v1';
const SPRITE_HOST_ID = 'rwr-emblems-sprite-host';

const MAJOR_CARD_VARIANTS = new Set<RuhEmblemVariant>([
  'mushaf-rayhan',
  'waqf-dedication',
  'prayer-qibla',
  'adhan-minaret',
  'hadith-sunnah',
  'azkar-lantern',
  'seerah-madinah',
  'hifz-crown',
]);

let spriteMounted = false;
let spriteLoadPromise: Promise<boolean> | null = null;
const spriteReadyListeners = new Set<() => void>();

function notifySpriteMounted(): void {
  spriteMounted = true;
  spriteReadyListeners.forEach((listener) => {
    try {
      listener();
    } catch {}
  });
}

function sanitizeSvgElement(rootSvg: SVGSVGElement): void {
  const forbiddenTags = new Set([
    'script',
    'foreignobject',
    'iframe',
    'object',
    'embed',
    'audio',
    'video',
    'link',
    'style',
  ]);
  const elements = Array.from(rootSvg.querySelectorAll('*'));
  for (const el of elements) {
    if (forbiddenTags.has(el.tagName.toLowerCase())) {
      el.remove();
      continue;
    }
    const attrs = Array.from(el.attributes);
    for (const attr of attrs) {
      const name = attr.name.toLowerCase();
      const val = attr.value.trim().toLowerCase();
      if (
        name.startsWith('on') ||
        ((name === 'href' || name === 'xlink:href') &&
          (val.startsWith('javascript:') || val.startsWith('vbscript:') || val.startsWith('data:')))
      ) {
        el.removeAttribute(attr.name);
      }
    }
  }
}

function mountSpriteSvgMarkup(svgMarkup: string): boolean {
  if (typeof document === 'undefined' || !svgMarkup.includes('<symbol')) {
    return false;
  }

  const existing = document.getElementById(SPRITE_HOST_ID);
  if (existing && existing.querySelector('symbol')) {
    notifySpriteMounted();
    return true;
  }

  if (typeof DOMParser === 'undefined') {
    return false;
  }

  const parsedDoc = new DOMParser().parseFromString(svgMarkup, 'image/svg+xml');
  if (parsedDoc.querySelector('parsererror')) {
    return false;
  }

  const parsedRoot = parsedDoc.documentElement;
  if (!parsedRoot || parsedRoot.tagName.toLowerCase() !== 'svg') {
    return false;
  }

  sanitizeSvgElement(parsedRoot as unknown as SVGSVGElement);

  const host = existing || document.createElement('div');
  host.id = SPRITE_HOST_ID;
  host.setAttribute('aria-hidden', 'true');
  host.style.position = 'absolute';
  host.style.width = '0';
  host.style.height = '0';
  host.style.overflow = 'hidden';
  host.style.pointerEvents = 'none';
  host.replaceChildren(document.importNode(parsedRoot, true));

  if (!existing && document.body) {
    document.body.insertBefore(host, document.body.firstChild);
  }

  notifySpriteMounted();
  return true;
}

/**
 * تحميل وتخزين ملف الـ SVG Sprite الخارجي مرة واحدة فقط في Cache Storage + DOM مشترك:
 * - يضمن أداءً عالياً (0KB من مسارات SVG داخل حزمة JS الرئيسية)
 * - يضمن تخزيناً مؤقتاً دائماً للعمل دون إنترنت
 * - يضمن عمل التدرجات اللونية المتجهة url(#...) بدقة كاملة على Safari وChrome وAndroid WebView
 */
export async function ensureEmblemSpriteCached(): Promise<void> {
  if (spriteMounted || typeof window === 'undefined') {
    return;
  }

  if (spriteLoadPromise) {
    await spriteLoadPromise;
    return;
  }

  spriteLoadPromise = (async () => {
    try {
      let svgText: string | null = null;

      // ١. محاولة القراءة الفورية من Cache Storage (0ms عند الزيارات المتكررة ودون إنترنت)
      if ('caches' in window) {
        try {
          window.caches.delete(LEGACY_EMBLEM_CACHE_NAME).catch(() => {});
          const cache = await window.caches.open(EMBLEM_CACHE_NAME);
          const cachedResp = await cache.match(EMBLEM_SPRITE_URL);
          if (cachedResp && cachedResp.ok) {
            svgText = await cachedResp.text();
          } else {
            const networkResp = await fetch(EMBLEM_SPRITE_URL, { cache: 'force-cache' });
            if (networkResp.ok) {
              await cache.put(EMBLEM_SPRITE_URL, networkResp.clone());
              svgText = await networkResp.text();
            }
          }
        } catch {
          // في حال تعذر Cache API ننتقل مباشرة إلى fetch
        }
      }

      // ٢. جلب احتياطي عبر HTTP Cache في حال عدم توفر Cache API
      if (!svgText) {
        const resp = await fetch(EMBLEM_SPRITE_URL, { cache: 'force-cache' });
        if (resp.ok) {
          svgText = await resp.text();
        }
      }

      if (svgText) {
        return mountSpriteSvgMarkup(svgText);
      }
      return false;
    } catch {
      return false;
    }
  })();

  await spriteLoadPromise;
}

/**
 * مُهيّئ الـ SVG Sprite الخارجي المشترك:
 * يبدأ تحميل وتخزين الملف الخارجي مرة واحدة فقط دون حقن تعريفات SVG مكررة في حزمة JS.
 */
export const RuhSvgDefs: React.FC = React.memo(() => {
  useEffect(() => {
    void ensureEmblemSpriteCached();
  }, []);

  return null;
});

RuhSvgDefs.displayName = 'RuhSvgDefs';

const SIZE_CLASS_MAP: Record<RuhEmblemSize, string> = {
  '2xs': 'w-4 h-4',
  xs: 'w-5 h-5',
  sm: 'w-7 h-7',
  md: 'w-11 h-11 sm:w-12 sm:h-12',
  lg: 'w-14 h-14 sm:w-16 sm:h-16',
  xl: 'w-16 h-16 sm:w-22 sm:h-22',
};

const TONE_RING_CLASS_MAP: Record<RuhEmblemTone, string> = {
  emerald: 'text-[#059669] dark:text-[#D4AF47]',
  gold: 'text-[#C59B27] dark:text-[#D4AF47]',
  rayhan: 'text-[#0D9488] dark:text-[#14B8A6]',
  amber: 'text-[#C59B27] dark:text-[#D4AF47]',
  teal: 'text-[#0D9488] dark:text-[#14B8A6]',
  ivory: 'text-[#F6F2E9]',
};

/**
 * مكون الشعارات الإسلامية المخصصة لبطاقات وأزرار «رَوْحٌ وَرَيْحَانٌ»:
 * - درع المحراب المذهب (`mihrab`) للبطاقات الكبرى
 * - الشمسة المثمنة (`rosette`) للأزرار والشارات التفاعلية
 * - يستدعي الرموز عبر `<use>` من ملف SVG Sprite الخارجي المخزن مؤقتاً
 * - مغلف بـ React.memo لمنع إعادة التصيير مع نبضات عداد الصلاة كل ثانية
 */
export const RuhCardEmblem: React.FC<RuhCardEmblemProps> = React.memo(
  ({ variant, size = 'md', tone = 'emerald', frame = 'auto', className = '' }) => {
    const [isLocalSpriteReady, setIsLocalSpriteReady] = useState<boolean>(() => spriteMounted);

    useEffect(() => {
      if (spriteMounted) {
        setIsLocalSpriteReady(true);
        return;
      }

      const onReady = () => setIsLocalSpriteReady(true);
      spriteReadyListeners.add(onReady);
      void ensureEmblemSpriteCached();

      return () => {
        spriteReadyListeners.delete(onReady);
      };
    }, []);

    const sizeClasses = SIZE_CLASS_MAP[size];
    const toneClasses = TONE_RING_CLASS_MAP[tone];

    const resolvedFrame: 'mihrab' | 'rosette' =
      frame === 'auto'
        ? MAJOR_CARD_VARIANTS.has(variant)
          ? 'mihrab'
          : 'rosette'
        : frame;

    const hrefPrefix = isLocalSpriteReady ? '' : EMBLEM_SPRITE_URL;
    const frameSymbolHref = `${hrefPrefix}#rwr-frame-${resolvedFrame}-${tone}`;
    const glyphSymbolHref = `${hrefPrefix}#rwr-glyph-${variant}`;

    return (
      <div
        className={`relative shrink-0 select-none inline-flex items-center justify-center ${sizeClasses} ${toneClasses} ${className}`}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 120 120"
          className="w-full h-full drop-shadow-2xs transition-transform duration-300 group-hover:scale-105"
          focusable="false"
        >
          <use href={frameSymbolHref} />
          <use href={glyphSymbolHref} />
        </svg>
      </div>
    );
  }
);

RuhCardEmblem.displayName = 'RuhCardEmblem';
