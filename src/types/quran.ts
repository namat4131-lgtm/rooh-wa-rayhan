export interface SurahMeta {
  number: number;
  name: string;
  fullName: string;
  englishName: string;
  englishTranslation: string;
  revelationType: 'مكية' | 'مدنية';
  revelationTypeEn?: string;
  numberOfAyahs: number;
  startPage: number;
  startJuz: number;
}

export interface PageMeta {
  page: number;
  juz: number;
  surahNumber: number;
  surahName: string;
  surahsDisplay: string;
  firstAyah: number;
  lastAyah: number;
  ayahsCount: number;
}

export interface JuzMeta {
  juzNumber: number;
  name: string;
  startPage: number;
  surahName: string;
  surahNumber: number;
  firstAyah: number;
}

export interface PageTafsirItem {
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  ayahText: string;
  tafsir: string;
}

export interface Reciter {
  id: string;
  name: string;
  subname: string;
  category?: 'popular' | 'haramain' | 'pages' | 'mujawwad' | 'classic';
  moshafType?: string;
  type: 'page' | 'surah';
  getPageAudioUrl: (pageNumber: number, surahNumber?: number) => string;
  getAyahAudioUrl?: (surahNumber: number, ayahNumber: number) => string;
}

export interface Bookmark {
  pageNumber: number;
  surahName: string;
  juzNumber: number;
  timestamp: number;
  title?: string;
  note?: string;
}

export interface PrayerTimeItem {
  id: string;
  nameAr: string;
  nameEn: string;
  timeStr: string; // HH:MM
  timestamp: number;
  isNext: boolean;
  isPast: boolean;
}

export interface DhikrItem {
  id: string;
  category: 'morning' | 'evening' | 'sleep' | 'wake' | 'after_prayer' | 'general';
  text: string;
  count: number;
  fadl?: string;
  source?: string;
}

export interface HadithItem {
  id: string;
  category: string;
  text: string;
  rawi: string;
  source: string;
  explanation?: string;
}

export interface SeerahChapter {
  id: string;
  title: string;
  period: string;
  summary: string;
  content: string[];
}

export interface AyahData {
  number: number;
  text: string;
  numberInSurah?: number;
  juz: number;
  page: number;
  hizbQuarter?: number;
}

export interface QuranSurah {
  number: number;
  name: string;
  englishName?: string;
  englishTranslation?: string;
  revelationType?: string;
  ayahs: AyahData[];
}
