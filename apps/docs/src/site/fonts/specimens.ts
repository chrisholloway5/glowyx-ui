import type { FontFacts, FontItem } from "../../content/item.ts";

/** A text in one script, to see a font in. */
export interface Specimen {
  /** As `lang` has it. */
  lang: string;
  rtl?: true;
  /** A few words for one line. */
  line: string;
  text: string;
}

/** What every font with Latin letters says until a visitor types something else. */
export const LINE = "Quay 7, the 6:40 ferry";

/** What is typed is cut here, in the field and in an address that somebody was sent. */
export const LONGEST = 80;

/** Two sizes of text in Latin letters, about what fonts of a class are used for. */
export const passages: Readonly<Record<FontFacts["class"], { title: string; text: string }>> = {
  sans: {
    title: "The 6:40 is running nine minutes late",
    text: "Platform 4 has changed to platform 2, with step-free access at the north end. Coach C now stops nearest the stairs. Tickets for the 6:40 are good on the 7:10 as well.",
  },
  serif: {
    title: "Seven grey herons stood in the shallows",
    text: "By six the fog had lifted from the river. We counted 1,284 birds between the old mill and the weir, and wrote each kind down with its hour.",
  },
  slab: {
    title: "Bring a spade and dry boots",
    text: "The gate to the gardens opens at eight. Rows 12 to 30 are for beans this year. Keep the path to the well clear, and shut the shed door, or the fox gets in.",
  },
  mono: {
    title: "const late = trains.filter(isLate);",
    text: 'for (const { id, track, delay } of late) {\n  board.write(id, track, delay > 9 ? "!" : "");\n}\n// 0O 1lI 5S 8B => != >= {} [] () `~ @ #',
  },
  display: {
    title: "Night market on Quay 7",
    text: "Forty stalls, two stages and one very long table. Doors at 18:30, last orders at 23:00.",
  },
  handwriting: {
    title: "Back by five, soup is on",
    text: "The key is under the blue pot. Feed Olive half a tin, not a whole one, whatever she tells you.",
  },
};

/**
 * A text for each script that an entry names in `about.scripts`: the first article of the Universal
 * Declaration of Human Rights, as the translations at unicode.org have it, and its opening for a line.
 * From Adlam to Yi they are other sentences of the Declaration, those of Google Fonts for its samples.
 * A script without one here is shown in Latin letters.
 */
export const specimens: Readonly<Record<string, Specimen>> = {
  Vietnamese: {
    lang: "vi",
    line: "Mọi người sinh ra đều tự do",
    text: "Tất cả mọi người sinh ra đều được tự do và bình đẳng về nhân phẩm và quyền. Mọi con người đều được tạo hoá ban cho lý trí và lương tâm.",
  },
  Cyrillic: {
    lang: "uk",
    line: "Всі люди народжуються вільними",
    text: "Всі люди народжуються вільними і рівними у своїй гідності та правах. Вони наділені розумом і совістю і повинні діяти у відношенні один до одного в дусі братерства.",
  },
  Greek: {
    lang: "el",
    line: "Όλοι γεννιούνται ελεύθεροι",
    text: "Όλοι οι άνθρωποι γεννιούνται ελεύθεροι και ίσοι στην αξιοπρέπεια και τα δικαιώματα. Είναι προικισμένοι με λογική και συνείδηση.",
  },
  Arabic: {
    lang: "ar",
    rtl: true,
    line: "يولد جميع الناس أحرارًا",
    text: "يولد جميع الناس أحرارًا متساوين في الكرامة والحقوق. وقد وهبوا عقلاً وضميرًا وعليهم أن يعامل بعضهم بعضًا بروح الإخاء.",
  },
  Urdu: {
    lang: "ur",
    rtl: true,
    line: "تمام انسان آزاد پیدا ہوئے ہیں",
    text: "تمام انسان آزاد اور حقوق و عزت کے اعتبار سے برابر پیدا ہوئے ہیں۔ انہیں ضمیر اور عقل ودیعت ہوئی ہے۔",
  },
  Hebrew: {
    lang: "he",
    rtl: true,
    line: "כל בני אדם נולדו בני חורין",
    text: "כל בני אדם נולדו בני חורין ושווים בערכם ובזכויותיהם. כולם חוננו בתבונה ובמצפון, לפיכך חובה עליהם לנהוג איש ברעהו ברוח של אחוה.",
  },
  Devanagari: {
    lang: "hi",
    line: "सभी मनुष्य जन्म से स्वतन्त्र हैं",
    text: "सभी मनुष्यों को गौरव और अधिकारों के मामले में जन्मजात स्वतन्त्रता और समानता प्राप्त है। उन्हें बुद्धि और अन्तरात्मा की देन प्राप्त है।",
  },
  Bengali: {
    lang: "bn",
    line: "সমস্ত মানুষ স্বাধীনভাবে জন্মগ্রহণ করে",
    text: "সমস্ত মানুষ স্বাধীনভাবে সমান মর্যাদা এবং অধিকার নিয়ে জন্মগ্রহণ করে। তাঁদের বিবেক এবং বুদ্ধি আছে।",
  },
  Gujarati: {
    lang: "gu",
    line: "સર્વ માનવો જન્મથી સ્વતંત્ર છે",
    text: "પ્રતિષ્ઠા અને અધિકારોની દૃષ્ટિએ સર્વ માનવો જન્મથી સ્વતંત્ર અને સમાન હોય છે. તેમનામાં વિચારશક્તિ અને અંતઃકરણ હોય છે.",
  },
  Gurmukhi: {
    lang: "pa",
    line: "ਸਾਰੇ ਲੋਕ ਜਨਮ ਤੋਂ ਹੀ ਆਜ਼ਾਦ ਹਨ",
    text: "ਸਾਰਾ ਮਨੁੱਖੀ ਪਰਿਵਾਰ ਆਪਣੀ ਮਹਿਮਾ, ਸ਼ਾਨ ਅਤੇ ਹੱਕਾਂ ਦੇ ਪੱਖੋਂ ਜਨਮ ਤੋਂ ਹੀ ਆਜ਼ਾਦ ਹੈ ਅਤੇ ਸੁਤੇ ਸਿੱਧ ਸਾਰੇ ਲੋਕ ਬਰਾਬਰ ਹਨ।",
  },
  Kannada: {
    lang: "kn",
    line: "ಎಲ್ಲಾ ಮಾನವರೂ ಸ್ವತಂತ್ರರು",
    text: "ಎಲ್ಲಾ ಮಾನವರೂ ಸ್ವತಂತ್ರರಾಗಿಯೇ ಜನಿಸಿದ್ದಾರೆ. ಹಾಗೂ ಘನತೆ ಮತ್ತು ಹಕ್ಕುಗಳಲ್ಲಿ ಸಮಾನರಾಗಿದ್ದಾರೆ.",
  },
  Malayalam: {
    lang: "ml",
    line: "മനുഷ്യരെല്ലാവരും സ്വതന്ത്രരാണ്",
    text: "മനുഷ്യരെല്ലാവരും തുല്യാവകാശങ്ങളോടും അന്തസ്സോടും സ്വാതന്ത്ര്യത്തോടുംകൂടി ജനിച്ചിട്ടുള്ളവരാണ്.",
  },
  Odia: {
    lang: "or",
    line: "ସବୁ ମନୁଷ୍ୟ ଜନ୍ମକାଳରୁ ସ୍ୱାଧୀନ",
    text: "ସବୁ ମନୁଷ୍ୟ ଜନ୍ମକାଳରୁ ସ୍ୱାଧୀନ ଏବଂ ମର୍ଯ୍ୟାଦା ଓ ଅଧିକାରରେ ସମାନ। ସେମାନଙ୍କଠାରେ ବୁଦ୍ଧି ଓ ବିବେକ ନିହିତ ଅଛି।",
  },
  Sinhala: {
    lang: "si",
    line: "සියලු මනුෂ්‍යයෝ නිදහස්ව උපත ලබා ඇත",
    text: "සියලු මනුෂ්‍යයෝ නිදහස්ව උපත ලබා ඇත. ගරුත්වයෙන් හා අයිතිවාසිකම්වලින් සමාන වෙති.",
  },
  Tamil: {
    lang: "ta",
    line: "சகலரும் சுதந்திரமாகவே பிறக்கின்றனர்",
    text: "மனிதப் பிறிவியினர் சகலரும் சுதந்திரமாகவே பிறக்கின்றனர்; அவர்கள் மதிப்பிலும், உரிமைகளிலும் சமமானவர்கள்.",
  },
  Telugu: {
    lang: "te",
    line: "మానవులెల్లరును జన్మతః స్వతంత్రులు",
    text: "ప్రతిపత్తిస్వత్వముల విషయమున మానవులెల్లరును జన్మతః స్వతంత్రులును సమానులును నగుదురు.",
  },
  Thai: {
    lang: "th",
    line: "มนุษย์ทั้งหลายเกิดมามีอิสระ",
    text: "มนุษย์ทั้งหลายเกิดมามีอิสระและเสมอภาคกันในเกียรติศักดิ์และสิทธิ ต่างมีเหตุผลและมโนธรรม และควรปฏิบัติต่อกันด้วยเจตนารมณ์แห่งภราดรภาพ",
  },
  Lao: {
    lang: "lo",
    line: "ມະນຸດເກີດມາມີສິດເສລີພາບ",
    text: "ມະນຸດເກີດມາມີສິດເສລີພາບ ແລະ ສະເໝີໜ້າກັນໃນທາງກຽດຕິສັກ ແລະ ທາງສິດ.",
  },
  Khmer: {
    lang: "km",
    line: "មនុស្សទាំងអស់កើតមកមានសេរីភាព",
    text: "មនុស្សទាំងអស់ កើតមកមានសេរីភាព និងសមភាព ក្នុងផ្នែកសេចក្ដីថ្លៃថ្នូរនិងសិទ្ធិ។",
  },
  Myanmar: {
    lang: "my",
    line: "လူတိုင်းသည် လွတ်လပ်သည်",
    text: "လူတိုင်းသည် တူညီ လွတ်လပ်သော ဂုဏ်သိက္ခာဖြင့် လည်းကောင်း၊ တူညီလွတ်လပ်သော အခွင့်အရေးများဖြင့် လည်းကောင်း၊ မွေးဖွားလာသူများ ဖြစ်သည်။",
  },
  Armenian: {
    lang: "hy",
    line: "Բոլոր մարդիկ ծնվում են ազատ",
    text: "Բոլոր մարդիկ ծնվում են ազատ ու հավասար իրենց արժանապատվությամբ ու իրավունքներով։ Նրանք ունեն բանականություն ու խիղճ։",
  },
  Georgian: {
    lang: "ka",
    line: "ყოველი ადამიანი იბადება თავისუფალი",
    text: "ყოველი ადამიანი იბადება თავისუფალი და თანასწორი თავისი ღირსებითა და უფლებებით. მათ მინიჭებული აქვთ გონება და სინდისი.",
  },
  Ethiopic: {
    lang: "am",
    line: "የሰው ልጅ ሁሉ ሲወለድ ነጻ ነው",
    text: "የሰው፡ልጅ፡ሁሉ፡ሲወለድ፡ነጻና፡በክብርና፡በመብትም፡እኩልነት፡ያለው፡ነው።",
  },
  Adlam: {
    lang: "ff-Adlm",
    rtl: true,
    line: "𞤐𞤫𞤯𞥆𞤮 𞤳𞤢𞤤𞤢 𞤭𞤲𞤢 𞤶𞤮𞤺𞤭𞥅 𞤸𞤢𞤳𞥆𞤫",
    text: "𞤖𞤢𞤴 𞤲𞤫𞤯𞥆𞤮 𞤺𞤮𞥅𞤼𞤮 𞤬𞤮𞤼𞤢𞥄𞤲𞤭 𞤼𞤮𞤲𞥆𞤺𞤢𞥄𞤣𞤫 𞤫 𞤥𞤢𞤷𞥆𞤵𞤲𞤺𞤢𞥄 𞤺𞤵 𞤥𞤢𞤷𞥆𞤵𞤲𞤺𞤢𞥄𞤺𞤵 𞤫 𞤲'𞤶𞤫𞥅𞤴𞤺𞤵 𞤢𞥄𞤣𞤫𞥅 𞤳𞤮 𞤳𞤮 𞤸𞤢𞤪𞤥𞤭𞤲𞤢𞥄 𞤫 𞤲𞤮 𞤱𞤢𞥄𞤱𞤭 𞤧𞤭 𞤬𞤮𞤪𞤢𞥄𞤣𞤫 𞤬𞤮𞤬.",
  },
  "Canadian syllabics": {
    lang: "iu",
    line: "ᐃᓅᔪᓄᑦ ᐱᔪᓐᓇᐅᖅᑎᖕᒋᑦ",
    text: "ᑭᓇᑐᐃᓐᓇᑦᑎᐊᖅᒥᒃ ᐋᓐᓂᐊᑎᑕᐅᕐᔪᐊᕌᓗᒃᑐᖃᖅᑐᒃᓴᐅᙱᓚᖅ ᑎᒥᖓᒍᑦ ᐅᕝᕙᓘᓐᓃᑦ ᐃᒃᐱᖕᓂᐊᓂᖃᙱᑦᑐᑎᑐᑦ.",
  },
  Cherokee: {
    lang: "chr",
    line: "ᏂᎦᏛ ᎠᏂᏴᏫ ᎤᏂᎲ ᎾᏍᎩ ᏚᏳᎪᏛ",
    text: "ᏂᎦᏛ ᎠᏂᏴᏫ ᎤᏂᎲ ᎾᏍᎩ ᏚᏳᎪᏛ ᎾᎢ ᏙᎯᏉ ᎤᎾᏕᏗᎢ, ᏧᏄᎪᏙᏗᏱ ᎠᎴ ᏧᎾᏁᎵᏗ.",
  },
  Javanese: {
    lang: "jv-Java",
    line: "꧋ꦱꦧꦼꦤ꧀ꦲꦸꦮꦺꦴꦁꦢꦂꦧꦺꦲꦏ꧀",
    text: "꧋ꦱꦧꦼꦤ꧀ꦲꦸꦮꦺꦴꦁꦢꦂꦧꦺꦲꦏ꧀ꦲꦶꦁꦔꦠꦱ꧀ꦱꦺꦲꦏ꧀ꦧꦺꦧꦱ꧀ꦩꦿꦠꦺꦭꦏ꧀ꦏꦏꦺꦥꦤꦼꦩꦸꦤꦺ꧈\u200bꦏꦊꦧꦸꦢꦸꦮꦺꦲꦏ꧀ꦧꦺꦧꦱ꧀ꦢꦂꦧꦺꦥꦤꦼꦩꦸꦠꦤ꧀ꦥꦢꦶꦒꦁꦒꦸ꧉",
  },
  "Meetei Mayek": {
    lang: "mni-Mtei",
    line: "ꯃꯤꯑꯣꯏꯕ ꯈꯨꯗꯤꯡꯃꯛ ꯄꯣꯛꯄ ꯃꯇꯝꯗ ꯅꯤꯡꯇꯝꯃ",
    text: "ꯃꯤꯑꯣꯏꯕ ꯈꯨꯗꯤꯡꯃꯛ ꯄꯣꯛꯄ ꯃꯇꯝꯗ ꯅꯤꯡꯇꯝꯃ, ꯑꯃꯗꯤ ꯏꯖꯖꯠꯑꯃꯁꯨꯡ ꯍꯛ ꯃꯥꯟꯅꯅ ꯂꯩꯖꯩ꯫ ꯃꯈꯣꯏ ꯄꯨꯝꯅꯃꯛ ꯋꯥꯈꯜ ꯂꯧꯁꯤꯡ ꯁꯦꯡꯏ, ꯑꯐ ꯐꯠꯇ ꯈꯡꯏ, ꯑꯗꯨꯅꯑꯃꯅ ꯑꯃꯒ ꯂꯣꯌꯅꯕꯗ ꯃꯆꯤꯟ ꯃꯅꯥꯑꯣꯒꯨꯝꯅ ꯂꯣꯌꯅꯒꯗꯕꯅꯤ꯫",
  },
  Syriac: {
    lang: "aii",
    rtl: true,
    line: "ܟܠ ܒܪܢܫܐ ܒܪܝܠܗ ܚܐܪܐ",
    text: "ܟܠ ܒܪܢܫܐ ܒܪܝܠܗ ܚܐܪܐ ܘܒܪܒܪ ܓܘ ܐܝܩܪܐ ܘܙܕܩܐ. ܘܦܝܫܝܠܗ ܝܗܒܐ ܗܘܢܐ ܘܐܢܝܬ. ܒܘܕ ܕܐܗܐ ܓܫܩܬܝ ܥܠ ܐܚܪܢܐ ܓܪܓ ܗܘܝܐ ܒܚܕ ܪܘܚܐ ܕܐܚܢܘܬܐ.",
  },
  Thaana: {
    lang: "dv",
    rtl: true,
    line: "އެއްވެސް މީހަކު، އަޅުވެތިކަމުގައި",
    text: "އެއްވެސް މީހަކު، އަޅުވެތިކަމުގައި، ނުވަތަ މަޖުބޫރުން ޚިދުމަތް ކުރުވުމުގައި، ގެންގުޅެވިގެން ނުވާނެއެވެ.",
  },
  Tibetan: {
    lang: "bo",
    line: "འགྲོ་བ་མིའི་ཐོབ་ཐང༌།",
    text: "༈ འགྲོ་བ་མིའི་ཁྱིམ་ཚང་ཁག་གི་ནང་མི་ཡོངས་ལ་རང་བཞིན་ཉིད་ནས་ཡོད་པའི་ཆེ་མཐོངས་དང་འདྲ་མཉམ།",
  },
  Tifinagh: {
    lang: "zgh",
    line: "ⴽⵓ ⵢⴰⵏ ⵉⵍⵍⴰ ⴷⴰⵔⵙ ⵓⵣⵔⴼ",
    text: "ⴽⵓ ⵢⴰⵏ ⵉⵍⵍⴰ ⴷⴰⵔⵙ ⵓⵣⵔⴼ ⴰⴷ ⵉⴼⵜⵓ ⵙ ⵜⵉⵏⴼⴳⴰⵔⵉⵏ ⵜⵉⵏⴰⵎⵓⵔⵉⵏ ⵉⵖ ⵉⵍⵍⴰ ⴽⵔⴰ ⵓⵣⴳⴳⴰⵍ ⵖ ⵉⵣⵔⴼⴰⵏ ⵏⵏⵙ ⵍⵍⵉ ⵢⴰⵙ ⵉⴼⴽⴰ ⵓⵍⵓⴳⵏ.",
  },
  Yi: {
    lang: "ii",
    line: "ꊿꂷꈀꐥꌠꋌꐧꋦꇬꊿꂷꉬꆏ",
    text: "ꊿꂷꈀꐥꌠꋌꐧꋦꇬꊿꂷꉬꆏ，ꐧꋦꀧꏢꃅꐥꋭꌠꌅꅍꐥ。",
  },
  // The four below also say which files of these large fonts the site has: those with their signs.
  Japanese: {
    lang: "ja",
    line: "すべての人間は自由である",
    text: "すべての人間は、生まれながらにして自由であり、かつ、尊厳と権利とについて平等である。",
  },
  Korean: {
    lang: "ko",
    line: "모든 인간은 동등하다",
    text: "모든 인간은 태어날 때부터 자유로우며 그 존엄과 권리에 있어 동등하다.",
  },
  "Simplified Chinese": {
    lang: "zh-Hans",
    line: "人人生而自由",
    text: "人人生而自由，在尊严和权利上一律平等。",
  },
  "Traditional Chinese": {
    lang: "zh-Hant",
    line: "人人生而自由，權利平等",
    text: "人人生而自由，在尊嚴和權利上一律平等。",
  },
  Maths: {
    lang: "en",
    line: "∀ε > 0 ∃δ > 0",
    text: "∀ε > 0 ∃δ > 0 ∀x : |x − a| < δ ⇒ |𝑓(x) − 𝑓(a)| < ε. ∑ a² ≤ ∫ 𝑓, ∇·B = 0, ℝ ⊂ ℂ, π ≈ 3.14159.",
  },
  Braille: {
    lang: "en-Brai",
    line: "⠠⠁⠇⠇ ⠁⠗⠑ ⠃⠕⠗⠝ ⠋⠗⠑⠑",
    text: "⠠⠁⠇⠇ ⠓⠥⠍⠁⠝ ⠃⠑⠊⠝⠛⠎ ⠁⠗⠑ ⠃⠕⠗⠝ ⠋⠗⠑⠑ ⠁⠝⠙ ⠑⠟⠥⠁⠇ ⠊⠝ ⠙⠊⠛⠝⠊⠞⠽ ⠁⠝⠙ ⠗⠊⠛⠓⠞⠎⠲",
  },
};

/** The scripts with thousands of signs, whose fonts come in about a hundred files. */
export const inManyFiles: ReadonlySet<string> = new Set([
  "Japanese",
  "Korean",
  "Simplified Chinese",
  "Traditional Chinese",
]);

/** The text in the script that a font is made for, when that isn't Latin. */
export function ownSpecimen({ about }: Pick<FontItem, "about">): Specimen | undefined {
  if (!about) return undefined;
  const script = about.languages?.[0] === "ur" ? "Urdu" : about.scripts[0];
  return specimens[script];
}

/** Every text that a font with thousands of signs is shown with, but for Latin letters. */
export const ownTexts = (item: Pick<FontItem, "about">): string => {
  const own = ownSpecimen(item);
  return own ? `${own.line}${own.text}` : "";
};
