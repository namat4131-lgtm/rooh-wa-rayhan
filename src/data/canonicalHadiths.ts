export type HadithBookId =
  | 'bukhari'
  | 'muslim'
  | 'abudawud'
  | 'tirmidhi'
  | 'nasai'
  | 'ibnmajah'
  | 'malik'
  | 'ahmad';

export interface CanonicalHadith {
  id: string;
  bookId: HadithBookId;
  bookNameAr: string;
  chapter: string;
  hadithNumber?: number;
  narrator: string;
  matn: string;
  grading: string;
  takhrij: string;
  explanation: string;
  benefits: string[];
  vocabulary?: { word: string; meaning: string }[];
  topic: string;
}

export interface HadithBookMeta {
  id: HadithBookId;
  nameAr: string;
  shortNameAr: string;
  authorAr: string;
  deathYear: string;
  description: string;
}

export const CANONICAL_BOOKS: HadithBookMeta[] = [
  {
    id: 'bukhari',
    nameAr: 'صحيح البخاري',
    shortNameAr: 'صحيح البخاري',
    authorAr: 'الإمام محمد بن إسماعيل البخاري',
    deathYear: '٢٥٦ هـ',
    description: 'حزمة متون مرخصة من Sanadset 650K (CC BY 4.0) — بلا أبواب ولا درجات وبترقيم مصدرها.',
  },
  {
    id: 'muslim',
    nameAr: 'صحيح مسلم',
    shortNameAr: 'صحيح مسلم',
    authorAr: 'الإمام مسلم بن الحجاج النيسابوري',
    deathYear: '٢٦١ هـ',
    description: 'حزمة متون مرخصة من Sanadset 650K (CC BY 4.0) — بلا أبواب ولا درجات وبترقيم مصدرها.',
  },
  {
    id: 'abudawud',
    nameAr: 'سنن أبي داود',
    shortNameAr: 'سنن أبي داود',
    authorAr: 'الإمام سليمان بن الأشعث السجستاني',
    deathYear: '٢٧٥ هـ',
    description: 'حزمة متون مرخصة من Sanadset 650K (CC BY 4.0) — بلا أبواب ولا درجات وبترقيم مصدرها.',
  },
  {
    id: 'tirmidhi',
    nameAr: 'جامع الترمذي',
    shortNameAr: 'الترمذي',
    authorAr: 'الإمام محمد بن عيسى الترمذي',
    deathYear: '٢٧٩ هـ',
    description: 'حزمة متون مرخصة من Sanadset 650K (CC BY 4.0) — بلا أبواب ولا درجات وبترقيم مصدرها.',
  },
  {
    id: 'nasai',
    nameAr: 'سنن النسائي الصغرى',
    shortNameAr: 'النسائي',
    authorAr: 'الإمام أحمد بن شعيب النسائي',
    deathYear: '٣٠٣ هـ',
    description: 'حزمة متن منفصلة من Open-Hadith-Data (ODbL 1.0 + DbCL 1.0) — بلا أبواب ولا درجات وبترقيم مصدرها.',
  },
  {
    id: 'ibnmajah',
    nameAr: 'سنن ابن ماجه',
    shortNameAr: 'ابن ماجه',
    authorAr: 'الإمام محمد بن يزيد بن ماجه القزويني',
    deathYear: '٢٧٣ هـ',
    description: 'حزمة متون مرخصة من Sanadset 650K (CC BY 4.0) — بلا أبواب ولا درجات وبترقيم مصدرها.',
  },
  {
    id: 'malik',
    nameAr: 'موطأ مالك',
    shortNameAr: 'موطأ مالك',
    authorAr: 'إمام دار الهجرة مالك بن أنس',
    deathYear: '١٧٩ هـ',
    description: 'حزمة متون مرخصة من Sanadset 650K (CC BY 4.0) — بلا أبواب ولا درجات وبترقيم مصدرها.',
  },
  {
    id: 'ahmad',
    nameAr: 'مسند أحمد',
    shortNameAr: 'مسند أحمد',
    authorAr: 'الإمام أحمد بن حنبل الشيباني',
    deathYear: '٢٤١ هـ',
    description: 'حزمة متون مرخصة من Sanadset 650K (CC BY 4.0) — مقسّمة إلى 8 أجزاء موثقة بـ SHA-256، بلا أبواب ولا درجات.',
  },
];

/**
 * أُزيلت البيانات القديمة المنسوخة من الحزمة بأمر المالك.
 * الأحاديث المتاحة الآن هي حزم المتون المرخصة القابلة للتنزيل عند الطلب عبر licensedHadithService.ts فقط.
 */
export const CANONICAL_HADITHS: CanonicalHadith[] = [];

const FAVORITE_HADITHS_KEY = 'rwr_favorite_hadiths_v1';

let favoriteHadithIdsMemory: string[] = [];

export function getFavoriteHadithIds(): string[] {
  try {
    const raw = localStorage.getItem(FAVORITE_HADITHS_KEY);
    if (raw) {
      favoriteHadithIdsMemory = JSON.parse(raw);
    }
  } catch {
    // بيئة بلا localStorage (اختبارات/خادم): نحتفظ بالمفضلة في الذاكرة
  }
  return [...favoriteHadithIdsMemory];
}

export function toggleFavoriteHadith(hadithId: string): string[] {
  const current = getFavoriteHadithIds();
  const exists = current.includes(hadithId);
  const updated = exists ? current.filter((id) => id !== hadithId) : [...current, hadithId];
  favoriteHadithIdsMemory = updated;
  try {
    localStorage.setItem(FAVORITE_HADITHS_KEY, JSON.stringify(updated));
  } catch {}
  return updated;
}

export function getHadithOfTheDay(): CanonicalHadith | null {
  return null;
}
