export type AppThemeId = 'night' | 'day' | 'emerald' | 'sky' | 'sand';

export interface AppThemeDefinition {
  id: AppThemeId;
  nameAr: string;
  shortNameAr: string;
  descriptionAr: string;
  isDark: boolean;
  swatchBg: string;
  swatchBorder: string;
  swatchAccent: string;
  metaThemeColor: string;
}

export const APP_THEMES: AppThemeDefinition[] = [
  {
    id: 'night',
    nameAr: 'الوضع الليلي',
    shortNameAr: 'ليلي',
    descriptionAr: 'مظهر ليلي هادئ مريح للعين في الإضاءة الخافتة',
    isDark: true,
    swatchBg: '#12221D',
    swatchBorder: '#D4B775',
    swatchAccent: '#D4B775',
    metaThemeColor: '#0E1A17',
  },
  {
    id: 'day',
    nameAr: 'الوضع النهاري',
    shortNameAr: 'نهاري',
    descriptionAr: 'خلفية كريمية دافئة ومريحة للقراءة النهارية',
    isDark: false,
    swatchBg: '#F8F4EA',
    swatchBorder: '#B89652',
    swatchAccent: '#246A52',
    metaThemeColor: '#1E3F34',
  },
  {
    id: 'emerald',
    nameAr: 'أخضر زمردي هادئ',
    shortNameAr: 'زمردي',
    descriptionAr: 'درجات الزمرد والريحان الهادئة المريحة للبصر',
    isDark: false,
    swatchBg: '#246B55',
    swatchBorder: '#A8D0C0',
    swatchAccent: '#1F6E56',
    metaThemeColor: '#1B4D3E',
  },
  {
    id: 'sky',
    nameAr: 'أزرق سماوي هادئ',
    shortNameAr: 'سماوي',
    descriptionAr: 'درجات الأزرق السماوي الهادئ والسكينة البصرية',
    isDark: false,
    swatchBg: '#2C6A92',
    swatchBorder: '#A8CBE0',
    swatchAccent: '#2A668E',
    metaThemeColor: '#1D3D56',
  },
  {
    id: 'sand',
    nameAr: 'بيج رملي كلاسيكي',
    shortNameAr: 'رملي',
    descriptionAr: 'ألوان الرمل الكلاسيكي والورق الدافئ الهادئ',
    isDark: false,
    swatchBg: '#9B7850',
    swatchBorder: '#DECBB2',
    swatchAccent: '#8A653B',
    metaThemeColor: '#4A3A2B',
  },
];

const THEME_STORAGE_KEY = 'rwr_app_theme_v2';
const LEGACY_NIGHT_KEY = 'ruh_night_mode_v3';

export function isValidAppTheme(value: unknown): value is AppThemeId {
  return (
    value === 'night' ||
    value === 'day' ||
    value === 'emerald' ||
    value === 'sky' ||
    value === 'sand'
  );
}

export function getThemeDefinition(themeId: AppThemeId): AppThemeDefinition {
  return APP_THEMES.find((t) => t.id === themeId) || APP_THEMES[1];
}

export function getStoredAppTheme(): AppThemeId {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (isValidAppTheme(saved)) {
      return saved;
    }
    if (localStorage.getItem(LEGACY_NIGHT_KEY) === 'true') {
      return 'night';
    }
  } catch {}
  return 'day';
}

export function applyAppThemeToDocument(themeId: AppThemeId): void {
  if (typeof document === 'undefined') return;
  const def = getThemeDefinition(themeId);
  const root = document.documentElement;
  root.setAttribute('data-theme', themeId);
  root.classList.toggle('dark', def.isDark);

  const metaTheme = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', def.metaThemeColor);
  }
}

export function saveAppTheme(themeId: AppThemeId): void {
  const def = getThemeDefinition(themeId);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, themeId);
    localStorage.setItem(LEGACY_NIGHT_KEY, String(def.isDark));
  } catch {}
  applyAppThemeToDocument(themeId);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<AppThemeId>('rwr-app-theme-changed', { detail: themeId }));
  }
}
