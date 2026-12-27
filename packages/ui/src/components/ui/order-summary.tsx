"use client";

import { cn } from "cn";
import { ChevronDownIcon, InfoIcon } from "lucide-react";
import {
  createContext,
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMoney } from "../../hooks/use-money.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { cardClasses } from "../../lib/card-classes.js";
import { LatePopover } from "../../lib/late-popover.js";
import { type MoneyAmount, sumMoney } from "../../lib/money.js";
import { Button } from "./button.js";
import { Price } from "./price.js";

type MaybeAmount = MoneyAmount | null | undefined;
type Variant = "card" | "plain" | "receipt";
type Size = "sm" | "md";
type Collapsible = "never" | "phone" | "always";

export interface OrderSummaryLabels {
  /** The heading, and the name of the section. Default "Order summary". */
  title: string;
  /** Default "Total". */
  total: string;
  /** While a row is pending or estimated. Default "Estimated total". */
  estimatedTotal: string;
  /** What a screen reader reads after the heading on the bar. Default ", total €64.90". */
  barTotal: (total: string) => string;
  /** The same for an estimated one. Default ", estimated total €64.90". */
  barEstimatedTotal: (total: string) => string;
  /** In place of an amount that isn't known yet. Default "Worked out at the next step". */
  pending: string;
  /** Behind the label of a row that may still change. Default "estimated". */
  estimated: string;
  /** For 0 in a row with `free`. Default "Free". */
  free: string;
  /** The name of an info button. Default "About Delivery". */
  about: (label: string) => string;
  /** Below the total. Default "Including €8.40 tax". */
  tax: (tax: string) => string;
  /** What a screen reader reads with `announce`. Default "The total is now €64.90". */
  announced: (total: string) => string;
}

const defaultLabels: OrderSummaryLabels = {
  title: "Order summary",
  total: "Total",
  estimatedTotal: "Estimated total",
  barTotal: (total) => `, total ${total}`,
  barEstimatedTotal: (total) => `, estimated total ${total}`,
  pending: "Worked out at the next step",
  estimated: "estimated",
  free: "Free",
  about: (label) => (label ? `About ${label}` : "More about this"),
  tax: (tax) => `Including ${tax} tax`,
  announced: (total) => `The total is now ${total}`,
};

/** What a row adds to the total. Null while nobody knows. */
type Share = MoneyAmount | null;

interface OrderSummaryContextValue {
  variant: Variant;
  size: Size;
  collapsible: Collapsible;
  open: boolean;
  toggle: () => void;
  total: MaybeAmount;
  words: OrderSummaryLabels;
  titleId: string;
  /** A row says what it adds, and takes it back when it goes. */
  addShare: (id: string, share: Share) => () => void;
  /** OrderSummaryTotal says its own value, for the bar and for the check. */
  reportTotal: (total: MaybeAmount) => void;
  reportHeader: () => () => void;
}

const OrderSummaryContext = createContext<OrderSummaryContextValue>({
  variant: "plain",
  size: "md",
  collapsible: "never",
  open: true,
  toggle: () => {},
  total: undefined,
  words: defaultLabels,
  titleId: "",
  addShare: () => () => {},
  reportTotal: () => {},
  reportHeader: () => () => {},
});

/** Whether a row belongs to the break-down of another, whose amount holds it already. */
const NestedContext = createContext(false);

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

function inDevelopment(): boolean {
  try {
    return process.env.NODE_ENV !== "production";
  } catch {
    // No bundler, so no process: nobody is developing here.
    return false;
  }
}

const isKnown = (amount: MaybeAmount): amount is MoneyAmount =>
  amount != null && String(amount).trim() !== "" && Number.isFinite(Number(amount));

/** Taken off, whether a shop hands it over with a minus or without. */
const takenOff = (amount: MoneyAmount) =>
  Number(amount) === 0 ? amount : `-${String(amount).trim().replace(/^-/, "")}`;

export interface OrderSummaryOwnProps {
  /**
   * What the whole order costs. OrderSummaryTotal shows it, and the bar of a summary that folds. It is
   * never worked out here.
   */
  total?: MoneyAmount | null | undefined;
  /**
   * `"card"` is a card, `"plain"` has no frame, `"receipt"` is a slip of paper with a torn lower edge.
   * Default `"card"`.
   */
  variant?: Variant | undefined;
  /** Text of 13 or 14px. Default `"md"`. */
  size?: Size | undefined;
  /** While new figures are on their way: the old ones stay and step back. Default `false`. */
  busy?: boolean | undefined;
  /** Has a screen reader say the new total once `busy` ends. Default `false`. */
  announce?: boolean | undefined;
  /**
   * Whether it folds to a bar with the total: `"phone"` only where the screen is narrower than 768px.
   * It needs an OrderSummaryHeader. Default `"never"`.
   */
  collapsible?: Collapsible | undefined;
  /** Whether it is unfolded, when you keep it yourself. */
  open?: boolean | undefined;
  /** Default `false`. */
  defaultOpen?: boolean | undefined;
  /** Runs for a press on the bar. */
  onOpenChange?: ((open: boolean) => void) | undefined;
  /** The words, for another language. */
  labels?: Partial<OrderSummaryLabels> | undefined;
}

export type OrderSummaryProps = OrderSummaryOwnProps & PartProps<"section">;

const variantClasses: Record<Variant, string> = {
  card: cn(
    cardClasses,
    "gap-4 p-(--glowyx-order-summary-pad,--spacing(5)) [--glowyx-cart-line-surface:var(--card)]",
  ),
  plain: "flex min-w-0 flex-col gap-4 text-foreground",
  receipt:
    "isolate flex min-w-0 flex-col gap-4 px-5 pt-6 pb-8 text-card-foreground [--glowyx-cart-line-surface:var(--card)]",
};

/**
 * Folded, only the bar is left. Without a header nothing could unfold it, so nothing is hidden, and nothing
 * is on paper either: a sheet is as narrow as a phone, and nobody can press on it.
 */
const foldedClasses = {
  phone:
    "not-print:max-md:has-[>[data-slot=order-summary-header]]:[&>:not([data-slot=order-summary-header],[data-stays],[data-slot=announcer])]:hidden",
  always:
    "not-print:has-[>[data-slot=order-summary-header]]:[&>:not([data-slot=order-summary-header],[data-stays],[data-slot=announcer])]:hidden",
};

/**
 * What an order costs, row by row. It shows what your server says and adds nothing up; in development
 * it warns when the rows don't make the total.
 */
export const OrderSummary = forwardRef<HTMLElement, OrderSummaryProps>(function OrderSummary(
  {
    total: givenTotal,
    variant = "card",
    size = "md",
    busy = false,
    announce: announces = false,
    collapsible = "never",
    open: givenOpen,
    defaultOpen = false,
    onOpenChange,
    labels,
    children,
    ...props
  },
  ref,
) {
  const words = { ...defaultLabels, ...labels };
  const { format, currency } = useMoney({}, "OrderSummary");
  const [open, setOpen] = useControllableState({
    value: givenOpen,
    defaultValue: defaultOpen,
    onValueChange: onOpenChange,
    name: "open",
  });
  const [partTotal, setPartTotal] = useState<MaybeAmount>(undefined);
  const [hasHeader, setHasHeader] = useState(false);
  const total = givenTotal ?? partTotal;
  const titleId = useId();

  const { announce, region } = useAnnounce({ delay: 300 });
  const wasBusy = useRef(busy);
  const sayTotal = useStableCallback(() => {
    if (announces && isKnown(total)) announce(words.announced(format(total)));
  });
  useEffect(() => {
    if (wasBusy.current && !busy) sayTotal();
    wasBusy.current = busy;
  }, [busy, sayTotal]);

  const shares = useRef(new Map<string, Share>());
  const warned = useRef("");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const check = useStableCallback(() => {
    const all = [...shares.current.values()];
    const known = all.filter((share) => share !== null);
    // While something is open, nobody can tell.
    if (!currency || busy || !isKnown(total) || known.length === 0 || known.length < all.length)
      return;
    const sum = sumMoney(known, currency);
    const wanted = sumMoney([total], currency);
    const problem = sum === wanted ? "" : `${sum} ${wanted}`;
    if (problem && problem !== warned.current) {
      console.warn(
        `Glowyx UI: the rows of an OrderSummary make ${sum} ${currency}, and its total is ${wanted}. Rows that are only a remark go into OrderSummaryNote, or get their words as children.`,
      );
    }
    warned.current = problem;
  });
  const checkSoon = useCallback(() => {
    if (!inDevelopment()) return;
    clearTimeout(timer.current);
    // Once all rows have said theirs.
    timer.current = setTimeout(check, 0);
  }, [check]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: these say when to look.
  useEffect(() => {
    checkSoon();
    return () => clearTimeout(timer.current);
    // eslint-disable-next-line -- what it depends on is chosen on purpose
  }, [checkSoon, String(total), busy, currency]);

  const addShare = useCallback(
    (id: string, share: Share) => {
      shares.current.set(id, share);
      checkSoon();
      return () => {
        shares.current.delete(id);
        checkSoon();
      };
    },
    [checkSoon],
  );
  const reportHeader = useCallback(() => {
    setHasHeader(true);
    return () => setHasHeader(false);
  }, []);
  const toggle = useStableCallback(() => setOpen(!open));

  const latest: OrderSummaryContextValue = {
    variant,
    size,
    collapsible,
    open,
    toggle,
    total,
    words,
    titleId,
    addShare,
    reportTotal: setPartTotal,
    reportHeader,
  };
  // biome-ignore lint/correctness/useExhaustiveDependencies: labels stands for the words made of it.
  const context = useMemo(
    () => latest,
    // eslint-disable-next-line -- what it depends on is chosen on purpose
    [variant, size, collapsible, open, toggle, total, labels, titleId, addShare, reportHeader],
  );

  return usePart(
    "section",
    "order-summary",
    cn(
      "group/order-summary relative w-full",
      variantClasses[variant],
      size === "sm" ? "text-[0.8125rem] leading-5" : "text-sm leading-5",
      collapsible !== "never" && !open && foldedClasses[collapsible],
    ),
    {
      ...props,
      children: (
        <OrderSummaryContext.Provider value={context}>
          {variant === "receipt" && (
            // Two elements: a mask would cut off the shadow of the one it is on.
            <span
              aria-hidden="true"
              data-slot="order-summary-paper"
              data-stays=""
              className="absolute inset-0 -z-10 [filter:drop-shadow(0_0_0.75px_color-mix(in_oklab,var(--foreground)_55%,transparent))_drop-shadow(0_2px_3px_color-mix(in_oklab,var(--foreground)_10%,transparent))] forced-colors:[filter:none]"
            >
              <span
                data-slot="order-summary-sheet"
                className="absolute inset-0 rounded-t-lg bg-card [mask:conic-gradient(from_-45deg_at_bottom,transparent,black_1deg_89deg,transparent_90deg)_50%/12px_100%] forced-colors:border forced-colors:[mask:none]"
              />
            </span>
          )}
          {children}
          {announces && region}
        </OrderSummaryContext.Provider>
      ),
    },
    ref,
    {
      "data-variant": variant,
      "data-size": size,
      "data-open": collapsible === "never" || open ? "" : undefined,
      "data-busy": busy ? "" : undefined,
      "aria-busy": busy || undefined,
      "aria-label": hasHeader ? undefined : words.title,
      "aria-labelledby": hasHeader ? titleId : undefined,
    },
  );
});

/** Figures step back while new ones are on their way. */
const figureClasses =
  "tabular-nums transition-colors duration-150 group-data-busy/order-summary:text-muted-foreground motion-reduce:transition-none";

/** One of two texts, by whether a row is open. By CSS, so that the server's page is right at once. */
function EitherWay({ sure, estimated }: { sure: string; estimated: string }) {
  return (
    <>
      <span
        data-slot="order-summary-sure"
        className="group-has-[[data-estimated]]/order-summary:hidden"
        suppressHydrationWarning
      >
        {sure}
      </span>
      <span
        data-slot="order-summary-estimated"
        className="hidden group-has-[[data-estimated]]/order-summary:inline"
        suppressHydrationWarning
      >
        {estimated}
      </span>
    </>
  );
}

export interface OrderSummaryHeaderOwnProps {
  /** Which heading it is, for the outline of your page. Default `2`. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6 | undefined;
}

export type OrderSummaryHeaderProps = OrderSummaryHeaderOwnProps & PartProps<"div">;

/** The heading. Without children it says "Order summary". In a summary that folds it is the bar. */
export const OrderSummaryHeader = forwardRef<HTMLElement, OrderSummaryHeaderProps>(
  function OrderSummaryHeader({ headingLevel = 2, children, ...props }, ref) {
    const { collapsible, open, toggle, total, words, titleId, size, reportHeader } =
      useContext(OrderSummaryContext);
    const { format } = useMoney({}, "OrderSummaryHeader");
    useIsomorphicLayoutEffect(reportHeader, [reportHeader]);
    const Heading = `h${headingLevel}` as "h2";
    const title = children ?? words.title;
    const amount = isKnown(total) ? format(total) : "";
    const look = cn(
      "m-0 min-w-0 font-semibold text-foreground leading-6 wrap-anywhere",
      size === "sm" ? "text-sm" : "text-base",
    );
    return usePart(
      "div",
      "order-summary-header",
      "min-w-0",
      {
        ...props,
        children: (
          <>
            {collapsible !== "always" && (
              <Heading
                id={titleId}
                data-slot="order-summary-title"
                className={cn(look, collapsible === "phone" && "max-md:hidden")}
              >
                {title}
              </Heading>
            )}
            {collapsible !== "never" && (
              <Heading
                data-slot="order-summary-bar-title"
                className={cn(look, collapsible === "phone" && "md:hidden")}
              >
                <button
                  type="button"
                  data-slot="order-summary-bar"
                  aria-expanded={open}
                  onClick={toggle}
                  // As large as the finger wants it, and no higher in the card for it. Where a long title
                  // or large text leaves no room for the total beside it, that goes below.
                  className="relative -mx-2 -my-2.5 flex min-h-11 w-[calc(100%+1rem)] cursor-(--glowyx-cursor-action,pointer) flex-wrap content-center items-center gap-x-2 rounded-md px-2 py-2 text-start focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
                >
                  <span
                    id={collapsible === "always" ? titleId : undefined}
                    data-slot="order-summary-bar-text"
                    className="min-w-0"
                  >
                    {title}
                  </span>
                  <ChevronDownIcon
                    aria-hidden="true"
                    data-slot="order-summary-chevron"
                    className={cn(
                      "size-4 shrink-0 text-muted-foreground transition-transform duration-150 motion-reduce:transition-none print:hidden",
                      open && "rotate-180",
                    )}
                  />
                  {amount && (
                    <>
                      <span data-slot="order-summary-bar-words" className="sr-only">
                        <EitherWay
                          sure={words.barTotal(amount)}
                          estimated={words.barEstimatedTotal(amount)}
                        />
                      </span>
                      {/* The bdi has a direction of its own, and its start would be on the other side. */}
                      <span
                        aria-hidden="true"
                        data-slot="order-summary-bar-total"
                        className={cn("ms-auto whitespace-nowrap", figureClasses)}
                      >
                        <bdi data-slot="order-summary-bar-amount" suppressHydrationWarning>
                          {amount}
                        </bdi>
                      </span>
                    </>
                  )}
                </button>
              </Heading>
            )}
          </>
        ),
      },
      ref,
    );
  },
);

const dividerClasses = (variant: Variant) =>
  cn("border-border", variant === "receipt" && "border-foreground/25 border-dashed");

export type OrderSummaryLinesProps = PartProps<"ul">;

/** Holds compact Cart Lines. */
export const OrderSummaryLines = forwardRef<HTMLElement, OrderSummaryLinesProps>(
  function OrderSummaryLines(props, ref) {
    const { variant } = useContext(OrderSummaryContext);
    return usePart(
      "ul",
      "order-summary-lines",
      cn(
        "m-0 list-none border-b p-0 pb-4 [&>:first-child]:pt-0 [&>:last-child]:pb-0",
        dividerClasses(variant),
      ),
      props,
      ref,
    );
  },
);

export type OrderSummaryRowsProps = PartProps<"dl">;

/** Holds the OrderSummaryRows. A description list: label and amount are read together. */
export const OrderSummaryRows = forwardRef<HTMLElement, OrderSummaryRowsProps>(
  function OrderSummaryRows(props, ref) {
    const { size } = useContext(OrderSummaryContext);
    return usePart(
      "dl",
      "order-summary-rows",
      cn(
        "m-0 flex min-w-0 flex-col",
        size === "sm"
          ? "gap-(--glowyx-order-summary-gap,--spacing(2))"
          : "gap-(--glowyx-order-summary-gap,--spacing(2.5))",
      ),
      props,
      ref,
    );
  },
);

export interface OrderSummaryRowOwnProps {
  /** What it is for, such as "Delivery". */
  label: ReactNode;
  /** The amount. For words in its place, pass children. */
  value?: MoneyAmount | null | undefined;
  /**
   * `"discount"` is taken off: it has a minus, whether `value` has one or not. `"muted"` steps back.
   * Default `"default"`.
   */
  tone?: "default" | "discount" | "muted" | undefined;
  /** The amount isn't known yet. The row says so, and the total is called estimated. Default `false`. */
  pending?: boolean | undefined;
  /** The amount may still change. The total is called estimated then. Default `false`. */
  estimated?: boolean | undefined;
  /** Says "Free" for 0, as fits delivery and not tax. Default `false`. */
  free?: boolean | undefined;
  /** An explanation, behind an info button. */
  hint?: ReactNode | undefined;
  /** What the amount is made of. The label is a button then that shows it. */
  rows?: readonly OrderSummaryRowOwnProps[] | undefined;
  /** Words in place of an amount, such as "Collected in the shop". */
  children?: ReactNode | undefined;
}

export type OrderSummaryRowProps = OrderSummaryRowOwnProps & Omit<PartProps<"div">, "children">;

/** One cost, or one discount. Goes in OrderSummaryRows. */
export const OrderSummaryRow = forwardRef<HTMLElement, OrderSummaryRowProps>(
  function OrderSummaryRow(
    {
      label,
      value,
      tone = "default",
      pending = false,
      estimated = false,
      free = false,
      hint,
      rows,
      children,
      ...props
    },
    ref,
  ) {
    const { words, addShare } = useContext(OrderSummaryContext);
    const { format } = useMoney({}, "OrderSummaryRow");
    const isNested = useContext(NestedContext);
    const [open, setOpen] = useState(false);
    const id = useId();

    const amount = isKnown(value) ? (tone === "discount" ? takenOff(value) : value) : null;
    const share = pending ? null : amount;
    // A row of words adds nothing, and says nothing of what is missing.
    const counts = !isNested && (pending || share !== null);
    useEffect(() => (counts ? addShare(id, share) : undefined), [counts, id, share, addShare]);

    const isFree = free && Number(amount) === 0 && amount !== null;
    const about = words.about(typeof label === "string" ? label : "");
    const labelText = (
      <>
        {label}
        {estimated && !pending && (
          <>
            {" "}
            <span data-slot="order-summary-row-estimated" className="text-xs">
              ({words.estimated})
            </span>
          </>
        )}
      </>
    );

    return usePart(
      "div",
      "order-summary-row",
      "flex min-w-0 flex-wrap items-baseline justify-between gap-x-4",
      {
        ...props,
        children: (
          <>
            <dt
              data-slot="order-summary-row-label"
              className="min-w-0 flex-1 basis-24 text-muted-foreground wrap-anywhere"
            >
              {rows?.length ? (
                <button
                  type="button"
                  data-slot="order-summary-row-toggle"
                  aria-expanded={open}
                  onClick={() => setOpen(!open)}
                  className="relative -mx-1 inline-flex min-h-6 max-w-full cursor-(--glowyx-cursor-action,pointer) items-center gap-1 rounded-sm px-1 text-start -my-0.5 hover:text-foreground focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
                >
                  <span data-slot="order-summary-row-text" className="min-w-0">
                    {labelText}
                  </span>
                  <ChevronDownIcon
                    aria-hidden="true"
                    data-slot="order-summary-row-chevron"
                    className={cn(
                      "size-3.5 shrink-0 transition-transform duration-150 motion-reduce:transition-none",
                      open && "rotate-180",
                    )}
                  />
                </button>
              ) : (
                labelText
              )}
              {hint != null && hint !== false && (
                <LatePopover
                  aria-label={about}
                  className="w-64 p-3 text-sm"
                  trigger={
                    <Button
                      data-slot="order-summary-row-info"
                      variant="ghost"
                      size="icon-xs"
                      aria-label={about}
                      className="-my-1 ms-0.5 align-middle text-muted-foreground"
                    >
                      <InfoIcon data-slot="order-summary-row-info-icon" />
                    </Button>
                  }
                >
                  <div data-slot="order-summary-row-hint" className="wrap-anywhere">
                    {hint}
                  </div>
                </LatePopover>
              )}
            </dt>
            <dd
              data-slot="order-summary-row-value"
              className={cn(
                "m-0 ms-auto min-w-0 max-w-full text-end",
                figureClasses,
                pending || tone === "muted"
                  ? "text-muted-foreground"
                  : tone === "discount"
                    ? "text-success"
                    : "text-foreground",
              )}
            >
              {pending
                ? words.pending
                : (children ??
                  (amount !== null &&
                    (isFree ? (
                      words.free
                    ) : (
                      <bdi
                        data-slot="order-summary-amount"
                        className="whitespace-nowrap"
                        suppressHydrationWarning
                      >
                        {format(amount)}
                      </bdi>
                    ))))}
            </dd>
            {open && rows && (
              <dd data-slot="order-summary-row-parts" className="m-0 min-w-0 basis-full pt-2 ps-3">
                <RowParts rows={rows} />
              </dd>
            )}
          </>
        ),
      },
      ref,
      {
        "data-tone": tone,
        "data-pending": pending ? "" : undefined,
        // What the words of the total go by.
        "data-estimated": pending || estimated ? "" : undefined,
      },
    );
  },
);

/** The rows that make up the amount of another. */
function RowParts({ rows }: { rows: readonly OrderSummaryRowOwnProps[] }) {
  return (
    <NestedContext.Provider value={true}>
      <dl data-slot="order-summary-row-list" className="m-0 flex flex-col gap-1.5 text-[0.8125rem]">
        {rows.map((row, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: plain rows, which keep no state but whether they are open.
          <OrderSummaryRow key={index} tone="muted" {...row} />
        ))}
      </dl>
    </NestedContext.Provider>
  );
}

export interface OrderSummaryTotalOwnProps {
  /** Without it, the `total` of the OrderSummary. */
  value?: MoneyAmount | null | undefined;
  /** What it was before, crossed out. Shown only when it is higher. */
  was?: MoneyAmount | null | undefined;
  /** Default "Total", or "Estimated total" while a row is pending or estimated. */
  label?: ReactNode | undefined;
  /** Writes "EUR" beside the sign, for a shop that sells in several countries. Default `false`. */
  currencyCode?: boolean | undefined;
  /** The tax in it, which adds "Including €8.40 tax". */
  tax?: MoneyAmount | null | undefined;
}

export type OrderSummaryTotalProps = OrderSummaryTotalOwnProps & Omit<PartProps<"dl">, "children">;

/** What there is to pay. */
export const OrderSummaryTotal = forwardRef<HTMLElement, OrderSummaryTotalProps>(
  function OrderSummaryTotal({ value, was, label, currencyCode = false, tax, ...props }, ref) {
    const { variant, size, total, words, reportTotal } = useContext(OrderSummaryContext);
    const { format, currency } = useMoney({}, "OrderSummaryTotal");
    useIsomorphicLayoutEffect(() => {
      reportTotal(value);
      return () => reportTotal(undefined);
    }, [value, reportTotal]);
    return usePart(
      "dl",
      "order-summary-total",
      // First in its box, there is nothing to part it from.
      cn("m-0 min-w-0 not-first:border-t not-first:pt-4", dividerClasses(variant)),
      {
        ...props,
        children: (
          <div
            data-slot="order-summary-total-row"
            className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-4 gap-y-1"
          >
            <dt
              data-slot="order-summary-total-label"
              className={cn(
                "min-w-0 font-semibold text-foreground wrap-anywhere",
                size === "md" && "text-base",
              )}
            >
              {label ?? <EitherWay sure={words.total} estimated={words.estimatedTotal} />}
            </dt>
            <dd
              data-slot="order-summary-total-value"
              className="ms-auto flex min-w-0 max-w-full flex-wrap items-baseline justify-end gap-x-1.5 text-end"
            >
              {currencyCode && currency && (
                <span
                  data-slot="order-summary-currency"
                  className="text-muted-foreground text-xs leading-5"
                >
                  {currency}
                </span>
              )}
              <Price
                value={value ?? total}
                was={was}
                free={false}
                className={cn(size === "sm" ? "text-lg" : "text-xl", "leading-7", figureClasses)}
              />
            </dd>
            {isKnown(tax) && (
              <dd
                data-slot="order-summary-tax"
                className="m-0 basis-full text-muted-foreground text-xs leading-4 tabular-nums"
                suppressHydrationWarning
              >
                {words.tax(format(tax))}
              </dd>
            )}
          </div>
        ),
      },
      ref,
    );
  },
);

export type OrderSummaryNoteProps = PartProps<"p">;

/** Small words below, such as when it is delivered. */
export const OrderSummaryNote = forwardRef<HTMLParagraphElement, OrderSummaryNoteProps>(
  function OrderSummaryNote(props, ref) {
    return usePart(
      "p",
      "order-summary-note",
      "m-0 text-muted-foreground text-xs leading-5 wrap-anywhere",
      props,
      ref as ForwardedRef<HTMLElement>,
    );
  },
);
