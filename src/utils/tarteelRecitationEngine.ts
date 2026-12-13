/**
 * Tarteel-style Quran Recitation Matching Engine (100% Free, Client-Side)
 * - Normalizes Uthmani Quran script vs standard Arabic Speech-to-Text (ASR) output
 * - Matches spoken words sequentially against the target Ayah
 * - Detects mismatches immediately and pinpoints the exact word position for correction
 */

const TARTEEL_LAST_PAGE_STORAGE_KEY = 'nur_tarteel_last_page';
const TARTEEL_COLOR_MODE_STORAGE_KEY = 'nur_tarteel_color_mode';

export type TarteelColorMode = 'highlighted' | 'natural';

// Pure Quranic pause/ornament symbols that are not spoken words
const NON_WORD_SYMBOLS_RE = /^[\u06D6-\u06ED\u06DD\u06DE\u06E9\u0600-\u0605\u0610-\u061A\u064B-\u065F\u0670\u0660-\u0669\u06F0-\u06F9\d()﴿﴾[\].,،؛:!؟\-ـ\s]+$/;

// Common Uthmani script -> standard Arabic ASR spelling equivalences
const UTHMANI_TO_STANDARD_MAP: Record<string, string> = {
  الصلوة: 'الصلاة',
  صلوة: 'صلاة',
  الزكوة: 'الزكاة',
  زكوة: 'زكاة',
  الحيوة: 'الحياة',
  حيوة: 'حياة',
  الربوا: 'الربا',
  الغدوة: 'الغداة',
  مشكوة: 'مشكاة',
  النجوة: 'النجاة',
  الرحمن: 'الرحمان',
  ذلك: 'ذالك',
  ذلكم: 'ذالكم',
  ذلكما: 'ذالكما',
  هذا: 'هاذا',
  هذه: 'هاذه',
  هؤلاء: 'هاؤلاء',
  هولاء: 'هاؤلاء',
  لكن: 'لاكن',
  ولكن: 'ولاكن',
  اله: 'الاه',
  الها: 'الاها',
  الهكم: 'الاهكم',
  السموات: 'السماوات',
  سموات: 'سماوات',
  اولئك: 'اولائك',
  اوليك: 'اولائك',
  العلمين: 'العالمين',
  العالمين: 'العالمين',
  الكتب: 'الكتاب',
  الكتاب: 'الكتاب',
  كتب: 'كتاب',
  الملئكة: 'الملائكة',
  المليكة: 'الملائكة',
  ابرهيم: 'ابراهيم',
  اسمعيل: 'اسماعيل',
  اسحق: 'اسحاق',
  سليمن: 'سليمان',
  هرون: 'هارون',
  لقمن: 'لقمان',
  عمرن: 'عمران',
  سبحن: 'سبحان',
  الشيطن: 'الشيطان',
  القران: 'القران',
  يايها: 'ياايها',
  يأيها: 'ياايها',
  يموسى: 'ياموسى',
  يعيسى: 'ياعيسى',
  يقوم: 'ياقوم',
  يرب: 'يارب',
  والنهار: 'والنهار',
  موسى: 'موسى',
  عيسى: 'عيسى',
  هدى: 'هدى',
  ان: 'ان',
  انا: 'انا',
  الله: 'الله',
  لله: 'لله'
};

/**
 * Strip all Arabic diacritics, Uthmani dagger alif / tajweed marks, and normalize letter variants
 * so Uthmani script and Web Speech API Arabic transcripts align cleanly.
 */
export function normalizeArabicForTarteel(raw: string): string {
  if (!raw) return '';
  let s = raw
    // Replace alef wasla (ٱ) with plain alef
    .replace(/\u0671/g, 'ا')
    // Remove small high/low Quranic marks, waqf signs, tatweel, and all harakat/tashkeel
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF\u0640\u06DD\u06DE\u06E9\uFD3E\uFD3F]/g, '')
    // Normalize alef variants
    .replace(/[أإآٱ]/g, 'ا')
    // Normalize ta marbuta -> ha (ASR frequently alternates ة / ه)
    .replace(/ة/g, 'ه')
    // Normalize alif maqsura -> ya
    .replace(/ى/g, 'ي')
    // Normalize hamza carriers
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ء/g, '')
    // Keep only Arabic letters and whitespace
    .replace(/[^\u0621-\u064A\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Apply word-level Uthmani -> standard ASR canonicalization
  if (!s) return '';
  return s
    .split(' ')
    .map((word) => {
      const mapped = UTHMANI_TO_STANDARD_MAP[word];
      if (mapped) {
        return mapped
          .replace(/[أإآٱ]/g, 'ا')
          .replace(/ة/g, 'ه')
          .replace(/ى/g, 'ي')
          .replace(/ؤ/g, 'و')
          .replace(/ئ/g, 'ي')
          .replace(/ء/g, '');
      }
      return word;
    })
    .join(' ');
}

export interface TokenizedAyahWord {
  display: string;
  normalized: string;
}

/**
 * Split an Ayah into displayable Uthmani tokens paired with their normalized forms,
 * skipping standalone waqf/pause ornaments that are not pronounced as separate words.
 */
export function tokenizeAyahWords(ayahText: string): TokenizedAyahWord[] {
  if (!ayahText) return [];
  const rawTokens = ayahText.trim().split(/\s+/).filter(Boolean);
  const result: TokenizedAyahWord[] = [];

  for (const tok of rawTokens) {
    if (NON_WORD_SYMBOLS_RE.test(tok)) {
      // Attach trailing pause sign to previous display token so Uthmani appearance stays faithful
      if (result.length > 0) {
        result[result.length - 1].display = `${result[result.length - 1].display} ${tok}`;
      }
      continue;
    }
    const norm = normalizeArabicForTarteel(tok);
    if (!norm) {
      if (result.length > 0) {
        result[result.length - 1].display = `${result[result.length - 1].display} ${tok}`;
      }
      continue;
    }
    result.push({ display: tok, normalized: norm });
  }

  return result;
}

function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  let prev = new Array<number>(n + 1);
  let curr = new Array<number>(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;

  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    const chA = a.charCodeAt(i - 1);
    for (let j = 1; j <= n; j++) {
      const cost = chA === b.charCodeAt(j - 1) ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    const tmp = prev;
    prev = curr;
    curr = tmp;
  }
  return prev[n];
}

export function wordsMatchTarteel(spokenNorm: string, expectedNorm: string): boolean {
  if (!spokenNorm || !expectedNorm) return false;
  if (spokenNorm === expectedNorm) return true;

  // Handle common silent prefix / conjunction merge (e.g. "يا ايها" vs "ياايها" or "و" attached/split)
  if (
    expectedNorm.length >= 4 &&
    spokenNorm.length >= 4 &&
    (expectedNorm.includes(spokenNorm) || spokenNorm.includes(expectedNorm))
  ) {
    const ratio = Math.min(spokenNorm.length, expectedNorm.length) / Math.max(spokenNorm.length, expectedNorm.length);
    if (ratio >= 0.72) return true;
  }

  const maxLen = Math.max(spokenNorm.length, expectedNorm.length);
  const dist = levenshteinDistance(spokenNorm, expectedNorm);
  const similarity = 1 - dist / maxLen;

  // Short words (1-3 letters): require strict match (allow 1 char diff only for 3-letter words like الهمزة/الألف)
  if (maxLen <= 2) return dist === 0;
  if (maxLen === 3) return dist <= 1 && (spokenNorm[0] === expectedNorm[0] || spokenNorm[spokenNorm.length - 1] === expectedNorm[expectedNorm.length - 1]);
  // Medium/long words (4+ letters): allow natural Uthmani/ASR vowel differences (e.g., dropped silent alef)
  return similarity >= 0.68;
}

export interface TarteelMatchEvaluation {
  matchedWordCount: number;
  totalWords: number;
  ayahCompleted: boolean;
  hasError: boolean;
  errorWordIndex: number | null;
  expectedWord: string | null;
  spokenWord: string | null;
}

/**
 * Evaluate a newly spoken chunk (interim or final) against the current Ayah starting from `currentWordIndex`.
 * - Advances word-by-word when spoken words match the expected sequence.
 * - Flags an error immediately when `isFinal` (or when >= 2 consecutive unmatched words are heard)
 *   so the user gets immediate visual feedback without interrupting mid-syllable.
 */
export function evaluateRecitationAgainstAyah(
  spokenRaw: string,
  ayahTokens: TokenizedAyahWord[],
  currentWordIndex: number,
  isFinal: boolean
): TarteelMatchEvaluation {
  const totalWords = ayahTokens.length;
  if (totalWords === 0) {
    return {
      matchedWordCount: 0,
      totalWords: 0,
      ayahCompleted: true,
      hasError: false,
      errorWordIndex: null,
      expectedWord: null,
      spokenWord: null
    };
  }

  const spokenNormFull = normalizeArabicForTarteel(spokenRaw);
  if (!spokenNormFull) {
    return {
      matchedWordCount: currentWordIndex,
      totalWords,
      ayahCompleted: currentWordIndex >= totalWords,
      hasError: false,
      errorWordIndex: null,
      expectedWord: null,
      spokenWord: null
    };
  }

  const spokenWords = spokenNormFull.split(' ').filter(Boolean);
  let targetIdx = Math.max(0, Math.min(currentWordIndex, totalWords));
  let consecutiveMismatches = 0;
  let firstErrorSpoken: string | null = null;
  let firstErrorTargetIdx: number | null = null;

  // Handle when ASR repeats words from earlier in the same Ayah: find best alignment offset
  let spokenCursor = 0;
  if (targetIdx > 0 && spokenWords.length > 0) {
    // Check if the start of spokenWords matches an earlier word in the ayah and catches up to targetIdx
    for (let back = Math.max(0, targetIdx - spokenWords.length); back < targetIdx; back++) {
      if (wordsMatchTarteel(spokenWords[0], ayahTokens[back].normalized)) {
        let k = 0;
        while (
          k < spokenWords.length &&
          back + k < totalWords &&
          wordsMatchTarteel(spokenWords[k], ayahTokens[back + k].normalized)
        ) {
          k++;
        }
        if (back + k >= targetIdx) {
          targetIdx = back + k;
          spokenCursor = k;
          break;
        }
      }
    }
  }

  while (spokenCursor < spokenWords.length && targetIdx < totalWords) {
    const sw = spokenWords[spokenCursor];
    const expected = ayahTokens[targetIdx].normalized;

    // 1. Direct 1-to-1 match
    if (wordsMatchTarteel(sw, expected)) {
      targetIdx++;
      spokenCursor++;
      consecutiveMismatches = 0;
      firstErrorSpoken = null;
      firstErrorTargetIdx = null;
      continue;
    }

    // 2. Two spoken words merged into one Uthmani word (e.g. "يا أيها" vs "يأيها")
    if (spokenCursor + 1 < spokenWords.length) {
      const mergedSpoken = `${sw}${spokenWords[spokenCursor + 1]}`;
      if (wordsMatchTarteel(mergedSpoken, expected)) {
        targetIdx++;
        spokenCursor += 2;
        consecutiveMismatches = 0;
        firstErrorSpoken = null;
        firstErrorTargetIdx = null;
        continue;
      }
    }

    // 3. One spoken word spanning two short Uthmani words (e.g. "من ما" -> "مما", "إن لا" -> "ألا")
    if (targetIdx + 1 < totalWords) {
      const mergedExpected = `${expected}${ayahTokens[targetIdx + 1].normalized}`;
      if (wordsMatchTarteel(sw, mergedExpected)) {
        targetIdx += 2;
        spokenCursor++;
        consecutiveMismatches = 0;
        firstErrorSpoken = null;
        firstErrorTargetIdx = null;
        continue;
      }
    }

    // 4. Look ahead 1 word in spoken stream (ASR filler/echo) if next spoken matches current expected
    if (
      spokenCursor + 1 < spokenWords.length &&
      wordsMatchTarteel(spokenWords[spokenCursor + 1], expected)
    ) {
      spokenCursor++;
      continue;
    }

    // Genuine mismatch at targetIdx
    if (firstErrorTargetIdx === null) {
      firstErrorTargetIdx = targetIdx;
      firstErrorSpoken = sw;
    }
    consecutiveMismatches++;
    spokenCursor++;
  }

  const ayahCompleted = targetIdx >= totalWords;
  // Trigger error immediately on final transcript mismatch, or when 2+ wrong words are spoken in interim
  const hasError =
    !ayahCompleted &&
    firstErrorTargetIdx !== null &&
    (isFinal || consecutiveMismatches >= 2);

  return {
    matchedWordCount: targetIdx,
    totalWords,
    ayahCompleted,
    hasError,
    errorWordIndex: hasError ? firstErrorTargetIdx : null,
    expectedWord:
      hasError && firstErrorTargetIdx !== null
        ? ayahTokens[firstErrorTargetIdx].display
        : null,
    spokenWord: hasError ? firstErrorSpoken : null
  };
}

export function saveLastTarteelPage(page: number): void {
  if (!Number.isInteger(page) || page < 1 || page > 604) return;
  try {
    localStorage.setItem(TARTEEL_LAST_PAGE_STORAGE_KEY, String(page));
  } catch {
    // ignore storage quota errors
  }
}

export function getLastTarteelPage(): number | null {
  try {
    const raw = localStorage.getItem(TARTEEL_LAST_PAGE_STORAGE_KEY);
    if (!raw) return null;
    const num = Number(raw);
    if (Number.isInteger(num) && num >= 1 && num <= 604) return num;
  } catch {
    // ignore
  }
  return null;
}

export function getTarteelColorMode(): TarteelColorMode {
  try {
    const raw = localStorage.getItem(TARTEEL_COLOR_MODE_STORAGE_KEY);
    if (raw === 'natural' || raw === 'highlighted') return raw;
  } catch {
    // ignore
  }
  return 'highlighted';
}

export function saveTarteelColorMode(mode: TarteelColorMode): void {
  try {
    localStorage.setItem(TARTEEL_COLOR_MODE_STORAGE_KEY, mode);
  } catch {
    // ignore storage quota errors
  }
}
