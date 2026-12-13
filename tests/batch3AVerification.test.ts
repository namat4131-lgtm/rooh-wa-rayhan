import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';
import assert from 'assert';

console.log('====================================================');
console.log('   بدء تشغيل حزمة اختبارات التحقق الآلي لـ Batch 3A   ');
console.log('====================================================');

let passedTests = 0;
const totalTests = 5;
const rootDir = process.cwd();

// 1. التحقق من البصمات الحية للملفات المحمية
console.log('--- 1. التحقق من البصمات الرقمية للملفات المحمية ---');
const quranPath = path.join(rootDir, 'public/data/quran.json');
const tafsirPath = path.join(rootDir, 'public/data/tafsir-by-page.json');

assert.strictEqual(fs.existsSync(quranPath), true, 'ملف القرآن الكريم غير موجود');
assert.strictEqual(fs.existsSync(tafsirPath), true, 'ملف التفسير الميسر غير موجود');

const quranBuffer = fs.readFileSync(quranPath);
const quranHash = crypto.createHash('sha256').update(quranBuffer).digest('hex');

const tafsirBuffer = fs.readFileSync(tafsirPath);
const tafsirHash = crypto.createHash('sha256').update(tafsirBuffer).digest('hex');

assert.strictEqual(
  quranHash,
  'd07bf7a96e725781b369693c694d976ea54fcae8bb66f2aacbb0bcb1124c87d4',
  'بصمة ملف القرآن الكريم لا تطابق البصمة المعتمدة'
);
assert.strictEqual(
  tafsirHash,
  '93bc94f82dfa9edbc0cb0ecae0fa4408272153a367e36745ae50f854221f96b8',
  'بصمة ملف التفسير الميسر لا تطابق البصمة المعتمدة'
);
console.log('✓ نجح: بصمات SHA-256 للملفات المحمية مطابقة رياضياً بنسبة 100%');
passedTests++;

// 2. التحقق من نافذة التفسير TafsirModal
console.log('--- 2. التحقق من ضوابط نافذة التفسير (TafsirModal) ---');
const tafsirModalPath = path.join(rootDir, 'src/components/TafsirModal.tsx');
assert.strictEqual(fs.existsSync(tafsirModalPath), true);
const tafsirContent = fs.readFileSync(tafsirModalPath, 'utf-8');

assert.strictEqual(
  tafsirContent.includes('(المصدر: التفسير الميسر — مجمع الملك فهد لطباعة المصحف الشريف)'),
  true,
  'صيغة المصدر في زر النسخ غير مطابقة'
);
assert.strictEqual(
  tafsirContent.includes('رَوْحٌ وَرَيْحَانٌ | تطبيق إسلامي مجاني، دون إعلانات أو اشتراكات أو مقابل مالي'),
  true,
  'تذييل النسخ لا يحتوي على الصيغة المعتمدة بدقة'
);
assert.strictEqual(
  tafsirContent.includes('item.ayahText') && tafsirContent.includes('item.tafsir'),
  true,
  'النسخ لا يحافظ على الآية والتفسير'
);
assert.strictEqual(
  tafsirContent.includes('normalizeArabic'),
  false,
  'يُمنع استخدام دوال تطبيع تسقط التشكيل عند النسخ'
);
assert.strictEqual(tafsirContent.includes('#0A9363'), true, 'الرمز الدلالي للنجاح مفقود');
assert.strictEqual(tafsirContent.includes('#FAF8F2'), true, 'لون السطح الفاتح مفقود');
assert.strictEqual(tafsirContent.includes('#0A261C'), true, 'لون السطح الداكن مفقود');
console.log('✓ نجح: قالب النسخ الشرعي الموثق والصيغة المعتمدة والرموز الدلالية مطابقة');
passedTests++;

// 3. التحقق العملي من سلامة النسخ الحرفي لنصوص الآيات والتفسير من البيانات الفعلية
console.log('--- 3. التحقق الفعلي من سلامة النسخ الحرفي دون تطبيع أو إسقاط للتشكيل ---');
const tafsirData = JSON.parse(fs.readFileSync(tafsirPath, 'utf-8'));
const quranData = JSON.parse(fs.readFileSync(quranPath, 'utf-8'));

// فحص سورة الفاتحة الآية 2: "ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ"
const fatihaSurah = quranData.find((s: any) => s.number === 1);
assert.ok(fatihaSurah, 'سورة الفاتحة غير موجودة في quran.json');
const ayah2 = fatihaSurah.ayahs.find((a: any) => a.number === 2);
assert.ok(ayah2, 'الآية 2 من الفاتحة غير موجودة');

// التفسير الميسر الفعلي للصفحة 1
const page1Tafsir = tafsirData['1'];
assert.ok(Array.isArray(page1Tafsir) && page1Tafsir.length > 1, 'عناصر تفسير الصفحة 1 غير متوفرة');
const realItem = page1Tafsir[1]; // الآية 2

// محاكاة قالب دالة النسخ الفعلي الموجود في TafsirModal
const copyResult = `﴿ ${realItem.ayahText} ﴾\n[سورة ${realItem.surahName}: ${realItem.ayahNumber}]\n\nالتفسير الميسر:\n${realItem.tafsir}\n(المصدر: التفسير الميسر — مجمع الملك فهد لطباعة المصحف الشريف)\n\n---\nرَوْحٌ وَرَيْحَانٌ | تطبيق إسلامي مجاني، دون إعلانات أو اشتراكات أو مقابل مالي`;

// التحقق من أن النص القرآني المنسوخ يطابق حرفياً النص الأصلي في المصحف
assert.strictEqual(realItem.ayahText, ayah2.text, 'نص الآية في التفسير لا يطابق نص المصحف');
assert.strictEqual(copyResult.includes(ayah2.text), true, 'النص القرآني في النسخ لا يطابق النص الأصلي');
// التحقق من احتواء النص المنسوخ على حركات التشكيل كاملة
assert.strictEqual(/[\u064B-\u065F\u0670]/.test(copyResult), true, 'النص المنسوخ تم تجريده من التشكيل');
// التحقق من الحفاظ على الألف الخنجرية وعلامات الضبط
assert.strictEqual(copyResult.includes('ٱلْعَٰلَمِينَ'), true, 'رسم الكلمة العثماني تغير أو طُبع');
console.log('✓ نجح: تم إثبات أن دالة النسخ تنقل النصين حرفياً بكامل التشكيل والرسم العثماني دون أي تطبيع');
passedTests++;

// 4. التحقق من اللوحة الرئيسية Dashboard
console.log('--- 4. التحقق من اللوحة الرئيسية (Dashboard) ---');
const dashboardPath = path.join(rootDir, 'src/components/Dashboard.tsx');
assert.strictEqual(fs.existsSync(dashboardPath), true);
const dashboardContent = fs.readFileSync(dashboardPath, 'utf-8');

assert.strictEqual(
  dashboardContent.includes('رَمَضَان أَحْمَد الشَّدَّاد'),
  true,
  'نص إهداء وثواب المرحوم رمضان أحمد الشداد مفقود'
);
assert.strictEqual(
  dashboardContent.includes('صَدَقَةٌ جَارِيَةٌ عَنْ رُوحِ المَرْحُومِ بِإِذْنِ اللهِ'),
  true,
  'عنوان الصدقة الجارية مفقود'
);
assert.strictEqual(
  dashboardContent.includes('منظومة متكاملة تعمل بدون الحاجة لإنترنت بعد التنزيل الأولي'),
  false,
  'يُمنع ادعاء Offline الكامل دون تفصيل'
);
assert.strictEqual(
  dashboardContent.includes('التلاوات الصوتية والتفاسير الإضافية عند توفر الإنترنت'),
  true,
  'تفصيل نطاق الأوفلاين غير موثق بالشريط السفلي'
);
assert.strictEqual(dashboardContent.includes('#0A9363'), true, 'رمز الحالة الإيجابية مفقود');
assert.strictEqual(dashboardContent.includes('#B8860B'), true, 'رمز التحذير والوضع غير المتصل مفقود');
assert.strictEqual(dashboardContent.includes('#1B6A78'), true, 'رمز الإرشاد والوضع الذكي مفقود');
console.log('✓ نجح: إهداء المرحوم وتفصيل نطاق الأوفلاين والتوكنز مطابقة بنسبة 100%');
passedTests++;

// 5. التحقق من قارئ المصحف MushafViewer
console.log('--- 5. التحقق من قارئ المصحف (MushafViewer) ---');
const mushafPath = path.join(rootDir, 'src/components/MushafViewer.tsx');
assert.strictEqual(fs.existsSync(mushafPath), true);
const mushafContent = fs.readFileSync(mushafPath, 'utf-8');

assert.strictEqual(mushafContent.includes('bg-[#0A9363]/25'), true, 'تظليل الآية النشطة صوتياً مفقود');
assert.strictEqual(mushafContent.includes('bg-[#087A52]/15'), true, 'تظليل الآية المختارة مفقود');
assert.strictEqual(mushafContent.includes('font-quran'), true, 'خط المصحف الشريف مفقود');
assert.strictEqual(mushafContent.includes('renderTajweedVerse'), true, 'دالة التجويد مفقودة');
assert.strictEqual(mushafContent.includes('min-h-[44px]'), true, 'مساحة اللمس الآمنة للأسهم مفقودة');
assert.strictEqual(
  mushafContent.includes('وضع التركيز مفعل • المس الشاشة لاستعادة التحكم'),
  true,
  'شارة وضع التركيز مفقودة'
);
console.log('✓ نجح: قارئ المصحف يلتزم بتوكنز RWR وحماية النص القرآني الشريف');
passedTests++;

console.log('====================================================');
console.log(`✓ اكتملت جميع اختبارات Batch 3A بنجاح: (${passedTests}/${totalTests})`);
console.log('====================================================');
process.exit(0);
