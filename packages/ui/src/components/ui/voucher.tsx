"use client";

import { cn } from "cn";
import { CheckIcon, ChevronDownIcon, EyeIcon, EyeOffIcon } from "lucide-react";
import {
  type CSSProperties,
  createContext,
  type ForwardedRef,
  Fragment,
  forwardRef,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { MoneyProvider, type MoneySettings, useMoney } from "../../hooks/use-money.js";
import { useToday } from "../../hooks/use-now.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { buttonVariants } from "../../lib/button-variants.js";
import { formatDate } from "../../lib/date-format.js";
import { daysBetween, type PlainDate } from "../../lib/date-utils.js";
import { cobalt, coral } from "../../lib/glow.js";
import type { MoneyAmount } from "../../lib/money.js";
import { linkTo } from "../../lib/script-address.js";
import type { InstantLike, TimeZoneId } from "../../lib/time-zone.js";
import { Button } from "./button.js";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./collapsible.js";
import { CopyButton } from "./copy-button.js";
import { IconButton } from "./icon-button.js";
import { InlineMessage } from "./inline-message.js";

export type VoucherStatus = "available" | "collected" | "used" | "expired";

export interface VoucherLabels {
  /** Default "15% off". */
  off: (worth: string) => string;
  /** For 100 per cent. Default "Free". */
  free: string;
  /** Behind what is left on a gift card. Default "left of €50". */
  leftOf: (worth: string) => string;
  /** Default "Until 31 May 2027". */
  until: (date: string) => string;
  /** On its last three days. Default "Ends today", "Ends tomorrow" or "Ends on Thursday". */
  ends: (last: { days: number; weekday: string }) => string;
  /** Before its first day. Default "From 1 May 2027". */
  from: (date: string) => string;
  /** Default "Collected". */
  collected: string;
  /** Default "Used". */
  used: string;
  /** Default "Expired on 31 May 2027", or "Expired" without a day. */
  expired: (date: string | undefined) => string;
  /** What a screen reader reads for a hidden code. Default "Code ending in 4F2A", or "Hidden code". */
  hiddenCode: (end: string) => string;
  /** Default "Show the code". */
  showCode: string;
  /** Default "Hide the code". */
  hideCode: string;
  /** Default "Copy the code". */
  copyCode: string;
  /** Default "Copied". */
  copied: string;
  /** The button behind which the rest of the terms is. Default "All terms". */
  moreTerms: string;
  /** Default "Collect". */
  collect: string;
  /** The link to the goods. Default "Shop now". */
  shop: string;
  /** For a refusal without a reason. Default "This offer can't be collected any more." */
  refused: string;
  /** When `onCollect` throws. Default "Could not collect it. Try again." */
  failed: string;
  /** What a screen reader hears after collecting. Default "Collected. Your code is SPRING15." */
  collectedMessage: (code: string | undefined) => string;
}

const defaultLabels: VoucherLabels = {
  off: (worth) => `${worth} off`,
  free: "Free",
  leftOf: (worth) => `left of ${worth}`,
  until: (date) => `Until ${date}`,
  ends: ({ days, weekday }) =>
    days === 0 ? "Ends today" : days === 1 ? "Ends tomorrow" : `Ends on ${weekday}`,
  from: (date) => `From ${date}`,
  collected: "Collected",
  used: "Used",
  expired: (date) => (date ? `Expired on ${date}` : "Expired"),
  hiddenCode: (end) => (end ? `Code ending in ${end}` : "Hidden code"),
  showCode: "Show the code",
  hideCode: "Hide the code",
  copyCode: "Copy the code",
  copied: "Copied",
  moreTerms: "All terms",
  collect: "Collect",
  shop: "Shop now",
  refused: "This offer can't be collected any more.",
  failed: "Could not collect it. Try again.",
  collectedMessage: (code) => (code ? `Collected. Your code is ${code}.` : "Collected."),
};

type Kind = "coupon" | "gift-card";
type Variant = "ticket" | "card" | "plain";
type Orientation = "auto" | "horizontal" | "vertical";
type Size = "sm" | "md";

interface VoucherContextValue {
  id: string;
  kind: Kind;
  variant: Variant;
  orientation: Orientation;
  size: Size;
  status: VoucherStatus;
  /** Used or expired. */
  isOver: boolean;
  picture: ReactNode;
  words: VoucherLabels;
  /** The code that collecting gave. */
  code: string | undefined;
  collect: (code: string | undefined) => void;
  /** Called by the terms, so that a coupon without any can be found. */
  noteTerms: () => void;
}

const VoucherContext = createContext<VoucherContextValue | null>(null);

function useVoucher(part: string): VoucherContextValue {
  const voucher = useContext(VoucherContext);
  if (!voucher) throw new Error(`${part} has to stand in a Voucher.`);
  return voucher;
}

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

function warnOfNoTerms(): void {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  console.warn(
    "Glowyx UI: a Voucher without VoucherTerms. Say from what sum it counts and on which goods, or people find out at the till.",
  );
}

/*
 * One grid holds the worth in its first cell and all other parts in the second, beside it or below it.
 * The two surfaces are laid over the cells and take no part in the grid: so the notches stand where the
 * cells meet, however long the words are. `auto` is below at first, and beside it from 24rem on.
 */
const layouts: Record<Orientation, { grid: string; value: string; stub: string; body: string }> = {
  vertical: {
    // The room above what stands below the line. A cell of its own, whichever part comes first.
    grid: "grid-cols-1 before:col-start-1 before:row-start-2 before:h-4 before:content-[''] [&>[data-slot=voucher-dates]]:row-start-3",
    value: "row-start-1 mb-4",
    stub: "row-end-2 rounded-ss-(--glowyx-voucher-radius,var(--glowyx-radius-card,--theme(--radius-xl))) rounded-se-(--glowyx-voucher-radius,var(--glowyx-radius-card,--theme(--radius-xl))) border-b-0 [--a:0_100%] [--b:100%_100%]",
    body: "row-start-2 rounded-es-(--glowyx-voucher-radius,var(--glowyx-radius-card,--theme(--radius-xl))) rounded-ee-(--glowyx-voucher-radius,var(--glowyx-radius-card,--theme(--radius-xl))) [border-top-style:dashed] [--a:0_0] [--b:100%_0]",
  },
  horizontal: {
    grid: "grid-cols-[var(--voucher-stub)_minmax(0,1fr)] grid-rows-[repeat(9,auto)_1fr] [&>:not([data-surface],[data-slot=voucher-value])]:col-start-2 [&>[data-slot=voucher-dates]]:row-start-1",
    value: "col-start-1 row-start-1 row-end-[-1] self-center data-[kind=coupon]:text-center",
    stub: "col-end-2 rounded-ss-(--glowyx-voucher-radius,var(--glowyx-radius-card,--theme(--radius-xl))) rounded-es-(--glowyx-voucher-radius,var(--glowyx-radius-card,--theme(--radius-xl))) border-e-0 [--a:100%_0] [--b:100%_100%] rtl:[--a:0_0] rtl:[--b:0_100%]",
    body: "col-start-2 rounded-se-(--glowyx-voucher-radius,var(--glowyx-radius-card,--theme(--radius-xl))) rounded-ee-(--glowyx-voucher-radius,var(--glowyx-radius-card,--theme(--radius-xl))) [border-inline-start-style:dashed] [--a:0_0] [--b:0_100%] rtl:[--a:100%_0] rtl:[--b:100%_100%]",
  },
  auto: {
    grid: cn(
      "grid-cols-1 before:col-start-1 before:row-start-2 before:h-4 before:content-[''] [&>[data-slot=voucher-dates]]:row-start-3",
      "@min-[24rem]/voucher:grid-cols-[var(--voucher-stub)_minmax(0,1fr)] @min-[24rem]/voucher:grid-rows-[repeat(9,auto)_1fr] @min-[24rem]/voucher:before:hidden",
      "@min-[24rem]/voucher:[&>:not([data-surface],[data-slot=voucher-value])]:col-start-2 @min-[24rem]/voucher:[&>[data-slot=voucher-dates]]:row-start-1",
    ),
    value:
      "row-start-1 mb-4 @min-[24rem]/voucher:col-start-1 @min-[24rem]/voucher:row-end-[-1] @min-[24rem]/voucher:mb-0 @min-[24rem]/voucher:self-center @min-[24rem]/voucher:data-[kind=coupon]:text-center",
    stub: cn(
      "row-end-2 rounded-ss-(--glowyx-voucher-radius,var(--glowyx-radius-card,--theme(--radius-xl))) rounded-se-(--glowyx-voucher-radius,var(--glowyx-radius-card,--theme(--radius-xl))) border-b-0 [--a:0_100%] [--b:100%_100%]",
      "@min-[24rem]/voucher:col-end-2 @min-[24rem]/voucher:row-end-auto @min-[24rem]/voucher:rounded-se-none @min-[24rem]/voucher:rounded-es-(--glowyx-voucher-radius,var(--glowyx-radius-card,--theme(--radius-xl))) @min-[24rem]/voucher:border-e-0 @min-[24rem]/voucher:border-b",
      "@min-[24rem]/voucher:[--a:100%_0] rtl:@min-[24rem]/voucher:[--a:0_0] rtl:@min-[24rem]/voucher:[--b:0_100%]",
    ),
    body: cn(
      "row-start-2 rounded-es-(--glowyx-voucher-radius,var(--glowyx-radius-card,--theme(--radius-xl))) rounded-ee-(--glowyx-voucher-radius,var(--glowyx-radius-card,--theme(--radius-xl))) [border-top-style:dashed] [--a:0_0] [--b:100%_0]",
      "@min-[24rem]/voucher:col-start-2 @min-[24rem]/voucher:row-start-auto @min-[24rem]/voucher:rounded-es-none @min-[24rem]/voucher:rounded-se-(--glowyx-voucher-radius,var(--glowyx-radius-card,--theme(--radius-xl))) @min-[24rem]/voucher:[border-inline-start-style:dashed] @min-[24rem]/voucher:[border-top-style:solid]",
      "@min-[24rem]/voucher:[--b:0_100%] rtl:@min-[24rem]/voucher:[--a:100%_0] rtl:@min-[24rem]/voucher:[--b:100%_100%]",
    ),
  },
};

/** A quarter of a circle out of two corners, with its line. Forced colours and paper keep the corner. */
const notches =
  "bg-origin-border bg-no-repeat bg-[image:radial-gradient(circle_at_var(--a),#0000_8px,var(--border)_8px,var(--border)_9px,#0000_9px),radial-gradient(circle_at_var(--b),#0000_8px,var(--border)_8px,var(--border)_9px,#0000_9px)] [mask-composite:intersect] [mask-image:radial-gradient(circle_at_var(--a),#0000_7.5px,#000_8px),radial-gradient(circle_at_var(--b),#0000_7.5px,#000_8px)] forced-colors:bg-none forced-colors:[mask-image:none] print:bg-none print:[mask-image:none]";

const stubWidths: Record<Kind, Record<Size, string>> = {
  coupon: {
    sm: "[--voucher-stub:6.75rem]",
    md: "[--voucher-stub:9rem]",
  },
  "gift-card": {
    sm: "[--voucher-stub:min(11rem,50%)]",
    md: "[--voucher-stub:min(14.5rem,50%)]",
  },
};

export interface VoucherOwnProps extends Pick<MoneySettings, "currency" | "locale"> {
  /** An offer, or money on a card, whose code is hidden at first. Default `"coupon"`. */
  kind?: Kind | undefined;
  /**
   * Where it stands. One that is `available` or `collected` turns `expired` by itself once `until` has
   * passed. Default `"available"`, and `"collected"` once `onCollect` has worked.
   */
  status?: VoucherStatus | undefined;
  /** Its first day: `"2027-05-01"`. */
  from?: PlainDate | undefined;
  /** Its last day, which counts to its end: `"2027-05-31"`. */
  until?: PlainDate | undefined;
  /** Where those days are counted: `"Europe/Berlin"`. Default: where the visitor is. */
  timeZone?: TimeZoneId | undefined;
  /** The time on the server. Without it, whether a day has passed is known only in the browser. */
  now?: InstantLike | null | undefined;
  /** With a stub to tear off, a plain card, or no surface at all. Default `"ticket"`. */
  variant?: Variant | undefined;
  /**
   * What it is worth beside the rest, or above it. `"auto"` puts it beside from a width of 24rem on.
   * Default `"auto"`.
   */
  orientation?: Orientation | undefined;
  /** Default `"md"`. */
  size?: Size | undefined;
  /** What lies behind the words of a gift card, such as an `<img>` or an Aurora. Default: a gradient. */
  picture?: ReactNode | undefined;
  /** The words, for another language. */
  labels?: Partial<VoucherLabels> | undefined;
}

export type VoucherProps = VoucherOwnProps & PartProps<"article">;

/**
 * A coupon or a gift card: what it is worth, on what terms and until when, with its code. It checks no
 * code and lowers no price: that is your server's work.
 */
export const Voucher = forwardRef<HTMLElement, VoucherProps>(function Voucher(
  {
    kind = "coupon",
    status: given = "available",
    from,
    until,
    timeZone,
    now,
    variant = "ticket",
    orientation = "auto",
    size = "md",
    picture,
    currency,
    locale,
    labels,
    children,
    ...props
  },
  forwardedRef,
) {
  const id = useId();
  const root = useRef<HTMLElement>(null);
  const ref = useMergedRefs<HTMLElement>(root, forwardedRef);
  const today = useToday({ timeZone, now });
  const [collected, setCollected] = useState<{ code: string | undefined } | null>(null);
  const { announce, region } = useAnnounce({ delay: 300 });
  const words = { ...defaultLabels, ...labels };

  // Texts such as 2027-05-31 stand in the order of their days.
  const hasPassed = until !== undefined && today !== null && today > until;
  let status = given;
  if (given === "available" || given === "collected") {
    if (hasPassed) status = "expired";
    else if (collected) status = "collected";
  }

  const hasTerms = useRef(false);
  const noteTerms = useCallback(() => {
    hasTerms.current = true;
  }, []);
  useEffect(() => {
    if (kind === "coupon" && !hasTerms.current) warnOfNoTerms();
  }, [kind]);

  useFocusHandover(
    root,
    status,
    () =>
      // What took the button's place, or the voucher itself.
      root.current?.querySelector<HTMLElement>(
        ":is([data-slot=voucher-action],[data-slot=voucher-code]) :is(a,button)",
      ) ?? root.current,
  );

  const isOver = status === "used" || status === "expired";
  const context: VoucherContextValue = {
    id,
    kind,
    variant,
    orientation,
    size,
    status,
    isOver,
    picture,
    words,
    code: collected?.code,
    collect: (code) => {
      setCollected({ code });
      // Nobody reads the code of a gift card out to a whole room.
      announce(words.collectedMessage(kind === "coupon" ? code : undefined));
    },
    noteTerms,
  };
  const layout = layouts[orientation];

  return usePart(
    "article",
    "voucher",
    cn(
      "relative block w-full min-w-0 rounded-(--glowyx-voucher-radius,var(--glowyx-radius-card,--theme(--radius-xl))) text-foreground focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
      orientation === "auto" && "@container/voucher",
    ),
    {
      "aria-labelledby": props["aria-label"] ? undefined : `${id}-value ${id}-title`,
      // Takes the focus when the button that had it goes, and nothing else is there.
      tabIndex: -1,
      ...props,
      children: (
        <MoneyProvider currency={currency} locale={locale}>
          <VoucherContext.Provider value={context}>
            <div
              data-slot="voucher-grid"
              className={cn(
                "relative isolate grid min-w-0",
                stubWidths[kind][size],
                layout.grid,
                // Without a line between them, half the room between the two is enough.
                variant !== "ticket" && "before:h-0",
                variant !== "plain" && [
                  size === "sm"
                    ? "py-(--glowyx-voucher-pad,--spacing(3.5)) [&>:not([data-surface],[data-slot=voucher-value])]:mx-(--glowyx-voucher-pad,--spacing(3.5))"
                    : "py-(--glowyx-voucher-pad,--spacing(5)) [&>:not([data-surface],[data-slot=voucher-value])]:mx-(--glowyx-voucher-pad,--spacing(5))",
                ],
              )}
            >
              {variant === "ticket" && (
                <>
                  <span
                    aria-hidden="true"
                    data-surface=""
                    data-slot="voucher-stub"
                    className={cn(
                      "absolute inset-0 -z-1 border border-border",
                      isOver || kind === "gift-card"
                        ? "bg-card"
                        : "bg-[color-mix(in_oklab,var(--primary)_calc(7%_+_5%_*_var(--glow-dark,0)),var(--card))]",
                      notches,
                      layout.stub,
                    )}
                  />
                  <span
                    aria-hidden="true"
                    data-surface=""
                    data-slot="voucher-body"
                    className={cn(
                      "absolute inset-0 -z-1 border border-border bg-card",
                      notches,
                      layout.body,
                    )}
                  />
                </>
              )}
              {variant === "card" && (
                <span
                  aria-hidden="true"
                  data-surface=""
                  data-slot="voucher-surface"
                  className="absolute inset-0 -z-1 rounded-(--glowyx-voucher-radius,var(--glowyx-radius-card,--theme(--radius-xl))) border-(length:--glowyx-line,1px) border-border bg-card shadow-foreground/6 shadow-xs"
                />
              )}
              <Dates from={from} until={until} today={today} />
              {children}
            </div>
            {region}
          </VoucherContext.Provider>
        </MoneyProvider>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    {
      "data-kind": kind,
      "data-variant": variant,
      "data-orientation": orientation,
      "data-size": size,
      "data-status": status,
    },
  );
});

/** The word for where it stands, and until when it holds. */
function Dates({
  from,
  until,
  today,
}: {
  from: PlainDate | undefined;
  until: PlainDate | undefined;
  today: PlainDate | null;
}) {
  const { status, isOver, words } = useVoucher("Voucher");
  const { locale } = useMoney();
  const write = (date: PlainDate) => formatDate(date, { dateStyle: "long", locale });

  const last = until === undefined ? undefined : write(until);
  const days = until === undefined || today === null ? undefined : daysBetween(today, until);
  let when = "";
  const isSoon = days !== undefined && days >= 0 && days < 3;
  if (from !== undefined && today !== null && today < from) when = words.from(write(from));
  else if (until !== undefined && isSoon) {
    const weekday = formatDate(until, { parts: { weekday: "long" }, locale });
    when = words.ends({ days, weekday });
  } else if (last) when = words.until(last);

  const word = {
    available: "",
    collected: words.collected,
    used: words.used,
    expired: words.expired(last),
  }[status];
  if (!word && !when) return null;
  return (
    <p
      data-slot="voucher-dates"
      className="m-0 mb-1 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-muted-foreground text-xs leading-4 wrap-anywhere"
    >
      {word && (
        <span
          data-slot="voucher-status"
          className={cn(
            "inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium text-foreground [print-color-adjust:exact] forced-colors:border",
            isOver ? "bg-muted" : "bg-success text-success-foreground",
          )}
        >
          {!isOver && (
            <CheckIcon
              aria-hidden="true"
              data-slot="voucher-status-icon"
              className="size-3 shrink-0"
              strokeWidth={3}
            />
          )}
          <span suppressHydrationWarning>{word}</span>
        </span>
      )}
      {!isOver && when && (
        <span
          data-slot="voucher-when"
          className={isSoon ? "font-medium text-foreground" : undefined}
          suppressHydrationWarning
        >
          {when}
        </span>
      )}
    </p>
  );
}

/** Our lights, deep enough for white words from end to end, in a dark theme too. */
const face = {
  "--from": `color-mix(in oklab, ${cobalt} 68%, oklch(0.27 0.13 268))`,
  "--to": `color-mix(in oklab, ${coral} 58%, oklch(0.3 0.14 350))`,
} as CSSProperties;

export interface VoucherValueOwnProps {
  /** Money: what it takes off, or what is on a gift card. */
  amount?: MoneyAmount | undefined;
  /** Per cent that it takes off: `15`. For 100 it says "Free". */
  percent?: number | undefined;
  /** What is left on a gift card that was used in part. */
  balance?: MoneyAmount | undefined;
  /** Words of your own in place of a figure, such as "Free delivery". */
  children?: ReactNode | undefined;
}

export type VoucherValueProps = VoucherValueOwnProps & PartProps<"div">;

/** What it is worth. Put it first in the Voucher. */
export const VoucherValue = forwardRef<HTMLDivElement, VoucherValueProps>(function VoucherValue(
  { amount, percent, balance, children, ...props },
  ref,
) {
  const { id, kind, variant, orientation, size, isOver, picture, words } =
    useVoucher("VoucherValue");
  const { format, locale } = useMoney({ trimZeros: true }, "VoucherValue");
  const isCard = kind === "gift-card";

  const full = amount === undefined ? "" : format(amount);
  let worth = children;
  let held = "";
  if (worth === undefined && percent !== undefined) {
    worth =
      percent >= 100
        ? words.free
        : words.off(
            new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 }).format(
              percent / 100,
            ),
          );
  } else if (worth === undefined && full) {
    const isPart = isCard && balance !== undefined && Number(balance) !== Number(amount);
    worth = isPart ? format(balance) : isCard ? full : words.off(full);
    if (isPart) held = words.leftOf(full);
  }

  const text = (
    <span
      id={`${id}-value`}
      data-slot="voucher-worth"
      className="flex min-w-0 flex-col wrap-anywhere"
    >
      <span
        data-slot="voucher-figure"
        className={cn(
          "font-semibold tabular-nums tracking-tight",
          size === "sm" ? "text-[1.375rem] leading-7" : "text-[1.75rem] leading-9",
          // On the narrow card of a phone the figure is smaller, rather than in two lines.
          isCard && size !== "sm" && "text-[clamp(1.25rem,20cqi,1.75rem)] leading-9",
          !isCard && (isOver ? "text-muted-foreground" : "text-primary"),
        )}
        suppressHydrationWarning
      >
        {worth}
      </span>
      {held && (
        <>
          {" "}
          <span
            data-slot="voucher-held"
            className={size === "sm" ? "text-xs leading-4" : "text-[0.8125rem] leading-5"}
            suppressHydrationWarning
          >
            {held}
          </span>
        </>
      )}
    </span>
  );

  return usePart(
    "div",
    "voucher-value",
    cn(
      "min-w-0",
      variant === "plain"
        ? "pe-5"
        : size === "sm"
          ? "px-(--glowyx-voucher-pad,--spacing(3.5))"
          : "px-(--glowyx-voucher-pad,--spacing(5))",
      layouts[orientation].value,
    ),
    {
      ...props,
      children: isCard ? (
        <span
          data-slot="voucher-face"
          // White on the veil keeps 4.5:1 also where the picture behind it is white, and so does the gradient.
          // Clip, not hidden: only so does it grow where its words need more height than a card has.
          className="@container relative isolate flex aspect-[1.586] w-full max-w-72 flex-col justify-end overflow-clip rounded-lg p-3 text-white shadow-sm [print-color-adjust:exact] forced-colors:border"
        >
          <span
            aria-hidden="true"
            data-slot="voucher-picture"
            className={cn(
              "absolute inset-0 -z-1 bg-[linear-gradient(115deg,var(--from)_15%,var(--to))] [&>:is(img,svg,picture,video)]:size-full [&>:is(img,svg,video)]:object-cover",
              isOver && "grayscale",
            )}
            style={face}
          >
            {picture}
          </span>
          {picture != null && (
            <span
              aria-hidden="true"
              data-slot="voucher-veil"
              className="absolute inset-0 -z-1 bg-[linear-gradient(to_top,rgb(0_0_0/0.58)_65%,transparent)] forced-colors:hidden"
            />
          )}
          {text}
        </span>
      ) : (
        text
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    { "data-kind": kind },
  );
});

export interface VoucherTitleOwnProps {
  /** Which heading it is: 2 to 6. Default `3`. */
  headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
}

export type VoucherTitleProps = VoucherTitleOwnProps & PartProps<"h3">;

/** What it is for. With the worth it names the Voucher. */
export const VoucherTitle = forwardRef<HTMLHeadingElement, VoucherTitleProps>(function VoucherTitle(
  { headingLevel = 3, ...props },
  ref,
) {
  const { id, size } = useVoucher("VoucherTitle");
  return usePart(
    `h${headingLevel}` as "h3",
    "voucher-title",
    cn(
      "m-0 min-w-0 font-semibold wrap-anywhere",
      size === "sm" ? "text-sm leading-5" : "text-base leading-6",
    ),
    { ...props, id: `${id}-title` },
    ref as ForwardedRef<HTMLElement>,
  );
});

/** Breaks at a dash before it breaks anywhere else. */
function withBreaks(code: string): ReactNode {
  return (code.match(/[^-]*-|[^-]+/g) ?? []).map((part, at) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: the pieces of one text, and none moves
    <Fragment key={at}>
      {at > 0 && <wbr />}
      {part}
    </Fragment>
  ));
}

export interface VoucherCodeOwnProps {
  /** The code. Without one it draws nothing until `onCollect` has given one. */
  value?: string | undefined;
  /** Shows only its end until somebody asks for it. Default `true` for a gift card. */
  hidden?: boolean | undefined;
  /** The code drawn for a till, such as a QR code. While the code is hidden this is too. */
  children?: ReactNode | undefined;
}

export type VoucherCodeProps = VoucherCodeOwnProps & Omit<PartProps<"div">, "hidden">;

/** The code, with a button that copies it, also while it is hidden. */
export const VoucherCode = forwardRef<HTMLDivElement, VoucherCodeProps>(function VoucherCode(
  { value, hidden, children, ...props },
  ref,
) {
  const { kind, size, isOver, words, code: given } = useVoucher("VoucherCode");
  const code = value ?? given;
  const canHide = hidden ?? kind === "gift-card";
  const [isShown, setShown] = useState(false);
  const isHidden = canHide && !isShown;

  const letters = (code ?? "").replace(/[\s-]/g, "");
  // The end of a short one would give away half of it.
  const end = letters.length >= 8 ? letters.slice(-4) : "";
  const element = usePart(
    "div",
    "voucher-code",
    "mt-3 flex min-w-0 flex-col items-start gap-2",
    {
      ...props,
      children: (
        <>
          {!isHidden && children}
          <div
            data-slot="voucher-code-box"
            className={cn(
              "relative flex max-w-full items-center rounded-md border border-input border-dashed bg-background ps-3",
              size === "sm" ? "min-h-8" : "min-h-10",
              isOver ? "pe-3" : "pe-1",
            )}
          >
            <bdi
              dir="ltr"
              data-slot="voucher-code-text"
              className={cn(
                "me-1 min-w-0 py-1 font-medium font-mono wrap-anywhere",
                // Smaller once, and then it takes a second line.
                size === "sm" || letters.length > 12
                  ? "text-[0.8125rem] leading-5"
                  : "text-[0.9375rem] leading-6 tracking-wide",
                isOver && "text-muted-foreground",
                !isHidden && "select-all",
              )}
            >
              {isHidden ? (
                <>
                  <span data-slot="voucher-code-read" className="sr-only">
                    {words.hiddenCode(end)}
                  </span>
                  <span data-slot="voucher-code-dots" aria-hidden="true">
                    {`•••• ${end}`.trim()}
                  </span>
                </>
              ) : (
                withBreaks(code ?? "")
              )}
            </bdi>
            {canHide && (
              <IconButton
                size="sm"
                label={isHidden ? words.showCode : words.hideCode}
                onClick={() => setShown(isHidden)}
                className="text-muted-foreground"
              >
                {isHidden ? <EyeIcon /> : <EyeOffIcon />}
              </IconButton>
            )}
            {!isOver && (
              <CopyButton
                size="sm"
                value={code ?? ""}
                label={words.copyCode}
                copiedLabel={words.copied}
                className="text-muted-foreground"
              />
            )}
          </div>
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    { "data-hidden": isHidden ? "" : undefined },
  );
  return code ? element : null;
});

export interface VoucherTermsOwnProps {
  /** What people have to know, in a few words that always show: "From €40, not on gift cards". */
  children?: ReactNode | undefined;
  /** All the rest, behind a button. */
  more?: ReactNode | undefined;
}

export type VoucherTermsProps = VoucherTermsOwnProps & PartProps<"div">;

/** From what sum it counts and on which goods. A coupon always needs them. */
export const VoucherTerms = forwardRef<HTMLDivElement, VoucherTermsProps>(function VoucherTerms(
  { children, more, ...props },
  ref,
) {
  const { words, noteTerms } = useVoucher("VoucherTerms");
  const isSaid = children != null && children !== false && children !== "";
  useEffect(() => {
    if (isSaid) noteTerms();
  });
  return usePart(
    "div",
    "voucher-terms",
    "mt-1 min-w-0 text-muted-foreground text-xs leading-5 wrap-anywhere",
    {
      ...props,
      children: (
        <>
          {children}
          {more != null && more !== false && (
            <Collapsible>
              <CollapsibleTrigger
                render={<Button variant="link" size="sm" />}
                className="group/terms h-6 gap-1 px-0 text-foreground text-xs"
              >
                {words.moreTerms}
                <ChevronDownIcon
                  aria-hidden="true"
                  data-slot="voucher-terms-arrow"
                  className="size-3.5 transition-transform duration-150 group-aria-expanded/terms:rotate-180 motion-reduce:transition-none"
                />
              </CollapsibleTrigger>
              <CollapsibleContent className="text-xs leading-5">{more}</CollapsibleContent>
            </Collapsible>
          )}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
  );
});

/** What `onCollect` answers: nothing, the code that it gave, or why it can't be collected. */
export type VoucherAnswer =
  // biome-ignore lint/suspicious/noConfusingVoidType: a handler that returns nothing has collected it.
  void | undefined | { code?: string | undefined; error?: ReactNode | undefined };

export interface VoucherActionOwnProps {
  /**
   * Puts it with what the customer has. Return the promise of your request. It resolves with nothing,
   * with `{ code: "SPRING15" }`, or with `{ error: "All are gone" }`.
   */
  onCollect?: (() => VoucherAnswer | Promise<VoucherAnswer>) | undefined;
  /** Runs with what `onCollect` threw. Without this handler it goes to the console. */
  onError?: ((error: unknown) => void) | undefined;
  /** The goods it is for: a link in place of the button, or after collecting. */
  href?: string | undefined;
  /** The word on the button, or on the link when there is no `onCollect`. */
  children?: ReactNode | undefined;
}

export type VoucherActionProps = VoucherActionOwnProps &
  Omit<PartProps<"div">, keyof VoucherActionOwnProps>;

/** Collects it with one press, or leads to its goods. Once it is used or expired there is none. */
export const VoucherAction = forwardRef<HTMLDivElement, VoucherActionProps>(function VoucherAction(
  { onCollect, onError, href, children, ...props },
  ref,
) {
  const { size, status, isOver, words, collect } = useVoucher("VoucherAction");
  const [refusal, setRefusal] = useState<ReactNode>(null);
  const { run, pending, error } = useAsyncAction(() => onCollect?.(), {
    onSuccess: (answer) => {
      const reason = answer?.error;
      if (reason != null && reason !== false) setRefusal(reason === "" ? words.refused : reason);
      else collect(answer?.code);
    },
    onError: (reason) => (onError ? onError(reason) : console.error(reason)),
  });
  const isButton = onCollect !== undefined && status === "available";
  const problem = pending ? null : (refusal ?? (error === null ? null : words.failed));
  const word = onCollect ? undefined : children;

  const element = usePart(
    "div",
    "voucher-action",
    "mt-3 flex min-w-0 flex-col items-start gap-1.5",
    {
      ...props,
      children: (
        <>
          {isButton && (
            <Button
              size={size === "sm" ? "sm" : "md"}
              loading={pending}
              className="max-w-full"
              onClick={() => {
                setRefusal(null);
                void run();
              }}
            >
              {children ?? words.collect}
            </Button>
          )}
          {!isButton && href !== undefined && (
            <a
              {...linkTo(href)}
              data-slot="voucher-link"
              className={cn(
                buttonVariants({ variant: onCollect ? "outline" : "default", size }),
                "max-w-full",
              )}
            >
              {word ?? words.shop}
            </a>
          )}
          {isButton && (
            <InlineMessage
              data-slot="voucher-error"
              tone="error"
              live="assertive"
              className={problem ? "text-destructive" : undefined}
            >
              {problem ?? ""}
            </InlineMessage>
          )}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
  );
  return isOver || (!isButton && href === undefined) ? null : element;
});
