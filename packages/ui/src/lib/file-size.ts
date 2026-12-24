export interface FormatBytesOptions {
  /**
   * Whose numbers and unit names to write. Left out, it is the machine's own language: give one where
   * a server draws the page, or its text and the browser's can differ.
   */
  locale?: Intl.LocalesArgument | undefined;
  /** 1000 (the default) writes kB, MB, GB. 1024 writes KiB, MiB, GiB. */
  base?: 1000 | 1024 | undefined;
  /** The most digits after the point below 10, 1 by default. From 10 up there are none. */
  digits?: number | undefined;
  /** "short" (the default) writes "248 kB", "long" writes "248 kilobytes", for a screen reader. */
  style?: "short" | "long" | undefined;
}

const units = ["byte", "kilobyte", "megabyte", "gigabyte", "terabyte", "petabyte"] as const;

/** Kept, since a list of files needs the same one in every row. */
const formatters = new Map<string, Intl.NumberFormat>();

function formatter(
  locale: Intl.LocalesArgument | undefined,
  unit: string,
  unitDisplay: "short" | "long",
  maximumFractionDigits: number,
): Intl.NumberFormat {
  const key = `${String(locale)} ${unit} ${unitDisplay} ${maximumFractionDigits}`;
  let made = formatters.get(key);
  if (!made) {
    made = new Intl.NumberFormat(locale, {
      style: "unit",
      unit,
      unitDisplay,
      maximumFractionDigits,
    });
    formatters.set(key, made);
  }
  return made;
}

/**
 * The name of a unit of 1,024, which Intl doesn't have, from that of its neighbour of 1,000: "kB" is
 * "KiB", French "ko" is "Kio", "mégaoctets" is "mébioctets". Without a pattern it is the sign.
 */
function binaryName(name: string, step: number, style: "short" | "long"): string {
  const [syllable, letter] = /^\p{Script=Cyrillic}/u.test(name) ? ["би", "и"] : ["bi", "i"];
  if (style === "long") {
    const long = name.replace(/^(\p{L}{2})(?:lo|ga|ra|ta|ло|га|ра|та)/u, `$1${syllable}`);
    if (long !== name) return long;
  } else if (/^(?:\p{Script=Latin}{2}|\p{Script=Cyrillic}{2})$/u.test(name)) {
    return `${name.charAt(0).toUpperCase()}${letter}${name.charAt(1)}`;
  }
  return `${"KMGTP"[step - 1]}iB`;
}

/**
 * A number of bytes the way people read it: "248 kB", "1.2 MB", "0 bytes". "" when it isn't known
 * (`null`, `undefined`, `NaN`) or can't be a size, so that the caller leaves it out.
 */
export function formatBytes(
  bytes: number | null | undefined,
  { locale, base = 1000, digits = 1, style = "short" }: FormatBytesOptions = {},
): string {
  if (bytes == null || !Number.isFinite(bytes) || bytes < 0) return "";
  // Without the sign of -0.
  let value = Math.abs(bytes);
  let step = 0;
  // By the rounded value, or 999,950 bytes would be "1,000 kB".
  while (step < units.length - 1 && Math.round(value) >= base) {
    value /= base;
    step += 1;
  }
  // 999,500 bytes are 0.9995 MB by now, which three digits would show as less than one.
  if (step > 0) value = Math.max(value, 1);
  const rounded = Number(value.toFixed(digits));
  const format = formatter(
    locale,
    units[step] as string,
    // "0 byte" and "512 B" are what the short names of a byte give.
    step === 0 ? "long" : style,
    step === 0 || rounded >= 10 ? 0 : digits,
  );
  if (base === 1000 || step === 0) return format.format(value);
  return format
    .formatToParts(value)
    .map((part) => (part.type === "unit" ? binaryName(part.value, step, style) : part.value))
    .join("");
}
