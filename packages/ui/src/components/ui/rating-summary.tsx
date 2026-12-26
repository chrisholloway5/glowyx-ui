"use client";

import { Toggle as BaseToggle } from "@base-ui/react/toggle";
import { ToggleGroup as BaseToggleGroup } from "@base-ui/react/toggle-group";
import { cn } from "cn";
import { StarIcon } from "lucide-react";
import {
  type AnimationEvent,
  createContext,
  type ForwardedRef,
  forwardRef,
  type HTMLAttributes,
  type MouseEvent,
  type ReactNode,
  type Ref,
  type RefObject,
  useContext,
  useRef,
  useState,
} from "react";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useReveal } from "../../hooks/use-reveal.js";
import { runsScript } from "../../lib/script-address.js";
import { toneRing } from "../../lib/tone-styles.js";
import { RatingDisplay } from "./rating.js";

export interface RatingSummaryLabels {
  /** What is read for the score. Default "4.6 out of 5". */
  score: (average: string, max: string) => string;
  /** How many reviews there are. `written` is the number in the page's language, and may be short: "12.3K". Default "312 reviews". */
  count: (count: number, written: string) => string;
  /** Stands in place of a score. Default "No reviews yet". */
  none: string;
  /** The name of the rows when they are buttons. Default "Filter by stars". */
  filter: string;
  /** The name of the rows when they are a list. Default "Reviews by stars". */
  spread: string;
  /** What is read for a row. Default "5 stars, 70%, 218 reviews". */
  bar: (score: number, count: number, written: { count: string; share: string }) => string;
  /**
   * Says in words where a mark stands on a scale, from -1 at `low` to 1 at `high`. Default "Small",
   * "Slightly small" or what is in the middle.
   */
  scale: (value: number, ends: { low: string; middle: string; high: string }) => string;
}

const reviews = (count: number, written: string) =>
  `${written} ${count === 1 ? "review" : "reviews"}`;

const defaultLabels: RatingSummaryLabels = {
  score: (average, max) => `${average} out of ${max}`,
  count: reviews,
  none: "No reviews yet",
  filter: "Filter by stars",
  spread: "Reviews by stars",
  bar: (score, count, written) =>
    `${score} ${score === 1 ? "star" : "stars"}, ${written.share}, ${reviews(count, written.count)}`,
  scale: (value, { low, middle, high }) => {
    const end = value < 0 ? low : high;
    if (Math.abs(value) < 0.2 || !end) return middle;
    return Math.abs(value) < 0.6 ? `Slightly ${end.toLowerCase()}` : end;
  },
};

type Size = "sm" | "md" | "lg";
type Layout = "inline" | "stacked" | "split";

export interface RatingSummaryOwnProps {
  /** The average. Without it, it is worked out from `distribution`. It is rounded down: 4.95 is shown as 4.9. */
  average?: number | null | undefined;
  /** How many reviews there are. Default: the sum of `distribution`. Always give one of the two: an average alone misleads. */
  count?: number | null | undefined;
  /** How many gave each number of stars: `{ 5: 218, 4: 62, 3: 19, 2: 6, 1: 7 }`. */
  distribution?: Readonly<Record<number, number>> | null | undefined;
  /** The best score. Above 5 it is written, "8.7/10", in place of stars. Default `5`. */
  max?: number | undefined;
  /**
   * `inline` is one line for a product's name, `stacked` has the bars below the score, and `split`
   * beside it where there is room. Default `"stacked"`.
   */
  layout?: Layout | undefined;
  /** Default `"md"`. */
  size?: Size | undefined;
  /** Makes the number of reviews a link, such as `"#reviews"`. */
  countHref?: string | undefined;
  /** Runs when the number of reviews is pressed. Without `countHref` it is a button. */
  onCountClick?: ((event: MouseEvent<HTMLElement>) => void) | undefined;
  /** Stands after "No reviews yet", such as a button to write the first one. */
  empty?: ReactNode | undefined;
  /** The language of the numbers. Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** The words, for another language. */
  labels?: Partial<RatingSummaryLabels> | undefined;
  /** The parts, in an order of your own. Default: the score, and the bars when there is a `distribution`. */
  children?: ReactNode | undefined;
}

export type RatingSummaryProps = RatingSummaryOwnProps & PartProps<"div">;

interface Row {
  score: number;
  count: number;
  /** Of all reviews: 0 to 1, for the length of the bar. */
  part: number;
  /** In whole per cent, and all of them make 100. */
  share: number;
}

interface Summary {
  average: number | null;
  count: number | null;
  rows: readonly Row[];
  max: number;
  layout: Layout;
  size: Size;
  language: Intl.LocalesArgument;
  words: RatingSummaryLabels;
  countHref?: string | undefined;
  onCountClick?: ((event: MouseEvent<HTMLElement>) => void) | undefined;
  empty?: ReactNode | undefined;
}

const SummaryContext = createContext<Summary>({
  average: null,
  count: null,
  rows: [],
  max: 5,
  layout: "stacked",
  size: "md",
  language: "en-US",
  words: defaultLabels,
});

/** Down to a tenth, so that only a perfect score is shown as one. A hair more, or 4.6 would become 4.5. */
const tenths = (value: number) => Math.floor(value * 10 + 1e-6) / 10;

const amount = (value: number | undefined) =>
  value !== undefined && Number.isFinite(value) ? Math.max(0, value) : 0;

/** A row for each score, the lowest first. The per cents that rounding down leaves go to those it took most from. */
function rowsOf(distribution: Readonly<Record<number, number>>, max: number): Row[] {
  const counts = Array.from({ length: max }, (_, index) => amount(distribution[index + 1]));
  const total = counts.reduce((sum, count) => sum + count, 0);
  const rows = counts.map((count, index) => {
    const part = total > 0 ? count / total : 0;
    return { score: index + 1, count, part, share: Math.floor(part * 100 + 1e-9) };
  });
  const left = total > 0 ? 100 - rows.reduce((sum, { share }) => sum + share, 0) : 0;
  const lost = (row: Row) => row.part * 100 - row.share;
  for (const row of [...rows].sort((a, b) => lost(b) - lost(a)).slice(0, left)) row.share += 1;
  return rows;
}

const textSizes = { sm: "text-xs", md: "text-sm", lg: "text-base" };

const layoutClasses: Record<Layout, string> = {
  inline: "inline-flex max-w-full flex-wrap items-center gap-x-1.5 align-middle",
  stacked: "flex flex-col gap-4",
  split: "flex flex-wrap items-center gap-x-8 gap-y-5",
};

/** The average of the reviews, with how many there are and how their stars are spread. */
export const RatingSummary = forwardRef<HTMLDivElement, RatingSummaryProps>(function RatingSummary(
  {
    average,
    count,
    distribution,
    max: best = 5,
    layout = "stacked",
    size = "md",
    countHref,
    onCountClick,
    empty,
    locale,
    labels,
    children,
    ...props
  },
  ref,
) {
  const max = Math.max(1, Math.floor(best) || 1);
  const rows = distribution ? rowsOf(distribution, max) : [];
  const total = rows.reduce((sum, row) => sum + row.count, 0);
  const known = count != null && Number.isFinite(count) ? Math.max(0, count) : undefined;
  const reckoned =
    total > 0 ? rows.reduce((sum, row) => sum + row.score * row.count, 0) / total : undefined;
  const mean = average ?? reckoned;
  const hasScore = mean !== undefined && Number.isFinite(mean) && known !== 0;
  const summary: Summary = {
    average: hasScore ? tenths(Math.min(Math.max(mean, 0), max)) : null,
    count: known ?? (distribution ? total : null),
    // Bars beside "No reviews yet" would contradict it.
    rows: total > 0 && known !== 0 ? rows : [],
    max,
    layout,
    size,
    language: useFormatLocale(locale),
    words: { ...defaultLabels, ...labels },
    countHref,
    onCountClick,
    empty,
  };
  const element = usePart(
    // Phrasing content, so that the line may stand in a paragraph or a heading.
    layout === "inline" ? "span" : "div",
    "rating-summary",
    cn("min-w-0 text-foreground", textSizes[size], layoutClasses[layout]),
    {
      ...props,
      children: children ?? (
        <>
          <RatingSummaryScore />
          {layout !== "inline" && <RatingSummaryBars readOnly />}
        </>
      ),
    } as PartProps<"div">,
    ref as ForwardedRef<HTMLElement>,
    { "data-layout": layout, "data-size": size },
  );
  return <SummaryContext.Provider value={summary}>{element}</SummaryContext.Provider>;
});

/** Text that is seen, with other words for a screen reader where the two differ. */
function Words({ seen, read }: { seen: ReactNode; read: string }) {
  if (seen === read) return <>{seen}</>;
  return (
    <>
      <span
        data-slot="rating-summary-words"
        className="sr-only select-none"
        suppressHydrationWarning
      >
        {read}
      </span>
      <span data-slot="rating-summary-seen" aria-hidden="true" suppressHydrationWarning>
        {seen}
      </span>
    </>
  );
}

const pressable =
  "inline-flex min-h-6 min-w-6 cursor-(--glowyx-cursor-action,pointer) items-center rounded-sm underline decoration-current/40 underline-offset-4 transition-colors duration-150 hover:text-foreground hover:decoration-current focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring motion-reduce:transition-none";

function Count() {
  const { count, max, layout, language, words, countHref, onCountClick } =
    useContext(SummaryContext);
  if (count === null) return null;
  const href = runsScript(countHref) ? undefined : countHref;
  const full = new Intl.NumberFormat(language).format(count);
  const short =
    count < 10_000
      ? full
      : new Intl.NumberFormat(language, {
          notation: "compact",
          maximumFractionDigits: 1,
        }).format(count);
  const text = (
    <Words
      // "4.6 ★ 312" is understood. Without the star, "8.7/10 312" is not.
      seen={layout === "inline" && max === 5 ? short : words.count(count, short)}
      read={words.count(count, full)}
    />
  );
  const shared = {
    "data-slot": "rating-summary-count",
    className: cn(
      "relative text-muted-foreground tabular-nums",
      (href !== undefined || onCountClick) && pressable,
    ),
  };
  if (href !== undefined) {
    return (
      <a {...shared} href={href} onClick={onCountClick}>
        {text}
      </a>
    );
  }
  if (onCountClick) {
    return (
      <button type="button" {...shared} onClick={onCountClick}>
        {text}
      </button>
    );
  }
  return (
    <span suppressHydrationWarning {...shared}>
      {text}
    </span>
  );
}

const scoreSizes = { sm: "text-4xl", md: "text-5xl", lg: "text-6xl" };
const starSizes = { sm: "size-3.5", md: "size-4", lg: "size-5" };

export type RatingSummaryScoreProps = Omit<PartProps<"div">, "children">;

/** The average with its stars and the number of reviews, or the words for none. */
export const RatingSummaryScore = forwardRef<HTMLDivElement, RatingSummaryScoreProps>(
  function RatingSummaryScore(props, ref) {
    const { average, max, layout, size, language, words, empty } = useContext(SummaryContext);
    const inline = layout === "inline";
    const write = (value: number, minimumFractionDigits = 0) =>
      new Intl.NumberFormat(language, { minimumFractionDigits, maximumFractionDigits: 1 }).format(
        value,
      );
    // Ten stars take more room than they say. In a line there is one, which stands for five.
    const hasStars = inline ? max === 5 : max <= 5;

    const score = average !== null && (
      <>
        <span
          data-slot="rating-summary-average"
          className={cn(
            "relative font-semibold tabular-nums",
            !inline && ["leading-none tracking-tight", scoreSizes[size]],
          )}
        >
          <Words
            read={words.score(write(average), write(max))}
            seen={
              <>
                {write(average, 1)}
                {!hasStars && (
                  <span
                    data-slot="rating-summary-max"
                    className={cn(
                      "font-normal text-muted-foreground tracking-normal",
                      !inline && "text-[0.4em]",
                    )}
                    suppressHydrationWarning
                  >
                    /{write(max)}
                  </span>
                )}
              </>
            }
          />
        </span>{" "}
        {hasStars && (
          <span data-slot="rating-summary-stars" aria-hidden="true" className="inline-flex">
            {inline ? (
              <StarIcon
                data-slot="rating-summary-star"
                className={cn(
                  "fill-warning text-(--glowyx-tone) forced-colors:fill-[CanvasText] forced-colors:text-[CanvasText]",
                  toneRing.warning,
                  starSizes[size],
                )}
              />
            ) : (
              <RatingDisplay
                value={average}
                max={max}
                size={size === "lg" ? "md" : "sm"}
                locale="en"
              />
            )}
          </span>
        )}
        <Count />
      </>
    );

    return usePart(
      inline ? "span" : "div",
      "rating-summary-score",
      cn(
        "min-w-0",
        textSizes[size],
        inline
          ? "inline-flex flex-wrap items-center gap-x-1"
          : "flex shrink-0 flex-col items-start gap-2",
      ),
      {
        ...props,
        children: score || (
          <>
            <span data-slot="rating-summary-none" className="text-muted-foreground">
              {words.none}
            </span>{" "}
            {empty}
          </>
        ),
      } as PartProps<"div">,
      ref as ForwardedRef<HTMLElement>,
    );
  },
);

interface Bars {
  canFilter: boolean;
  chosen: number | null;
}

const BarsContext = createContext<Bars>({ canFilter: false, chosen: null });

export interface RatingSummaryBarsOwnProps {
  /** The chosen score, or `null` for none. */
  value?: number | null | undefined;
  /** The score that is chosen at the start. Default `null`. */
  defaultValue?: number | null | undefined;
  /**
   * Makes every row a button, and runs with its score, or with `null` when the chosen one is pressed
   * again. Without it the rows are a list to read.
   */
  onValueChange?:
    | ((value: number | null, details: BaseToggleGroup.ChangeEventDetails) => void)
    | undefined;
  /** Keeps the rows a list to read, with the chosen one marked. Default `false`. */
  readOnly?: boolean | undefined;
  /** The best score first, or last. Default `"descending"`. */
  order?: "descending" | "ascending" | undefined;
  /** The rows, as `RatingSummaryBar`. Default: one for each score. */
  children?: ReactNode | undefined;
}

export type RatingSummaryBarsProps = RatingSummaryBarsOwnProps &
  Omit<HTMLAttributes<HTMLElement>, "defaultValue" | "children">;

// The fill slides in from the start of its track, which cuts it off, so its round end isn't stretched.
const keyframes =
  "@keyframes glowyx-rating-summary-grow{from{transform:translateX(calc(-100% * var(--glowyx-rating-summary-dir, 1)))}}";

/** A row for each score with its share of the reviews. It can filter them. Draws nothing without reviews. */
export const RatingSummaryBars = forwardRef<HTMLElement, RatingSummaryBarsProps>(
  function RatingSummaryBars(
    {
      value,
      defaultValue = null,
      onValueChange,
      readOnly = false,
      order = "descending",
      className,
      children,
      onAnimationEnd,
      ...props
    },
    forwardedRef,
  ) {
    const { rows, layout, size, words } = useContext(SummaryContext);
    const [own, setOwn] = useState(defaultValue);
    const chosen = value === undefined ? own : value;
    const canFilter = !readOnly && onValueChange !== undefined;
    const root = useRef<HTMLElement>(null);
    const ref = useMergedRefs<HTMLElement>(root, forwardedRef);
    const [state, settle] = useReveal(root as RefObject<Element>);
    if (rows.length === 0) return null;

    const scores = rows.map(({ score }) => score);
    if (order === "descending") scores.reverse();
    const shared = {
      "aria-label": canFilter ? words.filter : words.spread,
      ...props,
      "data-slot": "rating-summary-bars",
      "data-reveal": state === "auto" ? undefined : state,
      className: cn(
        "group/bars m-0 grid w-full min-w-0 list-none grid-cols-[auto_minmax(2rem,1fr)_auto_auto] gap-x-3 p-0",
        // Beside a score it takes the room that is left, and a line of its own below 14rem.
        layout === "split" && "flex-[1_1_14rem]",
        canFilter ? "gap-y-0.5" : "gap-y-1.5",
        textSizes[size],
        toneRing.warning,
        className,
      ),
      onAnimationEnd: (event: AnimationEvent<HTMLElement>) => {
        onAnimationEnd?.(event);
        settle();
      },
      children: (
        <>
          {children ?? scores.map((score) => <RatingSummaryBar key={score} score={score} />)}
          {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
          <style {...{ href: "glowyx-rating-summary", precedence: "default" }}>{keyframes}</style>
        </>
      ),
    };
    return (
      <BarsContext.Provider value={{ canFilter, chosen }}>
        {canFilter ? (
          <BaseToggleGroup
            {...shared}
            ref={ref as Ref<HTMLDivElement>}
            orientation="vertical"
            value={chosen === null ? [] : [String(chosen)]}
            onValueChange={([next], details) => {
              const score = next === undefined ? null : Number(next);
              onValueChange(score, details);
              if (!details.isCanceled) setOwn(score);
            }}
          />
        ) : (
          // biome-ignore lint/a11y/noRedundantRoles: Safari takes a list without bullets for no list.
          <ul {...shared} ref={ref as Ref<HTMLUListElement>} role="list" />
        )}
      </BarsContext.Provider>
    );
  },
);

const trackSizes = {
  sm: "h-(--glowyx-rating-summary-height,--spacing(1.5))",
  md: "h-(--glowyx-rating-summary-height,--spacing(2))",
  lg: "h-(--glowyx-rating-summary-height,--spacing(2.5))",
};

const trackClasses = [
  "relative block w-full overflow-hidden rounded-(--glowyx-rating-summary-radius,var(--glowyx-radius-control,calc(var(--radius)*4))) bg-muted",
  "[print-color-adjust:exact] print:border print:border-input print:bg-transparent",
  "forced-colors:border forced-colors:border-[CanvasText]",
].join(" ");

const fillClasses =
  "block h-full rounded-(--glowyx-rating-summary-radius,var(--glowyx-radius-control,calc(var(--radius)*4))) bg-(--glowyx-tone) shadow-[0_0_8px_color-mix(in_oklab,var(--glowyx-tone)_calc(var(--glow-dark,0)*60%),transparent)] forced-colors:bg-[Highlight]";

const growClasses = [
  "rtl:[--glowyx-rating-summary-dir:-1]",
  "motion-safe:animate-[glowyx-rating-summary-grow_700ms_cubic-bezier(0.2,0.8,0.2,1)_backwards]",
  "group-data-[reveal=done]/bars:animate-none group-data-[reveal=armed]/bars:animate-none",
  "group-data-[reveal=armed]/bars:not-print:-translate-x-full rtl:group-data-[reveal=armed]/bars:not-print:translate-x-full",
].join(" ");

const rowClasses =
  "relative col-span-full grid w-full grid-cols-subgrid items-center rounded-md text-start";

const filterClasses = [
  "min-h-7 cursor-(--glowyx-cursor-action,pointer) border border-transparent px-2 py-0.5",
  "transition-[color,background-color,border-color] duration-150 motion-reduce:transition-none",
  "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
  "not-disabled:hover:bg-muted disabled:cursor-(--glowyx-cursor-disabled,not-allowed) disabled:text-muted-foreground forced-colors:disabled:text-[GrayText]",
  // A track of the same grey as the row under the pointer would vanish.
  "not-disabled:hover:[&_[data-slot=rating-summary-track]]:bg-foreground/15",
].join(" ");

const chosenClasses =
  "border-primary bg-primary/10 not-disabled:hover:bg-primary/15 forced-colors:border-2 forced-colors:border-[Highlight]";

export interface RatingSummaryBarOwnProps {
  /** Which score the row is of. */
  score: number;
  /** Stands in place of the number and its star, such as a word: "Excellent". */
  children?: ReactNode | undefined;
}

export type RatingSummaryBarProps = RatingSummaryBarOwnProps &
  Omit<HTMLAttributes<HTMLElement>, "children">;

/** One row of the bars: its score, a bar, the share and the number. */
export const RatingSummaryBar = forwardRef<HTMLElement, RatingSummaryBarProps>(
  function RatingSummaryBar({ score, children, className, ...props }, ref) {
    const { rows, max, size, language, words } = useContext(SummaryContext);
    const { canFilter, chosen } = useContext(BarsContext);
    const { count, part, share } = rows.find((row) => row.score === score) ?? {
      count: 0,
      part: 0,
      share: 0,
    };
    const isChosen = chosen === score;
    const isFaded = chosen !== null && !isChosen;
    const written = {
      count: new Intl.NumberFormat(language).format(count),
      share: new Intl.NumberFormat(language, { style: "percent" }).format(share / 100),
    };

    const content = (
      <>
        <span data-slot="rating-summary-words" className="sr-only" suppressHydrationWarning>
          {words.bar(score, count, written)}
        </span>
        <span
          data-slot="rating-summary-bar-label"
          aria-hidden="true"
          className="inline-flex items-center gap-1 font-medium tabular-nums"
        >
          {children ?? (
            <>
              {/* As wide as the widest, so that the stars stand below each other. */}
              <span
                data-slot="rating-summary-bar-score"
                className={cn("text-end", max > 9 && "min-w-[2ch]")}
                suppressHydrationWarning
              >
                {new Intl.NumberFormat(language).format(score)}
              </span>
              {max <= 5 && (
                <StarIcon
                  data-slot="rating-summary-star"
                  className="size-[0.9em] fill-warning text-(--glowyx-tone) forced-colors:fill-[CanvasText] forced-colors:text-[CanvasText]"
                />
              )}
            </>
          )}
        </span>
        <span
          data-slot="rating-summary-track"
          aria-hidden="true"
          className={cn(trackClasses, trackSizes[size])}
        >
          {count > 0 && (
            <span
              data-slot="rating-summary-fill"
              className={cn(fillClasses, growClasses, isFaded && "opacity-45")}
              // One review of thousands is a dot, and not nothing.
              style={{ width: `max(${part * 100}%, 0.375rem)` }}
            />
          )}
        </span>
        <span
          data-slot="rating-summary-share"
          aria-hidden="true"
          className="text-end font-medium tabular-nums"
          suppressHydrationWarning
        >
          {written.share}
        </span>
        <span
          data-slot="rating-summary-number"
          aria-hidden="true"
          className="text-end text-muted-foreground tabular-nums"
          suppressHydrationWarning
        >
          {written.count}
        </span>
      </>
    );
    const shared = {
      ...props,
      "data-slot": "rating-summary-bar",
      "data-score": score,
      "data-selected": isChosen ? "" : undefined,
    };
    const fadedText = isFaded && "text-muted-foreground";

    if (!canFilter) {
      return (
        <li
          {...shared}
          ref={ref as Ref<HTMLLIElement>}
          aria-current={isChosen || undefined}
          className={cn(
            rowClasses,
            isChosen && ["border px-2 py-0.5", chosenClasses],
            fadedText,
            className,
          )}
        >
          {content}
        </li>
      );
    }
    return (
      <BaseToggle
        {...shared}
        ref={ref as Ref<HTMLButtonElement>}
        value={String(score)}
        // The chosen one stays in use, or nobody could take it back when its reviews are gone.
        disabled={count === 0 && !isChosen}
        className={cn(rowClasses, filterClasses, fadedText, isChosen && chosenClasses, className)}
      >
        {content}
      </BaseToggle>
    );
  },
);

export interface RatingSummaryAspect {
  /** What was asked: "Fit", "Quality". */
  label: string;
  /** For `"bar"` from 0 to the best score, for `"scale"` from -1 to 1, where 0 is just right. */
  value: number | null | undefined;
  /** The end at -1: "Small". */
  low?: string | undefined;
  /** What 0 means: "True to size". Default `"Just right"`. */
  middle?: string | undefined;
  /** The end at 1: "Large". */
  high?: string | undefined;
}

export interface RatingSummaryAspectsOwnProps {
  /** What people said of single things. One without a number is left out. */
  items: readonly RatingSummaryAspect[];
  /** How good each one is, or on which side of just right it lies. Default `"bar"`. */
  variant?: "bar" | "scale" | undefined;
}

export type RatingSummaryAspectsProps = RatingSummaryAspectsOwnProps &
  Omit<PartProps<"ul">, "children">;

/** What the reviews say of single things: a score for each, or a mark between two ends. */
export const RatingSummaryAspects = forwardRef<HTMLUListElement, RatingSummaryAspectsProps>(
  function RatingSummaryAspects({ items, variant = "bar", ...props }, ref) {
    const { max, size, language, words } = useContext(SummaryContext);
    const known = items.flatMap(({ value, ...item }) =>
      value != null && Number.isFinite(value) ? [{ ...item, value }] : [],
    );
    const list = usePart(
      "ul",
      "rating-summary-aspects",
      cn("m-0 flex w-full min-w-0 list-none flex-col gap-4 p-0", textSizes[size], toneRing.warning),
      {
        ...props,
        children: known.map(
          ({ label, value: given, low = "", middle = "Just right", high = "" }) => {
            const least = variant === "bar" ? 0 : -1;
            const most = variant === "bar" ? max : 1;
            const value = Math.min(Math.max(given, least), most);
            const at = `${((value - least) / (most - least)) * 100}%`;
            const written = new Intl.NumberFormat(language, {
              minimumFractionDigits: 1,
              maximumFractionDigits: 1,
            }).format(tenths(value));
            return (
              <li key={label} data-slot="rating-summary-aspect" className="flex flex-col gap-2">
                <span
                  data-slot="rating-summary-aspect-header"
                  className="flex flex-wrap justify-between gap-x-4"
                >
                  <span
                    data-slot="rating-summary-aspect-label"
                    className="wrap-break-word min-w-0 font-medium"
                  >
                    {label}
                  </span>{" "}
                  <span
                    data-slot="rating-summary-aspect-value"
                    className="relative wrap-break-word min-w-0 text-muted-foreground tabular-nums"
                  >
                    {variant === "bar" ? (
                      <Words
                        seen={written}
                        read={words.score(written, new Intl.NumberFormat(language).format(max))}
                      />
                    ) : (
                      words.scale(value, { low, middle, high })
                    )}
                  </span>
                </span>
                {variant === "bar" ? (
                  <span
                    data-slot="rating-summary-track"
                    aria-hidden="true"
                    className={cn(trackClasses, trackSizes[size])}
                  >
                    <span
                      data-slot="rating-summary-fill"
                      className={fillClasses}
                      style={{ width: at }}
                    />
                  </span>
                ) : (
                  <span data-slot="rating-summary-scale" aria-hidden="true" className="block">
                    <span
                      data-slot="rating-summary-line"
                      className="relative mx-1.5 flex h-3 items-center justify-between before:absolute before:inset-x-0 before:h-px before:bg-input forced-colors:before:bg-[CanvasText]"
                    >
                      {["start", "middle", "end"].map((tick) => (
                        <span
                          key={tick}
                          data-slot="rating-summary-tick"
                          className="h-1.5 w-px bg-input forced-colors:bg-[CanvasText]"
                        />
                      ))}
                      <span
                        data-slot="rating-summary-marker"
                        className="absolute -ms-1.5 size-3 rotate-45 rounded-[2px] border-2 border-background bg-(--glowyx-tone) [print-color-adjust:exact] forced-colors:bg-[Highlight]"
                        style={{ insetInlineStart: at }}
                      />
                    </span>
                    <span
                      data-slot="rating-summary-ends"
                      className="mt-1 flex justify-between gap-4 text-muted-foreground text-xs"
                    >
                      <span>{low}</span>
                      <span data-slot="rating-summary-end" className="text-end">
                        {high}
                      </span>
                    </span>
                  </span>
                )}
              </li>
            );
          },
        ),
      },
      ref as ForwardedRef<HTMLElement>,
      // Safari takes a list without bullets for no list.
      { role: "list", "data-variant": variant },
    );
    return known.length === 0 ? null : list;
  },
);
