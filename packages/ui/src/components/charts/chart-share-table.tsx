"use client";

import { cn } from "cn";
import { colorOf } from "../../lib/chart-utils.js";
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
  /** Classes of a name: how wide it may get. */
  nameClass: string;
  /** The id of the picked row. */
  picked: number | undefined;
  /** What a press on a name does. Without it no name is a button. */
  onPick?: ((id: number) => void) | undefined;
  /** The drawn row that a pointer is on, and null when it goes. */
  onHover: (id: number | null) => void;
}

const nameClasses = "flex items-center gap-1.5";
/** A name that can be picked: as large as a finger needs, and with room for the ring of its focus. */
const buttonClasses =
  "min-h-6 min-w-6 cursor-pointer rounded-sm text-start transition-colors duration-150 hover:text-foreground aria-pressed:font-medium aria-pressed:text-accent-foreground focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring motion-reduce:transition-none";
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
  nameClass,
  picked,
  onPick,
  onHover,
}: ChartShareTableProps) {
  const swatchOf = ({ pattern, color }: ChartShareTableRow) =>
    pattern === undefined || color === undefined ? (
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
          {...patternMark({ id: patternId, index: pattern, color, patterns })}
        />
      </svg>
    );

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
              <span data-slot={`${slot}-label`} className={nameClass}>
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
                  onPick && "rounded-s-md py-0.5 ps-1.5",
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
                  <span data-slot={`${slot}-name`} className={cn(nameClasses, onPick && "min-h-6")}>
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
                  <bdi data-slot={`${slot}-value-text`} className="whitespace-nowrap">
                    {row.value}
                  </bdi>
                )}
              </td>
              <td
                data-slot={`${slot}-share`}
                className={cn(
                  "py-1 ps-0 pe-0 text-end text-muted-foreground tabular-nums",
                  onPick && "rounded-e-md pe-1.5",
                  isPicked && pickedClasses,
                )}
              >
                {row.share === undefined ? null : <bdi>{row.share}</bdi>}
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
            <span data-slot={`${slot}-foot-text`} className="sr-only">
              {total}
            </span>
          </td>
          <td data-slot={`${slot}-foot`} className="p-0" />
        </tr>
      </tfoot>
    </table>
  );
}
