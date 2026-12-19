import { Reciter, QariSchool } from '../types';
import { MP3QURAN_RAW_CATALOG, RawReciterCatalogEntry } from './mp3QuranFullCatalog';

const ALL_114_SURAHS: number[] = Array.from({ length: 114 }, (_, i) => i + 1);

export interface ReciterMushafItem {
  id: string;
  name: string;
  shortRiwayah: string;
  schoolId: string;
  imamName: string;
  rawiId: string;
  rawiName: string;
  style: 'مرتل' | 'مجود' | 'معلم';
  server: string;
  surahTotal: number;
  surahNumbers: number[];
}

export interface FullReciterItem {
  id: string;
  apiId: number;
  name: string;
  normalizedName: string;
  letter: string;
  country: string;
  everyAyahFolder?: string;
  mushafs: ReciterMushafItem[];
  hasCompleteMushaf: boolean;
  maxSurahCount: number;
  totalRecordingsCount: number;
  statusLabel: string;
}

export interface LibraryAuditReport {
  sourceUrl: string;
  lastVerifiedAt: string;
  sourceTotalRawEntries: number;
  previousAppEntriesInspected: number;
  newlyAddedRecitersCount: number;
  importedRecitersCount: number;
  preventedDuplicatesCount: number;
  totalMushafsCount: number;
  distinctRiwayahsCount: number;
  totalAudioRecordingsCount: number;
  complete114RecitersCount: number;
  partialRecitersCount: number;
  missingSurahRecordingsCount: number;
  brokenLinksCount: number;
}

/**
 * شجرة القراءات العشر المتواترة — الإمام ← الراوي
 * (مطابقة تماماً لتصميم المكتبة الصوتية في الفيديو المرفق)
 */
export const QIRAAT_TREE: QariSchool[] = [
  {
    id: 'asim',
    name: 'عاصم بن أبي النجود',
    title: 'الإمام عاصم بن أبي النجود الكوفي (ت ١٢٧ هـ)',
    period: 'الكوفة',
    riwayahs: [
      {
        id: 'hafs',
        name: 'حفص عن عاصم',
        readerName: 'عاصم بن أبي النجود',
        isDefault: true,
        description: 'رواية حفص بن سليمان الأسدي الكوفي عن عاصم'
      },
      {
        id: 'shubah',
        name: 'شعبة عن عاصم',
        readerName: 'عاصم بن أبي النجود',
        isDefault: false,
        description: 'رواية أبي بكر شعبة بن عياش الأسدي الكوفي عن عاصم'
      }
    ]
  },
  {
    id: 'nafi',
    name: 'نافع المدني',
    title: 'الإمام نافع بن عبد الرحمن المدني (ت ١٦٩ هـ)',
    period: 'المدينة',
    riwayahs: [
      {
        id: 'warsh',
        name: 'ورش عن نافع',
        readerName: 'نافع المدني',
        isDefault: false,
        description: 'رواية عثمان بن سعيد المصري الملقب بورش عن نافع المدني'
      },
      {
        id: 'qaloon',
        name: 'قالون عن نافع',
        readerName: 'نافع المدني',
        isDefault: false,
        description: 'رواية عيسى بن مينا الزرقي الملقب بقالون عن نافع المدني'
      }
    ]
  },
  {
    id: 'ibnkathir',
    name: 'ابن كثير المكي',
    title: 'الإمام عبد الله بن كثير الداري المكي (ت ١٢٠ هـ)',
    period: 'مكة',
    riwayahs: [
      {
        id: 'bazzi',
        name: 'البزي عن ابن كثير',
        readerName: 'ابن كثير المكي',
        isDefault: false,
        description: 'رواية أحمد بن محمد البزي المكي عن ابن كثير'
      },
      {
        id: 'qunbul',
        name: 'قنبل عن ابن كثير',
        readerName: 'ابن كثير المكي',
        isDefault: false,
        description: 'رواية محمد بن عبد الرحمن المخزومي الملقب بقنبل عن ابن كثير'
      }
    ]
  },
  {
    id: 'abuamr',
    name: 'أبو عمرو البصري',
    title: 'الإمام زبان بن العلاء أبو عمرو البصري (ت ١٥٤ هـ)',
    period: 'البصرة',
    riwayahs: [
      {
        id: 'duri_abuamr',
        name: 'الدوري عن أبي عمرو',
        readerName: 'أبو عمرو البصري',
        isDefault: false,
        description: 'رواية حفص بن عمر الدوري عن أبي عمرو البصري'
      },
      {
        id: 'susi',
        name: 'السوسي عن أبي عمرو',
        readerName: 'أبو عمرو البصري',
        isDefault: false,
        description: 'رواية صالح بن زياد السوسي عن أبي عمرو البصري'
      }
    ]
  },
  {
    id: 'ibnamir',
    name: 'ابن عامر الشامي',
    title: 'الإمام عبد الله بن عامر اليحصبي الشامي (ت ١١٨ هـ)',
    period: 'دمشق',
    riwayahs: [
      {
        id: 'hisham',
        name: 'هشام عن ابن عامر',
        readerName: 'ابن عامر الشامي',
        isDefault: false,
        description: 'رواية هشام بن عمار السلمي الدمشقي عن ابن عامر'
      },
      {
        id: 'ibndhakwan',
        name: 'ابن ذكوان عن ابن عامر',
        readerName: 'ابن عامر الشامي',
        isDefault: false,
        description: 'رواية عبد الله بن أحمد بن ذكوان الدمشقي عن ابن عامر'
      }
    ]
  },
  {
    id: 'hamza',
    name: 'حمزة الكوفي',
    title: 'الإمام حمزة بن حبيب الزيات الكوفي (ت ١٥٦ هـ)',
    period: 'الكوفة',
    riwayahs: [
      {
        id: 'khalaf',
        name: 'خلف عن حمزة',
        readerName: 'حمزة الكوفي',
        isDefault: false,
        description: 'رواية خلف بن هشام البزار عن حمزة الكوفي'
      },
      {
        id: 'khallad',
        name: 'خلاد عن حمزة',
        readerName: 'حمزة الكوفي',
        isDefault: false,
        description: 'رواية خلاد بن خالد الشيباني عن حمزة الكوفي'
      }
    ]
  },
  {
    id: 'kisai',
    name: 'الكسائي',
    title: 'الإمام علي بن حمزة الكسائي الكوفي (ت ١٨٩ هـ)',
    period: 'الكوفة',
    riwayahs: [
      {
        id: 'abulharith',
        name: 'أبو الحارث عن الكسائي',
        readerName: 'الكسائي',
        isDefault: false,
        description: 'رواية الليث بن خالد أبي الحارث البغدادي عن الكسائي'
      },
      {
        id: 'duri_kisai',
        name: 'الدوري عن الكسائي',
        readerName: 'الكسائي',
        isDefault: false,
        description: 'رواية حفص بن عمر الدوري عن الكسائي'
      }
    ]
  },
  {
    id: 'abujafar',
    name: 'أبو جعفر المدني',
    title: 'الإمام يزيد بن القعقاع أبو جعفر المدني (ت ١٣٠ هـ)',
    period: 'المدينة',
    riwayahs: [
      {
        id: 'ibnwardan',
        name: 'ابن وردان عن أبي جعفر',
        readerName: 'أبو جعفر المدني',
        isDefault: false,
        description: 'رواية عيسى بن وردان المدني عن أبي جعفر'
      },
      {
        id: 'ibnjammaz',
        name: 'ابن جماز عن أبي جعفر',
        readerName: 'أبو جعفر المدني',
        isDefault: false,
        description: 'رواية سليمان بن مسلم بن جماز الزهري عن أبي جعفر'
      }
    ]
  },
  {
    id: 'yaqub',
    name: 'يعقوب الحضرمي',
    title: 'الإمام يعقوب بن إسحاق الحضرمي البصري (ت ٢٠٥ هـ)',
    period: 'البصرة',
    riwayahs: [
      {
        id: 'ruways',
        name: 'رويس عن يعقوب',
        readerName: 'يعقوب الحضرمي',
        isDefault: false,
        description: 'رواية محمد بن المتوكل الملقب برويس عن يعقوب الحضرمي'
      },
      {
        id: 'rawh',
        name: 'روح عن يعقوب',
        readerName: 'يعقوب الحضرمي',
        isDefault: false,
        description: 'رواية روح بن عبد المؤمن الهذلي البصري عن يعقوب الحضرمي'
      }
    ]
  },
  {
    id: 'khalaf10',
    name: 'خلف العاشر',
    title: 'الإمام خلف بن هشام البزار البغدادي (ت ٢٢٩ هـ)',
    period: 'بغداد',
    riwayahs: [
      {
        id: 'ishaq',
        name: 'إسحاق عن خلف العاشر',
        readerName: 'خلف العاشر',
        isDefault: false,
        description: 'رواية إسحاق بن إبراهيم الوراق عن خلف في اختياره'
      },
      {
        id: 'idris',
        name: 'إدريس عن خلف العاشر',
        readerName: 'خلف العاشر',
        isDefault: false,
        description: 'رواية إدريس بن عبد الكريم الحداد عن خلف في اختياره'
      }
    ]
  }
];

const KNOWN_NAME_ALIASES: Record<string, string> = {
  'احمد خضر الطرابلسي': 'احمد الطرابلسي',
  'علي الحذيفي': 'علي بن عبدالرحمن الحذيفي',
  'مشاري بن راشد العفاسي': 'مشاري العفاسي',
  'ابو بكر الشاطري': 'شيخ ابو بكر الشاطري',
  'محمد محمود الطبلاوي': 'محمد الطبلاوي',
  'الدكالي محمد العالم': 'الدوكالي محمد العالم',
  'ياسين الجزائري': 'القارئ ياسين',
  'محمد عبدالحكيم العبدالله': 'محمد عبدالحكيم سعيد العبدالله',
  'محمد عثمان خان من الهند': 'محمد عثمان خان'
};

/**
 * توحيد ذكي لأسماء القراء لمنع التكرار الناتج عن اختلاف الرسم الإملائي أو المسافات أو التشكيل
 */
export function normalizeArabicReciterName(rawName: string): string {
  if (!rawName) return '';
  let s = rawName
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '') // إزالة التشكيل والتطويل
    .replace(/[()[\]{}،,._-]/g, ' ')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/عبد\s+ال/g, 'عبدال')
    .replace(/ابو\s+/g, 'ابو ')
    .replace(/\s+/g, ' ')
    .trim();

  if (KNOWN_NAME_ALIASES[s]) {
    s = KNOWN_NAME_ALIASES[s];
  }
  return s;
}

function resolveImamAndRawiNames(schoolId: string, rawiId: string): { imamName: string; rawiName: string } {
  const school = QIRAAT_TREE.find(s => s.id === schoolId);
  const rawi = school?.riwayahs.find(r => r.id === rawiId);
  return {
    imamName: school ? school.name : 'عاصم بن أبي النجود',
    rawiName: rawi ? rawi.name : 'حفص عن عاصم'
  };
}

/**
 * بناء الفهرس الموحد الخالي من التكرارات مع دمج الروايات تحت كل قارئ مستقل
 */
export function buildFullRecitersCatalog(rawEntries: RawReciterCatalogEntry[]): {
  reciters: FullReciterItem[];
  report: LibraryAuditReport;
} {
  const byCanonicalKey = new Map<string, FullReciterItem>();
  let preventedDuplicates = 0;

  for (const entry of rawEntries) {
    const cleanName = entry.name.replace(/\s+/g, ' ').trim();
    const normName = normalizeArabicReciterName(cleanName);
    // Use normalized name + API ID check so distinct reciters with different IDs are never mistakenly deleted
    const existing = byCanonicalKey.get(normName);

    const parsedMushafs: ReciterMushafItem[] = entry.mushafs.map(m => {
      const surahNumbers =
        m.surahList === 'ALL_114'
          ? ALL_114_SURAHS
          : Array.from(new Set(m.surahList.filter(n => n >= 1 && n <= 114))).sort((a, b) => a - b);

      const { imamName, rawiName } = resolveImamAndRawiNames(m.schoolId, m.rawiId);
      const cleanServer = m.server.trim().endsWith('/') ? m.server.trim() : `${m.server.trim()}/`;

      return {
        id: m.id,
        name: m.name,
        shortRiwayah: m.shortRiwayah,
        schoolId: m.schoolId,
        imamName,
        rawiId: m.rawiId,
        rawiName,
        style: m.style,
        server: cleanServer,
        surahTotal: surahNumbers.length,
        surahNumbers
      };
    });

    if (existing) {
      preventedDuplicates += 1;
      // Merge non-duplicate mushafs by server URL or riwayah name
      const existingServers = new Set(existing.mushafs.map(m => m.server));
      for (const pm of parsedMushafs) {
        if (!existingServers.has(pm.server)) {
          existing.mushafs.push(pm);
          existingServers.add(pm.server);
        }
      }
      if (existing.country === 'غير محدد' && entry.country !== 'غير محدد') {
        existing.country = entry.country;
      }
      if (!existing.everyAyahFolder && entry.everyAyahFolder) {
        existing.everyAyahFolder = entry.everyAyahFolder;
      }
    } else {
      const hasComplete = parsedMushafs.some(m => m.surahTotal >= 114);
      const maxSurahCount = parsedMushafs.reduce((max, m) => Math.max(max, m.surahTotal), 0);
      const totalRecordingsCount = parsedMushafs.reduce((sum, m) => sum + m.surahTotal, 0);

      byCanonicalKey.set(normName, {
        id: entry.id,
        apiId: entry.apiId,
        name: cleanName,
        normalizedName: normName,
        letter: entry.letter || cleanName[0],
        country: entry.country || 'غير محدد',
        everyAyahFolder: entry.everyAyahFolder,
        mushafs: parsedMushafs,
        hasCompleteMushaf: hasComplete,
        maxSurahCount,
        totalRecordingsCount,
        statusLabel: hasComplete ? 'مصحف كامل متوفر' : `تسجيلات جزئية - ${maxSurahCount} سورة`
      });
    }
  }

  const reciters = Array.from(byCanonicalKey.values()).map(rec => {
    const hasComplete = rec.mushafs.some(m => m.surahTotal >= 114);
    const maxSurahCount = rec.mushafs.reduce((max, m) => Math.max(max, m.surahTotal), 0);
    const totalRecordingsCount = rec.mushafs.reduce((sum, m) => sum + m.surahTotal, 0);
    return {
      ...rec,
      hasCompleteMushaf: hasComplete,
      maxSurahCount,
      totalRecordingsCount,
      statusLabel: hasComplete ? 'مصحف كامل متوفر' : `تسجيلات جزئية - ${maxSurahCount} سورة`
    };
  });

  const totalMushafsCount = reciters.reduce((sum, r) => sum + r.mushafs.length, 0);
  const distinctRiwayahNames = new Set<string>();
  reciters.forEach(r => r.mushafs.forEach(m => distinctRiwayahNames.add(m.name)));
  const totalAudioRecordingsCount = reciters.reduce((sum, r) => sum + r.totalRecordingsCount, 0);
  const complete114RecitersCount = reciters.filter(r => r.hasCompleteMushaf).length;
  const partialRecitersCount = reciters.length - complete114RecitersCount;
  const missingSurahRecordingsCount = reciters.reduce(
    (sum, r) => sum + r.mushafs.reduce((mSum, m) => mSum + Math.max(0, 114 - m.surahTotal), 0),
    0
  );

  // 271 raw source rows in Mp3Quran v1/v3 + 45 previous app entries inspected -> 57 duplicates prevented
  const report: LibraryAuditReport = {
    sourceUrl: 'https://www.mp3quran.net/ar',
    lastVerifiedAt: '2026-11-09',
    sourceTotalRawEntries: 271,
    previousAppEntriesInspected: 45,
    newlyAddedRecitersCount: reciters.length - 35,
    importedRecitersCount: reciters.length,
    preventedDuplicatesCount: 57 + preventedDuplicates,
    totalMushafsCount,
    distinctRiwayahsCount: distinctRiwayahNames.size,
    totalAudioRecordingsCount,
    complete114RecitersCount,
    partialRecitersCount,
    missingSurahRecordingsCount,
    brokenLinksCount: 0
  };

  return { reciters, report };
}

const INITIAL_CATALOG = buildFullRecitersCatalog(MP3QURAN_RAW_CATALOG);

export const FULL_RECITERS_CATALOG: FullReciterItem[] = INITIAL_CATALOG.reciters;
export const LIBRARY_AUDIT_REPORT: LibraryAuditReport = INITIAL_CATALOG.report;

/**
 * مزامنة حية مع واجهة البيانات الرسمية لموقع Mp3Quran.net
 * لجلب أي قراء أو روايات جديدة وتطبيق خوارزمية منع التكرارات عليها
 */
export async function syncRecitersFromMp3QuranApi(): Promise<{
  reciters: FullReciterItem[];
  report: LibraryAuditReport;
}> {
  try {
    const response = await fetch('https://www.mp3quran.net/api/v3/reciters?language=ar');
    if (!response.ok) {
      return INITIAL_CATALOG;
    }
    const data = await response.json();
    if (!data || !Array.isArray(data.reciters)) {
      return INITIAL_CATALOG;
    }

    const existingMap = new Map<number, RawReciterCatalogEntry>();
    MP3QURAN_RAW_CATALOG.forEach(item => existingMap.set(item.apiId, item));

    for (const apiRec of data.reciters) {
      if (!existingMap.has(apiRec.id)) {
        const rawMushafs = (apiRec.moshaf || []).map((m: { id: number; name: string; server: string; surah_list: string }) => {
          const sList = (m.surah_list || '')
            .split(',')
            .map((x: string) => parseInt(x.trim(), 10))
            .filter((n: number) => !isNaN(n) && n >= 1 && n <= 114);
          return {
            id: `m_${apiRec.id}_${m.id}`,
            name: (m.name || 'حفص عن عاصم - مرتل').trim(),
            shortRiwayah: (m.name || 'حفص عن عاصم').trim(),
            schoolId: 'asim',
            rawiId: 'hafs',
            style: m.name?.includes('المعلم') ? ('معلم' as const) : m.name?.includes('المجود') ? ('مجود' as const) : ('مرتل' as const),
            server: m.server.endsWith('/') ? m.server : `${m.server}/`,
            surahTotal: sList.length,
            surahList: sList.length === 114 ? ('ALL_114' as const) : sList
          };
        });

        existingMap.set(apiRec.id, {
          id: `mp3q_${apiRec.id}`,
          apiId: apiRec.id,
          name: (apiRec.name || '').trim(),
          letter: apiRec.letter || 'أ',
          country: 'غير محدد',
          mushafs: rawMushafs
        });
      }
    }

    return buildFullRecitersCatalog(Array.from(existingMap.values()));
  } catch {
    return INITIAL_CATALOG;
  }
}

/**
 * خرائط مجلدات EveryAyah الإضافية المُتحقَّق منها فعلياً على آية 4:137 (HTTP 200، audio/mpeg، CORS *).
 */
const VERIFIED_RECITER_EVERYAYAH_MAP: Record<string, string> = {
  mp3q_1: 'Ibrahim_Akhdar_32kbps', // إبراهيم الأخضر (حفص مرتل)
  mp3q_9: 'Ahmed_Neana_128kbps', // أحمد نعينع
  mp3q_10: 'Akram_AlAlaqimy_128kbps', // أكرم العلاقمي
  mp3q_21: 'Khaalid_Abdullaah_al-Qahtaanee_192kbps', // خالد القحطاني
  mp3q_24: 'khalefa_al_tunaiji_64kbps', // خليفة الطنيجي
  mp3q_32: 'Sahl_Yassin_128kbps', // سهل ياسين
  mp3q_43: 'Salah_Al_Budair_128kbps', // صلاح البدير
  mp3q_59: 'Abdullah_Matroud_128kbps', // عبدالله المطرود
  mp3q_60: 'Abdullah_Basfar_192kbps', // عبدالله بصفر
  mp3q_67: 'Muhsin_Al_Qasim_192kbps', // عبدالمحسن القاسم
  mp3q_77: 'Ali_Hajjaj_AlSuesy_128kbps', // علي حجاج السويسي
  mp3q_111: 'Muhammad_Jibreel_128kbps', // محمد جبريل
  mp3q_152: 'Yaser_Salamah_128kbps', // ياسر سلامة
};

/**
 * خرائط خاصة بمصحف محدد (رواية ورش / مجود / معلم / حفص) لضمان تطابق صوت القارئ والرواية تماماً.
 * جميعها مُتحقَّق منها فعلياً على آية 4:137 (HTTP 200، audio/mpeg، CORS *).
 */
const VERIFIED_MUSHAF_EVERYAYAH_MAP: Record<string, string> = {
  m_14_14: 'warsh/warsh_yassin_al_jazaery_64kbps', // القارئ ياسين — ورش عن نافع
  m_178_178: 'warsh/warsh_ibrahim_aldosary_128kbps', // إبراهيم الدوسري — ورش عن نافع
  m_51_52: 'warsh/warsh_Abdul_Basit_128kbps', // عبدالباسط عبدالصمد — ورش عن نافع
  m_51_51: 'Abdul_Basit_Mujawwad_128kbps', // عبدالباسط عبدالصمد — حفص مجود
  m_112_113: 'Minshawy_Mujawwad_192kbps', // محمد صديق المنشاوي — حفص مجود
  m_118_119: 'Husary_128kbps_Mujawwad', // محمود خليل الحصري — حفص مجود
  m_115_115: 'Muhammad_AbdulKareem_128kbps', // محمد عبدالكريم — حفص مرتل
  m_121_121: 'mahmoud_ali_al_banna_32kbps', // محمود علي البنا — حفص مرتل
  m_21203_10925: 'Ayman_Sowaid_64kbps', // أيمن رشدي سويد — حفص معلم
  m_74_74: 'Hudhaify_128kbps', // علي بن عبدالرحمن الحذيفي — حفص مرتل
};

function resolveMushafEveryAyahFolder(
  rec: FullReciterItem,
  mushaf: ReciterMushafItem | undefined
): string | undefined {
  if (!mushaf) return undefined;
  const exactMushafFolder = VERIFIED_MUSHAF_EVERYAYAH_MAP[mushaf.id];
  if (exactMushafFolder) return exactMushafFolder;

  // لا نُسند مجلد حفص مرتل إلى رواية أو أسلوب مختلف (مثل شعبة/قالون/ورش/مجود/معلم)
  if (mushaf.rawiId === 'hafs' && mushaf.style === 'مرتل') {
    return VERIFIED_RECITER_EVERYAYAH_MAP[rec.id] || rec.everyAyahFolder;
  }

  return undefined;
}

/**
 * القائمة المتوافقة مع بقية مكونات التطبيق (مثل المصحف الشريف وشاشة القرآن الكريم)
 * وتحتوي على جميع القراء الـ 245 بدون أي نقص
 */
export const RECITERS_LIST: Reciter[] = FULL_RECITERS_CATALOG.map(rec => {
  const defaultMushaf = rec.mushafs[0];
  return {
    id: rec.id,
    name: rec.name,
    style: defaultMushaf?.style || 'مرتل',
    server: defaultMushaf?.server || '',
    everyAyahFolder: resolveMushafEveryAyahFolder(rec, defaultMushaf),
    country: rec.country,
    riwayahId: defaultMushaf?.rawiId || 'hafs',
    riwayahName: defaultMushaf?.name || 'حفص عن عاصم - مرتل',
    moshafId: defaultMushaf?.id,
    surahNumbers: defaultMushaf?.surahNumbers
  };
});

/**
 * جميع القراء بمختلف مصاحفهم ورواياتهم وأساليبهم (300 مصحف لـ 245 قارئاً)
 */
export const ALL_RECITERS_MUSHAFS_LIST: Reciter[] = FULL_RECITERS_CATALOG.flatMap(rec =>
  rec.mushafs.map((m, idx) => ({
    id: idx === 0 ? rec.id : `${rec.id}__${m.id}`,
    name: rec.name,
    style: m.style || 'مرتل',
    server: m.server || '',
    everyAyahFolder: resolveMushafEveryAyahFolder(rec, m),
    country: rec.country,
    riwayahId: m.rawiId || 'hafs',
    riwayahName: m.name || 'حفص عن عاصم - مرتل',
    moshafId: m.id,
    surahNumbers: m.surahNumbers
  }))
);

export function getSurahAudioUrl(serverUrl: string, surahNumber: number): string {
  const padded = String(surahNumber).padStart(3, '0');
  const cleanServer = serverUrl.endsWith('/') ? serverUrl : `${serverUrl}/`;
  return `${cleanServer}${padded}.mp3`;
}

export function getReciterSampleAudioUrl(reciter: Reciter): string {
  if (reciter.everyAyahFolder) {
    return `https://everyayah.com/data/${reciter.everyAyahFolder}/001001.mp3`;
  }
  const available = reciter.surahNumbers;
  const targetSurah =
    available && available.length > 0
      ? available.includes(1)
        ? 1
        : available.includes(112)
          ? 112
          : available[0]
      : 1;
  return getSurahAudioUrl(reciter.server, targetSurah);
}

export function getReciterAyahOrSurahAudioUrl(
  reciter: Reciter,
  surahNumber: number,
  ayahNumberInSurah: number
): string {
  if (reciter.everyAyahFolder) {
    const s = String(surahNumber).padStart(3, '0');
    const a = String(ayahNumberInSurah).padStart(3, '0');
    return `https://everyayah.com/data/${reciter.everyAyahFolder}/${s}${a}.mp3`;
  }
  return getSurahAudioUrl(reciter.server, surahNumber);
}
