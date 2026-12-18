export type ViewType = 
  | 'home' 
  | 'quran' 
  | 'quran-mushaf' 
  | 'prayer' 
  | 'qibla' 
  | 'adhkar' 
  | 'adhkar-sleep' 
  | 'tasbih' 
  | 'feelings' 
  | 'khitma' 
  | 'reciters' 
  | 'ruqyah' 
  | 'kids' 
  | 'quiz' 
  | 'dhikr-group' 
  | 'channels'
  | 'hadith-encyclopedia'
  | 'islamic-library'
  | 'profile'
  | 'settings'
  | 'auth'
  | 'about'
  | 'owner';

export type Theme = 'dark' | 'light';
export type Language = 'ar' | 'en' | 'tr' | 'ku';

export interface SurahMeta {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: 'Meccan' | 'Medinan';
  juzStart: number;
  pageStart: number;
}

export interface Ayah {
  number: number;
  numberInSurah: number;
  text: string;
  translation?: string;
  tafsir?: {
    muyassar?: string;
    ibnKathir?: string;
    saadi?: string;
  };
  audio?: string;
}

export interface RiwayahItem {
  id: string;
  name: string;
  readerName: string;
  isDefault?: boolean;
  description: string;
}

export interface QariSchool {
  id: string;
  name: string;
  title: string;
  period: string;
  riwayahs: RiwayahItem[];
}

export interface Reciter {
  id: string;
  name: string;
  style: 'مرتل' | 'مجود' | 'معلم';
  server: string;
  everyAyahFolder?: string;
  photo?: string;
  country: string;
  riwayahId?: string;
  riwayahName?: string;
  moshafId?: string;
  surahNumbers?: number[];
}

export type DhikrCategoryId =
  | 'morning'
  | 'evening'
  | 'sleep'
  | 'wake'
  | 'after-prayer'
  | 'in-prayer'
  | 'wudu'
  | 'mosque'
  | 'home'
  | 'food'
  | 'travel'
  | 'restroom'
  | 'distress'
  | 'istighfar'
  | 'ruqyah'
  | 'quranic'
  | 'various';

export type HadithGrade = 
  | 'قرآن كريم'
  | 'متفق عليه'
  | 'صحيح'
  | 'حسن صحيح'
  | 'حسن'
  | 'مختلف في تصحيحه'
  | 'صيغة دعاء وصلاة على النبي ﷺ';

export interface DhikrItem {
  id: string;
  category: DhikrCategoryId;
  subCategory?: 'أدعية من القرآن الكريم' | 'أدعية من السنة النبوية';
  topic?: string;          // موضوع الدعاء أو مناسبته المختصرة دون تكرار نص الذكر
  title?: string;
  text: string;
  count: number;
  source: string;          // المصدر المباشر أسفل الذكر
  sourceBook: string;      // اسم الكتاب التفصيلي
  hadithNumber?: string;   // رقم الحديث أو رقم الآية
  surahInfo?: string;      // اسم السورة ورقم الآية إن كان قرآناً
  narrator?: string;       // اسم الصحابي الراوي
  grade: HadithGrade;      // درجة الحديث
  takhrijDetails: string;  // تفاصيل التخريج والحكم الشرعي ومرجع حصن المسلم
  virtue?: string;         // الفضل الثابت بالحديث الصحيح
  timingType?: 'مقيّد بوقت' | 'مقيّد بمناسبة' | 'دعاء مطلق';
  audioUrl?: string;       // رابط ملف صوتي اختياري
  audioUrls?: string[];    // قائمة روابط التلاوة الكاملة للآيات أو السور المتعددة
  order?: number;          // ترتيب الذكر داخل القسم
  isActive?: boolean;      // تفعيل أو إخفاء الذكر في لوحة الإدارة
}

export interface FeelingCategory {
  id: string;
  title: string;
  subtitle?: string;
  iconUrl?: string;
  emoji: string;
  color: string;
  description: string;
  quranVerse: {
    ayahText: string;
    surah: string;
    verseNumber: number | string;
    explanation: string;
  };
  hadith: {
    text: string;
    narrator: string;
  };
  dua: {
    text: string;
    source: string;
  };
  spiritualSteps: string[];
}

export interface PrayerTimeData {
  fajr: string;
  sunrise: string;
  dhuhr: string;
  asr: string;
  maghrib: string;
  isha: string;
  qiyam: string;
  nextPrayer: string;
  timeRemaining: string;
}

export interface KhatmaPlan {
  totalDays: number;
  currentPage: number;
  totalPages: number;
  dailyTargetPages: number;
  startDate: string;
  lastReadDate?: string;
  completedKhatmas: number;
}

export interface QuizQuestion {
  id: string;
  category: string;
  question: string;
  options: string[];
  correctIndex: number;
  correctAnswerText?: string;
  explanation: string;
  source?: string;
  difficulty?: 'easy' | 'medium' | 'hard';
  audience?: 'kids' | 'adults' | 'both' | 'quiz';
  level?: 'l1' | 'l2' | 'l3' | 'l4';
}

export interface DhikrCampaign {
  id: string;
  title: string;
  description: string;
  dhikrText: string;
  targetCount: number;
  currentCount: number;
  participants: number;
  badge: string;
}

export interface KidStory {
  id: string;
  prophet: string;
  title: string;
  summary: string;
  content: string[];
  lesson: string;
}
