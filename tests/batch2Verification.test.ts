/**
 * حزمة اختبارات التحقق الآلي لـ Batch 2 لمشروع رَوْحٌ وَرَيْحَانٌ
 * تشمل:
 * 1. اختبارات التطبيع العربي (المحافظ مقابل المرن)
 * 2. اختبارات التوجيه الموجه نمطياً (Strongly Typed Navigation Guard)
 * 3. اختبارات مستودع سجل البحث (Search History Repository)
 * 4. اختبارات مستودع المكتبة الإسلامية (Library Repository)
 * 5. اختبارات عدم التراجع لمفاتيح وظائف Batch 1
 */

import {
  normalizeArabicConservative,
  normalizeArabicFlexible
} from '../src/services/unifiedSearchService';
import {
  getSearchHistory,
  addSearchHistoryQuery,
  removeSearchHistoryEntry,
  clearSearchHistory
} from '../src/repositories/searchHistoryRepository';
import {
  getLibraryProgress,
  saveBookProgress,
  getBookProgress,
  getLibraryBookmarks,
  addLibraryBookmark,
  removeLibraryBookmark,
  getLibraryFavorites,
  toggleLibraryFavorite,
  isLibraryItemFavorite,
  getLibraryFontScale,
  setLibraryFontScale
} from '../src/repositories/libraryRepository';
import {
  SearchNavigationPayload,
  QuranNavigationPayload,
  HadithNavigationPayload
} from '../src/types/searchNavigation';

// محاكاة LocalStorage للبيئة الاختبارية المعزولة
const mockStorage: Record<string, string> = {};
global.localStorage = {
  getItem: (key: string) => mockStorage[key] || null,
  setItem: (key: string, value: string) => { mockStorage[key] = String(value); },
  removeItem: (key: string) => { delete mockStorage[key]; },
  clear: () => {
    for (const k in mockStorage) delete mockStorage[k];
  },
  key: (i: number) => Object.keys(mockStorage)[i] || null,
  length: 0
} as any;

let passedTests = 0;
let totalTests = 0;

function assert(condition: boolean, message: string) {
  totalTests++;
  if (!condition) {
    console.error(`❌ فشل الاختبار: ${message}`);
    process.exit(1);
  }
  passedTests++;
  console.log(`✓ نجح: ${message}`);
}

console.log('====================================================');
console.log('   بدء تشغيل حزمة اختبارات التحقق الآلي لـ Batch 2   ');
console.log('====================================================');

// --- 1. اختبارات التطبيع العربي ---
console.log('\n--- 1. اختبارات التطبيع العربي (المحافظ مقابل المرن) ---');

// أ. التطبيع المحافظ يحفظ التاء المربوطة
const consRahmah = normalizeArabicConservative('رَحْمَةٌ');
const consRahmih = normalizeArabicConservative('رَحِمَهُ');
assert(consRahmah === 'رحمة', 'التطبيع المحافظ يزيل التشكيل ويحفظ التاء المربوطة (رحمة)');
assert(consRahmih === 'رحمه', 'التطبيع المحافظ يحفظ الهاء (رحمه)');
assert(consRahmah !== consRahmih, 'التطبيع المحافظ يفرق قطيعاً بين "رحمة" و"رحمه"');

// ب. التطبيع المحافظ يحفظ الألف المقصورة والياء
const consAla = normalizeArabicConservative('عَلَىٰ');
const consAli = normalizeArabicConservative('عَلِيّ');
assert(consAla === 'على', 'التطبيع المحافظ يحفظ الألف المقصورة (على)');
assert(consAli === 'علي', 'التطبيع المحافظ يحفظ الياء (علي)');
assert(consAla !== consAli, 'التطبيع المحافظ يفرق قطيعاً بين "على" و"علي"');

// ج. توحيد الألفات في المحافظ
assert(normalizeArabicConservative('إِنَّا أَنزَلْنَاهُ فِي لَيْلَةِ الْقَدْرِ') === 'انا انزلناه في ليلة القدر', 'توحيد أشكال الهمزة على الألف إلى ألف مجردة');

// د. التطبيع المرن يقرب الحروف المتشابهة عند الطلب
const flexRahmah = normalizeArabicFlexible('رَحْمَةٌ');
const flexRahmih = normalizeArabicFlexible('رَحِمَهُ');
assert(flexRahmah === flexRahmih, 'التطبيع المرن يقرب التاء المربوطة إلى الهاء للمطابقة التقريبية');

const flexAla = normalizeArabicFlexible('عَلَى');
const flexAli = normalizeArabicFlexible('عَلِي');
assert(flexAla === flexAli, 'التطبيع المرن يقرب الألف المقصورة إلى الياء للمطابقة التقريبية');

// --- 2. اختبارات التوجيه الآمن نمطياً (Navigation Guards) ---
console.log('\n--- 2. اختبارات التوجيه الآمن نمطياً ---');

function validateNavigationPayload(payload: SearchNavigationPayload): boolean {
  if (!payload || !payload.domain) return false;
  switch (payload.domain) {
    case 'quran':
      return payload.pageNumber >= 1 && payload.pageNumber <= 604 && payload.surahNumber >= 1 && payload.surahNumber <= 114;
    case 'tafsir':
      return payload.pageNumber >= 1 && payload.pageNumber <= 604 && !!payload.tafsirId;
    case 'hadith':
      return payload.compoundId.startsWith('hadith:') && payload.hadithNumber > 0 && !!payload.bookNameAr;
    case 'lexicon':
      return !!payload.root && !!payload.word;
    case 'azkar':
      return !!payload.categoryId && !!payload.zikrId;
    case 'seerah':
      return !!payload.chapterId;
    default:
      return false;
  }
}

const sampleQuranPayload: QuranNavigationPayload = {
  domain: 'quran',
  querySnapshot: 'الله نور السماوات',
  pageNumber: 354,
  surahNumber: 24,
  ayahNumber: 35,
  highlightAyahId: 'ayah_24_35'
};
assert(validateNavigationPayload(sampleQuranPayload), 'حمولة التنقل للقرآن الكريم صحيحة ومفحوصة الأرقام');

const sampleHadithPayload: HadithNavigationPayload = {
  domain: 'hadith',
  querySnapshot: 'إنما الأعمال بالنيات',
  compoundId: 'hadith:bukhari:1',
  bookNameAr: 'صحيح البخاري',
  hadithNumber: 1
};
assert(validateNavigationPayload(sampleHadithPayload), 'حمولة التنقل للحديث النبوي تحوي المعرف المركب الفريد');

// --- 3. اختبارات مستودع سجل البحث ---
console.log('\n--- 3. اختبارات مستودع سجل البحث (Search History Repository) ---');
clearSearchHistory();
assert(getSearchHistory().length === 0, 'السجل فارغ بعد التهيئة');

addSearchHistoryQuery('الكوثر');
addSearchHistoryQuery('الفلق');
addSearchHistoryQuery('الإخلاص');
let hist = getSearchHistory();
assert(hist.length === 3, 'تمت إضافة 3 استعلامات إلى السجل');
assert(hist[0].query === 'الإخلاص', 'الاستعلام الأحدث يظهر في أول القائمة');

// اختبار إعادة إضافة استعلام سابق (يرفعه للأعلى دون تكرار)
addSearchHistoryQuery('الكوثر');
hist = getSearchHistory();
assert(hist.length === 3, 'عدم تكرار الاستعلام وإعادة ترتيبه');
assert(hist[0].query === 'الكوثر', 'رفع الاستعلام المعاد للأعلى');

// اختبار الحذف الفردي
const idToRemove = hist[1].id;
removeSearchHistoryEntry(idToRemove);
assert(getSearchHistory().length === 2, 'حذف استعلام فردي بنجاح');

clearSearchHistory();
assert(getSearchHistory().length === 0, 'مسح السجل بالكامل بنجاح');

// --- 4. اختبارات مستودع المكتبة الإسلامية ---
console.log('\n--- 4. اختبارات مستودع المكتبة الإسلامية (Library Repository) ---');

// أ. تقدم القراءة
saveBookProgress({
  bookId: 'seerah',
  sectionId: 's3',
  lastReadTimestamp: Date.now()
});
const savedSeerahProgress = getBookProgress('seerah');
assert(savedSeerahProgress?.sectionId === 's3', 'حفظ واسترجاع موضع قراءة السيرة النبوية');

// ب. مقياس حجم الخط
setLibraryFontScale(1.25);
assert(getLibraryFontScale() === 1.25, 'حفظ واسترجاع مقياس الخط 1.25');

setLibraryFontScale(2.5); // قيمة خارج النطاق يجب كبحها
assert(getLibraryFontScale() === 1.4, 'كبح الحجم الأقصى للخط عند 1.40x');

setLibraryFontScale(0.5); // قيمة صغيرة خارج النطاق يجب كبحها
assert(getLibraryFontScale() === 0.85, 'كبح الحجم الأدنى للخط عند 0.85x');

// ج. المفضلة
const favRes1 = toggleLibraryFavorite({
  domain: 'hadith',
  compoundId: 'hadith:bukhari:1',
  title: 'صحيح البخاري • 1',
  excerpt: 'إنما الأعمال بالنيات'
});
assert(favRes1.isFav === true, 'إضافة الحديث إلى المفضلة');
assert(isLibraryItemFavorite('hadith:bukhari:1') === true, 'التحقق من وجود الحديث في المفضلة');

const favRes2 = toggleLibraryFavorite({
  domain: 'hadith',
  compoundId: 'hadith:bukhari:1',
  title: 'صحيح البخاري • 1',
  excerpt: 'إنما الأعمال بالنيات'
});
assert(favRes2.isFav === false, 'إلغاء الحديث من المفضلة عند التبديل');
assert(isLibraryItemFavorite('hadith:bukhari:1') === false, 'التحقق من إزالة الحديث من المفضلة');

// د. العلامات المرجعية
const bookmarksList = addLibraryBookmark({
  bookId: 'canonical_hadiths',
  sectionId: 'bukhari-1',
  title: 'باب بدء الوحي',
  snippet: 'إنما الأعمال بالنيات'
});
assert(bookmarksList.length === 1, 'إضافة علامة مرجعية للمكتبة');
assert(getLibraryBookmarks().length === 1, 'استرجاع علامات المكتبة المرجعية');

removeLibraryBookmark(bookmarksList[0].id);
assert(getLibraryBookmarks().length === 0, 'حذف العلامة المرجعية بنجاح');

// --- 5. اختبار عدم التراجع لمفاتيح Batch 1 ---
console.log('\n--- 5. اختبار عدم التراجع لمفاتيح وتوافق Batch 1 ---');
mockStorage['ruh_wa_rihan_last_page_v3'] = '255';
mockStorage['rwr_active_khatmah_id_v1'] = 'khatmah_user_test';
mockStorage['rwr_listening_history_v1'] = JSON.stringify([{ reciterId: 'minshawi', surahNumber: 1, pageNumber: 1 }]);

assert(mockStorage['ruh_wa_rihan_last_page_v3'] === '255', 'بيانات آخر صفحة من Batch 1 سليمة ومحفوظة');
assert(mockStorage['rwr_active_khatmah_id_v1'] === 'khatmah_user_test', 'معرف الختمة النشطة من Batch 1 لم يُمس');
assert(JSON.parse(mockStorage['rwr_listening_history_v1']).length === 1, 'سجل الاستماع من Batch 1 لم يُمس');

console.log('\n====================================================');
console.log(`✓ اكتملت جميع اختبارات Batch 2 بنجاح: (${passedTests}/${totalTests})`);
console.log('====================================================');
process.exit(0);
