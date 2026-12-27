"use client";

import { cn } from "cn";
import { colorOf, round } from "../../lib/chart-utils.js";
import { patternMark } from "./chart-patterns.js";

export interface ChartShareTableRow {
  id: number;
  label: string;
  /** As written, or null for a missing one. */
  value: string | null;
  /** Its part of the whole as written. Undefined for one that isn't drawn. */
  share: string | undefined;
  color: string | undefined;
  /** Its place among the patterns of the drawing. Undefined for a plain sample. */
  pattern?: number | undefined;
  canPick: boolean;
}

export interface ChartShareTableProps {
  /** What the data-slots begin with: "donut-chart". */
  slot: string;
  label: string;
  rows: readonly ChartShareTableRow[];
  /** The three headers, which are read and not shown. */
  head: readonly [index: string, value: string, share: string];
  noValueLabel: string;
  totalLabel: string;
  total: string;
  /** What the chart's PatternDefs has, so that a sample and its mark have one look. */
  patterns: { id: string; patterns: boolean; pixel: number };
  /** How large the drawing beside it gets, which leaves the names their room: 8, 12 or 16rem. */
  size: "sm" | "md" | "lg";
  /** Whether a row may be picked, by a press or from outside: its colour needs some room around the texts. */
  padded: boolean;
  /** The id of the picked row. */
  picked: number | undefined;
  /** What a press on a name does. Without it no name is a button. */
  onPick?: ((id: number) => void) | undefined;
  /** The drawn row that a pointer is on, and null when it goes. */
  onHover: (id: number | null) => void;
}

/**
 * A name. A table column never gets narrower than its longest word, so below the drawing a word may break anywhere to
 * fit. Beside it, that would squeeze every name before the drawing gave way, so there only a word wider than the
 * column's cap breaks. The cap is the chart's width less the drawing, the gap, and 6rem for the swatch and the numbers,
 * and never under 6rem.
 */
const labelClasses = {
  sm: "min-w-0 wrap-anywhere @sm:max-w-[max(6rem,100cqi-15rem)] @sm:wrap-break-word",
  md: "min-w-0 wrap-anywhere @sm:max-w-[max(6rem,100cqi-19rem)] @sm:wrap-break-word",
  lg: "min-w-0 wrap-anywhere @sm:max-w-[max(6rem,100cqi-23rem)] @sm:wrap-break-word",
} as const;

const nameClasses = "flex items-center gap-1.5";
/** A name that can be picked: as large as a finger needs, and with room for the ring of its focus. */
const buttonClasses =
  "min-h-6 min-w-6 cursor-(--glowyx-cursor-action,pointer) rounded-sm text-start transition-colors duration-150 hover:text-foreground aria-pressed:font-medium aria-pressed:text-accent-foreground forced-colors:aria-pressed:text-[HighlightText] focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring motion-reduce:transition-none";
/** On the cells and not on their row, which can't have round corners. */
const pickedClasses =
  "bg-accent text-accent-foreground [print-color-adjust:exact] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:forced-color-adjust-none";

/** The legend of a chart that shows parts of a whole: a table with each part's name, value and share. */
export function ChartShareTable({
  slot,
  label,
  rows,
  head,
  noValueLabel,
  totalLabel,
  total,
  patterns: { id: patternId, patterns, pixel },
  size,
  padded,
  picked,
  onPick,
  onHover,
}: ChartShareTableProps) {
  const swatchOf = ({ pattern, color }: ChartShareTableRow) => {
    const mark =
      pattern === undefined || color === undefined
        ? undefined
        : patternMark({ id: patternId, index: pattern, color, patterns });
    return mark === undefined ? (
      <span
        data-slot={`${slot}-swatch`}
        aria-hidden="true"
        className={cn(
          "size-2.5 shrink-0 rounded-[calc(var(--radius)/4)] bg-(--chart-color) [print-color-adjust:exact] forced-colors:border forced-colors:border-[CanvasText]",
          color === undefined && "invisible",
        )}
        style={color === undefined ? undefined : colorOf(color)}
      />
    ) : (
      <svg
        data-slot={`${slot}-swatch`}
        aria-hidden="true"
        // In the drawing's own units, so that the stripes are as wide as there.
        viewBox={`0 0 ${10 * pixel} ${10 * pixel}`}
        className="block size-2.5 shrink-0"
      >
        <rect
          data-slot={`${slot}-swatch-fill`}
          width="100%"
          height="100%"
          className={mark.className}
          style={{
            ...mark.style,
            // Like the plain sample's corners, which larger text doesn't make a circle.
            rx: `min(var(--radius) / 4 * ${round(pixel)}, ${round(3 * pixel)}px)`,
          }}
        />
      </svg>
    );
  };

  return (
    <table data-slot={`${slot}-legend`} className="border-collapse text-xs">
      <caption data-slot={`${slot}-caption`} className="sr-only">
        {label}
      </caption>
      <thead>
        <tr>
          {head.map((text, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: a header is its column
            <th key={i} scope="col" data-slot={`${slot}-head`} className="p-0">
              <span data-slot={`${slot}-head-text`} className="sr-only">
                {text}
              </span>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => {
          const isPicked = row.id === picked;
          const drawn = row.color !== undefined;
          const name = (
            <>
              {swatchOf(row)}
              <span data-slot={`${slot}-label`} className={labelClasses[size]}>
                {row.label}
              </span>
            </>
          );
          return (
            <tr
              key={row.id}
              data-slot={`${slot}-row`}
              data-selected={isPicked ? "" : undefined}
              onPointerEnter={drawn ? () => onHover(row.id) : undefined}
              onPointerLeave={drawn ? () => onHover(null) : undefined}
            >
              <th
                scope="row"
                data-slot={`${slot}-row-header`}
                className={cn(
                  "py-1 ps-0 pe-3 text-start font-normal text-muted-foreground",
                  padded && "rounded-s-md py-0.5 ps-1.5",
                  isPicked && pickedClasses,
                )}
              >
                {onPick && row.canPick ? (
                  <button
                    type="button"
                    data-slot={`${slot}-name`}
                    aria-pressed={isPicked}
                    className={cn(nameClasses, buttonClasses)}
                    onClick={() => onPick(row.id)}
                  >
                    {name}
                  </button>
                ) : (
                  <span data-slot={`${slot}-name`} className={cn(nameClasses, padded && "min-h-6")}>
                    {name}
                  </span>
                )}
              </th>
              <td
                data-slot={`${slot}-value`}
                className={cn("py-1 ps-0 pe-3 text-end tabular-nums", isPicked && pickedClasses)}
              >
                {row.value === null ? (
                  // Below the drawing, the names take the room that a long text would squeeze them out of.
                  <span
                    data-slot={`${slot}-value-text`}
                    className="inline-block max-w-22 wrap-break-word @sm:max-w-none"
                  >
                    {noValueLabel}
                  </span>
                ) : (
                  // A right-to-left page would move the sign to the number's other end.
                  <bdi
                    data-slot={`${slot}-value-text`}
                    className="whitespace-nowrap"
                    suppressHydrationWarning
                  >
                    {row.value}
                  </bdi>
                )}
              </td>
              <td
                data-slot={`${slot}-share`}
                className={cn(
                  "py-1 ps-0 pe-0 text-end text-muted-foreground tabular-nums",
                  padded && "rounded-e-md pe-1.5",
                  isPicked && pickedClasses,
                )}
              >
                {row.share === undefined ? null : <bdi suppressHydrationWarning>{row.share}</bdi>}
              </td>
            </tr>
          );
        })}
      </tbody>
      <tfoot>
        <tr>
          <th scope="row" data-slot={`${slot}-foot`} className="p-0">
            <span data-slot={`${slot}-foot-text`} className="sr-only">
              {totalLabel}
            </span>
          </th>
          <td data-slot={`${slot}-foot`} className="p-0">
            <span data-slot={`${slot}-foot-text`} className="sr-only" suppressHydrationWarning>
              {total}
            </span>
          </td>
          <td data-slot={`${slot}-foot`} className="p-0" />
        </tr>
      </tfoot>
    </table>
  );
}
