/**
 * خدمة GeoNames cities5000 المحلية المحمّلة عند الطلب (CC BY 4.0)
 * - 70,246 مدينة، 14,121 اسماً عربياً رسمياً من alternateNamesV2 (ar)
 * - منطقة زمنية IANA لكل مدينة، مع admin1 (المحافظة/الولاية) وadmin2 (القضاء/المقاطعة)
 * - مجزّأة إلى 267 رُقعة مكانية (10°×10°) تُحمَّل عند الطلب فقط وتُخزَّن في Cache API للعمل دون إنترنت
 * - البحث عن أقرب مدينة يتم محلياً بالكامل بمعادلة Haversine دون أي اتصال خارجي أو IP geolocation
 */

const CACHE_NAME = 'rwr-geonames-v1';
const META_URL = '/data/geonames/meta.json';
const TILE_URL_PREFIX = '/data/geonames/tiles/';
const COUNTRY_URL_PREFIX = '/data/geonames/by-country/';

interface GeoNamesMeta {
  source: string;
  license: string;
  totalCities: number;
  withArabicNames: number;
  countries: Array<[string, string, string]>; // [iso2, nameEn, nameAr]
  timezones: string[];
  tiles: string[];
}

interface GeoNamesTilePayload {
  a1: string[];
  a2: string[];
  // [nameEn, nameAr, lat, lng, ccIdx, tzIdx, a1Idx, a2Idx]
  c: Array<[string, string, number, number, number, number, number, number]>;
}

export interface GeoNamesCountryPayload {
  cc: string;
  a1: Record<string, string>;
  a2: Record<string, string>;
  // [nameEn, nameAr, lat, lng, tzIdx, a1Code, a2Code]
  c: Array<[string, string, number, number, number, string, string]>;
}

export interface NearestCityResult {
  nameEn: string;
  nameAr: string;
  displayName: string;
  lat: number;
  lng: number;
  countryCode: string;
  countryNameEn: string;
  countryNameAr: string;
  admin1Name: string;
  admin2Name: string;
  timezone: string;
  distanceKm: number;
}

export interface GeoNamesCityEntry {
  nameEn: string;
  nameAr: string;
  lat: number;
  lng: number;
  timezone: string;
  admin1Code: string;
  admin1Name: string;
  admin2Code: string;
  admin2Name: string;
}

let metaCache: GeoNamesMeta | null = null;
let metaPromise: Promise<GeoNamesMeta | null> | null = null;
let tileSetCache: Set<string> | null = null;

const tileCache = new Map<string, GeoNamesTilePayload>();
const countryCache = new Map<string, GeoNamesCountryPayload>();

async function fetchJsonWithOfflineCache<T>(url: string): Promise<T | null> {
  // 1) قراءة من Cache API أولاً للعمل الفوري دون إنترنت بعد أول تنزيل
  if (typeof caches !== 'undefined') {
    try {
      const cache = await caches.open(CACHE_NAME);
      const cachedResp = await cache.match(url);
      if (cachedResp && cachedResp.ok) {
        return (await cachedResp.json()) as T;
      }
    } catch {
      // ignore Cache API access issues
    }
  }

  // 2) جلب عند الطلب وتخزين نسخة محلية للعمل دون إنترنت لاحقاً
  try {
    const resp = await fetch(url);
    if (!resp.ok) return null;
    if (typeof caches !== 'undefined') {
      try {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(url, resp.clone());
      } catch {
        // ignore quota errors
      }
    }
    return (await resp.json()) as T;
  } catch {
    return null;
  }
}

export async function loadGeoNamesMeta(): Promise<GeoNamesMeta | null> {
  if (metaCache) return metaCache;
  if (metaPromise) return metaPromise;

  metaPromise = fetchJsonWithOfflineCache<GeoNamesMeta>(META_URL).then((data) => {
    if (data && Array.isArray(data.countries) && Array.isArray(data.timezones)) {
      metaCache = data;
      tileSetCache = new Set(data.tiles || []);
      return data;
    }
    metaPromise = null;
    return null;
  });

  return metaPromise;
}

async function loadTile(tileId: string): Promise<GeoNamesTilePayload | null> {
  const cached = tileCache.get(tileId);
  if (cached) return cached;
  if (tileSetCache && !tileSetCache.has(tileId)) return null;

  const payload = await fetchJsonWithOfflineCache<GeoNamesTilePayload>(
    `${TILE_URL_PREFIX}${tileId}.json`
  );
  if (payload && Array.isArray(payload.c)) {
    tileCache.set(tileId, payload);
    return payload;
  }
  return null;
}

/**
 * معادلة Haversine لحساب المسافة السطحية بالكيلومتر بين نقطتين على الأرض
 */
export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function wrapLngTile(lngBucket: number): number {
  let v = lngBucket;
  while (v < -180) v += 360;
  while (v >= 180) v -= 360;
  return v;
}

/**
 * إيجاد أقرب مدينة لإحداثيات GPS من قاعدة cities5000 المحلية بمعادلة Haversine
 * - يحمّل فقط الرقعة المكانية المحيطة (10°×10°) وتُخزَّن للعمل دون إنترنت بعد أول تنزيل
 */
export async function findNearestCityOffline(
  lat: number,
  lng: number
): Promise<NearestCityResult | null> {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const meta = await loadGeoNamesMeta();
  if (!meta) return null;

  const baseLat = Math.floor(lat / 10) * 10;
  const baseLng = Math.floor(lng / 10) * 10;

  // نحدد الرقعة الأساسية، وإن كانت النقطة قريبة من حافة الرقعة (< 1.5 درجة) نضيف الجوار لتجنب إغفال مدينة أقرب عبر الحد
  const candidateIds = new Set<string>();
  const primaryId = `${baseLat}_${wrapLngTile(baseLng)}`;
  candidateIds.add(primaryId);

  const nearSouth = lat - baseLat < 1.5;
  const nearNorth = baseLat + 10 - lat < 1.5;
  const nearWest = lng - baseLng < 1.5;
  const nearEast = baseLng + 10 - lng < 1.5;

  const latOffsets = [0];
  if (nearSouth) latOffsets.push(-10);
  if (nearNorth) latOffsets.push(10);

  const lngOffsets = [0];
  if (nearWest) lngOffsets.push(-10);
  if (nearEast) lngOffsets.push(10);

  for (const dl of latOffsets) {
    for (const dg of lngOffsets) {
      const id = `${baseLat + dl}_${wrapLngTile(baseLng + dg)}`;
      if (!tileSetCache || tileSetCache.has(id)) {
        candidateIds.add(id);
      }
    }
  }

  let loadedTiles = (
    await Promise.all(Array.from(candidateIds).map((id) => loadTile(id)))
  ).filter((t): t is GeoNamesTilePayload => t !== null);

  // إذا كانت الرقعة خالية (مثلاً وسط بحر أو صحراء شاسعة)، نوسّع للرقع الـ 8 المجاورة
  if (loadedTiles.length === 0) {
    const neighborIds: string[] = [];
    for (const dl of [-10, 0, 10]) {
      for (const dg of [-10, 0, 10]) {
        if (dl === 0 && dg === 0) continue;
        const id = `${baseLat + dl}_${wrapLngTile(baseLng + dg)}`;
        if (!tileSetCache || tileSetCache.has(id)) {
          neighborIds.push(id);
        }
      }
    }
    loadedTiles = (
      await Promise.all(neighborIds.map((id) => loadTile(id)))
    ).filter((t): t is GeoNamesTilePayload => t !== null);
  }

  if (loadedTiles.length === 0) return null;

  let bestDist = Infinity;
  let bestTile: GeoNamesTilePayload | null = null;
  let bestRow: GeoNamesTilePayload['c'][number] | null = null;

  for (const tile of loadedTiles) {
    for (const row of tile.c) {
      const d = haversineDistanceKm(lat, lng, row[2], row[3]);
      if (d < bestDist) {
        bestDist = d;
        bestTile = tile;
        bestRow = row;
      }
    }
  }

  if (!bestTile || !bestRow) return null;

  const [nameEn, nameAr, cLat, cLng, ccIdx, tzIdx, a1Idx, a2Idx] = bestRow;
  const countryTuple = meta.countries[ccIdx] || ['', '', ''];
  const tz = meta.timezones[tzIdx] || 'UTC';
  const admin1Name = a1Idx >= 0 ? bestTile.a1[a1Idx] || '' : '';
  const admin2Name = a2Idx >= 0 ? bestTile.a2[a2Idx] || '' : '';
  const displayName = nameAr || nameEn;

  return {
    nameEn,
    nameAr,
    displayName,
    lat: cLat,
    lng: cLng,
    countryCode: countryTuple[0],
    countryNameEn: countryTuple[1],
    countryNameAr: countryTuple[2] || countryTuple[1],
    admin1Name,
    admin2Name,
    timezone: tz,
    distanceKm: Math.round(bestDist * 10) / 10,
  };
}

/**
 * تحميل مدن دولة واحدة من GeoNames (مع الأسماء العربية وadmin1/admin2 وIANA timezone) عند الطلب فقط
 */
export async function loadGeoNamesCountryCities(
  countryCode: string
): Promise<GeoNamesCityEntry[]> {
  const cc = countryCode.toUpperCase();
  const meta = await loadGeoNamesMeta();
  if (!meta) return [];

  let payload = countryCache.get(cc) || null;
  if (!payload) {
    payload = await fetchJsonWithOfflineCache<GeoNamesCountryPayload>(
      `${COUNTRY_URL_PREFIX}${cc}.json`
    );
    if (!payload) return [];
    countryCache.set(cc, payload);
  }

  return payload.c.map(([nameEn, nameAr, lat, lng, tzIdx, a1Code, a2Code]) => ({
    nameEn,
    nameAr,
    lat,
    lng,
    timezone: meta.timezones[tzIdx] || 'UTC',
    admin1Code: a1Code,
    admin1Name: a1Code ? payload!.a1[a1Code] || '' : '',
    admin2Code: a2Code,
    admin2Name: a2Code ? payload!.a2[a2Code] || '' : '',
  }));
}
