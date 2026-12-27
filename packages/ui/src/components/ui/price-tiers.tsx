"use client";

import { Radio as BaseRadio } from "@base-ui/react/radio";
import { cn } from "cn";
import { TrendingDownIcon } from "lucide-react";
import {
  type ForwardedRef,
  forwardRef,
  type HTMLAttributes,
  type ReactNode,
  useEffect,
  useRef,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { type MoneySettings, useMoney } from "../../hooks/use-money.js";
import { choiceClasses } from "../../lib/choice-styles.js";
import { compareDecimals, decimalParts } from "../../lib/decimal-text.js";
import { type MoneyAmount, minorDigits, percentOff, sumMoney } from "../../lib/money.js";
import { type TierCost, tieredCost, volumeCost } from "../../lib/pricing-math.js";
import { Badge } from "./badge.js";
import { RadioGroup, RadioGroupItem } from "./radio-group.js";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./table.js";

export interface PriceTier {
  /** The last quantity the step holds: with 49, the next one begins at 50. `null` for the last step. */
  upTo: number | null;
  /** The price of one, also of less than a cent, such as "0.0045". `null` says "Ask us". */
  unitAmount: MoneyAmount | null;
  /** Charged once as soon as the step is used. */
  flatAmount?: MoneyAmount | undefined;
  /** A few words more, such as "a full pallet". */
  label?: ReactNode | undefined;
}

export interface PriceTiersLabels {
  /** The name of the table, the list or the choice. Default "Prices by quantity". */
  name: string;
  /** The heads of the table. Default "Quantity", "Price each" and "You save". */
  quantity: string;
  price: string;
  saving: string;
  /** Default "10 to 49". */
  range: (from: string, to: string) => string;
  /** The last step. Default "50 or more". */
  orMore: (from: string) => string;
  /** A price outside the table. Default "€9.00 each". */
  each: (price: string) => string;
  /** The chip of `chips` and `cards`. Default "Save 10%". */
  save: (saving: string) => string;
  /** What a flat amount is. Default "plus €20.00 once". */
  flat: (price: string) => string;
  /** In place of a price that is `null`. Default "Ask us". */
  ask: string;
  /** What a screen reader hears after the step the quantity is in. Default "applies to your quantity". */
  current: string;
  /** Under the prices, how they are meant. */
  volume: string;
  graduated: string;
  /** Default "Total for 12: €108.00". `parts` is how it comes about, such as "10 × €10.00" and "2 × €9.00". */
  total: (total: { quantity: string; total: string; parts: readonly string[] }) => string;
  /** In place of the total when the quantity is below `min`. Default "From 10 up". */
  below: (min: string) => string;
  /** When the next step is near. Default "3 more and each costs €8.50". */
  hint: (next: {
    missing: string;
    from: string;
    price: string;
    mode: "volume" | "graduated";
  }) => string;
  /** When more would cost less in all. Default "50 would cost €425.00 in all, which is less". */
  cheaper: (next: { quantity: string; total: string }) => string;
}

const defaultLabels: PriceTiersLabels = {
  name: "Prices by quantity",
  quantity: "Quantity",
  price: "Price each",
  saving: "You save",
  range: (from, to) => `${from} to ${to}`,
  orMore: (from) => `${from} or more`,
  each: (price) => `${price} each`,
  save: (saving) => `Save ${saving}`,
  flat: (price) => `plus ${price} once`,
  ask: "Ask us",
  current: "applies to your quantity",
  volume: "The price of the step you reach holds for all of them.",
  graduated: "Each step's price holds for those within it, not for all.",
  total: ({ quantity, total, parts }) =>
    parts.length > 1
      ? `Total for ${quantity}: ${parts.join(" + ")} = ${total}`
      : `Total for ${quantity}: ${total}`,
  below: (min) => `From ${min} up`,
  hint: ({ missing, from, price, mode }) =>
    mode === "volume"
      ? `${missing} more and each costs ${price}`
      : `From ${from} on, each further one costs ${price}`,
  cheaper: ({ quantity, total }) => `${quantity} would cost ${total} in all, which is less`,
};

export interface PriceTiersOwnProps extends Pick<MoneySettings, "currency" | "locale"> {
  /** The steps, in any order. */
  tiers: readonly PriceTier[];
  /** How many are wanted: marks the step, and shows the total. */
  quantity?: number | undefined;
  /** Makes the steps pressable. It is called with the lowest quantity of the one that is chosen. */
  onQuantityChange?: ((quantity: number) => void) | undefined;
  /**
   * `"volume"`: the price of the step that is reached holds for all. `"graduated"`: each step's price
   * holds for those within it. The bills differ greatly. Default `"volume"`.
   */
  mode?: "volume" | "graduated" | undefined;
  /**
   * The least that can be ordered. By volume the first step begins there. Graduated steps count from
   * the first piece all the same, since each piece is charged at its own. Default `1`.
   */
  min?: number | undefined;
  /** What a saving is reckoned from. Default: the price of the first step. */
  basePrice?: MoneyAmount | undefined;
  /** Default `"percent"`. */
  showSaving?: "percent" | "amount" | "none" | undefined;
  /** Says when a few more bring the next price, or cost less in all. Default `true`. */
  hint?: boolean | undefined;
  /** Writes a quantity with its unit, "12 boxes". Default: the number alone. */
  unit?: ((quantity: number, written: string) => string) | undefined;
  /** A table, small frames in a row, or cards of one size. Default `"table"`. */
  variant?: "table" | "chips" | "cards" | undefined;
  /** Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** The words, for another language. */
  labels?: Partial<PriceTiersLabels> | undefined;
}

export type PriceTiersProps = PriceTiersOwnProps &
  Omit<HTMLAttributes<HTMLDivElement>, keyof PriceTiersOwnProps | "children">;

interface Step extends PriceTier {
  from: number;
}

/** The steps from the lowest up, each with its first quantity. What ends before `first` is left out. */
function stepsOf(tiers: readonly PriceTier[], first: number): Step[] {
  let from = first;
  return [...tiers]
    .sort((a, b) => (a.upTo ?? Infinity) - (b.upTo ?? Infinity) || 0)
    .filter(({ upTo }) => (upTo ?? Infinity) >= first)
    .map((tier) => {
      const step = { ...tier, from };
      from = (tier.upTo ?? Infinity) + 1;
      return step;
    });
}

/** Wholesale has prices of a fraction of a cent. They keep their digits, up to six. */
function digitsOf(amount: MoneyAmount, currency: string): number {
  const fraction = decimalParts(String(amount).trim())?.fraction.slice(0, 6) ?? "";
  return Math.max(minorDigits(currency), fraction.replace(/0{1,6}$/, "").length);
}

const isCharged = (amount: MoneyAmount | undefined) => amount !== undefined && Number(amount) !== 0;

/**
 * How the price falls with the number, which step a quantity is in, and what it comes to. `className`,
 * `ref` and the rest of the props go to the element around it.
 */
export const PriceTiers = forwardRef<HTMLDivElement, PriceTiersProps>(function PriceTiers(
  {
    tiers,
    quantity: givenQuantity,
    onQuantityChange,
    mode = "volume",
    min = 1,
    basePrice,
    showSaving = "percent",
    hint = true,
    unit,
    variant = "table",
    size = "md",
    currency: ownCurrency,
    locale: ownLocale,
    labels,
    className,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy,
    ...props
  },
  ref,
) {
  const money = useMoney({ currency: ownCurrency, locale: ownLocale }, "PriceTiers");
  const { announce, region } = useAnnounce({ delay: 1000 });
  const words = { ...defaultLabels, ...labels };
  const { currency, locale } = money;

  const numbers = new Intl.NumberFormat(locale);
  const count = (number: number) => numbers.format(number);
  const measure = (number: number) => unit?.(number, count(number)) ?? count(number);
  const write = (amount: MoneyAmount) =>
    money.format(amount, currency ? { digits: digitsOf(amount, currency) } : {});

  const steps = stepsOf(tiers, mode === "graduated" ? 1 : min);
  const quantity =
    givenQuantity === undefined || !Number.isFinite(givenQuantity)
      ? undefined
      : Math.floor(givenQuantity);
  const at =
    quantity === undefined || quantity < min
      ? -1
      : steps.findIndex(({ from, upTo }) => quantity >= from && quantity <= (upTo ?? Infinity));
  const current = steps[at];

  /** `null` when a price that it takes isn't known. */
  const costOf = (wanted: number): TierCost | null => {
    const step = steps.find(({ upTo }) => wanted <= (upTo ?? Infinity));
    if (!step || !currency) return null;
    const used = mode === "volume" ? [step] : steps.filter(({ from }) => from <= wanted);
    if (used.some(({ unitAmount }) => unitAmount === null)) return null;
    const known = steps.map(({ upTo, unitAmount, flatAmount }) => ({
      upTo,
      unitAmount: unitAmount ?? 0,
      flatAmount,
    }));
    // A list may end at the most that can be had. The sums want to know what comes after.
    if (known.at(-1)?.upTo !== null) known.push({ upTo: null, unitAmount: 0, flatAmount: 0 });
    return (mode === "volume" ? volumeCost : tieredCost)(wanted, known, currency);
  };

  const base = basePrice ?? steps.find(({ unitAmount }) => unitAmount !== null)?.unitAmount;
  const savingOf = ({ unitAmount, flatAmount }: Step): string | null => {
    // With an amount on top, the price of one alone would promise too much.
    if (showSaving === "none" || unitAmount === null || isCharged(flatAmount)) return null;
    if (base === undefined || base === null || Number(unitAmount) >= Number(base)) return null;
    if (showSaving === "amount") {
      if (!currency) return null;
      const digits = Math.max(digitsOf(base, currency), digitsOf(unitAmount, currency));
      return write(sumMoney([base, `-${String(unitAmount).trim()}`], currency, digits));
    }
    const percent = percentOff(unitAmount, base);
    return percent === null
      ? null
      : new Intl.NumberFormat(locale, { style: "percent" }).format(percent / 100);
  };

  const rows = steps.map((step) => {
    const { from, upTo, unitAmount, flatAmount, label } = step;
    return {
      from,
      label,
      isCurrent: step === current,
      range:
        upTo === null
          ? words.orMore(count(from))
          : upTo === from
            ? count(from)
            : words.range(count(from), count(upTo)),
      price: unitAmount === null ? null : write(unitAmount),
      flat: isCharged(flatAmount) ? words.flat(write(flatAmount as MoneyAmount)) : null,
      saving: savingOf(step),
    };
  });
  const saves = rows.some(({ saving }) => saving);

  const cost = current && quantity !== undefined ? costOf(quantity) : null;
  let total: string | null = null;
  if (quantity !== undefined && quantity < min) {
    total = words.below(measure(min));
  } else if (quantity !== undefined && cost) {
    const parts = cost.lines.flatMap(({ quantity, unitAmount, flatAmount }) => [
      `${count(quantity)}\u00a0×\u00a0${write(unitAmount)}`,
      ...(isCharged(flatAmount) ? [write(flatAmount as MoneyAmount)] : []),
    ]);
    total = words.total({ quantity: measure(quantity), total: write(cost.total), parts });
  }

  let advice: string | null = null;
  if (hint && quantity !== undefined && current && cost) {
    const cheaper =
      mode === "volume" &&
      steps.slice(at + 1).find(({ from }) => {
        const more = costOf(from);
        return more && compareDecimals(more.total, cost.total) < 0;
      });
    const next = steps[at + 1];
    if (cheaper) {
      const more = costOf(cheaper.from)?.total ?? 0;
      advice = words.cheaper({ quantity: measure(cheaper.from), total: write(more) });
    } else if (
      next &&
      next.unitAmount !== null &&
      Number(next.unitAmount) < Number(current.unitAmount) &&
      // Further off it would be no hint but a push.
      next.from - quantity <= quantity / 2
    ) {
      advice = words.hint({
        missing: count(next.from - quantity),
        from: count(next.from),
        price: write(next.unitAmount),
        mode,
      });
    }
  }

  // For another quantity only: what is there when the page opens is read in its place.
  const said = useRef(quantity);
  useEffect(() => {
    if (said.current === quantity) return;
    said.current = quantity;
    announce(advice ?? "");
  }, [quantity, advice, announce]);

  const canChoose = onQuantityChange !== undefined;
  const naming = ariaLabelledBy
    ? { "aria-labelledby": ariaLabelledBy }
    : { "aria-label": ariaLabel ?? words.name };
  const badge = (saving: string) => (
    <Badge
      variant="secondary"
      className="bg-accent text-accent-foreground"
      suppressHydrationWarning
    >
      {saving}
    </Badge>
  );
  const choiceOf = ({ range, price, flat, saving }: (typeof rows)[number]) =>
    [range, price === null ? words.ask : words.each(price), flat, saving && words.save(saving)]
      .filter(Boolean)
      .join(", ");
  const currentWords = (
    <span data-slot="price-tiers-current" className="sr-only">
      {words.current}
    </span>
  );

  let drawing: ReactNode;
  if (rows.length < 2) {
    const [only] = rows;
    drawing = only && (
      <p data-slot="price-tiers-only" className="m-0 font-semibold tabular-nums">
        {only.price === null ? words.ask : words.each(only.price)}
        {only.flat && <> {only.flat}</>}
      </p>
    );
  } else if (variant === "table") {
    drawing = (
      <Table size={size} {...naming}>
        <TableHeader>
          <TableRow>
            <TableHead scope="col" className="whitespace-normal">
              {words.quantity}
            </TableHead>
            <TableHead scope="col" numeric className="whitespace-normal">
              {words.price}
            </TableHead>
            {saves && (
              <TableHead scope="col" numeric className="whitespace-normal">
                {words.saving}
              </TableHead>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow
              key={row.from}
              data-selected={row.isCurrent ? "" : undefined}
              // The whole row presses its radio button, whose surface lies over it.
              className={cn(
                canChoose &&
                  "relative not-data-selected:hover:bg-muted/50 has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:outline-ring",
              )}
            >
              <TableCell
                render={<th scope="row" />}
                className={cn(
                  "text-start font-normal tabular-nums",
                  !canChoose && "relative",
                  row.isCurrent &&
                    "font-medium before:absolute before:inset-y-0 before:start-0 before:border-primary before:border-s-3 before:content-['']",
                )}
              >
                <span data-slot="price-tiers-range" className="inline-flex items-center gap-2.5">
                  {canChoose && (
                    <RadioGroupItem
                      value={row.from}
                      aria-label={choiceOf(row)}
                      className="after:absolute after:inset-0 after:cursor-(--glowyx-cursor-action,pointer) after:content-[''] [&:focus-visible]:ring-0 [&:focus-visible]:ring-offset-0"
                      suppressHydrationWarning
                    />
                  )}
                  <span>
                    <span
                      data-slot="price-tiers-numbers"
                      // On a page from right to left "1 to 9" would be drawn as "to 9 1".
                      dir="auto"
                      className="whitespace-nowrap"
                      suppressHydrationWarning
                    >
                      {row.range}
                    </span>
                    {row.label && (
                      <span
                        data-slot="price-tiers-label"
                        className="block font-normal text-muted-foreground text-xs"
                      >
                        {row.label}
                      </span>
                    )}
                  </span>
                </span>
                {row.isCurrent && !canChoose && <> {currentWords}</>}
              </TableCell>
              <TableCell
                numeric
                className={cn(row.isCurrent && "font-medium")}
                suppressHydrationWarning
              >
                {row.price ?? words.ask}
                {row.flat && (
                  <span
                    data-slot="price-tiers-flat"
                    className="block font-normal text-muted-foreground text-xs"
                  >
                    {row.flat}
                  </span>
                )}
              </TableCell>
              {saves && <TableCell numeric>{row.saving && badge(row.saving)}</TableCell>}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    );
  } else {
    const isCard = variant === "cards";
    const frames = rows.map((row) => {
      const look = cn(
        choiceClasses.surface,
        choiceClasses.selected,
        canChoose ? choiceClasses.states : "cursor-auto",
        "flex-col tabular-nums",
        isCard
          ? [choiceClasses.size[size], "gap-1"]
          : ["gap-0", size === "sm" ? "px-2.5 py-1 text-xs" : "px-3 py-1.5 text-sm"],
      );
      const content = (
        <>
          <span
            data-slot="price-tiers-range"
            dir="auto"
            className={cn("self-start text-muted-foreground", isCard && "text-[0.8125rem]")}
            suppressHydrationWarning
          >
            {row.range}
          </span>
          <span
            data-slot="price-tiers-price"
            className={cn("font-semibold", isCard && (size === "sm" ? "text-base" : "text-lg"))}
            suppressHydrationWarning
          >
            {row.price ?? words.ask}
          </span>
          {[row.flat, row.label].map(
            (text, i) =>
              text && (
                <span
                  key={i === 0 ? "flat" : "label"}
                  data-slot={i === 0 ? "price-tiers-flat" : "price-tiers-label"}
                  className="text-muted-foreground text-xs"
                >
                  {text}
                </span>
              ),
          )}
          {row.saving && isCard && badge(words.save(row.saving))}
          {row.saving && !isCard && (
            <span data-slot="price-tiers-saving" className="text-xs" suppressHydrationWarning>
              {words.save(row.saving)}
            </span>
          )}
        </>
      );
      const mark = {
        "data-slot": "price-tiers-step",
        "data-selected": row.isCurrent ? "" : undefined,
        className: look,
      };
      return canChoose ? (
        <BaseRadio.Root
          key={row.from}
          value={row.from}
          aria-label={choiceOf(row)}
          suppressHydrationWarning
          {...mark}
        >
          {content}
        </BaseRadio.Root>
      ) : (
        <li key={row.from} {...mark}>
          {content}
          {row.isCurrent && currentWords}
        </li>
      );
    });
    const layout = isCard
      ? "grid grid-cols-[repeat(auto-fill,minmax(min(100%,8.5rem),1fr))] gap-(--glowyx-price-tiers-gap,--spacing(3))"
      : "flex flex-row flex-wrap gap-(--glowyx-price-tiers-gap,--spacing(2))";
    drawing = canChoose ? (
      <div data-slot="price-tiers-steps" className={layout}>
        {frames}
      </div>
    ) : (
      <ul data-slot="price-tiers-steps" className={cn("m-0 list-none p-0", layout)} {...naming}>
        {frames}
      </ul>
    );
  }

  return (
    <div
      ref={ref as ForwardedRef<HTMLDivElement>}
      data-slot="price-tiers"
      data-variant={variant}
      data-size={size}
      data-mode={mode}
      className={cn(
        "relative flex w-full min-w-0 flex-col gap-3 text-foreground",
        size === "sm" ? "text-[0.8125rem]" : "text-sm",
        className,
      )}
      {...props}
    >
      {canChoose && rows.length > 1 ? (
        <RadioGroup<number | null>
          {...naming}
          value={current?.from ?? null}
          onValueChange={(from) => {
            if (from !== null) onQuantityChange(Math.max(from, min));
          }}
          className="gap-0"
        >
          {drawing}
        </RadioGroup>
      ) : (
        drawing
      )}
      {(rows.length > 1 || total) && (
        <div data-slot="price-tiers-summary" className="flex min-w-0 flex-col gap-1">
          {total && (
            <p data-slot="price-tiers-total" className="m-0 font-medium tabular-nums">
              <span dir="auto" suppressHydrationWarning>
                {total}
              </span>
            </p>
          )}
          {rows.length > 1 && (
            <p data-slot="price-tiers-mode" className="m-0 text-muted-foreground">
              {words[mode]}
            </p>
          )}
          {advice && (
            <p
              data-slot="price-tiers-hint"
              className="m-0 flex items-start gap-1.5 text-muted-foreground"
            >
              <TrendingDownIcon
                aria-hidden="true"
                data-slot="price-tiers-hint-icon"
                className="mt-[calc((1lh-1rem)/2)] size-4 shrink-0 rtl:-scale-x-100"
              />
              <span
                data-slot="price-tiers-advice"
                dir="auto"
                className="min-w-0"
                suppressHydrationWarning
              >
                {advice}
              </span>
            </p>
          )}
        </div>
      )}
      {region}
    </div>
  );
});
