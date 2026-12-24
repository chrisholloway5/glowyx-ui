/**
 * What `styles/language-styles.css` knows about languages, for code that draws text itself. The two hold
 * the same lists: change them together. The language is a tag as `lang` has it, such as "ar" or "pt-BR".
 */

/** Added to a line height without a unit. */
const lineRoom: Readonly<Record<string, number>> = {
  hebrew: 0.05,
  arabic: 0.15,
  nastaliq: 0.7,
  hanging: 0.2,
  square: 0.1,
};

const scripts: Readonly<Record<string, readonly string[]>> = {
  hebrew: ["he", "yi"],
  arabic: ["ar", "arz", "ary", "fa", "prs", "ps", "ckb", "sd", "ug"],
  /** The sloping lines of Nastaliq. */
  nastaliq: ["ur", "ks", "pnb"],
  /** Letters that hang from one line, or stand in stacks. */
  hanging: "hi mr ne sa mai bho kok bn as pa gu or ta te kn ml si th lo km my bo dz".split(" "),
  /** Signs that fill a square. */
  square: ["zh", "yue", "ja", "ko"],
};

/** The scripts that a tag can name beside its language, and that make a difference: "hi-Latn", "az-Arab". */
const tagged: Readonly<Record<string, string>> = {
  latn: "latin",
  cyrl: "latin",
  hebr: "hebrew",
  arab: "arabic",
  aran: "nastaliq",
  deva: "hanging",
};

function scriptOf(lang: string | null | undefined): string {
  const [language = "", ...rest] = (lang ?? "").toLowerCase().split("-");
  const script = rest.map((part) => tagged[part]).find(Boolean);
  // Punjabi in Arabic letters is set in Nastaliq, and Urdu and Kashmiri are, whether the tag says so or not.
  const own = Object.keys(scripts).find((name) => scripts[name]?.includes(language)) ?? "latin";
  if (script === "arabic" && (own === "nastaliq" || language === "pa")) return "nastaliq";
  return script ?? own;
}

/**
 * How much to add to a line height without a unit, so that the tall or square signs of a language don't
 * touch: 0.15 for Arabic, 0.7 for Urdu, 0 for all that Latin line heights suit.
 */
export function needsLineRoom(lang: string | null | undefined): number {
  return lineRoom[scriptOf(lang)] ?? 0;
}

/**
 * Whether the letters of a language join, hang together or stack. Then letter spacing tears words apart,
 * and a word can't be split into letters, nor its first one be drawn alone.
 */
export function joinsLetters(lang: string | null | undefined): boolean {
  return ["arabic", "nastaliq", "hanging"].includes(scriptOf(lang));
}
