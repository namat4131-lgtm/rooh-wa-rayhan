/**
 * Global Arabic & Islamic Text Sanitizer for «ترجمان القرآن»
 *
 * Removes extraneous decorative circles (◉, ◎, ●, ○, ◌, ◍, ◯, ⚪, ⚫, ⦁, ⦿, ⦾, •, etc.),
 * geometric dingbats, HTML entities/tags, and orphan combining marks that cause dotted/filled
 * circles to appear next to or inside Arabic words (e.g. «به◉» or «به◌»).
 *
 * Strictly preserves:
 * - All original Arabic letters, words, and standard Tashkeel / Diacritics (\u064B-\u065F, \u0670, \u0671)
 * - Authentic Quranic Waqf / stop signs (\u06D6-\u06DC: ۖ ۗ ۘ ۙ ۚ ۛ ۜ)
 * - Authentic Quranic Uthmani marks in Quran text (\u06DD ۝, \u06DE ۞, \u06DF-\u06E9, \u06EA-\u06ED)
 * - Arabic & Western numerals, verse numbers, Surah symbols, and standard Arabic punctuation
 *   (، ؛ ؟ . : ! « » ( ) [ ] ﴿ ﴾ — -)
 */

// Extraneous geometric circles, bullets, boxes, stars, floral dingbats & replacement chars
// NEVER includes any Arabic block (U+0600–U+06FF) or Arabic Presentation Forms (U+FB50–U+FDFF / U+FE70–U+FEFF)
const EXTRANEOUS_DECORATIVE_SYMBOLS_RE =
  /[\u25A0-\u25FF\u26AA\u26AB\u2981\u29BE\u29BF\u2B24\u2B58\u2022\u2023\u2043\u2219\u2218\u2299\u229A\u229B\u2726-\u274B\uFFFD\uFEFF\u200B]/g;

// Uthmani-Mushaf-only combining marks that do not exist in standard Arabic UI sans-serif fonts (Cairo/Tajawal)
// and therefore render as a dotted/filled circle (◌ / ◉) inside Tafsir, Translations, Hadiths, and Explanations.
// Note: Standard Tashkeel (\u064B-\u065F, \u0670) and authentic Waqf stop signs (\u06D6-\u06DC: ۖ ۗ ۘ ۙ ۚ ۛ ۜ) are KEPT!
const PROSE_UNSUPPORTED_MUSHAF_CIRCLES_RE =
  /[\u06DF\u06E0\u06E2\u06E3\u06E4\u06E5\u06E6\u06E7\u06E8\u06EA\u06EB\u06EC\u06ED\u065C]/g;

/**
 * Decode named & numeric HTML entities (including hex/decimal encoded decorative circles like &#9673; / &#x25C9;)
 */
export function decodeHtmlEntities(raw: string): string {
  if (!raw) return '';
  return raw
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const cp = parseInt(hex, 16);
      return Number.isFinite(cp) && cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : '';
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const cp = parseInt(dec, 10);
      return Number.isFinite(cp) && cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : '';
    })
    .replace(/&nbsp;/gi, ' ')
    .replace(/&quot;/gi, '"')
    .replace(/&apos;|&#39;/gi, "'")
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&laquo;/gi, '«')
    .replace(/&raquo;/gi, '»')
    .replace(/&hellip;/gi, '…')
    .replace(/&mdash;/gi, '—')
    .replace(/&ndash;/gi, '–')
    .replace(/&bull;|&middot;/gi, '');
}

/**
 * Normalize Arabic Extended-A Quranic tanween variants (\u08F0-\u08F2) returned by some external APIs
 * into standard Arabic tanween (\u064B-\u064D) so Uthmani and Arabic fonts never render dotted-circle tofu.
 */
function normalizeExtendedTanween(text: string): string {
  return text
    .replace(/\u08F0/g, '\u064B') // open fathatan -> fathatan
    .replace(/\u08F1/g, '\u064C') // open dammatan -> dammatan
    .replace(/\u08F2/g, '\u064D'); // open kasratan -> kasratan
}

/**
 * Remove erroneous spaces immediately preceding Arabic combining diacritics (which force browsers to draw a dotted circle ◌)
 * and strip orphan combining marks appearing at string start or right after punctuation/brackets without a base Arabic letter.
 */
function fixDetachedCombiningMarks(text: string): string {
  return text
    // Space immediately before a combining tashkeel mark attaches it back to the preceding Arabic letter if one exists
    .replace(/([\u0621-\u064A\u066E-\u0671\u067E-\u06D3])\s+([\u064B-\u065F\u0670]+)/g, '$1$2')
    // Orphan combining diacritics at start of text or after non-letter characters (renders as ◌ dotted circle)
    .replace(/(^|[\s.,،؛؟:!«»()[\]{}﴿﴾\-—])[\u064B-\u065F\u0670]+/g, '$1');
}

/**
 * Sanitize authentic Quranic text (Uthmani / Imla'i) from external APIs or local sources.
 * - Removes extraneous decorative circles (◉, ◎, ●, ○, ◌, ◯, •, etc.) and HTML artifacts.
 * - Normalizes non-standard extended tanween (\u08F0-\u08F2) so fonts render cleanly without dotted circles.
 * - Strictly preserves ALL Arabic letters, Tashkeel, Waqf marks (ۖ ۗ ۘ ۙ ۚ ۛ ۜ), Sajdah (۩),
 *   Rub el Hizb (۞), End of Ayah (۝), small Uthmani marks, verse numbers, and punctuation.
 */
export function sanitizeQuranText(raw: string): string {
  if (!raw) return '';
  let text = decodeHtmlEntities(raw)
    .replace(/<[^>]*>/g, ' ');

  text = normalizeExtendedTanween(text);
  text = text.replace(EXTRANEOUS_DECORATIVE_SYMBOLS_RE, '');
  text = fixDetachedCombiningMarks(text);

  return text
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n\n')
    .trim();
}

/**
 * Sanitize Islamic prose texts: Tafsir, Translations, Asbab al-Nuzul, Word Meanings,
 * Grammatical Analysis (I'rab), Hadiths, Adhkar, Explanations, and Scholarly Notes.
 *
 * - Strips HTML tags & decodes entities (including numeric circle entities).
 * - Removes extraneous decorative circles & bullets (◉, ◎, ●, ○, ◌, ◍, ◯, ⚪, ⚫, •, ❖, ⦁, ⦿, etc.).
 * - Removes stray empty End-of-Ayah circles (۝) not followed by a verse digit, and stray Rub el Hizb (۞) inside prose.
 * - Normalizes Uthmani-font-only micro-marks that trigger dotted/filled circles in UI fonts (Cairo/Tajawal),
 *   converting Uthmani sukun (\u06E1) to standard Arabic sukun (\u0652) while strictly preserving
 *   all standard Tashkeel (\u064B-\u065F, \u0670), all authentic Waqf stop marks (\u06D6-\u06DC),
 *   verse numbers, Surah symbols, and standard Arabic punctuation.
 */
export function sanitizeIslamicText(raw: string): string {
  if (!raw) return '';

  let text = raw
    .replace(/<\/p>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/div>/gi, '\n')
    .replace(/<li[^>]*>/gi, '\n— ')
    .replace(/<\/li>/gi, '')
    .replace(/<[^>]*>/g, ' ');

  text = decodeHtmlEntities(text);
  text = normalizeExtendedTanween(text);

  // Convert Uthmani small high dotless head of khah (Uthmani sukun) to standard Arabic sukun
  text = text.replace(/\u06E1/g, '\u0652');
  // Convert Alef Wasla to standard Alef in non-Mushaf prose only when needed? Keep \u0671 readable as ا in Cairo
  text = text.replace(/\u0671/g, 'ا');
  // Remove Uthmani-only combining glyphs that render as dotted/decorative circles in non-Mushaf fonts
  text = text.replace(PROSE_UNSUPPORTED_MUSHAF_CIRCLES_RE, '');

  // Remove extraneous decorative circles, bullets, geometric shapes, and replacement characters
  text = text.replace(EXTRANEOUS_DECORATIVE_SYMBOLS_RE, '');

  // Remove standalone stray empty End-of-Ayah (۝) when NOT followed by verse digits (keeps legitimate ۝١٥)
  text = text.replace(/\u06DD(?![\s]*[0-9٠-٩])/g, '');
  // Remove stray decorative Rub el Hizb (۞) inside prose commentary
  text = text.replace(/\u06DE/g, '');

  text = fixDetachedCombiningMarks(text);

  // Clean up spacing around Arabic punctuation without touching words or meaning
  text = text
    .replace(/[ \t]+/g, ' ')
    .replace(/^[ \t]+|[ \t]+$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return text;
}
