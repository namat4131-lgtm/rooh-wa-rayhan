import React from 'react';
import { ArrowRight, ShieldCheck, MapPin, EyeOff, BookOpen, Headphones, FileCheck2 } from 'lucide-react';
import { KING_FAHD_TRANSLATIONS } from '../services/kingFahdTranslations';

interface AboutAppViewProps {
  onBack: () => void;
}

const LinkText: React.FC<{ href: string; children: React.ReactNode }> = ({ href, children }) => (
  <a
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    dir="ltr"
    className="font-bold underline underline-offset-4 hover:opacity-80 break-all inline"
    style={{ color: 'var(--theme-primary)' }}
  >
    {children}
  </a>
);

export const AboutAppView: React.FC<AboutAppViewProps> = ({ onBack }) => {
  return (
    <div dir="rtl" className="w-full max-w-2xl mx-auto px-4 sm:px-6 pt-4 pb-[max(3rem,calc(var(--rwr-safe-bottom,0px)+2rem))] space-y-5">
      {/* الترويسة */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-3.5 rounded-2xl border inline-flex items-center gap-2 text-xs sm:text-sm font-bold transition-colors active:scale-95 cursor-pointer rwr-focus"
          style={{
            backgroundColor: 'var(--theme-surface)',
            borderColor: 'var(--theme-border)',
            color: 'var(--theme-text-heading)',
          }}
        >
          <ArrowRight className="w-4 h-4" />
          <span>الرئيسية</span>
        </button>

        <h1
          className="font-surah-title font-bold text-2xl sm:text-3xl leading-snug"
          style={{ color: 'var(--theme-text-heading)' }}
        >
          عن التطبيق
        </h1>
      </div>

      {/* بطاقة الشعار والصدقة الجارية */}
      <section
        aria-label="نبذة عن تطبيق روح وريحان"
        className="rounded-[28px] border p-6 sm:p-8 text-center space-y-5 shadow-[0_10px_28px_-16px_rgba(20,30,22,0.14)]"
        style={{
          backgroundColor: 'var(--theme-surface)',
          borderColor: 'var(--theme-border)',
        }}
      >
        <div className="flex justify-center">
          <div
            className="w-28 h-28 sm:w-32 sm:h-32 rounded-full overflow-hidden border-2 shadow-md"
            style={{
              borderColor: 'var(--theme-accent)',
              backgroundColor: 'var(--theme-surface-alt)',
            }}
          >
            <img
              src="/logo.png"
              alt="شعار تطبيق روح وريحان"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover scale-[1.06]"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <h2
            className="font-surah-title font-bold text-2xl sm:text-3xl"
            style={{ color: 'var(--theme-primary)' }}
          >
            روح وريحان
          </h2>
          <p
            className="text-sm sm:text-base font-semibold leading-[2] text-center max-w-xl mx-auto pt-2"
            style={{ color: 'var(--theme-text-heading)' }}
          >
            تطبيق روح وريحان صدقة جارية عن رمضان أحمد الشداد رحمه الله، وعن موتى المسلمين. تطبيق مجاني بالكامل، بلا إعلانات، وغير ربحي، وُضع ابتغاء وجه الله تعالى. لا تنسوه من دعائكم.
          </p>
        </div>
      </section>

      <section aria-label="نسبة بيانات المدن" className="rounded-[28px] border p-6 text-sm leading-8" style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)', color: 'var(--theme-text)' }}><p>بيانات المدن والأسماء العربية مأخوذة من قاعدة <LinkText href="https://www.geonames.org/">GeoNames</LinkText> (cities5000)، وهي مرخصة بموجب <LinkText href="https://creativecommons.org/licenses/by/4.0/">Creative Commons Attribution 4.0 International (CC BY 4.0)</LinkText>.</p></section>{/* قسم المصادر والتراخيص الموحد (النص الحرفي الكامل) */}
      <section
        aria-label="المصادر والتراخيص"
        className="rounded-[26px] border p-5 sm:p-6 space-y-4 shadow-[0_8px_24px_-16px_rgba(20,30,22,0.12)]"
        style={{
          backgroundColor: 'var(--theme-surface)',
          borderColor: 'var(--theme-border)',
        }}
      >
        <div className="flex items-center gap-2.5">
          <div
            className="w-10 h-10 rounded-xl border flex items-center justify-center shrink-0"
            style={{
              backgroundColor: 'var(--theme-primary-soft)',
              borderColor: 'var(--theme-border)',
              color: 'var(--theme-primary)',
            }}
          >
            <FileCheck2 className="w-5 h-5" />
          </div>
          <div>
            <h2
              className="font-surah-title font-bold text-xl leading-snug"
              style={{ color: 'var(--theme-text-heading)' }}
            >
              المصادر والتراخيص
            </h2>
          </div>
        </div>

        <p
          className="text-xs sm:text-sm leading-relaxed"
          style={{ color: 'var(--theme-text-muted)' }}
        >
          كل قسم في التطبيق موثّق هنا بمصدره الفعلي وترخيصه وطريقة استخدامه بوضوح وصدق، مع نسبة كل عمل إلى مصدره وعدم ادعاء ترخيص غير مثبت لأي محتوى.
        </p>

        <div className="space-y-3">
          {/* ١) المصحف الشمرلي الأصلي (٥٢٢ صفحة) */}
          <div
            className="rounded-2xl border p-4 space-y-2 text-xs sm:text-sm leading-relaxed"
            style={{
              backgroundColor: 'var(--theme-reading-bg)',
              borderColor: 'var(--theme-border)',
            }}
          >
            <h3 className="font-extrabold text-sm sm:text-[15px]" style={{ color: 'var(--theme-text-heading)' }}>
              ١) المصحف الشمرلي الأصلي (٥٢٢ صفحة)
            </h3>
            <p style={{ color: 'var(--theme-text-muted)' }}>
              المصحف الشمرلي الأصلي: خط محمد سعد إبراهيم (حداد)، إصدار V.4 بتاريخ 11-3-2023، بإذن غلافه للنسخ والتداول غير التجاري: «هذا المصحف مجاني ويجوز نسخه وتداوله على أن يعامل بكل احترام ولا يجوز استخدامه في الأغراض التجارية». الموقع الأصلي لمشروع الشمرلي الرقمي (كما هو مذكور في مصدر الإصدار):{' '}
              <LinkText href="https://elgharibshamarly.site/">https://elgharibshamarly.site/</LinkText>{' '}
              وتُحمّل صفحات الشمرلي في هذا التطبيق من مستودع روح وريحان المستقل (rooh-wa-rayhan-shamarli) لضمان عزل الملفات واستقلاليتها.
            </p>
            <p style={{ color: 'var(--theme-text-muted)' }}>
              خطوط كلمات وصفحات الشمرلي لبطاقات الآيات (سلسلة Elgharib A001–A076): الرسم الأصلي لورثة الخطاط محمد سعد إبراهيم (حداد)، والبرمجة والترتيب البرمجي لأحمد الغريب، بترخيص للاستخدام الشخصي والخيري والتطوعي فقط (يُمنع الاستخدام التجاري أو البيع أو التعديل أو إعادة الرسم). الروابط الرسمية:{' '}
              <LinkText href="https://t.me/ElgharibFile">https://t.me/ElgharibFile</LinkText>
              {' • '}
              <LinkText href="https://elgharibshamarly.site/">https://elgharibshamarly.site/</LinkText>
              {' • '}
              <LinkText href="https://am9li9.com">https://am9li9.com</LinkText>
              . تُحمّل الخطوط عند الطلب فقط دون أي تعديل على ملفاتها؛ ويكتمل بها نطاق A001–A076 كاملاً (٧٦ ملفاً، تغطي الفاتحة والبقرة وآل عمران — ٤٩٣ آية). أما الآيات من سورة النساء (٤:١) إلى الناس (١١٤:٦) فتُقتص مباشرة من صفحات المصحف الشمرلي الأصلي (٥٢٢ صفحة) دون أي خط عربي بديل.
            </p>
          </div>

          {/* ٢) المصحف العثماني (مصحف المدينة النبوية — ٦٠٤ صفحة) */}
          <div
            className="rounded-2xl border p-4 space-y-2 text-xs sm:text-sm leading-relaxed"
            style={{
              backgroundColor: 'var(--theme-reading-bg)',
              borderColor: 'var(--theme-border)',
            }}
          >
            <h3 className="font-extrabold text-sm sm:text-[15px]" style={{ color: 'var(--theme-text-heading)' }}>
              ٢) المصحف العثماني (مصحف المدينة النبوية — ٦٠٤ صفحة)
            </h3>
            <p style={{ color: 'var(--theme-text-muted)' }}>
              المصحف العثماني: مصحف المدينة المنورة الصادر عن مجمع الملك فهد لطباعة المصحف الشريف:{' '}
              <LinkText href="https://qurancomplex.gov.sa/">https://qurancomplex.gov.sa/</LinkText>{' '}
              صور صفحات المصحف: Quran Foundation (حيث تُحمّل الصور الرقمية للصفحات وقت التشغيل من خوادم files.quran.app، ولا تُعاد استضافتها).
            </p>
          </div>

          {/* ٣) نص القرآن وخط المصحف */}
          <div
            className="rounded-2xl border p-4 space-y-2 text-xs sm:text-sm leading-relaxed"
            style={{
              backgroundColor: 'var(--theme-reading-bg)',
              borderColor: 'var(--theme-border)',
            }}
          >
            <h3 className="font-extrabold text-sm sm:text-[15px]" style={{ color: 'var(--theme-text-heading)' }}>
              ٣) نص القرآن وخط المصحف
            </h3>
            <p style={{ color: 'var(--theme-text-muted)' }}>
              نص القرآن: Tanzil Quran Text (Uthmani, Version 1.1) من مشروع Tanzil (
              <LinkText href="https://tanzil.net/download/">https://tanzil.net/download/</LinkText>
              )، بترخيص Creative Commons Attribution 3.0 (CC BY 3.0) للنص القرآني العربي فقط (وليس للترجمات): نسخ حرفية فقط دون تغيير، مع ذكر المصدر (Tanzil Project) ورابط tanzil.net وإبقاء إشعار الحقوق. قوبل النص حرفاً حرفاً بتاريخ 2026-12-15. الحالة: مصدّق.
            </p>
            <p style={{ color: 'var(--theme-text-muted)' }}>
              خط المصحف: خط مجمع الملك فهد KFGQPC HAFS (
              <LinkText href="https://qurancomplex.gov.sa/fonts/hafs">https://qurancomplex.gov.sa/fonts/hafs</LinkText>
              )، بالترخيص المضمّن داخل ملف الخط نفسه: استخدام ونسخ وتوزيع مجاناً بشرط عدم البيع وعدم التعديل أو التحويل، والملف موزع كما هو حرفياً. الحالة: مصدّق.
            </p>
          </div>

          {/* ٤) التفسير وعلوم الآية */}
          <div
            className="rounded-2xl border p-4 space-y-2 text-xs sm:text-sm leading-relaxed"
            style={{
              backgroundColor: 'var(--theme-reading-bg)',
              borderColor: 'var(--theme-border)',
            }}
          >
            <h3 className="font-extrabold text-sm sm:text-[15px]" style={{ color: 'var(--theme-text-heading)' }}>
              ٤) التفسير وعلوم الآية
            </h3>
            <p style={{ color: 'var(--theme-text-muted)' }}>
              التفسير الميسر، وتفاسير السعدي وابن كثير والطبري والبغوي، وإعراب القرآن، ومعاني الكلمات، وأسباب النزول: من مركز تفسير للدراسات القرآنية (
              <LinkText href="https://tafsir.net">https://tafsir.net</LinkText>
              )، قاعدة البيانات المنشورة tafsircenter/tafsir-mcp-data، بترخيص CC BY 4.0 مع النسبة إلى مركز تفسير للدراسات القرآنية (
              <LinkText href="https://tafsir.net">https://tafsir.net</LinkText>
              ).
            </p>
            <p style={{ color: 'var(--theme-text-muted)' }}>
              التفسير الميسر كتاب مجمع الملك فهد لطباعة المصحف الشريف، والنص الرقمي من مركز تفسير بترخيصه أعلاه؛ لا ادعاء إذن مباشر من المجمع زيادة على ترخيص المركز.
            </p>
            <p style={{ color: 'var(--theme-text-muted)' }}>
              أسباب النزول تغطي 201 آية في 50 سورة؛ ما لا سبب موثقاً له يُقال صراحة ولا يُختلق.
            </p>
            <p style={{ color: 'var(--theme-text-muted)' }}>
              تفسير القرطبي غير مُدرج في قائمة العرض حالياً حتى يتوفر نص بترخيص مفتوح أو إذن مكتوب.
            </p>
            <p className="font-bold" style={{ color: 'var(--theme-primary)' }}>
              المصدر والترخيص: مركز تفسير للدراسات القرآنية (CC BY 4.0) للتفاسير والعلوم المعروضة أعلاه.
            </p>
          </div>

          {/* ٤-ب) ترجمات معاني القرآن في مستودع التصميم */}
          <div
            className="rounded-2xl border p-4 space-y-3 text-xs sm:text-sm leading-relaxed"
            style={{
              backgroundColor: 'var(--theme-reading-bg)',
              borderColor: 'var(--theme-border)',
            }}
          >
            <h3 className="font-extrabold text-sm sm:text-[15px]" style={{ color: 'var(--theme-text-heading)' }}>
              ترجمات معاني القرآن (مستودع التصميم — ١٠ لغات من QuranEnc.com)
            </h3>
            <p style={{ color: 'var(--theme-text-muted)' }}>
              جميع اللغات العشر في مستودع التصميم معتمدة حصراً من مصدر واحد مرخّص وموثّق هو{' '}
              <strong>QuranEnc.com</strong> (موسوعة القرآن الكريم)، بعد التحقّق من شروط إعادة النشر الرسمية في{' '}
              <LinkText href="https://quranenc.com/en/home/about">https://quranenc.com/en/home/about</LinkText>{' '}
              التي تجيز تنزيل الترجمات وإعادة نشرها بشرطَين: (١) عدم التعديل أو الإضافة أو الحذف على نص الترجمة (جرى تحويلها لصيغة JSON وتقسيمها آيةً آية دون المساس بالنص نفسه)، و(٢) النسبة الواضحة إلى الناشر والمصدر <span dir="ltr">QuranEnc.com</span>. ولا تُنسب هذه الترجمات إلى مجمع الملك فهد لطباعة المصحف الشريف.
            </p>
            <p style={{ color: 'var(--theme-text-muted)' }}>
              تُحفظ كل لغة كملف مستقل يُنزَّل عند طلب المستخدم فقط ويعمل بعد ذلك دون إنترنت، مع إمكانية حذفها في أي وقت.
            </p>
            <div className="space-y-2 pt-1">
              {KING_FAHD_TRANSLATIONS.map((tr) => (
                <div
                  key={tr.id}
                  className="rounded-xl border px-3 py-2 text-[11.5px] sm:text-xs leading-relaxed"
                  style={{
                    backgroundColor: 'var(--theme-surface)',
                    borderColor: 'var(--theme-border)',
                  }}
                >
                  <div className="font-bold" style={{ color: 'var(--theme-text-heading)' }}>
                    {tr.nameAr} ({tr.nativeName}) — <span dir="ltr">{tr.translator}</span>
                  </div>
                  <div style={{ color: 'var(--theme-text-muted)' }}>
                    المصدر: <span dir="ltr">{tr.sourceName}</span> • المعرّف: <span dir="ltr">{tr.transId}</span> • الإصدار: <span dir="ltr">v{tr.version}</span> ({tr.lastUpdate})
                    <br />
                    عدد الآيات: {tr.ayahCount.toLocaleString('en-US')} • الحجم: {(tr.estimatedSizeBytes / (1024 * 1024)).toFixed(2)} م.ب ({tr.estimatedSizeBytes.toLocaleString('en-US')} بايت)
                    <br />
                    الترخيص: {tr.licenseName} — <LinkText href={tr.licenseUrl}>{tr.licenseUrl}</LinkText>
                    <br />
                    صفحة الترجمة: <LinkText href={tr.sourceUrl}>{tr.sourceUrl}</LinkText>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ٥) كتب الحديث — حزم المتون المرخصة */}
          <div
            className="rounded-2xl border p-4 space-y-2 text-xs sm:text-sm leading-relaxed"
            style={{
              backgroundColor: 'var(--theme-reading-bg)',
              borderColor: 'var(--theme-border)',
            }}
          >
            <h3 className="font-extrabold text-sm sm:text-[15px]" style={{ color: 'var(--theme-text-heading)' }}>
              ٥) كتب الحديث — حزم المتون المرخصة
            </h3>
            <p style={{ color: 'var(--theme-text-muted)' }}>
              حزم متون الحديث القابلة للتنزيل إلى جهاز المستخدم للقراءة دون إنترنت (صحيح البخاري، صحيح مسلم، سنن أبي داود، جامع الترمذي، سنن ابن ماجه، موطأ مالك، مسند أحمد): من Sanadset 650K (Mghari وBouras وEl Hibaoui، Mendeley Data، DOI: 10.17632/5xth87zwb5.5، الإصدار 5) بترخيص CC BY 4.0: نسخ وتوزيع وتعديل مع النسبة وذكر DOI والإصدار ورابط الترخيص وبيان التغييرات، مع تنبيه المصدر أن محتوى طرف ثالث قد يحتاج إذناً إضافياً.
            </p>
            <p style={{ color: 'var(--theme-text-muted)' }}>
              سنن النسائي الصغرى: من Open-Hadith-Data بترخيص ODbL 1.0 لقاعدة البيانات وDbCL 1.0 لمحتواها: نسبة ومشاركة بالمثل لقاعدة البيانات المشتقة، وحزمتها منفصلة لهذا.
            </p>
            <p style={{ color: 'var(--theme-text-muted)' }}>
              تُقدَّم هذه الحزم بوصفها متوناً حديثية بترقيم مصدرها كما هو (دون طبقة الأبواب أو أحكام الدرجات المضافة)، وتتيح القراءة والبحث دون إنترنت بعد تنزيلها بموافقة المستخدم.
            </p>
            <p className="font-bold" style={{ color: 'var(--theme-primary)' }}>
              مصدر الحزم وترخيصها المعتمد: <LinkText href="https://data.mendeley.com/datasets/5xth87zwb5/5">Sanadset 650K</LinkText> و<LinkText href="https://github.com/mhashim6/Open-Hadith-Data">Open-Hadith-Data</LinkText> — الترخيص المعتمد للحزم: CC BY 4.0 (Sanadset 650K للكتب السبعة) وODbL 1.0 + DbCL 1.0 (Open-Hadith-Data لسنن النسائي الصغرى).
            </p>
          </div>

          {/* ٦) الأذكار والأدعية وأسماء الله الحسنى */}
          <div
            className="rounded-2xl border p-4 space-y-2 text-xs sm:text-sm leading-relaxed"
            style={{
              backgroundColor: 'var(--theme-reading-bg)',
              borderColor: 'var(--theme-border)',
            }}
          >
            <h3 className="font-extrabold text-sm sm:text-[15px]" style={{ color: 'var(--theme-text-heading)' }}>
              ٦) الأذكار والأدعية وأسماء الله الحسنى
            </h3>
            <p style={{ color: 'var(--theme-text-muted)' }}>
              الأذكار: نصوصها من القرآن الكريم والسنة النبوية (ملك عام)، وقوبلت بمصادر الحديث الأصلية، وتُذكر مواضع كتاب حصن المسلم للمقابلة والتوثيق فقط دون ادعاء ترخيص رقمي لطبعته.
            </p>
            <p style={{ color: 'var(--theme-text-muted)' }}>
              الأدعية المأثورة وأسماء الله الحسنى بمعانيها وشواهدها: نصوص القرآن والسنة ملك عام، وتصنيف البطاقات وصياغة المعاني المختصرة إعداد داخلي للتطبيق بالرجوع إلى كتب التفسير وشروح الأسماء المعتمدة للمقابلة.
            </p>
            <p className="font-bold" style={{ color: 'var(--theme-primary)' }}>
              المصدر: نصوص القرآن والسنة النبوية (ملك عام) مع التوثيق والمقابلة بالكتب الأصلية.
            </p>
          </div>

          {/* ٧) فضائل السور والتجويد والقراءات والسيرة */}
          <div
            className="rounded-2xl border p-4 space-y-2 text-xs sm:text-sm leading-relaxed"
            style={{
              backgroundColor: 'var(--theme-reading-bg)',
              borderColor: 'var(--theme-border)',
            }}
          >
            <h3 className="font-extrabold text-sm sm:text-[15px]" style={{ color: 'var(--theme-text-heading)' }}>
              ٧) فضائل السور والتجويد والقراءات والسيرة
            </h3>
            <p style={{ color: 'var(--theme-text-muted)' }}>
              فضائل السور وأسباب النزول والتجويد والقراءات: ما يؤخذ من مركز تفسير للدراسات القرآنية بترخيص CC BY 4.0 مع النسبة.
            </p>
            <p style={{ color: 'var(--theme-text-muted)' }}>
              السيرة النبوية: نص تأليف داخلي مختصر موثق المصادر فقرة فقرة؛ كتب السيرة للمقابلة والتوثيق لا للنسخ.
            </p>
            <p className="font-bold" style={{ color: 'var(--theme-primary)' }}>
              المصدر: مركز تفسير (CC BY 4.0) لما يُجلب منه، وتأليف داخلي مختصر للسيرة النبوية مع ذكر المراجع.
            </p>
          </div>

          {/* ٨) التلاوات الصوتية والأذان */}
          <div
            className="rounded-2xl border p-4 space-y-2 text-xs sm:text-sm leading-relaxed"
            style={{
              backgroundColor: 'var(--theme-reading-bg)',
              borderColor: 'var(--theme-border)',
            }}
          >
            <h3 className="font-extrabold text-sm sm:text-[15px]" style={{ color: 'var(--theme-text-heading)' }}>
              ٨) التلاوات الصوتية والأذان
            </h3>
            <p style={{ color: 'var(--theme-text-muted)' }}>
              التلاوات: MP3Quran.net ينص في سياسة الخصوصية: «جميع الحقوق متاحة للجميع ويحق لأي زائر أو مطور استخدام أي مادة أو رابط من الموقع» (
              <LinkText href="https://www.mp3quran.net/ar/privacy">https://www.mp3quran.net/ar/privacy</LinkText>
              )، والتلاوات منسوبة لقرّائها.
            </p>
            <p style={{ color: 'var(--theme-text-muted)' }}>
              EveryAyah (
              <LinkText href="https://everyayah.com/">https://everyayah.com/</LinkText>
              ): بث مباشر لمقاطع الآيات من خوادمه الأصلية مع النسبة لكل قارئ ومصدره، دون إعادة استضافة أو ادعاء ترخيص مستقل من التطبيق لتلك التسجيلات.
            </p>
            <p style={{ color: 'var(--theme-text-muted)' }}>
              الأذان: تسجيلات الأذان تُبث من مستودع التطبيق وتُنسب للمساجد والمؤذنين المعنيين، ولا يدّعي التطبيق ملكية حقوق التسجيلات الأصلية.
            </p>
            <p className="font-bold" style={{ color: 'var(--theme-primary)' }}>
              المصادر الصوتية: MP3Quran.net (وفق سياسة الإتاحة المنشورة)، وEveryAyah (بث مباشر من المصدر)، وتسجيلات الأذان من مستودع التطبيق.
            </p>
          </div>

          {/* ٩) مواقيت الصلاة والقبلة والتسميع */}
          <div
            className="rounded-2xl border p-4 space-y-2 text-xs sm:text-sm leading-relaxed"
            style={{
              backgroundColor: 'var(--theme-reading-bg)',
              borderColor: 'var(--theme-border)',
            }}
          >
            <h3 className="font-extrabold text-sm sm:text-[15px]" style={{ color: 'var(--theme-text-heading)' }}>
              ٩) مواقيت الصلاة والقبلة والتسميع
            </h3>
            <p style={{ color: 'var(--theme-text-muted)' }}>
              مواقيت الصلاة والقبلة: حساب محلي على جهاز المستخدم بطرق معلنة له، والموقع الجغرافي لا يغادر الجهاز.
            </p>
            <p style={{ color: 'var(--theme-text-muted)' }}>
              بيانات الدول والتقسيمات الإدارية والمدن للبحث اليدوي: من قاعدة البيانات المفتوحة{' '}
              <LinkText href="https://github.com/dr5hn/countries-states-cities-database">
                dr5hn/countries-states-cities-database
              </LinkText>{' '}
              بترخيص Open Database License (ODbL)، محمّلة عند الطلب لكل دولة على حدة دون تضخيم الحزمة (٢٥٠ دولة وإقليم، ٥٬٣٢٧ ولاية/محافظة بأسماء عربية وإنجليزية، و١٧٢٬٣٥٢ مدينة بأسماء إنجليزية مع إثراء أسماء المدن العربية من القائمة المحلية؛ وتتوفر المقاطعات/الأقضية الفرعية من المستوى الثاني لـ ٢٧ دولة فقط في هذا المصدر، بينما لا يغطي جميع الأحياء والمناطق الفرعية لكل دول العالم).
            </p>
            <p style={{ color: 'var(--theme-text-muted)' }}>
              التسميع الصوتي والبحث: معالجة الصوت خاضعة لسياسة متصفح المستخدم وخدمة التعرف فيه، ولا محتوى خارجي جديد.
            </p>
          </div>
        </div>
      </section>

      {/* مصادر المصحف الشريف */}
      <section
        aria-label="مصادر المصحف الشريف"
        className="rounded-[26px] border p-5 sm:p-6 space-y-4 shadow-[0_8px_24px_-16px_rgba(20,30,22,0.12)]"
        style={{
          backgroundColor: 'var(--theme-surface)',
          borderColor: 'var(--theme-border)',
        }}
      >
        <div className="flex items-center gap-2.5">
          <div
            className="w-10 h-10 rounded-xl border flex items-center justify-center shrink-0"
            style={{
              backgroundColor: 'var(--theme-primary-soft)',
              borderColor: 'var(--theme-border)',
              color: 'var(--theme-primary)',
            }}
          >
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h2
              className="font-surah-title font-bold text-xl leading-snug"
              style={{ color: 'var(--theme-text-heading)' }}
            >
              مصادر المصحف الشريف
            </h2>
            <p className="text-xs" style={{ color: 'var(--theme-text-muted)' }}>
              النسخ المعتمدة داخل قسم القرآن في روح وريحان
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {/* 1) المصحف الشمرلي الأصلي */}
          <div
            className="rounded-2xl border p-4 space-y-2 text-xs sm:text-sm leading-relaxed"
            style={{
              backgroundColor: 'var(--theme-reading-bg)',
              borderColor: 'var(--theme-border)',
            }}
          >
            <p className="font-extrabold text-sm sm:text-[15px]" style={{ color: 'var(--theme-text-heading)' }}>
              ١) المصحف الشمرلي الأصلي (٥٢٢ صفحة)
            </p>
            <p style={{ color: 'var(--theme-text-muted)' }}>
              المصحف الشمرلي الأصلي: خط محمد سعد إبراهيم (حداد)، إصدار V.4 بتاريخ 11-3-2023، بإذن غلافه للنسخ والتداول غير التجاري.
            </p>
            <p style={{ color: 'var(--theme-text-muted)' }}>
              الموقع الأصلي لمشروع الشمرلي الرقمي (كما هو مذكور في مصدر الإصدار):{' '}
              <LinkText href="https://elgharibshamarly.site/">https://elgharibshamarly.site/</LinkText>
            </p>
            <p style={{ color: 'var(--theme-text-muted)' }}>
              وتُحمّل صفحات الشمرلي في هذا التطبيق من مستودع روح وريحان المستقل (rooh-wa-rayhan-shamarli) لضمان عزل الملفات واستقلاليتها.
            </p>
          </div>

          {/* 2) المصحف العثماني */}
          <div
            className="rounded-2xl border p-4 space-y-2 text-xs sm:text-sm leading-relaxed"
            style={{
              backgroundColor: 'var(--theme-reading-bg)',
              borderColor: 'var(--theme-border)',
            }}
          >
            <p className="font-extrabold text-sm sm:text-[15px]" style={{ color: 'var(--theme-text-heading)' }}>
              ٢) المصحف العثماني (مصحف المدينة النبوية — ٦٠٤ صفحة)
            </p>
            <p style={{ color: 'var(--theme-text-muted)' }}>
              المصحف العثماني: مصحف المدينة المنورة الصادر عن مجمع الملك فهد لطباعة المصحف الشريف{' '}
              <LinkText href="https://qurancomplex.gov.sa/">https://qurancomplex.gov.sa/</LinkText>.
            </p>
            <p style={{ color: 'var(--theme-text-muted)' }}>
              صور صفحات المصحف: Quran Foundation (حيث تُحمّل الصور الرقمية للصفحات وقت التشغيل من خوادم files.quran.app).
            </p>
          </div>
        </div>
      </section>

      {/* مصادر المحتوى الصوتي */}
      <section
        aria-label="مصادر المحتوى الصوتي"
        className="rounded-[26px] border p-5 sm:p-6 space-y-4 shadow-[0_8px_24px_-16px_rgba(20,30,22,0.12)]"
        style={{
          backgroundColor: 'var(--theme-surface)',
          borderColor: 'var(--theme-border)',
        }}
      >
        <div className="flex items-center gap-2.5">
          <div
            className="w-10 h-10 rounded-xl border flex items-center justify-center shrink-0"
            style={{
              backgroundColor: 'var(--theme-primary-soft)',
              borderColor: 'var(--theme-border)',
              color: 'var(--theme-primary)',
            }}
          >
            <Headphones className="w-5 h-5" />
          </div>
          <div>
            <h2
              className="font-surah-title font-bold text-xl leading-snug"
              style={{ color: 'var(--theme-text-heading)' }}
            >
              مصادر المحتوى الصوتي
            </h2>
            <p className="text-xs" style={{ color: 'var(--theme-text-muted)' }}>
              جهات توفير التلاوات القرآنية وبيانات التوقيت الزمني للآيات
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <div
            className="rounded-2xl border p-4 space-y-1.5 text-xs sm:text-sm leading-relaxed"
            style={{
              backgroundColor: 'var(--theme-reading-bg)',
              borderColor: 'var(--theme-border)',
            }}
          >
            <p className="font-extrabold text-sm sm:text-[15px]" style={{ color: 'var(--theme-text-heading)' }}>
              ١) مكتبة التلاوات القرآنية الشاملة (MP3Quran)
            </p>
            <p style={{ color: 'var(--theme-text-muted)' }}>
              مصدر تلاوات القراء والروايات القرآنية المتواترة وبيانات التوقيت الزمني للآيات:
            </p>
            <LinkText href="https://mp3quran.net/">https://mp3quran.net/</LinkText>
          </div>

          <div
            className="rounded-2xl border p-4 space-y-1.5 text-xs sm:text-sm leading-relaxed"
            style={{
              backgroundColor: 'var(--theme-reading-bg)',
              borderColor: 'var(--theme-border)',
            }}
          >
            <p className="font-extrabold text-sm sm:text-[15px]" style={{ color: 'var(--theme-text-heading)' }}>
              ٢) تلاوات الآيات المفردة والصفحات (EveryAyah)
            </p>
            <p style={{ color: 'var(--theme-text-muted)' }}>
              مصدر المقاطع الصوتية المفردة للآيات والصفحات المستخدمة في التلاوة المتصلة ومشاركة التلاوة المسموعة:
            </p>
            <LinkText href="https://everyayah.com/">https://everyayah.com/</LinkText>
          </div>
        </div>
      </section>

      {/* سياسة التطبيق والخصوصية */}
      <section
        aria-label="سياسة التطبيق والخصوصية"
        className="rounded-[26px] border p-5 sm:p-6 space-y-4 shadow-[0_8px_24px_-16px_rgba(20,30,22,0.12)]"
        style={{
          backgroundColor: 'var(--theme-surface)',
          borderColor: 'var(--theme-border)',
        }}
      >
        <div className="flex items-center gap-2.5">
          <div
            className="w-10 h-10 rounded-xl border flex items-center justify-center shrink-0"
            style={{
              backgroundColor: 'var(--theme-primary-soft)',
              borderColor: 'var(--theme-border)',
              color: 'var(--theme-primary)',
            }}
          >
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h2
              className="font-surah-title font-bold text-xl leading-snug"
              style={{ color: 'var(--theme-text-heading)' }}
            >
              سياسة التطبيق والخصوصية
            </h2>
            <p className="text-xs" style={{ color: 'var(--theme-text-muted)' }}>
              احترام كامل لخصوصية المستخدم
            </p>
          </div>
        </div>

        <ul className="space-y-3">
          <li
            className="rounded-2xl border p-3.5 flex items-start gap-3"
            style={{
              backgroundColor: 'var(--theme-reading-bg)',
              borderColor: 'var(--theme-border)',
            }}
          >
            <ShieldCheck
              className="w-4 h-4 shrink-0 mt-1"
              style={{ color: 'var(--theme-primary)' }}
            />
            <div className="space-y-0.5 text-xs sm:text-sm leading-relaxed">
              <p className="font-extrabold" style={{ color: 'var(--theme-text-heading)' }}>
                لا يجمع بيانات شخصية
              </p>
              <p style={{ color: 'var(--theme-text-muted)' }}>
                لا يطلب التطبيق تسجيل حساب ولا يجمع أو يخزّن أي معلومات شخصية عنك في خوادم خارجية، وتُحفظ تفضيلاتك محلياً على جهازك فقط.
              </p>
            </div>
          </li>

          <li
            className="rounded-2xl border p-3.5 flex items-start gap-3"
            style={{
              backgroundColor: 'var(--theme-reading-bg)',
              borderColor: 'var(--theme-border)',
            }}
          >
            <MapPin
              className="w-4 h-4 shrink-0 mt-1"
              style={{ color: 'var(--theme-accent-strong)' }}
            />
            <div className="space-y-0.5 text-xs sm:text-sm leading-relaxed">
              <p className="font-extrabold" style={{ color: 'var(--theme-text-heading)' }}>
                الموقع الجغرافي محلي فقط
              </p>
              <p style={{ color: 'var(--theme-text-muted)' }}>
                يُستخدم الموقع فقط لحساب مواقيت الصلاة وتحديد اتجاه القبلة على جهازك مباشرة، ولا يُرسل إلى أي جهة خارجية.
              </p>
            </div>
          </li>

          <li
            className="rounded-2xl border p-3.5 flex items-start gap-3"
            style={{
              backgroundColor: 'var(--theme-reading-bg)',
              borderColor: 'var(--theme-border)',
            }}
          >
            <EyeOff
              className="w-4 h-4 shrink-0 mt-1"
              style={{ color: 'var(--theme-primary)' }}
            />
            <div className="space-y-0.5 text-xs sm:text-sm leading-relaxed">
              <p className="font-extrabold" style={{ color: 'var(--theme-text-heading)' }}>
                لا إعلانات ولا تتبع
              </p>
              <p style={{ color: 'var(--theme-text-muted)' }}>
                التطبيق مجاني بالكامل وخالٍ تماماً من الإعلانات أو أدوات التتبع أو التحليلات التجارية.
              </p>
            </div>
          </li>
        </ul>
      </section>
    </div>
  );
};
