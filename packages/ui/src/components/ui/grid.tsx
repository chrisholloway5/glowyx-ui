import { cn } from "cn";
import { forwardRef } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import {
  isGiven,
  type LayoutItemOwnProps,
  type LayoutOwnProps,
  layoutItemStyle,
  layoutStyle,
  layoutWriter,
  type RespondTo,
  type Responsive,
  type Space,
  type Steps,
  spaceSteps,
  stepsOf,
} from "../../lib/layout-props.js";

type Align = "start" | "center" | "end" | "stretch" | "baseline";

export interface GridOwnProps extends LayoutOwnProps, LayoutItemOwnProps {
  /** So many equal columns, or a list of widths such as `"16rem 1fr"`. Default `1`. */
  columns?: Responsive<number | string> | undefined;
  /** Makes as many equal columns as fit, each at least this wide. Takes the place of `columns`. */
  minItemWidth?: Responsive<Space> | undefined;
  /** At most so many columns with `minItemWidth`. */
  maxColumns?: number | undefined;
  /**
   * What `minItemWidth` does with a row that isn't full. `fill` keeps the room for more, so that one
   * card alone has its usual width; `fit` gives the room to those that are there. Default `"fill"`.
   */
  fit?: "fill" | "fit" | undefined;
  /** So many rows of the same height, or a list of heights such as `"auto 1fr auto"`. */
  rows?: Responsive<number | string> | undefined;
  /**
   * The height of the rows that `rows` doesn't name: `auto` as high as their content, `equal` all as
   * high as the highest, or a least height. Default `"auto"`.
   */
  rowHeight?: Responsive<"auto" | "equal" | Space> | undefined;
  /** The room between rows and columns. Default `6`. */
  gap?: Responsive<Space> | undefined;
  /** Where the children stand up and down in their cells. Default `"stretch"`. */
  align?: Responsive<Align> | undefined;
  /** Where the children stand along the line in their cells. Default `"stretch"`. */
  justify?: Responsive<Exclude<Align, "baseline">> | undefined;
  /** Fills holes with children from further on. People then see another order than the Tab key follows. */
  dense?: boolean | undefined;
  /** What the widths in the other props are widths of. Default `"screen"`. */
  respondTo?: RespondTo | undefined;
}

export interface GridProps extends Omit<PartProps<"div">, keyof GridOwnProps>, GridOwnProps {}

const aligns: Record<Align, string> = {
  start: "items-start",
  center: "items-center",
  end: "items-end",
  stretch: "items-stretch",
  baseline: "items-baseline",
};
const justifies: Record<Exclude<Align, "baseline">, string> = {
  start: "justify-items-start",
  center: "justify-items-center",
  end: "justify-items-end",
  stretch: "justify-items-stretch",
};

const gridClasses = cn(
  // The gap here is the default. A word longer than its column breaks: it would run into the next.
  "wrap-break-word grid grid-cols-[minmax(0,1fr)] gap-6",
  // What the children are told isn't for what is inside them. It weighs nothing, so that a Grid
  // among the children can tell its own.
  "[:where(&>*>*)]:[--glowyx-columns:initial]",
);

/** A count as a number, also when it came as text. Undefined for one that is none. */
function countOf(value: number | string): number | undefined {
  const count = typeof value === "number" || value.trim() ? Number(value) : Number.NaN;
  return Number.isInteger(count) && count > 0 ? count : undefined;
}

/** A track list, or undefined for a number that is no count and for what would end the declaration. */
function listOf(value: number | string): string | undefined {
  const text = String(value).trim();
  return /^$|^NaN$|[;{}]/.test(text) || !Number.isNaN(Number(text)) ? undefined : text;
}

/** A bare 1fr is never narrower than the longest word in it, and pushes the page sideways. */
const narrowable = (list: string) =>
  list.replace(/minmax\((?:[^()]|\([^()]*\))*\)|(?<![\w.-])[\d.]+fr\b/g, (track) =>
    track.startsWith("minmax") ? track : `minmax(0, ${track})`,
  );

/** So many that no child spans more: for columns that only the browser counts. */
const MANY = 1000;

/**
 * Puts its children in equal columns, in columns of given widths, or in as many as fit. It has no look
 * of its own. As a child of a Stack or another Grid it takes the props of `LayoutItem` itself.
 */
export const Grid = forwardRef<HTMLElement, GridProps>(function Grid(props, ref) {
  const item = layoutItemStyle(props);
  const {
    columns,
    minItemWidth,
    maxColumns,
    fit = "fill",
    rows,
    rowHeight,
    align,
    justify,
    dense = false,
    ...others
  } = item.rest as Omit<GridProps, keyof LayoutItemOwnProps>;
  const { respondTo = "screen" } = props;
  const { classes, style, write } = layoutWriter(respondTo);

  const least = spaceSteps(minItemWidth);
  // Not known: from minItemWidth, from a list, or from a class of the caller's.
  let counts: Steps<string> = { base: String(MANY) };
  if (isGiven(least)) {
    const most = maxColumns === undefined ? undefined : countOf(maxColumns);
    const { columnGap, gap } = others;
    const between = isGiven(spaceSteps(columnGap))
      ? "var(--glowyx-column-gap)"
      : isGiven(spaceSteps(gap))
        ? "var(--glowyx-gap)"
        : "calc(var(--spacing, 0.25rem) * 6)";
    write(
      "grid-columns",
      "grid-cols-(--glowyx-grid-columns)",
      stepsOf(least as Responsive<string>, (width) => {
        // On a screen narrower than one item, the item is as wide as the screen.
        const fitting = `min(${width}, 100%)`;
        // With a limit, no column is narrower than its share of the whole. The hair less keeps what is
        // lost by rounding from costing a column.
        const share = `(100% - ${between} * ${(most ?? 1) - 1}) / ${most} - 0.1px`;
        const start = most ? `max(${fitting}, ${share})` : fitting;
        return `repeat(auto-${fit === "fit" ? "fit" : "fill"}, minmax(${start}, 1fr))`;
      }),
      "minmax(0, 1fr)",
    );
  } else {
    write(
      "grid-columns",
      "grid-cols-(--glowyx-grid-columns)",
      stepsOf(columns, (each) => {
        const count = countOf(each);
        if (count) return `repeat(${count}, minmax(0, 1fr))`;
        const list = listOf(each);
        return list && narrowable(list);
      }),
      "minmax(0, 1fr)",
    );
    const known = stepsOf(columns, (each) => {
      const count = countOf(each) ?? (listOf(each) ? MANY : undefined);
      return count === undefined ? undefined : String(count);
    });
    if (isGiven(known)) counts = { base: "1", ...known };
  }
  // Under another name in a Grid that spans columns itself: it needs its parent's count beside its own.
  if (props.columnSpan === undefined) {
    write("count", "*:[--glowyx-columns:var(--glowyx-count)]", counts);
  } else {
    write("inner-count", "*:[--glowyx-columns:var(--glowyx-inner-count)]", counts);
  }

  write(
    "grid-rows",
    "grid-rows-(--glowyx-grid-rows)",
    stepsOf(rows, (each) => {
      const count = countOf(each);
      return count ? `repeat(${count}, 1fr)` : listOf(each);
    }),
    "none",
  );
  write(
    "row-height",
    "auto-rows-(--glowyx-row-height)",
    stepsOf<string | number, string>(rowHeight, (each) => {
      if (each === "auto") return "auto";
      if (each === "equal") return "1fr";
      const height = spaceSteps(each).base;
      // At least: larger text makes the row grow.
      return height && `minmax(${height}, auto)`;
    }),
    "auto",
  );
  // The names may come from data, so one that isn't in the table counts as not given.
  if (typeof align !== "object") classes.push((align && aligns[align]) ?? "");
  else {
    const css = stepsOf(align, (each) => (aligns[each] ? each : undefined));
    write("align", "[align-items:var(--glowyx-align)]", css, "stretch");
  }
  if (typeof justify !== "object") classes.push((justify && justifies[justify]) ?? "");
  else {
    const css = stepsOf(justify, (each) => (justifies[each] ? each : undefined));
    write("justify", "[justify-items:var(--glowyx-justify)]", css, "stretch");
  }
  if (dense) classes.push("grid-flow-row-dense");

  const box = layoutStyle({ ...others, respondTo }, { gap: 6 });
  return usePart(
    "div",
    "grid",
    cn(gridClasses, box.className, classes, item.className),
    box.rest,
    ref,
    { style: { ...box.style, ...style, ...item.style } },
  );
});
