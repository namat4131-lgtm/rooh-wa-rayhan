export type ColorThemeId = 'rose' | 'blue' | 'green' | 'purple' | 'gold';

export interface ColorThemeOption {
  id: ColorThemeId;
  label: string;
  swatchLight: string;
  swatchDark: string;
}

export const COLOR_THEMES: ColorThemeOption[] = [
  { id: 'rose', label: 'وردي', swatchLight: '#A8566E', swatchDark: '#CF7E96' },
  { id: 'blue', label: 'أزرق', swatchLight: '#2E628E', swatchDark: '#5A94C4' },
  { id: 'green', label: 'أخضر', swatchLight: '#2D6A4F', swatchDark: '#479973' },
  { id: 'purple', label: 'بنفسجي', swatchLight: '#684F94', swatchDark: '#967CC6' },
  { id: 'gold', label: 'ذهبي', swatchLight: '#946F2D', swatchDark: '#C9A255' },
];

const COLOR_THEME_STORAGE_KEY = 'ruh_color_theme_v1';
const NIGHT_MODE_STORAGE_KEY = 'ruh_night_mode_v3';

const VALID_THEMES = new Set<string>(['rose', 'blue', 'green', 'purple', 'gold']);

export function getSavedColorTheme(): ColorThemeId {
  try {
    const saved = localStorage.getItem(COLOR_THEME_STORAGE_KEY);
    if (saved && VALID_THEMES.has(saved)) {
      return saved as ColorThemeId;
    }
  } catch {
    // Ignore storage access failures
  }
  return 'green';
}

export function saveColorTheme(theme: ColorThemeId): void {
  try {
    localStorage.setItem(COLOR_THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage access failures
  }
}

export function getSavedNightMode(): boolean {
  try {
    return localStorage.getItem(NIGHT_MODE_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveNightMode(isNight: boolean): void {
  try {
    localStorage.setItem(NIGHT_MODE_STORAGE_KEY, String(isNight));
  } catch {
    // Ignore storage access failures
  }
}

const HEADER_META_COLORS: Record<ColorThemeId, { light: string; dark: string }> = {
  green: { light: '#E9F1E2', dark: '#0E1612' },
  rose: { light: '#F6EEF0', dark: '#171013' },
  blue: { light: '#ECF2F7', dark: '#0E151C' },
  purple: { light: '#F2EFF8', dark: '#14101C' },
  gold: { light: '#F4EFE2', dark: '#16130E' },
};

export function applyThemeToDocument(colorTheme: ColorThemeId, isNight: boolean): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.setAttribute('data-color-theme', colorTheme);
  root.classList.toggle('dark', isNight);

  const metaColor = isNight
    ? HEADER_META_COLORS[colorTheme].dark
    : HEADER_META_COLORS[colorTheme].light;
  let metaTheme = document.querySelector('meta[name="theme-color"]') as HTMLMetaElement | null;
  if (!metaTheme) {
    metaTheme = document.createElement('meta');
    metaTheme.name = 'theme-color';
    document.head.appendChild(metaTheme);
  }
  metaTheme.content = metaColor;
}
