import React, { useState, useEffect, useRef } from 'react';
import { backStack } from '../utils/backStack';
import { Bell, BellOff, X, Volume2, Sunrise, Sunset, MoonStar, CheckCircle2 } from 'lucide-react';
import {
  AppNotificationPrefs,
  APP_NOTIFICATION_ICON,
  getBrowserNotificationPermission,
  getPrayerNotificationState,
  requestAppNotificationPermissionOnce,
} from '../utils/notificationSettings';
import { stopAdhanPreview } from '../utils/adhanManager';

interface NotificationPermissionBannerProps {
  prefs: AppNotificationPrefs;
  onUpdatePrefs: (next: AppNotificationPrefs) => void;
}

/**
 * بطاقة اختيارية هادئة لتفعيل التنبيهات — لا تطلب الإذن تلقائياً ولا تعود بعد الرفض أو الإغلاق
 */
export const NotificationPermissionBanner: React.FC<NotificationPermissionBannerProps> = ({
  prefs,
  onUpdatePrefs,
}) => {
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    getBrowserNotificationPermission()
  );
  const prayerNotifState = getPrayerNotificationState();

  if (permission !== 'default' || prefs.permissionAskedOnce || prayerNotifState === 'denied') {
    return null;
  }

  const handleAllow = async () => {
    const res = await requestAppNotificationPermissionOnce();
    setPermission(res);
    onUpdatePrefs({
      ...prefs,
      prayerAdhan: res === 'granted',
      permissionAskedOnce: true,
    });
  };

  const handleDismiss = () => {
    onUpdatePrefs({ ...prefs, permissionAskedOnce: true });
  };

  return (
    <section
      aria-label="طلب إذن التنبيهات"
      data-testid="notification-permission-banner"
      className="rounded-[24px] border p-4 sm:p-5 space-y-3 shadow-[0_8px_24px_-16px_rgba(20,30,22,0.12)] animate-fade-in"
      style={{
        backgroundColor: 'var(--theme-surface-alt)',
        borderColor: 'var(--theme-border)',
      }}
    >
      <div className="flex items-start gap-3">
        <div
          className="w-11 h-11 rounded-full overflow-hidden border shrink-0"
          style={{
            borderColor: 'var(--theme-accent)',
            backgroundColor: 'var(--theme-surface)',
          }}
        >
          <img
            src={APP_NOTIFICATION_ICON}
            alt="شعار روح وريحان"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover scale-[1.06]"
          />
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <h2
            className="text-sm sm:text-[15px] font-extrabold leading-snug"
            style={{ color: 'var(--theme-text-heading)' }}
          >
            تفعيل تنبيهات الأذان والأذكار
          </h2>
          <p
            className="text-xs sm:text-[13px] leading-relaxed"
            style={{ color: 'var(--theme-text-muted)' }}
          >
            اسمح بالتنبيهات ليذكّرك التطبيق بدخول وقت الصلاة بالأذان المختار، وبمواعيد أذكار الصباح والمساء والنوم في الخلفية. يمكنك التحكم في كل تنبيه أو إيقافه في أي وقت.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2.5 pt-0.5">
        <button
          type="button"
          data-testid="allow-notifications-btn"
          onClick={() => void handleAllow()}
          className="flex-1 min-h-[44px] px-4 rounded-2xl text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer rwr-focus active:scale-[0.99]"
          style={{
            backgroundColor: 'var(--theme-primary)',
            color: '#FFFFFF',
          }}
        >
          <Bell className="w-4 h-4" />
          <span>تفعيل التنبيهات</span>
        </button>
        <button
          type="button"
          data-testid="dismiss-notifications-btn"
          onClick={handleDismiss}
          className="min-h-[44px] px-4 rounded-2xl border text-xs sm:text-sm font-bold cursor-pointer rwr-focus"
          style={{
            backgroundColor: 'var(--theme-surface)',
            borderColor: 'var(--theme-border)',
            color: 'var(--theme-text-muted)',
          }}
        >
          لاحقاً
        </button>
      </div>
    </section>
  );
};

interface NotificationSettingsModalProps {
  isOpen: boolean;
  prefs: AppNotificationPrefs;
  onUpdatePrefs: (next: AppNotificationPrefs) => void;
  onClose: () => void;
}

export const NotificationSettingsModal: React.FC<NotificationSettingsModalProps> = ({
  isOpen,
  prefs,
  onUpdatePrefs,
  onClose,
}) => {
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    getBrowserNotificationPermission()
  );

  useEffect(() => {
    if (isOpen) {
      setPermission(getBrowserNotificationPermission());
    }
  }, [isOpen]);

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;
    return backStack.register(() => {
      onCloseRef.current();
      return true;
    });
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleRequestPermission = async () => {
    const res = await requestAppNotificationPermissionOnce();
    setPermission(res);
    onUpdatePrefs({ ...prefs, permissionAskedOnce: true });
  };

  const toggleField = async (
    field: 'prayerAdhan' | 'morningAzkar' | 'eveningAzkar' | 'sleepAzkar'
  ) => {
    const nextValue = !prefs[field];
    if (!nextValue && field === 'prayerAdhan') {
      stopAdhanPreview();
    }
    const nextPrefs: AppNotificationPrefs = {
      ...prefs,
      [field]: nextValue,
    };
    onUpdatePrefs(nextPrefs);

    if (nextValue && permission === 'default') {
      const res = await requestAppNotificationPermissionOnce();
      setPermission(res);
      onUpdatePrefs({
        ...nextPrefs,
        permissionAskedOnce: true,
      });
    }
  };

  const updateTime = (field: 'morningTime' | 'eveningTime' | 'sleepTime', value: string) => {
    onUpdatePrefs({
      ...prefs,
      [field]: value,
    });
  };

  const rows: {
    key: 'prayerAdhan' | 'morningAzkar' | 'eveningAzkar' | 'sleepAzkar';
    label: string;
    subtitle: string;
    Icon: React.FC<{ className?: string }>;
    timeField?: 'morningTime' | 'eveningTime' | 'sleepTime';
  }[] = [
    {
      key: 'prayerAdhan',
      label: 'تنبيه الأذان عند دخول وقت الصلاة',
      subtitle: 'تشغيل الأذان المختار وتنبيه شاشة القفل للصلوات الخمس',
      Icon: Volume2,
    },
    {
      key: 'morningAzkar',
      label: 'حان موعد أذكار الصباح',
      subtitle: 'تذكير يومي يفتح قسم أذكار الصباح مباشرة',
      Icon: Sunrise,
      timeField: 'morningTime',
    },
    {
      key: 'eveningAzkar',
      label: 'حان موعد أذكار المساء',
      subtitle: 'تذكير يومي يفتح قسم أذكار المساء مباشرة',
      Icon: Sunset,
      timeField: 'eveningTime',
    },
    {
      key: 'sleepAzkar',
      label: 'حان موعد أذكار النوم',
      subtitle: 'تذكير مسائي يفتح قسم أذكار النوم مباشرة',
      Icon: MoonStar,
      timeField: 'sleepTime',
    },
  ];

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 pt-[max(0.75rem,var(--rwr-safe-top,0px))] pb-[var(--rwr-safe-bottom,0px)] sm:p-4 sm:pt-[max(1rem,var(--rwr-safe-top,0px))] sm:pb-[max(1rem,var(--rwr-safe-bottom,0px))] bg-black/45 backdrop-blur-[2px] animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="notif-settings-title"
      data-testid="notification-settings-modal"
      data-safe-area-managed="true"
    >
      <div
        data-no-safe-scroll-pad="true"
        className="w-full sm:max-w-md max-h-[calc(100dvh-var(--rwr-safe-top,0px)-var(--rwr-safe-bottom,0px)-1.25rem)] overflow-y-auto overscroll-contain rounded-t-[28px] sm:rounded-[28px] border p-5 pb-[calc(1.25rem_+_var(--rwr-safe-bottom,0px))] sm:p-6 space-y-4 shadow-2xl"
        style={{
          backgroundColor: 'var(--theme-surface)',
          borderColor: 'var(--theme-border)',
          color: 'var(--theme-text)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              className="w-10 h-10 rounded-xl border flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'var(--theme-primary-soft)',
                borderColor: 'var(--theme-border)',
                color: 'var(--theme-primary)',
              }}
            >
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="notif-settings-title"
                className="font-surah-title font-bold text-xl leading-snug"
                style={{ color: 'var(--theme-text-heading)' }}
              >
                إعدادات التنبيهات
              </h2>
              <p className="text-[11.5px]" style={{ color: 'var(--theme-text-muted)' }}>
                تحكم في تنبيهات الأذان والأذكار بالخلفية
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق إعدادات التنبيهات"
            className="w-10 h-10 rounded-2xl border flex items-center justify-center cursor-pointer rwr-focus"
            style={{
              backgroundColor: 'var(--theme-surface-alt)',
              borderColor: 'var(--theme-border)',
              color: 'var(--theme-text-muted)',
            }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* حالة إذن المتصفح */}
        <div
          className="rounded-2xl border p-3.5 flex items-center justify-between gap-3"
          style={{
            backgroundColor: 'var(--theme-surface-alt)',
            borderColor: 'var(--theme-border)',
          }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {permission === 'granted' ? (
              <CheckCircle2
                className="w-5 h-5 shrink-0"
                style={{ color: 'var(--theme-primary)' }}
              />
            ) : (
              <BellOff
                className="w-5 h-5 shrink-0"
                style={{ color: 'var(--theme-accent-strong)' }}
              />
            )}
            <div className="text-xs leading-relaxed">
              <p className="font-extrabold" style={{ color: 'var(--theme-text-heading)' }}>
                {permission === 'granted'
                  ? 'إذن التنبيهات مفعّل'
                  : permission === 'denied'
                    ? 'إذن التنبيهات مرفوض في المتصفح'
                    : permission === 'unsupported'
                      ? 'المتصفح الحالي لا يدعم التنبيهات'
                      : 'إذن التنبيهات غير مفعّل بعد'}
              </p>
              {permission === 'denied' && (
                <p style={{ color: 'var(--theme-text-muted)' }}>
                  يمكنك تفعيله من إعدادات الموقع في المتصفح ثم إعادة فتح التطبيق.
                </p>
              )}
            </div>
          </div>

          {permission === 'default' && (
            <button
              type="button"
              onClick={() => void handleRequestPermission()}
              className="min-h-[38px] px-3.5 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer"
              style={{
                backgroundColor: 'var(--theme-primary)',
                color: '#FFFFFF',
              }}
            >
              تفعيل الإذن
            </button>
          )}
        </div>

        {/* قائمة التنبيهات الأربعة */}
        <div className="space-y-2.5">
          {rows.map(({ key, label, subtitle, Icon, timeField }) => {
            const enabled = prefs[key];
            return (
              <div
                key={key}
                className="rounded-2xl border p-3.5 space-y-2.5 transition-colors"
                style={{
                  backgroundColor: enabled ? 'var(--theme-reading-bg)' : 'var(--theme-surface-alt)',
                  borderColor: enabled ? 'var(--theme-primary)' : 'var(--theme-border)',
                }}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div
                      className="w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 mt-0.5"
                      style={{
                        backgroundColor: enabled
                          ? 'var(--theme-primary-soft)'
                          : 'var(--theme-surface)',
                        borderColor: 'var(--theme-border)',
                        color: enabled ? 'var(--theme-primary)' : 'var(--theme-text-muted)',
                      }}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p
                        className="text-xs sm:text-sm font-extrabold leading-snug"
                        style={{ color: 'var(--theme-text-heading)' }}
                      >
                        {label}
                      </p>
                      <p
                        className="text-[11px] leading-relaxed mt-0.5"
                        style={{ color: 'var(--theme-text-muted)' }}
                      >
                        {subtitle}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    aria-label={label}
                    data-testid={`notif-toggle-${key}`}
                    onClick={() => void toggleField(key)}
                    className="w-12 h-7 rounded-full p-0.5 transition-colors shrink-0 cursor-pointer rwr-focus flex items-center"
                    style={{
                      backgroundColor: enabled ? 'var(--theme-primary)' : 'var(--theme-border)',
                      justifyContent: enabled ? 'flex-start' : 'flex-end',
                    }}
                  >
                    <span className="w-6 h-6 rounded-full bg-white shadow-sm block" />
                  </button>
                </div>

                {timeField && enabled && (
                  <div className="flex items-center justify-between gap-2 pt-2 border-t text-xs" style={{ borderColor: 'var(--theme-border)' }}>
                    <label
                      htmlFor={`time-${timeField}`}
                      className="font-bold"
                      style={{ color: 'var(--theme-text-muted)' }}
                    >
                      وقت التنبيه اليومي:
                    </label>
                    <input
                      id={`time-${timeField}`}
                      type="time"
                      value={prefs[timeField]}
                      onChange={(e) => updateTime(timeField, e.target.value)}
                      className="min-h-[36px] px-2.5 rounded-xl border text-xs font-bold tabular-nums rwr-focus"
                      style={{
                        backgroundColor: 'var(--theme-surface)',
                        borderColor: 'var(--theme-border)',
                        color: 'var(--theme-text-heading)',
                      }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[46px] rounded-2xl text-sm font-extrabold cursor-pointer rwr-focus"
          style={{
            backgroundColor: 'var(--theme-primary)',
            color: '#FFFFFF',
          }}
        >
          حفظ وإغلاق
        </button>
      </div>
    </div>
  );
};
