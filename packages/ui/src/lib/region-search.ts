/**
 * Finds a country or a currency by what people type: its name in the page's language, in English or
 * in its own, its code, its calling code or symbol, or a name it had before.
 * Kept free of "use client" so any module can import it.
 */
import {
  type CountryCode,
  type CurrencyCode,
  callingCodes,
  countryCodes,
  countryCurrency,
  countryName,
  currencyName,
} from "./region-data.js";

export type RegionKind = "country" | "currency";

/** Names that no browser knows: short, older, or of a part that people write for the whole. */
const otherNames: Partial<Record<CountryCode | CurrencyCode, string>> = {
  AE: "UAE,Emirates",
  BE: "Belgique,Belgien",
  BF: "Upper Volta",
  BY: "Belorussia",
  CD: "DRC,DR Congo,Democratic Republic of the Congo,Congo,Zaire",
  CG: "Republic of the Congo,Congo",
  CH: "Suisse,Svizzera",
  CI: "Ivory Coast",
  CV: "Cabo Verde",
  CZ: "Czech Republic",
  GB: "UK,U.K.,Great Britain,Britain,England,Scotland,Wales,Northern Ireland",
  IE: "Republic of Ireland",
  KH: "Kampuchea",
  KR: "Korea,Republic of Korea",
  LK: "Ceylon",
  LU: "Luxemburg",
  MD: "Moldavia",
  MK: "Macedonia",
  MM: "Burma",
  MO: "Macau",
  NL: "Holland,The Netherlands",
  NZ: "Aotearoa",
  PS: "Palestine",
  RU: "Russian Federation",
  SA: "KSA",
  SZ: "Swaziland",
  TH: "Siam",
  TL: "East Timor",
  TR: "Turkey",
  US: "USA,U.S.,U.S.A.,America,United States of America",
  VA: "Holy See",
  VN: "Viet Nam",
  WS: "Western Samoa",
  ZA: "RSA",
  CNY: "Renminbi,RMB,Yuan",
  GBP: "Sterling,Pound Sterling",
  USD: "Dollar",
  XAF: "CFA Franc",
  XOF: "CFA Franc",
};

/** Of those that share a calling code, the one that most people mean by it. */
const largest = /^(?:US|GB|RU|IT|NO|AU|NZ|FI|MA)$/;

const letters: Record<string, string> = {
  ß: "ss",
  æ: "ae",
  œ: "oe",
  ø: "o",
  ł: "l",
  đ: "d",
  ı: "i",
};

/** Small letters without accents and signs, so that "Cote d'Ivoire" and "Saint Lucia" are found. */
const fold = (text: string) =>
  text
    .normalize("NFKD")
    .toLowerCase()
    .replace(/\p{Mn}/gu, "")
    .replace(/[ßæœøłđı]/g, (letter) => letters[letter] as string)
    .replace(/&/g, " and ")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim()
    .replace(/(^| )st(?= )/g, "$1saint");

/** The language most people of a country speak, such as "de" for DE. */
function languageOf(code: string): string {
  try {
    return new Intl.Locale(`und-${code}`).maximize().language;
  } catch {
    return "en";
  }
}

const shortNames = new Map<string, Intl.DisplayNames>();

/** What people write for a country in a language: "Hong Kong", where its name is "Hong Kong SAR China". */
function shortName(code: string, language: string): string {
  let names = shortNames.get(language);
  try {
    names ??= new Intl.DisplayNames(language, { type: "region", style: "short" });
    shortNames.set(language, names);
    return names.of(code) ?? "";
  } catch {
    return "";
  }
}

function symbolOf(code: string, currencyDisplay: "symbol" | "narrowSymbol"): string | undefined {
  const format = new Intl.NumberFormat("en", {
    style: "currency",
    currency: code,
    currencyDisplay,
  });
  return format.formatToParts(0).find(({ type }) => type === "currency")?.value;
}

/** Whether each word that was typed begins a word of the name. */
const beginsWords = (name: string, words: readonly string[]) =>
  words.every((word) => ` ${name}`.includes(` ${word}`));

interface Entry<Code> {
  code: Code;
  /** The name as it is shown, folded. */
  own: string;
  others: string[];
  /** The countries that pay with a currency. */
  users: string[];
}

export interface RegionSearch<Code extends string> {
  /** The codes that fit, the best first. All of them, as they came, for an empty text. */
  search: (text: string) => readonly Code[];
  /** The one whose code or whole name the text is. */
  find: (text: string) => Code | undefined;
}

/**
 * `codes` in the order in which they are shown, and `nameOf` for the names they are shown with. The
 * names in other languages are read with the first letter that is typed, not before.
 */
export function regionSearch<Code extends string>(
  kind: RegionKind,
  codes: readonly Code[],
  nameOf: (code: Code) => string,
): RegionSearch<Code> {
  let entries: Entry<Code>[] | undefined;

  const read = () => {
    const visitor = typeof navigator === "undefined" ? [] : (navigator.languages ?? []);
    const languages = ["en", ...visitor.slice(0, 3)];
    const paying = kind === "currency" ? countryCodes : [];
    return codes.map((code): Entry<Code> => {
      const named = kind === "country" ? countryName : currencyName;
      const spoken = kind === "country" ? [...languages, languageOf(code)] : languages;
      const names = [
        ...spoken.map((language) => named(code, language)),
        ...(kind === "country" ? spoken.map((language) => shortName(code, language)) : []),
        ...(otherNames[code as CountryCode]?.split(",") ?? []),
      ];
      return {
        code,
        own: fold(nameOf(code)),
        // "st" is on its way to "St. Lucia", which is folded to the longer word.
        others: [
          ...new Set(
            names.map(fold).flatMap((name) => [name, name.replace(/(^| )saint(?= )/g, "$1st")]),
          ),
        ],
        users: paying
          .filter((country) => countryCurrency(country) === code)
          .map((country) => fold(countryName(country, "en"))),
      };
    });
  };

  /** The lower, the better. 9 is no match, and 8 one that counts only when there is no other. */
  const rank = ({ code, own, others, users }: Entry<Code>, typed: string): number => {
    const names = [own, ...others];
    if (code.toLowerCase() === typed) return 0;
    // After the code: a browser fills in "RU", which is also the United Kingdom's short name in Spanish.
    if (names.includes(typed)) return 1;
    if (own.startsWith(typed)) return 2;
    if (others.some((name) => name.startsWith(typed))) return 3;
    const words = typed.split(" ");
    if (beginsWords(own, words)) return 4;
    if (others.some((name) => beginsWords(name, words))) return 5;
    if (users.some((name) => name.startsWith(typed))) return 6;
    // Not every language puts spaces between words.
    const isLong = typed.length > 2 || /[^a-z\d ]/.test(typed);
    return isLong && names.some((name) => name.includes(typed)) ? 8 : 9;
  };

  const best = (rankOf: (code: Code, index: number) => number): readonly Code[] => {
    const ranked = codes.map((code, index) => ({ code, rank: rankOf(code, index) }));
    const good = ranked.filter((each) => each.rank < 8);
    return (good.length > 0 ? good : ranked.filter((each) => each.rank === 8))
      .sort((a, b) => a.rank - b.rank)
      .map(({ code }) => code);
  };

  const search = (text: string): readonly Code[] => {
    const query = text.trim();
    if (kind === "currency" && /^\p{Sc}$/u.test(query)) {
      return best((code) =>
        symbolOf(code, "symbol") === query ? 0 : symbolOf(code, "narrowSymbol") === query ? 1 : 9,
      );
    }
    if (kind === "country" && /^[+\d\s()-]+$/.test(query)) {
      const digits = query.replace(/\D/g, "").replace(/^00/, "");
      return best((code) => {
        const calling = callingCodes[code as unknown as CountryCode];
        if (calling === digits) return largest.test(code) ? 0 : 1;
        return calling.startsWith(digits) ? 2 : 9;
      });
    }
    const typed = fold(query);
    if (!typed) return query ? [] : codes;
    entries ??= read();
    return best((_, index) => rank((entries as Entry<Code>[])[index] as Entry<Code>, typed));
  };

  return {
    search,
    find(text) {
      const typed = fold(text);
      if (!typed) return undefined;
      entries ??= read();
      const ranked = entries.map((entry) => rank(entry, typed));
      const at = ranked.includes(0) ? ranked.indexOf(0) : ranked.indexOf(1);
      return codes[at];
    },
  };
}
