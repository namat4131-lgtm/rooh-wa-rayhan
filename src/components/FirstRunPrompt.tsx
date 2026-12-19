import React, { useState } from 'react';
import { LocationPermissionPrompt } from './LocationPermissionPrompt';

const DONE_KEY = 'rwr_first_run_done_v1';
const NOTIF_KEY = 'rwr_notification_choice_v1';

export const FirstRunPrompt: React.FC = () => {
  const [step, setStep] = useState<'location' | 'notifications' | 'done'>(() => {
    try {
      if (localStorage.getItem(DONE_KEY)) return 'done';
      if (localStorage.getItem('rwr_location_permission_v1')) return 'notifications';
    } catch {}
    return 'location';
  });
  const finish = (choice: string) => {
    try {
      localStorage.setItem(NOTIF_KEY, choice);
      localStorage.setItem(DONE_KEY, '1');
    } catch {}
    setStep('done');
  };
  if (step === 'done') return null;
  if (step === 'location') {
    return <LocationPermissionPrompt onLocationResolved={() => setStep('notifications')} onClose={() => setStep('notifications')} />;
  }
  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 p-4" dir="rtl">
      <div className="w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl">
        <h2 className="text-xl font-extrabold text-emerald-900">تنبيهات الصلاة</h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">فعّل التنبيهات ليصلك تنبيه عند دخول وقت الصلاة. يمكنك تغيير اختيارك لاحقاً من الإعدادات، ولن يُعاد سؤالك عند كل دخول.</p>
        <button className="mt-5 w-full rounded-2xl bg-emerald-700 py-3 font-bold text-white" onClick={async () => { let r = 'unsupported'; try { if ('Notification' in window) r = await Notification.requestPermission(); } catch { r = 'error'; } finish(r); }}>تفعيل التنبيهات</button>
        <button className="mt-3 w-full rounded-2xl border border-slate-300 py-3 font-bold text-slate-700" onClick={() => finish('declined')}>ليس الآن</button>
      </div>
    </div>
  );
};
