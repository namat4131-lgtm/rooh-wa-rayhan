import { Reciter } from '../types/quran';

function formatAyahTrack(folder: string, surah: number, ayah: number): string {
  const s = String(surah).padStart(3, '0');
  const a = String(ayah).padStart(3, '0');
  return `https://everyayah.com/data/${folder}/${s}${a}.mp3`;
}

export const RECITERS: Reciter[] = [
  {
    id: 'alafasy',
    name: 'الشيخ مشاري راشد العفاسي',
    subname: 'تلاوة عطرة برواية حفص عن عاصم',
    category: 'popular',
    moshafType: 'تلاوة بالصفحات والآيات',
    type: 'page',
    getPageAudioUrl: (page: number) => {
      const pad = String(page).padStart(3, '0');
      return `https://everyayah.com/data/Alafasy_128kbps/PageMp3s/Page${pad}.mp3`;
    },
    getAyahAudioUrl: (surah: number, ayah: number) => {
      return formatAyahTrack('Alafasy_128kbps', surah, ayah);
    }
  },
  {
    id: 'abdulbasit_murattal',
    name: 'الشيخ عبد الباسط عبد الصمد',
    subname: 'المصحف المرتل برواية حفص عن عاصم',
    category: 'classic',
    moshafType: 'المصحف المرتل',
    type: 'page',
    getPageAudioUrl: (page: number) => {
      const pad = String(page).padStart(3, '0');
      return `https://everyayah.com/data/Abdul_Basit_Murattal_192kbps/PageMp3s/Page${pad}.mp3`;
    },
    getAyahAudioUrl: (surah: number, ayah: number) => {
      return formatAyahTrack('Abdul_Basit_Murattal_192kbps', surah, ayah);
    }
  },
  {
    id: 'abdulbasit_mujawwad',
    name: 'الشيخ عبد الباسط عبد الصمد (المجود)',
    subname: 'المصحف المجود الفريد بخشوع وإتقان المقامات',
    category: 'mujawwad',
    moshafType: 'المصحف المجود',
    type: 'page',
    getPageAudioUrl: (page: number) => {
      const pad = String(page).padStart(3, '0');
      return `https://everyayah.com/data/Abdul_Basit_Mujawwad_128kbps/PageMp3s/Page${pad}.mp3`;
    },
    getAyahAudioUrl: (surah: number, ayah: number) => {
      return formatAyahTrack('Abdul_Basit_Mujawwad_128kbps', surah, ayah);
    }
  },
  {
    id: 'minshawi_murattal',
    name: 'الشيخ محمد صديق المنشاوي',
    subname: 'المصحف المرتل بخشوع وأداء ملائكي',
    category: 'classic',
    moshafType: 'المصحف المرتل',
    type: 'page',
    getPageAudioUrl: (page: number) => {
      const pad = String(page).padStart(3, '0');
      return `https://everyayah.com/data/Minshawy_Murattal_128kbps/PageMp3s/Page${pad}.mp3`;
    },
    getAyahAudioUrl: (surah: number, ayah: number) => {
      return formatAyahTrack('Minshawy_Murattal_128kbps', surah, ayah);
    }
  },
  {
    id: 'minshawi_mujawwad',
    name: 'الشيخ محمد صديق المنشاوي (المجود)',
    subname: 'المصحف المجود الباكي أسطورة التلاوة المصرية',
    category: 'mujawwad',
    moshafType: 'المصحف المجود',
    type: 'page',
    getPageAudioUrl: (page: number) => {
      const pad = String(page).padStart(3, '0');
      return `https://everyayah.com/data/Minshawy_Mujawwad_192kbps/PageMp3s/Page${pad}.mp3`;
    },
    getAyahAudioUrl: (surah: number, ayah: number) => {
      return formatAyahTrack('Minshawy_Mujawwad_192kbps', surah, ayah);
    }
  },
  {
    id: 'muaiqly',
    name: 'الشيخ ماهر المعيقلي',
    subname: 'إمام وخطيب المسجد الحرام بمكة المكرمة',
    category: 'haramain',
    moshafType: 'تلاوة بالصفحات والآيات',
    type: 'page',
    getPageAudioUrl: (page: number) => {
      const pad = String(page).padStart(3, '0');
      return `https://everyayah.com/data/MaherAlMuaiqly128kbps/PageMp3s/Page${pad}.mp3`;
    },
    getAyahAudioUrl: (surah: number, ayah: number) => {
      return formatAyahTrack('MaherAlMuaiqly128kbps', surah, ayah);
    }
  },
  {
    id: 'jaleel',
    name: 'الشيخ خالد الجليل',
    subname: 'تلاوة خاشعة شجية • جامع الملك عبد الله بالرياض',
    category: 'popular',
    moshafType: 'تلاوة بالسورة',
    type: 'surah',
    getPageAudioUrl: (_page: number, surahNumber = 1) => {
      const padSurah = String(surahNumber).padStart(3, '0');
      return `https://cdn.mp3quran.net/audio/khalid-jalil/r1/${padSurah}.mp3`;
    },
    getAyahAudioUrl: (surah: number, ayah: number) => {
      return formatAyahTrack('Alafasy_128kbps', surah, ayah);
    }
  },
  {
    id: 'ajmi',
    name: 'الشيخ أحمد بن علي العجمي',
    subname: 'تلاوة عذبة مؤثرة برواية حفص عن عاصم',
    category: 'popular',
    moshafType: 'تلاوة بالآيات والسور',
    type: 'surah',
    getPageAudioUrl: (_page: number, surahNumber = 1) => {
      const padSurah = String(surahNumber).padStart(3, '0');
      return `https://cdn.mp3quran.net/audio/ahmad-ajmi/r1/${padSurah}.mp3`;
    },
    getAyahAudioUrl: (surah: number, ayah: number) => {
      return formatAyahTrack('Ahmed_ibn_Ali_al-Ajamy_128kbps_ketaballah.net', surah, ayah);
    }
  },
  {
    id: 'dosari',
    name: 'الشيخ ياسر الدوسري',
    subname: 'إمام وخطيب المسجد الحرام بمكة المكرمة',
    category: 'haramain',
    moshafType: 'تلاوة بالآيات والسور',
    type: 'surah',
    getPageAudioUrl: (_page: number, surahNumber = 1) => {
      const padSurah = String(surahNumber).padStart(3, '0');
      return `https://cdn.mp3quran.net/audio/yasser-dosari/r1/${padSurah}.mp3`;
    },
    getAyahAudioUrl: (surah: number, ayah: number) => {
      return formatAyahTrack('Yasser_Ad-Dussary_128kbps', surah, ayah);
    }
  },
  {
    id: 'ghamdi',
    name: 'الشيخ سعد الغامدي',
    subname: 'تلاوة هادئة ووقورة برواية حفص',
    category: 'popular',
    moshafType: 'تلاوة بالصفحات والآيات',
    type: 'page',
    getPageAudioUrl: (page: number) => {
      const pad = String(page).padStart(3, '0');
      return `https://everyayah.com/data/Ghamadi_40kbps/PageMp3s/Page${pad}.mp3`;
    },
    getAyahAudioUrl: (surah: number, ayah: number) => {
      return formatAyahTrack('Ghamadi_40kbps', surah, ayah);
    }
  },
  {
    id: 'shuraim',
    name: 'الشيخ سعود الشريم',
    subname: 'إمام الحرم المكي الشريف سابقاً تلاوة محبرة',
    category: 'haramain',
    moshafType: 'تلاوة بالآيات والسور',
    type: 'surah',
    getPageAudioUrl: (_page: number, surahNumber = 1) => {
      const padSurah = String(surahNumber).padStart(3, '0');
      return `https://cdn.mp3quran.net/audio/saud-shuraim/r1/${padSurah}.mp3`;
    },
    getAyahAudioUrl: (surah: number, ayah: number) => {
      return formatAyahTrack('Saood_ash-Shuraym_128kbps', surah, ayah);
    }
  },
  {
    id: 'sudais',
    name: 'الشيخ عبد الرحمن السديس',
    subname: 'إمام وخطيب المسجد الحرام ورئيس شؤون الحرمين',
    category: 'haramain',
    moshafType: 'تلاوة بالآيات والسور',
    type: 'surah',
    getPageAudioUrl: (_page: number, surahNumber = 1) => {
      const padSurah = String(surahNumber).padStart(3, '0');
      return `https://cdn.mp3quran.net/audio/abdulrahman-sudais/r1/${padSurah}.mp3`;
    },
    getAyahAudioUrl: (surah: number, ayah: number) => {
      return formatAyahTrack('Abdurrahmaan_As-Sudais_192kbps', surah, ayah);
    }
  },
  {
    id: 'husary',
    name: 'الشيخ محمود خليل الحصري',
    subname: 'شيخ عموم المقارئ المصرية وأستاذ أحكام التجويد',
    category: 'classic',
    moshafType: 'تلاوة بالصفحات والآيات',
    type: 'page',
    getPageAudioUrl: (page: number) => {
      const pad = String(page).padStart(3, '0');
      return `https://everyayah.com/data/Husary_128kbps/PageMp3s/Page${pad}.mp3`;
    },
    getAyahAudioUrl: (surah: number, ayah: number) => {
      return formatAyahTrack('Husary_128kbps', surah, ayah);
    }
  },
  {
    id: 'mustafa_ismail',
    name: 'الشيخ مصطفى إسماعيل',
    subname: 'أمير المقرئين وصاحب الصوت العبقري الخالد',
    category: 'classic',
    moshafType: 'تلاوة بالآيات والسور',
    type: 'surah',
    getPageAudioUrl: (_page: number, surahNumber = 1) => {
      const padSurah = String(surahNumber).padStart(3, '0');
      return `https://cdn.mp3quran.net/audio/mustafa-ismail/r2/${padSurah}.mp3`;
    },
    getAyahAudioUrl: (surah: number, ayah: number) => {
      return formatAyahTrack('Mustafa_Ismail_128kbps', surah, ayah);
    }
  },
  {
    id: 'hudhaify',
    name: 'الشيخ علي بن عبد الرحمن الحذيفي',
    subname: 'إمام وخطيب المسجد النبوي الشريف بالمدينة المنورة',
    category: 'haramain',
    moshafType: 'تلاوة بالصفحات والآيات',
    type: 'page',
    getPageAudioUrl: (page: number) => {
      const pad = String(page).padStart(3, '0');
      return `https://everyayah.com/data/Hudhaify_128kbps/PageMp3s/Page${pad}.mp3`;
    },
    getAyahAudioUrl: (surah: number, ayah: number) => {
      return formatAyahTrack('Hudhaify_128kbps', surah, ayah);
    }
  },
  {
    id: 'shatri',
    name: 'الشيخ أبو بكر الشاطري',
    subname: 'تلاوة هادئة خاشعة برواية حفص عن عاصم',
    category: 'popular',
    moshafType: 'تلاوة بالصفحات والآيات',
    type: 'page',
    getPageAudioUrl: (page: number) => {
      const pad = String(page).padStart(3, '0');
      return `https://everyayah.com/data/Abu_Bakr_Ash-Shaatree_128kbps/PageMp3s/Page${pad}.mp3`;
    },
    getAyahAudioUrl: (surah: number, ayah: number) => {
      return formatAyahTrack('Abu_Bakr_Ash-Shaatree_128kbps', surah, ayah);
    }
  }
];
