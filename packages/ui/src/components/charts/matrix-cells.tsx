"use client";

import { cn } from "cn";
import {
  type CSSProperties,
  memo,
  type RefObject,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ChartPointer } from "../../hooks/use-chart-cursor.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { noValueFill } from "../../lib/chart-color-scale.js";
import { round } from "../../lib/chart-utils.js";

/** The name of a row or a column. */
export interface MatrixName {
  /** No other row, or no other column, has it. */
  id: string;
  label: string;
}

/** What stands in one place of the matrix. */
export interface MatrixCell {
  /** A CSS colour: a step of `colorSteps`, or a category's. */
  fill?: string | undefined;
  /** The colour of the text on it. */
  onFill?: string | undefined;
  /** The value as it is written, or the letter of a category. */
  text?: string | undefined;
  /** How wide a circle is, from 0 to 1 for as wide as the cell. Its area should follow the value, so give the square root. Default 1. */
  size?: number | undefined;
  /** Whether the value is missing. It is hatched, so that it never passes for zero. Default false. */
  missing?: boolean | undefined;
}

export interface MatrixPlace {
  row: number;
  column: number;
}

/** The sum of a row or a column: its text, and its bar as a share of the largest one. */
export interface MatrixTotal {
  text: string;
  /** 0 to 1. */
  share: number;
}

type MatrixMark = "cell" | "circle" | "number";
type MatrixPart = "full" | "lower" | "upper";

export interface MatrixCellsProps {
  /** What the data-slots begin with, the same as the ChartFigure's. */
  slot: string;
  rows: readonly MatrixName[];
  columns: readonly MatrixName[];
  /** Names above neighbouring columns. Their spans add up to the number of columns. */
  groups?: readonly { label: string; span: number }[] | undefined;
  /**
   * What stands in a place, and null where there is none, which stays empty. Keep the function the same while the data is
   * (`useCallback`): then only the outline moves with the cursor, and not three thousand cells with it.
   */
  cellAt: (row: number, column: number) => MatrixCell | null;
  /** A filled cell, a circle that grows with the value, or the value alone. Default "cell". */
  mark?: MatrixMark | undefined;
  /**
   * Whether the values are written: where a cell is wide enough, always, in cells that are wide enough for it, or never.
   * Circles have theirs below them, and only with "always". Default "auto".
   */
  showValues?: "auto" | "always" | "never" | undefined;
  /** How many times as wide as high a cell is, or "fill" for rows that share the height of the plot. Default 1. */
  cellRatio?: number | "fill" | undefined;
  /** The least width of a cell in pixels. Where they don't fit, the matrix scrolls inside itself. Default 24. */
  least?: number | undefined;
  /**
   * One half of a matrix whose other half repeats it. The names then stand on the diagonal, in the cells that are free, and
   * behind it where `cellAt` has something for the diagonal. Default "full".
   */
  part?: MatrixPart | undefined;
  /** The space between cells in pixels. Default 2. */
  gap?: number | undefined;
  /**
   * How the names of the columns find room. "auto" leaves out every second one, or two of three, and turns them all upright
   * where that doesn't do. "thin" only leaves out, for columns in an order, such as hours. "upright" turns them at once.
   */
  columnNames?: "auto" | "thin" | "upright" | undefined;
  /** Sums at the end of the rows, below the columns, or both. */
  totals?:
    | {
        /** Names them, such as "Total". */
        label: string;
        rows?: readonly MatrixTotal[] | undefined;
        columns?: readonly MatrixTotal[] | undefined;
      }
    | undefined;
  /** The cell the cursor is on. */
  active?: MatrixPlace | null | undefined;
  /** The cell that is picked. */
  picked?: MatrixPlace | null | undefined;
  /**
   * Whether the active cell is brought into view, in the page too. True while the keyboard moves this chart's own cursor:
   * `cursor.inUse && !cursor.byPointer`. Neither a pointer nor another chart of the group may scroll the page. Default false.
   */
  follow?: boolean | undefined;
  /** Classes of the box that scrolls, such as a greatest height. */
  className?: string | undefined;
}

/** Past this many places the cells are drawn as one shape for each colour. */
const MOST_CELLS = 3000;

/** The names that are held while the cells scroll below them. */
const held = "[position:sticky] group-data-scrolls/matrix:bg-card";

/** From which width of a cell a text of so many letters is written. */
const roomFor = [
  [1, "@min-[1rem]:block"],
  [2, "@min-[1.25rem]:block"],
  [3, "@min-[1.75rem]:block"],
  [4, "@min-[2.25rem]:block"],
  [5, "@min-[2.75rem]:block"],
  [6, "@min-[3.25rem]:block"],
  [8, "@min-[4.25rem]:block"],
  [12, "@min-[6.25rem]:block"],
] as const;

const roomClass = (letters: number) =>
  roomFor.find(([most]) => letters <= most)?.[1] ?? "@min-[10rem]:block";

/** The width of a cell that holds a text of so many letters. */
const roomInRem = (letters: number) => Math.max(1, round(letters * 0.47 + 0.35));

const isDrawn = (part: MatrixPart, row: number, column: number) =>
  part === "full" || (part === "lower" ? column <= row : column >= row);

const valueText = "relative text-center text-xs leading-none tabular-nums whitespace-nowrap";

interface CellsProps {
  slot: string;
  cellAt: MatrixCellsProps["cellAt"];
  mark: MatrixMark;
  showValues: "auto" | "always" | "never";
  part: MatrixPart;
  rows: number;
  columns: number;
  /** The grid's lines before the first row and the first column of cells. */
  top: number;
  start: number;
  /** The longest text. */
  letters: number;
}

/** One element for each cell. */
const Cells = memo(function Cells({
  slot,
  cellAt,
  mark,
  showValues,
  part,
  rows,
  columns,
  top,
  start,
  letters,
}: CellsProps) {
  const circle = mark === "circle";
  const always = showValues === "always" || (mark === "number" && showValues === "auto");
  const auto = showValues === "auto" && !circle && !always;
  // Without its colours a cell says nothing, so forced colours write every value.
  const shown = always
    ? ""
    : auto
      ? `hidden ${roomClass(letters)} forced-colors:block`
      : "hidden forced-colors:block";

  const cells = [];
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const cell = isDrawn(part, row, column) ? cellAt(row, column) : null;
      if (!cell) continue;
      const { fill, onFill, text, size = 1, missing = false } = cell;
      const filled = mark === "cell" && !missing;
      cells.push(
        <span
          key={`${row} ${column}`}
          data-slot={`${slot}-cell`}
          data-missing={missing ? "" : undefined}
          className={cn(
            "relative flex min-w-0 items-center justify-center overflow-hidden rounded-(--glowyx-heatmap-cell-radius,calc(var(--radius)*0.3)) [print-color-adjust:exact] forced-colors:border forced-colors:border-[CanvasText]",
            auto && "@container",
            missing && noValueFill,
          )}
          style={{
            gridArea: `${top + row} / ${start + column}`,
            ...(filled ? { background: fill, color: onFill } : {}),
          }}
        >
          {circle && !missing ? (
            <span
              data-slot={`${slot}-room`}
              className={cn(
                "absolute inset-x-0 top-0 flex items-center justify-center [container-type:size]",
                always ? "bottom-4" : "bottom-0 forced-colors:bottom-4",
              )}
            >
              <span
                data-slot={`${slot}-circle`}
                className="rounded-full [print-color-adjust:exact] forced-colors:border forced-colors:border-[CanvasText] forced-colors:bg-[Highlight]!"
                style={{
                  width: `calc(min(100cqw, 100cqh) * ${round(Math.min(1, Math.max(0, size)))})`,
                  aspectRatio: "1",
                  background: fill,
                }}
              />
            </span>
          ) : null}
          {text ? (
            <span
              data-slot={`${slot}-value`}
              className={cn(
                valueText,
                shown,
                circle && !missing && "absolute inset-x-0 bottom-0.5",
                missing && "rounded-sm bg-card px-0.5",
              )}
            >
              {text}
            </span>
          ) : null}
        </span>,
      );
    }
  }
  return <>{cells}</>;
});

/** One shape for each colour: thousands of elements would make every scroll and every key slow. */
const Shapes = memo(function Shapes({
  slot,
  cellAt,
  mark,
  part,
  rows,
  columns,
  top,
  start,
  gap,
  ratio,
}: Omit<CellsProps, "showValues" | "letters"> & { gap: number; ratio: number }) {
  const shapes = new Map<string, string[]>();
  let hatching = "";
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const cell = isDrawn(part, row, column) ? cellAt(row, column) : null;
      if (!cell) continue;
      const x = round(column * ratio);
      if (cell.missing) {
        const [right, half] = [round(x + ratio), round(x + ratio / 2)];
        hatching += `M${x} ${row + 0.5}L${half} ${row}M${x} ${row + 1}L${right} ${row}M${half} ${row + 1}L${right} ${row + 0.5}`;
        continue;
      }
      const fill = cell.fill ?? "var(--foreground, currentColor)";
      const paths = shapes.get(fill) ?? [];
      shapes.set(fill, paths);
      if (mark === "circle") {
        const r = round((Math.min(1, ratio) / 2) * Math.min(1, Math.max(0, cell.size ?? 1)));
        paths.push(
          `M${round(x + ratio / 2 - r)} ${row + 0.5}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0Z`,
        );
      } else {
        paths.push(`M${x} ${row}h${ratio}v1h${-ratio}Z`);
      }
    }
  }
  return (
    <svg
      data-slot={`${slot}-shapes`}
      aria-hidden="true"
      viewBox={`0 0 ${round(columns * ratio)} ${rows}`}
      preserveAspectRatio="none"
      // Without a size of its own, which it would give to the columns.
      className="h-full min-h-0 w-0 min-w-full [print-color-adjust:exact] rtl:-scale-x-100"
      style={{ gridRow: `${top} / span ${rows}`, gridColumn: `${start} / span ${columns}` }}
    >
      {[...shapes].map(([fill, paths]) => (
        <path
          key={fill}
          data-slot={`${slot}-shape`}
          d={paths.join("")}
          // The gaps are lines in the colour of the card, which keep their width whatever the cells are scaled to.
          className="stroke-card"
          style={{ fill }}
          strokeWidth={mark === "circle" ? 0 : gap}
          vectorEffect="non-scaling-stroke"
        />
      ))}
      {hatching ? (
        <path
          data-slot={`${slot}-hatching`}
          d={hatching}
          fill="none"
          className="stroke-muted-foreground/60 forced-colors:stroke-[CanvasText]"
          strokeWidth={1}
          vectorEffect="non-scaling-stroke"
        />
      ) : null}
    </svg>
  );
});

/** How the names of the columns stand: every how-manieth, and whether they are turned. */
interface NameFit {
  stride: number;
  upright: boolean;
}

/** The least room for a name that stands upright, which is a line of text. */
const LINE = 13;

/** The names of the columns, as many as there is room for. */
function useNameFit(
  names: readonly MatrixName[],
  choice: "auto" | "thin" | "upright",
  gap: number,
) {
  const ref = useRef<HTMLDivElement>(null);
  const key = `${choice} ${gap}${names.map(({ label }) => `\u0000${label}`).join("")}`;
  const [fit, setFit] = useState<(NameFit & { key: string }) | null>(null);
  const count = names.length;

  // Before the browser paints, or the server's guess would show for a moment first.
  useIsomorphicLayoutEffect(() => {
    const head = ref.current;
    if (!head || typeof ResizeObserver === "undefined") return;
    let last = 0;
    const measure = () => {
      const width = head.clientWidth;
      // Turned names make it higher, which must not start all over again.
      if (!(width > 0) || width === last) return;
      last = width;
      const pitch = (width + gap) / count;
      // Of the text itself, whose element is as wide as its columns.
      const lengths = Array.from(head.querySelectorAll("[data-name]"), (name) => {
        const { width, height } = name.getBoundingClientRect();
        return Math.max(width, height);
      });
      const fits = (stride: number) =>
        lengths.every(
          (length, i) => i % stride > 0 || length <= Math.min(stride, count - i) * pitch - gap,
        );
      const line = LINE * (Number.parseFloat(getComputedStyle(head).fontSize) / 12 || 1);
      let next: NameFit = { stride: Math.max(1, Math.ceil(line / pitch)), upright: true };
      if (choice !== "upright") {
        const most = choice === "auto" ? Math.min(3, count) : count;
        for (let stride = 1; stride <= most; stride++) {
          if (!fits(stride) && !(choice === "thin" && stride === count)) continue;
          next = { stride, upright: false };
          break;
        }
      }
      setFit((now) =>
        now?.key === key && now.stride === next.stride && now.upright === next.upright
          ? now
          : { key, ...next },
      );
    };
    const observer = new ResizeObserver(measure);
    observer.observe(head);
    measure();
    return () => observer.disconnect();
  }, [key, choice, count, gap]);

  const guess: NameFit =
    choice === "upright"
      ? { stride: 1, upright: true }
      : { stride: Math.max(1, Math.ceil(count / 8)), upright: false };
  return [ref, fit?.key === key ? fit : guess] as const;
}

/** Whether the matrix is larger than its box, which then has a surface of its own for the names that are held on it. */
function useScrolls(ref: RefObject<HTMLElement | null>, size: string): boolean {
  const [scrolls, setScrolls] = useState(false);
  useIsomorphicLayoutEffect(() => {
    const box = ref.current;
    if (!box || typeof ResizeObserver === "undefined") return;
    const measure = () =>
      setScrolls(box.scrollWidth > box.clientWidth + 1 || box.scrollHeight > box.clientHeight + 1);
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    // What is in it grows and shrinks without it.
    if (box.firstElementChild) observer.observe(box.firstElementChild);
    measure();
    return () => observer.disconnect();
  }, [ref, size]);
  return scrolls;
}

/**
 * The plot of a heatmap or another matrix: cells with their names, held at the start and at the top while the inside
 * scrolls. It draws only. The figure, the cursor and the tooltip are the chart's, and `cellUnder` tells its cursor which
 * place a pointer means. In a right-to-left page the columns run from the right, so its steps need `rtl`.
 */
export function MatrixCells({
  slot,
  rows,
  columns,
  groups,
  cellAt,
  mark = "cell",
  showValues = "auto",
  cellRatio = 1,
  least = 24,
  part = "full",
  gap = 2,
  columnNames = "auto",
  totals,
  active,
  picked,
  follow = false,
  className,
}: MatrixCellsProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const cornerRef = useRef<HTMLSpanElement>(null);
  const activeRef = useRef<HTMLSpanElement>(null);
  const scrolls = useScrolls(boxRef, `${rows.length} ${columns.length}`);
  const full = part === "full";
  const [headRef, { stride, upright }] = useNameFit(columns, columnNames, gap);
  const asShapes = rows.length * columns.length > MOST_CELLS;

  const letters = useMemo(() => {
    let most = 1;
    if (asShapes) return most;
    for (let row = 0; row < rows.length; row++) {
      for (let column = 0; column < columns.length; column++) {
        most = Math.max(most, cellAt(row, column)?.text?.length ?? 0);
      }
    }
    return most;
  }, [asShapes, rows.length, columns.length, cellAt]);

  const activeRow = active?.row;
  const activeColumn = active?.column;
  useEffect(() => {
    const [box, cell] = [boxRef.current, activeRef.current];
    if (!follow || activeRow === undefined || activeColumn === undefined || !box || !cell) return;
    // Of the page too, for a matrix higher than the window. jsdom doesn't have it.
    cell.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    const corner = cornerRef.current?.getBoundingClientRect();
    if (!corner) return;
    // The browser knows nothing of the names that lie over the cells.
    const at = cell.getBoundingClientRect();
    const mirrored = getComputedStyle(box).direction === "rtl";
    const behind = mirrored ? at.right - corner.left : corner.right - at.left;
    if (behind > 0) box.scrollLeft += mirrored ? behind : -behind;
    const below = corner.bottom - at.top;
    if (below > 0) box.scrollTop -= below;
  }, [follow, activeRow, activeColumn]);

  const [n, m] = [columns.length, rows.length];
  if (n === 0 || m === 0) return null;

  const sums = full ? totals : undefined;
  // The grid's lines: the names come first, and in a half the free room beside the diagonal does.
  const top = full ? 2 : 1;
  const start = part === "lower" ? 1 : 2;
  const tracks = `repeat(${n}, minmax(var(--glowyx-matrix-cells-cell), 1fr))`;
  const beside = "minmax(5rem, 25%)";
  const fill = cellRatio === "fill";
  const ratio = fill ? 1 : cellRatio > 0 ? cellRatio : 1;
  const wide = `max(${least}px, ${roomInRem(letters)}rem)`;
  const circle = mark === "circle";
  const always =
    !asShapes && (showValues === "always" || (mark === "number" && showValues === "auto"));
  const marked = (row: number, column: number) => row === activeRow || column === activeColumn;
  const outline = ({ row, column }: MatrixPlace): CSSProperties => ({
    gridArea: `${top + row} / ${start + column}`,
  });
  const sumRoom = roomClass(Math.max(1, ...(sums?.columns ?? []).map(({ text }) => text.length)));

  return (
    <div
      ref={boxRef}
      data-slot={`${slot}-matrix`}
      data-matrix={n}
      data-part={part}
      data-scrolls={scrolls ? "" : undefined}
      aria-hidden="true"
      // A browser makes a box that scrolls a stop of Tab. This one needs none: the cursor brings its cell into view.
      tabIndex={-1}
      // And a press on it leaves the focus where it is, or it would go into what screen readers don't see.
      onMouseDown={(event) => event.preventDefault()}
      className={cn(
        "group/matrix isolate max-h-full select-none data-scrolls:bg-card overflow-auto p-0.5 text-xs outline-none [scrollbar-width:thin] print:overflow-visible",
        fill && "h-full",
        // Forced colours take the fills away and leave the values, for which the cells get wide enough.
        always || asShapes
          ? ""
          : "[--glowyx-matrix-cells-cell:var(--glowyx-matrix-cells-least)] forced-colors:[--glowyx-matrix-cells-cell:var(--glowyx-matrix-cells-wide)]",
        className,
      )}
      style={
        {
          "--glowyx-matrix-cells-least": `${least}px`,
          "--glowyx-matrix-cells-wide": wide,
          ...(always || asShapes
            ? { "--glowyx-matrix-cells-cell": always ? wide : `${least}px` }
            : {}),
        } as CSSProperties
      }
    >
      <div
        data-slot={`${slot}-grid`}
        // An element of its own, as large as all that scrolls: Safari holds names only within the size of the box where it
        // is the grid itself, and lets them go in a right-to-left page.
        className={cn("grid min-w-min content-start", fill && "min-h-full")}
        style={{
          gap,
          gridTemplateColumns: full
            ? `max-content ${tracks}${sums?.rows ? " auto" : ""}`
            : part === "lower"
              ? `${tracks} ${beside}`
              : `${beside} ${tracks}`,
          gridTemplateRows: `${full ? "auto " : ""}repeat(${m}, ${fill ? "minmax(1rem, 1fr)" : "auto"})`,
        }}
      >
        {rows.map(({ id }, row) => (
          // As wide as all cells, it gives the row its height, and tells `cellUnder` where the row is.
          <span
            key={id}
            data-slot={`${slot}-row`}
            data-matrix-row=""
            className={cn(
              "min-h-4",
              circle && !asShapes && (always ? "pb-4" : "forced-colors:pb-4"),
            )}
            style={{
              gridRow: top + row,
              gridColumn: `${start} / span ${n}`,
              ...(fill
                ? {}
                : { paddingTop: `calc((100% - ${(n - 1) * gap}px) / ${round(n * ratio)})` }),
            }}
          />
        ))}

        {asShapes ? (
          <Shapes {...{ slot, cellAt, mark, part, top, start, gap, ratio }} rows={m} columns={n} />
        ) : (
          <Cells
            {...{ slot, cellAt, mark, showValues, part, top, start, letters }}
            rows={m}
            columns={n}
          />
        )}

        {picked ? (
          <span
            data-slot={`${slot}-picked`}
            className="pointer-events-none z-1 rounded-(--glowyx-heatmap-cell-radius,calc(var(--radius)*0.3)) border-2 border-card outline-2 outline-primary forced-colors:outline-[Highlight]"
            style={outline(picked)}
          />
        ) : null}
        {active ? (
          <span
            ref={activeRef}
            data-slot={`${slot}-active`}
            className="pointer-events-none z-1 scroll-m-0.5 rounded-(--glowyx-heatmap-cell-radius,calc(var(--radius)*0.3)) outline-2 outline-foreground"
            style={outline(active)}
          />
        ) : null}

        {full
          ? rows.map(({ id, label }, row) => (
              <span
                key={id}
                data-slot={`${slot}-row-name`}
                data-held=""
                data-active={row === activeRow ? "" : undefined}
                className={cn(
                  held,
                  // A track that shares the width would have none left where the cells scroll. The plot is the container.
                  "start-0 z-2 flex min-w-0 max-w-[33cqi] items-center justify-end pe-1.5 text-end text-muted-foreground leading-4 data-active:text-foreground",
                )}
                style={{ gridArea: `${top + row} / 1` }}
              >
                <bdi
                  data-slot={`${slot}-row-text`}
                  className={asShapes ? "truncate" : "wrap-anywhere line-clamp-3"}
                >
                  {label}
                </bdi>
              </span>
            ))
          : rows.map(({ id, label }, row) => {
              // Behind the diagonal's own cell where it has one.
              const own = cellAt(row, row) ? 1 : 0;
              return (
                <span
                  key={id}
                  data-slot={`${slot}-row-name`}
                  data-active={marked(row, row) ? "" : undefined}
                  className={cn(
                    "z-1 flex min-w-0 items-center px-1 font-medium text-muted-foreground leading-4 data-active:text-foreground",
                    part === "upper" && "justify-end text-end",
                  )}
                  style={{
                    gridRow: top + row,
                    gridColumn:
                      part === "lower"
                        ? `${start + row + own} / -1`
                        : `1 / ${start + row + 1 - own}`,
                  }}
                >
                  <bdi data-slot={`${slot}-row-text`} className="wrap-anywhere line-clamp-2">
                    {label}
                  </bdi>
                </span>
              );
            })}

        {full ? (
          <>
            <div
              ref={headRef}
              data-slot={`${slot}-head`}
              data-held=""
              className={cn(
                held,
                // The names have no say in how wide the grid is. Chrome would lay out upright ones to ask them, and then
                // forget to draw the cells whose numbers have just got enough room.
                "top-0 z-3 grid min-w-0 items-end pb-1 text-muted-foreground contain-inline-size",
              )}
              style={{
                gridRow: 1,
                gridColumn: `2 / span ${n}`,
                gridTemplateColumns: tracks,
                columnGap: gap,
              }}
            >
              {groups?.map(({ label, span }, i) => (
                <span
                  // biome-ignore lint/suspicious/noArrayIndexKey: a group is its place, and two may have one name
                  key={i}
                  data-slot={`${slot}-group`}
                  className="mb-1 min-w-0 truncate border-border border-b pb-0.5 text-center font-medium"
                  style={{ gridRow: 1, gridColumn: `span ${span}` }}
                >
                  <bdi>{label}</bdi>
                </span>
              ))}
              {columns.map(({ id, label }, column) => {
                const shows = column % stride === 0;
                return (
                  <span
                    key={id}
                    data-slot={`${slot}-column-name`}
                    data-hidden={shows ? undefined : ""}
                    data-active={column === activeColumn ? "" : undefined}
                    className={cn(
                      "min-w-0 overflow-hidden whitespace-nowrap leading-4 data-active:text-foreground",
                      // As narrow as the letters are high, but with room for the tail of a "g", which would be cut off. In
                      // turned text my and py are the left and the right side.
                      upright
                        ? "-my-0.5 max-h-32 rotate-180 justify-self-center text-ellipsis py-0.5 leading-none [writing-mode:vertical-rl]"
                        : stride > 1
                          ? "text-ellipsis text-start"
                          : "text-ellipsis text-center",
                      // Still measured, but it takes no room.
                      !shows && "invisible h-0",
                    )}
                    style={{
                      gridRow: 2,
                      gridColumn: `${column + 1} / span ${shows && !upright ? Math.min(stride, n - column) : 1}`,
                    }}
                  >
                    <bdi data-name="">{label}</bdi>
                  </span>
                );
              })}
            </div>
            <span
              ref={cornerRef}
              data-slot={`${slot}-corner`}
              data-held=""
              className={cn(held, "start-0 top-0 z-4")}
              style={{ gridArea: "1 / 1" }}
            />
          </>
        ) : null}

        {sums?.rows ? (
          <span
            data-slot={`${slot}-total-name`}
            data-held=""
            className={cn(
              held,
              "top-0 z-3 self-end ps-2 pb-1 font-medium text-muted-foreground leading-4",
            )}
            style={{ gridRow: 1, gridColumn: n + 2 }}
          >
            <bdi>{sums.label}</bdi>
          </span>
        ) : null}
        {sums?.rows?.slice(0, m).map(({ text, share }, row) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: a sum is its row
            key={row}
            data-slot={`${slot}-row-total`}
            data-held=""
            className="flex items-center gap-1.5 ps-2"
            style={{ gridRow: top + row, gridColumn: n + 2 }}
          >
            <span data-slot={`${slot}-total-room`} className="w-10 shrink-0">
              <TotalBar slot={slot} style={{ width: shareOf(share) }} className="h-1" />
            </span>
            <span data-slot={`${slot}-total`} className="whitespace-nowrap tabular-nums">
              {text}
            </span>
          </span>
        ))}
        {sums?.columns ? (
          <span
            data-slot={`${slot}-total-name`}
            data-held=""
            className={cn(
              held,
              "start-0 z-2 pe-1.5 pt-1 text-end font-medium text-muted-foreground leading-4",
            )}
            style={{ gridArea: `${m + 2} / 1` }}
          >
            <bdi>{sums.label}</bdi>
          </span>
        ) : null}
        {sums?.columns?.slice(0, n).map(({ text, share }, column) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: a sum is its column
            key={column}
            data-slot={`${slot}-column-total`}
            data-held=""
            className="@container flex min-w-0 flex-col items-center gap-1 pt-1"
            style={{ gridArea: `${m + 2} / ${column + 2}` }}
          >
            <span data-slot={`${slot}-total-room`} className="h-6">
              <TotalBar slot={slot} style={{ height: shareOf(share) }} className="w-1" />
            </span>
            <span
              data-slot={`${slot}-total`}
              className={cn("hidden whitespace-nowrap leading-4 tabular-nums", sumRoom)}
            >
              {text}
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}

const shareOf = (share: number) => `${round(Math.min(1, Math.max(0, share)) * 100)}%`;

function TotalBar({
  slot,
  className,
  style,
}: {
  slot: string;
  className: string;
  style: CSSProperties;
}) {
  return (
    <span
      data-slot={`${slot}-total-bar`}
      className={cn(
        "block rounded-[calc(var(--radius)*0.2)] bg-muted-foreground/70 [print-color-adjust:exact] forced-colors:bg-[CanvasText]",
        className,
      )}
      style={style}
    />
  );
}

/**
 * The place under a pointer, for the `locate` of `useChartCursor`: `plot` is the element that the cursor has. Null over the
 * names, the sums, the half that isn't drawn and beside the matrix. A place in a gap is the nearest cell's, so that the
 * tooltip doesn't flicker on the way. Whether something stands there is the chart's to say.
 */
export function cellUnder(
  { x, y, element }: Pick<ChartPointer, "x" | "y" | "element">,
  plot: Element | null,
): MatrixPlace | null {
  const under = element();
  const matrix = under?.closest<HTMLElement>("[data-matrix]");
  if (!plot || !matrix || under?.closest("[data-held]")) return null;
  const from = plot.getBoundingClientRect();
  const rows = matrix.querySelectorAll("[data-matrix-row]");
  // The first row that ends below the pointer. They may differ in height, where a name takes several lines.
  let row = 0;
  let end = rows.length - 1;
  while (row < end) {
    const middle = (row + end) >> 1;
    if ((rows[middle] as Element).getBoundingClientRect().bottom < from.top + y) row = middle + 1;
    else end = middle;
  }
  const { left, width } = rows[row]?.getBoundingClientRect() ?? { left: 0, width: 0 };
  const share = (from.left + x - left) / width;
  if (!(share >= 0 && share <= 1)) return null;
  const count = Number(matrix.dataset.matrix);
  const across = Math.min(count - 1, Math.floor(share * count));
  const column = getComputedStyle(matrix).direction === "rtl" ? count - 1 - across : across;
  return isDrawn(matrix.dataset.part as MatrixPart, row, column) ? { row, column } : null;
}
