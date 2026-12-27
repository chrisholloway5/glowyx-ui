import { cn } from "cn";
import { Sparkline, StatValue } from "glowyx-ui";
import { ArrowDownIcon, ArrowUpIcon } from "lucide-react";
import { type ComponentPropsWithoutRef, type ReactNode, useId } from "react";
import {
  type Figure,
  figures as ourFigures,
  labels as ourLabels,
  locale as ourLocale,
  text,
} from "./figures-row-data";
import { SayLoaded, Tile } from "./figures-row-state";

export interface FiguresRowProps extends Omit<ComponentPropsWithoutRef<"section">, "title"> {
  title?: ReactNode;
  /** What all of them are compared with, said once. */
  comparison?: ReactNode;
  /** Three to six. */
  figures?: readonly Figure[];
  /** Each in a card, all in one card with lines between them, or on the page as it is. */
  look?: "cards" | "joined" | "plain";
  /** The `id` of the figure that matters most. It comes first, in two columns and with a larger line. */
  main?: string;
  /** All of them are on their way. */
  loading?: boolean;
  /** Loads one figure again that failed. Until a promise that this returns is settled, its button works. */
  onRetry?: ((id: string) => unknown) | undefined;
  /** Opens more about a figure, on this page. Its name is a button then. */
  onOpen?: ((id: string) => void) | undefined;
  headingLevel?: 1 | 2 | 3 | 4 | 5;
  labels?: Partial<typeof ourLabels>;
  /** The language of the numbers. */
  locale?: string;
}

type Change = number | "same" | "new" | null;

/**
 * How far a figure has moved from the one before: a share of that one, or for a rate its points. `null` where
 * nothing can be compared, as a share of nothing, or of a loss, says nothing.
 */
function changeOf({ value, before, rate }: Figure): Change {
  if (value == null || before == null || !Number.isFinite(value - before)) return null;
  if (!rate && before < 0) return null;
  if (!rate && before === 0) return value === 0 ? "same" : "new";
  const change = rate ? (value - before) * 100 : (value - before) / before;
  // What would be written as 0 is no change.
  return Math.abs(change) < (rate ? 0.05 : 0.0005) ? "same" : change;
}

/** Below the first row of tiles, where there are two columns or three, or everywhere from there on. */
const next = {
  always: "@xl/figures:mt-(--figures-gap)",
  to4xl: "@xl/figures:@max-4xl/figures:mt-(--figures-gap)",
  to5xl: "@xl/figures:@max-5xl/figures:mt-(--figures-gap)",
};
const third = "@xl/figures:col-span-2";
const half = "@xl/figures:col-span-3";

interface Plan {
  list: string;
  tiles: readonly string[];
}

/** For each number of figures, columns that leave no hole and no single one in a row. */
const plans: Record<number, Plan> = {
  1: { list: "", tiles: [""] },
  2: { list: "@xl/figures:grid-cols-2", tiles: ["", ""] },
  3: { list: "@xl/figures:grid-cols-3", tiles: ["", "", ""] },
  4: {
    list: "@xl/figures:grid-cols-2 @4xl/figures:grid-cols-4",
    tiles: ["", "", next.to4xl, next.to4xl],
  },
  5: {
    list: "@xl/figures:grid-cols-6",
    tiles: [third, third, third, cn(half, next.always), cn(half, next.always)],
  },
  6: {
    list: "@xl/figures:grid-cols-3",
    tiles: ["", "", "", next.always, next.always, next.always],
  },
};

/** The same with a main figure, which is the first. */
const plansWithMain: Record<number, Plan> = {
  3: {
    list: "@xl/figures:grid-cols-2 @4xl/figures:grid-cols-4",
    tiles: ["@xl/figures:col-span-2", next.to4xl, next.to4xl],
  },
  4: {
    list: "@xl/figures:grid-cols-3 @5xl/figures:grid-cols-5",
    tiles: ["@xl/figures:col-span-3 @5xl/figures:col-span-2", next.to5xl, next.to5xl, next.to5xl],
  },
  5: {
    list: "@xl/figures:grid-cols-2 @4xl/figures:grid-cols-4",
    tiles: [
      "@xl/figures:col-span-2 @4xl/figures:row-span-8",
      next.to4xl,
      next.to4xl,
      next.always,
      next.always,
    ],
  },
  6: {
    list: "@xl/figures:grid-cols-6 @4xl/figures:grid-cols-12",
    tiles: [
      "@xl/figures:col-span-6",
      cn(third, "@4xl/figures:col-span-3", next.to4xl),
      cn(third, "@4xl/figures:col-span-3", next.to4xl),
      cn(third, "@4xl/figures:col-span-4", next.always),
      cn(half, "@4xl/figures:col-span-4", next.always),
      cn(half, "@4xl/figures:col-span-4", next.always),
    ],
  },
};

/** On a phone all of them are one list with lines between, whatever the look. */
const looks = {
  cards: {
    list: "border-border @max-xl/figures:rounded-xl @max-xl/figures:border @max-xl/figures:bg-card [--figures-gap:1rem]",
    tile: "px-4 @xl/figures:rounded-xl @xl/figures:border @xl/figures:border-border @xl/figures:bg-card @xl/figures:p-5 @xl/figures:shadow-foreground/6 @xl/figures:shadow-xs",
  },
  joined: {
    list: "overflow-hidden rounded-xl border border-border bg-card shadow-foreground/6 shadow-xs [--figures-gap:1px] @xl/figures:bg-border",
    tile: "px-4 @xl/figures:rounded-none @xl/figures:bg-card @xl/figures:p-5",
  },
  plain: { list: "[--figures-gap:2rem] @xl/figures:gap-x-8", tile: "" },
};

/** Three to six key figures side by side, each with its change and a small line. */
export function FiguresRow({
  title = text.title,
  comparison = text.comparison,
  figures = ourFigures,
  look = "cards",
  main,
  loading = false,
  onRetry,
  onOpen,
  headingLevel = 2,
  labels: ownLabels,
  locale = ourLocale,
  className,
  ...props
}: FiguresRowProps) {
  const titleId = useId();
  const labels = { ...ourLabels, ...ownLabels };
  const Heading = `h${headingLevel}` as "h2";
  const first = figures.find(({ id }) => id === main);
  const list = first ? [first, ...figures.filter((one) => one !== first)] : figures;
  const count = Math.min(6, list.length);
  const plan = (first && plansWithMain[count]) || plans[count];
  const { list: listLook, tile: tileLook } = looks[look];
  const isLoading = loading || figures.some(({ status }) => status === "loading");

  return (
    <section
      aria-labelledby={title ? titleId : undefined}
      {...props}
      className={cn("@container/figures w-full min-w-0 text-foreground", className)}
    >
      {/* Alone on a page it has room around it. In a Dashboard that has it already. */}
      <div className="wrap-break-word flex flex-col gap-4 p-4 in-data-[slot=dashboard]:p-0! @2xl/figures:p-6">
        {(title || comparison) && (
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
            {title && (
              <Heading
                id={titleId}
                className="min-w-0 text-balance font-semibold text-lg/6 tracking-tight"
              >
                {title}
              </Heading>
            )}
            {comparison && (
              <p className="min-w-0 text-pretty text-muted-foreground text-sm">{comparison}</p>
            )}
          </div>
        )}
        <ul
          // Safari takes a list without bullets for none.
          // biome-ignore lint/a11y/noRedundantRoles: see above
          role="list"
          aria-label={title ? undefined : labels.list}
          aria-labelledby={title ? titleId : undefined}
          className={cn(
            "grid list-none grid-cols-1 @xl/figures:gap-x-(--figures-gap)",
            listLook,
            plan?.list,
          )}
        >
          {list.map((figure, at) => (
            <li
              key={figure.id}
              className={cn(
                "grid min-w-0 grid-cols-1 border-border not-first:border-t @xl/figures:row-span-4 @xl/figures:grid-rows-subgrid @xl/figures:border-t-0!",
                plan?.tiles[at] ?? next.always,
              )}
            >
              <FigureTile
                figure={figure}
                isMain={figure === first}
                loading={loading || figure.status === "loading"}
                onRetry={onRetry}
                onOpen={onOpen}
                labels={labels}
                locale={locale}
                className={cn("isolate py-3", tileLook)}
              />
            </li>
          ))}
        </ul>
        <SayLoaded loading={isLoading} words={labels.loaded} />
      </div>
    </section>
  );
}

const headingPlace =
  "col-start-1 row-start-1 min-w-0 text-sm/5 @xl/figures:self-start @xl/figures:text-muted-foreground";
const amountPlace =
  "col-start-2 row-span-2 row-start-1 @xl/figures:col-start-1 @xl/figures:row-span-1 @xl/figures:row-start-2 @xl/figures:mt-1 @xl/figures:self-end";
const changePlace =
  "col-start-1 row-start-2 min-w-0 text-muted-foreground text-sm/5 @xl/figures:row-start-3 @xl/figures:mt-1";

/** What stands for something that is on its way. */
const Shape = ({ className }: { className: string }) => (
  <span
    aria-hidden="true"
    className={cn("block rounded-md bg-foreground/10 motion-safe:animate-pulse", className)}
  />
);

interface FigureTileProps extends Pick<FiguresRowProps, "onRetry" | "onOpen"> {
  figure: Figure;
  isMain: boolean;
  loading: boolean;
  labels: typeof ourLabels;
  locale: string;
  className: string;
}

function FigureTile({
  figure,
  isMain,
  loading,
  onRetry,
  onOpen,
  labels,
  locale,
  className,
}: FigureTileProps) {
  const { id, name, value, before, format, rate, better, trend, status } = figure;
  const written = rate
    ? { style: "percent" as const, maximumFractionDigits: 1, ...format }
    : format;
  const size = isMain
    ? "[--glowyx-stat-size:1.75rem] @xl/figures:[--glowyx-stat-size:2.5rem]"
    : "[--glowyx-stat-size:1.25rem] @xl/figures:[--glowyx-stat-size:1.75rem]";
  // Physical sides: text-left text-right. A number reads from the left on every page, but stands at the page's side.
  const amount = (
    <StatValue
      value={value}
      format={written}
      locale={locale}
      noValueLabel={labels.noValue}
      className={cn(
        amountPlace,
        size,
        "text-end @xl/figures:text-start rtl:text-left @xl/figures:rtl:text-right",
      )}
    />
  );
  const heading = (
    <p className={headingPlace}>
      <Name figure={figure} onOpen={status === "error" ? undefined : onOpen} />
    </p>
  );
  const linePlace = cn(
    "w-full @xl/figures:mt-3",
    isMain
      ? // Beside two rows of tiles it takes the height of both.
        "col-span-full row-start-3 mt-3 h-14 @xl/figures:row-start-4 @xl/figures:-row-end-1 @xl/figures:h-auto @xl/figures:min-h-20 @xl/figures:self-stretch"
      : "@max-xl/figures:hidden @xl/figures:row-start-4 @xl/figures:h-10 @xl/figures:self-end",
  );
  return (
    <Tile
      name={name}
      status={loading ? "pending" : status === "error" ? "error" : "success"}
      onRetry={onRetry && (() => onRetry(id))}
      words={{
        failed: labels.failed,
        failedOf: labels.failedOf(name),
        retry: labels.retry,
        retryOf: labels.retryOf(name),
      }}
      heading={heading}
      className={className}
      skeleton={
        <>
          <p className={headingPlace}>{name}</p>
          <span className="sr-only">{labels.loading}</span>
          <Shape
            className={cn(
              amountPlace,
              size,
              "h-[calc(1.2*var(--glowyx-stat-size))] w-24 max-w-full self-center justify-self-end @xl/figures:justify-self-start",
            )}
          />
          {before !== undefined && (
            <Shape className={cn(changePlace, "my-0.5 h-4 w-20 @xl/figures:mt-1.5")} />
          )}
          {trend && <Shape className={linePlace} />}
        </>
      }
    >
      {heading}
      {amount}
      <ChangeLine
        change={changeOf(figure)}
        rate={rate}
        better={better}
        labels={labels}
        locale={locale}
      />
      {trend && trend.length > 1 && <Sparkline data={trend} area={isMain} className={linePlace} />}
    </Tile>
  );
}

/** The control of a tile, whose surface is the whole tile. */
function Name({ figure: { id, name, href }, onOpen }: Pick<FigureTileProps, "figure" | "onOpen">) {
  const look =
    "rounded-sm text-start underline-offset-4 after:absolute after:inset-0 after:z-1 after:rounded-xl after:-outline-offset-3 hover:underline focus-visible:outline-hidden focus-visible:after:outline-(length:--glowyx-ring-width,3px) focus-visible:after:outline-ring";
  if (onOpen) {
    return (
      <button
        type="button"
        onClick={() => onOpen(id)}
        className={cn("cursor-(--glowyx-cursor-action,pointer)", look)}
      >
        {name}
      </button>
    );
  }
  if (!href) return name;
  return (
    <a href={href} className={look}>
      {name}
    </a>
  );
}

interface ChangeLineProps extends Pick<Figure, "rate" | "better"> {
  change: Change;
  labels: typeof ourLabels;
  locale: string;
}

/** How it changed, with an arrow, and whether that is good, in words as well as in colour. */
function ChangeLine({ change, rate, better = "more", labels, locale }: ChangeLineProps) {
  if (change === null) return null;
  if (typeof change === "string") return <p className={changePlace}>{labels[change]}</p>;
  const isUp = change > 0;
  const number = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 1,
    ...(!rate && { style: "percent" }),
  }).format(Math.abs(change));
  const amount = rate ? labels.points(number) : number;
  const isGood = better === "neither" ? undefined : isUp === (better === "more");
  const judge = (words: string) =>
    isGood === undefined ? words : isGood ? labels.better(words) : labels.worse(words);
  const Arrow = isUp ? ArrowUpIcon : ArrowDownIcon;
  return (
    <p className={changePlace}>
      <span className="sr-only" suppressHydrationWarning>
        {judge(isUp ? labels.up(amount) : labels.down(amount))}
      </span>
      <span
        aria-hidden="true"
        className={cn(
          "inline-flex max-w-full items-start gap-0.5 font-medium text-foreground",
          isGood === true && "text-success",
          isGood === false && "text-destructive",
        )}
      >
        <Arrow className="mt-[0.2em] size-3.5 shrink-0" />
        {/* An arrow down is bad news to the eye. Where less is better, the word stands beside it. */}
        <bdi className="min-w-0 tabular-nums" suppressHydrationWarning>
          {better === "less" ? judge(amount) : amount}
        </bdi>
      </span>
    </p>
  );
}
