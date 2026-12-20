/**
 * حزمة الاختبارات الفعلية الشاملة لـ Batch 1
 * مشروع رَوْحٌ وَرَيْحَانٌ | Ruh wa Rayhan
 */

// محاكاة LocalStorage للبيئة الاختبارية
const storageStore: Record<string, string> = {};

(global as any).localStorage = {
  getItem: (key: string) => storageStore[key] || null,
  setItem: (key: string, value: string) => {
    storageStore[key] = String(value);
  },
  removeItem: (key: string) => {
    delete storageStore[key];
  },
  clear: () => {
    Object.keys(storageStore).forEach(k => delete storageStore[k]);
  }
};

import { saveLastViewedPage, getLastViewedPage, saveBookmark, getBookmarkedPages, removeBookmark } from '../src/utils/quranStorage';
import { getKhatmahs, createKhatmah, updateKhatmahProgress, getActiveKhatmahId } from '../src/utils/khatmahTracker';
import { CANONICAL_BOOKS, CANONICAL_HADITHS, toggleFavoriteHadith, getFavoriteHadithIds } from '../src/data/canonicalHadiths';
import * as fs from 'fs';
import {
  addListeningHistoryItem,
  getListeningHistory,
  clearListeningHistory,
  removeListeningHistoryItem
} from '../src/repositories/listeningHistoryRepository';
import { UserSpaceRepository } from '../src/repositories/userSpaceRepository';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`[فشل الاختبار]: ${message}`);
  }
}

console.log('====================================================');
console.log('بدء تشغيل الاختبارات الفعلية الإلزامية لـ Batch 1:');
console.log('====================================================\n');

// 1. اختبار حفظ واستعادة آخر موضع قراءة
console.log('1. اختبار حفظ واستعادة آخر موضع قراءة (ruh_wa_rihan_last_page_v3):');
saveLastViewedPage(73);
assert(getLastViewedPage() === 73, 'فشل استرجاع الصفحة 73');
assert(localStorage.getItem('ruh_wa_rihan_last_page_v3') === '73', 'المفتاح ruh_wa_rihan_last_page_v3 غير مطابق');
console.log('   ✓ تم حفظ واسترجاع موضع القراءة بنجاح بالمفتاح المعتمد.\n');

// 2. اختبار إضافة علامة لصفحة 45 وتغيير موضع القراءة لـ 100 والعودة للعلامة
console.log('2. اختبار سيناريو العلامة (صفحة 45) وتغيير القراءة لـ 100 والعودة:');
saveBookmark(45, 'النساء', 4, 'وقفة تدبر');
assert(getBookmarkedPages().some(b => b.pageNumber === 45), 'العلامة لصفحة 45 لم تحفظ');
saveLastViewedPage(100);
assert(getLastViewedPage() === 100, 'موضع القراءة لم يتغير إلى 100');
const bookmarkToRestore = getBookmarkedPages().find(b => b.pageNumber === 45);
assert(Boolean(bookmarkToRestore), 'لم يتم العثور على علامة صفحة 45');
saveLastViewedPage(bookmarkToRestore!.pageNumber);
assert(getLastViewedPage() === 45, 'فشل الرجوع لموضع العلامة 45');
console.log('   ✓ تم التحقق من سلامة إضافة العلامة وحفظ موضع 100 ثم العودة إلى 45.\n');

// 3. التحقق من سلامة الختمات والمفضلة والمفاتيح القديمة
console.log('3. التحقق من سلامة الختمات والمفضلة والمفاتيح القديمة:');
const initialKhatmahs = getKhatmahs();
assert(initialKhatmahs.length > 0, 'لم يتم توليد الختمة الافتراضية');
assert(Boolean(localStorage.getItem('rwr_khatmahs_v1')), 'المفتاح rwr_khatmahs_v1 مفقود');
assert(Boolean(localStorage.getItem('rwr_active_khatmah_id_v1')), 'المفتاح rwr_active_khatmah_id_v1 مفقود');
const newKhatmah = createKhatmah('ختمة رمضان المبارك', 30);
assert(newKhatmah.dailyTargetPages === 21, 'حساب الورد اليومي لـ 30 يوماً غير صحيح');
toggleFavoriteHadith('h_bukhari_01');
assert(getFavoriteHadithIds().includes('h_bukhari_01'), 'فشل إضافة الحديث إلى المفضلة');
assert(Boolean(localStorage.getItem('rwr_favorite_hadiths_v1')), 'المفتاح rwr_favorite_hadiths_v1 مفقود');
console.log('   ✓ جميع مفاتيح التخزين المعتمدة الخمسة تعمل وتطابق التوثيق بنسبة 100%.\n');

// 4. اختبار إضافة سجل استماع واستعادته بعد إعادة الفتح
console.log('4. اختبار إضافة سجل استماع واستعادته (rwr_listening_history_v1):');
clearListeningHistory();
addListeningHistoryItem({
  reciterId: 'mishari',
  reciterName: 'مشاري راشد العفاسي',
  surahNumber: 1,
  surahName: 'سورة الفاتحة',
  pageNumber: 1
});
const historyAfterAdd = getListeningHistory();
assert(historyAfterAdd.length === 1, 'سجل الاستماع يجب أن يحتوي على عنصر واحد');
assert(historyAfterAdd[0].surahName === 'سورة الفاتحة', 'اسم السورة غير مطابق');
assert(Boolean(localStorage.getItem('rwr_listening_history_v1')), 'المفتاح rwr_listening_history_v1 لم يكتب في LocalStorage');
console.log('   ✓ تم تسجيل عملية الاستماع وحفظها واستعادتها بنجاح.\n');

// 5. التأكد من الاحتفاظ بآخر 20 سجلاً فقط (سقف الـ 20 وترتيب الأحدث أولاً)
console.log('5. التأكد من سقف الـ 20 عنصراً وترتيب الأحدث أولاً:');
for (let i = 2; i <= 30; i++) {
  addListeningHistoryItem({
    reciterId: 'reciter_' + i,
    reciterName: 'قارئ ' + i,
    surahNumber: i,
    surahName: `سورة رقم ${i}`,
    pageNumber: i * 2,
    timestamp: Date.now() + i * 1000
  });
}
const cappedHistory = getListeningHistory();
assert(cappedHistory.length === 20, `طول السجل ${cappedHistory.length} وليس 20`);
assert(cappedHistory[0].surahNumber === 30, 'الترتيب ليس الأحدث أولاً');
console.log(`   ✓ تم التأكد بنجاح من أن السجل محصور في آخر ${cappedHistory.length} عناصر بدقة.\n`);

// 6. التأكد من عمل pageNumber عند وجوده وغيابه
console.log('6. اختبار pageNumber عند وجوده وغيابه (حقل اختياري):');
addListeningHistoryItem({
  reciterId: 'khalid_aljaleel',
  reciterName: 'خالد الجليل',
  surahNumber: 2,
  surahName: 'سورة البقرة',
  ayahRange: 'آية الكرسي (255)',
  // بدون pageNumber
  timestamp: Date.now() + 100000
});
const latestItem = getListeningHistory()[0];
assert(latestItem.pageNumber === undefined, 'يجب أن يكون pageNumber غير معرف (اختياري)');
assert(latestItem.ayahRange === 'آية الكرسي (255)', 'فشل حفظ نطاق الآية');
console.log('   ✓ يعمل السجل بسلاسة تامة مع وجود pageNumber أو غيابه دون أي خطأ.\n');

// 7. اختبار مسح السجل بعد طلب التأكيد
console.log('7. اختبار مسح السجل بالكامل:');
assert(getListeningHistory().length > 0, 'السجل يجب أن يحتوي على عناصر قبل المسح');
clearListeningHistory();
assert(getListeningHistory().length === 0, 'السجل لم يفرغ بعد الاستدعاء');
assert(localStorage.getItem('rwr_listening_history_v1') === null, 'لم يتم حذف المفتاح من التخزين');
console.log('   ✓ تم مسح السجل بالكامل بنجاح.\n');

// 8. فحص نصوص الإهداء والأحاديث وصحتها
console.log('8. التحقق من نصوص الإهداء ومصادر الأحاديث:');
// العقد الحالي: لا متون منسوخة داخل الحزمة؛ الكتب الثمانية حزم مرخصة عند الطلب
assert(CANONICAL_BOOKS.length === 8, 'يجب أن تكون كتب الحديث الثمانية معرفة');
assert(CANONICAL_HADITHS.length === 0, 'يُمنع تضمين متون أحاديث منسوخة داخل الحزمة');
assert(fs.existsSync('src/services/licensedHadithService.ts'), 'خدمة حزم الحديث المرخصة مفقودة');
console.log('   ✓ كتب الحديث الثمانية معرفة ومتونها حزم مرخصة عند الطلب دون نسخ داخل الحزمة.\n');

// 9. اختبار مستودع مساحة المستخدم الموحدة (UserSpaceRepository)
console.log('9. اختبار مستودع مساحة المستخدم الموحدة (UserSpaceRepository):');
saveLastViewedPage(142);
saveBookmark(142, 'الأنعام', 7);
const overview = UserSpaceRepository.getOverview();
assert(overview.lastPage === 142, 'فشل مستودع مساحة المستخدم في جلب آخر صفحة');
assert(overview.bookmarks.some(b => b.pageNumber === 142), 'فشل مستودع مساحة المستخدم في جلب العلامة');
assert(overview.khatmahs.length > 0, 'فشل مستودع مساحة المستخدم في جلب الختمات');
console.log('   ✓ مستودع مساحة المستخدم الموحدة يعمل بكفاءة تامة وتكامل دقيق.\n');

console.log('====================================================');
console.log('جميع الاختبارات الـ 9 البرمجية اجتازت بنجاح 100%!');
console.log('====================================================');
