/** Where somebody shops: three things that don't follow from each other. */
export interface RegionPickerValue {
  /** The country to deliver to, as two letters: "CH". */
  country: string;
  /** The language to read, as a tag: "en" or "pt-BR". */
  language: string;
  /** The currency to pay in, as three letters: "CHF". */
  currency: string;
}

export interface RegionPickerRegion {
  /** The country, as two letters. One may come twice, with another language or currency. */
  country: string;
  /** What can be read there, the usual one first. */
  languages: readonly string[];
  /** What can be paid with there, the usual one first. */
  currencies: readonly string[];
  /** The address of this region's own shop. With one, the picker is a list of links. */
  href?: string | undefined;
}

export type RegionPickerFieldName = keyof RegionPickerValue;

const unique = (codes: readonly string[]) => [...new Set(codes)];

/** What can be chosen, for a country or in all of them. */
export const regionOptions = (
  regions: readonly RegionPickerRegion[],
  field: RegionPickerFieldName,
  country?: string,
): string[] => {
  const there = regions.filter((one) => one.country === country);
  // Where you don't deliver, everything can be read and paid with, so that nobody is stuck.
  const here = there.length > 0 ? there : regions;
  if (field === "country") return unique(here.map((one) => one.country));
  return unique(here.flatMap((one) => (field === "language" ? one.languages : one.currencies)));
};

const baseOf = (tag: string) => tag.split(/[-_]/, 1)[0]?.toLowerCase();

/**
 * The choice for another country: language and currency stay when it has them, and are its usual ones when
 * not. Who reads "en-GB" gets "en" rather than another language.
 */
export function moveToCountry(
  regions: readonly RegionPickerRegion[],
  value: RegionPickerValue,
  country: string,
): RegionPickerValue {
  const languages = regionOptions(regions, "language", country);
  const currencies = regionOptions(regions, "currency", country);
  const near = languages.find((one) => baseOf(one) === baseOf(value.language));
  return {
    country,
    language: languages.includes(value.language)
      ? value.language
      : (near ?? languages[0] ?? value.language),
    currency: currencies.includes(value.currency)
      ? value.currency
      : (currencies[0] ?? value.currency),
  };
}

/** The first region's usual choice, for a picker that was given none. */
export const firstChoice = ([first]: readonly RegionPickerRegion[]): RegionPickerValue => ({
  country: first?.country ?? "",
  language: first?.languages[0] ?? "",
  currency: first?.currencies[0] ?? "",
});

export const isSameChoice = (a: RegionPickerValue, b: RegionPickerValue) =>
  a.country === b.country && a.language === b.language && a.currency === b.currency;

const known = new Map<string, string>();

/**
 * What a language is called in the language `within`, "Deutsch" for "de" in "de", with a capital, as it
 * stands in a list. The tag where the browser has no name.
 */
export function languageName(tag: string, within: Intl.LocalesArgument): string {
  const key = `${tag} ${String(within)}`;
  let name = known.get(key);
  if (name !== undefined) return name;
  name = tag;
  try {
    const names = new Intl.DisplayNames([String(within), "en"], { type: "language" });
    const found = names.of(tag.replace("_", "-")) ?? tag;
    const [first = ""] = found;
    // Georgian capitals are for whole words, and isiZulu begins small on purpose.
    name = /^(?:\p{Ll}+\p{Lu}|\p{Script=Georgian})/u.test(found)
      ? found
      : first.toLocaleUpperCase(String(within)) + found.slice(first.length);
  } catch {
    // It throws for what can't be a language, and where there are no names at all.
  }
  known.set(key, name);
  return name;
}

/** The sign of a currency, "€" or "kr", or its code when it has none in that language. */
export function currencySign(currency: string, locale: Intl.LocalesArgument): string {
  try {
    const parts = new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      currencyDisplay: "narrowSymbol",
    }).formatToParts(0);
    return parts.find(({ type }) => type === "currency")?.value ?? currency;
  } catch {
    return currency;
  }
}
