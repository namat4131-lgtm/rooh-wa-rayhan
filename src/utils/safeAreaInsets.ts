/**
 * قياس وضبط المساحات الآمنة المتكيّفة (Status Bar & Navigation Bar)
 * يلتقط قيم env(safe-area-inset-*) الفعلية من النظام، ويوفر احتياطاً ذكياً
 * لأجهزة أندرويد الممتدة حتى الحافة (Edge-to-Edge / WebView / PWA / TWA)
 * عندما تُرجع env(safe-area-inset-top/bottom) القيمة 0px رغم تغطية النظام للأطراف.
 */

let initialized = false;
let probeEl: HTMLDivElement | null = null;

function ensureProbeElement(): HTMLDivElement | null {
  if (typeof document === 'undefined') return null;
  if (probeEl && document.documentElement.contains(probeEl)) return probeEl;

  const el = document.createElement('div');
  el.setAttribute('aria-hidden', 'true');
  el.style.cssText = [
    'position:fixed',
    'top:0',
    'left:0',
    'width:0',
    'height:0',
    'visibility:hidden',
    'pointer-events:none',
    'padding-top:env(safe-area-inset-top, 0px)',
    'padding-bottom:env(safe-area-inset-bottom, 0px)',
    'padding-left:env(safe-area-inset-left, 0px)',
    'padding-right:env(safe-area-inset-right, 0px)',
  ].join(';');

  (document.body || document.documentElement).appendChild(el);
  probeEl = el;
  return probeEl;
}

function parsePx(val: string): number {
  const n = Number.parseFloat(val);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export function syncAdaptiveSafeAreaInsets(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const probe = ensureProbeElement();
  const cs = probe ? window.getComputedStyle(probe) : null;

  const nativeTop = cs ? parsePx(cs.paddingTop) : 0;
  const nativeBottom = cs ? parsePx(cs.paddingBottom) : 0;
  const nativeLeft = cs ? parsePx(cs.paddingLeft) : 0;
  const nativeRight = cs ? parsePx(cs.paddingRight) : 0;

  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
  const isAndroid = /Android/i.test(ua);
  const screenH = Math.max(window.screen?.height || 0, window.innerHeight || 0);
  const heightDiff = screenH - (window.innerHeight || 0);

  let top = nativeTop;
  let bottom = nativeBottom;
  const left = nativeLeft;
  const right = nativeRight;

  // في أندرويد Edge-to-Edge / WebView / APK / TWA / PWA المستقل،
  // يغطي المحتوى منطقتي شريط الحالة وشريط التنقل بينما تعود env() بـ 0px.
  // أما المتصفح العادي الذي يظهر فيه شريط العنوان فتكون فيه diff >= 100px فلا نضاعف الحاشية.
  if (isAndroid && screenH > 0 && heightDiff < 72) {
    top = Math.max(nativeTop, 40);
    bottom = Math.max(nativeBottom, heightDiff < 56 ? 56 : 20);
  }

  const rootStyle = document.documentElement.style;
  rootStyle.setProperty('--rwr-safe-top', `${Math.round(top)}px`);
  rootStyle.setProperty('--rwr-safe-bottom', `${Math.round(bottom)}px`);
  rootStyle.setProperty('--rwr-safe-left', `${Math.round(left)}px`);
  rootStyle.setProperty('--rwr-safe-right', `${Math.round(right)}px`);
}

export function initAdaptiveSafeAreaInsets(): void {
  if (typeof window === 'undefined' || initialized) {
    syncAdaptiveSafeAreaInsets();
    return;
  }
  initialized = true;

  syncAdaptiveSafeAreaInsets();

  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(() => syncAdaptiveSafeAreaInsets());
  }

  window.addEventListener('resize', syncAdaptiveSafeAreaInsets, { passive: true });
  window.addEventListener('orientationchange', () => {
    syncAdaptiveSafeAreaInsets();
    window.setTimeout(syncAdaptiveSafeAreaInsets, 180);
  });
  window.visualViewport?.addEventListener('resize', syncAdaptiveSafeAreaInsets, {
    passive: true,
  });
}
