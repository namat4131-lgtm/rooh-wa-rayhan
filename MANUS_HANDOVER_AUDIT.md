# FINAL ENGINEERING AUDIT & MANUS HANDOVER REPORT
## التدقيق الهندسي النهائي ووثيقة التسليم الرسمية إلى منصة Manus

- **اسم المشروع:** رَوْحٌ وَرَيْحَانٌ | Ruh wa Rayhan
- **الوقف والإهداء:** صدقة جارية ووقف خيري عن روح المرحوم **رَمَضَان أَحْمَد الشَّدَّاد**
- **مالك المشروع:** `nawafalchaddad@gmail.com`
- **المنصة الحالية:** Google AI Studio (Vite 8 + React 19 + TypeScript 7 + Tailwind CSS 4)
- **المنصة المستهدفة:** Manus
- **حالة الجاهزية للتسليم:** **جاهز للتسليم الفوري (READY FOR HANDOVER — 0 Critical / 0 High Issues)**

---

## 1. الخريطة المعمارية وجرد المشروع الشامل (Architecture & Full Inventory)

### 1.1 هيكلية المجلدات والملفات الأساسية
```text
/
├── .backups/                         # أرشيفات النسخ الاحتياطية التاريخية الـ 7 مع ملفات بصمات SHA-256
├── .env.example                      # قالب متغيرات البيئة القياسي (خالٍ تماماً من أي أسرار أو مفاتيح حقيقية)
├── index.html                        # نقطة الدخول الرئيسية للتطبيق مع وسوم SEO وOpenGraph وتسجيل Service Worker
├── metadata.json                     # بيانات تعريف التطبيق لمنصة AI Studio
├── package.json                      # تعريف الحزم والاعتماديات وسكريبتات التشغيل والبناء والفحص
├── bun.lock                          # ملف قفل الحزم المعتمد
├── tsconfig.json                     # إعدادات مترجم TypeScript (ES2022, Bundler, React-JSX)
├── vite.config.ts                    # إعدادات Vite 8 وTailwind CSS v4
├── public/                           # الأصول الثابتة، البيانات القرآنية المحمية، وعامل الخدمة
│   ├── sw.js                         # Service Worker (Batch 4A-R4) مع التحقق الذري بـ SHA-256
│   ├── manifest.webmanifest          # ملف تعريف تطبيق الويب التقدمي (PWA)
│   ├── icon.svg / pwa-*.png          # أيقونات التطبيق والـ PWA
│   ├── dedication/index.html         # نقطة دخول مستقلة لصفحة الإهداء (/dedication) مع بيانات OpenGraph
│   ├── brand/                        # شعارات الهوية المعتمدة (logo-horizontal.svg, symbol-mark.svg)
│   ├── assets/emblems/               # ملف SVG Sprite الموحد لشعارات البطاقات (ruh-emblems-sprite.svg)
│   ├── assets/ui/                    # الزخارف الهندسية الإسلامية (pattern-emerald.svg, pattern-ivory.svg)
│   └── data/                         # البيانات الشرعية المحمية ببصمات SHA-256 صارمة
│       ├── quran.json                # النص القرآني الكامل بالرسم العثماني (114 سورة، 6,236 آية، 604 صفحات)
│       ├── surahs.json               # فهرس بيانات السور الـ 114
│       └── tafsir-by-page.json       # التفسير الميسر الموثق مقسماً على 604 صفحات
├── src/
│   ├── main.tsx                      # نقطة ربط React بالـ DOM وتسجيل Service Worker
│   ├── App.tsx                       # المنسق الجذري للحالة، التوجيه (/ و /dedication و /seerah)، وتحميل النوافذ الكسول (React.lazy)
│   ├── index.css                     # نظام التصميم (Design Tokens)، خطوط القرآن، ومتغير الوضع الليلي (@custom-variant dark)
│   ├── components/                   # 31 مكوناً لواجهات المستخدم (المصحف، اللوحة الرئيسية، النوافذ، الإطارات)
│   ├── data/                         # البيانات المرجعية المدمجة (القراء الـ 18، الأحاديث، الأذكار، السيرة، بيانات الصفحات والأجزاء)
│   ├── hooks/                        # خطافات React المخصصة (useOnlineStatus, usePWAInstall)
│   ├── repositories/                 # طبقة المستودعات المحلية (userSpaceRepository, libraryRepository, listeningHistoryRepository, searchHistoryRepository)
│   ├── services/                     # محرك البحث الإسلامي الموحد (unifiedSearchService.ts)
│   ├── types/                        # تعريفات الأنواع الصارمة (quran.ts, library.ts, searchNavigation.ts)
│   └── utils/                        # 19 وحدة منطقية (أحكام التجويد، معجم المفردات، مواقيت الصلاة، الأذان، التظليل، الختمات، التخزين)
└── tests/                            # حزم الاختبارات الآلية الـ 6 (Batch 1 -> Batch 4B/C)
```

### 1.2 وظيفة المكونات الأساسية وعلاقاتها
1. **`src/App.tsx`**:
   - يدير الحالة العليا للتطبيق: العرض النشط (`dashboard` | `mushaf` | `dedication` | `seerah`)، رقم الصفحة الحالية (`currentPage`)، الوضع الليلي (`isNightMode`)، القارئ المختار (`selectedReciter`)، وحالة وضع التركيز في المصحف (`isMushafFocusActive`).
   - يحمّل النوافذ الـ 16 الفرعية عند الطلب فقط عبر `React.lazy` و`Suspense` مع التركيب المشروط (`Conditional Mounting`) لخفض استهلاك الذاكرة الأولي.
2. **`src/components/Dashboard.tsx`**:
   - الشاشة الرئيسية للتطبيق؛ تعرض بطاقة الإهداء الوقفية، بطاقة مواقيت الصلاة (مع عزل العداد الحي كل ثانية داخل مكون فرعي مذكر `PrayerCardLiveSection` مغلف بـ `React.memo` لحماية الصفحة من إعادة التصيير)، وبطاقات الوصول السريع المزودة بأيقونات `RuhCardEmblem`.
3. **`src/components/MushafViewer.tsx` + `src/components/IslamicBorderFrame.tsx`**:
   - قارئ مصحف المدينة التفاعلي والمصور (604 صفحات):
     - يدعم **المصحف التفاعلي بالرسم العثماني** (مع تلوين أحكام التجويد `tajweedParser.tsx` وشمسية أرقام الآيات) و**المصحف المصور** (مع محرك التحميل المسبق وفك التشفير المسبق `img.decode()` لـ ±3 صفحات مجاورة).
     - يدعم نمطي التصفح: **تقليب الصفحات الجانبي (`page-flip`)** و**التمرير العمودي المستمر (`vertical-scroll` / Infinite Vertical Scroll)**.
     - يدعم **وضع التركيز التام (`Focus Mode`)** عند النقر في منتصف الصفحة لإخفاء كافة عناصر الواجهة والأزرار وإظهارها بنقرة واحدة.
     - يدعم **اللمس السريع (`Long Press — 360ms`)** على أي آية لفتح `PageActionModal` مباشرة، مع ميزة **تمييز الآيات بالألوان (`أصفر، أخضر، أزرق`)** وحفظها في `localStorage` (`rwr_ayah_highlights_v1`).
4. **`src/components/UserSpaceModal.tsx` + `src/repositories/userSpaceRepository.ts`**:
   - قسم **«مساحتي» (مساحة المستخدم الموحدة)**: يجمع آخر موضع قراءة، القراء المفضلين (`rwr_favorite_reciters_v1`) مع التشغيل المباشر دون بحث، العلامات المرجعية، سجل الاستماع (آخر 20 تلاوة)، الختمات الجارية، الأحاديث المفضلة، وإدارة التنزيلات.
5. **`src/components/DedicationPage.tsx` + `src/components/DedicationModal.tsx`**:
   - صفحة الإهداء الوقفية المستقلة (`/dedication`) والنافذة المنبثقة للإهداء، مع ضمان عرض اسم المهدى إليه (**رَمَضَان أَحْمَد الشَّدَّاد**) في سطر واحد دائماً (`whitespace-nowrap`) ومشاركة الرابط المباشر أو بطاقة الإهداء.
6. **`src/components/ShareStudioModal.tsx`**:
   - استوديو النشر والمشاركة الدعوية لتوليد بطاقات عالية الدقة (`1080×1080` و`1080×1920`) عبر HTML5 Canvas API محلياً بالكامل دون اتصال خارجي.

### 1.3 مصادر البيانات والخدمات المحلية والخارجية
- **البيانات المحلية (100% Offline-First):**
  - القرآن الكريم (`public/data/quran.json`)، فهرس السور (`public/data/surahs.json`)، التفسير الميسر (`public/data/tafsir-by-page.json`)، الأحاديث النبوية (`src/data/canonicalHadiths.ts` و`src/data/hadiths.ts`)، الأذكار (`src/data/azkar.ts`)، السيرة النبوية (`src/data/seerah.ts`)، معجم الكلمات (`src/utils/quranLexicon.ts`)، وحساب مواقيت الصلاة والقبلة الفلكي (`src/utils/prayerTimes.ts`).
- **الخدمات الخارجية الاختيارية (تُجلب عند توفر الإنترنت مع بديل محلي آمن):**
  - التلاوات الصوتية للقراء الـ 18 من `everyayah.com` و`mp3quran.net` (`src/data/reciters.ts`).
  - صور صفحات المصحف المصور من شبكات CDN موثوقة (`cdn.jsdelivr.net/gh/GovarJabbar/Quran-PNG`, `raw.githubusercontent.com`, `files.quran.app`) مع التبديل التلقائي بين المزودين عند الفشل.
  - التفاسير الموسعة الإضافية من `api.quran-tafseer.com` / `alquran.cloud` مع التخزين المؤقت في `localStorage` والرجوع التلقائي للتفسير الميسر المحلي عند انقطاع الإنترنت.

---

## 2. فحص الأخطاء البرمجية والهندسية (Code & Engineering Audit)

تم إجراء فحص شامل لمترجم TypeScript (`tsc --noEmit`)، وبناء الإنتاج (`vite build`)، وفحص شجرة الاستيرادات، وإدارة الحالة، والذاكرة:

### تصنيف الملاحظات الهندسية:
- **Critical (أخطاء حرجة): `0` (لا يوجد)**
- **High (أخطاء عالية التأثير): `0` (لا يوجد)**
- **Medium (ملاحظات متوسطة): `1`**
  1. **حجم الحزمة الرئيسية (`dist/assets/index-*.js` ~ 1,015 KB / 250 KB gzip):**
     - **التفسير:** يعود ذلك إلى تضمين بيانات المعجم والبيانات المرجعية الفورية داخل الحزمة الرئيسية لضمان استجابة لحظية (`0ms`) دون اتصال بالإنترنت. جميع النوافذ الـ 16 مقسمة بالفعل عبر `React.lazy` إلى حزم مستقلة صغيرة (`9 KB` إلى `62 KB`).
- **Low (تحسينات غير عاجلة): `2`**
  1. **مكونات إرثية غير مستخدمة حالياً في `src/components/`:**
     - `src/components/MushafHeader.tsx`
     - `src/components/MushafFooter.tsx`
     - `src/components/SurahSideProgressIndicator.tsx`
     - **التفسير:** تم استبدالها في الدفعات السابقة بـ `IslamicBorderFrame.tsx` المدمج وشريط الأدوات العائم في `MushafViewer.tsx`. تُركت في المستودع للحفاظ على التوافق التاريخي ويمكن أرشفتها مستقبلاً.
  2. **تحذير معلوماتي في `vite.config.ts` حول `__dirname` في Vite 8:**
     - **التفسير:** يظهر تنبيه غير مانع للبناء يقترح استخدام `import.meta.dirname` مستقبلاً بدلاً من `__dirname` في السطر 11 من `vite.config.ts`.

---

## 3. نتائج تشغيل الاختبارات الفعلية (Actual Test Execution Results)

تم تشغيل جميع مجموعات الاختبارات الست الفعليّة عبر `npx tsx`:

| رقم | ملف الاختبار | الحالة | عدد الاختبارات / التحققات | التفاصيل |
|---|---|---|---|---|
| 1 | `tests/batch1Verification.test.ts` | **PASS ✓** | 9 / 9 | مفاتيح التخزين الـ 5، آخر صفحة، الفواصل، الختمات، سجل الاستماع (سقف 20)، الإهداء، و`UserSpaceRepository` |
| 2 | `tests/batch2Verification.test.ts` | **PASS ✓** | 32 / 32 | تطبيع البحث العربي، التوجيه الآمن، مستودع سجل البحث، مستودع المكتبة الإسلامية، وعدم التراجع |
| 3 | `tests/batch3AVerification.test.ts` | **PASS ✓** | 5 / 5 (24 assertion) | بصمات SHA-256، قالب النسخ الشرعي الحرفي في `TafsirModal`، واللوحة الرئيسية وقارئ المصحف |
| 4 | `tests/batch3BVerification.test.ts` | **PASS ✓** | 5 / 5 | بصمات SHA-256، حسابات مواقيت الصلاة والقبلة، إعدادات الأذان المستقلة لكل صلاة، وخطة الحفظ |
| 5 | `tests/batch4AServiceWorker.test.ts` | **PASS ✓** | 6 / 6 | ملكية الكاشات، التثبيت الذري، التراجع الآمن عند التعارض (`-r3`)، `Single-Flight`، ومعالجة `QuotaExceededError` |
| 6 | `tests/batch4BDedicationAndStability.test.ts` | **PASS ✓** | 6 / 6 (24 assertion) | بصمات SHA-256، خلو 78 ملفاً من `Sparkles`، صفحة `/dedication` المستقلة، اسم الوقف في سطر واحد، واستوديو النشر |

- **فحص `npm run lint` (`tsc --noEmit`):** **نجح بنسبة 100% (0 أخطاء)**
- **فحص `npm run build` (`vite build`):** **نجح بنسبة 100% خلال 1.21 ثانية**
- **ملاحظة حول `npm test`:** لا يوجد سكريبت موحد باسم `"test"` داخل `package.json` حالياً (وفق تعليمات التدقيق، لم يتم تعديل `package.json` أثناء الفحص، ويتم تشغيل الاختبارات مباشرة عبر `npx tsx tests/<file>.ts`).

---

## 4. حماية القرآن الكريم والبيانات الشرعية وصفحة الإهداء (Sacred Data & Dedication Integrity)

تم التحقق الرياضي الصارم عبر `sha256sum` وفحص بنية البيانات الشرعية:

| الملف المحمي | بصمة SHA-256 الفعلية | البصمة المرجعية المعتمدة | المطابقة والتفاصيل |
|---|---|---|---|
| `public/data/quran.json` | `d07bf7a96e725781b369693c694d976ea54fcae8bb66f2aacbb0bcb1124c87d4` | `d07bf7a96e725781b369693c694d976ea54fcae8bb66f2aacbb0bcb1124c87d4` | **100% مطابق** (1,648,713 بايت — 114 سورة — 6,236 آية — 604 صفحات) |
| `public/data/surahs.json` | `96223975e0df61975110d3d7a95eb2b998da332775448e5ffd61be02a10c8ab2` | `96223975e0df61975110d3d7a95eb2b998da332775448e5ffd61be02a10c8ab2` | **100% مطابق** (36,970 بايت — 114 سورة كاملة) |
| `public/data/tafsir-by-page.json` | `93bc94f82dfa9edbc0cb0ecae0fa4408272153a367e36745ae50f854221f96b8` | `93bc94f82dfa9edbc0cb0ecae0fa4408272153a367e36745ae50f854221f96b8` | **100% مطابق** (4,462,825 بايت — 604 صفحات تفسير ميسر موثق) |
| `src/components/DedicationPage.tsx` | `71c8e8edf5d66e7e8c826ce270f52e7b3cf38371a63869c6c35770c80b2456ba` | `71c8e8edf5d66e7e8c826ce270f52e7b3cf38371a63869c6c35770c80b2456ba` | **100% سليم ومحفوظ** دون أي تعديل |

- **تأكيد شرعي:** لا توجد أي نصوص قرآنية مولدة بالذكاء الاصطناعي في أي جزء من المشروع؛ جميع الآيات تُقرأ حصراً من `public/data/quran.json` وتُنسخ حرفياً بكامل التشكيل والرسم العثماني دون أي تطبيع.

---

## 5. الفحص الوظيفي والبصري والعمل دون إنترنت (Functional, Visual & Offline Audit)

### 5.1 التجاوب مع الشاشات الصغيرة (320px / 360px / 390px / 412px) والوضعين الفاتح والداكن
- **اسم المهدى إليه (`رَمَضَان أَحْمَد الشَّدَّاد`):** محمي بـ `whitespace-nowrap` مع قياس خط متجاوب `clamp(...)` في جميع المكونات الـ 5 (`DedicationPage`, `DedicationModal`, `Dashboard`, `SplashScreen`, `IslamicSettingsModal`) لضمان ظهوره في سطر واحد كامل حتى على عرض `320px`.
- **الشريط العلوي في الصفحة الرئيسية (`Dashboard Header`):** أزرار التحكم الخمسة مضبوطة بأبعاد متطابقة (`w-9 h-9` على الجوال و`h-10` على الشاشات الأكبر) دون أي قص أفقي.
- **الوضع الفاتح والداكن (`Light & Dark Mode`):** معرفة عبر `@custom-variant dark (&:where(.dark, .dark *));` في `src/index.css` ومتزامنة مع جذر المستند `document.documentElement.classList.toggle('dark', isNightMode)` ومع ألوان ورق المصحف الثلاثة (`أخضر المدينة mint`، `ورق كريمي cream`، `ورق شاموا sepia`).
- **ميزات المصحف التفاعلي الحديثة:**
  - **وضع التركيز التام (`Focus Mode`):** إخفاء كافة الأشرطة والأزرار عند النقر في منتصف الصفحة وإظهارها بنقرة واحدة.
  - **التمرير العمودي المستمر (`Infinite Vertical Scroll`) وتقليب الصفحات (`Page Flip`):** قابل للتبديل من إعدادات التطبيق ومن درج أدوات المصحف.
  - **اللمس السريع (`Long Press — 360ms`) وتمييز الآيات بالألوان (`أصفر، أخضر، أزرق`):** محفوظ محلياً في `localStorage` (`rwr_ayah_highlights_v1`).
  - **القراء المفضلون في قسم «مساحتي»:** تبويب وقسم مخصص للوصول المباشر وتشغيل التلاوة بضغطة واحدة دون بحث (`rwr_favorite_reciters_v1`).

### 5.2 فحص العمل دون إنترنت (Service Worker & Cache Storage)
- عامل الخدمة `public/sw.js` (الإصدار `SW_VERSION = '11'`) يخزن مسبقاً (`STATIC_PRECACHE`) كلاً من:
  - `/`, `/index.html`, `/manifest.webmanifest`, `/icon.svg`, `/pwa-192x192.png`, `/pwa-512x512.png`, `/apple-touch-icon.png`, `/data/surahs.json`, `/data/quran.json`.
- يتحقق عامل الخدمة من بصمات SHA-256 لملفي `quran.json` و`surahs.json` قبل ختم الكاش بـ `VERIFIED_CACHE_SEAL`.
- ملف الأيقونات الموحد `/assets/emblems/ruh-emblems-sprite.svg` يُخزن تلقائياً في `Cache Storage` تحت المفتاح `rwr-emblems-sprite-cache-v1` مع نسخة احتياطية مضمنة في الذاكرة للعمل الفوري دون إنترنت.

---

## 6. فحص الأمان والخصوصية (Security & Privacy Audit)

- **المفاتيح السرية وملفات البيئة:** لا يوجد أي ملف `.env` يحتوي على مفاتيح سرية، ولا توجد أي مفاتيح API مضمنة في الشيفرة المصدرية. ملف `.env.example` يحتوي فقط على قوالب نصية توضيحية (`MY_GEMINI_API_KEY`, `MY_APP_URL`).
- **خصوصية بيانات المستخدم:** جميع بيانات المستخدم (موضع القراءة، العلامات، الختمات، تظليل الآيات، القراء المفضلون، سجل الاستماع، وإحداثيات المواقيت) تُحفظ محلياً في متصفح المستخدم (`localStorage` / `Cache Storage`) ولا تُرسل إلى أي خادم خارجي.

---

## 7. فحص الهوية البصرية والأصول (Visual Identity & Assets Inventory)

### 7.1 الأصول البصرية الموجودة حالياً
- `public/brand/logo-horizontal.svg` — الشعار الأفقي الرسمي لـ «رَوْحٌ وَرَيْحَانٌ».
- `public/brand/symbol-mark.svg` — الرمز الهندسي المستقل للهوية.
- `public/assets/emblems/ruh-emblems-sprite.svg` — ملف SVG Sprite الموحد الذي يضم 12 شعاراً زخرفياً (`RuhCardEmblem`) بدرع المحراب المذهب والشمسة المثمنة.
- `public/assets/ui/pattern-emerald.svg` و`public/assets/ui/pattern-ivory.svg` — أنماط الخلفيات الزخرفية للوضعين الداكن والفاتح.
- `public/icon.svg`, `public/pwa-192x192.png`, `public/pwa-512x512.png`, `public/apple-touch-icon.png` — أيقونات التطبيق والـ PWA.

### 7.2 توصيات مرحلة تطوير الهوية البصرية المستقلة بعد التسليم إلى Manus
- توحيد صورة بطاقة المشاركة الافتراضية (`og:image` بقياس `1200×630` PNG) لصفحتي `/` و`/dedication` باستخدام الهوية البصرية المرفقة.
- إنتاج نسخ محلية من الخطوط القرآنية (`Amiri Quran`, `Amiri`, `Cairo`) بصيغة `woff2` داخل `public/fonts/` للاستغناء الكامل عن جلب الخطوط من `fonts.googleapis.com` عند التثبيت الأول دون إنترنت.

---

## 8. فحص النسخ الاحتياطية في `.backups/` (Backups Verification)

جميع الأرشيفات السبعة في مجلد `.backups/` موجودة وسليمة وتطابق بصمات SHA-256 المسجلة لها بنسبة 100%:

| ملف الأرشيف في `.backups/` | الحجم (بايت) | بصمة SHA-256 المتحققة | الحالة |
|---|---|---|---|
| `ruh_wa_rihan_snapshot_pre_batch1.tar.gz` | `3,001,738` | `89343824c570dac5dc92eead5aecab0df3228fa7f02107e885b07529451c9439` | **مطابق 100% ✓** |
| `ruh_wa_rihan_snapshot_pre_batch2.tar.gz` | `5,151,398` | `be3abc6b8f781391640356f1da2ac912f00f4f85460d42f54e73fda33c4fab4d` | **مطابق 100% ✓** |
| `ruh_wa_rihan_snapshot_pre_batch3a.tar.gz` | `5,173,277` | `adffe9ff02165577eb0814f59469b94511fc246660fe9e84775af2d1030d6fbc` | **مطابق 100% ✓** |
| `ruh_wa_rihan_snapshot_pre_batch3a_hotfix.tar.gz` | `6,706,095` | `45caf4cf3f56bedf188945611dffcc9cd9ff6ec95c688136cd5365cba821f53f` | **مطابق 100% ✓** |
| `ruh_wa_rihan_snapshot_pre_batch3b.tar.gz` | `6,708,961` | `b58089c933034fd8a49d83065b9b409f9b53b6cebb0f9dbce7ad2eb8cca8d327` | **مطابق 100% ✓** |
| `ruh_wa_rihan_snapshot_pre_mushaf_contrast_fix.tar.gz` | `6,720,657` | `ab680e0aa0b44934230f9ab5e3a72965ca846366342f98f3b4cd0972073e6362` | **مطابق 100% ✓** |
| `ruh_wa_rihan_snapshot_pre_mushaf_fullscreen_design.tar.gz` | `6,995,689` | `2056e980bc9d12a59cba7f70e798926bda9531e0fad7f800deaaca14f3cbddf0` | **مطابق 100% ✓** |

---

## 9. دليل الاستيراد والتشغيل في منصة Manus (Manus Quick-Start Guide)

1. **فك ضغط حزمة التسليم (`ruh_wa_rayhan_manus_handover.tar.gz`):**
   ```bash
   tar -xzf ruh_wa_rayhan_manus_handover.tar.gz
   ```
2. **تثبيت الاعتماديات:**
   ```bash
   npm install
   # أو باستخدام bun:
   bun install
   ```
3. **تشغيل خادم التطوير (المنفذ 3000):**
   ```bash
   npm run dev
   ```
4. **التحقق من الأنواع والبناء للإنتاج:**
   ```bash
   npm run lint
   npm run build
   ```
5. **تشغيل حزم الاختبارات الآلية الـ 6:**
   ```bash
   for t in tests/*.test.ts; do npx tsx "$t"; done
   ```
