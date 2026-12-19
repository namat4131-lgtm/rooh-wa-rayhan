/**
 * خدمة تحديد أقرب مدينة محلياً بالكامل بمعادلة Haversine دون أي اتصال خارجي أو IP geolocation.
 * تعتمد على قاعدة البيانات المحلية المضمنة (/data/locations/ + المدن العربية والعالمية الرئيسية)
 * مع تعيين المنطقة الزمنية IANA الدقيقة لكل دولة وإحداثيات.
 */
import { POPULAR_CITIES } from './prayerTimes';
import { ARAB_COUNTRIES } from '../data/arabLocations';
import { loadGlobalCountriesIndex, loadGlobalCountryDetail } from './globalLocationService';
import { resolveTimezoneForCoords } from './timezoneResolver';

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

function findArabicKnownCityNear(
  lat: number,
  lng: number,
  maxDistKm: number = 25
): { name: string; countryName?: string; region?: string; countryCode?: string; timezone?: string; dist: number } | null {
  let best: {
    name: string;
    countryName?: string;
    region?: string;
    countryCode?: string;
    timezone?: string;
    dist: number;
  } | null = null;

  for (const p of POPULAR_CITIES) {
    const dist = haversineDistanceKm(lat, lng, p.lat, p.lng);
    if (dist <= maxDistKm && (!best || dist < best.dist)) {
      best = {
        name: p.name,
        countryName: p.country,
        region: p.region,
        countryCode: p.countryCode,
        timezone: p.timezone,
        dist,
      };
    }
  }

  for (const country of ARAB_COUNTRIES) {
    const cc = country.id.toUpperCase();
    for (const gov of country.governorates) {
      for (const ct of gov.cities) {
        const dist = haversineDistanceKm(lat, lng, ct.lat, ct.lng);
        if (dist <= maxDistKm && (!best || dist < best.dist)) {
          best = {
            name: ct.name,
            countryName: country.name,
            region: gov.name,
            countryCode: cc,
            timezone: resolveTimezoneForCoords(cc, ct.lat, ct.lng),
            dist,
          };
        }
      }
    }
  }

  return best;
}

/**
 * إيجاد أقرب مدينة لإحداثيات GPS من البيانات المحلية المضمنة (دون أي طلبات 404 خارجية أو داخلية).
 */
export async function findNearestCityOffline(
  lat: number,
  lng: number
): Promise<NearestCityResult | null> {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

  let bestResult: NearestCityResult | null = null;

  // 1) مطابقة سريعة مع المدن المعروفة والمدن العربية (أسماء عربية دقيقة ومناطق زمنية مضمونة)
  const localKnown = findArabicKnownCityNear(lat, lng, 35);
  if (localKnown && localKnown.dist <= 20 && localKnown.countryCode) {
    return {
      nameEn: localKnown.name,
      nameAr: localKnown.name,
      displayName: localKnown.name,
      lat,
      lng,
      countryCode: localKnown.countryCode,
      countryNameEn: localKnown.countryName || '',
      countryNameAr: localKnown.countryName || '',
      admin1Name: localKnown.region || '',
      admin2Name: '',
      timezone:
        localKnown.timezone || resolveTimezoneForCoords(localKnown.countryCode, lat, lng) || 'UTC',
      distanceKm: Math.round(localKnown.dist * 10) / 10,
    };
  }

  // 2) البحث في قاعدة الدول والمدن العالمية (/data/locations/index.json + أقرب دولتين)
  try {
    const countries = await loadGlobalCountriesIndex();
    const ranked = countries
      .map((c) => ({
        country: c,
        dist: haversineDistanceKm(lat, lng, c.lat, c.lng),
      }))
      .sort((a, b) => a.dist - b.dist)
      .slice(0, 4);

    // إذا كان لدينا تطابق عربي قريب، نضمن فحص دولته أيضاً حتى لو كان مركز دولته أبعد
    const candidateCodes = new Set(ranked.map((r) => r.country.iso2));
    if (localKnown?.countryCode) candidateCodes.add(localKnown.countryCode.toUpperCase());

    const details = await Promise.all(
      Array.from(candidateCodes).map((cc) => loadGlobalCountryDetail(cc))
    );

    let bestDist = Infinity;
    for (const detail of details) {
      if (!detail) continue;
      for (const state of detail.states) {
        if (state.cities && state.cities.length > 0) {
          for (const [cityNameEn, cLat, cLng] of state.cities) {
            const d = haversineDistanceKm(lat, lng, cLat, cLng);
            if (d < bestDist) {
              bestDist = d;
              const arMatch = findArabicKnownCityNear(cLat, cLng, 18);
              const displayName = arMatch?.name || cityNameEn;
              bestResult = {
                nameEn: cityNameEn,
                nameAr: arMatch?.name || '',
                displayName,
                lat: cLat,
                lng: cLng,
                countryCode: detail.iso2,
                countryNameEn: detail.nameEn,
                countryNameAr: detail.nameAr || detail.nameEn,
                admin1Name: state.nameAr || state.nameEn,
                admin2Name: '',
                timezone: resolveTimezoneForCoords(detail.iso2, cLat, cLng) || 'UTC',
                distanceKm: Math.round(d * 10) / 10,
              };
            }
          }
        } else {
          const d = haversineDistanceKm(lat, lng, state.lat, state.lng);
          if (d < bestDist) {
            bestDist = d;
            bestResult = {
              nameEn: state.nameEn,
              nameAr: state.nameAr !== state.nameEn ? state.nameAr : '',
              displayName: state.nameAr || state.nameEn,
              lat: state.lat,
              lng: state.lng,
              countryCode: detail.iso2,
              countryNameEn: detail.nameEn,
              countryNameAr: detail.nameAr || detail.nameEn,
              admin1Name: state.nameAr || state.nameEn,
              admin2Name: '',
              timezone: resolveTimezoneForCoords(detail.iso2, state.lat, state.lng) || 'UTC',
              distanceKm: Math.round(d * 10) / 10,
            };
          }
        }
      }
    }
  } catch {
    // fallback below
  }

  if (localKnown && (!bestResult || localKnown.dist <= bestResult.distanceKm)) {
    return {
      nameEn: localKnown.name,
      nameAr: localKnown.name,
      displayName: localKnown.name,
      lat,
      lng,
      countryCode: localKnown.countryCode || '',
      countryNameEn: localKnown.countryName || '',
      countryNameAr: localKnown.countryName || '',
      admin1Name: localKnown.region || '',
      admin2Name: '',
      timezone:
        localKnown.timezone || resolveTimezoneForCoords(localKnown.countryCode, lat, lng) || 'UTC',
      distanceKm: Math.round(localKnown.dist * 10) / 10,
    };
  }

  return bestResult;
}

/**
 * تحميل مدن دولة واحدة مع المنطقة الزمنية IANA المحسوبة محلياً
 */
export async function loadGeoNamesCountryCities(
  countryCode: string
): Promise<GeoNamesCityEntry[]> {
  const cc = countryCode.toUpperCase();
  const detail = await loadGlobalCountryDetail(cc);
  if (!detail) return [];

  const entries: GeoNamesCityEntry[] = [];
  for (const state of detail.states) {
    for (const [nameEn, lat, lng] of state.cities || []) {
      const arMatch = findArabicKnownCityNear(lat, lng, 12);
      entries.push({
        nameEn,
        nameAr: arMatch?.name || '',
        lat,
        lng,
        timezone: resolveTimezoneForCoords(cc, lat, lng) || 'UTC',
        admin1Code: String(state.id),
        admin1Name: state.nameAr || state.nameEn,
        admin2Code: '',
        admin2Name: '',
      });
    }
  }
  return entries;
}

