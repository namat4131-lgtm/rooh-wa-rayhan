import type React from 'react';

export type MushafThemeId = 'white' | 'pistachio' | 'cream';

export interface MushafThemeDefinition {
  id: MushafThemeId;
  name: string;
  description: string;
  bg: string;
  outerBg: string;
  ink: string;
  basmalah: string;
  frameOuter: string;
  frameInner: string;
  frameCorner: string;
  frameGreen: string;
  frameGreenInner: string;
  frameMotif: string;
  barBg: string;
  barBorder: string;
  barBtnBg: string;
  metaText: string;
  metaMuted: string;
  metaBg: string;
  metaBorder: string;
  surahBg: string;
  surahBgMid: string;
  surahBorder: string;
  surahAccent: string;
  surahText: string;
  surahCartouche: string;
  floralLeaf: string;
  floralLeafDark: string;
  floralRose: string;
  floralRoseCore: string;
  ayahRing: string;
  ayahFill: string;
  ayahInner: string;
  ayahNum: string;
  highlight: string;
}

export const MUSHAF_THEMES: MushafThemeDefinition[] = [
  {
    id: 'white',
    name: 'أبيض',
    description: 'صفحة بيضاء ناصعة عالية التباين',
    bg: '#FFFFFF',
    outerBg: '#F7F7F5',
    ink: '#121316',
    basmalah: '#17191D',
    frameOuter: '#A6894D',
    frameInner: '#C9B37E',
    frameCorner: '#8F7136',
    frameGreen: '#1B4D32',
    frameGreenInner: '#3E7A58',
    frameMotif: '#9E7B32',
    barBg: 'rgba(247, 246, 242, 0.94)',
    barBorder: '#BFD3C4',
    barBtnBg: '#FFFFFF',
    metaText: '#1D2B22',
    metaMuted: '#4E6154',
    metaBg: '#F4F6F4',
    metaBorder: '#BDD0C2',
    surahBg: '#F6F3EB',
    surahBgMid: '#EFEAD9',
    surahBorder: '#9A7D41',
    surahAccent: '#8C6B29',
    surahText: '#141518',
    surahCartouche: '#FFFFFF',
    floralLeaf: '#6A8D5E',
    floralLeafDark: '#47683E',
    floralRose: '#C66B6B',
    floralRoseCore: '#E8B85C',
    ayahRing: '#9E7B32',
    ayahFill: '#F4E8C6',
    ayahInner: '#FFFFFF',
    ayahNum: '#1A1610',
    highlight: 'rgba(158, 123, 50, 0.18)',
  },
  {
    id: 'pistachio',
    name: 'فستقي فاتح',
    description: 'خلفية فستقية مريحة للبصر (#E3F0D8)',
    bg: '#E3F0D8',
    outerBg: '#D8E8CB',
    ink: '#111810',
    basmalah: '#162014',
    frameOuter: '#5D8047',
    frameInner: '#89AB73',
    frameCorner: '#426430',
    frameGreen: '#174E2B',
    frameGreenInner: '#477D4E',
    frameMotif: '#497338',
    barBg: 'rgba(215, 231, 202, 0.94)',
    barBorder: '#8FB27B',
    barBtnBg: '#EFF7E8',
    metaText: '#18341B',
    metaMuted: '#3E603A',
    metaBg: '#D7E7CA',
    metaBorder: '#8DB077',
    surahBg: '#D3E5C5',
    surahBgMid: '#C6DCB5',
    surahBorder: '#4D733B',
    surahAccent: '#3C642D',
    surahText: '#10190E',
    surahCartouche: '#EFF7E8',
    floralLeaf: '#4D7E45',
    floralLeafDark: '#2E5929',
    floralRose: '#C16E6B',
    floralRoseCore: '#DFB14F',
    ayahRing: '#497338',
    ayahFill: '#CBE0BA',
    ayahInner: '#F1F8EA',
    ayahNum: '#132210',
    highlight: 'rgba(73, 115, 56, 0.20)',
  },
  {
    id: 'cream',
    name: 'كريمي فاتح',
    description: 'ورق كريمي دافئ على طراز مصحف روح وريحان',
    bg: '#FAF5E8',
    outerBg: '#F3EBDA',
    ink: '#16120C',
    basmalah: '#1D170F',
    frameOuter: '#B28F46',
    frameInner: '#D1B87D',
    frameCorner: '#93702B',
    frameGreen: '#1E5236',
    frameGreenInner: '#4A7C59',
    frameMotif: '#B28F46',
    barBg: 'rgba(244, 235, 215, 0.94)',
    barBorder: '#C5B58B',
    barBtnBg: '#FCF8EE',
    metaText: '#263628',
    metaMuted: '#655432',
    metaBg: '#F4EBD7',
    metaBorder: '#C7AE77',
    surahBg: '#F2E7CC',
    surahBgMid: '#E9DAB6',
    surahBorder: '#A47E35',
    surahAccent: '#9A7228',
    surahText: '#15110B',
    surahCartouche: '#FCF8EE',
    floralLeaf: '#6A8E59',
    floralLeafDark: '#476A39',
    floralRose: '#C66A65',
    floralRoseCore: '#E6B754',
    ayahRing: '#A57E2E',
    ayahFill: '#F2E1B5',
    ayahInner: '#FDF9EE',
    ayahNum: '#1C1509',
    highlight: 'rgba(181, 140, 58, 0.22)',
  },
];

export const MUSHAF_THEME_STORAGE_KEY = 'rwr_mushaf_page_theme_v1';

export function isValidMushafThemeId(value: unknown): value is MushafThemeId {
  return value === 'white' || value === 'pistachio' || value === 'cream';
}

export function loadSavedMushafTheme(): MushafThemeId {
  try {
    const saved = localStorage.getItem(MUSHAF_THEME_STORAGE_KEY);
    if (isValidMushafThemeId(saved)) return saved;
  } catch {
    // ignore storage errors
  }
  return 'cream';
}

export function saveMushafTheme(id: MushafThemeId): void {
  try {
    localStorage.setItem(MUSHAF_THEME_STORAGE_KEY, id);
  } catch {
    // ignore storage errors
  }
}

export function getMushafTheme(id: MushafThemeId): MushafThemeDefinition {
  return MUSHAF_THEMES.find((t) => t.id === id) || MUSHAF_THEMES[2];
}

export function getMushafThemeCssVars(id: MushafThemeId): React.CSSProperties {
  const t = getMushafTheme(id);
  return {
    '--mushaf-bg': t.bg,
    '--mushaf-outer-bg': t.outerBg,
    '--mushaf-ink': t.ink,
    '--mushaf-basmalah': t.basmalah,
    '--mushaf-frame-outer': t.frameOuter,
    '--mushaf-frame-inner': t.frameInner,
    '--mushaf-frame-corner': t.frameCorner,
    '--mushaf-frame-green': t.frameGreen,
    '--mushaf-frame-green-inner': t.frameGreenInner,
    '--mushaf-frame-motif': t.frameMotif,
    '--mushaf-bar-bg': t.barBg,
    '--mushaf-bar-border': t.barBorder,
    '--mushaf-bar-btn-bg': t.barBtnBg,
    '--mushaf-meta-text': t.metaText,
    '--mushaf-meta-muted': t.metaMuted,
    '--mushaf-meta-bg': t.metaBg,
    '--mushaf-meta-border': t.metaBorder,
    '--mushaf-surah-bg': t.surahBg,
    '--mushaf-surah-bg-mid': t.surahBgMid,
    '--mushaf-surah-border': t.surahBorder,
    '--mushaf-surah-black': t.surahBorder,
    '--mushaf-surah-accent': t.surahAccent,
    '--mushaf-surah-text': t.surahText,
    '--mushaf-surah-cartouche': t.surahCartouche,
    '--mushaf-floral-leaf': t.floralLeaf,
    '--mushaf-floral-leaf-dark': t.floralLeafDark,
    '--mushaf-floral-rose': t.floralRose,
    '--mushaf-floral-rose-core': t.floralRoseCore,
    '--mushaf-ayah-ring': t.ayahRing,
    '--mushaf-ayah-fill': t.ayahFill,
    '--mushaf-ayah-inner': t.ayahInner,
    '--mushaf-ayah-num': t.ayahNum,
    '--mushaf-highlight': t.highlight,
  } as React.CSSProperties;
}
