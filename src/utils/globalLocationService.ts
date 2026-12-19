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

export interface CitySearchResult {
  id: string;
  name: string;
  nameEn?: string;
  country: string;
  countryCode: string;
  region?: string;
  lat: number;
  lng: number;
  timezone: string;
}

/**
 * بحث فوري شامل في المدن والدول محلياً:
 * 1) المدن العالمية والعربية الشهيرة (أسماء عربية دقيقة وإحداثيات ومناطق زمنية مضمونة)
 * 2) جميع المدن والمحافظات في ARAB_COUNTRIES
 * 3) جميع دول العالم (250 دولة) + مدن الدولة المطابقة أو الدولة المختارة حالياً من /data/locations/
 */
export async function searchCitiesGlobally(
  rawQuery: string,
  options?: {
    popularCities?: Array<{
      id: string;
      name: string;
      country: string;
      region?: string;
      lat: number;
      lng: number;
      countryCode?: string;
      timezone?: string;
    }>;
    preferredCountryCode?: string;
    resolveTz?: (cc: string, lat: number, lng: number) => string | undefined;
    limit?: number;
  }
): Promise<CitySearchResult[]> {
  const q = normalizeLocationSearch(rawQuery);
  if (!q) return [];
  const limit = options?.limit ?? 24;
  const resolveTz = options?.resolveTz;

  const results: CitySearchResult[] = [];
  const seen = new Set<string>();

  const pushUnique = (item: CitySearchResult) => {
    const key = `${item.countryCode}|${item.lat.toFixed(2)}|${item.lng.toFixed(2)}|${normalizeLocationSearch(item.name)}`;
    if (seen.has(key)) return;
    seen.add(key);
    results.push(item);
  };

  // 1) المدن الشهيرة (مع دعم البحث بالعربية والإنجليزية ورمز الدولة)
  const POPULAR_EN_ALIASES: Record<string, string> = {
    makkah: 'mecca makkah',
    madinah: 'medina madinah',
    riyadh: 'riyadh',
    jeddah: 'jeddah jidda',
    dubai: 'dubai',
    abudhabi: 'abu dhabi',
    kuwait: 'kuwait',
    doha: 'doha',
    manama: 'manama',
    muscat: 'muscat',
    sanaa: 'sanaa sana',
    jerusalem: 'jerusalem al quds',
    gaza: 'gaza',
    amman: 'amman',
    damascus: 'damascus',
    beirut: 'beirut',
    baghdad: 'baghdad',
    erbil: 'erbil arbil irbil',
    cairo: 'cairo',
    alexandria: 'alexandria',
    tripoli: 'tripoli',
    tunis: 'tunis',
    algiers: 'algiers',
    rabat: 'rabat',
    casablanca: 'casablanca',
    khartoum: 'khartoum',
    istanbul: 'istanbul',
    london: 'london',
    paris: 'paris',
    berlin: 'berlin',
    newyork: 'new york nyc',
    toronto: 'toronto',
    kualalumpur: 'kuala lumpur kl',
    jakarta: 'jakarta',
  };

  for (const p of options?.popularCities || []) {
    const cc = (p.countryCode || '').toUpperCase();
    const enAlias = POPULAR_EN_ALIASES[p.id] || p.id;
    const match =
      normalizeLocationSearch(p.name).includes(q) ||
      normalizeLocationSearch(p.country).includes(q) ||
      enAlias.includes(q);
    if (match) {
      pushUnique({
        id: `popular-${p.id}`,
        name: p.name,
        nameEn: enAlias.split(' ')[0],
        country: p.country,
        countryCode: cc,
        region: p.region,
        lat: p.lat,
        lng: p.lng,
        timezone: p.timezone || (resolveTz ? resolveTz(cc, p.lat, p.lng) : undefined) || 'UTC',
      });
    }
  }

  // 2) كافة المدن العربية من ARAB_COUNTRIES
  for (const country of ARAB_COUNTRIES) {
    const cc = country.id.toUpperCase();
    const countryMatches = normalizeLocationSearch(country.name).includes(q);
    for (const gov of country.governorates) {
      const govMatches = normalizeLocationSearch(gov.name).includes(q);
      for (const ct of gov.cities) {
        if (
          normalizeLocationSearch(ct.name).includes(q) ||
          (govMatches && results.length < limit) ||
          (countryMatches && results.length < limit)
        ) {
          pushUnique({
            id: `${cc}-${gov.id}-${ct.id}`,
            name: ct.name,
            country: country.name,
            countryCode: cc,
            region: gov.name,
            lat: ct.lat,
            lng: ct.lng,
            timezone: (resolveTz ? resolveTz(cc, ct.lat, ct.lng) : undefined) || 'UTC',
          });
        }
        if (results.length >= limit) break;
      }
      if (results.length >= limit) break;
    }
    if (results.length >= limit) break;
  }

  // 3) البحث في فهرس دول العالم + تحميل تفاصيل الدول المطابقة أو المختارة حالياً
  try {
    const index = await loadGlobalCountriesIndex();
    const matchedCountries = index
      .filter(
        (c) =>
          normalizeLocationSearch(c.nameAr).includes(q) ||
          normalizeLocationSearch(c.nameEn).includes(q) ||
          c.iso2.toLowerCase() === q
      )
      .slice(0, 3);

    const countryCodesToLoad = new Set<string>(matchedCountries.map((c) => c.iso2));
    if (options?.preferredCountryCode) {
      countryCodesToLoad.add(options.preferredCountryCode.toUpperCase());
    }
    // إضافة أبرز الدول عند البحث بالحروف اللاتينية حتى تظهر مدن مثل Tokyo/Sydney/Los Angeles/Manchester
    if (/^[a-z\s]+$/i.test(rawQuery.trim()) && results.length < 10) {
      for (const major of ['IQ', 'SA', 'EG', 'GB', 'US', 'CA', 'FR', 'DE', 'TR', 'MY', 'ID', 'PK', 'IN', 'JP', 'AU']) {
        if (countryCodesToLoad.size >= 8) break;
        countryCodesToLoad.add(major);
      }
    }

    const details = await Promise.all(
      Array.from(countryCodesToLoad).map((cc) => loadGlobalCountryDetail(cc))
    );

    for (const detail of details) {
      if (!detail) continue;
      const isCountryQuery =
        normalizeLocationSearch(detail.nameAr).includes(q) ||
        normalizeLocationSearch(detail.nameEn).includes(q);
      const tzFallback = resolveTz ? resolveTz(detail.iso2, detail.lat, detail.lng) : undefined;

      for (const state of detail.states) {
        const stateMatch =
          normalizeLocationSearch(state.nameAr).includes(q) ||
          normalizeLocationSearch(state.nameEn).includes(q);

        for (const [cityNameEn, lat, lng] of state.cities || []) {
          const normCity = normalizeLocationSearch(cityNameEn);
          if (normCity.includes(q) || (stateMatch && results.length < limit) || (isCountryQuery && results.length < limit)) {
            pushUnique({
              id: `${detail.iso2}-${state.id}-${cityNameEn}`,
              name: cityNameEn,
              nameEn: cityNameEn,
              country: detail.nameAr || detail.nameEn,
              countryCode: detail.iso2,
              region: state.nameAr || state.nameEn,
              lat,
              lng,
              timezone: (resolveTz ? resolveTz(detail.iso2, lat, lng) : tzFallback) || 'UTC',
            });
          }
          if (results.length >= limit) break;
        }
        if (results.length >= limit) break;
      }
      if (results.length >= limit) break;
    }
  } catch {
    // keep local matches
  }

  return results.slice(0, limit);
}

