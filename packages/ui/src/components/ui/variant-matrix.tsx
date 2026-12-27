"use client";

import { cn } from "cn";
import { TriangleAlertIcon } from "lucide-react";
import {
  type ClipboardEvent,
  type FocusEvent,
  type ForwardedRef,
  forwardRef,
  type HTMLAttributes,
  type KeyboardEvent,
  memo,
  type RefObject,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { type MoneySettings, useMoney } from "../../hooks/use-money.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { parseDecimal } from "../../lib/decimal-text.js";
import { fieldClasses } from "../../lib/field-styles.js";
import { multiplyMoney, sumMoney } from "../../lib/money.js";
import { parseTsv } from "../../lib/table-file.js";
import { findVariant, type ProductOption, type ProductVariant } from "../../lib/variant-options.js";
import { FormValue } from "./form-value.js";
import { type PriceTier, PriceTiers, type PriceTiersLabels } from "./price-tiers.js";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "./table.js";

/** One thing in the stock, such as a blue shirt in M. */
export interface VariantMatrixVariant extends ProductVariant {
  /** How many there are. More can be typed, and is told and not sent. Without it there is no limit. */
  stock?: number | undefined;
  /** The most that one order takes, whatever the stock. */
  max?: number | undefined;
  /** The least that is sold, once there is any. */
  min?: number | undefined;
  /** How many a pack holds: only whole packs are sold. Default `1`. */
  step?: number | undefined;
}

/** How many of each variant, by its id. What isn't there is 0. */
export type VariantMatrixValue = Readonly<Record<string, number>>;

export interface VariantMatrixChange {
  /**
   * Typed, changed by Alt and an arrow key, pasted from a spreadsheet, or put right to whole packs or
   * the least when the cell was left.
   */
  reason: "input" | "step" | "paste" | "round";
  /** The variants whose numbers changed. */
  ids: readonly string[];
  event: Event;
}

export interface VariantMatrixLabels {
  /** The name of the table without a Field or an `aria-label`. Default "Quantities". */
  name: string;
  /** The head of the one column that a single option has. Default "Quantity". */
  quantity: string;
  /** The head of the sums. Default "Total". */
  total: string;
  /** The name of a cell: "Blue, M, quantity, 14 in stock". `details` is what stands under the number. */
  cell: (cell: { options: readonly string[]; details: readonly string[] }) => string;
  /** Default "14 in stock". */
  stock: (stock: string) => string;
  /** Default "Sold out". */
  soldOut: string;
  /** What a screen reader reads in a hatched cell. Default "Not made". */
  missing: string;
  /** Default "packs of 6". */
  pack: (step: string) => string;
  /** Under the table, when all come in the same pack. Default "Sold in packs of 6." */
  packs: (step: string) => string;
  /** Default "at least 12". */
  least: (min: string) => string;
  /** In place of the stock under a number that is too high. Default "Only 14". */
  only: (limit: string) => string;
  /** Under the table, for such a number. Default "Blue, M: 20 asked for, 14 in stock." */
  above: (above: {
    name: string;
    quantity: string;
    limit: string;
    /** `"max"` when there would be more, and an order takes no more than that. */
    reason: "stock" | "max";
  }) => string;
  /** After three of them. Default "5 more are above what can be ordered." */
  aboveMore: (count: number) => string;
  /** When a number was put right. Default "Blue, M: changed to 12, as it comes in packs of 6." */
  rounded: (rounded: { name: string; quantity: string; step: string | null }) => string;
  /** Default "12 numbers pasted. 3 left out: no number, or no cell for it." */
  pasted: (pasted: { count: number; leftOut: number; rounded: number }) => string;
  /** Said once the numbers rest. Default "Total: 140 pieces, €1,264.00". */
  sum: (sum: { count: number; quantity: string; money: string | null }) => string;
}

const defaultLabels: VariantMatrixLabels = {
  name: "Quantities",
  quantity: "Quantity",
  total: "Total",
  cell: ({ options, details }) => [...options, "quantity", ...details].join(", "),
  stock: (stock) => `${stock} in stock`,
  soldOut: "Sold out",
  missing: "Not made",
  pack: (step) => `packs of ${step}`,
  packs: (step) => `Sold in packs of ${step}.`,
  least: (min) => `at least ${min}`,
  only: (limit) => `Only ${limit}`,
  above: ({ name, quantity, limit, reason }) =>
    `${name}: ${quantity} asked for, ${limit} ${reason === "stock" ? "in stock" : "at most"}.`,
  aboveMore: (count) => `${count} more ${count === 1 ? "is" : "are"} above what can be ordered.`,
  rounded: ({ name, quantity, step }) =>
    step === null
      ? `${name}: changed to ${quantity}, the least that is sold.`
      : `${name}: changed to ${quantity}, as it comes in packs of ${step}.`,
  pasted: ({ count, leftOut, rounded }) =>
    [
      `${count} ${count === 1 ? "number" : "numbers"} pasted.`,
      rounded > 0 && `${rounded} changed to whole packs or the least.`,
      leftOut > 0 && `${leftOut} left out: no number, or no cell for it.`,
    ]
      .filter(Boolean)
      .join(" "),
  sum: ({ count, quantity, money }) =>
    `Total: ${quantity} ${count === 1 ? "piece" : "pieces"}${money ? `, ${money}` : ""}`,
};

export interface VariantMatrixOwnProps extends Pick<MoneySettings, "currency" | "locale"> {
  /**
   * One to three things to choose about the product. The first goes across, the second down, and a third
   * makes groups of rows. One alone is a list.
   */
  options: readonly ProductOption[];
  /** Everything that is made. A combination without a variant is hatched and has no input. */
  variants: readonly VariantMatrixVariant[];
  /** How many of each, when you control it. */
  value?: VariantMatrixValue | undefined;
  /** How many of each at the start, and after a form's reset. */
  defaultValue?: VariantMatrixValue | undefined;
  /** Runs with each number that is typed or pasted. Variants with 0 aren't in the value. */
  onValueChange?: ((value: VariantMatrixValue, details: VariantMatrixChange) => void) | undefined;
  /** Runs when a changed cell is left, and after pasting or a step by Alt and an arrow: the moment to save. */
  onValueCommitted?: ((value: VariantMatrixValue) => void) | undefined;
  /**
   * Gets the cells copied from a spreadsheet, row by row, before they are filled in. Return others, such
   * as without the heads, or `null` to fill in nothing.
   */
  onPasteCells?:
    | ((cells: readonly (readonly string[])[]) => readonly (readonly string[])[] | null)
    | undefined;
  /** Shows how many there are under each number. Default `true`. */
  showStock?: boolean | undefined;
  /** Shows the price of one under each number. Default `false`. */
  showPrice?: boolean | undefined;
  /** Adds the sums of each row, each column and all, in pieces and in money. Default `true`. */
  totals?: boolean | undefined;
  /** Prices the sum of all pieces by steps, in place of the variants' own prices. */
  tiers?: readonly PriceTier[] | undefined;
  /** How the steps are meant, as in PriceTiers. Default `"volume"`. */
  mode?: "volume" | "graduated" | undefined;
  /** The most height the table takes. It then scrolls, and its head and first column stay. */
  maxHeight?: number | string | undefined;
  /** The height of the inputs, 32 or 40px. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** The name in the form's data. Each number is sent as one entry, `id:quantity`. */
  name?: string | undefined;
  /** The id of a form that isn't around it. */
  form?: string | undefined;
  /** At least one piece has to be ordered. Default `false`. */
  required?: boolean | undefined;
  disabled?: boolean | undefined;
  /** Shows the numbers without inputs, for an order that is finished. They are still sent. */
  readOnly?: boolean | undefined;
  /** The words, for another language. */
  labels?: Partial<VariantMatrixLabels> | undefined;
  /** The words of the steps' prices. */
  tierLabels?: Partial<PriceTiersLabels> | undefined;
}

export type VariantMatrixProps = VariantMatrixOwnProps &
  Omit<HTMLAttributes<HTMLDivElement>, keyof VariantMatrixOwnProps | "children">;

type OptionValue = ProductOption["values"][number];

interface Cell {
  /** `undefined` when it isn't made. */
  variant: VariantMatrixVariant | undefined;
  /** What it is called: the group, the row, the column. */
  options: readonly string[];
  /** The head of its column, for the list on a phone. `null` when there is only one column. */
  head: OptionValue | null;
}
interface Row {
  key: string;
  head: OptionValue;
  cells: readonly Cell[];
}
interface Section {
  key: string;
  head: OptionValue | null;
  rows: readonly Row[];
}

const NOTHING: VariantMatrixValue = {};
/** So many numbers that are too high have a line of their own. */
const PROBLEMS = 3;
/** What a spreadsheet puts behind the last cell. Tried from the first sign of a row, not from each. */
const lastBreaks = /(?<![\r\n])[\r\n]+$/;

const labelOf = ({ label, value }: OptionValue) => label ?? value;

function sectionsOf(
  options: readonly ProductOption[],
  variants: readonly VariantMatrixVariant[],
): Section[] {
  const [first, second, third] = options;
  if (!first) return [];
  const across = second ? first : undefined;
  const down = second ?? first;
  return (third?.values ?? [null]).map((group) => ({
    key: group?.value ?? "",
    head: group,
    rows: down.values.map((head) => ({
      key: head.value,
      head,
      cells: (across?.values ?? [null]).map((column) => ({
        variant: findVariant(variants, {
          [down.name]: head.value,
          ...(across && column && { [across.name]: column.value }),
          ...(third && group && { [third.name]: group.value }),
        }),
        options: [group, head, column].flatMap((each) => (each ? [labelOf(each)] : [])),
        head: column,
      })),
    })),
  }));
}

const stepOf = ({ step = 1 }: VariantMatrixVariant) => Math.max(1, Math.floor(step) || 1);
/** The least that is sold, in whole packs. */
const leastOf = (variant: VariantMatrixVariant) => {
  const step = stepOf(variant);
  return Math.max(step, Math.ceil((variant.min ?? 0) / step) * step);
};
const stockOf = ({ stock, available }: VariantMatrixVariant) =>
  available === false ? 0 : stock === undefined ? Infinity : Math.max(0, stock);
const limitOf = (variant: VariantMatrixVariant) =>
  Math.min(stockOf(variant), variant.max ?? Infinity);

/** Whole packs, and at least the least. Up, but down when a pack more isn't there. */
function putRight(quantity: number, variant: VariantMatrixVariant): number {
  if (quantity <= 0) return 0;
  const step = stepOf(variant);
  const least = leastOf(variant);
  const up = Math.max(least, Math.ceil(quantity / step) * step);
  const limit = limitOf(variant);
  return up > limit && quantity <= limit && up - step >= least ? up - step : up;
}

/** A dot of the option's colour, or of its colours side by side. */
function Dot({ color }: { color: OptionValue["color"] }) {
  if (!color?.length) return null;
  const colors = typeof color === "string" ? [color] : color;
  const part = 100 / colors.length;
  const stops = colors.map((each, i) => `${each} ${part * i}% ${part * (i + 1)}%`);
  return (
    <span
      aria-hidden="true"
      data-slot="variant-matrix-dot"
      className="size-3 shrink-0 rounded-full border border-foreground/25 forced-color-adjust-none print:[print-color-adjust:exact]"
      style={{ background: `linear-gradient(90deg, ${stops.join(", ")})` }}
    />
  );
}

function Head({ head }: { head: OptionValue }) {
  return (
    <span data-slot="variant-matrix-head" className="inline-flex min-w-0 items-center gap-2">
      <Dot color={head.color} />
      <span data-slot="variant-matrix-head-text" className="wrap-break-word min-w-0">
        {labelOf(head)}
      </span>
    </span>
  );
}

/**
 * On a phone a table with many columns is a list: each row a group with its sizes below each other. The
 * elements stay the same, so what has the focus keeps it and the server needn't know the width. Their
 * roles are written out, since a browser forgets them when a table is drawn as blocks.
 */
const listClasses = {
  block: "@max-md/variant-matrix:block",
  head: "@max-md/variant-matrix:hidden",
  row: "@max-md/variant-matrix:block @max-md/variant-matrix:pt-3 @max-md/variant-matrix:pb-2",
  rowHead:
    "@max-md/variant-matrix:static @max-md/variant-matrix:block @max-md/variant-matrix:h-auto @max-md/variant-matrix:max-w-none @max-md/variant-matrix:border-0! @max-md/variant-matrix:ps-3 @max-md/variant-matrix:pb-1 @max-md/variant-matrix:font-semibold @max-md/variant-matrix:after:hidden",
  cell: "@max-md/variant-matrix:flex @max-md/variant-matrix:items-start @max-md/variant-matrix:justify-between @max-md/variant-matrix:gap-3 @max-md/variant-matrix:border-0! @max-md/variant-matrix:py-1 @max-md/variant-matrix:ps-3 @max-md/variant-matrix:pe-3",
  label: "@max-md/variant-matrix:inline-flex",
  box: "@max-md/variant-matrix:w-28 @max-md/variant-matrix:shrink-0",
  end: "@max-md/variant-matrix:text-end",
  input:
    "@max-md/variant-matrix:border-input @max-md/variant-matrix:bg-background @max-md/variant-matrix:shadow-xs",
};
type ListClasses = Partial<typeof listClasses>;

const hatched =
  "bg-[repeating-linear-gradient(135deg,--theme(--color-foreground/14%)_0_1px,transparent_1px_6px)]";

/** What the rows need, the same object until something in it changes. */
interface Look {
  words: VariantMatrixLabels;
  count: (quantity: number) => string;
  /** The price of so many, written, or `null` when it isn't known. */
  sumOf: (variants: readonly VariantMatrixVariant[], value: VariantMatrixValue) => string | null;
  detailsOf: (variant: VariantMatrixVariant) => { shown: string[]; read: string[] };
  read: (text: string) => number | null;
  totals: boolean;
  readOnly: boolean;
  size: "sm" | "md";
  list: ListClasses;
  id: string;
  change: (id: string, quantity: number, reason: "input" | "step", event: Event) => void;
  settle: (cell: Cell, quantity: number, event: Event) => void;
  paste: (variant: VariantMatrixVariant, text: string, event: Event) => void;
  move: (from: HTMLInputElement, by: 1 | -1) => void;
}

interface QuantityProps {
  cell: Cell & { variant: VariantMatrixVariant };
  quantity: number;
  disabled: boolean;
  look: Look;
}

function Quantity({ cell, quantity, disabled, look }: QuantityProps) {
  const { variant } = cell;
  const { words, count, read, size, list } = look;
  const [typed, setTyped] = useState<string | null>(null);
  const limit = limitOf(variant);
  const isAbove = quantity > limit;
  const { shown, read: details } = look.detailsOf(variant);
  const detailId = `${look.id}-${variant.id}`.replace(/\s/g, "_");

  if (look.readOnly) {
    return (
      <span
        data-slot="variant-matrix-quantity"
        className={cn("block py-1.5 text-center", list.end)}
        suppressHydrationWarning
      >
        {quantity > 0 ? count(quantity) : ""}
      </span>
    );
  }

  const step = (by: 1 | -1, event: Event) => {
    const size = stepOf(variant);
    const from = (typed === null ? null : read(typed)) ?? quantity;
    const least = leastOf(variant);
    let next = by > 0 ? (Math.floor(from / size) + 1) * size : (Math.ceil(from / size) - 1) * size;
    if (next < least) next = by > 0 ? least : 0;
    // Above it one can type, to split it later. A key that goes on by itself stops there.
    if (by > 0 && next > limit) return;
    setTyped(null);
    if (next !== quantity) look.change(variant.id, next, "step", event);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const { key, altKey, ctrlKey, metaKey, shiftKey, currentTarget, nativeEvent } = event;
    if (nativeEvent.isComposing || ctrlKey || metaKey) return;
    const by = key === "ArrowUp" ? -1 : key === "ArrowDown" ? 1 : 0;
    if (key === "Enter") look.move(currentTarget, shiftKey ? -1 : 1);
    else if (by === 0) return;
    else if (altKey) step(by === 1 ? -1 : 1, nativeEvent);
    else look.move(currentTarget, by);
    // Enter goes on in the sheet. It would send a half-filled order.
    event.preventDefault();
  };

  return (
    <>
      <input
        type="text"
        inputMode="numeric"
        autoComplete="off"
        data-slot="variant-matrix-input"
        data-variant-id={variant.id}
        aria-label={words.cell({ options: cell.options, details })}
        aria-invalid={isAbove || undefined}
        aria-describedby={isAbove ? detailId : undefined}
        disabled={disabled}
        // Not out of use: a number that was there before it sold out has to be taken back.
        readOnly={limit === 0 && quantity === 0 && typed === null}
        value={typed ?? (quantity > 0 ? count(quantity) : "")}
        className={cn(
          "block w-full min-w-14 rounded-sm border border-transparent bg-transparent px-1.5 text-center text-foreground tabular-nums",
          "transition-[border-color,box-shadow] duration-150 motion-reduce:transition-none",
          "not-read-only:not-disabled:hover:border-input focus-visible:border-ring focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-inset",
          "aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive forced-colors:aria-invalid:border-2 forced-colors:aria-invalid:border-dashed",
          "read-only:cursor-default disabled:cursor-(--glowyx-cursor-disabled,not-allowed) disabled:opacity-50 forced-colors:disabled:text-[GrayText] forced-colors:disabled:opacity-100",
          "selection:bg-primary selection:text-primary-foreground",
          fieldClasses.text[size],
          fieldClasses.height[size],
          list.input,
        )}
        onFocus={(event) => event.currentTarget.select()}
        onChange={({ currentTarget, nativeEvent }) => {
          setTyped(currentTarget.value);
          const next = read(currentTarget.value);
          if (next !== null) look.change(variant.id, next, "input", nativeEvent);
        }}
        onBlur={({ nativeEvent }: FocusEvent) => {
          if (typed === null) return;
          setTyped(null);
          look.settle(cell, read(typed) ?? quantity, nativeEvent);
        }}
        onKeyDown={onKeyDown}
        onPaste={(event: ClipboardEvent<HTMLInputElement>) => {
          const text = event.clipboardData.getData("text/plain");
          // One number is typed text, which the browser puts where the caret is.
          if (!/[\t\n\r]/.test(text.replace(lastBreaks, ""))) return;
          event.preventDefault();
          setTyped(null);
          look.paste(variant, text, event.nativeEvent);
        }}
        suppressHydrationWarning
      />
      {(isAbove || shown.length > 0) && (
        <span
          id={detailId}
          data-slot="variant-matrix-details"
          className={cn(
            "block pb-1 text-center text-[0.6875rem] text-muted-foreground leading-4",
            disabled && "opacity-50 forced-colors:text-[GrayText] forced-colors:opacity-100",
          )}
        >
          {isAbove ? (
            <span
              data-slot="variant-matrix-only"
              className="inline-flex items-center gap-1 font-medium text-destructive"
            >
              <TriangleAlertIcon
                aria-hidden="true"
                data-slot="variant-matrix-only-icon"
                className="size-3 shrink-0"
              />
              <span data-slot="variant-matrix-only-text" dir="auto" suppressHydrationWarning>
                {limit === 0 ? words.soldOut : words.only(count(limit))}
              </span>
            </span>
          ) : (
            shown.map((text) => (
              <span
                key={text}
                dir="auto"
                data-slot="variant-matrix-detail"
                className="block"
                suppressHydrationWarning
              >
                {text}
              </span>
            ))
          )}
        </span>
      )}
    </>
  );
}

interface SumProps {
  slot: string;
  quantity: number;
  money: string | null;
  /** Shows the money alone, where the pieces stand beside it. */
  onlyMoney?: boolean | undefined;
  look: Look;
}

function Sum({ slot, quantity, money, onlyMoney = false, look }: SumProps) {
  return (
    <span
      data-slot={slot}
      className={cn("block whitespace-nowrap", quantity === 0 && "text-muted-foreground")}
      suppressHydrationWarning
    >
      {!onlyMoney && look.count(quantity)}
      {money !== null && quantity > 0 && (
        <span
          data-slot="variant-matrix-money"
          className={cn("block", !onlyMoney && "font-normal text-muted-foreground text-xs")}
          suppressHydrationWarning
        >
          {money}
        </span>
      )}
    </span>
  );
}

const madeIn = (cells: readonly Cell[]) => cells.flatMap(({ variant }) => variant ?? []);
const piecesOf = (variants: readonly VariantMatrixVariant[], value: VariantMatrixValue) =>
  variants.reduce((sum, { id }) => sum + (value[id] ?? 0), 0);

interface MatrixRowProps {
  row: Row;
  value: VariantMatrixValue;
  disabled: boolean;
  look: Look;
}

/** A row draws again only when one of its own numbers changes: a wholesale order may have a thousand. */
const MatrixRow = memo(
  function MatrixRow({ row, value, disabled, look }: MatrixRowProps) {
    const { words, list, size } = look;
    const made = madeIn(row.cells);
    const isList = row.cells.length === 1;
    return (
      <TableRow role="row" className={list.row}>
        <TableHead
          role="rowheader"
          scope="row"
          pin={isList ? undefined : "start"}
          className={cn(
            "max-w-40 whitespace-normal py-1.5 font-medium text-foreground",
            list.rowHead,
          )}
        >
          <Head head={row.head} />
        </TableHead>
        {row.cells.map(({ variant, ...cell }, column) => {
          const quantity = (variant && value[variant.id]) || 0;
          const key = cell.head?.value ?? "";
          return (
            <TableCell
              key={key}
              role="cell"
              data-column={column}
              data-filled={quantity > 0 ? "" : undefined}
              className={cn(
                "p-0.5 tabular-nums",
                !look.readOnly && "align-top",
                quantity > 0 && "bg-primary/8",
                quantity > 0 && variant && quantity > limitOf(variant) && "bg-destructive/8",
                !variant && cn("relative", hatched),
                list.cell,
              )}
            >
              {cell.head && list.label && (
                <span
                  aria-hidden="true"
                  data-slot="variant-matrix-label"
                  className={cn(
                    "hidden min-w-0 items-center text-muted-foreground",
                    look.readOnly ? "py-1.5" : size === "sm" ? "min-h-8" : "min-h-10",
                    list.label,
                  )}
                >
                  <Head head={cell.head} />
                </span>
              )}
              {variant ? (
                <span
                  data-slot="variant-matrix-box"
                  className={cn("block", isList && "mx-auto max-w-28", list.box)}
                >
                  <Quantity
                    cell={{ ...cell, variant }}
                    quantity={quantity}
                    disabled={disabled}
                    look={look}
                  />
                </span>
              ) : (
                <span data-slot="variant-matrix-missing" className="sr-only">
                  {words.missing}
                </span>
              )}
            </TableCell>
          );
        })}
        {look.totals && (
          <TableCell
            role="cell"
            numeric
            className={cn("bg-muted/40 py-2 text-foreground", list.cell)}
          >
            {list.label && (
              <span
                aria-hidden="true"
                data-slot="variant-matrix-label"
                className={cn("hidden text-muted-foreground", list.label)}
              >
                {words.total}
              </span>
            )}
            <Sum
              slot="variant-matrix-row-total"
              quantity={piecesOf(made, value)}
              money={look.sumOf(made, value)}
              onlyMoney={isList}
              look={look}
            />
          </TableCell>
        )}
      </TableRow>
    );
  },
  (last, next) =>
    last.row === next.row &&
    last.look === next.look &&
    last.disabled === next.disabled &&
    madeIn(next.row.cells).every(({ id }) => last.value[id] === next.value[id]),
);

/**
 * Tells the input that FormValue checks, which stands right after the frame, why the order can't be sent.
 * A component inside it, so that this comes before Base UI looks at a new value.
 */
function Validity({ frame, message }: { frame: RefObject<HTMLElement | null>; message: string }) {
  useIsomorphicLayoutEffect(() => {
    const checked = frame.current?.nextElementSibling;
    if (checked?.matches("input")) (checked as HTMLInputElement).setCustomValidity(message);
  });
  return null;
}

/**
 * Orders many variants of one product at once: a table with a number for each. `className`, `ref` and the
 * rest of the props go to the element around it, `aria-label`, `aria-labelledby` and `aria-describedby` to
 * the table.
 */
export const VariantMatrix = forwardRef<HTMLDivElement, VariantMatrixProps>(function VariantMatrix(
  {
    options,
    variants,
    value: valueProp,
    defaultValue = NOTHING,
    onValueChange,
    onValueCommitted,
    onPasteCells,
    showStock = true,
    showPrice = false,
    totals = true,
    tiers,
    mode,
    maxHeight,
    size = "md",
    currency: ownCurrency,
    locale: ownLocale,
    name,
    form,
    required,
    disabled,
    readOnly = false,
    labels,
    tierLabels,
    className,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy,
    "aria-describedby": ariaDescribedBy,
    ...props
  },
  forwardedRef,
) {
  const id = useId();
  const { key: resets, ref } = useFormReset(forwardedRef as ForwardedRef<HTMLDivElement>);
  const [value, setValue] = useResetValue(resets, valueProp, defaultValue);
  const [notice, setNotice] = useResetValue(resets, undefined, "");
  const money = useMoney({ currency: ownCurrency, locale: ownLocale }, "VariantMatrix");
  const notes = useAnnounce();
  const sums = useAnnounce({ delay: 1500 });
  const words = useMemo(() => ({ ...defaultLabels, ...labels }), [labels]);
  const { currency, locale } = money;
  const count = useMemo(() => {
    const numbers = new Intl.NumberFormat(locale);
    return (quantity: number) => numbers.format(quantity);
  }, [locale]);

  const frame = useRef<HTMLDivElement>(null);
  // What takes the focus when the form refuses the order: the number that is too high, or the first cell.
  const [focusRef] = useState<RefObject<HTMLElement | null>>(() => ({
    get current() {
      const find = (which: string) =>
        frame.current?.querySelector<HTMLElement>(`input[data-variant-id]${which}`) ?? null;
      return find("[aria-invalid=true]") ?? find("");
    },
  }));

  const sections = useMemo(() => sectionsOf(options, variants), [options, variants]);
  const cells = useMemo(
    () => sections.flatMap(({ rows }) => rows.flatMap((row) => row.cells)),
    [sections],
  );
  const made = useMemo(() => madeIn(cells), [cells]);
  const heads = sections[0]?.rows[0]?.cells.map(({ head }) => head) ?? [];
  const isPriced = !tiers && made.some(({ price }) => price !== undefined);
  // When all come in packs of one size, a line under the table says it, and not each cell.
  const steps = new Set(made.map(stepOf));
  const pack = steps.size === 1 ? ([...steps][0] ?? 1) : null;
  const down = options[1] ?? options[0];
  const corner = down?.label ?? down?.name;
  // Two columns have room on a phone.
  const asList = heads.length > 2;
  // With one column the pieces stand there already.
  const hasRowTotals = totals && (heads.length > 1 || isPriced);

  const change = useStableCallback(
    (changes: VariantMatrixValue, reason: VariantMatrixChange["reason"], event: Event) => {
      const ids = Object.keys(changes).filter((id) => (value[id] ?? 0) !== changes[id]);
      if (ids.length === 0) return value;
      const next = Object.fromEntries(
        Object.entries({ ...value, ...changes }).filter(([, quantity]) => quantity > 0),
      );
      setValue(next);
      setNotice("");
      onValueChange?.(next, { reason, ids, event });
      return next;
    },
  );
  const say = (text: string) => {
    setNotice(text);
    notes.announce(text);
  };

  /** What is asked for and can't be had. */
  const problemOf = ({ variant, options }: Cell, quantity: number) => {
    if (!variant || quantity <= limitOf(variant)) return [];
    const limit = limitOf(variant);
    return words.above({
      name: options.join(", "),
      quantity: count(quantity),
      limit: count(limit),
      reason: limit === stockOf(variant) ? "stock" : "max",
    });
  };

  /** What stands under the table: the first few of them, and how many more there are. */
  const linesOf = (value: VariantMatrixValue) => {
    const problems = cells.flatMap((cell) =>
      problemOf(cell, (cell.variant && value[cell.variant.id]) || 0),
    );
    return [
      ...problems.slice(0, PROBLEMS),
      ...(problems.length > PROBLEMS ? [words.aboveMore(problems.length - PROBLEMS)] : []),
    ];
  };

  const settle = useStableCallback((cell: Cell, typed: number, event: Event) => {
    const { variant } = cell;
    if (!variant) return;
    const quantity = putRight(typed, variant);
    // The number itself has been handed on already, and an owner may have refused it.
    const next = quantity === typed ? value : change({ [variant.id]: quantity }, "round", event);
    onValueCommitted?.(next);
    const [problem] = [problemOf(cell, next[variant.id] ?? 0)].flat();
    if (problem) notes.announce(problem);
    else if (quantity !== typed) {
      const step = stepOf(variant);
      say(
        words.rounded({
          name: cell.options.join(", "),
          quantity: count(quantity),
          // Below the least, it is that which counts.
          step: step === 1 || typed < leastOf(variant) - step ? null : count(step),
        }),
      );
    }
  });

  const read = useStableCallback((text: string): number | null => {
    if (!text.trim()) return 0;
    const number = Math.ceil(Number(parseDecimal(text, locale) ?? Number.NaN));
    return Number.isSafeInteger(number) && number >= 0 ? number : null;
  });

  const paste = useStableCallback((from: VariantMatrixVariant, text: string, event: Event) => {
    const copied = parseTsv(text.replace(lastBreaks, ""));
    const given = onPasteCells ? onPasteCells(copied) : copied;
    if (!given) return;
    const rows = sections.find(({ rows }) =>
      rows.some(({ cells }) => cells.some(({ variant }) => variant === from)),
    )?.rows;
    if (!rows) return;
    const top = rows.findIndex(({ cells }) => cells.some(({ variant }) => variant === from));
    const start = rows[top]?.cells.findIndex(({ variant }) => variant === from) ?? 0;
    const changes: Record<string, number> = {};
    let [pasted, leftOut, rounded] = [0, 0, 0];
    given.forEach((line, down) => {
      line.forEach((field, across) => {
        const variant = rows[top + down]?.cells[start + across]?.variant;
        const number = read(field);
        const isEmpty = !field.trim();
        if (!variant || number === null) {
          if (!isEmpty) leftOut++;
          return;
        }
        const quantity = putRight(number, variant);
        changes[variant.id] = quantity;
        if (!isEmpty) pasted++;
        if (quantity !== number) rounded++;
      });
    });
    const next = change(changes, "paste", event);
    if (Object.keys(changes).length > 0) onValueCommitted?.(next);
    const outcome = words.pasted({ count: pasted, leftOut, rounded });
    setNotice(outcome);
    // What is above the stock has lines of its own to look at.
    notes.announce([outcome, ...linesOf(next)].join(" "));
  });

  const move = useStableCallback((from: HTMLInputElement, by: 1 | -1) => {
    const column = from.closest("[data-column]")?.getAttribute("data-column");
    const inputs = [
      ...(frame.current?.querySelectorAll<HTMLInputElement>(
        `[data-column="${column}"] input[data-variant-id]`,
      ) ?? []),
    ];
    inputs[inputs.indexOf(from) + by]?.focus();
  });
  const changeOne = useStableCallback(
    (id: string, quantity: number, reason: "input" | "step", event: Event) => {
      const next = change({ [id]: quantity }, reason, event);
      // What a key has changed is finished, and an input doesn't say its new number by itself.
      if (reason === "step") {
        notes.announce(count(quantity));
        onValueCommitted?.(next);
      }
    },
  );

  const { format } = money;
  const look = useMemo<Look>(
    () => ({
      words,
      count,
      read,
      paste,
      settle,
      move,
      change: changeOne,
      readOnly,
      size,
      id,
      totals: hasRowTotals,
      list: asList ? listClasses : {},
      sumOf(variants, value) {
        if (!isPriced || !currency) return null;
        const filled = variants.filter(({ id }) => value[id]);
        if (filled.some(({ price }) => price === undefined)) return null;
        return format(
          sumMoney(
            filled.map(({ id, price }) => multiplyMoney(price ?? 0, value[id] ?? 0, currency)),
            currency,
          ),
        );
      },
      detailsOf(variant) {
        const stock = stockOf(variant);
        const step = stepOf(variant);
        const written = [
          stock === 0 ? words.soldOut : showStock && stock < Infinity && words.stock(count(stock)),
          showPrice && variant.price !== undefined && format(variant.price),
        ].filter((text) => typeof text === "string");
        const packs = step > 1 ? [words.pack(count(step))] : [];
        const least = leastOf(variant) > step ? [words.least(count(leastOf(variant)))] : [];
        return {
          shown: [...written, ...(pack === null ? packs : []), ...least],
          read: [...written, ...packs, ...least],
        };
      },
    }),
    [
      words,
      count,
      read,
      paste,
      settle,
      move,
      changeOne,
      readOnly,
      size,
      id,
      hasRowTotals,
      asList,
      isPriced,
      currency,
      format,
      showStock,
      showPrice,
      pack,
    ],
  );

  const pieces = piecesOf(made, value);
  const sum = look.sumOf(made, value);
  // For another sum only: what is there when the page opens is read in its place.
  const { announce } = sums;
  const spoken = words.sum({ count: pieces, quantity: count(pieces), money: sum });
  const told = useRef(spoken);
  useEffect(() => {
    if (told.current === spoken) return;
    told.current = spoken;
    if (totals) announce(spoken);
  }, [totals, spoken, announce]);

  const { list } = look;
  const cellSize = "px-2 tabular-nums";
  const lines = readOnly ? [] : linesOf(value);

  return (
    <div
      ref={ref}
      data-slot="variant-matrix"
      data-size={size}
      data-readonly={readOnly ? "" : undefined}
      className={cn(
        "@container/variant-matrix relative flex w-full min-w-0 flex-col gap-3 text-foreground text-sm",
        className,
      )}
      {...props}
    >
      <FormValue
        // In the order of the table, whatever was typed first.
        value={made.flatMap(({ id }) => (value[id] ? [`${id}:${value[id]}`] : []))}
        name={name}
        form={form}
        required={required}
        disabled={disabled}
        readOnly={readOnly}
        focusRef={focusRef}
      >
        {(field) => (
          <>
            {/* biome-ignore lint/a11y/noStaticElementInteractions: it only hears whether the focus is in it */}
            <div
              ref={frame}
              data-slot="variant-matrix-frame"
              onFocus={field.onFocus}
              onBlur={field.onBlur}
            >
              <Table
                id={field.id}
                role="table"
                lines="grid"
                surface="card"
                size="sm"
                stickyHeader={maxHeight === undefined ? "page" : true}
                maxHeight={maxHeight}
                className={list.block}
                aria-labelledby={
                  ariaLabelledBy ?? (ariaLabel ? undefined : field["aria-labelledby"])
                }
                aria-label={
                  ariaLabel ?? (ariaLabelledBy || field["aria-labelledby"] ? undefined : words.name)
                }
                aria-describedby={
                  [ariaDescribedBy, field["aria-describedby"]].filter(Boolean).join(" ") ||
                  undefined
                }
              >
                <TableHeader role="rowgroup" className={list.head}>
                  <TableRow role="row">
                    <TableHead
                      role="columnheader"
                      scope="col"
                      pin={heads.length > 1 ? "start" : undefined}
                    >
                      {corner}
                    </TableHead>
                    {heads.map((head) => (
                      <TableHead
                        key={head?.value ?? ""}
                        role="columnheader"
                        scope="col"
                        className="text-center"
                      >
                        {head ? <Head head={head} /> : words.quantity}
                      </TableHead>
                    ))}
                    {hasRowTotals && (
                      <TableHead role="columnheader" scope="col" numeric>
                        {words.total}
                      </TableHead>
                    )}
                  </TableRow>
                </TableHeader>
                {sections.map((section, i) => (
                  <TableBody key={section.key} role="rowgroup" className={list.block}>
                    {section.head && (
                      <TableRow role="row" className={list.block}>
                        <TableHead
                          role="rowheader"
                          scope="rowgroup"
                          colSpan={heads.length + (hasRowTotals ? 2 : 1)}
                          className={cn(
                            "bg-muted/60 text-foreground",
                            i > 0 && "border-t",
                            list.block,
                            list.block &&
                              "@max-md/variant-matrix:h-auto @max-md/variant-matrix:py-2 @max-md/variant-matrix:ps-3",
                          )}
                        >
                          <span
                            data-slot="variant-matrix-group"
                            className="sticky start-2 inline-flex font-semibold"
                          >
                            <Head head={section.head} />
                          </span>
                        </TableHead>
                      </TableRow>
                    )}
                    {section.rows.map((row) => (
                      <MatrixRow
                        key={row.key}
                        row={row}
                        value={value}
                        disabled={field.disabled}
                        look={look}
                      />
                    ))}
                  </TableBody>
                ))}
                {totals && (
                  <TableFooter role="rowgroup" className={list.block}>
                    <TableRow role="row" className={list.row}>
                      <TableHead
                        role="rowheader"
                        scope="row"
                        pin={heads.length > 1 ? "start" : undefined}
                        className={cn("text-foreground", list.rowHead)}
                      >
                        {words.total}
                      </TableHead>
                      {heads.length > 1 &&
                        heads.map((head, column) => {
                          const own = madeIn(
                            sections.flatMap(({ rows }) =>
                              rows.flatMap((row) => row.cells[column] ?? []),
                            ),
                          );
                          return (
                            <TableCell
                              key={head?.value ?? ""}
                              role="cell"
                              className={cn(cellSize, "text-center", list.cell, list.end)}
                            >
                              {head && (
                                <span
                                  aria-hidden="true"
                                  data-slot="variant-matrix-label"
                                  className={cn(
                                    "hidden font-normal text-muted-foreground",
                                    list.label,
                                  )}
                                >
                                  <Head head={head} />
                                </span>
                              )}
                              <Sum
                                slot="variant-matrix-column-total"
                                quantity={piecesOf(own, value)}
                                money={look.sumOf(own, value)}
                                look={look}
                              />
                            </TableCell>
                          );
                        })}
                      <TableCell
                        role="cell"
                        numeric
                        colSpan={heads.length === 1 && hasRowTotals ? 2 : undefined}
                        className={cn(cellSize, "font-semibold", list.cell)}
                      >
                        {list.label && (
                          <span
                            aria-hidden="true"
                            data-slot="variant-matrix-label"
                            className={cn("hidden", list.label)}
                          >
                            {words.total}
                          </span>
                        )}
                        <Sum
                          slot="variant-matrix-total"
                          quantity={pieces}
                          money={sum}
                          look={look}
                        />
                      </TableCell>
                    </TableRow>
                  </TableFooter>
                )}
              </Table>
            </div>
            {/* After the frame, whose ref it reads. */}
            <Validity frame={frame as RefObject<HTMLElement | null>} message={lines.join(" ")} />
          </>
        )}
      </FormValue>
      {(lines.length > 0 || notice || (pack !== null && pack > 1 && !readOnly)) && (
        <div data-slot="variant-matrix-notes" className="flex min-w-0 flex-col gap-1">
          {pack !== null && pack > 1 && !readOnly && (
            <p data-slot="variant-matrix-pack" className="m-0 text-muted-foreground">
              <span dir="auto" data-slot="variant-matrix-pack-text" suppressHydrationWarning>
                {words.packs(count(pack))}
              </span>
            </p>
          )}
          {lines.map((text) => (
            <p
              key={text}
              data-slot="variant-matrix-problem"
              className="wrap-anywhere m-0 flex items-start gap-1.5 text-destructive"
            >
              <TriangleAlertIcon
                aria-hidden="true"
                data-slot="variant-matrix-problem-icon"
                className="mt-[calc((1lh-1rem)/2)] size-4 shrink-0"
              />
              <span
                data-slot="variant-matrix-problem-text"
                dir="auto"
                className="min-w-0"
                suppressHydrationWarning
              >
                {text}
              </span>
            </p>
          ))}
          {notice && (
            <p data-slot="variant-matrix-notice" className="wrap-anywhere m-0">
              <span dir="auto" data-slot="variant-matrix-notice-text">
                {notice}
              </span>
            </p>
          )}
        </div>
      )}
      {tiers && (
        <PriceTiers
          variant="chips"
          size="sm"
          tiers={tiers}
          mode={mode}
          quantity={pieces > 0 ? pieces : undefined}
          currency={ownCurrency}
          locale={ownLocale}
          labels={tierLabels}
        />
      )}
      {notes.region}
      {sums.region}
    </div>
  );
});
