/**
 * The tax numbers of companies, by country: what they look like, and how to tidy one. The shapes are
 * those that the tax offices describe in public. They change now and then, so a wrong shape is a reason
 * to look again and never one to turn a customer away. Kept free of "use client", so that a server can
 * use it too.
 */

import { asciiDigits } from "./decimal-text.js";

export interface TaxIdFormat {
  /** What it is in English, such as "VAT number". */
  label: string;
  /** What people call it there, such as "USt-IdNr.". */
  localName: string;
  /** A number of the right shape that nobody has, such as "DE123456789". */
  example: string;
  /** Fits a whole number as `normalizeTaxId` gives it back. */
  pattern: RegExp;
  /** The letters it begins with, such as "DE". Left out where it begins with none. */
  prefix?: string | undefined;
}

/** The name there, the shape behind the prefix, and an example of that. */
type Row = readonly [localName: string, shape: string, example: string];

/** Those that begin with letters of their own. Greece has EL, and not its country code. */
const vat: Readonly<Record<string, Row>> = {
  AT: ["UID", "U\\d{8}", "U12345678"],
  BE: ["BTW / TVA", "[01]\\d{9}", "0123456789"],
  BG: ["ДДС №", "\\d{9,10}", "123456789"],
  CH: ["UID", "\\d{9}", "123456789"],
  CY: ["ΦΠΑ", "\\d{8}[A-Z]", "12345678X"],
  CZ: ["DIČ", "\\d{8,10}", "12345678"],
  DE: ["USt-IdNr.", "\\d{9}", "123456789"],
  DK: ["CVR-nr.", "\\d{8}", "12345678"],
  EE: ["KMKR", "\\d{9}", "123456789"],
  EL: ["ΑΦΜ", "\\d{9}", "123456789"],
  ES: ["NIF", "(?:[A-Z]\\d{7}[A-Z\\d]|\\d{8}[A-Z])", "B12345678"],
  FI: ["ALV-numero", "\\d{8}", "12345678"],
  FR: ["n° TVA", "[A-Z\\d]{2}\\d{9}", "12345678901"],
  GB: ["VAT", "(?:\\d{9}|\\d{12}|(?:GD|HA)\\d{3})", "123456789"],
  HR: ["PDV ID", "\\d{11}", "12345678901"],
  HU: ["közösségi adószám", "\\d{8}", "12345678"],
  IE: ["VAT", "\\d(?:\\d{6}[A-Z]{1,2}|[A-Z+*]\\d{5}[A-Z])", "1234567AB"],
  IT: ["partita IVA", "\\d{11}", "12345678901"],
  LT: ["PVM kodas", "(?:\\d{9}|\\d{12})", "123456789"],
  LU: ["n° TVA", "\\d{8}", "12345678"],
  LV: ["PVN", "\\d{11}", "12345678901"],
  MT: ["VAT", "\\d{8}", "12345678"],
  NL: ["btw-id", "\\d{9}B\\d{2}", "123456789B01"],
  PL: ["NIP", "\\d{10}", "1234567890"],
  PT: ["NIF", "\\d{9}", "123456789"],
  RO: ["CIF", "\\d{2,10}", "12345678"],
  SE: ["momsnummer", "\\d{12}", "123456789001"],
  SI: ["ID za DDV", "\\d{8}", "12345678"],
  SK: ["IČ DPH", "\\d{10}", "1234567890"],
  XI: ["VAT", "(?:\\d{9}|\\d{12}|(?:GD|HA)\\d{3})", "123456789"],
};

/** Those without. Their label is what an invoice in English calls them. */
const others: Readonly<Record<string, readonly [...Row, label: string]>> = {
  AU: ["ABN", "\\d{11}", "12345678901", "Business number"],
  BR: ["CNPJ", "[A-Z\\d]{12}\\d{2}", "12345678000190", "Company tax number"],
  CA: ["GST/HST", "\\d{9}RT\\d{4}", "123456789RT0001", "GST/HST number"],
  IN: ["GSTIN", "\\d{2}[A-Z]{5}\\d{4}[A-Z][A-Z\\d]Z[A-Z\\d]", "12ABCDE3456F1Z7", "GST number"],
  IS: ["VSK", "\\d{5,6}", "123456", "VAT number"],
  MX: ["RFC", "[A-ZÑ&]{3,4}\\d{6}[A-Z\\d]{3}", "ABC010203XY9", "Tax number"],
  NO: ["org.nr.", "\\d{9}", "123456789", "VAT number"],
  NZ: ["GST", "\\d{8,9}", "123456789", "GST number"],
};

/** The key of a country in the tables. Greece is known by both of its codes. */
const keyOf = (country: string) => {
  const code = country.trim().toUpperCase();
  return code === "GR" ? "EL" : code;
};

const has = (table: object, key: string) => Object.hasOwn(table, key);

/**
 * What the number of a company looks like in a country, by its code of two letters, such as "AT". It
 * knows the European Union, Northern Ireland (XI), the United Kingdom, Switzerland, Norway, Iceland,
 * Australia, New Zealand, India, Canada, Mexico and Brazil, and gives null for any other.
 */
export function taxIdFormat(country: string): TaxIdFormat | null {
  const key = keyOf(country);
  if (has(vat, key)) {
    const [localName, shape, example] = vat[key] as Row;
    const prefix = key === "CH" ? "CHE" : key;
    return {
      label: "VAT number",
      localName,
      example: prefix + example,
      pattern: new RegExp(`^${prefix}${shape}$`),
      prefix,
    };
  }
  if (!has(others, key)) return null;
  const [localName, shape, example, label] = others[key] as readonly [...Row, string];
  return { label, localName, example, pattern: new RegExp(`^${shape}$`) };
}

/**
 * A number as registers want it: in capitals, without spaces, dots and dashes, and with its letters in
 * front once, whether they were typed, forgotten or typed twice. "u12345678" is "ATU12345678" in
 * Austria. The words behind a number in Switzerland and Norway go (MWST, TVA, IVA, MVA): they aren't
 * part of it. Letters are added only to what is a whole number then. All else stays as it was typed.
 */
export function normalizeTaxId(text: string, country: string): string {
  const bare = asciiDigits(text.normalize("NFKC"))
    // "VAT No.: GB 123 4567 89", as it is copied from an invoice.
    .replace(/^[^:]*:/, "")
    .replace(/[\s./\p{Pd}\p{Cf}]/gu, "")
    .toUpperCase();
  const format = taxIdFormat(country);
  if (!format) return bare;
  const { prefix = "", pattern } = format;
  const isWhole = (rest: string) => pattern.test(prefix + rest);

  const key = keyOf(country);
  let rest = bare.replace(key === "CH" ? /(?:MWST|TVA|IVA)$/ : key === "NO" ? /MVA$/ : /$^/, "");
  // Asked first, since a number may itself begin with the letters of its country.
  const leads = key === "EL" ? ["EL", "GR"] : key === "CH" ? ["CHE", "CH"] : [key];
  for (;;) {
    const lead = isWhole(rest) ? undefined : leads.find((one) => rest.startsWith(one));
    if (!lead) break;
    rest = rest.slice(lead.length);
  }
  // The end of a French number may be any two letters and nine figures. "PT123456789" is Portuguese, and
  // "FR123456789" lacks the two signs behind FR.
  if (prefix && rest === bare && (bare.startsWith(prefix) || taxIdCountry(bare))) return bare;
  if (isWhole(rest)) return prefix + rest;
  // Not whole yet. Its letters come back only if they were there.
  return prefix && leads.some((one) => bare.startsWith(one)) ? prefix + rest : bare;
}

/**
 * The country that a number names by its own first letters, such as "DE" for "DE123456789", or null when
 * it isn't a whole number with letters in front. Greece comes back as "GR".
 */
export function taxIdCountry(id: string): string | null {
  const key = Object.keys(vat).find((one) => taxIdFormat(one)?.pattern.test(id));
  return key === "EL" ? "GR" : (key ?? null);
}
