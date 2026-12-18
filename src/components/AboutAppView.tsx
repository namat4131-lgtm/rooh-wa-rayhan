import React from 'react';
import { ArrowRight, Heart, ShieldCheck, MapPin, EyeOff, BookOpen, Headphones } from 'lucide-react';

interface AboutAppViewProps {
  onBack: () => void;
}

export const AboutAppView: React.FC<AboutAppViewProps> = ({ onBack }) => {
  return (
    <div dir="rtl" className="w-full max-w-2xl mx-auto px-4 sm:px-6 pt-4 pb-10 space-y-5">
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

        <div className="space-y-1">
          <h2
            className="font-surah-title font-bold text-2xl sm:text-3xl"
            style={{ color: 'var(--theme-primary)' }}
          >
            روح وريحان
          </h2>
        </div>

        <div
          className="rounded-2xl border p-4 sm:p-5 space-y-2"
          style={{
            backgroundColor: 'var(--theme-surface-alt)',
            borderColor: 'var(--theme-border)',
          }}
        >
          <div className="flex justify-center">
            <span
              className="w-8 h-8 rounded-xl flex items-center justify-center"
              style={{
                backgroundColor: 'var(--theme-accent-soft)',
                color: 'var(--theme-accent-strong)',
              }}
              aria-hidden="true"
            >
              <Heart className="w-4 h-4" />
            </span>
          </div>
          <p
            className="text-sm sm:text-base font-semibold leading-[2] text-center"
            style={{ color: 'var(--theme-text-heading)' }}
          >
            تطبيق روح وريحان صدقة جارية عن رمضان أحمد الشداد رحمه الله، وعن موتى المسلمين. تطبيق مجاني بالكامل، بلا إعلانات، وغير ربحي، وُضع ابتغاء وجه الله تعالى. لا تنسوه من دعائكم.
          </p>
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
              <a
                href="https://elgharibshamarly.site/"
                target="_blank"
                rel="noopener noreferrer"
                dir="ltr"
                className="font-bold underline underline-offset-4 hover:opacity-80 break-all"
                style={{ color: 'var(--theme-primary)' }}
              >
                https://elgharibshamarly.site/
              </a>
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
              <a
                href="https://qurancomplex.gov.sa/"
                target="_blank"
                rel="noopener noreferrer"
                dir="ltr"
                className="font-bold underline underline-offset-4 hover:opacity-80 break-all"
                style={{ color: 'var(--theme-primary)' }}
              >
                https://qurancomplex.gov.sa/
              </a>
              .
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
            <a
              href="https://mp3quran.net/"
              target="_blank"
              rel="noopener noreferrer"
              dir="ltr"
              className="font-bold underline underline-offset-4 hover:opacity-80 break-all inline-block"
              style={{ color: 'var(--theme-primary)' }}
            >
              https://mp3quran.net/
            </a>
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
            <a
              href="https://everyayah.com/"
              target="_blank"
              rel="noopener noreferrer"
              dir="ltr"
              className="font-bold underline underline-offset-4 hover:opacity-80 break-all inline-block"
              style={{ color: 'var(--theme-primary)' }}
            >
              https://everyayah.com/
            </a>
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
