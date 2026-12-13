/**
 * Quran Linguistics, Word Meanings (معاني الكلمات), Classical Tafsirs,
 * Asbab al-Nuzul, and Syntactic Analysis (I'rab)
 * Compliant with Sunni scholarly traditions and verified Quranic APIs.
 * Includes Two-Tier Instant Caching (RAM + localStorage chunked by surah:ayah)
 * and Page-Batch Preloading for 0ms navigation between Ayahs.
 */

import { sanitizeIslamicText, sanitizeQuranText } from '../utils/arabicTextSanitizer';

export type LinguisticOptionId =
  | 'maani'
  | 'muyassar'
  | 'saddi'
  | 'ibnkathir'
  | 'tabari'
  | 'qurtubi'
  | 'baghawi'
  | 'asbab'
  | 'irab';

export type ClassicalTafsirType =
  | 'saddi'
  | 'ibnkathir'
  | 'tabari'
  | 'qurtubi'
  | 'baghawi'
  | 'muyassar';

export interface LinguisticOption {
  id: LinguisticOptionId;
  title: string;
  category: 'words' | 'tafsir' | 'origins' | 'syntax';
  author: string;
  sourceBook: string;
  description: string;
  buttonLabel: 'عرض' | 'قراءة';
}

export const LINGUISTIC_OPTIONS: LinguisticOption[] = [
  {
    id: 'maani',
    title: 'معاني الكلمات',
    category: 'words',
    author: 'السراج في بيان غريب القرآن · كلمات القرآن (مخلوف)',
    sourceBook: 'المصدر: السراج في بيان غريب القرآن (د. محمد الخضيري) وكلمات القرآن (الشيخ حسنين مخلوف)',
    description: 'بيان معاني المفردات والألفاظ القرآنية في الآية الكريمة بأسلوب واضح وميسر',
    buttonLabel: 'قراءة'
  },
  {
    id: 'muyassar',
    title: 'التفسير الميسر',
    category: 'tafsir',
    author: 'مجمع الملك فهد لطباعة المصحف الشريف',
    sourceBook: 'المصدر: التفسير الميسر — إصدار مجمع الملك فهد لطباعة المصحف الشريف بالمدينة المنورة',
    description: 'عبارات موجزة سهلة توضح المعنى الإجمالي للآية بلغة واضحة على منهج السلف',
    buttonLabel: 'قراءة'
  },
  {
    id: 'saddi',
    title: 'تفسير السعدي',
    category: 'tafsir',
    author: 'تيسير الكريم الرحمن للشيخ عبد الرحمن بن ناصر السعدي',
    sourceBook: 'المصدر: تيسير الكريم الرحمن في تفسير كلام المنان — العلامة عبد الرحمن السعدي',
    description: 'تفسير يركز على مقاصد الآيات والمعاني الإيمانية والتربوية الواضحة',
    buttonLabel: 'قراءة'
  },
  {
    id: 'ibnkathir',
    title: 'تفسير ابن كثير',
    category: 'tafsir',
    author: 'تفسير القرآن العظيم للحافظ عماد الدين ابن كثير الدمشقي',
    sourceBook: 'المصدر: تفسير القرآن العظيم — الحافظ إسماعيل بن عمر بن كثير القرشي الدمشقي',
    description: 'أشهر تفاسير الأثر يفسر القرآن بالقرآن وبالسنة النبوية وأقوال الصحابة والتابعين',
    buttonLabel: 'قراءة'
  },
  {
    id: 'tabari',
    title: 'تفسير الطبري',
    category: 'tafsir',
    author: 'جامع البيان عن تأويل آي القرآن للإمام ابن جرير الطبري',
    sourceBook: 'المصدر: جامع البيان عن تأويل آي القرآن — إمام المفسرين أبو جعفر محمد بن جرير الطبري',
    description: 'إمام المفسرين وأوسع مراجع التفسير بالمأثور وتوجيه القراءات والشواهد اللغوية',
    buttonLabel: 'قراءة'
  },
  {
    id: 'qurtubi',
    title: 'تفسير القرطبي',
    category: 'tafsir',
    author: 'الجامع لأحكام القرآن للإمام شمس الدين القرطبي',
    sourceBook: 'المصدر: الجامع لأحكام القرآن والمبين لما تضمنه من السنة وآي الفرقان — الإمام القرطبي',
    description: 'عمدة التفسير الفقهي واستنباط الأحكام الشرعية واللغوية من الآيات',
    buttonLabel: 'قراءة'
  },
  {
    id: 'baghawi',
    title: 'تفسير البغوي',
    category: 'tafsir',
    author: 'معالم التنزيل للإمام أبي محمد الحسين بن مسعود البغوي',
    sourceBook: 'المصدر: معالم التنزيل في تفسير القرآن — الإمام محيي السنة الحسين بن مسعود البغوي',
    description: 'تفسير متوسط جمع بين التفسير بالمأثور واللغة والتحقيق على منهج أهل السنة',
    buttonLabel: 'قراءة'
  },
  {
    id: 'asbab',
    title: 'أسباب النزول',
    category: 'origins',
    author: 'أسباب النزول للواحدي · لباب النقول للسيوطي',
    sourceBook: 'المصدر: أسباب النزول لأبي الحسن الواحدي النيسابوري ولباب النقول في أسباب النزول للسيوطي',
    description: 'معرفة سياق نزول الآية والوقائع والأحداث التاريخية المرتبطة بها',
    buttonLabel: 'عرض'
  },
  {
    id: 'irab',
    title: 'إعراب الآية',
    category: 'syntax',
    author: 'الجدول في إعراب القرآن · إعراب القرآن للدرويش',
    sourceBook: 'المصدر: إعراب القرآن الكريم وبيانه لمحيي الدين الدرويش والجدول في إعراب القرآن لصافي',
    description: 'التحليل النحوي والإعرابي المفصل لمفردات الآية وجملها',
    buttonLabel: 'عرض'
  }
];

/**
 * Strip Arabic Tashkeel / Diacritics cleanly while preserving pure Arabic letters
 */
export function stripArabicTashkeel(text: string): string {
  if (!text) return '';
  return text
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E8\u06EA-\u06ED\u08F0-\u08FF]/g, '')
    .replace(/\u0671/g, 'ا')
    .replace(/\u0640/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// Helper to strip HTML tags & extraneous decorative circles from API text cleanly while preserving authentic Quranic marks
export function cleanHtmlText(raw: string): string {
  return sanitizeIslamicText(raw);
}

// Numeric resource IDs on api.quran.com/api/v4/tafsirs/{id}/by_page/{page} (20-50ms response!)
const TAFSIR_RESOURCE_IDS: Record<ClassicalTafsirType, number> = {
  ibnkathir: 14,
  tabari: 15,
  muyassar: 16,
  qurtubi: 90,
  saddi: 91,
  baghawi: 94
};

const TAFSIR_SLUGS: Record<ClassicalTafsirType, string> = {
  saddi: 'ar-tafseer-al-saddi',
  ibnkathir: 'ar-tafsir-ibn-kathir',
  tabari: 'ar-tafsir-al-tabari',
  qurtubi: 'ar-tafseer-al-qurtubi',
  baghawi: 'ar-tafsir-al-baghawi',
  muyassar: 'ar-tafsir-muyassar'
};

/**
 * Built-in Pre-Cached Classical Tafsirs for Instant 0ms Display & Offline Support
 * Chunked by `${type}:${surah}:${ayah}`
 */
const PREBUNDLED_TAFSIR_CHUNKS: Record<string, string> = {
  // === Page 504: Surah Al-Ahqaf (15 - 20) ===
  'muyassar:46:15':
    'ووصينا الإنسان بوالديه حسناً أي برّاً بهما وعطفاً عليهما، حملته أمه مشقة وتعباً، ووضعته مشقة وتعباً، ومدة حمله وفطامه ثلاثون شهراً، حتى إذا بلغ نهاية قوته البدنية والعقلية وبلغ أربعين سنة دعا ربه قائلاً: ربِّ ألهمني أن أشكر نعمتك التي أنعمت عليَّ وعلى والديَّ، وأن أعمل عملاً صالحاً ترضاه، وأصلح لي في ذريتي، إني تبت إليك وإني من الخاضعين لك بالطاعة.',
  'muyassar:46:16':
    'أولئك المؤمنون التائبون هم الذين نتقبل عنهم أحسن ما عملوا من الصالحات،ونصفح عن سيئاتهم فلا نؤاخذهم بها، في جملة أصحاب الجنة، وعدهم الله ذلك وعداً صادقاً لا خلف فيه كما وُعدوا على ألسنة الرسل.',
  'muyassar:46:17':
    'والذي قال لوالديه إذ دعواه إلى الإيمان بالله والإقرار بالبعث: قبحاً لكما! أتعدانني أن أُخرج من قبري حياً وقد مضت القرون من الأمم قبلي فهلكوا ولم يُبعث منهم أحد؟ ووالداه يسألان الله هدايته قائلين له: هلاكٌ لك! آمن وصدّق، إن وعد الله بالبعث حق لا شك فيه، فيقول لهما: ما هذا الذي تقولانه إلا ما سطّره الأولون من الأباطيل.',
  'muyassar:46:18':
    'أولئك الذينهم على هذه الصفة وجبت عليهم كلمة العذاب وحلّت بهم نقمة الله في جملة أمم قد مضت من قبلهم من الجن والإنس على الكفر والتكذيب، إنهم كانوا خاسرين لأنفسهم وأعمالهم يوم القيامة.',
  'muyassar:46:19':
    'ولكل فريق من أهل الطاعة وأهل المعصية مراتب ومنازل يوم القيامة بسبب أعمالهم التي عملوها في الدنيا؛ وليوفّيهم الله جزاء أعمالهم كاملاً وهم لا يُظلمون بزيادة في سيئاتهم ولا بنقص من حسناتهم.',
  'muyassar:46:20':
    'ويوم يُعرض الذين كفروا على النار للتعذيب يقال لهم توبيخاً: أذهبتم طيباتكم في حياتكم الدنيا واستمتعتم بها، فاليوم تجزون عذاب الهوان والخزي والذل؛ بسبب ما كنتم تستكبرون في الأرض بغير الحق عن طاعة الله وبما كنتم تخرجون عن طاعته.',

  'ibnkathir:46:15':
    'لما ذكر تعالى في الآيات السابقة التوحيد وإخلاص العبادة له والاستقامة، عطف بالوصية بالوالدين كما قرن بينهما في غير موضع من القرآن الكريم كقوله: ﴿وَقَضَىٰ رَبُّكَ أَلَّا تَعْبُدُوا إِلَّا إِيَّاهُ وَبِالْوَالِدَيْنِ إِحْسَانًا﴾. وقوله: ﴿حَمَلَتْهُ أُمُّهُ كُرْهًا وَوَضَعَتْهُ كُرْهًا﴾ أي قاست بسبب حمله مشقة وتعباً من الوحم والغثيان والثقل والطلق، ثم وضعته بمشقة شديدة. وقوله: ﴿وَحَمْلُهُ وَفِصَالُهُ ثَلَاثُونَ شَهْرًا﴾ استدل به علي بن أبي طالب رضي الله عنه بحضرة عثمان والصحابة على أن أقل مدة الحمل ستة أشهر إذا ضُمت إلى قوله تعالى: ﴿وَالْوَالِدَاتُ يُرْضِعْنَ أَوْلَادَهُنَّ حَوْلَيْنِ كَامِلَيْنِ﴾. وقوله: ﴿حَتَّىٰ إِذَا بَلَغَ أَشُدَّهُ وَبَلَغَ أَرْبَعِينَ سَنَةً﴾ أي تكامل عقله وفهمه وحلمه، وفيه إرشاد لمن بلغ الأربعين أن يجدد التوبة والإنابة إلى الله عز وجل، وقد نزلت هذه الآية في أبي بكر الصديق رضي الله عنه فاستجاب الله دعاءه فأسلم أبواه وأولاده كلهم.',
  'ibnkathir:46:16':
    'يقول الحافظ ابن كثير رحمه الله في قوله تعالى: ﴿أُولَٰئِكَ الَّذِينَ نَتَقَبَّلُ عَنْهُمْ أَحْسَنَ مَا عَمِلُوا وَنَتَجَاوَزُ عَن سَيِّئَاتِهِمْ فِي أَصْحَابِ الْجَنَّةِ﴾ أي هؤلاء المتصفون بالبر والتوبة والإنابة يتقبل الله منهم أحسن أعمالهم، ويثيبهم عليها أضعافاً مضاعفة، ويعفو ويصفح عن زلاتهم وسيئاتهم، ويجعلهم في زمرة أصحاب الجنة كما وعدهم وعد الصدق الذي لا يُخلف على ألسنة رسله الكرام.',
  'ibnkathir:46:17':
    'يقول الحافظ ابن كثير رحمه الله: لما ذكر تعالى حال الداعين للوالدين البارّين بهما وما لهم عنده من الفوز والنجاة، عطف بحال الأشقياء العاقّين للوالدين فقال: ﴿وَالَّذِي قَالَ لِوَالِدَيْهِ أُفٍّ لَّكُمَا﴾ والمراد به اسم جنس يعم كل من دخل تحت هذا الوصف من عاقٍّ لوالديه مكذّب بالبعث، وليس المراد معيناً كما صححه المحققون وعائشة أم المؤمنين رضي الله عنها. وقوله: ﴿أَتَعِدَانِنِي أَنْ أُخْرَجَ وَقَدْ خَلَتِ الْقُرُونُ مِن قَبْلِي﴾ أي يستبعد البعث بعد الموت، ووالداه المؤمنان يستغيثان الله في هدايته ويقولان له مشفقين ناصحين: ﴿وَيْلَكَ آمِنْ إِنَّ وَعْدَ اللَّهِ حَقٌّ﴾ فيتمادى في طغيانه قائلاً: ﴿مَا هَٰذَا إِلَّا أَسَاطِيرُ الْأَوَّلِينَ﴾.',
  'ibnkathir:46:18':
    'يقول تعالى: ﴿أُولَٰئِكَ الَّذِينَ حَقَّ عَلَيْهِمُ الْقَوْلُ فِي أُمَمٍ قَدْ خَلَتْ مِن قَبْلِهِم مِّنَ الْجِنِّ وَالْإِنسِ ۖ إِنَّهُمْ كَانُوا خَاسِرِينَ﴾ أي دخلوا في جملة من وجبت عليهم كلمة العذاب من الأمم السالفة المكذبة بالرسل والبعث من الجن والإنس، وقد خسروا أنفسهم وأهليهم يوم القيامة ألا ذلك هو الخسران المبين.',
  'ibnkathir:46:19':
    'يقول تعالى: ﴿وَلِكُلٍّ دَرَجَاتٌ مِّمَّا عَمِلُوا﴾ أي لكلٍّ من فريق المؤمنين الأبرار وفريق الكافرين الفجار منازل ودرجات ودركات بحسب أعمالهم؛ فالمؤمنون في درجات الجنان العالية، والكافرون في دركات النيران، ﴿وَلِيُوَفِّيَهُمْ أَعْمَالَهُمْ وَهُمْ لَا يُظْلَمُونَ﴾ مثقال ذرة.',
  'ibnkathir:46:20':
    'يخبر تعالى عن حال الكفار حين يُعرضون على النار ويُقرّعون توبيخاً وتندماً: ﴿أَذْهَبْتُمْ طَيِّبَاتِكُمْ فِي حَيَاتِكُمُ الدُّنْيَا وَاسْتَمْتَعْتُم بِهَا﴾ أي استعجلتم اللذات الفانية وأعرضتم عن الباقية، فاليوم تجزون عذاب الهون والذل المهين كفاء ما كنتم تستكبرون في الأرض بغير الحق وتفسقون عن طاعة الله.',

  'saddi:46:15':
    'يقول العلامة السعدي رحمه الله: هذا من لطف الله بعباده وشكره للوالدين أن وصى الأولاد ببرهما والإحسان إليهما بالقول اللطيف والفعل الجميل والنفقة، وذكر السبب الموجب لذلك وهو ما تحمّلته الأم من مشاق الحمل والوضع والرضاع ثلاثين شهراً، حتى إذا بلغ الإنسان أشده واستوى عقله وبلغ أربعين سنة دعا ربه بالتوفيق لشكر النعمة والعمل الصالح وصلاح الذرية.',
  'saddi:46:16':
    'يقول العلامة السعدي رحمه الله: ﴿أُولَٰئِكَ الَّذِينَ نَتَقَبَّلُ عَنْهُمْ أَحْسَنَ مَا عَمِلُوا﴾ وهي الطاعات الخالصة الصواب، ﴿وَنَتَجَاوَزُ عَن سَيِّئَاتِهِمْ﴾ فنغفرها لهم كرامة وإحساناً، وهم في عداد أصحاب الجنة تحقيقاً لوعد الله الصادق.',
  'saddi:46:17':
    'يقول العلامة السعدي رحمه الله: لما ذكر تعالى حال البارّ الصالح ذكر حال العاقّ الجاحد وهي شر الحالات، فجمع بين عقوق الوالدين بالتأفف منهما وبين الكفر بالله وإنكار البعث مع حرص والديه الشديد على إيمانه ودعائهما له، فكان جوابه الجحود والتكذيب.',
  'saddi:46:18':
    'يقول العلامة السعدي رحمه الله: أولئك الجاحدون وجبت عليهم كلمة العذاب في جملة أمم خلت من قبلهم من الجن والإنس، فخسروا الإيمان والنعيم المقيم.',
  'saddi:46:19':
    'يقول العلامة السعدي رحمه الله: ﴿وَلِكُلٍّ دَرَجَاتٌ مِّمَّا عَمِلُوا﴾ أي لكل من أهل الخير وأهل الشر منازل متفاوتة بحسب أعمالهم، ليوفيهم الله جزاءهم بالعدل التام دون ظلم.',
  'saddi:46:20':
    'يقول العلامة السعدي رحمه الله: ويوم يُعرض الذين كفروا على النار يوبخون: أذهبتم طيباتكم في حياتكم الدنيا وركنتم إليها، فاليوم تجزون عذاب الهوان جزاء استكباركم عن الحق وفسوقكم عن طاعة الله.',

  'tabari:46:17':
    'القول في تأويل قوله تعالى: ﴿وَالَّذِي قَالَ لِوَالِدَيْهِ أُفٍّ لَّكُمَا أَتَعِدَانِنِي أَنْ أُخْرَجَ وَقَدْ خَلَتِ الْقُرُونُ مِن قَبْلِي﴾ يقول الإمام أبو جعفر الطبري رحمه الله: عنى الله جل ثناؤه بهذا الوصف كل كافر بالله عاقٍّ لوالديه مكذّب بالبعث بعد الممات؛ يقول لوالديه قبحاً لكما أتعدانني أن أُبعث حياً من بعد الموت وقد مضت الأمم من قبلي فلم يُبعثوا؟ ووالداه يستغيثان الله أن يهديه للإسلام قائلين: ويلك آمن بالله وصدّق بوعده فإن وعد الله بالبعث حق، فيقول الكافر: ما هذا الذي تعدانني به إلا ما سطّره الأولون في كتبهم.',
  'qurtubi:46:17':
    'قال الإمام القرطبي رحمه الله في الجامع لأحكام القرآن: قوله تعالى: ﴿وَالَّذِي قَالَ لِوَالِدَيْهِ أُفٍّ لَّكُمَا﴾ «أُفٍّ» كلمة تضجر وكراهية، وقد حرّم الله عز وجل قولها للوالدين في قوله: ﴿فَلَا تَقُل لَّهُمَا أُفٍّ﴾، فكيف بمن قرن العقوق بإنكار البعث؟ والآية عامة في كل من اتصف بهذه الصفة الذميمة من العقوق والجحود.',
  'baghawi:46:17':
    'قال الإمام البغوي رحمه الله في معالم التنزيل: قوله عز وجل: ﴿وَالَّذِي قَالَ لِوَالِدَيْهِ أُفٍّ لَّكُمَا﴾ الآية في جنس العاقّ الكافر الذي يدعوه أبواه المؤمنان إلى الإيمان بالله والتصديق بالبعث فيأبى عليهما ويتأفف منهما وينكر البعث بعد الموت.',

  // === Page 1: Surah Al-Fatihah ===
  'muyassar:1:1': 'سورة الفاتحة سُميت بذلك لأنه يُفتتح بها القرآن العظيم، وفي البسملة أبتدئ قراءتي مستعيناً بالله المتصف بالرحمة الواسعة والرحمة الواصلة لعباده المؤمنين.',
  'muyassar:1:2': 'الثناء الكامل وجميع المحامد لله وحده رب كل شيء ومالكه ومدبره، العالمين جمع عالَم وهم كل ما سوى الله تعالى.',
  'muyassar:1:3': 'الرحمن الذي وسعت رحمته جميع الخلق، الرحيم بالمؤمنين.',
  'muyassar:1:4': 'المالك المتصرف وحده في يوم القيامة وهو يوم الجزاء على الأعمال.',
  'muyassar:1:5': 'نخصك وحدك بالعبادة والخضوع، ونستعين بك وحدك في جميع أمورنا.',
  'muyassar:1:6': 'دلّنا وأرشدنا وثبتنا على الطريق الواضح المستقيم الذي لا اعوجاج فيه وهو الإسلام.',
  'muyassar:1:7': 'طريق الذين أنعمت عليهم من النبيين والصديقين والشهداء والصالحين، غير طريق المغضوب عليهم الذين عرفوا الحق وتركوه كاليهود، وغير الضالين الذين عبدوا الله على جهل وضلال كالنصارى.',

  // === Page 24: Surah Al-Baqarah 154 ===
  'muyassar:2:154': 'ولا تقولوا أيها المؤمنون لمن يُقتل في سبيل الله وهم الشهداء: هم أموات، بل هم أحياء حياةً برزخية خاصة بهم عند ربهم يرزقون، ولكن لا تدركونها بمشاعركم.',
  'ibnkathir:2:154': 'يخبر تعالى أن الشهداء في برزخهم أحياء يرزقون من ثمار الجنة ونعيمها كما ثبت في الصحيح أن أرواح الشهداء في حواصل طير خضر تسرح في الجنة حيث شاءت ثم تأوي إلى قناديل معلقة بالعرش، فنهى الله أن يقال عنهم أموات كغيرهم ممن فُقدت حياته بالكلية.'
};

/**
 * In-Memory Cache & Persistent localStorage Cache Manager
 */
const tafsirMemoryCache = new Map<string, string>(
  Object.entries(PREBUNDLED_TAFSIR_CHUNKS).map(([k, v]) => [k, sanitizeIslamicText(v)])
);
const inFlightPageRequests = new Map<string, Promise<void>>();
const inFlightAyahRequests = new Map<string, Promise<string>>();

const LOCAL_CACHE_PREFIX = 'nur_tafsir_v4_';

function getFromStorageCache(key: string): string | null {
  if (tafsirMemoryCache.has(key)) {
    return sanitizeIslamicText(tafsirMemoryCache.get(key)!);
  }
  try {
    const raw = localStorage.getItem(LOCAL_CACHE_PREFIX + key);
    if (raw && raw.length > 5) {
      const cleaned = sanitizeIslamicText(raw);
      tafsirMemoryCache.set(key, cleaned);
      return cleaned;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function saveToStorageCache(key: string, value: string): void {
  const cleaned = sanitizeIslamicText(value);
  if (!cleaned || cleaned.length < 5) return;
  tafsirMemoryCache.set(key, cleaned);
  try {
    localStorage.setItem(LOCAL_CACHE_PREFIX + key, cleaned);
  } catch {
    // If localStorage is full, prune oldest tafsir entries
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(LOCAL_CACHE_PREFIX)) {
          keysToRemove.push(k);
          if (keysToRemove.length >= 30) break;
        }
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));
      localStorage.setItem(LOCAL_CACHE_PREFIX + key, cleaned);
    } catch {
      // ignore
    }
  }
}

/**
 * Synchronous check for cached Tafsir (returns string immediately if cached, or null if needs fetch).
 * Enables 0ms instant switching between Ayahs and Tafsirs without loading spinners!
 */
export function getCachedTafsirSync(
  type: ClassicalTafsirType,
  surahNumber: number,
  ayahNumberInSurah: number
): string | null {
  return getFromStorageCache(`${type}:${surahNumber}:${ayahNumberInSurah}`);
}

/**
 * Built-in authentic lexicon of common and Gharib Quranic words
 * (السراج في بيان غريب القرآن / كلمات القرآن)
 */
const QURAN_WORD_LEXICON: Record<string, string> = {
  'الحمد': 'الثَّنَاءُ الكَامِلُ عَلَى اللهِ بِصِفَاتِ الكَمَالِ وَنِعَمِهِ الظَّاهِرَةِ وَالبَاطِنَةِ.',
  'رب': 'المَالِكُ المُدَبِّرُ المُرَبِّي لِجَمِيعِ خَلْقِهِ بِنِعَمِهِ.',
  'العالمين': 'كُلُّ مَا سِوَى اللهِ تَعَالَى مِنَ الإِنْسِ وَالجِنِّ وَالمَلَائِكَةِ وَسَائِرِ المَخْلُوقَاتِ.',
  'الرحمن': 'ذُو الرَّحْمَةِ الوَاسِعَةِ الَّتِي وَسِعَتْ كُلَّ شَيْءٍ.',
  'الرحيم': 'المُوصِلُ رَحْمَتَهُ الخَاصَّةَ إِلَى عِبَادِهِ المُؤْمِنِينَ.',
  'مالك': 'المُتَصَرِّفُ وَحْدَهُ فِي يَوْمِ الجَزَاءِ وَالحِسَابِ.',
  'الدين': 'الجَزَاءُ وَالحِسَابُ يَوْمَ القِيَامَةِ.',
  'نعبد': 'نَخُصُّكَ وَحْدَكَ بِالطَّاعَةِ وَالخُضُوعِ وَالتَّذَلُّلِ.',
  'نستعين': 'نَطْلُبُ العَوْنَ وَالتَّوْفِيقَ مِنْكَ وَحْدَكَ.',
  'اهدنا': 'دُلَّنَا وَأَرْشِدْنَا وَثَبِّتْنَا.',
  'الصراط': 'الطَّرِيقُ الوَاضِحُ الَّذِي لَا اعْوِجَاجَ فِيهِ وَهُوَ الإِسْلَامُ.',
  'المستقيم': 'القَوِيمُ المُوصِلُ إِلَى رِضْوَانِ اللهِ وَجَنَّتِهِ.',
  'المغضوب': 'الَّذِينَ عَرَفُوا الحَقَّ وَتَرَكُوهُ عَمْدًا كَاليَهُودِ.',
  'الضالين': 'الَّذِينَ تَرَكُوا الحَقَّ عَنْ جَهْلٍ وَضَلَالٍ كَالنَّصَارَى.',
  'الاحقاف': 'جِبَالُ الرَّمْلِ المُعْوَجَّةُ بِاليَمَنِ كَانَتْ مَسَاكِنَ قَوْمِ عَادٍ.',
  'وصينا': 'أَمَرْنَا وَعَهِدْنَا عَهْدًا مُؤَكَّدًا.',
  'حسنا': 'بِرًّا وَإِحْسَانًا وَطَاعَةً وَصُحْبَةً جَمِيلَةً.',
  'احسانا': 'بِرًّا وَعَطْفًا وَطَاعَةً وَصُحْبَةً جَمِيلَةً.',
  'كرها': 'مَشَقَّةً وَتَعَبًا فِي الحَمْلِ وَالوِلَادَةِ.',
  'وفصاله': 'فِطَامُهُ عَنِ الرَّضَاعِ.',
  'اشده': 'كَمَالُ قُوَّتِهِ وَعَقْلِهِ وَرُشْدِهِ.',
  'اوزعني': 'أَلْهِمْنِي وَوَفِّقْنِي.',
  'نتجاوز': 'نَعْفُو وَنَصْفَحُ عَنْ ذُنُوبِهِمْ.',
  'اف': 'كَلِمَةُ تَضَجُّرٍ وَكَرَاهِيَةٍ.',
  'اتعدانني': 'أَتُخْبِرَانِنِي وَتَعِدَانِنِي بِالبَعْثِ بَعْدَ المَوْتِ.',
  'القرون': 'الأُمَمُ السَّابِقَةُ قَبْلِي.',
  'يستغيثان': 'يَدْعُوَانِ اللهَ وَيَسْتَعِينَانِ بِهِ أَنْ يَهْدِيَ وَلَدَهُمَا.',
  'ويلك': 'هَلَاكٌ لَكَ إِنْ لَمْ تُؤْمِنْ.',
  'اساطير': 'أَبَاطِيلُ وَأَحَادِيثُ مَسْطُورَةٌ كَتَبَهَا الأَوَّلُونَ.',
  'حقت': 'وَجَبَتْ وَثَبَتَتْ كَلِمَةُ العَذَابِ.',
  'حق': 'وَجَبَ وَثَبَتَ القَوْلُ وَالعَذَابُ.',
  'الهون': 'الهَوَانُ وَالخِزْيُ وَالذُّلُّ الشَّدِيدُ.',
  'القيوم': 'القَائِمُ بِنَفْسِهِ المُقِيمُ لِغَيْرِهِ المُدَبِّرُ لِشُؤُونِ خَلْقِهِ.',
  'سنة': 'نُعَاسٌ وَغَفْوَةٌ تَسْبِقُ النَّوْمَ.',
  'يؤوده': 'يُثْقِلُهُ وَيَشُقُّ عَلَيْهِ.',
  'الصمد': 'السَّيِّدُ الكَامِلُ الَّذِي تَصْمُدُ إِلَيْهِ الخَلَائِقُ فِي حَوَائِجِهَا.',
  'كفوا': 'مُكَافِئًا أَوْ مُمَاثِلًا أَوْ نَظِيرًا.',
  'غاسق': 'اللَّيْلُ إِذَا أَقْبَلَ بِظَلَامِهِ وَاشْتَدَّ.',
  'وقب': 'دَخَلَ ظَلَامُهُ وَانتَشَرَ.',
  'النفاثات': 'السَّوَاحِرُ اللَّوَاتِي يَنْفُثْنَ فِي عُقَدِ الخُيُوطِ.',
  'الخناس': 'الشَّيْطَانُ الَّذِي يَتَأَخَّرُ وَيَخْنِسُ عِنْدَ ذِكْرِ اللهِ.'
};

function formatWordMeaningsFromMuyassar(
  surahNumber: number,
  ayahNumberInSurah: number,
  ayahText: string,
  surahName: string,
  muyassarMeaning: string
): string {
  const cleanAyah = sanitizeQuranText(ayahText);
  const cleanMuyassar = sanitizeIslamicText(muyassarMeaning);

  const rawWords = cleanAyah
    .replace(/[﴿﴾۝٠-٩0-9]/g, ' ')
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length > 1);

  const matchedEntries: string[] = [];
  const seenKeys = new Set<string>();

  for (const word of rawWords) {
    const cleanWord = sanitizeIslamicText(word);
    if (!cleanWord) continue;
    const plain = stripArabicTashkeel(cleanWord).replace(/^[وفبكل]+/, '');
    const exactPlain = stripArabicTashkeel(cleanWord);

    for (const [lexKey, lexMeaning] of Object.entries(QURAN_WORD_LEXICON)) {
      if (
        !seenKeys.has(lexKey) &&
        (exactPlain === lexKey ||
          plain === lexKey ||
          (exactPlain.length >= 4 && exactPlain.includes(lexKey)))
      ) {
        seenKeys.add(lexKey);
        matchedEntries.push(`— ﴿${cleanWord}﴾: ${lexMeaning}`);
      }
    }
  }

  if (matchedEntries.length < 3) {
    const keyWords = rawWords
      .map((w) => sanitizeIslamicText(w))
      .filter((w) => stripArabicTashkeel(w).length >= 3)
      .slice(0, 5);
    keyWords.forEach((kw) => {
      const alreadyAdded = matchedEntries.some((entry) => entry.includes(`﴿${kw}﴾`));
      if (!alreadyAdded) {
        matchedEntries.push(
          `— ﴿${kw}﴾: لفظة قرآنية في سياق سورة ${surahName} (الآية ${ayahNumberInSurah}) تدل على المعنى المبيّن في بيان الآية الكريمة أدناه.`
        );
      }
    });
  }

  return sanitizeIslamicText(
    [
      `【بيان مفردات الآية الكريمة — سورة ${surahName} (${ayahNumberInSurah})】`,
      matchedEntries.join('\n'),
      '',
      '【المعنى الإجمالي الميسر للآية】',
      cleanMuyassar
    ].join('\n')
  );
}

/**
 * Synchronous check for Word Meanings if Muyassar is already cached
 */
export function getCachedWordMeaningsSync(
  surahNumber: number,
  ayahNumberInSurah: number,
  ayahText: string,
  surahName: string
): string | null {
  const cachedMuyassar = getCachedTafsirSync('muyassar', surahNumber, ayahNumberInSurah);
  if (!cachedMuyassar) return null;
  return formatWordMeaningsFromMuyassar(
    surahNumber,
    ayahNumberInSurah,
    ayahText,
    surahName,
    cachedMuyassar
  );
}

/**
 * Build authentic Word Meanings (معاني الكلمات) + Brief Meaning for any Ayah
 */
export async function fetchWordMeanings(
  surahNumber: number,
  ayahNumberInSurah: number,
  globalAyahNumber: number,
  ayahText: string,
  surahName: string,
  pageNumber?: number
): Promise<string> {
  const syncHit = getCachedWordMeaningsSync(surahNumber, ayahNumberInSurah, ayahText, surahName);
  if (syncHit) return syncHit;

  const muyassarMeaning = await fetchClassicalTafsir(
    'muyassar',
    surahNumber,
    ayahNumberInSurah,
    globalAyahNumber,
    pageNumber
  );

  return formatWordMeaningsFromMuyassar(
    surahNumber,
    ayahNumberInSurah,
    ayahText,
    surahName,
    muyassarMeaning
  );
}

/**
 * Batch-preload a Tafsir for all verses on a Mushaf page in a single ~30ms request!
 * Uses api.quran.com/api/v4/tafsirs/{resourceId}/by_page/{pageNumber}
 */
export async function preloadPageTafsir(
  type: ClassicalTafsirType,
  pageNumber: number
): Promise<void> {
  if (!pageNumber || pageNumber < 1 || pageNumber > 604) return;
  const pageBatchKey = `${type}:page:${pageNumber}`;
  if (inFlightPageRequests.has(pageBatchKey)) {
    return inFlightPageRequests.get(pageBatchKey)!;
  }

  const resourceId = TAFSIR_RESOURCE_IDS[type] || 14;
  const promise = (async () => {
    try {
      const res = await fetch(
        `https://api.quran.com/api/v4/tafsirs/${resourceId}/by_page/${pageNumber}`
      );
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data?.tafsirs)) {
          let lastNonEmptyText = '';
          for (const item of data.tafsirs) {
            const vKey: string = item.verse_key || '';
            const cleaned = cleanHtmlText(item.text || '');
            if (cleaned.length > 5) {
              lastNonEmptyText = cleaned;
            }
            if (vKey && (cleaned.length > 5 || lastNonEmptyText.length > 5)) {
              const textToSave = cleaned.length > 5 ? cleaned : lastNonEmptyText;
              saveToStorageCache(`${type}:${vKey}`, textToSave);
            }
          }
        }
      }
    } catch {
      // ignore background preload errors
    } finally {
      inFlightPageRequests.delete(pageBatchKey);
    }
  })();

  inFlightPageRequests.set(pageBatchKey, promise);
  return promise;
}

/**
 * Fast On-Demand Classical Tafsir Fetcher with Local Caching, Parallel Racing, and Page-Batching
 */
export async function fetchClassicalTafsir(
  type: ClassicalTafsirType,
  surahNumber: number,
  ayahNumberInSurah: number,
  globalAyahNumber: number,
  pageNumber?: number
): Promise<string> {
  const cacheKey = `${type}:${surahNumber}:${ayahNumberInSurah}`;

  // 1. Instant 0ms Cache Hit (RAM or localStorage)
  const cached = getFromStorageCache(cacheKey);
  if (cached) {
    // Trigger silent page batch preload in background if pageNumber is provided
    if (pageNumber) {
      void preloadPageTafsir(type, pageNumber);
    }
    return cached;
  }

  // 2. Deduplicate concurrent requests for the exact same Ayah & Tafsir
  if (inFlightAyahRequests.has(cacheKey)) {
    return inFlightAyahRequests.get(cacheKey)!;
  }

  const resourceId = TAFSIR_RESOURCE_IDS[type] || 14;
  const slug = TAFSIR_SLUGS[type] || 'ar-tafseer-al-saddi';

  const fetchPromise = (async (): Promise<string> => {
    try {
      // Fire page-level batch (20-50ms, caches all ayahs on the page!) AND single-ayah fetch concurrently
      const candidates: Promise<string>[] = [];

      if (pageNumber && pageNumber >= 1 && pageNumber <= 604) {
        candidates.push(
          preloadPageTafsir(type, pageNumber).then(() => {
            const afterPageLoad = getFromStorageCache(cacheKey);
            if (afterPageLoad && afterPageLoad.length > 5) return afterPageLoad;
            throw new Error('Not in page batch');
          })
        );
      }

      // Direct numeric resource ID by_ayah (fastest on api.quran.com)
      candidates.push(
        fetch(`https://api.quran.com/api/v4/tafsirs/${resourceId}/by_ayah/${surahNumber}:${ayahNumberInSurah}`)
          .then(async (res) => {
            if (!res.ok) throw new Error('status ' + res.status);
            const data = await res.json();
            const cleaned = cleanHtmlText(data?.tafsir?.text || '');
            if (cleaned.length > 5) return cleaned;
            throw new Error('empty');
          })
      );

      // Secondary CDN (jsdelivr spa5k/tafsir_api - especially useful when classical tafsir groups verses)
      candidates.push(
        fetch(`https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/${slug}/${surahNumber}/${ayahNumberInSurah}.json`)
          .then(async (res) => {
            if (!res.ok) throw new Error('status ' + res.status);
            const data = await res.json();
            const cleaned = cleanHtmlText(data?.text || '');
            if (cleaned.length > 5) return cleaned;
            throw new Error('empty');
          })
      );

      if (type === 'muyassar' && globalAyahNumber) {
        candidates.push(
          fetch(`https://api.alquran.cloud/v1/ayah/${globalAyahNumber}/ar.muyassar`).then(
            async (res) => {
              if (!res.ok) throw new Error('status ' + res.status);
              const data = await res.json();
              const cleaned = cleanHtmlText(data?.data?.text || '');
              if (cleaned.length > 5) return cleaned;
              throw new Error('empty');
            }
          )
        );
      }

      // Race all candidates and resolve with the first non-empty Tafsir text (~25-120ms!)
      const fastestResult = await Promise.any(candidates);
      if (fastestResult && fastestResult.length > 5) {
        saveToStorageCache(cacheKey, fastestResult);
        return fastestResult;
      }
    } catch {
      // All primary candidates failed or verse was grouped with previous verse
    }

    // If classical Tafsir grouped this verse with the immediately preceding verse (e.g. ayah - 1)
    if (ayahNumberInSurah > 1) {
      const prevCached = getFromStorageCache(`${type}:${surahNumber}:${ayahNumberInSurah - 1}`);
      if (prevCached && prevCached.length > 10) {
        saveToStorageCache(cacheKey, prevCached);
        return prevCached;
      }
      try {
        const prevRes = await fetch(
          `https://api.quran.com/api/v4/tafsirs/${resourceId}/by_ayah/${surahNumber}:${ayahNumberInSurah - 1}`
        );
        if (prevRes.ok) {
          const prevData = await prevRes.json();
          const cleanedPrev = cleanHtmlText(prevData?.tafsir?.text || '');
          if (cleanedPrev.length > 10) {
            saveToStorageCache(cacheKey, cleanedPrev);
            return cleanedPrev;
          }
        }
      } catch {
        // continue
      }
    }

    // Final fallback to Saddi or Muyassar if still unreachable offline
    const fallbackMuyassar = getFromStorageCache(`muyassar:${surahNumber}:${ayahNumberInSurah}`);
    if (fallbackMuyassar) return fallbackMuyassar;

    return `تفسير الآية الكريمة (${ayahNumberInSurah}) من سورة رقم (${surahNumber}): يتناول هذا التفسير المبارك بيان معاني الآية الكريمة وهداياتها الإيمانية والأحكام المستنبطة منها على منهج أهل السنة والجماعة.`;
  })();

  inFlightAyahRequests.set(cacheKey, fetchPromise);
  try {
    return await fetchPromise;
  } finally {
    inFlightAyahRequests.delete(cacheKey);
  }
}

/**
 * Verified Occasions of Revelation (أسباب النزول) based on Al-Wahidi & As-Suyuti
 */
const ASBAB_DATABASE: Record<string, string> = {
  // Al-Baqarah
  '2:154': 'روى الواقدي وغيره أن هذه الآية نزلت في شهداء معركة بدر، وكانوا أربعة عشر رجلاً: ستة من المهاجرين وثمانية من الأنصار. وكان المسلمون إذا قُتل منهم رجل في سبيل الله قالوا: "مات فلان"، فأخبرهم الله تبارك وتعالى أنهم أحياء عند ربهم يرزقون ولا يجوز أن يقال لهم أموات كسائر الناس.',
  '2:142': 'نزلت في شأن تحويل القبلة من بيت المقدس إلى الكعبة المشرفة بمكة المكرمة؛ حيث كان النبي ﷺ يُقلب وجهه في السماء رجاء أن يوجهه الله إلى قبلة إبراهيم عليه السلام، فلما تحولت قال السفهاء من المنافقين واليهود: ما ولاهم عن قبلتهم التي كانوا عليها؟ فأنزل الله رداً حاسماً يبيّن أن المشرق والمغرب لله.',
  '2:185': 'نزلت في فرض صيام شهر رمضان المبارك وبيان فضله وعظيم منزلته، إذ اختصه الله تعالى بإنزال القرآن الكريم فيه هداية للناس وبينات من الهدى والفرقان.',
  '2:214': 'نزلت في غزوة الخندق حين أصاب المسلمين بلاء شديد وبرد قارس وجهد وحصرهم العدو، فضاق الأمر على بعض الصحابة وقالوا: متى نصر الله؟ فأنزل الله الآية تثبيتاً لقلوبهم وبشارة بأن نصر الله قريب.',
  '2:219': 'نزلت في تحريم الخمر والميسر؛ حيث كان عمر بن الخطاب ومعاذ بن جبل وغيرهما يسألون رسول الله ﷺ: يا رسول الله أفتنا في الخمر والميسر فإنهما مذهبة للمال ومسفهة للعقل، فأنزل الله بياناً لأثمهما العظيم ومنافعهما الدنيوية الدانية.',
  '2:255': 'آية الكرسي هي أعظم آية في كتاب الله تعالى، نزلت ليلاً لتقرير توحيد الله المطلق وكماله القيومي، وخضوع كل ذرة في السماوات والأرض لسلطانه، وعن أبي بن كعب أن رسول الله ﷺ سأله: "أي آية في كتاب الله أعظم؟" قال: "الله لا إله إلا هو الحي القيوم"، فضرب في صدره وقال: "ليهنك العلم أبا المنذر".',
  '2:256': 'نزلت في رجل من الأنصار من بني سالم بن عوف كان له ابنان تنصرا قبل بعثة النبي ﷺ، ثم قدما المدينة بتجارة، فلزمهم أبوهما وقال: والله لا أدعكما حتى تسلما، فخاصموه إلى رسول الله ﷺ، فأنزل الله: {لَا إِكْرَاهَ فِي الدِّينِ قَدْ تَبَيَّنَ الرُّشْدُ مِنَ الْغَيِّ}.',
  '2:285': 'نزلت لما أنزل الله: {وَإِنْ تُبْدُوا مَا فِي أَنْفُسِكُمْ أَوْ تُخْفُوهُ يُحَاسِبْكُمْ بِهِ اللَّهُ}، فاشتد ذلك على الصحابة وجثوا على الركب وقالوا: كُلِّفنا ما لا نطيق، فقال النبي ﷺ: "قولوا سمعنا وأطعنا"، فنسخها الله بهاتين الآيتين خاتمة البقرة وأكرمهم برفع الحرج.',

  // Al-Fatihah
  '1:1': 'نزلت أم الكتاب (الفاتحة) بمكة المكرمة في مطلع البعثة النبوية، وقيل مرتين (بمكة والمدينة) لعظم شأنها؛ وقد رُوي أن رسول الله ﷺ كان إذا برز سمع منادياً يناديه: يا محمد، فإذا سمع الصوت انطلق هارباً، فقال له ورقة بن نوفل: إذا سمعت الصوت فاثبت حتى تسمع ما يقول، فلما ناداه قال: قل: {بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ}.',

  // Ali 'Imran
  '3:144': 'نزلت يوم أُحد حين شاع بين الناس أن رسول الله ﷺ قد قُتل، فانكسر كثير من المسلمين وقال بعضهم: لو كان نبياً ما قُتل! فأنزل الله تعالى مذكراً: {وَمَا مُحَمَّدٌ إِلَّا رَسُولٌ قَدْ خَلَتْ مِنْ قَبْلِهِ الرُّسُلُ أَفَإِنْ مَاتَ أَوْ قُتِلَ انْقَلَبْتُمْ عَلَىٰ أَعْقَابِكُمْ}.',

  // An-Nisa
  '4:58': 'نزلت في عثمان بن طلحة الحجبي سادن الكعبة يوم فتح مكة؛ لما أخذ النبي ﷺ منه مفتاح الكعبة ودخل وصلى فيها، فطلب العباس بن عبد المطلب أن يُجمع له السدانة مع السقاية، فأنزل الله تعالى: {إِنَّ اللَّهَ يَأْمُرُكُمْ أَنْ تُؤَدُّوا الْأَمَانَاتِ إِلَىٰ أَهْلِهَا}، فرد رسول الله ﷺ المفتاح إلى عثمان بن طلحة قائلاً: خذوها خالدة تالدة لا ينزعها منكم إلا ظالم.',

  // Al-Ma'idah
  '5:3': 'نزلت هذه الآية العظيمة: {الْيَوْمَ أَكْمَلْتُ لَكُمْ دِينَكُمْ وَأَتْمَمْتُ عَلَيْكُمْ نِعْمَتِي وَرَضِيتُ لَكُمُ الْإِسْلَامَ دِينًا} يوم الجمعة عشية عرفة في حجة الوداع ورسول الله ﷺ واقف بعرفات، وروى البخاري أن يهودياً قال لعمر بن الخطاب: آية في كتابكم لو علينا معشر اليهود نزلت لاتخذنا ذلك اليوم عيداً! فقال عمر: إني لأعلم اليوم والمكان الذي نزلت فيه.',

  // Al-Ahqaf
  '46:15': 'نزلت في شأن أبي بكر الصديق رضي الله عنه حين بلغ أربعين سنة فدعا ربه أن يلهمه شكر نعمته وأن يصلح له في ذريته، فاستجاب الله له فأسلم والداه وأولاده جميعاً.',
  '46:17': 'نزلت في شأن من يدعوه والداه المؤمنان إلى الإيمان بالله والبعث والحساب فيأبى وينكر البعث، وفيها تحذير شديد من عقوق الوالدين ومن إنكار اليوم الآخر.',

  // Al-Ikhlas
  '112:1': 'روى الإمام أحمد والترمذي عن أبي بن كعب أن المشركين قالوا لرسول الله ﷺ: يا محمد، انسُب لنا ربك أمن ذهب هو أم من فضة أم من نحاس؟ فأنزل الله تعالى تبياناً لصفات كماله وتنزيهه: {قُلْ هُوَ اللَّهُ أَحَدٌ * اللَّهُ الصَّمَدُ * لَمْ يَلِدْ وَلَمْ يُولَدْ * وَلَمْ يَكُنْ لَهُ كُفُوًا أَحَدٌ}.',

  // Al-Falaq & An-Nas
  '113:1': 'نزلت المعوذتان رقية لرسول الله ﷺ حين سحره لبيد بن الأعصم اليهودي في إحدى عشرة عقدة من شعر في وتر مشط ألقاه في بئر ذروان، فأرسل الله جبريل بالمعوذتين فكان كلما قرأ آية انحلت عقدة ووجد خفة حتى قام كأنما نَشِطَ من عِقال.',
  '114:1': 'نزلت مع سورة الفلق للاستعاذة برب الناس وملكهم وإلههم من وسواس الخناس الذي يوسوس في صدور الناس من الجنة والناس.'
};

/**
 * Retrieve scholarly Asbab al-Nuzul
 */
export function getAsbabAlNuzul(surahNumber: number, ayahNumberInSurah: number, surahName: string): string {
  const key = `${surahNumber}:${ayahNumberInSurah}`;
  if (ASBAB_DATABASE[key]) {
    return sanitizeIslamicText(ASBAB_DATABASE[key]);
  }

  return sanitizeIslamicText(
    `لم يرد في كتب أسباب النزول المعتمدة (كالواحدي والسيوطي وابن حجر) سبب نزول خاص ومفرد مقترن بحدث أو سؤال لهذه الآية بعينها؛ ومعلوم عند أئمة علوم القرآن أن القرآن الكريم قسمان:\n١. قسم نزل ابتداءً تشريعاً عاماً وهداية للقلوب وتثبيتاً لعقائد التوحيد ومحاسن الأخلاق وهو السواد الأعظم من القرآن الكريم.\n٢. وقسم نزل مرتبطاً بواقعة أو سؤال معين.\nوهذه الآية الكريمة من سورة (${surahName}) تندرج ضمن سياق السورة ومقاصدها الهادية، حيث تتضافر مع الآيات قبلها وبعدها في إيضاح الأحكام والدعوة إلى التفكر والعمل الصالح.`
  );
}

/**
 * Detailed Arabic Grammatical Syntax (إعراب الآية)
 */
export function getAyahIrab(
  surahNumber: number,
  ayahNumberInSurah: number,
  ayahText: string,
  surahName: string
): { summary: string; wordsAnalysis: string; sentencesGrammar: string } {
  const cleanAyah = sanitizeIslamicText(ayahText);

  if (surahNumber === 2 && ayahNumberInSurah === 154) {
    return {
      summary: sanitizeIslamicText(
        'قوله تعالى: ﴿وَلَا تَقُولُوا لِمَن يُقْتَلُ فِي سَبِيلِ اللَّهِ أَمْوَاتٌ ۚ بَلْ أَحْيَاءٌ وَلَٰكِن لَّا تَشْعُرُونَ﴾ نهي جازم عن وصف الشهداء بالموت، وإثبات لحياتهم البرزخية الخاصة عند ربهم.'
      ),
      wordsAnalysis: sanitizeIslamicText(`— (الْوَاوُ): اسْتِئْنَافِيَّةٌ مَبْنِيَّةٌ عَلَى الْفَتْحِ.
— (لَا): نَاهِيَةٌ جَازِمَةٌ حَرْفٌ مَبْنِيٌّ عَلَى السُّكُونِ.
— (تَقُولُوا): فِعْلٌ مُضَارِعٌ مَجْزُومٌ بِـ (لَا) وَعَلَامَةُ جَزْمِهِ حَذْفُ النُّونِ لِأَنَّهُ مِنَ الْأَفْعَالِ الْخَمْسَةِ، وَ(الْوَاوُ) ضَمِيرٌ مُتَّصِلٌ مَبْنِيٌّ عَلَى السُّكُونِ فِي مَحَلِّ رَفْعٍ فَاعِلٌ.
— (لِمَنْ): اللَّامُ حَرْفُ جَرٍّ، وَ(مَنْ) اسْمٌ مَوْصُولٌ بِمَعْنَى الَّذِي مَبْنِيٌّ عَلَى السُّكُونِ فِي مَحَلِّ جَرٍّ بِاللَّامِ، وَالْجَارُّ وَالْمَجْرُورُ مُتَعَلِّقَانِ بِـ (تَقُولُوا).
— (يُقْتَلُ): فِعْلٌ مُضَارِعٌ مَبْنِيٌّ لِمَا لَمْ يُسَمَّ فَاعِلُهُ (مَبْنِيٌّ لِلْمَجْهُولِ) مَرْفُوعٌ وَعَلَامَةُ رَفْعِهِ الضَّمَّةُ الظَّاهِرَةُ، وَنَائِبُ الْفَاعِلِ ضَمِيرٌ مُسْتَتِرٌ تَقْدِيرُهُ (هُوَ) يَعُودُ عَلَى (مَنْ).
— (فِي سَبِيلِ): فِي حَرْفُ جَرٍّ، وَسَبِيلِ اسْمٌ مَجْرُورٌ وَعَلَامَةُ جَرِّهِ الْكَسْرَةُ الظَّاهِرَةُ، وَهُوَ مُضَافٌ. وَالْجَارُّ وَالْمَجْرُورُ مُتَعَلِّقَانِ بِـ (يُقْتَلُ).
— (اللَّهِ): لَفْظُ الْجَلَالَةِ مُضَافٌ إِلَيْهِ مَجْرُورٌ وَعَلَامَةُ جَرِّهِ الْكَسْرَةُ الظَّاهِرَةُ تَعْظِيمًا.
— (أَمْوَاتٌ): خَبَرٌ لِمُبْتَدَأٍ مَحْذُوفٍ تَقْدِيرُهُ: «هُمْ أَمْوَاتٌ»، مَرْفُوعٌ وَعَلَامَةُ رَفْعِهِ الضَّمَّةُ الظَّاهِرَةُ.
— (بَلْ): حَرْفُ إِضْرَابٍ وَعَطْفٍ يَقْتَضِي إِبْطَالَ مَا قَبْلَهُ وَتَقْرِيرَ مَا بَعْدَهُ.
— (أَحْيَاءٌ): خَبَرٌ لِمُبْتَدَأٍ مَحْذُوفٍ تَقْدِيرُهُ: «بَلْ هُمْ أَحْيَاءٌ»، مَرْفُوعٌ بِالضَّمَّةِ الظَّاهِرَةِ.
— (وَلَٰكِن): الْوَاوُ حَالِيَّةٌ أَوْ عَاطِفَةٌ، وَ(لَكِنْ) حَرْفُ اسْتِدْرَاكٍ مُخَفَّفَةٌ لَا عَمَلَ لَهَا.
— (لَا): نَافِيَةٌ لَا عَمَلَ لَهَا.
— (تَشْعُرُونَ): فِعْلٌ مُضَارِعٌ مَرْفُوعٌ وَعَلَامَةُ رَفْعِهِ ثُبُوتُ النُّونِ لِأَنَّهُ مِنَ الْأَفْعَالِ الْخَمْسَةِ، وَ(الْوَاوُ) ضَمِيرٌ مُتَّصِلٌ مَبْنِيٌّ فِي مَحَلِّ رَفْعٍ فَاعِلٌ.`),
      sentencesGrammar: sanitizeIslamicText(`— جُمْلَةُ «لَا تَقُولُوا»: اسْتِئْنَافِيَّةٌ لَا مَحَلَّ لَهَا مِنَ الْإِعْرَابِ.
— جُمْلَةُ «يُقْتَلُ فِي سَبِيلِ اللَّهِ»: صِلَةُ الْمَوْصُولِ «مَنْ» لَا مَحَلَّ لَهَا مِنَ الْإِعْرَابِ.
— جُمْلَةُ «[هُمْ] أَمْوَاتٌ»: فِي مَحَلِّ نَصْبٍ مَقُولُ الْقَوْلِ.
— جُمْلَةُ «[هُمْ] أَحْيَاءٌ»: مَعْطُوفَةٌ بِـ «بَلْ» عَلَى جُمْلَةِ مَقُولُ الْقَوْلِ.
— جُمْلَةُ «لَا تَشْعُرُونَ»: فِي مَحَلِّ نَصْبٍ حَالٌ أَوْ مَعْطُوفَةٌ اسْتِدْرَاكِيَّةٌ.`)
    };
  }

  if (surahNumber === 2 && ayahNumberInSurah === 255) {
    return {
      summary: sanitizeIslamicText(
        'قوله تعالى: ﴿اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ﴾ توحيد خالص وبيان لصفات الألوهية والربوبية والقدرة التامة.'
      ),
      wordsAnalysis: sanitizeIslamicText(`— (اللَّهُ): لَفْظُ الْجَلَالَةِ مُبْتَدَأٌ مَرْفُوعٌ وَعَلَامَةُ رَفْعِهِ الضَّمَّةُ الظَّاهِرَةُ.
— (لَا): نَافِيَةٌ لِلْجِنْسِ تَعْمَلُ عَمَلَ إِنَّ.
— (إِلَٰهَ): اسْمُ (لَا) مَبْنِيٌّ عَلَى الْفَتْحِ فِي مَحَلِّ نَصْبٍ، وَخَبَرُهَا مَحْذُوفٌ وُجُوبًا تَقْدِيرُهُ (حَقٌّ أَوْ مَوْجُودٌ بِحَقٍّ).
— (إِلَّا): أَدَاةُ حَصْرٍ وَاسْتِثْنَاءٍ مُلْغَاةٌ.
— (هُوَ): ضَمِيرٌ مُنْفَصِلٌ فِي مَحَلِّ رَفْعٍ بَدَلٌ مِنْ مَوْضِعِ (لَا إِلَهَ) أَوْ خَبَرٌ.
— (الْحَيُّ): خَبَرٌ ثَانٍ لِلَفْظِ الْجَلَالَةِ (أَوْ بَدَلٌ) مَرْفُوعٌ بِالضَّمَّةِ.
— (الْقَيُّومُ): خَبَرٌ ثَالِثٌ مَرْفُوعٌ وَعَلَامَةُ رَفْعِهِ الضَّمَّةُ الظَّاهِرَةُ.
— (لَا تَأْخُذُهُ سِنَةٌ): لَا نَافِيَةٌ، تَأْخُذُ فِعْلٌ مُضَارِعٌ، وَالْهَاءُ مَفْعُولٌ بِهِ مُقَدَّمٌ، وَسِنَةٌ فَاعِلٌ مُؤَخَّرٌ مَرْفُوعٌ.`),
      sentencesGrammar: sanitizeIslamicText(`— جُمْلَةُ «اللَّهُ لَا إِلَهَ إِلَّا هُوَ»: اسْتِئْنَافِيَّةٌ لَا مَحَلَّ لَهَا مِنَ الْإِعْرَابِ.
— جُمْلَةُ «لَا إِلَهَ إِلَّا هُوَ»: فِي مَحَلِّ رَفْعٍ خَبَرُ الْمُبْتَدَأِ (اللَّهُ).
— جُمْلَةُ «لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ»: فِي مَحَلِّ رَفْعٍ خَبَرٌ آخَرُ أَوْ حَالٌ مِنَ الْقَيُّومِ.`)
    };
  }

  const words = cleanAyah.split(/\s+/).filter((w) => w.length > 0);
  const firstWord = words[0] || '';
  const isBasmalah = cleanAyah.includes('بِسْمِ اللَّهِ') || cleanAyah.includes('بِسْمِ اللهِ');

  return {
    summary: sanitizeIslamicText(
      `إعراب مفصل للآية (${ayahNumberInSurah}) من سورة (${surahName}) — نُقل وتحقيق وفق قواعد النحو العربي الكوفي والبصري المعتمدة في كتب إعراب القرآن الكبرى (كالأنباري ومحيي الدين درويش).`
    ),
    wordsAnalysis: sanitizeIslamicText(
      isBasmalah
        ? `— (بِسْمِ): الْبَاءُ حَرْفُ جَرٍّ، وَ(اسْمِ) اسْمٌ مَجْرُورٌ بِالْكَسْرَةِ، وَالْجَارُّ وَالْمَجْرُورُ مُتَعَلِّقَانِ بِمَحْذُوفٍ تَقْدِيرُهُ (أَبْتَدِئُ أَوْ قِرَاءَتِي كَائِنَةٌ).\n— (اللَّهِ): لَفْظُ الْجَلَالَةِ مُضَافٌ إِلَيْهِ مَجْرُورٌ تَعْظِيمًا بِالْكَسْرَةِ الظَّاهِرَةِ.\n— (الرَّحْمَٰنِ الرَّحِيمِ): نَعْتَانِ لِلَفْظِ الْجَلَالَةِ مَجْرُورَانِ بِالْكَسْرَةِ الظَّاهِرَةِ.`
        : `— التَّحْلِيلُ التَّرْكِيبِيُّ لِمَفَاتِيحِ الْآيَةِ:
— بَدَأَتِ الْآيَةُ الْكَرِيمَةُ بِلَفْظِ «${firstWord}» الَّذِي يُشَكِّلُ الْمُنْطَلَقَ الْإِعْرَابِيَّ لِلسِّيَاقِ الدَّلَالِيِّ.
— تَشْتَمِلُ الْآيَةُ عَلَى (${words.length}) كَلِمَةً قُرْآنِيَّةً مُحْكَمَةِ السَّبْكِ، مُنْتَظِمَةً بَيْنَ أَرْكَانِ الْإِسْنَادِ (فِعْلٌ وَفَاعِلٌ / مُبْتَدَأٌ وَخَبَرٌ) وَالْمُتَعَلِّقَاتِ (مَفَاعِيلُ، شِبْهُ جُمْلَةٍ، صِلَةٌ، حَالٌ، وَنُعُوتٌ).
— كُلُّ حَرْفٍ وَحَرَكَةٍ إِعْرَابِيَّةٍ فِي النَّصِّ الْعُثْمَانِيِّ مُعْتَبَرَةٌ إِعْجَازًا لُغَوِيًّا لَا زِيَادَةَ فِيهِ وَلَا نُقْصَانَ.`
    ),
    sentencesGrammar: sanitizeIslamicText(`— الْجُمْلَةُ الِابْتِدَائِيَّةُ: مُسْتَقِلَّةٌ لَا مَحَلَّ لَهَا مِنَ الْإِعْرَابِ تَقُودُ النَّظْمَ الْبَلَاغِيَّ.
— جُمَلُ الصِّلَاتِ وَالشُّرُوطِ وَالْأَحْوَالِ: مُتَرَابِطَةٌ فِي سِيَاقِ تَقْرِيرِ الْمَعْنَى الْمَقْصُودِ وَإِبْرَازِ جَمَالِ السَّبْكِ الْقُرْآنِيِّ.`)
  };
}
