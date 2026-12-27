"use client";

import { cn } from "cn";
import { type ForwardedRef, forwardRef, type ReactNode } from "react";
import { type MoneySettings, useMoney } from "../../hooks/use-money.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { decimalParts } from "../../lib/decimal-text.js";
import { type MoneyAmount, percentOff, sumMoney } from "../../lib/money.js";
import { Badge } from "./badge.js";

/** An amount that may still be missing. Nothing is drawn then. */
type MaybeAmount = MoneyAmount | null | undefined;

/** What each part takes when it stands in no MoneyProvider, or has other settings than that. */
type PriceSettings = Pick<MoneySettings, "currency" | "locale" | "trimZeros">;

export interface PriceLabels {
  /** What a screen reader reads for a reduced price. Default "Now €20.00". */
  now: (price: string) => string;
  /** What it reads for the former one, whose line it can't see. Default "Was €25.00". */
  was: (price: string) => string;
  /** Default "From €20.00". */
  from: (price: string) => string;
  /** What is seen of a price with a period. Default "€12.00/month". */
  perShort: (price: string, period: string) => string;
  /** What a screen reader reads for it. Default "€12.00 per month". */
  per: (price: string, period: string) => string;
}

const defaultLabels: PriceLabels = {
  now: (price) => `Now ${price}`,
  was: (price) => `Was ${price}`,
  from: (price) => `From ${price}`,
  perShort: (price, period) => `${price}/${period}`,
  per: (price, period) => `${price} per ${period}`,
};

export interface PriceOwnProps extends PriceSettings {
  /** The price, as a number or as a text with a point: `19.99`, `"19.99"`. Null draws nothing. */
  value: MaybeAmount;
  /** The price before. It is shown only when it is higher than `value`. */
  was?: MaybeAmount | undefined;
  /** The upper end of a range. When it equals `value`, one price is shown. */
  to?: MaybeAmount | undefined;
  /** Says that this is the lowest of several: "From €20.00". With a `to` that is equal it says nothing. Default `false`. */
  from?: boolean | undefined;
  /** What the price is for, in one word: `"month"` writes "€12.00/month". */
  period?: string | undefined;
  /** What is shown for 0, but not after "From". `false` shows the amount. Default `"Free"`. */
  free?: string | false | undefined;
  /** Text of 14, 16 or 28px. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** The colour. A reduced price isn't coloured by itself: `"sale"` does it. Default `"default"`. */
  tone?: "default" | "sale" | "muted" | undefined;
  /** The words around the prices, for another language. */
  labels?: Partial<PriceLabels> | undefined;
}

export type PriceProps = PriceOwnProps & Omit<PartProps<"span">, "children">;

const sizeClasses = { sm: "text-sm", md: "text-base", lg: "text-[1.75rem] leading-tight" };
/** The former price, and the words beside the current one. */
const lesserClasses = { sm: "text-xs", md: "text-sm", lg: "text-base" };
const toneClasses = {
  default: "text-foreground",
  sale: "text-destructive",
  muted: "text-muted-foreground",
};

function isAmount(amount: MaybeAmount): amount is MoneyAmount {
  if (typeof amount === "number") return Number.isFinite(amount);
  return typeof amount === "string" && decimalParts(amount.trim()) !== null;
}

/** Seen by those who see and read by those who listen, where the two differ. */
function Words({ seen, read, children }: { seen: string; read: string; children?: ReactNode }) {
  if (seen === read) return <>{children ?? seen}</>;
  return (
    <>
      {/* Not selected, or both would be copied. */}
      <span data-slot="price-label" className="sr-only select-none" suppressHydrationWarning>
        {read}
      </span>
      <span data-slot="price-seen" aria-hidden="true" suppressHydrationWarning>
        {children ?? seen}
      </span>
    </>
  );
}

/**
 * A price in a line of text: one amount, a reduced one with the former beside it, a range, the lowest
 * of several, or one for each month.
 */
export const Price = forwardRef<HTMLElement, PriceProps>(function Price(
  {
    value,
    was,
    to,
    from = false,
    currency,
    locale,
    trimZeros,
    period,
    free = "Free",
    size = "md",
    tone = "default",
    labels,
    ...props
  },
  ref,
) {
  const { format, formatRange } = useMoney({ currency, locale, trimZeros }, "Price");
  const words = { ...defaultLabels, ...labels };
  let children: ReactNode = null;

  if (isAmount(value)) {
    const other = isAmount(to) ? to : value;
    const [low, high] = Number(other) < Number(value) ? [other, value] : [value, other];
    const lowest = format(low);
    const single = lowest === format(high);
    const isFrom = from && (single ? !isAmount(to) : true);
    const isFree = single && !isFrom && free !== false && Number(low) === 0 && Number(high) === 0;
    const amount = isFree ? free : isFrom || single ? lowest : formatRange(low, high);

    let [seen, read] = [amount, amount];
    if (period && !isFree) {
      [seen, read] = [words.perShort(seen, period), words.per(read, period)];
    }
    if (isFrom) [seen, read] = [words.from(seen), words.from(read)];

    const former =
      isAmount(was) && Number(was) > Number(isFrom ? low : high) ? format(was) : lowest;
    const isReduced = former !== lowest;
    if (isReduced && !isFrom) read = words.now(read);

    // The words come from one function, so that each language puts them where it wants. The amount is
    // looked up in them afterwards, and the word that touches it stays on its line.
    const at = seen.indexOf(amount);
    const before = seen.slice(0, Math.max(at, 0));
    const [joined = ""] = at < 0 ? [] : (seen.slice(at + amount.length).match(/^\S*/) ?? []);
    const after = at < 0 ? "" : seen.slice(at + amount.length + joined.length);
    const lesser = cn("font-normal text-muted-foreground", lesserClasses[size]);
    const aside = (text: string) =>
      text && (
        <span data-slot="price-words" className={lesser}>
          {text}
        </span>
      );
    // `auto`: on a page from right to left the two ends of a range would change places.
    children = (
      <>
        <span data-slot="price-current" dir="auto">
          <Words seen={seen} read={read}>
            {aside(before)}
            <span
              data-slot="price-amount"
              className={single || isFrom ? "whitespace-nowrap" : undefined}
              suppressHydrationWarning
            >
              {at < 0 ? seen : amount}
              {aside(joined)}
            </span>
            {aside(after)}
          </Words>
        </span>
        {isReduced && (
          <>
            {" "}
            <s
              data-slot="price-was"
              dir="auto"
              className={cn(lesser, "ms-[0.25em] whitespace-nowrap line-through")}
            >
              <Words seen={former} read={words.was(former)} />
            </s>
          </>
        )}
      </>
    );
  }

  const element = usePart(
    "span",
    "price",
    cn(
      // Holds the hidden words, which would otherwise escape a scrolling container.
      "[:where(&:has(.sr-only))]:relative",
      "font-semibold tabular-nums",
      sizeClasses[size],
      toneClasses[tone],
    ),
    { ...props, children },
    ref,
    { "data-size": size, "data-tone": tone },
  );
  return children && element;
});

export interface PriceGroupOwnProps {
  /**
   * `"stacked"` puts the unit price, the lowest price and the notes on lines of their own below the
   * price, `"inline"` behind it while there is room. Default `"inline"`.
   */
  layout?: "inline" | "stacked" | undefined;
}

export type PriceGroupProps = PriceGroupOwnProps & PartProps<"div">;

/** Lays a Price out with what belongs to it: PriceSaving, PriceUnit, PriceLowest and PriceNote. */
export const PriceGroup = forwardRef<HTMLDivElement, PriceGroupProps>(function PriceGroup(
  { layout = "inline", ...props },
  ref,
) {
  return usePart(
    "div",
    "price-group",
    cn(
      "flex min-w-0 flex-wrap items-baseline gap-x-2",
      layout === "stacked" ? "gap-y-0.5 *:data-price-line:basis-full" : "gap-y-1",
    ),
    props,
    ref as ForwardedRef<HTMLElement>,
    { "data-layout": layout },
  );
});

export interface PriceSavingOwnProps extends PriceSettings {
  /** The price now. */
  now: MaybeAmount;
  /** What the saving is reckoned from. Where the law asks for it, the lowest price of the last weeks. */
  was: MaybeAmount;
  /** Whether it says "Save 20%" or "Save €5.00". Per cents are rounded down. Default `"percent"`. */
  as?: "percent" | "amount" | undefined;
  /** The words around the saving. Default "Save 20%". */
  label?: ((saving: string) => string) | undefined;
}

export type PriceSavingProps = PriceSavingOwnProps & Omit<PartProps<"span">, "children">;

/** How much is saved, in a small chip. It draws nothing when nothing is. */
export const PriceSaving = forwardRef<HTMLElement, PriceSavingProps>(function PriceSaving(
  {
    now,
    was,
    as = "percent",
    label = (saving) => `Save ${saving}`,
    currency,
    locale,
    trimZeros,
    className,
    ...props
  },
  ref,
) {
  const money = useMoney({ currency, locale, trimZeros }, "PriceSaving");
  if (!isAmount(now) || !isAmount(was) || Number(was) <= Number(now)) return null;
  let saving: string;
  if (as === "amount") {
    const less = String(now).trim();
    const difference = money.currency
      ? sumMoney([was, less.startsWith("-") ? less.slice(1) : `-${less}`], money.currency)
      : Number(was) - Number(now);
    saving = Number(difference) > 0 ? money.format(difference) : "";
  } else {
    const percent = percentOff(now, was);
    saving = percent
      ? new Intl.NumberFormat(money.locale, { style: "percent" }).format(percent / 100)
      : "";
  }
  return (
    saving && (
      <Badge
        ref={ref}
        data-slot="price-saving"
        variant="secondary"
        className={cn("self-center bg-accent text-accent-foreground", className)}
        suppressHydrationWarning
        {...props}
      >
        {label(saving)}
      </Badge>
    )
  );
});

const lineClasses = "min-w-0 text-muted-foreground text-xs tabular-nums";

export type PriceUnitLabels = Pick<PriceLabels, "per" | "perShort">;

export interface PriceUnitOwnProps extends PriceSettings {
  /** The price of `per` units. It isn't worked out from another price. */
  value: MaybeAmount;
  /** How many units `value` is for. Default `1`. */
  per?: number | undefined;
  /** A unit by its name in Intl, such as `"gram"` or `"liter"`. Another word is written as it is. */
  unit: string;
  /** The words between price and measure: what is seen, and what a screen reader reads. */
  labels?: Partial<PriceUnitLabels> | undefined;
}

export type PriceUnitProps = PriceUnitOwnProps & Omit<PartProps<"span">, "children">;

/** "100 g" or "kg", or in full: "100 grams", "kilogram". */
function writeMeasure(
  per: number,
  unit: string,
  locale: Intl.LocalesArgument,
  unitDisplay: "short" | "long",
): string {
  let formatter: Intl.NumberFormat;
  try {
    formatter = new Intl.NumberFormat(locale, { style: "unit", unit, unitDisplay });
  } catch {
    // Intl throws for a unit that it doesn't know, such as a wash.
    const count = new Intl.NumberFormat(locale).format(per);
    return per === 1 ? unit : `${count}\u00a0${unit}`;
  }
  const parts = formatter.formatToParts(per);
  // Nobody writes "€24.00/1 kg".
  const written = per === 1 ? parts.filter(({ type }) => type === "unit") : parts;
  return written
    .map(({ value }) => value)
    .join("")
    .replace(/\s/g, "\u00a0");
}

/** What a hundred grams or a litre cost, so that packs of different sizes can be compared. */
export const PriceUnit = forwardRef<HTMLElement, PriceUnitProps>(function PriceUnit(
  { value, per = 1, unit, labels, currency, locale, trimZeros, ...props },
  ref,
) {
  const money = useMoney({ currency, locale, trimZeros }, "PriceUnit");
  const words = { ...defaultLabels, ...labels };
  const price = isAmount(value) ? money.format(value) : "";
  const element = usePart(
    "span",
    "price-unit",
    cn("[:where(&:has(.sr-only))]:relative", lineClasses),
    {
      ...props,
      children: price && (
        // On a page from right to left "€2.40/100 g" would be drawn as "g €2.40/100". In an element of
        // its own, since the line itself is aligned as the page is.
        <span data-slot="price-unit-text" dir="auto">
          <Words
            seen={words.perShort(price, writeMeasure(per, unit, money.locale, "short"))}
            read={words.per(price, writeMeasure(per, unit, money.locale, "long"))}
          />
        </span>
      ),
    },
    ref,
    { "data-price-line": "" },
  );
  return price ? element : null;
});

export interface PriceLowestOwnProps extends PriceSettings {
  /** The lowest price of the last `days` days, before the reduction. */
  value: MaybeAmount;
  /** Default `30`, as EU law has it. */
  days?: number | undefined;
  /** The sentence. Default "Lowest price in the last 30 days: €18.00". */
  label?: ((price: string, days: number) => string) | undefined;
}

export type PriceLowestProps = PriceLowestOwnProps & Omit<PartProps<"span">, "children">;

/** The lowest price of the last 30 days, which shops in the EU have to show beside a reduction. */
export const PriceLowest = forwardRef<HTMLElement, PriceLowestProps>(function PriceLowest(
  {
    value,
    days = 30,
    label = (price, days) => `Lowest price in the last ${days} days: ${price}`,
    currency,
    locale,
    trimZeros,
    ...props
  },
  ref,
) {
  const { format } = useMoney({ currency, locale, trimZeros }, "PriceLowest");
  const price = isAmount(value) ? format(value) : "";
  const element = usePart(
    "span",
    "price-lowest",
    lineClasses,
    { ...props, children: price && label(price, days) },
    ref,
    { "data-price-line": "", suppressHydrationWarning: true },
  );
  return price ? element : null;
});

export interface PriceNoteLabels {
  /** Default "incl. tax". */
  included: string;
  /** Default "excl. tax". */
  excluded: string;
}

export interface PriceNoteOwnProps {
  /** Words such as "plus delivery". Without any it says what the MoneyProvider says of the tax. */
  children?: ReactNode | undefined;
  /** The words for the tax. */
  labels?: Partial<PriceNoteLabels> | undefined;
}

export type PriceNoteProps = PriceNoteOwnProps & PartProps<"span">;

/** A few words beside a price, such as whether the tax is in it. */
export const PriceNote = forwardRef<HTMLElement, PriceNoteProps>(function PriceNote(
  { children, labels, ...props },
  ref,
) {
  const { tax } = useMoney();
  const words = { included: "incl. tax", excluded: "excl. tax", ...labels };
  const note = children ?? (tax && words[tax]);
  const element = usePart("span", "price-note", lineClasses, { ...props, children: note }, ref, {
    "data-price-line": "",
  });
  return note ? element : null;
});
