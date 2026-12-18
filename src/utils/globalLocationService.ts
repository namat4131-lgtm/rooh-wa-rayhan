import { ARAB_COUNTRIES } from '../data/arabLocations';

export interface GlobalCountryIndexItem {
  iso2: string;
  nameEn: string;
  nameAr: string;
  lat: number;
  lng: number;
  stateCount: number;
  cityCount: number;
  hasCounties: boolean;
}

export interface GlobalCountyItem {
  id: number;
  nameEn: string;
  nameAr?: string;
  lat: number;
  lng: number;
}

export interface GlobalCityItem {
  nameEn: string;
  nameAr?: string;
  lat: number;
  lng: number;
  timezone?: string;
  admin2Name?: string;
}

export interface GlobalStateItem {
  id: number;
  nameEn: string;
  nameAr: string;
  type?: string;
  parentId?: number | null;
  lat: number;
  lng: number;
  counties?: GlobalCountyItem[];
  cities: Array<[string, number, number]>;
}

export interface GlobalCountryDetail {
  iso2: string;
  nameEn: string;
  nameAr: string;
  lat: number;
  lng: number;
  states: GlobalStateItem[];
}

const INDEX_URL = '/data/locations/index.json';
const COUNTRY_URL_PREFIX = '/data/locations/countries/';
const COUNTRY_CACHE_LIMIT = 12;

let indexCache: GlobalCountryIndexItem[] | null = null;
let indexPromise: Promise<GlobalCountryIndexItem[]> | null = null;

const countryCache = new Map<string, GlobalCountryDetail>();
const countryInflight = new Map<string, Promise<GlobalCountryDetail | null>>();

function setLru<K, V>(map: Map<K, V>, key: K, val: V, limit: number): void {
  if (map.has(key)) map.delete(key);
  map.set(key, val);
  while (map.size > limit) {
    const oldest = map.keys().next().value;
    if (oldest === undefined) break;
    map.delete(oldest);
  }
}

export function normalizeLocationSearch(input: string): string {
  return (input || '')
    .trim()
    .toLowerCase()
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي');
}

function getArabFallbackIndex(): GlobalCountryIndexItem[] {
  return ARAB_COUNTRIES.map((c) => ({
    iso2: c.id.toUpperCase(),
    nameEn: c.name,
    nameAr: c.name,
    lat: c.governorates[0]?.cities[0]?.lat ?? 24.7136,
    lng: c.governorates[0]?.cities[0]?.lng ?? 46.6753,
    stateCount: c.governorates.length,
    cityCount: c.governorates.reduce((acc, g) => acc + g.cities.length, 0),
    hasCounties: false,
  }));
}

function getArabFallbackDetail(iso2: string): GlobalCountryDetail | null {
  const match = ARAB_COUNTRIES.find((c) => c.id.toUpperCase() === iso2.toUpperCase());
  if (!match) return null;
  return {
    iso2: match.id.toUpperCase(),
    nameEn: match.name,
    nameAr: match.name,
    lat: match.governorates[0]?.cities[0]?.lat ?? 24.7136,
    lng: match.governorates[0]?.cities[0]?.lng ?? 46.6753,
    states: match.governorates.map((g, idx) => ({
      id: 900000 + idx,
      nameEn: g.name,
      nameAr: g.name,
      lat: g.cities[0]?.lat ?? 0,
      lng: g.cities[0]?.lng ?? 0,
      cities: g.cities.map((ct) => [ct.name, ct.lat, ct.lng]),
    })),
  };
}

/**
 * تحميل فهرس جميع الدول (٢٥٠ دولة — ~٣٤ كيلوبايت) عند الطلب فقط
 */
export async function loadGlobalCountriesIndex(): Promise<GlobalCountryIndexItem[]> {
  if (indexCache) return indexCache;
  if (indexPromise) return indexPromise;

  indexPromise = (async () => {
    try {
      const resp = await fetch(INDEX_URL, { cache: 'force-cache' });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = (await resp.json()) as GlobalCountryIndexItem[];
      if (!Array.isArray(data) || data.length === 0) {
        throw new Error('Empty countries index');
      }
      indexCache = data;
      return data;
    } catch {
      indexPromise = null;
      return getArabFallbackIndex();
    }
  })();

  return indexPromise;
}

/**
 * تحميل تفاصيل دولة واحدة (ولايات/محافظات + مناطق/مقاطعات إن وُجدت + مدن) عند الطلب فقط
 */
export async function loadGlobalCountryDetail(
  iso2Raw: string
): Promise<GlobalCountryDetail | null> {
  const iso2 = iso2Raw.toUpperCase();
  const cached = countryCache.get(iso2);
  if (cached) return cached;

  const inflight = countryInflight.get(iso2);
  if (inflight) return inflight;

  const promise = (async () => {
    try {
      const resp = await fetch(`${COUNTRY_URL_PREFIX}${iso2}.json`, {
        cache: 'force-cache',
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = (await resp.json()) as GlobalCountryDetail;
      setLru(countryCache, iso2, data, COUNTRY_CACHE_LIMIT);
      return data;
    } catch {
      return getArabFallbackDetail(iso2);
    } finally {
      countryInflight.delete(iso2);
    }
  })();

  countryInflight.set(iso2, promise);
  return promise;
}

/**
 * دمج أسماء المدن العربية من القائمة المحلية مع بيانات الدولة العربية المختارة عند تطابق الإحداثيات
 */
export function getEnrichedCitiesForState(
  countryIso2: string,
  state: GlobalStateItem
): GlobalCityItem[] {
  const arabCountry = ARAB_COUNTRIES.find(
    (c) => c.id.toUpperCase() === countryIso2.toUpperCase()
  );

  const arabCities: Array<{ name: string; lat: number; lng: number }> = [];
  if (arabCountry) {
    const normStateAr = normalizeLocationSearch(state.nameAr);
    const matchingGov = arabCountry.governorates.find((g) => {
      const normGov = normalizeLocationSearch(g.name);
      return normGov.includes(normStateAr) || normStateAr.includes(normGov.replace(/^(محافظه|منطقه|ولايه)\s+/, ''));
    });
    if (matchingGov) {
      arabCities.push(...matchingGov.cities);
    }
  }

  const out: GlobalCityItem[] = state.cities.map(([nameEn, lat, lng]) => {
    // محاولة مطابقة قريبة جداً بالاسم العربي من نفس المحافظة (أقل من 15 كم تقريباً)
    const arMatch = arabCities.find(
      (ac) => Math.abs(ac.lat - lat) < 0.14 && Math.abs(ac.lng - lng) < 0.14
    );
    return {
      nameEn,
      nameAr: arMatch?.name,
      lat,
      lng,
    };
  });

  // إضافة أي مدينة عربية محلية لم تُطابق في القائمة العالمية
  for (const ac of arabCities) {
    const alreadyExists = out.some(
      (item) => Math.abs(item.lat - ac.lat) < 0.08 && Math.abs(item.lng - ac.lng) < 0.08
    );
    if (!alreadyExists) {
      out.unshift({
        nameEn: ac.name,
        nameAr: ac.name,
        lat: ac.lat,
        lng: ac.lng,
      });
    }
  }

  return out;
}
