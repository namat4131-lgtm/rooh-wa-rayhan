/**
 * أدوات تسوية وبحث نصوص القرآن الكريم ومقارنة التسميع الصوتي
 */

export interface SearchResult {
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  page: number;
  juz: number;
  text: string;
}

export interface WordDiff {
  canonicalWord: string;
  spokenWord?: string;
  status: 'correct' | 'missing' | 'wrong';
}

export interface SpeechTestResult {
  accuracy: number;
  correctCount: number;
  totalCount: number;
  words: WordDiff[];
  transcription: string;
}

/**
 * تسوية النص العربي للبحث والمقارنة بإزالة التشكيل وتوحيد الألفات والياءات
 */
export function normalizeArabic(text: string): string {
  if (!text) return '';
  return text
    // إزالة الياء الصغيرة العثمانية (مثل إِبْرَٰهِـۧمَ)
    .replace(/\u0640\u06E7/g, 'ي')
    .replace(/\u06E7/g, 'ي')
    .replace(/\u06E5/g, 'و')
    .replace(/\u06E6/g, 'ي')
    // إزالة التشكيل القرآني وعلامات الوقف والتجويد
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    // إزالة التطويل (الكشيدة)
    .replace(/\u0640/g, '')
    // توحيد الألفات
    .replace(/[إأآٱٲٳ]/g, 'ا')
    // توحيد التاء المربوطة
    .replace(/ة/g, 'ه')
    // توحيد الياء والألف المقصورة
    .replace(/[ى]/g, 'ي')
    // توحيد الهمزات المتطرفة والمتوسطة
    .replace(/[ؤئ]/g, 'ء')
    // تنظيف المسافات الزائدة
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * تسوية النص العربي للبحث داخل الرسم العثماني مع الإبقاء المؤقت على الألف الخنجرية (\u0670)
 * لمطابقة الكلمات التي تختلف إملائيًا بين الرسم العثماني والإملاء الحديث
 * (مثل: ٱلصَّٰبِرِينَ ↔ الصابرين، ٱلصَّلَوٰةِ ↔ الصلاة، ذَٰلِكَ ↔ ذلك، يَٰٓأَيُّهَا ↔ يا أيها).
 */
export function normalizeArabicForQuranSearch(text: string): string {
  if (!text) return '';
  return text
    .replace(/\u0640\u06E7/g, 'ي')
    .replace(/\u06E7/g, 'ي')
    .replace(/\u06E5/g, 'و')
    .replace(/\u06E6/g, 'ي')
    .replace(/[\u0610-\u061A\u064B-\u065F\u06D6-\u06E4\u06E8-\u06ED\u0640]/g, '')
    .replace(/[إأآٱٲٳ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[ؤئ]/g, 'ء')
    .replace(/ءا/g, 'ا')
    .replace(/[0-9٠-٩﴿﴾()\[\]{}«»،؛:.؟!,]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeRegExpChar(ch: string): string {
  return ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function compileQuranSearchRegex(query: string): RegExp | null {
  const base = normalizeArabicForQuranSearch(query);
  const q = base.replace(/\u0670/g, 'ا').replace(/\s+/g, ' ').trim();
  if (!q || q.length < 2) return null;

  let pattern = '';
  for (let i = 0; i < q.length; i += 1) {
    const ch = q[i];
    if (ch === ' ') {
      // السماح بعدم وجود مسافة بعد «يا» لمطابقة «يَٰٓأَيُّهَا» عند البحث عن «يا أيها»
      if (i >= 2 && q[i - 2] === 'ي' && q[i - 1] === 'ا') {
        pattern += '\\s*';
      } else {
        pattern += '\\s+';
      }
    } else if (ch === 'ا') {
      pattern += '(?:و\\u0670|ا|\\u0670)';
    } else {
      pattern += `${escapeRegExpChar(ch)}\\u0670?`;
    }
  }
  return new RegExp(pattern);
}

import { getUnifiedQuranData } from './quranDataProvider';

export async function getQuranData(): Promise<any[]> {
  return getUnifiedQuranData();
}

/**
 * بحث سريع في كافة آيات القرآن الكريم مع دعم كامل للرسم العثماني والإملاء الحديث
 */
export async function searchQuran(query: string, maxResults = 40): Promise<SearchResult[]> {
  const regex = compileQuranSearchRegex(query);
  if (!regex) return [];

  const surahs = await getQuranData();
  const results: SearchResult[] = [];

  for (const surah of surahs) {
    if (!surah.ayahs) continue;
    for (const ayah of surah.ayahs) {
      const cleanAyah = normalizeArabicForQuranSearch(ayah.text);
      if (regex.test(cleanAyah)) {
        results.push({
          surahNumber: surah.number,
          surahName: surah.name,
          ayahNumber: ayah.number,
          page: ayah.page,
          juz: ayah.juz,
          text: ayah.text
        });

        if (results.length >= maxResults) {
          return results;
        }
      }
    }
  }

  return results;
}

/**
 * مقارنة التسميع الصوتي بنص الآية الحقيقية كلمة بكلمة
 */
export function compareRecitation(canonicalAyahText: string, spokenText: string): SpeechTestResult {
  const normCanonical = normalizeArabic(canonicalAyahText);
  const normSpoken = normalizeArabic(spokenText);

  // إزالة علامات ترقيم الآيات وأرقامها
  const cleanCanonical = normCanonical.replace(/[0-9٠-٩﴿﴾()]/g, '');
  const cleanSpoken = normSpoken.replace(/[0-9٠-٩﴿﴾()]/g, '');

  const canonicalWords = cleanCanonical.split(/\s+/).filter(Boolean);
  const spokenWords = cleanSpoken.split(/\s+/).filter(Boolean);

  const diffWords: WordDiff[] = [];
  let correctCount = 0;

  for (let i = 0; i < canonicalWords.length; i++) {
    const expected = canonicalWords[i];
    const spoken = spokenWords[i];

    if (!spoken) {
      diffWords.push({
        canonicalWord: expected,
        status: 'missing'
      });
    } else if (spoken === expected || levenshteinDistance(spoken, expected) <= 1) {
      diffWords.push({
        canonicalWord: expected,
        spokenWord: spoken,
        status: 'correct'
      });
      correctCount++;
    } else {
      diffWords.push({
        canonicalWord: expected,
        spokenWord: spoken,
        status: 'wrong'
      });
    }
  }

  const total = canonicalWords.length;
  const accuracy = total > 0 ? Math.round((correctCount / total) * 100) : 0;

  return {
    accuracy,
    correctCount,
    totalCount: total,
    words: diffWords,
    transcription: spokenText
  };
}

/**
 * قياس التقارب الإملائي للكلمات المتشابهة في النطق
 */
function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));

  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
      }
    }
  }

  return dp[m][n];
}
