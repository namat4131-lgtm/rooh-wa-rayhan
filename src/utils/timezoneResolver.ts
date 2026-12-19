/**
 * حلّ المنطقة الزمنية IANA محلياً دون اتصال خارجي حسب رمز الدولة ISO-3166 alpha-2 والإحداثيات (lat, lng).
 * يغطي الدول ذات المنطقة الزمنية الواحدة بدقة، ويقسم الدول متعددة المناطق الزمنية (مثل أمريكا وكندا وأستراليا وروسيا والبرازيل وإندونيسيا والمكسيك وكازاخستان).
 */

const SINGLE_TIMEZONE_BY_COUNTRY: Record<string, string> = {
  // الشرق الأوسط والخليج والعالم العربي
  SA: 'Asia/Riyadh',
  AE: 'Asia/Dubai',
  KW: 'Asia/Kuwait',
  QA: 'Asia/Qatar',
  BH: 'Asia/Bahrain',
  OM: 'Asia/Muscat',
  YE: 'Asia/Aden',
  IQ: 'Asia/Baghdad',
  JO: 'Asia/Amman',
  PS: 'Asia/Jerusalem',
  SY: 'Asia/Damascus',
  LB: 'Asia/Beirut',
  IL: 'Asia/Jerusalem',
  EG: 'Africa/Cairo',
  LY: 'Africa/Tripoli',
  TN: 'Africa/Tunis',
  DZ: 'Africa/Algiers',
  MA: 'Africa/Casablanca',
  EH: 'Africa/El_Aaiun',
  MR: 'Africa/Nouakchott',
  SD: 'Africa/Khartoum',
  SS: 'Africa/Juba',
  SO: 'Africa/Mogadishu',
  DJ: 'Africa/Djibouti',
  KM: 'Indian/Comoro',

  // تركيا وإيران وجنوب ووسط وشرق آسيا
  TR: 'Europe/Istanbul',
  IR: 'Asia/Tehran',
  AF: 'Asia/Kabul',
  PK: 'Asia/Karachi',
  IN: 'Asia/Kolkata',
  BD: 'Asia/Dhaka',
  NP: 'Asia/Kathmandu',
  BT: 'Asia/Thimphu',
  LK: 'Asia/Colombo',
  MV: 'Indian/Maldives',
  UZ: 'Asia/Tashkent',
  TM: 'Asia/Ashgabat',
  TJ: 'Asia/Dushanbe',
  KG: 'Asia/Bishkek',
  AZ: 'Asia/Baku',
  AM: 'Asia/Yerevan',
  GE: 'Asia/Tbilisi',
  MY: 'Asia/Kuala_Lumpur',
  SG: 'Asia/Singapore',
  BN: 'Asia/Brunei',
  TH: 'Asia/Bangkok',
  VN: 'Asia/Ho_Chi_Minh',
  KH: 'Asia/Phnom_Penh',
  LA: 'Asia/Vientiane',
  MM: 'Asia/Yangon',
  PH: 'Asia/Manila',
  CN: 'Asia/Shanghai',
  HK: 'Asia/Hong_Kong',
  MO: 'Asia/Macau',
  TW: 'Asia/Taipei',
  JP: 'Asia/Tokyo',
  KR: 'Asia/Seoul',
  KP: 'Asia/Pyongyang',

  // أوروبا
  GB: 'Europe/London',
  IE: 'Europe/Dublin',
  IS: 'Atlantic/Reykjavik',
  PT: 'Europe/Lisbon',
  ES: 'Europe/Madrid',
  FR: 'Europe/Paris',
  BE: 'Europe/Brussels',
  NL: 'Europe/Amsterdam',
  LU: 'Europe/Luxembourg',
  DE: 'Europe/Berlin',
  CH: 'Europe/Zurich',
  AT: 'Europe/Vienna',
  IT: 'Europe/Rome',
  MT: 'Europe/Malta',
  MC: 'Europe/Monaco',
  AD: 'Europe/Andorra',
  LI: 'Europe/Vaduz',
  SM: 'Europe/San_Marino',
  VA: 'Europe/Vatican',
  DK: 'Europe/Copenhagen',
  NO: 'Europe/Oslo',
  SE: 'Europe/Stockholm',
  FI: 'Europe/Helsinki',
  EE: 'Europe/Tallinn',
  LV: 'Europe/Riga',
  LT: 'Europe/Vilnius',
  PL: 'Europe/Warsaw',
  CZ: 'Europe/Prague',
  SK: 'Europe/Bratislava',
  HU: 'Europe/Budapest',
  SI: 'Europe/Ljubljana',
  HR: 'Europe/Zagreb',
  BA: 'Europe/Sarajevo',
  RS: 'Europe/Belgrade',
  ME: 'Europe/Podgorica',
  MK: 'Europe/Skopje',
  AL: 'Europe/Tirane',
  XK: 'Europe/Belgrade',
  GR: 'Europe/Athens',
  BG: 'Europe/Sofia',
  RO: 'Europe/Bucharest',
  MD: 'Europe/Chisinau',
  UA: 'Europe/Kyiv',
  BY: 'Europe/Minsk',
  CY: 'Asia/Nicosia',

  // أفريقيا
  NG: 'Africa/Lagos',
  GH: 'Africa/Accra',
  SN: 'Africa/Dakar',
  GM: 'Africa/Banjul',
  GN: 'Africa/Conakry',
  GW: 'Africa/Bissau',
  SL: 'Africa/Freetown',
  LR: 'Africa/Monrovia',
  CI: 'Africa/Abidjan',
  BF: 'Africa/Ouagadougou',
  ML: 'Africa/Bamako',
  NE: 'Africa/Niamey',
  TD: 'Africa/Ndjamena',
  TG: 'Africa/Lome',
  BJ: 'Africa/Porto-Novo',
  CM: 'Africa/Douala',
  CF: 'Africa/Bangui',
  GA: 'Africa/Libreville',
  CG: 'Africa/Brazzaville',
  GQ: 'Africa/Malabo',
  ET: 'Africa/Addis_Ababa',
  ER: 'Africa/Asmara',
  KE: 'Africa/Nairobi',
  UG: 'Africa/Kampala',
  TZ: 'Africa/Dar_es_Salaam',
  RW: 'Africa/Kigali',
  BI: 'Africa/Bujumbura',
  ZM: 'Africa/Lusaka',
  ZW: 'Africa/Harare',
  MW: 'Africa/Blantyre',
  MZ: 'Africa/Maputo',
  AO: 'Africa/Luanda',
  NA: 'Africa/Windhoek',
  BW: 'Africa/Gaborone',
  ZA: 'Africa/Johannesburg',
  LS: 'Africa/Maseru',
  SZ: 'Africa/Mbabane',
  MG: 'Indian/Antananarivo',
  MU: 'Indian/Mauritius',
  SC: 'Indian/Mahe',
  CV: 'Atlantic/Cape_Verde',

  // أمريكا الجنوبية والوسطى والكاريبي وأوقيانوسيا
  AR: 'America/Argentina/Buenos_Aires',
  CL: 'America/Santiago',
  CO: 'America/Bogota',
  PE: 'America/Lima',
  VE: 'America/Caracas',
  EC: 'America/Guayaquil',
  BO: 'America/La_Paz',
  PY: 'America/Asuncion',
  UY: 'America/Montevideo',
  GY: 'America/Guyana',
  SR: 'America/Paramaribo',
  PA: 'America/Panama',
  CR: 'America/Costa_Rica',
  NI: 'America/Managua',
  HN: 'America/Tegucigalpa',
  SV: 'America/El_Salvador',
  GT: 'America/Guatemala',
  BZ: 'America/Belize',
  CU: 'America/Havana',
  DO: 'America/Santo_Domingo',
  HT: 'America/Port-au-Prince',
  JM: 'America/Jamaica',
  PR: 'America/Puerto_Rico',
  TT: 'America/Port_of_Spain',
  NZ: 'Pacific/Auckland',
  FJ: 'Pacific/Fiji',
  PG: 'Pacific/Port_Moresby',
};

function resolveMultiZoneCountry(cc: string, lat: number, lng: number): string | null {
  switch (cc) {
    case 'US': {
      // Hawaii
      if (lat >= 18 && lat <= 23 && lng <= -154) return 'Pacific/Honolulu';
      // Alaska
      if (lat >= 51 && lng <= -130) return 'America/Anchorage';
      // Eastern vs Central vs Mountain vs Pacific (تقريب جغرافي دقيق لمعظم المدن الأمريكية)
      if (lng >= -85.5) return 'America/New_York';
      if (lng >= -101.5) return 'America/Chicago';
      if (lng >= -114.5) return 'America/Denver';
      return 'America/Los_Angeles';
    }
    case 'CA': {
      if (lng >= -60.5) return 'America/St_Johns';
      if (lng >= -67.5) return 'America/Halifax';
      if (lng >= -89) return 'America/Toronto';
      if (lng >= -102) return 'America/Winnipeg';
      if (lng >= -114.5) return 'America/Edmonton';
      return 'America/Vancouver';
    }
    case 'AU': {
      if (lng >= 141) return 'Australia/Sydney';
      if (lng >= 129) return 'Australia/Adelaide';
      return 'Australia/Perth';
    }
    case 'ID': {
      if (lng >= 127) return 'Asia/Jayapura';
      if (lng >= 115) return 'Asia/Makassar';
      return 'Asia/Jakarta';
    }
    case 'RU': {
      if (lng < 25) return 'Europe/Kaliningrad';
      if (lng < 51) return 'Europe/Moscow';
      if (lng < 67) return 'Asia/Yekaterinburg';
      if (lng < 82) return 'Asia/Omsk';
      if (lng < 98) return 'Asia/Krasnoyarsk';
      if (lng < 115) return 'Asia/Irkutsk';
      if (lng < 135) return 'Asia/Yakutsk';
      return 'Asia/Vladivostok';
    }
    case 'BR': {
      if (lng >= -50) return 'America/Sao_Paulo';
      if (lng >= -61) return 'America/Manaus';
      return 'America/Rio_Branco';
    }
    case 'MX': {
      if (lng >= -103) return 'America/Mexico_City';
      if (lng >= -114) return 'America/Mazatlan';
      return 'America/Tijuana';
    }
    case 'KZ': {
      if (lng >= 63) return 'Asia/Almaty';
      return 'Asia/Aqtau';
    }
    case 'ES': {
      if (lat < 30 && lng < -10) return 'Atlantic/Canary';
      return 'Europe/Madrid';
    }
    case 'PT': {
      if (lng < -20) return 'Atlantic/Azores';
      return 'Europe/Lisbon';
    }
    case 'MN': {
      if (lng < 96) return 'Asia/Hovd';
      return 'Asia/Ulaanbaatar';
    }
    case 'CD': {
      if (lng >= 22) return 'Africa/Lubumbashi';
      return 'Africa/Kinshasa';
    }
    default:
      return null;
  }
}

/**
 * استرجاع المنطقة الزمنية IANA الأنسب بناءً على رمز الدولة والإحداثيات.
 */
export function resolveTimezoneForCoords(
  countryCode?: string,
  lat?: number,
  lng?: number
): string | undefined {
  const cc = (countryCode || '').trim().toUpperCase();
  if (!cc) return undefined;

  if (typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng)) {
    const multi = resolveMultiZoneCountry(cc, lat, lng);
    if (multi) return multi;
  }

  return SINGLE_TIMEZONE_BY_COUNTRY[cc];
}
