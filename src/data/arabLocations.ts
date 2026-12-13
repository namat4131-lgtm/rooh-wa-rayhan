export interface ArabCity {
  id: string;
  name: string;
  lat: number;
  lng: number;
}

export interface ArabGovernorate {
  id: string;
  name: string;
  cities: ArabCity[];
}

export interface ArabCountry {
  id: string;
  name: string;
  governorates: ArabGovernorate[];
}

/**
 * بيانات مرتبة للدول العربية ← المحافظات/المناطق ← المدن بإحداثيات جغرافية دقيقة لحساب اتجاه القبلة والمواقيت
 */
export const ARAB_COUNTRIES: ArabCountry[] = [
  {
    id: 'sa',
    name: 'المملكة العربية السعودية',
    governorates: [
      {
        id: 'sa-riyadh',
        name: 'منطقة الرياض',
        cities: [
          { id: 'riyadh', name: 'الرياض', lat: 24.7136, lng: 46.6753 },
          { id: 'kharj', name: 'الخرج', lat: 24.1556, lng: 47.3120 },
          { id: 'majmaah', name: 'المجمعة', lat: 25.9039, lng: 45.3456 },
          { id: 'dawadmi', name: 'الدوادمي', lat: 24.5071, lng: 44.3924 },
        ],
      },
      {
        id: 'sa-makkah',
        name: 'منطقة مكة المكرمة',
        cities: [
          { id: 'makkah', name: 'مكة المكرمة', lat: 21.4225, lng: 39.8262 },
          { id: 'jeddah', name: 'جدة', lat: 21.5433, lng: 39.1728 },
          { id: 'taif', name: 'الطائف', lat: 21.2703, lng: 40.4158 },
          { id: 'rabigh', name: 'رابغ', lat: 22.7986, lng: 39.0349 },
        ],
      },
      {
        id: 'sa-madinah',
        name: 'منطقة المدينة المنورة',
        cities: [
          { id: 'madinah', name: 'المدينة المنورة', lat: 24.4672, lng: 39.6111 },
          { id: 'yanbu', name: 'ينبع', lat: 24.0895, lng: 38.0618 },
          { id: 'alula', name: 'العلا', lat: 26.6085, lng: 37.9232 },
        ],
      },
      {
        id: 'sa-eastern',
        name: 'المنطقة الشرقية',
        cities: [
          { id: 'dammam', name: 'الدمام', lat: 26.4207, lng: 50.0888 },
          { id: 'khobar', name: 'الخبر', lat: 26.2172, lng: 50.1971 },
          { id: 'hofuf', name: 'الأحساء (الهفوف)', lat: 25.3800, lng: 49.5888 },
          { id: 'jubail', name: 'الجبيل', lat: 27.0174, lng: 49.6225 },
        ],
      },
      {
        id: 'sa-qassim',
        name: 'منطقة القصيم',
        cities: [
          { id: 'buraidah', name: 'بريدة', lat: 26.3260, lng: 43.9750 },
          { id: 'unaizah', name: 'عنيزة', lat: 26.0840, lng: 43.9935 },
          { id: 'rass', name: 'الرس', lat: 25.8694, lng: 43.4973 },
        ],
      },
      {
        id: 'sa-asir',
        name: 'منطقة عسير',
        cities: [
          { id: 'abha', name: 'أبها', lat: 18.2164, lng: 42.5053 },
          { id: 'khamis', name: 'خميس مشيط', lat: 18.3060, lng: 42.7297 },
          { id: 'bisha', name: 'بيشة', lat: 20.0005, lng: 42.6052 },
        ],
      },
      {
        id: 'sa-tabuk',
        name: 'منطقة تبوك',
        cities: [
          { id: 'tabuk', name: 'تبوك', lat: 28.3838, lng: 36.5550 },
          { id: 'umluj', name: 'أملج', lat: 25.0213, lng: 37.2685 },
        ],
      },
      {
        id: 'sa-hail',
        name: 'منطقة حائل',
        cities: [{ id: 'hail', name: 'حائل', lat: 27.5114, lng: 41.7208 }],
      },
      {
        id: 'sa-jazan',
        name: 'منطقة جازان',
        cities: [{ id: 'jazan', name: 'جازان', lat: 16.8892, lng: 42.5511 }],
      },
    ],
  },
  {
    id: 'eg',
    name: 'جمهورية مصر العربية',
    governorates: [
      {
        id: 'eg-cairo',
        name: 'محافظة القاهرة',
        cities: [
          { id: 'cairo', name: 'القاهرة', lat: 30.0444, lng: 31.2357 },
          { id: 'helwan', name: 'حلوان', lat: 29.8414, lng: 31.3008 },
          { id: 'new-cairo', name: 'القاهرة الجديدة', lat: 30.0074, lng: 31.4913 },
        ],
      },
      {
        id: 'eg-giza',
        name: 'محافظة الجيزة',
        cities: [
          { id: 'giza', name: 'الجيزة', lat: 30.0131, lng: 31.2089 },
          { id: 'october', name: 'السادس من أكتوبر', lat: 29.9285, lng: 30.9188 },
        ],
      },
      {
        id: 'eg-alex',
        name: 'محافظة الإسكندرية',
        cities: [
          { id: 'alexandria', name: 'الإسكندرية', lat: 31.2001, lng: 29.9187 },
          { id: 'borg-elarab', name: 'برج العرب', lat: 30.8833, lng: 29.5500 },
        ],
      },
      {
        id: 'eg-dakahlia',
        name: 'محافظة الدقهلية',
        cities: [
          { id: 'mansoura', name: 'المنصورة', lat: 31.0409, lng: 31.3785 },
          { id: 'mit-ghamr', name: 'ميت غمر', lat: 30.7192, lng: 31.2628 },
        ],
      },
      {
        id: 'eg-sharqia',
        name: 'محافظة الشرقية',
        cities: [
          { id: 'zagazig', name: 'الزقازيق', lat: 30.5877, lng: 31.5020 },
          { id: 'tenth-ramadan', name: 'العاشر من رمضان', lat: 30.2994, lng: 31.7410 },
        ],
      },
      {
        id: 'eg-asyut',
        name: 'محافظة أسيوط',
        cities: [{ id: 'asyut', name: 'أسيوط', lat: 27.1809, lng: 31.1837 }],
      },
      {
        id: 'eg-aswan',
        name: 'محافظة أسوان',
        cities: [{ id: 'aswan', name: 'أسوان', lat: 24.0889, lng: 32.8998 }],
      },
    ],
  },
  {
    id: 'sy',
    name: 'الجمهورية العربية السورية',
    governorates: [
      {
        id: 'sy-damascus',
        name: 'محافظة دمشق',
        cities: [
          { id: 'damascus', name: 'دمشق', lat: 33.5138, lng: 36.2765 },
          { id: 'douma', name: 'دوما', lat: 33.5718, lng: 36.4027 },
        ],
      },
      {
        id: 'sy-aleppo',
        name: 'محافظة حلب',
        cities: [
          { id: 'aleppo', name: 'حلب', lat: 36.2021, lng: 37.1343 },
          { id: 'manbij', name: 'منبج', lat: 36.5281, lng: 37.9549 },
        ],
      },
      {
        id: 'sy-homs',
        name: 'محافظة حمص',
        cities: [
          { id: 'homs', name: 'حمص', lat: 34.7324, lng: 36.7137 },
          { id: 'palmyra', name: 'تدمر', lat: 34.5506, lng: 38.2840 },
        ],
      },
      {
        id: 'sy-hama',
        name: 'محافظة حماة',
        cities: [{ id: 'hama', name: 'حماة', lat: 35.1318, lng: 36.7578 }],
      },
      {
        id: 'sy-latakia',
        name: 'محافظة اللاذقية',
        cities: [{ id: 'latakia', name: 'اللاذقية', lat: 35.5317, lng: 35.7918 }],
      },
      {
        id: 'sy-daraa',
        name: 'محافظة درعا',
        cities: [{ id: 'daraa', name: 'درعا', lat: 32.6189, lng: 36.1021 }],
      },
      {
        id: 'sy-deir',
        name: 'محافظة دير الزور',
        cities: [{ id: 'deir-ezzor', name: 'دير الزور', lat: 35.3359, lng: 40.1408 }],
      },
      {
        id: 'sy-idlib',
        name: 'محافظة إدلب',
        cities: [{ id: 'idlib', name: 'إدلب', lat: 35.9306, lng: 36.6339 }],
      },
    ],
  },
  {
    id: 'jo',
    name: 'المملكة الأردنية الهاشمية',
    governorates: [
      {
        id: 'jo-amman',
        name: 'محافظة العاصمة',
        cities: [
          { id: 'amman', name: 'عمّان', lat: 31.9454, lng: 35.9284 },
          { id: 'sahab', name: 'سحاب', lat: 31.8703, lng: 36.0048 },
        ],
      },
      {
        id: 'jo-irbid',
        name: 'محافظة إربد',
        cities: [
          { id: 'irbid', name: 'إربد', lat: 32.5568, lng: 35.8469 },
          { id: 'ramtha', name: 'الرمثا', lat: 32.5592, lng: 36.0069 },
        ],
      },
      {
        id: 'jo-zarqa',
        name: 'محافظة الزرقاء',
        cities: [{ id: 'zarqa', name: 'الزرقاء', lat: 32.0728, lng: 36.0880 }],
      },
      {
        id: 'jo-aqaba',
        name: 'محافظة العقبة',
        cities: [{ id: 'aqaba', name: 'العقبة', lat: 29.5321, lng: 35.0063 }],
      },
      {
        id: 'jo-karak',
        name: 'محافظة الكرك',
        cities: [{ id: 'karak', name: 'الكرك', lat: 31.1853, lng: 35.7048 }],
      },
    ],
  },
  {
    id: 'ps',
    name: 'دولة فلسطين',
    governorates: [
      {
        id: 'ps-jerusalem',
        name: 'محافظة القدس',
        cities: [{ id: 'jerusalem', name: 'القدس الشريف', lat: 31.7683, lng: 35.2137 }],
      },
      {
        id: 'ps-gaza',
        name: 'محافظة غزة',
        cities: [
          { id: 'gaza', name: 'غزة', lat: 31.5017, lng: 34.4668 },
          { id: 'khanyunis', name: 'خان يونس', lat: 31.3462, lng: 34.3063 },
        ],
      },
      {
        id: 'ps-hebron',
        name: 'محافظة الخليل',
        cities: [{ id: 'hebron', name: 'الخليل', lat: 31.5326, lng: 35.0998 }],
      },
      {
        id: 'ps-nablus',
        name: 'محافظة نابلس',
        cities: [{ id: 'nablus', name: 'نابلس', lat: 32.2211, lng: 35.2544 }],
      },
      {
        id: 'ps-ramallah',
        name: 'محافظة رام الله والبيرة',
        cities: [{ id: 'ramallah', name: 'رام الله', lat: 31.9038, lng: 35.2034 }],
      },
    ],
  },
  {
    id: 'iq',
    name: 'جمهورية العراق',
    governorates: [
      {
        id: 'iq-baghdad',
        name: 'محافظة بغداد',
        cities: [{ id: 'baghdad', name: 'بغداد', lat: 33.3152, lng: 44.3661 }],
      },
      {
        id: 'iq-basra',
        name: 'محافظة البصرة',
        cities: [{ id: 'basra', name: 'البصرة', lat: 30.5085, lng: 47.7804 }],
      },
      {
        id: 'iq-ninawa',
        name: 'محافظة نينوى',
        cities: [{ id: 'mosul', name: 'الموصل', lat: 36.3489, lng: 43.1577 }],
      },
      {
        id: 'iq-erbil',
        name: 'محافظة أربيل',
        cities: [{ id: 'erbil', name: 'أربيل', lat: 36.1901, lng: 43.9930 }],
      },
      {
        id: 'iq-anbar',
        name: 'محافظة الأنبار',
        cities: [
          { id: 'ramadi', name: 'الرمادي', lat: 33.4258, lng: 43.2992 },
          { id: 'fallujah', name: 'الفلوجة', lat: 33.3491, lng: 43.7860 },
        ],
      },
      {
        id: 'iq-najaf',
        name: 'محافظة النجف',
        cities: [{ id: 'najaf', name: 'النجف', lat: 31.9959, lng: 44.3146 }],
      },
    ],
  },
  {
    id: 'ae',
    name: 'الإمارات العربية المتحدة',
    governorates: [
      {
        id: 'ae-abudhabi',
        name: 'إمارة أبو ظبي',
        cities: [
          { id: 'abudhabi', name: 'أبو ظبي', lat: 24.4539, lng: 54.3773 },
          { id: 'alain', name: 'العين', lat: 24.2075, lng: 55.7447 },
        ],
      },
      {
        id: 'ae-dubai',
        name: 'إمارة دبي',
        cities: [{ id: 'dubai', name: 'دبي', lat: 25.2048, lng: 55.2708 }],
      },
      {
        id: 'ae-sharjah',
        name: 'إمارة الشارقة',
        cities: [{ id: 'sharjah', name: 'الشارقة', lat: 25.3463, lng: 55.4209 }],
      },
      {
        id: 'ae-ajman',
        name: 'إمارة عجمان',
        cities: [{ id: 'ajman', name: 'عجمان', lat: 25.4052, lng: 55.5136 }],
      },
      {
        id: 'ae-rak',
        name: 'إمارة رأس الخيمة',
        cities: [{ id: 'rak', name: 'رأس الخيمة', lat: 25.7895, lng: 55.9432 }],
      },
    ],
  },
  {
    id: 'kw',
    name: 'دولة الكويت',
    governorates: [
      {
        id: 'kw-capital',
        name: 'محافظة العاصمة',
        cities: [{ id: 'kuwait-city', name: 'مدينة الكويت', lat: 29.3759, lng: 47.9774 }],
      },
      {
        id: 'kw-hawalli',
        name: 'محافظة حولي',
        cities: [{ id: 'salmiya', name: 'السالمية', lat: 29.3339, lng: 48.0761 }],
      },
      {
        id: 'kw-ahmadi',
        name: 'محافظة الأحمدي',
        cities: [{ id: 'ahmadi', name: 'الأحمدي', lat: 29.0769, lng: 48.0839 }],
      },
      {
        id: 'kw-jahra',
        name: 'محافظة الجهراء',
        cities: [{ id: 'jahra', name: 'الجهراء', lat: 29.3375, lng: 47.6581 }],
      },
    ],
  },
  {
    id: 'qa',
    name: 'دولة قطر',
    governorates: [
      {
        id: 'qa-doha',
        name: 'بلدية الدوحة',
        cities: [{ id: 'doha', name: 'الدوحة', lat: 25.2854, lng: 51.5310 }],
      },
      {
        id: 'qa-rayyan',
        name: 'بلدية الريان',
        cities: [{ id: 'rayyan', name: 'الريان', lat: 25.2919, lng: 51.4244 }],
      },
      {
        id: 'qa-wakrah',
        name: 'بلدية الوكرة',
        cities: [{ id: 'wakrah', name: 'الوكرة', lat: 25.1715, lng: 51.6034 }],
      },
    ],
  },
  {
    id: 'bh',
    name: 'مملكة البحرين',
    governorates: [
      {
        id: 'bh-capital',
        name: 'محافظة العاصمة',
        cities: [{ id: 'manama', name: 'المنامة', lat: 26.2285, lng: 50.5860 }],
      },
      {
        id: 'bh-muharraq',
        name: 'محافظة المحرق',
        cities: [{ id: 'muharraq', name: 'المحرق', lat: 26.2572, lng: 50.6119 }],
      },
      {
        id: 'bh-southern',
        name: 'المحافظة الجنوبية',
        cities: [{ id: 'riffa', name: 'الرفاع', lat: 26.1300, lng: 50.5550 }],
      },
    ],
  },
  {
    id: 'om',
    name: 'سلطنة عُمان',
    governorates: [
      {
        id: 'om-muscat',
        name: 'محافظة مسقط',
        cities: [
          { id: 'muscat', name: 'مسقط', lat: 23.5880, lng: 58.3829 },
          { id: 'seeb', name: 'السيب', lat: 23.6703, lng: 58.1891 },
        ],
      },
      {
        id: 'om-dhofar',
        name: 'محافظة ظفار',
        cities: [{ id: 'salalah', name: 'صلالة', lat: 17.0151, lng: 54.0924 }],
      },
      {
        id: 'om-batinah',
        name: 'محافظة شمال الباطنة',
        cities: [{ id: 'sohar', name: 'صحار', lat: 24.3461, lng: 56.7075 }],
      },
      {
        id: 'om-dakhiliyah',
        name: 'محافظة الداخلية',
        cities: [{ id: 'nizwa', name: 'نزوى', lat: 22.9333, lng: 57.5333 }],
      },
    ],
  },
  {
    id: 'ye',
    name: 'الجمهورية اليمنية',
    governorates: [
      {
        id: 'ye-sanaa',
        name: 'محافظة صنعاء',
        cities: [{ id: 'sanaa', name: 'صنعاء', lat: 15.3694, lng: 44.1910 }],
      },
      {
        id: 'ye-aden',
        name: 'محافظة عدن',
        cities: [{ id: 'aden', name: 'عدن', lat: 12.7855, lng: 45.0187 }],
      },
      {
        id: 'ye-taiz',
        name: 'محافظة تعز',
        cities: [{ id: 'taiz', name: 'تعز', lat: 13.5789, lng: 44.0219 }],
      },
      {
        id: 'ye-hadhramaut',
        name: 'محافظة حضرموت',
        cities: [
          { id: 'mukalla', name: 'المكلا', lat: 14.5425, lng: 49.1242 },
          { id: 'seiyun', name: 'سيئون', lat: 15.9432, lng: 48.7873 },
        ],
      },
    ],
  },
  {
    id: 'lb',
    name: 'الجمهورية اللبنانية',
    governorates: [
      {
        id: 'lb-beirut',
        name: 'محافظة بيروت',
        cities: [{ id: 'beirut', name: 'بيروت', lat: 33.8938, lng: 35.5018 }],
      },
      {
        id: 'lb-north',
        name: 'محافظة الشمال',
        cities: [{ id: 'tripoli-lb', name: 'طرابلس', lat: 34.4367, lng: 35.8497 }],
      },
      {
        id: 'lb-south',
        name: 'محافظة الجنوب',
        cities: [{ id: 'sidon', name: 'صيدا', lat: 33.5571, lng: 35.3729 }],
      },
    ],
  },
  {
    id: 'ma',
    name: 'المملكة المغربية',
    governorates: [
      {
        id: 'ma-rabat',
        name: 'جهة الرباط سلا القنيطرة',
        cities: [
          { id: 'rabat', name: 'الرباط', lat: 34.0209, lng: -6.8416 },
          { id: 'sale', name: 'سلا', lat: 34.0531, lng: -6.7985 },
        ],
      },
      {
        id: 'ma-casa',
        name: 'جهة الدار البيضاء سطات',
        cities: [{ id: 'casablanca', name: 'الدار البيضاء', lat: 33.5731, lng: -7.5898 }],
      },
      {
        id: 'ma-fes',
        name: 'جهة فاس مكناس',
        cities: [
          { id: 'fes', name: 'فاس', lat: 34.0181, lng: -5.0078 },
          { id: 'meknes', name: 'مكناس', lat: 33.8935, lng: -5.5473 },
        ],
      },
      {
        id: 'ma-marrakech',
        name: 'جهة مراكش آسفي',
        cities: [{ id: 'marrakech', name: 'مراكش', lat: 31.6295, lng: -7.9811 }],
      },
      {
        id: 'ma-tangier',
        name: 'جهة طنجة تطوان الحسيمة',
        cities: [{ id: 'tangier', name: 'طنجة', lat: 35.7595, lng: -5.8340 }],
      },
    ],
  },
  {
    id: 'dz',
    name: 'الجمهورية الجزائرية',
    governorates: [
      {
        id: 'dz-algiers',
        name: 'ولاية الجزائر',
        cities: [{ id: 'algiers', name: 'الجزائر', lat: 36.7538, lng: 3.0588 }],
      },
      {
        id: 'dz-oran',
        name: 'ولاية وهران',
        cities: [{ id: 'oran', name: 'وهران', lat: 35.6977, lng: -0.6308 }],
      },
      {
        id: 'dz-constantine',
        name: 'ولاية قسنطينة',
        cities: [{ id: 'constantine', name: 'قسنطينة', lat: 36.3650, lng: 6.6147 }],
      },
      {
        id: 'dz-annaba',
        name: 'ولاية عنابة',
        cities: [{ id: 'annaba', name: 'عنابة', lat: 36.9000, lng: 7.7667 }],
      },
    ],
  },
  {
    id: 'tn',
    name: 'الجمهورية التونسية',
    governorates: [
      {
        id: 'tn-tunis',
        name: 'ولاية تونس',
        cities: [{ id: 'tunis', name: 'تونس', lat: 36.8065, lng: 10.1815 }],
      },
      {
        id: 'tn-sfax',
        name: 'ولاية صفاقس',
        cities: [{ id: 'sfax', name: 'صفاقس', lat: 34.7406, lng: 10.7603 }],
      },
      {
        id: 'tn-sousse',
        name: 'ولاية سوسة',
        cities: [{ id: 'sousse', name: 'سوسة', lat: 35.8256, lng: 10.6369 }],
      },
      {
        id: 'tn-kairouan',
        name: 'ولاية القيروان',
        cities: [{ id: 'kairouan', name: 'القيروان', lat: 35.6781, lng: 10.0963 }],
      },
    ],
  },
  {
    id: 'ly',
    name: 'دولة ليبيا',
    governorates: [
      {
        id: 'ly-tripoli',
        name: 'شعبية طرابلس',
        cities: [{ id: 'tripoli', name: 'طرابلس', lat: 32.8872, lng: 13.1913 }],
      },
      {
        id: 'ly-benghazi',
        name: 'شعبية بنغازي',
        cities: [{ id: 'benghazi', name: 'بنغازي', lat: 32.1194, lng: 20.0868 }],
      },
      {
        id: 'ly-misrata',
        name: 'شعبية مصراتة',
        cities: [{ id: 'misrata', name: 'مصراتة', lat: 32.3754, lng: 15.0925 }],
      },
    ],
  },
  {
    id: 'sd',
    name: 'جمهورية السودان',
    governorates: [
      {
        id: 'sd-khartoum',
        name: 'ولاية الخرطوم',
        cities: [
          { id: 'khartoum', name: 'الخرطوم', lat: 15.5007, lng: 32.5599 },
          { id: 'omdurman', name: 'أم درمان', lat: 15.6445, lng: 32.4777 },
        ],
      },
      {
        id: 'sd-redsea',
        name: 'ولاية البحر الأحمر',
        cities: [{ id: 'portsudan', name: 'بورتسودان', lat: 19.6158, lng: 37.2164 }],
      },
      {
        id: 'sd-gezira',
        name: 'ولاية الجزيرة',
        cities: [{ id: 'wadmadani', name: 'ود مدني', lat: 14.4012, lng: 33.5199 }],
      },
    ],
  },
  {
    id: 'mr',
    name: 'الجمهورية الإسلامية الموريتانية',
    governorates: [
      {
        id: 'mr-nouakchott',
        name: 'ولاية نواكشوط',
        cities: [{ id: 'nouakchott', name: 'نواكشوط', lat: 18.0735, lng: -15.9582 }],
      },
      {
        id: 'mr-nouadhibou',
        name: 'ولاية داخلت نواذيبو',
        cities: [{ id: 'nouadhibou', name: 'نواذيبو', lat: 20.9319, lng: -17.0347 }],
      },
    ],
  },
  {
    id: 'so',
    name: 'جمهورية الصومال',
    governorates: [
      {
        id: 'so-banadir',
        name: 'إقليم بنادر',
        cities: [{ id: 'mogadishu', name: 'مقديشو', lat: 2.0469, lng: 45.3182 }],
      },
    ],
  },
  {
    id: 'dj',
    name: 'جمهورية جيبوتي',
    governorates: [
      {
        id: 'dj-djibouti',
        name: 'إقليم جيبوتي',
        cities: [{ id: 'djibouti', name: 'جيبوتي', lat: 11.8251, lng: 42.5903 }],
      },
    ],
  },
  {
    id: 'km',
    name: 'جمهورية القمر المتحدة',
    governorates: [
      {
        id: 'km-grande-comore',
        name: 'القمر الكبرى',
        cities: [{ id: 'moroni', name: 'موروني', lat: -11.7172, lng: 43.2473 }],
      },
    ],
  },
];
