"use client";

import { cn } from "cn";
import { CircleCheckIcon, GitBranchIcon, TagIcon } from "lucide-react";
import {
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  useCallback,
  useMemo,
  useRef,
  useState,
} from "react";
import { useOwnState } from "../../hooks/chart-context.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useHydrated } from "../../hooks/use-hydrated.js";
import type { PartProps } from "../../hooks/use-part.js";
import { useVirtualRows } from "../../hooks/use-virtual-rows.js";
import { seriesStyle, toneStyle } from "../../lib/chart-marks.js";
import { fillTemplate } from "../../lib/chart-summary.js";
import { colorOf } from "../../lib/chart-utils.js";
import { type CommitLane, commitLanes } from "../../lib/commit-graph-lanes.js";
import { linkTo } from "../../lib/script-address.js";
import { Badge } from "../ui/badge.js";
import { LoadMore, type LoadMoreLabels, type LoadMoreProps } from "../ui/load-more.js";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table.js";
import { ChartFigure, type ChartFigureProps } from "./chart-figure.js";
import { linkPath } from "./diagram-links.js";

export interface CommitGraphRef {
  name: string;
  /** "current" is the branch one is on. Default "branch". */
  kind?: "branch" | "tag" | "current" | undefined;
}

export interface CommitGraphCommit {
  id: string;
  /** The ids of the changes it was made on: two or more for a merge, none for the first one. */
  parents: readonly string[];
  /** Its first line. */
  message: string;
  author?: string | undefined;
  /** As it shall be read: "3 March" or "2 hours ago". */
  date?: string | undefined;
  /** The branches and tags that stand at it. */
  refs?: readonly CommitGraphRef[] | undefined;
  /** Makes the message a link. */
  href?: string | undefined;
}

export type CommitGraphColumn = "refs" | "author" | "date" | "id";

/** The words of the graph, for another language. */
export interface CommitGraphText {
  /** The headers. Default "Message", "Author", "Date" and "ID". */
  message: string;
  author: string;
  date: string;
  id: string;
  /** What a screen reader says for a merge. Default "Merge of {commits}". */
  merge: string;
  /** The same for a change without a parent. Default "First commit". */
  first: string;
  /** Read before the name of a branch or a tag. Default "Branch:", "Tag:" and "Current branch:". */
  branch: string;
  tag: string;
  current: string;
}

const english: CommitGraphText = {
  message: "Message",
  author: "Author",
  date: "Date",
  id: "ID",
  merge: "Merge of {commits}",
  first: "First commit",
  branch: "Branch:",
  tag: "Tag:",
  current: "Current branch:",
};

export interface CommitGraphOwnProps
  extends Omit<
    ChartFigureProps,
    "summary" | "format" | "indexLabel" | "noValueLabel" | "animate" | "size"
  > {
  /** The changes, the newest first, as `git log` gives them. */
  commits: readonly CommitGraphCommit[];
  /**
   * What stands beside the message, in this order. A narrow graph leaves out the author, then the date, then the id, and
   * one that no change has is left out, too. Default all: refs, author, date, id.
   */
  columns?: readonly CommitGraphColumn[] | undefined;
  /** How many lanes there are at most. All further ones share the last, dashed. Default 8. */
  maxLanes?: number | undefined;
  /** How a line changes its lane. Default "curve". */
  line?: "curve" | "elbow" | undefined;
  /** How many characters of an id are written. Default 7. */
  shortId?: number | undefined;
  /** The picked change, by its id. With it, `defaultValue` or `onValueChange` messages without a link are buttons. */
  value?: string | null | undefined;
  defaultValue?: string | null | undefined;
  /** The id that was picked, and null when the picked one is pressed again. */
  onValueChange?: ((value: string | null) => void) | undefined;
  /** Whether there are older changes. Default false. */
  hasMore?: boolean | undefined;
  /**
   * Adds them to `commits`. The button below the list waits for the promise, and offers another try when it fails. `signal`
   * is aborted when the graph goes away.
   */
  onLoadMore?: LoadMoreProps["onLoadMore"] | undefined;
  /** The words of that button. Its `load` is by default "Show older". */
  moreLabels?: Partial<LoadMoreLabels> | undefined;
  /** The most height the list takes, in px or as CSS. It then scrolls in a box, under its header. */
  maxHeight?: number | string | undefined;
  /** Rows of 28, 32 or 40px. Default "md". */
  size?: "sm" | "md" | "lg" | undefined;
  /** The graph's own words, in another language. */
  text?: Partial<CommitGraphText> | undefined;
}

export type CommitGraphProps = CommitGraphOwnProps &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

const slot = "commit-graph";
const allColumns = ["refs", "author", "date", "id"] as const;

/**
 * Rows and lanes in sixteenths of a rem, so that they grow with the text. `pad` puts the first line of a text that wraps
 * where the only line of the others stands, beside the dot.
 */
const sizes = {
  sm: { height: 28, gap: 14, row: "min-h-7", pad: "py-1.5", text: "text-xs" },
  md: { height: 32, gap: 16, row: "min-h-8", pad: "py-1.5", text: "text-sm" },
  lg: { height: 40, gap: 20, row: "min-h-10", pad: "py-2", text: "text-base" },
} as const;
type Look = (typeof sizes)[keyof typeof sizes];

/** Fixed, since the rows of a long list come and go, and its columns would move with them. */
const columnClasses = {
  author: "w-32 @max-2xl:hidden",
  date: "w-32 @max-xl:hidden",
  id: "w-24 @max-md:hidden",
} as const;

const refLooks = {
  branch: { variant: "secondary", Icon: GitBranchIcon },
  tag: { variant: "outline", Icon: TagIcon },
  current: { variant: "default", Icon: CircleCheckIcon },
} as const;
/** So many names of branches and tags show in a row. The picked one shows all. */
const MOST_REFS = 2;
/** From more rows than this only those near the view are drawn. */
const LONG = 200;

const rem = (sixteenths: number) => `${sixteenths / 16}rem`;

/** The piece of the lines that belongs to one row. */
function Lines({
  row: { lane, shared, links },
  look: { height, gap },
  width,
  line,
  isMerge,
  tall,
}: {
  row: CommitLane;
  look: Look;
  width: number;
  line: "curve" | "elbow";
  isMerge: boolean;
  /** Whether the row may be higher than the others, because its text wraps. */
  tall: boolean;
}) {
  const x = (l: number) => l * gap + gap / 2 + 2;
  const middle = height / 2;
  const styleOf = (l: number, isShared: boolean) =>
    colorOf(isShared ? toneStyle("neutral").color : seriesStyle(l).color);
  const stroke = "fill-none stroke-2 stroke-(--chart-color) forced-colors:stroke-[CanvasText]";
  const dash = `${height * 0.15} ${height * 0.1}`;
  return (
    <span
      data-slot={`${slot}-lines`}
      aria-hidden="true"
      // As high as the cell, whichever of the row's texts makes it so high.
      className={cn("absolute inset-y-0 start-0 rtl:-scale-x-100", tall && "overflow-y-clip")}
      style={{ width: rem(width) }}
    >
      <svg
        aria-hidden="true"
        data-slot={`${slot}-drawing`}
        viewBox={`0 0 ${width} ${height}`}
        className="absolute inset-x-0 top-0 w-full overflow-visible"
      >
        {links.map(({ from, to, part, shared: isShared }) => {
          // A little over the edge, or a gap shows between two rows on a screen that rounds them.
          const start = { x: x(from), y: part === "out" ? middle : -0.5 };
          const end = { x: x(to), y: part === "in" ? middle : height + 0.5 };
          return (
            <path
              key={`${part} ${from} ${to} ${isShared}`}
              data-slot={`${slot}-line`}
              // In a higher row what leaves it runs on straight, as far as the row goes.
              d={`${from === to ? `M${start.x} ${start.y}V${end.y}` : linkPath(start, end, { direction: "down", line })}${tall && part !== "in" ? "V9999" : ""}`}
              strokeDasharray={isShared ? dash : undefined}
              className={stroke}
              style={styleOf(part === "in" ? from : to, isShared)}
            />
          );
        })}
        <circle
          data-slot={`${slot}-dot`}
          cx={x(lane)}
          cy={middle}
          r={isMerge ? 4 : 5}
          className={cn(
            "stroke-2",
            isMerge
              ? "fill-card stroke-(--chart-color) forced-colors:fill-[Canvas] forced-colors:stroke-[CanvasText]"
              : "fill-(--chart-color) stroke-card forced-colors:fill-[CanvasText] forced-colors:stroke-[Canvas]",
          )}
          style={styleOf(lane, shared)}
        />
      </svg>
    </span>
  );
}

function Refs({
  refs,
  whole,
  row,
  text,
}: {
  refs: readonly CommitGraphRef[];
  whole: boolean;
  /** The least height of a row. */
  row: string;
  text: CommitGraphText;
}) {
  const shown = whole ? refs : refs.slice(0, MOST_REFS);
  const rest = refs.slice(shown.length);
  return (
    <span
      data-slot={`${slot}-refs`}
      className={cn(
        "relative flex min-w-0 items-center gap-1",
        whole
          ? ["max-w-full flex-wrap self-start py-0.5 ps-1.5", row]
          : "max-w-[50%] shrink-0 justify-end",
      )}
    >
      {shown.map(({ name, kind = "branch" }) => {
        const { variant, Icon } = refLooks[kind];
        return (
          <Badge
            key={`${kind} ${name}`}
            variant={variant}
            data-kind={kind}
            className={cn(whole ? "max-w-full whitespace-normal" : "min-w-0")}
            // The longer name gives way first, or a short one beside it would lose its only letters. By its
            // length alone the short one would still lose a few pixels, and with them its last letter.
            style={{ flexShrink: whole ? undefined : name.length ** 4 }}
          >
            <Icon aria-hidden="true" />
            <span data-slot={`${slot}-ref-kind`} className="sr-only">{`${text[kind]} `}</span>
            <span
              data-slot={`${slot}-ref-name`}
              className={whole ? "wrap-anywhere min-w-0" : "truncate"}
            >
              {name}
            </span>
          </Badge>
        );
      })}
      {rest.length > 0 ? (
        <Badge variant="outline">
          {/* Or a page from right to left writes "3+". */}
          <span
            data-slot={`${slot}-ref-count`}
            aria-hidden="true"
            dir="ltr"
          >{`+${rest.length}`}</span>
          <span data-slot={`${slot}-ref-rest`} className="sr-only">
            {rest.map(({ name, kind = "branch" }) => `${text[kind]} ${name}`).join(", ")}
          </span>
        </Badge>
      ) : null}
    </span>
  );
}

/** Holds the place of the rows that aren't drawn. */
function Space({ height }: { height: number }) {
  return height > 0 ? (
    // biome-ignore lint/a11y/noAriaHiddenOnFocusable: a table row takes no focus
    <tr aria-hidden="true">
      {/* No colSpan: it would count the columns that a narrow graph leaves out, and give them their share. */}
      <td style={{ height, padding: 0 }} />
    </tr>
  ) : null;
}

/** The history of a project: its changes in a table, and beside them its branches as lines. */
export const CommitGraph = forwardRef<HTMLElement, CommitGraphProps>(function CommitGraph(
  {
    commits: given,
    columns = allColumns,
    maxLanes = 8,
    line = "curve",
    shortId = 7,
    value,
    defaultValue,
    onValueChange,
    hasMore = false,
    onLoadMore,
    moreLabels,
    maxHeight,
    size = "md",
    text: ownText,
    locale: givenLocale,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const locale = useFormatLocale(givenLocale);
  const text = { ...english, ...ownText } as CommitGraphText;
  const look = sizes[size];
  const [picked, setPicked] = useOwnState(value, defaultValue ?? null, onValueChange);
  const picks = value !== undefined || defaultValue !== undefined || onValueChange !== undefined;

  // A page that was loaded while somebody pushed brings its first changes a second time.
  const commits = useMemo(() => {
    const seen = new Set<string>();
    return given.filter(({ id }) => !seen.has(id) && seen.add(id));
  }, [given]);
  const rows = useMemo(() => commitLanes(commits, { maxLanes }), [commits, maxLanes]);
  // Of all rows, also of those out of sight, or the messages would move while one scrolls.
  const lanes = rows.reduce(
    (most, { lane, links }) => links.reduce((l, { to }) => Math.max(l, to), Math.max(most, lane)),
    0,
  );
  const width = (lanes + 1) * look.gap + 4;

  const beside = columns.filter(
    (column): column is Exclude<CommitGraphColumn, "refs"> =>
      column !== "refs" && commits.some((commit) => commit[column]),
  );
  const hasRefs = columns.includes("refs");

  const box = useRef<HTMLElement | null>(null);
  const body = useRef<HTMLElement>(null);
  // The table's own box is what scrolls.
  const setTable = useCallback((table: HTMLElement | null) => {
    box.current = table?.parentElement ?? null;
  }, []);
  const [focused, setFocused] = useState<number>();
  const isLong = commits.length > LONG;
  // Rows grow with the browser's text size. Guessed too low, a list that becomes long would lose one's place.
  const hydrated = useHydrated();
  const zoom =
    isLong && hydrated
      ? Number.parseFloat(getComputedStyle(document.documentElement).fontSize) / 16 || 1
      : 1;
  const { items, before, after } = useVirtualRows({
    count: isLong ? commits.length : 0,
    getKey: (index) => commits[index]?.id ?? index,
    estimate: look.height * zoom,
    scroller: maxHeight === undefined ? "page" : box,
    keep: focused === undefined ? [] : [focused],
  });
  const drawn = isLong
    ? items
    : commits.map(({ id }, index) => ({ index, key: id, gap: 0, measure: undefined }));

  const short = (id: string) => id.slice(0, shortId);
  const and = new Intl.ListFormat(locale as string, { type: "conjunction" });

  const rowOf = (index: number): ReactNode => {
    const commit = commits[index] as CommitGraphCommit;
    const { id, message, parents, refs = [], href } = commit;
    const isPicked = id === picked;
    const words =
      parents.length === 0
        ? text.first
        : parents.length > 1
          ? fillTemplate(text.merge, { commits: and.format(parents.map(short)) })
          : null;
    const control =
      "rounded-sm underline-offset-4 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-inset";
    const cut = isPicked ? cn("wrap-anywhere min-w-0", look.pad) : "min-w-0 truncate";
    const name = (
      <span
        data-slot={`${slot}-text`}
        dir="auto"
        title={isPicked ? undefined : message}
        className={cn("text-start", cut)}
      >
        {message}
      </span>
    );
    const fill = cn("flex min-w-0 flex-1 items-center self-stretch px-1.5", isPicked && "basis-48");
    return (
      <>
        <TableCell className="relative p-0 align-top">
          <div
            data-slot={`${slot}-change`}
            className={cn(
              "flex items-center pe-1.5",
              look.row,
              // The names go below the message where they have no room beside it.
              isPicked && "flex-wrap",
            )}
            style={{ paddingInlineStart: rem(width) }}
          >
            <Lines
              row={rows[index] as CommitLane}
              look={look}
              width={width}
              line={line}
              isMerge={parents.length > 1}
              tall={isPicked}
            />
            {href !== undefined ? (
              <a
                data-slot={`${slot}-link`}
                {...linkTo(href)}
                aria-current={isPicked || undefined}
                className={cn(fill, control, "hover:underline")}
              >
                {name}
              </a>
            ) : picks ? (
              <button
                type="button"
                data-slot={`${slot}-button`}
                aria-pressed={isPicked}
                className={cn(fill, control, "cursor-(--glowyx-cursor-action,pointer)")}
                onClick={() => setPicked(isPicked ? null : id)}
              >
                {name}
              </button>
            ) : (
              <span data-slot={`${slot}-message`} className={fill}>
                {name}
              </span>
            )}
            {words ? (
              <span
                data-slot={`${slot}-words`}
                className="sr-only"
                suppressHydrationWarning
              >{`, ${words}`}</span>
            ) : null}
            {hasRefs && refs.length > 0 ? (
              <Refs refs={refs} whole={isPicked} row={look.row} text={text} />
            ) : null}
          </div>
        </TableCell>
        {beside.map((column) => (
          <TableCell
            key={column}
            className={cn(
              "px-2 py-0 align-top text-muted-foreground",
              columnClasses[column],
              isPicked && "text-foreground",
            )}
          >
            <div data-slot={`${slot}-${column}`} className={cn("flex items-center", look.row)}>
              <bdi
                data-slot={`${slot}-value`}
                className={cn(cut, column === "id" && "font-mono text-[0.9em]")}
              >
                {column === "id" ? short(id) : commit[column]}
              </bdi>
            </div>
          </TableCell>
        ))}
      </>
    );
  };

  const head = cn("px-2", size === "sm" ? "h-7" : size === "lg" ? "h-10" : "h-8");
  return (
    <ChartFigure
      {...props}
      ref={ref}
      slot={slot}
      classes={look.text}
      summary={false}
      empty={commits.length === 0}
    >
      <Table
        ref={setTable}
        aria-label={props.label}
        size="sm"
        lines="none"
        maxHeight={maxHeight}
        stickyHeader={maxHeight !== undefined}
        aria-rowcount={isLong ? commits.length + 1 : undefined}
        className={cn("table-fixed", look.text)}
      >
        <TableHeader>
          <TableRow aria-rowindex={isLong ? 1 : undefined}>
            <TableHead scope="col" className={head} style={{ paddingInlineStart: rem(width + 6) }}>
              {text.message}
            </TableHead>
            {beside.map((column) => (
              <TableHead key={column} scope="col" className={cn(head, columnClasses[column])}>
                {text[column]}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody ref={body}>
          <Space height={before} />
          {drawn.flatMap(({ index, key, gap, measure }) => [
            gap > 0 ? <Space key={`${key} gap`} height={gap} /> : null,
            <TableRow
              key={key}
              ref={measure}
              aria-rowindex={isLong ? index + 2 : undefined}
              data-selected={commits[index]?.id === picked ? "" : undefined}
              className="not-data-selected:has-[button:hover]:bg-primary/5"
              onFocus={() => setFocused(index)}
              onBlur={() => setFocused(undefined)}
            >
              {rowOf(index)}
            </TableRow>,
          ])}
          <Space height={after} />
        </TableBody>
      </Table>
      {onLoadMore ? (
        <LoadMore
          hasMore={hasMore}
          loaded={commits.length}
          list={body}
          onLoadMore={onLoadMore}
          labels={{ load: "Show older", end: null, ...moreLabels }}
          className="py-0"
        />
      ) : null}
    </ChartFigure>
  );
});
