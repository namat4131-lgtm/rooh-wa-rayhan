import React, { useState, useEffect } from 'react';
import {
  Bell,
  BellOff,
  BellRing,
  Sun,
  Moon,
  Clock,
  Volume2,
  VolumeX,
  X,
  Check,
  AlertCircle,
  Send,
  ShieldCheck
} from 'lucide-react';
import {
  AzkarNotificationSettings,
  getNotificationSettings,
  saveNotificationSettings,
  requestNotificationPermission,
  getNotificationPermission,
  isNotificationSupported,
  sendTestNotification,
  playSpiritualChime
} from '../utils/notificationService';
import { toArabicDigits } from '../utils/arabicNumbers';

interface NotificationSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NotificationSettingsModal: React.FC<NotificationSettingsModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [settings, setSettings] = useState<AzkarNotificationSettings>(getNotificationSettings());
  const [permission, setPermission] = useState<NotificationPermission>(getNotificationPermission());
  const [isTesting, setIsTesting] = useState<boolean>(false);
  const [testSuccess, setTestSuccess] = useState<boolean>(false);
  const [savedSuccess, setSavedSuccess] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen) {
      setSettings(getNotificationSettings());
      setPermission(getNotificationPermission());
      setTestSuccess(false);
      setSavedSuccess(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const supported = isNotificationSupported();

  const handleRequestPermission = async () => {
    const granted = await requestNotificationPermission();
    setPermission(getNotificationPermission());
    if (granted) {
      const updated = saveNotificationSettings({ enabled: true });
      setSettings(updated);
    }
  };

  const handleToggleMaster = async (enabled: boolean) => {
    if (enabled && permission !== 'granted') {
      const granted = await requestNotificationPermission();
      setPermission(getNotificationPermission());
      if (!granted) return;
    }
    const updated = saveNotificationSettings({ enabled });
    setSettings(updated);
    showSavedFeedback();
  };

  const handleUpdate = (partial: Partial<AzkarNotificationSettings>) => {
    const updated = saveNotificationSettings(partial);
    setSettings(updated);
    showSavedFeedback();
  };

  const showSavedFeedback = () => {
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2000);
  };

  const handleTestNotification = async () => {
    setIsTesting(true);
    setTestSuccess(false);
    const success = await sendTestNotification();
    setIsTesting(false);
    if (success) {
      setTestSuccess(true);
      setTimeout(() => setTestSuccess(false), 4000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#0F2E26]/45 dark:bg-black/70 backdrop-blur-sm animate-fade-in select-none">
      <div
        className="relative w-full max-w-lg max-h-[92vh] bg-[#FFFDF8] dark:bg-[#142621] border border-[#D8D1C0] dark:border-[#243B34] rounded-3xl shadow-2xl flex flex-col overflow-hidden text-[#1C1B18] dark:text-[#F6F2E9]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* رأس النافذة */}
        <div className="px-4 py-3 bg-[#FAF7F0] dark:bg-[#10201C] border-b border-[#D8D1C0] dark:border-[#243B34] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-[#059669]/12 dark:bg-[#059669]/20 border border-[#D8D1C0] dark:border-[#243B34] flex items-center justify-center text-[#0D9488] dark:text-[#14B8A6] font-bold shadow-xs">
              <BellRing className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-[#0F2E26] dark:text-[#F6F2E9] font-surah-title text-base">
                تنبيهات أذكار الصباح والمساء
              </h3>
              <p className="text-[11px] text-[#545149] dark:text-[#B8B3A6]">
                إشعارات هاتفية (Push Notifications) تذكرك بالأوراد في أوقاتها
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-[#545149] dark:text-[#B8B3A6] hover:text-[#0F2E26] dark:hover:text-[#F6F2E9] rounded-xl bg-[#F6F2E9] dark:bg-[#142621] hover:bg-[#FAF7F0] dark:hover:bg-[#1B332C] border border-[#D8D1C0] dark:border-[#243B34] transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* محتوى الإعدادات */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          
          {/* 1. حالة الإذن العام للإشعارات */}
          {!supported ? (
            <div className="p-3 rounded-2xl bg-[#FAF7F0] dark:bg-[#10201C] border border-[#C59B27]/50 dark:border-[#D4AF47]/40 text-xs text-[#1C1B18] dark:text-[#F6F2E9] flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-[#C59B27] dark:text-[#D4AF47] shrink-0" />
              <span>متصفحك الحالي لا يدعم إشعارات الويب أو تعمل في بيئة مقيدة.</span>
            </div>
          ) : permission !== 'granted' ? (
            <div className="p-3.5 rounded-2xl bg-[#FAF7F0] dark:bg-[#10201C] border border-[#C59B27]/60 dark:border-[#D4AF47]/50 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-[#0F2E26] dark:text-[#F6F2E9]">
                  <Bell className="w-4 h-4 text-[#C59B27] dark:text-[#D4AF47]" />
                  <span>تفعيل إذن الإشعارات مطلوب</span>
                </div>
                <span className="text-[10px] bg-[#C59B27]/15 text-[#C59B27] dark:text-[#D4AF47] px-2 py-0.5 rounded-full border border-[#C59B27]/40 font-semibold">
                  غير مفعّل
                </span>
              </div>
              <p className="text-[11px] text-[#545149] dark:text-[#B8B3A6] leading-relaxed">
                لكي يرسل التطبيق تذكيراً بأذكار الصباح والمساء على هاتفك، يرجى الضغط على زر التفعيل والسماح بالإشعارات.
              </p>
              <button
                onClick={handleRequestPermission}
                className="w-full py-2.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm active:scale-95 transition"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>السماح بالإشعارات الآن</span>
              </button>
            </div>
          ) : (
            /* الإذن ممنوح ومفعل */
            <div className="p-3 rounded-2xl bg-[#FAF7F0] dark:bg-[#10201C] border border-[#059669]/40 dark:border-[#059669]/50 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs">
                <span className="w-2.5 h-2.5 rounded-full bg-[#059669] animate-pulse" />
                <span className="font-bold text-[#0F2E26] dark:text-[#F6F2E9]">
                  إذن الإشعارات مفعّل في المتصفح بنجاح
                </span>
              </div>

              {/* زر التبديل الرئيسي */}
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.enabled}
                  onChange={(e) => handleToggleMaster(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-[#D8D1C0] dark:bg-[#243B34] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:right-[2px] after:bg-white after:border-[#D8D1C0] after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#059669]"></div>
              </label>
            </div>
          )}

          {/* 2. قسم أذكار الصباح */}
          <div className="p-3.5 rounded-2xl bg-[#FAF7F0] dark:bg-[#10201C] border border-[#D8D1C0] dark:border-[#243B34] space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#D8D1C0] dark:border-[#243B34]">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-xl bg-[#C59B27]/12 dark:bg-[#D4AF47]/15 text-[#C59B27] dark:text-[#D4AF47] flex items-center justify-center border border-[#C59B27]/35">
                  <Sun className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-[#0F2E26] dark:text-[#F6F2E9] text-xs sm:text-sm font-surah-title">
                    تنبيه أذكار الصباح
                  </h4>
                  <p className="text-[10px] text-[#545149] dark:text-[#B8B3A6]">
                    يبدأ بعد الفجر وحتى شروق الشمس
                  </p>
                </div>
              </div>

              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.morningEnabled}
                  onChange={(e) => handleUpdate({ morningEnabled: e.target.checked })}
                  disabled={!settings.enabled}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-[#D8D1C0] dark:bg-[#243B34] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:right-[2px] after:bg-white after:border-[#D8D1C0] after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#059669] disabled:opacity-40"></div>
              </label>
            </div>

            {/* تحديد وقت أذكار الصباح */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-[#545149] dark:text-[#B8B3A6] flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#0D9488] dark:text-[#14B8A6]" />
                <span>وقت التنبيه:</span>
              </span>

              <input
                type="time"
                value={settings.morningTime}
                onChange={(e) => handleUpdate({ morningTime: e.target.value })}
                disabled={!settings.morningEnabled || !settings.enabled}
                className="bg-[#FFFDF8] dark:bg-[#142621] border border-[#D8D1C0] dark:border-[#243B34] rounded-xl px-2.5 py-1 text-sm text-[#0F2E26] dark:text-[#F6F2E9] font-mono font-bold focus:outline-hidden focus:border-[#059669] disabled:opacity-40"
              />
            </div>

            {/* أوقات سريعة مقترحة */}
            <div className="flex items-center gap-1.5 overflow-x-auto text-[11px] no-scrollbar pt-1">
              <span className="text-[10px] text-[#545149] dark:text-[#B8B3A6] shrink-0">أوقات مقترحة:</span>
              {['05:30', '06:00', '06:30', '07:00'].map((t) => (
                <button
                  key={t}
                  onClick={() => handleUpdate({ morningTime: t })}
                  disabled={!settings.morningEnabled || !settings.enabled}
                  className={`px-2 py-0.5 rounded-lg border text-xs font-mono transition ${
                    settings.morningTime === t
                      ? 'bg-[#059669] text-white font-bold border-[#059669]'
                      : 'bg-[#FFFDF8] dark:bg-[#142621] text-[#1C1B18] dark:text-[#F6F2E9] border-[#D8D1C0] dark:border-[#243B34] hover:border-[#C59B27]'
                  }`}
                >
                  {toArabicDigits(t)}
                </button>
              ))}
            </div>

            {/* معاينة نص إشعار الصباح */}
            <div className="p-2.5 rounded-xl bg-[#FFFDF8] dark:bg-[#142621] border border-[#D8D1C0] dark:border-[#243B34] text-[11px] text-[#545149] dark:text-[#B8B3A6] leading-relaxed font-surah-title">
              <span className="text-[#C59B27] dark:text-[#D4AF47] font-bold">نموذج الإشعار: </span>
              "أصبَحْنا وأصبَحَ المُلْكُ للهِ، والحمدُ للهِ.. حان وقت أذكار الصباح لتحفظك يومك المبارك."
            </div>
          </div>

          {/* 3. قسم أذكار المساء */}
          <div className="p-3.5 rounded-2xl bg-[#FAF7F0] dark:bg-[#10201C] border border-[#D8D1C0] dark:border-[#243B34] space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#D8D1C0] dark:border-[#243B34]">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-xl bg-[#0D9488]/12 dark:bg-[#14B8A6]/15 text-[#0D9488] dark:text-[#14B8A6] flex items-center justify-center border border-[#0D9488]/30">
                  <Moon className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-[#0F2E26] dark:text-[#F6F2E9] text-xs sm:text-sm font-surah-title">
                    تنبيه أذكار المساء
                  </h4>
                  <p className="text-[10px] text-[#545149] dark:text-[#B8B3A6]">
                    يبدأ بعد العصر وحتى غروب الشمس
                  </p>
                </div>
              </div>

              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.eveningEnabled}
                  onChange={(e) => handleUpdate({ eveningEnabled: e.target.checked })}
                  disabled={!settings.enabled}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-[#D8D1C0] dark:bg-[#243B34] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:right-[2px] after:bg-white after:border-[#D8D1C0] after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#059669] disabled:opacity-40"></div>
              </label>
            </div>

            {/* تحديد وقت أذكار المساء */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-[#545149] dark:text-[#B8B3A6] flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#0D9488] dark:text-[#14B8A6]" />
                <span>وقت التنبيه:</span>
              </span>

              <input
                type="time"
                value={settings.eveningTime}
                onChange={(e) => handleUpdate({ eveningTime: e.target.value })}
                disabled={!settings.eveningEnabled || !settings.enabled}
                className="bg-[#FFFDF8] dark:bg-[#142621] border border-[#D8D1C0] dark:border-[#243B34] rounded-xl px-2.5 py-1 text-sm text-[#0F2E26] dark:text-[#F6F2E9] font-mono font-bold focus:outline-hidden focus:border-[#059669] disabled:opacity-40"
              />
            </div>

            {/* أوقات سريعة مقترحة للمساء */}
            <div className="flex items-center gap-1.5 overflow-x-auto text-[11px] no-scrollbar pt-1">
              <span className="text-[10px] text-[#545149] dark:text-[#B8B3A6] shrink-0">أوقات مقترحة:</span>
              {['16:30', '17:00', '17:30', '18:00'].map((t) => (
                <button
                  key={t}
                  onClick={() => handleUpdate({ eveningTime: t })}
                  disabled={!settings.eveningEnabled || !settings.enabled}
                  className={`px-2 py-0.5 rounded-lg border text-xs font-mono transition ${
                    settings.eveningTime === t
                      ? 'bg-[#059669] text-white font-bold border-[#059669]'
                      : 'bg-[#FFFDF8] dark:bg-[#142621] text-[#1C1B18] dark:text-[#F6F2E9] border-[#D8D1C0] dark:border-[#243B34] hover:border-[#C59B27]'
                  }`}
                >
                  {toArabicDigits(t)}
                </button>
              ))}
            </div>

            {/* معاينة نص إشعار المساء */}
            <div className="p-2.5 rounded-xl bg-[#FFFDF8] dark:bg-[#142621] border border-[#D8D1C0] dark:border-[#243B34] text-[11px] text-[#545149] dark:text-[#B8B3A6] leading-relaxed font-surah-title">
              <span className="text-[#C59B27] dark:text-[#D4AF47] font-bold">نموذج الإشعار: </span>
              "أمْسَيْنا وأمْسَى المُلْكُ للهِ، والحمدُ للهِ.. حان وقت أذكار المساء لتحصين نفسك وأهلك."
            </div>
          </div>

          {/* 4. خيار صوت التنبيه */}
          <div className="p-3 rounded-2xl bg-[#FAF7F0] dark:bg-[#10201C] border border-[#D8D1C0] dark:border-[#243B34] flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs">
              {settings.soundEnabled ? (
                <Volume2 className="w-4 h-4 text-[#0D9488] dark:text-[#14B8A6]" />
              ) : (
                <VolumeX className="w-4 h-4 text-[#545149] dark:text-[#B8B3A6]" />
              )}
              <div>
                <div className="font-bold text-[#0F2E26] dark:text-[#F6F2E9]">نغمة التنبيه الروحانية</div>
                <div className="text-[10px] text-[#545149] dark:text-[#B8B3A6]">عزف نغمات هادئة عند صدور الإشعار</div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={playSpiritualChime}
                className="px-2.5 py-1 rounded-lg bg-[#FFFDF8] dark:bg-[#142621] hover:bg-[#F6F2E9] dark:hover:bg-[#1B332C] border border-[#D8D1C0] dark:border-[#243B34] text-[10px] text-[#0F2E26] dark:text-[#D4AF47] font-semibold transition"
                title="سماع نغمة التنبيه"
              >
                تجربة الصوت
              </button>

              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.soundEnabled}
                  onChange={(e) => handleUpdate({ soundEnabled: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-[#D8D1C0] dark:bg-[#243B34] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:right-[2px] after:bg-white after:border-[#D8D1C0] after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#059669]"></div>
              </label>
            </div>
          </div>

          {/* 5. زر تجربة إرسال إشعار فوري على الهاتف أو الجهاز */}
          <div className="pt-1">
            <button
              onClick={handleTestNotification}
              disabled={isTesting}
              className="w-full py-2.5 rounded-2xl bg-[#FAF7F0] dark:bg-[#10201C] hover:bg-[#F6F2E9] dark:hover:bg-[#1B332C] border border-[#C59B27]/55 dark:border-[#D4AF47]/45 text-[#0F2E26] dark:text-[#D4AF47] font-bold text-xs flex items-center justify-center gap-2 transition active:scale-95 shadow-xs disabled:opacity-50"
            >
              <Send className="w-4 h-4 text-[#0D9488] dark:text-[#14B8A6]" />
              <span>{isTesting ? 'جاري إرسال الإشعار التجريبي...' : 'إرسال إشعار تجريبي الآن للتأكد'}</span>
            </button>
          </div>

          {testSuccess && (
            <div className="p-2.5 rounded-xl bg-[#059669]/10 dark:bg-[#059669]/20 border border-[#059669]/40 text-xs text-[#0F2E26] dark:text-[#F6F2E9] flex items-center gap-2 animate-fade-in">
              <Check className="w-4 h-4 text-[#059669] dark:text-[#14B8A6] shrink-0" />
              <span>تم إرسال الإشعار التجريبي بنجاح! راجع شريط إشعارات جهازك.</span>
            </div>
          )}

          {savedSuccess && (
            <div className="p-2 rounded-xl bg-[#C59B27]/12 dark:bg-[#D4AF47]/15 border border-[#C59B27]/40 text-[11px] text-[#0F2E26] dark:text-[#D4AF47] text-center animate-fade-in font-semibold">
              تم حفظ إعدادات التنبيهات تلقائياً ✓
            </div>
          )}

        </div>

        {/* شريط الإغلاق والحفظ */}
        <div className="p-3 bg-[#FAF7F0] dark:bg-[#10201C] border-t border-[#D8D1C0] dark:border-[#243B34] flex items-center justify-between">
          <span className="text-[11px] text-[#545149] dark:text-[#B8B3A6] flex items-center gap-1 font-semibold">
            <Clock className="w-3.5 h-3.5 text-[#0D9488] dark:text-[#14B8A6]" />
            <span>التطبيق يحفظ أوقاتك المحددة تلقائياً</span>
          </span>

          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-[#059669] hover:bg-[#047857] text-white font-bold text-xs active:scale-95 transition shadow-xs"
          >
            إتمام وإغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
