/** A unit: what an amount in it is worth, and what it is called. */
export interface UnitDefinition {
  /** Its short name in your data, such as `"kg"`. */
  value: string;
  /**
   * What `Intl.NumberFormat` calls it, such as `"kilogram"`. Then its names come from the browser, in
   * every language.
   */
  intl?: string | undefined;
  /** Its name in full, in place of the browser's: "crates", or one for each plural of the language. */
  label?: string | UnitPlurals | undefined;
  /** Its sign, in place of the browser's: "m²". Default: the `value`. */
  short?: string | undefined;
  /** How much of the base unit one of it is: 0.001 for a gram among kilograms. Default `1`. */
  factor?: number | undefined;
  /** What is added before `factor` counts, for degrees: -32 for Fahrenheit. Default `0`. */
  offset?: number | undefined;
  /** How many digits after the point a converted amount is rounded to. Default `3`. */
  decimals?: number | undefined;
  /** Other ways in which people type it, such as `["lbs"]`. */
  aliases?: readonly string[] | undefined;
}

/** A word for each plural that the language has. `other` stands in for those left out. */
export type UnitPlurals = Readonly<
  Partial<Record<Intl.LDMLPluralRule, string>> & { other: string }
>;

/**
 * Units that belong together, the base unit first. Leave out those that you don't need with `filter`.
 * Gallons and fluid ounces are those of the United States.
 */
export const unitSets = {
  mass: [
    { value: "kg", intl: "kilogram", aliases: ["kilo", "kilos"] },
    { value: "g", intl: "gram", factor: 1e-3, decimals: 1 },
    {
      value: "mg",
      label: { one: "milligram", other: "milligrams" },
      short: "mg",
      factor: 1e-6,
      decimals: 1,
    },
    { value: "t", label: { one: "tonne", other: "tonnes" }, short: "t", factor: 1000 },
    { value: "lb", intl: "pound", factor: 0.45359237, decimals: 2, aliases: ["lbs"] },
    { value: "oz", intl: "ounce", factor: 0.028349523125, decimals: 2 },
    { value: "st", intl: "stone", factor: 6.35029318, decimals: 2 },
  ],
  length: [
    { value: "m", intl: "meter", aliases: ["metre", "metres"] },
    { value: "km", intl: "kilometer", factor: 1000 },
    { value: "cm", intl: "centimeter", factor: 0.01, decimals: 1 },
    { value: "mm", intl: "millimeter", factor: 1e-3, decimals: 1 },
    { value: "in", intl: "inch", factor: 0.0254, decimals: 2, aliases: ['"', "″", "”"] },
    { value: "ft", intl: "foot", factor: 0.3048, decimals: 2, aliases: ["'", "′", "’"] },
    { value: "yd", intl: "yard", factor: 0.9144, decimals: 2 },
    { value: "mi", intl: "mile", factor: 1609.344, decimals: 2 },
  ],
  area: [
    {
      value: "m2",
      label: { one: "square meter", other: "square meters" },
      short: "m²",
      decimals: 2,
      aliases: ["sqm", "sq m", "m^2"],
    },
    {
      value: "km2",
      label: { one: "square kilometer", other: "square kilometers" },
      short: "km²",
      factor: 1e6,
    },
    { value: "ha", intl: "hectare", factor: 1e4 },
    { value: "acre", intl: "acre", factor: 4046.8564224, decimals: 2 },
    {
      value: "ft2",
      label: { one: "square foot", other: "square feet" },
      short: "ft²",
      factor: 0.09290304,
      decimals: 1,
      aliases: ["sq ft", "sqft", "ft^2"],
    },
  ],
  volume: [
    { value: "l", intl: "liter", aliases: ["litre", "litres"] },
    { value: "ml", intl: "milliliter", factor: 1e-3, decimals: 1 },
    {
      value: "m3",
      label: { one: "cubic meter", other: "cubic meters" },
      short: "m³",
      factor: 1000,
      aliases: ["cbm", "m^3"],
    },
    { value: "fl-oz", intl: "fluid-ounce", factor: 0.0295735295625, decimals: 2 },
    { value: "gal", intl: "gallon", factor: 3.785411784, decimals: 2 },
  ],
  storage: [
    { value: "B", intl: "byte", short: "B", decimals: 0 },
    { value: "kB", intl: "kilobyte", factor: 1e3 },
    { value: "MB", intl: "megabyte", factor: 1e6 },
    { value: "GB", intl: "gigabyte", factor: 1e9 },
    { value: "TB", intl: "terabyte", factor: 1e12 },
    { value: "PB", intl: "petabyte", factor: 1e15 },
  ],
  storageBinary: [
    { value: "B", intl: "byte", short: "B", decimals: 0 },
    {
      value: "KiB",
      label: { one: "kibibyte", other: "kibibytes" },
      short: "KiB",
      factor: 2 ** 10,
    },
    {
      value: "MiB",
      label: { one: "mebibyte", other: "mebibytes" },
      short: "MiB",
      factor: 2 ** 20,
    },
    {
      value: "GiB",
      label: { one: "gibibyte", other: "gibibytes" },
      short: "GiB",
      factor: 2 ** 30,
    },
    {
      value: "TiB",
      label: { one: "tebibyte", other: "tebibytes" },
      short: "TiB",
      factor: 2 ** 40,
    },
  ],
  duration: [
    { value: "s", intl: "second", decimals: 0 },
    { value: "min", intl: "minute", factor: 60, decimals: 1 },
    { value: "h", intl: "hour", factor: 3600, decimals: 2 },
    { value: "d", intl: "day", factor: 86_400, decimals: 2 },
    { value: "wk", intl: "week", factor: 604_800, decimals: 2 },
  ],
  temperature: [
    { value: "C", intl: "celsius", decimals: 1 },
    { value: "F", intl: "fahrenheit", factor: 5 / 9, offset: -32, decimals: 1 },
    {
      value: "K",
      label: { one: "kelvin", other: "kelvins" },
      short: "K",
      offset: -273.15,
      decimals: 2,
    },
  ],
} as const satisfies Readonly<Record<string, readonly UnitDefinition[]>>;

const significant = (amount: number, digits: number) => Number(amount.toPrecision(digits));

/**
 * An amount in another unit of the same set, to twelve digits: 0.1 kg are 100 g and not
 * 100.00000000000001. Round it for people with `formatUnit`.
 */
export function convertUnit(amount: number, from: UnitDefinition, to: UnitDefinition): number {
  if (from.value === to.value) return amount;
  // Two digits more on the way, so that what an offset leaves of nothing is nothing.
  const base = significant((amount + (from.offset ?? 0)) * (from.factor ?? 1), 14);
  const own = significant(base / (to.factor ?? 1), 14) - (to.offset ?? 0);
  return significant(own, 12);
}

/**
 * How many digits after the point an amount is written with: what its unit asks for, and more for a
 * small one, so that five grams aren't "0 t".
 */
export function unitDigits(amount: number, unit: UnitDefinition): number {
  const wanted = unit.decimals ?? 3;
  if (!amount || !Number.isFinite(amount) || Math.abs(amount) >= 1) return wanted;
  return Math.min(20, Math.max(wanted, 2 - Math.floor(Math.log10(Math.abs(amount)))));
}

const kept = new Map<string, Intl.NumberFormat | null>();

/** Kept, since a table needs the same one in every row. `null` for a unit that Intl doesn't know. */
function formatterOf(
  unit: string | undefined,
  locale: Intl.LocalesArgument | undefined,
  digits: number,
  unitDisplay: "long" | "short",
): Intl.NumberFormat | null {
  const key = `${String(locale)} ${unit} ${digits} ${unitDisplay}`;
  let made = kept.get(key);
  if (made === undefined) {
    const plain = { maximumFractionDigits: digits };
    try {
      made = new Intl.NumberFormat(
        locale,
        unit ? { ...plain, style: "unit", unit, unitDisplay } : plain,
      );
    } catch (error) {
      if (!unit) throw error;
      made = null;
    }
    kept.set(key, made);
  }
  return made;
}

/** The name that the unit brings itself. */
function ownLabel(
  { label, short }: UnitDefinition,
  amount: number,
  locale: Intl.LocalesArgument | undefined,
  style: "long" | "short",
): string | undefined {
  if (style === "short") return short;
  if (typeof label !== "object") return label;
  return label[new Intl.PluralRules(locale as string | undefined).select(amount)] ?? label.other;
}

/**
 * What a unit is called beside an amount: "kilogram" for 1 and "kilograms" for 2, or "kg" with
 * `"short"`. A unit that neither the browser nor you have a name for is called by its value.
 *
 * Without a `locale` it is the machine's language: give one where a server draws the page.
 */
export function unitLabel(
  unit: UnitDefinition,
  amount: number,
  locale?: Intl.LocalesArgument,
  style: "long" | "short" = "long",
): string {
  const own = ownLabel(unit, amount, locale, style);
  if (own !== undefined) return own;
  const name = formatterOf(unit.intl, locale, 3, style)
    ?.formatToParts(amount)
    .filter(({ type }) => type === "unit")
    .map(({ value }) => value)
    .join(" ")
    .trim();
  return name || unit.value;
}

/**
 * An amount with its unit the way a language writes it: "2.5 kg", or "2.5 kilograms" with `"long"`.
 * It is rounded to the `decimals` of the unit, but never to nothing.
 */
export function formatUnit(
  amount: number,
  unit: UnitDefinition,
  locale?: Intl.LocalesArgument,
  style: "long" | "short" = "short",
): string {
  const digits = unitDigits(amount, unit);
  const own = ownLabel(unit, amount, locale, style);
  if (own === undefined && unit.intl) {
    const written = formatterOf(unit.intl, locale, digits, style)?.format(amount);
    if (written) return written;
  }
  const number = formatterOf(undefined, locale, digits, style)?.format(amount);
  return `${number}\u00a0${own ?? unit.value}`;
}
