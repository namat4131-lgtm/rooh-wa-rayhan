import React from 'react';

interface AppErrorBoundaryProps {
  children: React.ReactNode;
}

interface AppErrorBoundaryState {
  hasError: boolean;
}

/**
 * حاجز حماية على مستوى التطبيق لمنع الشاشة البيضاء عند حدوث أي خطأ غير متوقع
 * أو تعذر تحميل حزمة فرعية أثناء انقطاع الاتصال، دون كشف تفاصيل تقنية داخلية.
 */
export class AppErrorBoundary extends React.Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  constructor(props: AppErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): AppErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    console.error('[Ruh & Rihan] Unexpected runtime error caught by boundary:', error.message);
  }

  private handleReload = (): void => {
    this.setState({ hasError: false });
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  private handleResetView = (): void => {
    this.setState({ hasError: false });
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        dir="rtl"
        className="min-h-screen w-full flex items-center justify-center p-6 bg-[#042019] text-[#F6F2E9]"
      >
        <div className="w-full max-w-md rounded-3xl border border-[#D8D1C0] bg-[#082E24]/95 p-6 sm:p-8 shadow-2xl text-center space-y-4">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-[#C59B27]/15 border border-[#C59B27]/55 flex items-center justify-center text-[#D4AF47] text-2xl font-bold">
            !
          </div>
          <h1 className="text-xl font-extrabold text-[#F6F2E9]">
            حدث عارض تقني مؤقت
          </h1>
          <p className="text-sm leading-relaxed text-[#D2E2DA]">
            تم حفظ موضع قراءتك وعلاماتك بأمان. يمكنك متابعة التلاوة أو إعادة تحميل الصفحة لاستئناف العمل فوراً.
          </p>
          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            <button
              type="button"
              onClick={this.handleReload}
              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#0D8A5F] hover:bg-[#0B7550] text-white font-bold text-sm transition-colors cursor-pointer"
            >
              إعادة تحميل التطبيق
            </button>
            <button
              type="button"
              onClick={this.handleResetView}
              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl border border-[#C59B27]/55 bg-[#0A3A2D] hover:bg-[#0D4637] text-[#F6F2E9] font-bold text-sm transition-colors cursor-pointer"
            >
              محاولة المتابعة
            </button>
          </div>
        </div>
      </div>
    );
  }
}
