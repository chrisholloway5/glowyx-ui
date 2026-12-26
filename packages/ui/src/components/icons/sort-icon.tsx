import { cn } from "cn";
import { type ComponentPropsWithoutRef, forwardRef, type ReactNode } from "react";
import { type StateIconOwnProps, stateIconProps } from "../../lib/state-icon.js";

export interface SortIconOwnProps extends Omit<StateIconOwnProps, "on"> {
  /**
   * Which way the column is sorted. `"ascending"` points up and means the smallest first. Left out, the
   * icon follows the `aria-sort` of the column heading around it.
   */
  direction?: "none" | "ascending" | "descending" | undefined;
  /** What it draws. Default `"arrows"`. */
  kind?: "arrows" | "chevrons" | "bars" | "letters" | undefined;
  /** For the kind `"letters"`: 0 and 9 in place of A and Z. Default `false`. */
  numeric?: boolean | undefined;
  /**
   * The column's place when several sort at once, from 1 to 9, drawn beside the icon while the column is
   * sorted. `null` keeps the number's room free, so that a heading never changes its width.
   */
  order?: number | null | undefined;
}

/** Every svg has a `direction` and an `order` of its own, which mean something else. */
export type SortIconProps = SortIconOwnProps &
  Omit<ComponentPropsWithoutRef<"svg">, "children" | "direction" | "order">;

/** Two switches, each 0 or 1, from which every part takes its place. */
const directions = {
  none: "[--glowyx-sort-icon-up:0] [--glowyx-sort-icon-down:0]",
  ascending: "[--glowyx-sort-icon-up:1] [--glowyx-sort-icon-down:0]",
  descending: "[--glowyx-sort-icon-up:0] [--glowyx-sort-icon-down:1]",
};
const follow =
  "[--glowyx-sort-icon-up:0] [--glowyx-sort-icon-down:0] [[aria-sort=ascending]_&]:[--glowyx-sort-icon-up:1] [[aria-sort=descending]_&]:[--glowyx-sort-icon-down:1]";

/** Each goes to the middle, and the one that isn't meant fades and drifts off against its own way. */
const up =
  "opacity-[calc(1_-_var(--glowyx-sort-icon-down))] [transition-property:translate,opacity] duration-200 ease-out";
const down =
  "opacity-[calc(1_-_var(--glowyx-sort-icon-up))] [transition-property:translate,opacity] duration-200 ease-out";
const letter = "transition-[translate] duration-200 ease-out";
const bar = "transition-[stroke-dasharray] duration-200 ease-out";

/** On a box of 6.5 by 12 units, and drawn, so that they are as heavy as the arrow in each weight. */
const digits = [
  "M1 2.5 3.75 0v12",
  "M0 3.25a3.25 3.25 0 0 1 6.5 0C6.5 6 4 8 0 12h6.5",
  "M.5 0h5.75L3 4.75a3.6 3.6 0 1 1-3 5.6",
  "M4.75 12V0L0 8.5h6.5",
  "M6 0H1L.4 5.2A3.6 3.6 0 1 1 0 10.5",
  "M5.5 0C2.5 1.5 0 4.75 0 8.75a3.25 3.25 0 0 0 6.5 0 3.25 3.25 0 0 0-6.5 0",
  "M0 0h6.5L2.25 12",
  "M3.25 5.5a2.75 2.75 0 1 0 0-5.5 2.75 2.75 0 0 0 0 5.5 3.25 3.25 0 1 0 0 6.5 3.25 3.25 0 0 0 0-6.5",
  "M1 12c3-1.5 5.5-4.75 5.5-8.75a3.25 3.25 0 0 0-6.5 0 3.25 3.25 0 0 0 6.5 0",
];

const drawings: Record<NonNullable<SortIconOwnProps["kind"]>, (numeric: boolean) => ReactNode> = {
  arrows: () => (
    <>
      <path
        data-slot="sort-icon-up"
        d="M7.5 19V5m-4 4 4-4 4 4"
        className={cn(
          up,
          "[translate:calc((var(--glowyx-sort-icon-up)_+_var(--glowyx-sort-icon-down))*4.5px)_calc(var(--glowyx-sort-icon-down)*4px)]",
        )}
      />
      <path
        data-slot="sort-icon-down"
        d="M16.5 5v14m-4-4 4 4 4-4"
        className={cn(
          down,
          "[translate:calc((var(--glowyx-sort-icon-up)_+_var(--glowyx-sort-icon-down))*-4.5px)_calc(var(--glowyx-sort-icon-up)*-4px)]",
        )}
      />
    </>
  ),
  chevrons: () => (
    <>
      <path
        data-slot="sort-icon-up"
        d="m7 9.5 5-5 5 5"
        className={cn(
          up,
          "[translate:0_calc((var(--glowyx-sort-icon-up)_+_var(--glowyx-sort-icon-down))*5px)]",
        )}
      />
      <path
        data-slot="sort-icon-down"
        d="m7 14.5 5 5 5-5"
        className={cn(
          down,
          "[translate:0_calc((var(--glowyx-sort-icon-up)_+_var(--glowyx-sort-icon-down))*-5px)]",
        )}
      />
    </>
  ),
  bars: () => (
    // They begin where the text does.
    <g data-slot="sort-icon-bars" className="origin-center rtl:-scale-x-100">
      <path
        data-slot="sort-icon-bar"
        d="M4 6h16"
        className={cn(
          bar,
          "[stroke-dasharray:calc(11px_+_(var(--glowyx-sort-icon-down)_-_var(--glowyx-sort-icon-up))*5px)_40px]",
        )}
      />
      <path d="M4 12h11" />
      <path
        data-slot="sort-icon-bar"
        d="M4 18h16"
        className={cn(
          bar,
          "[stroke-dasharray:calc(11px_+_(var(--glowyx-sort-icon-up)_-_var(--glowyx-sort-icon-down))*5px)_40px]",
        )}
      />
    </g>
  ),
  // Side by side until the column is sorted, then the one over the other.
  letters: (numeric) => (
    <>
      <path
        data-slot="sort-icon-first"
        d={
          numeric
            ? "M0-4a2.6 2.6 0 0 1 2.6 2.6v2.8a2.6 2.6 0 0 1-5.2 0v-2.8A2.6 2.6 0 0 1 0-4z"
            : "m-3.5 4L0-4l3.5 8m-5.6-2.75h4.2"
        }
        className={cn(
          letter,
          "[translate:calc(6.5px_+_(var(--glowyx-sort-icon-up)_+_var(--glowyx-sort-icon-down))*5.5px)_calc(12px_+_(var(--glowyx-sort-icon-down)_-_var(--glowyx-sort-icon-up))*6px)]",
        )}
      />
      <path
        data-slot="sort-icon-last"
        d={
          numeric
            ? "M2.6-1.4a2.6 2.6 0 1 0-5.2 0 2.6 2.6 0 0 0 5.2 0C2.6 1.4 1.2 3.2-1.4 4"
            : "M-3-4h6l-6 8h6"
        }
        className={cn(
          letter,
          "[translate:calc(17.5px_-_(var(--glowyx-sort-icon-up)_+_var(--glowyx-sort-icon-down))*5.5px)_calc(12px_+_(var(--glowyx-sort-icon-up)_-_var(--glowyx-sort-icon-down))*6px)]",
        )}
      />
    </>
  ),
};

/**
 * Shows which way a column is sorted. In a heading with `aria-sort` it needs no props. It takes the same
 * room in all three states. It is hidden from screen readers, which hear the `aria-sort`.
 */
export const SortIcon = forwardRef<SVGSVGElement, SortIconProps>(function SortIcon(
  { direction, kind = "arrows", numeric = false, order, size, weight, label, className, ...props },
  ref,
) {
  const withOrder = order !== undefined;
  const { width, ...svg } = stateIconProps(
    "sort-icon",
    // `on` is for icons with two states. Said here, it keeps this one from following a pressed button.
    { on: false, size, weight, label },
    cn(
      direction === undefined ? follow : directions[direction],
      // Quiet until the column is sorted: 3 to 1 and more, being the only sign that it can be.
      "text-[color-mix(in_oklab,--theme(--color-foreground)_calc((var(--glowyx-sort-icon-up)_+_var(--glowyx-sort-icon-down))*100%),--theme(--color-muted-foreground))] transition-colors duration-200 motion-reduce:transition-none",
      // A Button makes an svg square, which would squeeze the number.
      withOrder && "glowyx-size-given",
      className,
    ),
    props,
  );
  const digit = order ? digits[order - 1] : undefined;
  return (
    // biome-ignore lint/a11y/noSvgWithoutTitle: stateIconProps hides it, or names it by its label.
    <svg
      ref={ref}
      {...svg}
      data-off={undefined}
      data-direction={direction}
      data-kind={kind}
      width={withOrder ? `${(Number.parseFloat(width) * 31) / 24}rem` : width}
      viewBox={withOrder ? "0 0 31 24" : svg.viewBox}
      {...props}
    >
      {drawings[kind](numeric)}
      {digit && (
        <g
          data-slot="sort-icon-order"
          className="opacity-[calc(var(--glowyx-sort-icon-up)_+_var(--glowyx-sort-icon-down))] transition-opacity duration-200 ease-out"
        >
          <path d={digit} transform="translate(22.5 6)" />
        </g>
      )}
    </svg>
  );
});
