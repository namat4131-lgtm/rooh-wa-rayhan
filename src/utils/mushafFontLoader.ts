import { useEffect, useState } from 'react';

const MUSHAF_FONT_FAMILY = 'UthmanicHafs';
const MUSHAF_FONT_URL = '/fonts/UthmanicHafs1Ver18.woff2';
const MUSHAF_FONT_CACHE_NAME = 'tarjuman-mushaf-fonts-v1';

let isFontLoaded = false;
let preloadPromise: Promise<boolean> | null = null;
const listeners = new Set<(ready: boolean) => void>();

function notifyListeners(ready: boolean): void {
  if (ready === isFontLoaded) return;
  isFontLoaded = ready;
  listeners.forEach((cb) => {
    try {
      cb(ready);
    } catch {
      // ignore subscriber errors
    }
  });
}

function checkFontLoadedSync(): boolean {
  if (isFontLoaded) return true;
  if (typeof document === 'undefined' || !document.fonts) return false;
  try {
    if (document.fonts.check(`400 24px "${MUSHAF_FONT_FAMILY}"`)) {
      isFontLoaded = true;
      return true;
    }
  } catch {
    // ignore
  }
  return false;
}

/**
 * Preload & cache the UthmanicHafs Mushaf font once when opening the Quran section.
 * - Uses browser Cache API (when available) so the font is cached locally and never re-fetched per page.
 * - Loads the font via FontFaceSet so the UI can render immediately with a fast system fallback Arabic font
 *   and swap seamlessly to UthmanicHafs once ready.
 */
export function preloadMushafFont(): Promise<boolean> {
  if (checkFontLoadedSync()) {
    return Promise.resolve(true);
  }
  if (preloadPromise) {
    return preloadPromise;
  }

  preloadPromise = (async (): Promise<boolean> => {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return false;
    }

    // 1. Warm Cache API in the background so subsequent visits/pages never re-download the font file
    try {
      if ('caches' in window && window.caches) {
        const cache = await window.caches.open(MUSHAF_FONT_CACHE_NAME);
        const existing = await cache.match(MUSHAF_FONT_URL);
        if (!existing) {
          const resp = await fetch(MUSHAF_FONT_URL, { cache: 'force-cache' });
          if (resp.ok) {
            await cache.put(MUSHAF_FONT_URL, resp.clone());
          }
        }
      }
    } catch {
      // Cache API may be unavailable in private/sandboxed contexts; fall through to document.fonts.load
    }

    // 2. Trigger FontFace load and notify listeners as soon as UthmanicHafs is ready
    try {
      if (document.fonts && typeof document.fonts.load === 'function') {
        const faces = await document.fonts.load(`400 24px "${MUSHAF_FONT_FAMILY}"`, 'بِسْمِ ٱللَّهِ');
        if (faces.length > 0 || document.fonts.check(`400 24px "${MUSHAF_FONT_FAMILY}"`)) {
          notifyListeners(true);
          return true;
        }
      }
    } catch {
      // ignore and fall back to readable system Arabic font
    }

    return isFontLoaded;
  })();

  return preloadPromise;
}

/**
 * React hook that starts Mushaf font preloading immediately and returns whether UthmanicHafs is ready.
 * While `false`, callers render readable text immediately using a fast fallback Arabic font;
 * once `true`, text swaps seamlessly to UthmanicHafs with zero blank delay.
 */
export function useMushafFontReady(): boolean {
  const [ready, setReady] = useState<boolean>(() => checkFontLoadedSync());

  useEffect(() => {
    if (checkFontLoadedSync()) {
      setReady(true);
      return;
    }
    const listener = (isReady: boolean) => setReady(isReady);
    listeners.add(listener);
    void preloadMushafFont().then((loaded) => {
      if (loaded) setReady(true);
    });
    return () => {
      listeners.delete(listener);
    };
  }, []);

  return ready;
}

/**
 * Fast readable fallback font stack used before UthmanicHafs finishes loading
 */
export const MUSHAF_FAST_FALLBACK_FONT =
  "'Amiri', 'Scheherazade New', 'Cairo', 'Tajawal', system-ui, serif";
