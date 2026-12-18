const ROOH_DATA_BASE_URL =
  'https://raw.githubusercontent.com/namat4131-lgtm/rooh-wa-rayhan/main/data';

const ASMA_CACHE_KEY = 'rwr_cache_asma_allah_v1';
const DUAS_CACHE_KEY = 'rwr_cache_duas_v1';

export interface AsmaEvidenceItem {
  type: 'quran' | 'sunnah' | 'note' | string;
  text: string;
  source: string;
}

export interface AsmaAllahItem {
  order: number;
  name: string;
  meaning: string;
  evidence: AsmaEvidenceItem[];
  established: boolean;
}

export interface AsmaAllahDataset {
  title: string;
  note: string;
  sourceList: string;
  names: AsmaAllahItem[];
}

export interface DuaCategoryItem {
  id: string;
  label: string;
}

export interface DuaItem {
  category: string;
  text: string;
  count: number;
  source: string;
  virtue: string;
}

export interface DuasDataset {
  title: string;
  note: string;
  categories: DuaCategoryItem[];
  duas: DuaItem[];
}

let asmaMemoryCache: AsmaAllahDataset | null = null;
let asmaInFlight: Promise<AsmaAllahDataset> | null = null;

let duasMemoryCache: DuasDataset | null = null;
let duasInFlight: Promise<DuasDataset> | null = null;

function readJsonCache<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeJsonCache<T>(key: string, data: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // تجاهل امتلاء التخزين المؤقت
  }
}

/**
 * جلب بيانات أسماء الله الحسنى (99 اسماً) من مستودع التطبيق على GitHub فقط
 */
export async function loadAsmaAllahData(forceRefresh = false): Promise<AsmaAllahDataset> {
  if (!forceRefresh && asmaMemoryCache) {
    return asmaMemoryCache;
  }

  if (!forceRefresh) {
    const cached = readJsonCache<AsmaAllahDataset>(ASMA_CACHE_KEY);
    if (cached && Array.isArray(cached.names) && cached.names.length > 0) {
      asmaMemoryCache = cached;
      return cached;
    }
  }

  if (asmaInFlight) return asmaInFlight;

  asmaInFlight = (async () => {
    const res = await fetch(`${ROOH_DATA_BASE_URL}/asma-allah.json`, {
      cache: 'no-cache',
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = (await res.json()) as AsmaAllahDataset;
    if (!data || !Array.isArray(data.names) || data.names.length === 0) {
      throw new Error('صيغة بيانات أسماء الله الحسنى غير صالحة');
    }
    asmaMemoryCache = data;
    writeJsonCache(ASMA_CACHE_KEY, data);
    return data;
  })().finally(() => {
    asmaInFlight = null;
  });

  return asmaInFlight;
}

/**
 * جلب بيانات الأدعية المأثورة (97 دعاءً) من مستودع التطبيق على GitHub فقط
 */
export async function loadDuasData(forceRefresh = false): Promise<DuasDataset> {
  if (!forceRefresh && duasMemoryCache) {
    return duasMemoryCache;
  }

  if (!forceRefresh) {
    const cached = readJsonCache<DuasDataset>(DUAS_CACHE_KEY);
    if (cached && Array.isArray(cached.duas) && cached.duas.length > 0) {
      duasMemoryCache = cached;
      return cached;
    }
  }

  if (duasInFlight) return duasInFlight;

  duasInFlight = (async () => {
    const res = await fetch(`${ROOH_DATA_BASE_URL}/duas.json`, {
      cache: 'no-cache',
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = (await res.json()) as DuasDataset;
    if (!data || !Array.isArray(data.duas) || data.duas.length === 0) {
      throw new Error('صيغة بيانات الأدعية المأثورة غير صالحة');
    }
    duasMemoryCache = data;
    writeJsonCache(DUAS_CACHE_KEY, data);
    return data;
  })().finally(() => {
    duasInFlight = null;
  });

  return duasInFlight;
}
