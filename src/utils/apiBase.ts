/**
 * API origin resolver for Web vs Capacitor (Android/iOS native WebView).
 *
 * Inside Capacitor, relative `/api/...` requests hit the local bundled WebView origin
 * (`https://localhost` / `capacitor://localhost`) which has no backend server.
 * We automatically resolve every `/api/...` path to the live production origin
 * `https://turjumanquran-1448.ai.studio/api/...`.
 */

export const LIVE_API_ORIGIN = 'https://turjumanquran-1448.ai.studio';

interface CapacitorGlobalLike {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
  platform?: string;
}

export function isCapacitorNativeApp(win: Window | undefined = typeof window !== 'undefined' ? window : undefined): boolean {
  if (!win) return false;

  const cap = (win as unknown as { Capacitor?: CapacitorGlobalLike }).Capacitor;
  if (cap) {
    try {
      if (typeof cap.isNativePlatform === 'function' && cap.isNativePlatform()) {
        return true;
      }
      if (typeof cap.getPlatform === 'function') {
        const plat = cap.getPlatform();
        if (plat === 'android' || plat === 'ios') return true;
      }
      if (cap.platform === 'android' || cap.platform === 'ios') {
        return true;
      }
    } catch {
      // fall through to location inspection
    }
  }

  try {
    const loc = win.location;
    if (!loc) return false;
    const protocol = (loc.protocol || '').toLowerCase();
    if (protocol === 'capacitor:' || protocol === 'ionic:' || protocol === 'file:') {
      return true;
    }
    // Capacitor Android WebView serves local bundled assets from https://localhost or http://localhost (no port)
    const hostname = (loc.hostname || '').toLowerCase();
    const port = loc.port || '';
    if ((hostname === 'localhost' || hostname === '127.0.0.1') && port === '') {
      return true;
    }
  } catch {
    // ignore
  }

  return false;
}

export function getApiBaseOrigin(win?: Window): string {
  return isCapacitorNativeApp(win) ? LIVE_API_ORIGIN : '';
}

/**
 * Resolves a relative `/api/...` path to an absolute live URL when running inside Capacitor,
 * while preserving same-origin relative URLs on normal web deployments.
 */
export function apiUrl(pathOrUrl: string, win?: Window): string {
  if (!pathOrUrl) return pathOrUrl;
  if (/^https?:\/\//i.test(pathOrUrl)) {
    return pathOrUrl;
  }
  const normalizedPath = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  const origin = getApiBaseOrigin(win);
  return origin ? `${origin}${normalizedPath}` : normalizedPath;
}

/**
 * Formats integer counts with Western digits and comma thousands separators (e.g. `200,715`)
 * for clean, non-truncated LTR rendering across all WebViews and browsers.
 */
export function formatCountLtr(value: number | null | undefined): string {
  const num = Number(value);
  if (!Number.isFinite(num)) return '0';
  return Math.round(num).toLocaleString('en-US');
}
