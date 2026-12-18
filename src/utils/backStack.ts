/**
 * مدير مكدّس الرجوع المركزي (LIFO) لضمان استجابة زر الرجوع في أندرويد والمتصفح
 * خطوة بخطوة: يغلق أحدث نافذة/قائمة/بطاقة مفتوحة أولاً، ثم يرجع قسماً واحداً للخلف،
 * دون تكرار إضافات history أو حدوث حلقات popstate.
 */

type BackHandler = () => boolean;

interface BackEntry {
  id: number;
  handler: BackHandler;
}

class BackStackManager {
  private entries: BackEntry[] = [];
  private nextId = 1;
  private isListening = false;
  private sentinelPushed = false;
  private ignoreNextPop = false;

  private onPopState = () => {
    if (this.ignoreNextPop) {
      this.ignoreNextPop = false;
      return;
    }

    // المستشار الأخير المسجّل (أحدث طبقة مفتوحة) يأخذ الأولوية
    for (let i = this.entries.length - 1; i >= 0; i--) {
      const entry = this.entries[i];
      try {
        const handled = entry.handler();
        if (handled) {
          // أعد تثبيت نقطة الحراسة بهدوء حتى يبقى زر الرجوع التالي قابلاً للالتقاط
          if (typeof window !== 'undefined') {
            window.history.pushState({ rwrBackSentinel: true }, '');
            this.sentinelPushed = true;
          }
          return;
        }
      } catch {
        // تجاهل أي خطأ في معالج قديم وتابع للطبقة التي تسبقه
      }
    }

    // لم يبقَ أي معالج فعّال — أوقف نقطة الحراسة واترك المتصفح يتصرف بشكل طبيعي
    this.sentinelPushed = false;
  };

  private ensureInitialized() {
    if (typeof window === 'undefined') return;
    if (!this.isListening) {
      window.addEventListener('popstate', this.onPopState);
      this.isListening = true;
    }
    if (!this.sentinelPushed) {
      const state = window.history.state as { rwrBackSentinel?: boolean } | null;
      if (!state || !state.rwrBackSentinel) {
        window.history.pushState({ rwrBackSentinel: true }, '');
      }
      this.sentinelPushed = true;
    }
  }

  /**
   * تسجيل معالج رجوع في أعلى المكدّس.
   * يعيد المعالج true إذا عالج ضغطة الرجوع (أغلق نافذة أو رجع خطوة داخلية)،
   * أو false إن لم يكن لديه ما يغلقه.
   */
  public register(handler: BackHandler): () => void {
    this.ensureInitialized();
    const id = this.nextId++;
    this.entries.push({ id, handler });

    return () => {
      const idx = this.entries.findIndex((e) => e.id === id);
      if (idx !== -1) {
        this.entries.splice(idx, 1);
      }
    };
  }

  /**
   * ضمان وجود نقطة حراسة في history عند الانتقال إلى قسم فرعي
   */
  public ensureSentinel(): void {
    this.ensureInitialized();
  }
}

export const backStack = new BackStackManager();
