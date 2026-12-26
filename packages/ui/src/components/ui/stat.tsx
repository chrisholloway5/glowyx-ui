import { cn } from "cn";
import { ArrowDownIcon, ArrowUpIcon, CircleHelpIcon } from "lucide-react";
import {
  Children,
  type CSSProperties,
  cloneElement,
  type ForwardedRef,
  forwardRef,
  isValidElement,
  type ReactNode,
  useId,
} from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { NumberText } from "./number-text.js";
import { Popover, PopoverContent, PopoverDescription, PopoverTrigger } from "./popover.js";
import { StatFigure } from "./stat-figure.js";

/*
 * No "use client": the parts draw what they are given, and take their size and state from the Stat
 * around them by its data attributes. The figure and the help are client components of their own.
 */

export interface StatOwnProps {
  /** The figure is 20, 30 or 36px high. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** Without a box, a card, or a card tinted in the primary colour with a glow. Default `"plain"`. */
  surface?: "plain" | "card" | "tinted" | undefined;
  /** Default `"start"`. */
  align?: "start" | "center" | "end" | undefined;
  /** Puts placeholders over all but the label, which keep the size of what was there. Default `false`. */
  loading?: boolean | undefined;
  /** Read to screen readers while it loads. Default `"Loading"`. */
  loadingLabel?: string | undefined;
}

export type StatProps = StatOwnProps & PartProps<"div">;

const surfaceClasses = {
  plain: "",
  card: "border border-border bg-card text-card-foreground shadow-foreground/6 shadow-xs",
  tinted: [
    "border border-primary/25 bg-[color-mix(in_oklab,--theme(--color-primary)_6%,--theme(--color-card))] text-card-foreground",
    "[--glowyx-stat-corner:100%] rtl:[--glowyx-stat-corner:0%]",
    "bg-[image:radial-gradient(70%_90%_at_var(--glowyx-stat-corner)_0%,color-mix(in_oklab,--theme(--color-primary)_calc(8%_+_14%_*_var(--glow-dark,0)),transparent),transparent)]",
  ],
};

const sizeClasses = {
  sm: "[--glowyx-stat-size:var(--glowyx-stat-value-text,1.25rem)]",
  md: "[--glowyx-stat-size:var(--glowyx-stat-value-text,1.875rem)]",
  lg: "[--glowyx-stat-size:var(--glowyx-stat-value-text,2.25rem)]",
};

const paddings = {
  sm: "p-(--glowyx-stat-pad,--spacing(4))",
  md: "p-(--glowyx-stat-pad,--spacing(5))",
  lg: "p-(--glowyx-stat-pad,--spacing(6))",
};

const aligns = { start: "text-start", center: "text-center", end: "text-end" };

/** A placeholder over a part, which keeps its place and its size. bg-muted is lost on a tinted tile. */
const placeholder = [
  "relative group-data-loading/stat:before:absolute group-data-loading/stat:before:inset-y-[8%] group-data-loading/stat:before:start-0",
  "motion-safe:group-data-loading/stat:before:animate-pulse group-data-loading/stat:before:rounded-md group-data-loading/stat:before:bg-foreground/10 forced-colors:group-data-loading/stat:before:border",
  "group-data-[align=end]/stat:before:start-auto group-data-[align=end]/stat:before:end-0",
].join(" ");

const wide = `${placeholder} group-data-loading/stat:before:w-3/5 group-data-[align=center]/stat:before:start-1/5`;
const full = `${placeholder} group-data-loading/stat:before:w-full`;

/** What is in the part while it loads: there for its size, and neither seen nor read. */
const hiddenWhileLoading = "group-data-loading/stat:invisible";

/**
 * One figure with its name. The parts go in it in any order. Pass a link to `render` to make the whole
 * tile pressable: a tile like that can't have a `help`.
 */
export const Stat = forwardRef<HTMLDivElement, StatProps>(function Stat(
  {
    size = "md",
    surface = "plain",
    align = "start",
    loading = false,
    loadingLabel = "Loading",
    children,
    ...props
  },
  ref,
) {
  const id = useId();
  let labelId: string | undefined;
  // Another element has a role of its own, and a link is named by all that is in it.
  const named = Boolean(props["aria-label"] || props["aria-labelledby"]);
  const isGroup = !props.render && !named;
  // Found here, since a server component has no context to tell its parts.
  const parts = Children.map(children, (child) => {
    if (!isGroup || labelId || !isValidElement<StatLabelProps>(child) || child.type !== StatLabel) {
      return child;
    }
    labelId = child.props.id ?? id;
    return child.props.id ? child : cloneElement(child, { id });
  });

  return usePart(
    "div",
    "stat",
    cn(
      "group/stat relative flex min-w-0 flex-col gap-1 rounded-(--glowyx-stat-radius,var(--glowyx-radius-card,--theme(--radius-xl)))",
      aligns[align],
      sizeClasses[size],
      surfaceClasses[surface],
      surface !== "plain" && paddings[size],
      "outline-ring focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-offset-2",
      surface === "plain"
        ? "[&:is(a,button):hover_[data-slot=stat-label]]:underline"
        : "transition-shadow duration-150 motion-reduce:transition-none [&:is(a,button)]:hover:inset-shadow-[0_0_0_20rem_color-mix(in_oklab,currentColor_4%,transparent)]",
    ),
    {
      ...props,
      children: (
        <>
          {parts}
          {loading && (
            <span data-slot="stat-loading" className="sr-only">
              {loadingLabel}
            </span>
          )}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    {
      ...(labelId && { "aria-labelledby": labelId }),
      ...((labelId || (named && !props.render)) && { role: "group" }),
      "aria-busy": loading || undefined,
      "data-size": size,
      "data-surface": surface,
      "data-align": align,
      "data-loading": loading ? "" : undefined,
    },
  );
});

export interface StatLabelOwnProps {
  /** Explains the figure. Adds a question mark that opens it. */
  help?: string | undefined;
  /** The name of the question mark. Default `"About this figure"`. */
  helpLabel?: string | undefined;
}

/** `id` goes on the words alone, so that they can name something. */
export type StatLabelProps = StatLabelOwnProps & PartProps<"div">;

/** What the figure is. Straight in the Stat, it names it. */
export const StatLabel = forwardRef<HTMLDivElement, StatLabelProps>(function StatLabel(
  { help, helpLabel = "About this figure", id, children, ...props },
  ref,
) {
  return usePart(
    "div",
    "stat-label",
    cn(
      // It takes what is left over in a row of tiles, so that their figures stand on one line below
      // names of one line and of two. With a chart in the tile that is what gives way.
      "flex grow group-has-[>[data-slot=stat-chart]]/stat:grow-0 items-start gap-1.5 text-muted-foreground text-sm leading-5",
      "group-data-[size=lg]/stat:text-base/6 group-data-[size=sm]/stat:text-[0.8125rem]",
      "group-data-[align=center]/stat:justify-center group-data-[align=end]/stat:justify-end",
    ),
    {
      ...props,
      children: (
        <>
          <span id={id} data-slot="stat-label-text" className="wrap-break-word min-w-0">
            {children}
          </span>
          {help && (
            <Popover>
              <PopoverTrigger
                aria-label={helpLabel}
                className="relative inline-flex h-[1lh] w-4 shrink-0 cursor-(--glowyx-cursor-action,pointer) items-center justify-center rounded-full outline-ring after:absolute after:-inset-x-1 after:-inset-y-0.5 hover:text-foreground focus-visible:text-foreground focus-visible:outline-(length:--glowyx-ring-width,3px)"
              >
                <CircleHelpIcon
                  aria-hidden="true"
                  data-slot="stat-help-icon"
                  className="size-3.5"
                />
              </PopoverTrigger>
              <PopoverContent aria-label={helpLabel}>
                <PopoverDescription>{help}</PopoverDescription>
              </PopoverContent>
            </Popover>
          )}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
  );
});

export interface StatValueOwnProps {
  /** The figure. Without one it shows a dash. Or put anything else in it as children. */
  value?: number | null | undefined;
  /** How it is written, such as `{ style: "currency", currency: "EUR" }`. */
  format?: Intl.NumberFormatOptions | undefined;
  /** A unit, such as `"kilometer"` or one of your own, such as `"kWh"`. */
  unit?: string | undefined;
  /** Default: the visitor's, once the page is awake, and en-US until then. */
  locale?: Intl.LocalesArgument | undefined;
  /** Read to screen readers in place of the dash. Default `"No value"`. */
  noValueLabel?: string | undefined;
}

export type StatValueProps = StatValueOwnProps & PartProps<"div">;

/** The figure. One that is too long for its tile gets smaller, and then short: 1.2M. */
export const StatValue = forwardRef<HTMLDivElement, StatValueProps>(function StatValue(
  { value, format, unit, locale, noValueLabel = "No value", children, ...props },
  ref,
) {
  return usePart(
    "div",
    "stat-value",
    cn(
      "min-w-0 font-semibold text-[length:var(--glowyx-stat-size,1.875rem)] tabular-nums leading-[1.2] tracking-tight",
      wide,
    ),
    {
      ...props,
      children: (
        <div data-slot="stat-value-content" className={cn("wrap-break-word", hiddenWhileLoading)}>
          {children ?? (
            <StatFigure
              value={value}
              format={format}
              unit={unit}
              locale={locale}
              noValueLabel={noValueLabel}
            />
          )}
        </div>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
  );
});

export interface StatChangeOwnProps {
  /**
   * A fraction: 0.12 is 12%. With `format` any number. Null, NaN and Infinity, which a division by an
   * earlier 0 gives, say that there is no earlier value.
   */
  value: number | null | undefined;
  /** Which way is good, and so green. With `"neither"` it has no colour. Default `"up"`. */
  good?: "up" | "down" | "neither" | undefined;
  /** What it is compared with, such as `"from last month"`. */
  from?: ReactNode | undefined;
  /** How it is written when it isn't a percentage. */
  format?: Intl.NumberFormatOptions | undefined;
  /** Default: the visitor's, once the page is awake, and en-US until then. */
  locale?: Intl.LocalesArgument | undefined;
  /** Read to screen readers before a rise, in place of the arrow and the plus. Default `"Up"`. */
  upLabel?: string | undefined;
  /** The same before a fall. Default `"Down"`. */
  downLabel?: string | undefined;
  /** Shown for a change of 0. Default `"No change"`. */
  noChangeLabel?: string | undefined;
  /** Shown when there is nothing to compare with. Default `"No earlier value"`. */
  noEarlierLabel?: string | undefined;
}

export type StatChangeProps = StatChangeOwnProps & Omit<PartProps<"div">, "children">;

/** Whether a number is written as 0, and so has no direction to show: 0.3 without decimals is. */
function isWrittenAsZero(value: number, format: Intl.NumberFormatOptions): boolean {
  // Only the digits count here, so in those that can be told from others, whatever the format's are.
  const digits = { ...format, numberingSystem: "latn" } as Intl.NumberFormatOptions;
  return !/[1-9]/.test(new Intl.NumberFormat("en-US", digits).format(value));
}

/** How the figure has changed: an arrow, a signed number and a colour that says whether that is good. */
export const StatChange = forwardRef<HTMLDivElement, StatChangeProps>(function StatChange(
  {
    value,
    good = "up",
    from,
    format,
    locale,
    upLabel = "Up",
    downLabel = "Down",
    noChangeLabel = "No change",
    noEarlierLabel = "No earlier value",
    ...props
  },
  ref,
) {
  const known = typeof value === "number" && Number.isFinite(value) ? value : null;
  const change =
    known !== null &&
    isWrittenAsZero(known, format ?? { style: "percent", maximumFractionDigits: 1 })
      ? 0
      : known;
  const direction = change ? (change > 0 ? "up" : "down") : undefined;
  const verdict =
    direction && good !== "neither" ? (direction === good ? "good" : "bad") : undefined;
  const Arrow = direction === "up" ? ArrowUpIcon : ArrowDownIcon;
  const written = format ? { format } : { percent: true, decimals: [0, 1] as const };

  return usePart(
    "div",
    "stat-change",
    cn("min-w-0 text-muted-foreground text-sm leading-5 group-data-[size=sm]/stat:text-xs/4", wide),
    {
      ...props,
      children: (
        <div
          data-slot="stat-change-content"
          className={cn(
            "relative flex flex-wrap items-center gap-x-1.5 group-data-[align=center]/stat:justify-center group-data-[align=end]/stat:justify-end",
            hiddenWhileLoading,
          )}
        >
          {direction ? (
            <span
              data-slot="stat-change-value"
              className={cn(
                "inline-flex items-center gap-0.5 font-medium",
                verdict === "good" && "text-success",
                verdict === "bad" && "text-destructive",
                !verdict && "text-foreground",
              )}
            >
              <Arrow
                aria-hidden="true"
                data-slot="stat-change-arrow"
                className="size-3.5 shrink-0"
              />
              <NumberText aria-hidden="true" signed value={change} locale={locale} {...written} />
              <span data-slot="stat-change-label" className="sr-only">
                {direction === "up" ? upLabel : downLabel}{" "}
                <NumberText value={Math.abs(change ?? 0)} locale={locale} {...written} />
              </span>
            </span>
          ) : (
            <span data-slot="stat-change-value">
              {change === null ? noEarlierLabel : noChangeLabel}
            </span>
          )}
          {from != null && change !== null && (
            <span data-slot="stat-change-from" className="wrap-break-word min-w-0">
              {from}
            </span>
          )}
        </div>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    { "data-direction": direction, "data-verdict": verdict },
  );
});

export type StatDetailProps = PartProps<"div">;

/** A line of small text, such as what is counted or until when. */
export const StatDetail = forwardRef<HTMLDivElement, StatDetailProps>(function StatDetail(
  { children, ...props },
  ref,
) {
  return usePart(
    "div",
    "stat-detail",
    cn("min-w-0 text-muted-foreground text-sm leading-5 group-data-[size=sm]/stat:text-xs/4", wide),
    {
      ...props,
      children: (
        <div data-slot="stat-detail-content" className={cn("wrap-break-word", hiddenWhileLoading)}>
          {children}
        </div>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
  );
});

export type StatChartProps = PartProps<"div">;

/** Room for a Sparkline, which it gives a height and the tile's width, or for a Progress. */
export const StatChart = forwardRef<HTMLDivElement, StatChartProps>(function StatChart(
  { children, ...props },
  ref,
) {
  return usePart(
    "div",
    "stat-chart",
    cn("mt-auto min-w-0 pt-2 group-data-loading/stat:before:top-2", full),
    {
      ...props,
      children: (
        <div
          data-slot="stat-chart-content"
          className={cn(
            // Only a Sparkline that still has its own size: a class for another one takes these away.
            "[&>[data-slot=sparkline].h-8]:h-10 [&>[data-slot=sparkline].w-24]:w-full",
            hiddenWhileLoading,
          )}
        >
          {children}
        </div>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
  );
});

export interface StatGroupOwnProps {
  /** What the figures are about, such as `"This month"`. Read to screen readers. */
  label: string;
  /**
   * How many stand side by side at most. There are fewer where they would be too narrow. Default
   * `"auto"`: as many as have room.
   */
  columns?: "auto" | 1 | 2 | 3 | 4 | 5 | 6 | undefined;
  /** Joins the tiles, with a line between them. For plain ones, inside a Card. Default `false`. */
  lines?: boolean | undefined;
}

export type StatGroupProps = StatGroupOwnProps & PartProps<"ul">;

/** Stats side by side, as wide as each other, with their figures on one line. */
export const StatGroup = forwardRef<HTMLUListElement, StatGroupProps>(function StatGroup(
  { label, columns = "auto", lines = false, style, children, ...props },
  ref,
) {
  return usePart(
    "ul",
    "stat-group",
    cn(
      "grid list-none",
      // A tile without a change or a detail among others that have one keeps its room below: a label
      // that took it would push the figure under the line of the others.
      "[&:has([data-slot=stat-change])_[data-slot=stat]:not(:has([data-slot=stat-change]))>[data-slot=stat-label]]:grow-0",
      "[&:has([data-slot=stat-detail])_[data-slot=stat]:not(:has([data-slot=stat-detail]))>[data-slot=stat-label]]:grow-0",
      lines
        ? [
            // Each tile has a line at its start and one above. Those at the edge are pulled out and cut.
            "overflow-hidden [--stat-gap:0rem] [&>li]:-ms-px [&>li]:-mt-px [&>li]:border-border [&>li]:border-s [&>li]:border-t",
            "[&>li>[data-slot=stat]]:rounded-none [&>li>[data-slot=stat]]:p-(--glowyx-stat-pad,--spacing(5)) [&>li>[data-slot=stat][data-size=sm]]:p-(--glowyx-stat-pad,--spacing(4)) [&>li>[data-slot=stat]]:-outline-offset-[3px]",
          ]
        : "gap-(--stat-gap) [--stat-gap:var(--glowyx-stat-gap,1rem)]",
      columns === "auto"
        ? "grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))]"
        : // A hair less than its share, or a rounded width would leave room for one column fewer.
          "grid-cols-[repeat(auto-fit,minmax(max(min(100%,8.5rem),(100%_-_(var(--glowyx-stat-columns)_-_1)_*_var(--stat-gap))_/_var(--glowyx-stat-columns)_-_0.1px),1fr))]",
    ),
    {
      ...props,
      style:
        columns === "auto"
          ? style
          : ({ "--glowyx-stat-columns": columns, ...style } as CSSProperties),
      children: Children.map(children, (child) =>
        child == null || typeof child === "boolean" ? null : (
          <li data-slot="stat-item" className="min-w-0 *:h-full">
            {child}
          </li>
        ),
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    // Safari takes a list without bullets for none.
    { role: "list", "aria-label": label },
  );
});
