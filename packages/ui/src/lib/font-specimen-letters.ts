/**
 * What Font Specimen shows and measures: sentences and letters of each script, and whether a font has a
 * letter. Kept free of "use client" so any module can import it.
 */

export type FontGlyphSet = "letters" | "figures" | "punctuation" | "accents";

/** The first sentence of the Universal Declaration of Human Rights, in a language of each script. */
const sentences: Readonly<Record<string, readonly [lang: string, text: string]>> = {
  Latin: ["en", "All human beings are born free and equal in dignity and rights"],
  Cyrillic: ["ru", "Все люди рождаются свободными и равными в своём достоинстве и правах"],
  Greek: [
    "el",
    "Όλοι οι άνθρωποι γεννιούνται ελεύθεροι και ίσοι στην αξιοπρέπεια και τα δικαιώματα",
  ],
  Arabic: ["ar", "يولد جميع الناس أحرارًا متساوين في الكرامة والحقوق"],
  Hebrew: ["he", "כל בני האדם נולדו בני חורין ושווים בערכם ובזכויותיהם"],
  Devanagari: ["hi", "सभी मनुष्यों को गौरव और अधिकारों के मामले में जन्मजात स्वतन्त्रता और समानता प्राप्त है"],
  Bengali: ["bn", "সমস্ত মানুষ স্বাধীনভাবে সমান মর্যাদা এবং অধিকার নিয়ে জন্মগ্রহণ করে"],
  Tamil: ["ta", "மனிதப் பிறிவியினர் சகலரும் சுதந்திரமாகவே பிறக்கின்றனர்"],
  Thai: ["th", "มนุษย์ทั้งหลายเกิดมามีอิสระและเสมอภาคกันในเกียรติศักดิ์และสิทธิ"],
  Armenian: [
    "hy",
    "Բոլոր մարդիկ ծնվում են ազատ ու հավասար՝ իրենց արժանապատվությամբ և իրավունքներով",
  ],
  Georgian: ["ka", "ყველა ადამიანი იბადება თავისუფალი და თანასწორი თავისი ღირსებითა და უფლებებით"],
  Japanese: [
    "ja",
    "すべての人間は、生まれながらにして自由であり、かつ、尊厳と権利とについて平等である",
  ],
  Korean: ["ko", "모든 인간은 태어날 때부터 자유로우며 그 존엄과 권리에 있어 동등하다"],
  "Simplified Chinese": ["zh-Hans", "人人生而自由，在尊严和权利上一律平等"],
  "Traditional Chinese": ["zh-Hant", "人人生而自由，在尊嚴和權利上一律平等"],
};

export interface ScriptSample {
  lang: string;
  dir: "ltr" | "rtl";
  text: string;
}

/** Words for the script that a font is made for, which is the first of its list. */
export function sampleOf(scripts: readonly string[] | undefined): ScriptSample {
  const script = scripts?.find((name) => Object.hasOwn(sentences, name)) ?? "Latin";
  const [lang, text] = sentences[script] as readonly [string, string];
  return { lang, text, dir: script === "Arabic" || script === "Hebrew" ? "rtl" : "ltr" };
}

/** First and last letter of each stretch of an alphabet, without the letters that few languages use. */
const alphabets: Readonly<Record<string, string>> = {
  Latin: "AZaz",
  Cyrillic: "АЯЁЁаяёё",
  Greek: "ΑΩαω",
  Hebrew: "את",
  Arabic: "ءغفي",
  Japanese: "ぁゖァヺ",
  Korean: "ㄱㅎㅏㅣ",
};

const isLetter = /\p{L}/u;

function spread(pairs: string): string[] {
  const found: string[] = [];
  for (let at = 0; at < pairs.length; at += 2) {
    for (let code = pairs.charCodeAt(at); code <= pairs.charCodeAt(at + 1); code++) {
      const letter = String.fromCharCode(code);
      // The tables of Unicode have gaps, and signs in between.
      if (isLetter.test(letter)) found.push(letter);
    }
  }
  return found;
}

function alphabetOf(scripts: readonly string[] | undefined): string[] {
  const script = scripts?.[0] ?? "Latin";
  const pairs = alphabets[script];
  if (pairs) return spread(pairs);
  try {
    const own = new RegExp(`\\p{Script=${script}}`, "u");
    // From Armenian to Khmer.
    return spread("\u0531\u17ff").filter((letter) => own.test(letter));
  } catch {
    // Not a script by itself, such as Chinese in its two forms: thousands of signs, of which a few do.
    return split(sampleOf(scripts).text);
  }
}

/** Letters as people count them: one with its accent or its vowel is one. */
function split(text: string): string[] {
  const all =
    typeof Intl.Segmenter === "function"
      ? Array.from(new Intl.Segmenter("en").segment(text), ({ segment }) => segment)
      : [...text];
  return all.filter((letter) => letter.trim() !== "");
}

/** The letters of these sets, or of a text of one's own, each once. */
export function lettersOf(
  sets: readonly string[],
  scripts: readonly string[] | undefined,
): string[] {
  const made: Readonly<Record<string, () => string[]>> = {
    letters: () => alphabetOf(scripts),
    figures: () => [..."0123456789¼½¾"],
    punctuation: () => [
      ...".,:;…!¡?¿·•*#/\\()[]{}-–—_„“”‘’«»‹›\"'@&§¶©®™°|†‡+−×÷=≠<>≤≥±≈~^€£$¥¢%‰",
    ],
    accents: () => spread("ÀÖØöøž"),
  };
  return [
    ...new Set(
      sets.flatMap((set) => (Object.hasOwn(made, set) ? made[set]?.() : split(set)) ?? []),
    ),
  ];
}

/** `"U+0067"`, and one for each part of a letter that has several. */
export const codeOf = (letter: string) =>
  Array.from(
    letter,
    (part) => `U+${(part.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, "0")}`,
  ).join(" ");

/** The fonts of a `font-family` that a letter may come from: not the last resort of every device. */
function ownNames(fontFamily: string, isStack: boolean): string {
  const names = fontFamily.match(/("[^"]*"|'[^']*'|[^,"'])+/g) ?? [];
  const own = names.filter(
    (name) => !/^\s*(serif|sans-serif|monospace|cursive|fantasy|ui-[a-z-]+)\s*$/.test(name),
  );
  return (isStack ? own : own.slice(0, 1)).join() || fontFamily;
}

function newPen(): CanvasRenderingContext2D | null {
  if (typeof CanvasRenderingContext2D === "undefined") return null;
  return document.createElement("canvas").getContext("2d");
}

/**
 * Says of a letter whether the font has it. A browser takes a missing one from another font without a
 * word, so each is measured with two others behind the font: a letter that the font has is the same both
 * times. `null` when nothing can be said: there is no canvas, or the font isn't there.
 *
 * `isStack` is for fonts of the device. Any of them will do, and a letter that they share with the
 * browser's own choice isn't doubted.
 */
export function letterCheck(
  fontFamily: string,
  isStack: boolean,
): ((letter: string) => boolean) | null {
  const pen = newPen();
  if (!pen) return null;
  const own = ownNames(fontFamily, isStack);
  /** The width and the four edges of what is drawn: no two fonts draw a letter with all of them the same. */
  const shape = (letter: string, family: string) => {
    pen.font = `200px ${family}`;
    const box = pen.measureText(letter);
    return [
      box.width,
      box.actualBoundingBoxLeft,
      box.actualBoundingBoxRight,
      box.actualBoundingBoxAscent,
      box.actualBoundingBoxDescent,
    ].join();
  };
  const others = ["serif", "monospace"] as const;
  const isThere = others.some((other) =>
    ["H", "0", "."].some((sign) => shape(sign, `${own}, ${other}`) !== shape(sign, other)),
  );
  if (!isThere) return null;
  // The box that stands for a letter that no font has.
  const nothing = shape("\u{10FFFD}", `${own}, serif`);
  return (letter) => {
    const [first, second] = others.map((other) => shape(letter, `${own}, ${other}`));
    if (first !== second || first === nothing) return false;
    if (isStack) return true;
    // Both others may have to take it from the same third font.
    const [a, b] = others.map((other) => shape(letter, other));
    return a !== b || first !== a;
  };
}

export interface LetterLines {
  /** Above the baseline, as a part of the font size. */
  xHeight: number;
  capitals: number;
}

/** How high the small and the capital letters of a font are. */
export function letterLines(fontFamily: string): LetterLines | null {
  const pen = newPen();
  if (!pen) return null;
  pen.font = `200px ${fontFamily}`;
  const height = (letter: string) => pen.measureText(letter).actualBoundingBoxAscent / 200;
  return { xHeight: height("x"), capitals: height("H") };
}
