export interface Khatmah {
  id: string;
  title: string;
  startDate: string; // ISO
  targetDays: number; // e.g. 30, 60, 90
  currentPage: number; // 1 to 604
  totalPages: number; // 604
  dailyTargetPages: number; // calculated or set
  notes?: string;
  isCompleted: boolean;
  completedAt?: string;
}

const STORAGE_KEY = 'rwr_khatmahs_v1';
const ACTIVE_KHATMAH_KEY = 'rwr_active_khatmah_id_v1';

export function getKhatmahs(): Khatmah[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const defaultKhatmah: Khatmah = {
        id: 'default-khatmah',
        title: 'ختمة التلاوة والتدبر المستمرة',
        startDate: new Date().toISOString(),
        targetDays: 30,
        currentPage: 1,
        totalPages: 604,
        dailyTargetPages: 20,
        isCompleted: false
      };
      saveKhatmahs([defaultKhatmah]);
      setActiveKhatmahId('default-khatmah');
      return [defaultKhatmah];
    }
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function saveKhatmahs(list: Khatmah[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch (err) {
    console.error('Failed to save khatmahs', err);
  }
}

export function getActiveKhatmahId(): string {
  try {
    const saved = localStorage.getItem(ACTIVE_KHATMAH_KEY);
    if (!saved) {
      localStorage.setItem(ACTIVE_KHATMAH_KEY, 'default-khatmah');
      return 'default-khatmah';
    }
    return saved;
  } catch {
    return 'default-khatmah';
  }
}

export function setActiveKhatmahId(id: string): void {
  try {
    localStorage.setItem(ACTIVE_KHATMAH_KEY, id);
  } catch {}
}

export function createKhatmah(title: string, targetDays: number = 30): Khatmah {
  const khatmahs = getKhatmahs();
  const dailyTarget = Math.ceil(604 / Math.max(1, targetDays));
  const newKhatmah: Khatmah = {
    id: 'khatmah_' + Date.now(),
    title: title.trim() || `ختمة ${new Date().toLocaleDateString('ar-SA')}`,
    startDate: new Date().toISOString(),
    targetDays,
    currentPage: 1,
    totalPages: 604,
    dailyTargetPages: dailyTarget,
    isCompleted: false
  };
  khatmahs.unshift(newKhatmah);
  saveKhatmahs(khatmahs);
  setActiveKhatmahId(newKhatmah.id);
  return newKhatmah;
}

export function updateKhatmahProgress(khatmahId: string, page: number): Khatmah[] {
  const list = getKhatmahs();
  const updated = list.map(k => {
    if (k.id === khatmahId) {
      const isCompleted = page >= 604;
      return {
        ...k,
        currentPage: Math.min(604, Math.max(1, page)),
        isCompleted,
        completedAt: isCompleted ? new Date().toISOString() : undefined
      };
    }
    return k;
  });
  saveKhatmahs(updated);
  return updated;
}

export function deleteKhatmah(id: string): Khatmah[] {
  const list = getKhatmahs().filter(k => k.id !== id);
  saveKhatmahs(list);
  if (getActiveKhatmahId() === id && list.length > 0) {
    setActiveKhatmahId(list[0].id);
  }
  return list;
}
