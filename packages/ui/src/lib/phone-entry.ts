/**
 * What stands in a Phone Input while people write in it: their text, the country beside it, and the
 * number the two make.
 * Kept free of "use client" so any module can import it.
 */
import { formatPhoneNumber, isPossiblePhone, parsePhone } from "./phone-number.js";
import { type CountryCode, callingCodes } from "./region-data.js";

export interface PhoneEntry {
  text: string;
  country: CountryCode | null;
  /** "+49301234567", or `""` while there is no number yet. */
  value: string;
}

/** What is wrong with a number. `other` is one that fits no country, or that `validate` refused. */
export type PhoneProblem = "short" | "long" | "country" | "unsupported" | "other";

const signs = "\\p{Nd}\\s+().[\\]/\\-\\u2010-\\u2015\\u2212\\u30fc\\u00b7";
const foreign = new RegExp(`[^${signs}]`, "gu");

/**
 * Takes out what can't stand in a number. Of a text that was pasted or filled in, the number alone is
 * left: "Tel. 030 1234 ext. 5" would otherwise become a number with a 5 at its end.
 */
export function cleanPhone(text: string, pasted: boolean): string {
  let clean = text.normalize("NFKC").replace(/\p{Cf}/gu, "");
  if (pasted) {
    const linked = /^\s*tel:/i.test(clean) ? parsePhone(clean) : null;
    if (linked) return formatPhoneNumber(linked.value);
    clean = /(?:\(\s*)?[+\p{Nd}][\s\S]*/u.exec(clean)?.[0] ?? "";
    clean = clean.slice(0, clean.search(new RegExp(foreign.source, "u")) >>> 0).trim();
  }
  return clean.replace(foreign, "");
}

/** Whether the text says its country itself, by a plus or by what is dialled to go abroad. */
function isInternational(text: string, country: CountryCode | null): boolean {
  if (text.includes("+") || parsePhone(text)) return true;
  const phone = country && parsePhone(text, country);
  return phone ? !phone.value.startsWith(`+${callingCodes[country]}`) : false;
}

/** Reads the text, and lets the country follow a number that says its own. */
export function readPhone(text: string, country: CountryCode | null): PhoneEntry {
  const phone = parsePhone(text, country ?? undefined);
  if (!phone) return { text, country, value: "" };
  const { national, isPossible } = phone;
  const value = national ? phone.value : "";
  const code = phone.value.slice(1, phone.value.length - national.length);
  if (!code || !isInternational(text, country)) return { text, country, value };
  if (country && callingCodes[country] === code) {
    // Countries share a code. The one that was chosen stays until the digits decide: in North America
    // the first three do, elsewhere up to seven.
    const decided = code === "1" ? national.length >= 3 : isPossible;
    return { text, country: decided ? (phone.country ?? country) : country, value };
  }
  return { text, country: phone.country, value };
}

/**
 * A stored number as people should see it: with its code only where no country stands beside it. One
 * that was stored as somebody wrote it, "+49 30 1234567", becomes a value like any other.
 */
export function showPhone(
  value: string,
  country: CountryCode | null,
  withCode: boolean,
): PhoneEntry {
  const phone = parsePhone(value, country ?? undefined);
  if (!phone) return { text: value, country, value: "" };
  const owner = phone.country ?? country;
  const national =
    withCode || !owner
      ? undefined
      : formatPhoneNumber(phone.value, { style: "national", country: owner });
  const isSame = national !== undefined && readPhone(national, owner).value === phone.value;
  return {
    text: isSame ? national : formatPhoneNumber(phone.value),
    country: owner,
    value: phone.national ? phone.value : "",
  };
}

/** Groups a whole number in the way it was written: with its code only if somebody wrote one. */
export function groupPhone(entry: PhoneEntry): PhoneEntry {
  const { text, country, value } = entry;
  if (!isPossiblePhone(value)) return entry;
  const grouped = isInternational(text, country)
    ? formatPhoneNumber(value)
    : formatPhoneNumber(value, { style: "national", country: country ?? undefined });
  return readPhone(grouped, country).value === value ? { ...entry, text: grouped } : entry;
}

/** The same digits as a number of another country. */
export function movePhone({ text, country }: PhoneEntry, next: CountryCode): PhoneEntry {
  let moved = text;
  if (isInternational(text, country)) {
    const phone = parsePhone(text, country ?? undefined);
    moved = `+${callingCodes[next]} ${phone?.national ?? ""}`.trim();
  }
  // The country that was chosen, also where the digits are those of its neighbour.
  return groupPhone({ ...readPhone(moved, next), country: next });
}

/** What is wrong with it, or `null`. Nothing is wrong with an empty one. */
export function phoneProblem(
  { text, country, value }: PhoneEntry,
  countries: readonly CountryCode[] | undefined,
  validate: ((value: string) => boolean) | undefined,
): PhoneProblem | null {
  if (!text.trim()) return null;
  if (!value) {
    if (!country && !isInternational(text, country)) return "country";
    // "+" is a beginning, but "0+49 30 1234567" has all it needs and more.
    const isBegun = parsePhone(text, country ?? undefined) || !/[\p{L}\p{Nd}]/u.test(text);
    return isBegun ? "short" : "other";
  }
  if (country && countries && !countries.includes(country)) return "unsupported";
  if (isPossiblePhone(value)) return validate && !validate(value) ? "other" : null;
  for (let count = 1; count < 12; count += 1) {
    if (isPossiblePhone(value + "2".repeat(count))) return "short";
    if (isPossiblePhone(value.slice(0, -count))) return "long";
  }
  return "other";
}
