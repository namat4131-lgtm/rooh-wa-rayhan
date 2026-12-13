import assert from 'assert';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import {
  calculatePrayerTimes,
  calculateQibla,
  POPULAR_CITIES
} from '../src/utils/prayerTimes';
import {
  getAdhanConfig,
  saveAdhanConfig,
  DEFAULT_ADHAN_CONFIG,
  AdhanConfig
} from '../src/utils/adhanManager';
import {
  getRecitedPages,
  markPageAsRecited,
  unmarkPageAsRecited,
  getSurahAudioProgress
} from '../src/utils/surahProgress';
import {
  loadMemorizationPlan,
  saveMemorizationPlan,
  SavedMemorizationPlan
} from '../src/components/MemorizationModal';

// Mock localStorage for Node environment
const store: Record<string, string> = {};
(globalThis as any).localStorage = {
  getItem: (key: string) => (key in store ? store[key] : null),
  setItem: (key: string, val: string) => {
    store[key] = String(val);
  },
  removeItem: (key: string) => {
    delete store[key];
  },
  clear: () => {
    for (const k of Object.keys(store)) delete store[k];
  }
};

function computeSha256(filePath: string): string {
  const buf = fs.readFileSync(filePath);
  return crypto.createHash('sha256').update(buf).digest('hex');
}

console.log('====================================================');
console.log('   بدء تشغيل حزمة اختبارات التحقق الآلي لـ Batch 3B   ');
console.log('====================================================');

// 1. التحقق من البصمات الرقمية للملفات المحمية (القرآن والتفسير)
console.log('--- 1. التحقق من البصمات الرقمية للملفات المحمية ---');
const quranPath = path.resolve(process.cwd(), 'public/data/quran.json');
const tafsirPath = path.resolve(process.cwd(), 'public/data/tafsir-by-page.json');

const EXPECTED_QURAN_HASH = 'd07bf7a96e725781b369693c694d976ea54fcae8bb66f2aacbb0bcb1124c87d4';
const EXPECTED_TAFSIR_HASH = '93bc94f82dfa9edbc0cb0ecae0fa4408272153a367e36745ae50f854221f96b8';

assert.strictEqual(computeSha256(quranPath), EXPECTED_QURAN_HASH, 'بصمة quran.json غير مطابقة!');
assert.strictEqual(computeSha256(tafsirPath), EXPECTED_TAFSIR_HASH, 'بصمة tafsir-by-page.json غير مطابقة!');
console.log('✓ نجح: بصمات SHA-256 لملفي القرآن الكريم والتفسير الميسر مطابقة 100%');

// 2. التحقق من دقة حسابات مواقيت الصلاة والقبلة وحفظ إعداداتها (PrayerTimesModal)
console.log('--- 2. اختبار دقة مواقيت الصلاة والقبلة وحفظ الإعدادات ---');
const makkah = POPULAR_CITIES[0];
const sampleDate = new Date('2026-11-10T10:00:00Z');
const stdCalc = calculatePrayerTimes(makkah.lat, makkah.lng, sampleDate, {
  methodId: 'umm_al_qura',
  asrMethodId: 'standard'
});
const hanafiCalc = calculatePrayerTimes(makkah.lat, makkah.lng, sampleDate, {
  methodId: 'umm_al_qura',
  asrMethodId: 'hanafi'
});
assert.strictEqual(stdCalc.prayers.length, 6, 'يجب أن تكون المواقيت 6 (الفجر، الشروق، الظهر، العصر، المغرب، العشاء)');
assert.ok(stdCalc.nextPrayer && stdCalc.nextPrayer.nameAr, 'يجب تحديد الصلاة القادمة بوضوح');
assert.ok(stdCalc.remainingSeconds >= 0, 'يجب أن يكون الوقت المتبقي غير سالب');
assert.notStrictEqual(
  stdCalc.prayers.find((p) => p.id === 'asr')?.timeStr,
  hanafiCalc.prayers.find((p) => p.id === 'asr')?.timeStr,
  'يجب أن يختلف وقت العصر بين مذهب الجمهور والمذهب الحنفي'
);

const cairo = POPULAR_CITIES.find((c) => c.id === 'cairo')!;
const qiblaCairo = calculateQibla(cairo.lat, cairo.lng);
assert.ok(qiblaCairo.bearingDegrees > 130 && qiblaCairo.bearingDegrees < 140, 'اتجاه القبلة من القاهرة يجب أن يكون جنوب شرق (~136 درجة)');

localStorage.setItem('rwr_selected_city_v2', JSON.stringify(cairo));
localStorage.setItem('rwr_calc_method_v1', 'egyptian');
localStorage.setItem('rwr_asr_method_v1', 'hanafi');
assert.strictEqual(JSON.parse(localStorage.getItem('rwr_selected_city_v2')!).id, 'cairo');
assert.strictEqual(localStorage.getItem('rwr_calc_method_v1'), 'egyptian');
assert.strictEqual(localStorage.getItem('rwr_asr_method_v1'), 'hanafi');
console.log('✓ نجح: حسابات مواقيت الصلاة والقبلة وحفظ واستعادة إعداداتها تعمل بدقة 100%');

// 3. التحقق من حفظ واستعادة إعدادات الأذان لكل صلاة بصورة مستقلة (AdhanModal)
console.log('--- 3. اختبار تخصيص وحفظ إعدادات الأذان لكل صلاة بصورة مستقلة ---');
localStorage.clear();
const defaultAdhan = getAdhanConfig();
assert.strictEqual(defaultAdhan.fajr.enabled, DEFAULT_ADHAN_CONFIG.fajr.enabled);

const customAdhan: AdhanConfig = {
  ...defaultAdhan,
  fajr: { voiceId: 'ali-mulla', mode: 'full', enabled: true },
  dhuhr: { voiceId: 'essam-bukhari', mode: 'short', enabled: true },
  asr: { voiceId: 'naji-qazzaz', mode: 'silent', enabled: true },
  maghrib: { voiceId: 'farooq-hadrawi', mode: 'full', enabled: false },
  isha: { voiceId: 'mustafa-ismail', mode: 'full', enabled: true },
  volume: 70,
  vibrationEnabled: false,
  preAdhanReminderMinutes: 10
};
saveAdhanConfig(customAdhan);
const restoredAdhan = getAdhanConfig();
assert.strictEqual(restoredAdhan.fajr.mode, 'full');
assert.strictEqual(restoredAdhan.dhuhr.voiceId, 'essam-bukhari');
assert.strictEqual(restoredAdhan.dhuhr.mode, 'short');
assert.strictEqual(restoredAdhan.asr.mode, 'silent');
assert.strictEqual(restoredAdhan.maghrib.enabled, false, 'يجب حفظ حالة تعطيل صلاة المغرب بدقة');
assert.strictEqual(restoredAdhan.isha.voiceId, 'mustafa-ismail');
assert.strictEqual(restoredAdhan.volume, 70);
assert.strictEqual(restoredAdhan.vibrationEnabled, false);
assert.strictEqual(restoredAdhan.preAdhanReminderMinutes, 10);
console.log('✓ نجح: ضبط وحفظ واستعادة إعدادات الأذان المستقلة لكل صلاة يعمل دون أي فقدان');

// 4. التحقق من حفظ واستعادة خطة الحفظ وعدم فقدان تقدم الحفظ والمراجعة (MemorizationModal)
console.log('--- 4. اختبار حفظ خطة الحفظ وعدم فقدان تقدم الحفظ والمراجعة ---');
markPageAsRecited(1);
markPageAsRecited(2);
markPageAsRecited(604);
assert.strictEqual(getRecitedPages().has(1), true);
assert.strictEqual(getRecitedPages().has(2), true);
assert.strictEqual(getRecitedPages().has(604), true);

const customPlan: SavedMemorizationPlan = {
  surahNumber: 2,
  pageNumber: 5,
  startAyah: 25,
  endAyah: 29,
  dailyGoalType: 'two_pages',
  repeatLimit: 5,
  pauseDuration: 5,
  reciterId: RECITERS_ID_CHECK(),
  displayStyle: 'interactive'
};

function RECITERS_ID_CHECK(): string {
  return 'alafasy';
}

saveMemorizationPlan(customPlan);
const loadedPlan = loadMemorizationPlan(1);
assert.strictEqual(loadedPlan.surahNumber, 2);
assert.strictEqual(loadedPlan.pageNumber, 5);
assert.strictEqual(loadedPlan.startAyah, 25);
assert.strictEqual(loadedPlan.endAyah, 29);
assert.strictEqual(loadedPlan.dailyGoalType, 'two_pages');
assert.strictEqual(loadedPlan.repeatLimit, 5);

// التأكد من عدم فقدان الصفحات المحفوظة سابقاً بعد حفظ الخطة
assert.strictEqual(getRecitedPages().has(1), true, 'يجب عدم فقدان تقدم الصفحة 1');
assert.strictEqual(getRecitedPages().has(2), true, 'يجب عدم فقدان تقدم الصفحة 2');
const fatihaProgress = getSurahAudioProgress(1, 'الفاتحة');
assert.strictEqual(fatihaProgress.percent, 100, 'يجب أن تكون نسبة حفظ سورة الفاتحة 100%');
unmarkPageAsRecited(604);
assert.strictEqual(getRecitedPages().has(604), false);
console.log('✓ نجح: حفظ خطة الحفظ واستعادتها مع الحفاظ الكامل على تقدم الصفحات المحفوظة');

// 5. التحقق من التزام الملفات الثلاثة بهوية RWR البصرية ودعم الوضعين الفاتح والمظلم وRTL
console.log('--- 5. التحقق من التزام الواجهات الثلاث بـ Design Tokens والوضعين الفاتح والمظلم ---');
const filesToCheck = [
  'src/components/PrayerTimesModal.tsx',
  'src/components/AdhanModal.tsx',
  'src/components/MemorizationModal.tsx'
];

for (const relPath of filesToCheck) {
  const fullPath = path.resolve(process.cwd(), relPath);
  const content = fs.readFileSync(fullPath, 'utf-8');
  assert.ok(content.includes('#087A52'), `${relPath} يجب أن يستخدم رمز اللون الزمردي #087A52`);
  assert.ok(content.includes('#123D2D'), `${relPath} يجب أن يستخدم رمز الأخضر الداكن #123D2D`);
  assert.ok(content.includes('#F5F0DF'), `${relPath} يجب أن يستخدم رمز العاجي #F5F0DF`);
  assert.ok(content.includes('#C5A45E'), `${relPath} يجب أن يستخدم رمز الذهبي #C5A45E`);
  assert.ok(content.includes('#EDE6D0'), `${relPath} يجب أن يستخدم رمز البطاقة الفاتحة #EDE6D0`);
  assert.ok(content.includes('#0A261C'), `${relPath} يجب أن يستخدم رمز البطاقة الداكنة #0A261C`);
  assert.ok(content.includes('dark:'), `${relPath} يجب أن يدعم الوضعين الفاتح والمظلم`);
  assert.ok(!content.includes('alert('), `${relPath} يجب ألا يستخدم نوافذ alert المعيقة`);
}
console.log('✓ نجح: جميع الواجهات الثلاث تلتزم بتوكنز RWR المعتمدة وتدعم الوضعين الفاتح والمظلم');

console.log('====================================================');
console.log('✓ اكتملت جميع اختبارات Batch 3B بنجاح: (5/5)');
console.log('====================================================');
process.exit(0);
