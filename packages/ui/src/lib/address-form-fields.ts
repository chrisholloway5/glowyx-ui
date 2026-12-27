import {
  type Address,
  type AddressField,
  type AddressFormat,
  type AddressRegion,
  addressFormat,
} from "./address-formats.js";
import { localeOf } from "./date-utils.js";

/** The parts of an address beside its country, in no order. */
export const addressParts = [
  "name",
  "company",
  "line1",
  "line2",
  "line3",
  "district",
  "city",
  "region",
  "postalCode",
] as const satisfies readonly AddressField[];

/** By which a browser knows what it may fill in where. */
export const addressTokens: Readonly<Record<AddressField, string>> = {
  name: "name",
  company: "organization",
  line1: "address-line1",
  line2: "address-line2",
  line3: "address-line3",
  district: "address-level3",
  city: "address-level2",
  region: "address-level1",
  postalCode: "postal-code",
  country: "country-name",
};

/** The countries whose own script writes an address from the large to the small, and its languages. */
const ownWriting: Readonly<Record<string, string>> = {
  CN: "zh",
  HK: "zh",
  JP: "ja",
  KR: "ko",
  TW: "zh",
};

/** Whether an address there is written in the country's own script: in its own language, and no other. */
export const isOwnWriting = (country: string, locale: Intl.LocalesArgument): boolean =>
  Object.hasOwn(ownWriting, country) && ownWriting[country] === localeOf(locale).language;

/** How a form for a country asks. */
export const addressFormFormat = (country: string, locale: Intl.LocalesArgument): AddressFormat =>
  addressFormat(country, isOwnWriting(country, locale) ? "local" : "latin");

/** One field of a form: how many of six columns it takes, and whether it is alone on its line. */
export interface AddressFormCell {
  field: AddressField;
  span: 2 | 3 | 4 | 6;
}

/**
 * The fields of a form line by line, as the country writes them. A postcode is short, so it leaves
 * the wider part of its line to the city.
 */
export function addressFormCells(
  format: AddressFormat,
  shows: (field: AddressField) => boolean,
): AddressFormCell[] {
  return format.lines.flatMap((line) => {
    const fields = line.filter(shows);
    const hasCode = fields.includes("postalCode");
    return fields.map((field): AddressFormCell => {
      if (fields.length === 1) return { field, span: 6 };
      if (fields.length > 2) return { field, span: 2 };
      return { field, span: hasCode ? (field === "postalCode" ? 2 : 4) : 3 };
    });
  });
}

const { compare } = /*#__PURE__*/ new Intl.Collator("en", {
  usage: "search",
  sensitivity: "base",
});

/** The region that a text means in a country with a list of them: its code, or its name. */
export function regionIn(
  { regions }: Pick<AddressFormat, "regions">,
  text: string,
): AddressRegion | undefined {
  const wanted = text.trim();
  return (
    regions?.find(({ code }) => compare(code, wanted) === 0) ??
    regions?.find(({ name, localName }) =>
      [name, localName ?? name].some((each) => compare(each, wanted) === 0),
    )
  );
}

/** The same region in another country's list, or nothing where it doesn't have it. */
function moveRegion(text: string, from: AddressFormat, to: AddressFormat): string {
  // A code says nothing elsewhere: "CA" is California in one list and Cagliari in another.
  const known = regionIn(from, text);
  if (!to.regions) return known ? "" : text;
  const name = known?.name ?? text;
  const found = known
    ? to.regions.find((region) => compare(region.name, name) === 0)
    : regionIn(to, name);
  return found?.code ?? "";
}

/** What was typed and has no place in the country that is chosen now. */
export interface AddressMemory {
  /** The address it was left out of. For any other it counts for nothing. */
  of: Address;
  parts: Partial<Record<AddressField, string>>;
  /** The last region of each country. */
  regions: Readonly<Record<string, string>>;
}

/** Whether both say the same. A part that is missing and an empty one are the same. */
export const isSameAddress = (a: Address, b: Address): boolean =>
  a === b ||
  [...addressParts, "country" as const].every((part) => (a[part] ?? "") === (b[part] ?? ""));

export interface AddressMove {
  address: Address;
  memory: AddressMemory;
}

/**
 * The address in another country. A part that this one has no use for leaves the address and is kept
 * aside, so that it is there again if people come back: many look through the countries first.
 */
export function moveAddress(
  address: Address,
  country: string,
  {
    from,
    to,
    fromCountry,
    memory,
    hidden = [],
  }: {
    from: AddressFormat;
    to: AddressFormat;
    /** The country whose fields show, also while none is chosen. */
    fromCountry: string;
    memory: AddressMemory | null;
    /** Parts that the form doesn't ask for. They stay as they are. */
    hidden?: readonly AddressField[] | undefined;
  },
): AddressMove {
  const known = memory && isSameAddress(memory.of, address) ? memory : null;
  const parts = { ...known?.parts };
  const regions = { ...known?.regions };
  const used = new Set(to.lines.flat());
  const next: Address = { ...address, country };

  for (const part of addressParts) {
    if (hidden.includes(part)) continue;
    const typed = address[part];
    if (part === "region") {
      if (typed) regions[fromCountry] = typed;
      const moved = used.has(part)
        ? (regions[country] ?? moveRegion(typed ?? "", from, to))
        : undefined;
      if (moved) next.region = moved;
      else delete next.region;
    } else if (!used.has(part)) {
      if (typed) parts[part] = typed;
      delete next[part];
    } else if (!typed && parts[part]) {
      next[part] = parts[part];
      delete parts[part];
    }
  }
  return { address: next, memory: { of: next, parts, regions } };
}
