"use client";

import { cn } from "cn";
import { type ForwardedRef, forwardRef, type ReactNode } from "react";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";

export interface NumberTextOwnProps {
  /**
   * The number. A string such as `"12345678901234567890"` keeps all its digits. Null, undefined, NaN
   * and a string that is no number show `fallback`.
   */
  value: number | bigint | string | null | undefined;
  /** Shortens a large number: 1.3M. Default `false`. */
  compact?: boolean | undefined;
  /** Writes a fraction as a percentage: 0.42 is 42%. Default `false`. */
  percent?: boolean | undefined;
  /**
   * A unit by its name in Intl, such as `"kilometer"`, `"celsius"` or `"kilometer-per-hour"`. One that
   * Intl doesn't know, such as `"kWh"`, is written as it is.
   */
  unit?: string | undefined;
  /** Takes a number of bytes: `"decimal"` counts in 1,000 (kB, MB), `"binary"` in 1,024 (KiB, MiB). */
  bytes?: "decimal" | "binary" | undefined;
  /** Writes a plus before what is above zero. Default `false`. */
  signed?: boolean | undefined;
  /** How many decimals: exactly so many, or `[least, most]`. Default: up to 3, none with `percent`, up to 1 with `bytes`. */
  decimals?: number | readonly [least: number, most: number] | undefined;
  /** Any other option of Intl.NumberFormat. The props above win over it. */
  format?: Intl.NumberFormatOptions | undefined;
  /** Default: the visitor's, once the page is awake, and en-US until then. */
  locale?: Intl.LocalesArgument | undefined;
  /** Shown when there is no number. Default `"–"`. */
  fallback?: ReactNode | undefined;
  /**
   * What a screen reader reads in place of a shortened number or a unit. Default: the number in full
   * with the unit's long name. Null has it read what is seen.
   */
  label?: string | null | undefined;
  /** Draws the number from its parts, to style the decimals, the sign or the unit. */
  parts?: ((parts: Intl.NumberFormatPart[]) => ReactNode) | undefined;
}

export type NumberTextProps = NumberTextOwnProps & Omit<PartProps<"span">, "children">;

type Options = Intl.NumberFormatOptions;
type Locale = Intl.LocalesArgument;

const formatters = new Map<string, Intl.NumberFormat>();

/** Kept by locale and options: making one takes as long as writing a hundred numbers. */
function formatter(locale: Locale, options: Options): Intl.NumberFormat {
  const key = `${String(locale)} ${JSON.stringify(options)}`;
  let kept = formatters.get(key);
  if (!kept) {
    kept = new Intl.NumberFormat(locale, options);
    formatters.set(key, kept);
  }
  return kept;
}

const knownUnits = new Map<string, boolean>();

function isKnownUnit(unit: string): boolean {
  let known = knownUnits.get(unit);
  if (known === undefined) {
    try {
      known = Boolean(new Intl.NumberFormat("en", { style: "unit", unit }));
    } catch {
      known = false;
    }
    knownUnits.set(unit, known);
  }
  return known;
}

const byteUnits = ["byte", "kilobyte", "megabyte", "gigabyte", "terabyte", "petabyte"] as const;

/** Intl has no names for 1,024 bytes and its powers. */
const binaryUnits = ["", "KiB", "MiB", "GiB", "TiB", "PiB"] as const;

/** Intl's own name with an i where it has two letters, so that the French Mo becomes Mio. */
const binaryName = (short: string, step: number) =>
  /^[A-Za-z]{2}$/.test(short)
    ? `${short.charAt(0).toUpperCase()}i${short.charAt(1)}`
    : (binaryUnits[step] ?? short);

type Written = Pick<
  NumberTextOwnProps,
  "compact" | "percent" | "unit" | "bytes" | "signed" | "decimals" | "format"
>;

/** The number as it is seen, in parts, and as it is read. */
function write(
  value: number | bigint | string,
  locale: Locale,
  { compact, percent, unit, bytes, signed, decimals, format }: Written,
): { parts: Intl.NumberFormatPart[]; full: string } {
  // "negative" writes no minus before what is rounded to zero, and "exceptZero" no plus either.
  // (TypeScript has the first from ES2023 on.)
  const options: Options = { signDisplay: "negative" as "auto", ...format };
  if (signed) options.signDisplay = "exceptZero";
  if (compact) options.notation = "compact";
  if (decimals !== undefined) {
    const [least, most] = typeof decimals === "number" ? [decimals, decimals] : decimals;
    options.minimumFractionDigits = least;
    options.maximumFractionDigits = most;
  }

  let amount = value;
  let rename: ((unit: string) => string) | undefined;
  if (bytes) {
    const base = bytes === "binary" ? 1024 : 1000;
    const most = options.maximumFractionDigits ?? Math.max(1, options.minimumFractionDigits ?? 0);
    options.maximumFractionDigits = most;
    let size = Number(value);
    let step = 0;
    // Rounded first, or 999,950 bytes would be "1,000 kB".
    while (
      step < byteUnits.length - 1 &&
      Number.isFinite(size) &&
      Number(Math.abs(size).toFixed(step && most)) >= base
    ) {
      size /= base;
      step++;
    }
    amount = size;
    options.style = "unit";
    options.unit = byteUnits[step];
    delete options.notation;
    if (step === 0) {
      options.minimumFractionDigits = 0;
      options.maximumFractionDigits = 0;
      // The short name is "byte" in English, whatever the number.
      options.unitDisplay ??= "long";
    } else if (bytes === "binary") {
      rename = (short) => binaryName(short, step);
    }
  } else if (unit) {
    options.style = "unit";
    if (isKnownUnit(unit)) {
      options.unit = unit;
    } else {
      // Another unit holds its place, since that and the space beside it are the language's.
      options.unit = "megabyte";
      options.unitDisplay = "short";
      rename = () => unit;
    }
  } else if (percent) {
    options.style = "percent";
  }

  const partsOf = (chosen: Options) =>
    formatter(locale, chosen)
      // Any string that is a number is allowed, which TypeScript can't tell from others.
      .formatToParts(amount as number)
      .map((part) => {
        // Many screen readers skip the hyphen that Intl writes in English.
        if (part.type === "minusSign") return { ...part, value: part.value.replace("-", "\u2212") };
        return rename && part.type === "unit" ? { ...part, value: rename(part.value) } : part;
      });

  const parts = partsOf(options);
  // 0.00042 is not shortened by "compact", and in full it would be read as 0.
  const shortened = parts.some(({ type }) => type === "compact");
  const longUnit = options.style === "unit" && !rename;
  if (!shortened && !longUnit) return { parts, full: join(parts) };
  const read = { ...options };
  if (longUnit) read.unitDisplay = "long";
  if (shortened) {
    // The digits asked for are those of the short number.
    for (const key of [
      "notation",
      "minimumFractionDigits",
      "maximumFractionDigits",
      "minimumSignificantDigits",
      "maximumSignificantDigits",
    ] as const) {
      delete read[key];
    }
  }
  return { parts, full: join(partsOf(read)) };
}

const join = (parts: Intl.NumberFormatPart[]) => parts.map(({ value }) => value).join("");

/** A letter of Hebrew, Arabic, Persian or Urdu, not a digit. */
const rightToLeftLetter = /(?=\p{L})[\u0590-\u08ff]/u;

/** The value when it is a number, else null. */
function numberIn(value: NumberTextOwnProps["value"]): number | bigint | string | null {
  const bare = typeof value === "string" ? value.trim() : value;
  return bare == null || bare === "" || Number.isNaN(Number(bare)) ? null : bare;
}

/** A number, percentage, measure or file size as the reader's language writes it. */
export const NumberText = forwardRef<HTMLSpanElement, NumberTextProps>(function NumberText(
  {
    value,
    compact,
    percent,
    unit,
    bytes,
    signed,
    decimals,
    format,
    locale: ownLocale,
    fallback = "\u2013",
    label,
    parts: draw,
    ...props
  },
  ref,
) {
  const locale = useFormatLocale(ownLocale);
  const number = numberIn(value);
  let children: ReactNode = fallback;
  let hidden = false;
  // On its own from the text around: in a right-to-left line "12 km" would be "km 12".
  let dir = "auto";
  if (number !== null) {
    const written = write(number, locale, {
      compact,
      percent,
      unit,
      bytes,
      signed,
      decimals,
      format,
    });
    const seen = join(written.parts);
    // Before a sign Intl puts a left-to-right mark, which "auto" would take for the direction of it all.
    if (rightToLeftLetter.test(seen)) dir = "rtl";
    const read = label === undefined ? written.full : label;
    children = draw ? draw(written.parts) : seen;
    // A number in several elements would be read as several numbers.
    if (read && (draw || read !== seen)) {
      hidden = true;
      children = (
        <>
          <span data-slot="number-text-value" aria-hidden="true" suppressHydrationWarning>
            {children}
          </span>
          {/* Not selected, or both would be copied. */}
          <span
            data-slot="number-text-label"
            className="sr-only select-none"
            suppressHydrationWarning
          >
            {read}
          </span>
        </>
      );
    }
  }
  return usePart(
    "span",
    "number-text",
    cn("tabular-nums", number !== null && "whitespace-nowrap", hidden && "relative"),
    { ...props, children },
    ref as ForwardedRef<HTMLElement>,
    { dir, suppressHydrationWarning: true },
  );
});
