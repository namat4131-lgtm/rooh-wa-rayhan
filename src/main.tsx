import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {AppErrorBoundary} from './components/AppErrorBoundary.tsx';
import {
  applyThemeToDocument,
  getSavedColorTheme,
  getSavedNightMode,
} from './utils/themeSystem.ts';
import {initAdaptiveSafeAreaInsets} from './utils/safeAreaInsets.ts';
import './index.css';

if (typeof window !== 'undefined') {
  initAdaptiveSafeAreaInsets();
  applyThemeToDocument(getSavedColorTheme(), getSavedNightMode());
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    const key = 'rwr_chunk_reload_ts';
    const last = Number(sessionStorage.getItem(key) || '0');
    if (Date.now() - last > 15000) {
      sessionStorage.setItem(key, String(Date.now()));
      window.location.reload();
    }
  });

  if ('serviceWorker' in navigator) {
    if (import.meta.env.DEV) {
      navigator.serviceWorker
        .getRegistrations()
        .then((regs) => Promise.all(regs.map((r) => r.unregister())))
        .catch(() => {});
    } else {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js').catch((error) => {
          console.warn('[Ruh & Rihan] Service Worker:', error);
        });
      });
    }
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
