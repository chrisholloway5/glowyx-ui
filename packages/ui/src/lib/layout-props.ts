/**
 * What the layout parts share: values for each width, the space scale, and the sizes of a child.
 * Kept free of "use client" so server components can call it.
 *
 * How it works. A value goes into a variable in `style`, and one class reads it, so any value works and
 * the stylesheet holds one rule for each property. A value for a width goes into a variable of its own
 * that only counts from that width on: it starts with `var(--glowyx-at-md)`, which is empty from md on
 * and invalid below, and an invalid variable gives way to its fallback, the value of the next smaller
 * width. So every element sets each variable it reads itself, and never gets one from a part around it.
 *
 * What a parent tells its children it writes on them, not on itself: a child may be a parent too.
 * - `--glowyx-in-stack`: 1 on the children of a Stack.
 * - `--glowyx-in-row`: empty on them while the Stack is a row, invalid while it is a column.
 * - `--glowyx-columns`: how many columns a Grid has, so that no child spans more.
 */
import { cn } from "cn";
import type { CSSProperties } from "react";

const widths = ["sm", "md", "lg", "xl"] as const;
type Width = (typeof widths)[number];
/** Values by width, the smallest first. */
type Step = "base" | Width;
const steps: readonly Step[] = ["base", ...widths];

/** One value, or one for each width from which it holds: `{ base: "column", md: "row" }`. */
export type Responsive<T> = T | { [At in Step]?: T | undefined };

/** A number counts quarter rems, as Tailwind does: 4 is 1rem, and "4" too. A string is any CSS length. */
export type Space = number | string;

/**
 * "hug" is as large as the content, "fill" takes the room there is, and anything else is a fixed size.
 * (The odd type of the string keeps the two words in an editor's suggestions.)
 */
export type Size = "hug" | "fill" | number | (string & Record<never, never>);

/** What the widths are widths of: the screen, or the nearest container around the part. */
export type RespondTo = "screen" | "container";

type Align = "start" | "center" | "end" | "stretch" | "baseline";

export interface LayoutItemOwnProps {
  /** "hug" its content, "fill" the room, or a fixed size. */
  width?: Responsive<Size> | undefined;
  /** "hug" its content, "fill" the room, or a fixed size. */
  height?: Responsive<Size> | undefined;
  minWidth?: Responsive<Space> | undefined;
  maxWidth?: Responsive<Space> | undefined;
  minHeight?: Responsive<Space> | undefined;
  maxHeight?: Responsive<Space> | undefined;
  /** Its share of the free room among the children that fill. Default 1. */
  grow?: number | undefined;
  /** Its place across the run of a Stack, or up and down in a Grid's cell. */
  alignSelf?: Responsive<Align> | undefined;
  /** Its place along the line in a Grid's cell. A Stack has none. */
  justifySelf?: Responsive<Exclude<Align, "baseline">> | undefined;
  /** How many columns of a Grid it takes, or "full" for the whole row. */
  columnSpan?: Responsive<number | "full"> | undefined;
  /** How many rows of a Grid it takes. */
  rowSpan?: Responsive<number> | undefined;
  /** The column of a Grid it starts in, counted from 1. */
  columnStart?: Responsive<number> | undefined;
  /** Takes it out of the flow and pins it to this place in its parent. */
  place?:
    | "top-start"
    | "top"
    | "top-end"
    | "start"
    | "center"
    | "end"
    | "bottom-start"
    | "bottom"
    | "bottom-end"
    | undefined;
  /** How far from the edge a placed child sits. Below zero, it sticks out. Default 0. */
  inset?: Responsive<Space> | undefined;
  /** What the widths in the other props are widths of. Default "screen". */
  respondTo?: RespondTo | undefined;
}

/** The props of `layoutStyle`: the space inside a parent. */
export interface LayoutOwnProps {
  /** The least room between the children. */
  gap?: Responsive<Space> | undefined;
  /** The room between rows, where it differs from `gap`. */
  rowGap?: Responsive<Space> | undefined;
  /** The room between columns, where it differs from `gap`. */
  columnGap?: Responsive<Space> | undefined;
  /** The room inside the edges, on all four sides. */
  padding?: Responsive<Space> | undefined;
  /** The room inside the start and end edges, in place of `padding`. */
  paddingX?: Responsive<Space> | undefined;
  /** The room inside the top and bottom edges, in place of `padding`. */
  paddingY?: Responsive<Space> | undefined;
  /** What the widths in the other props are widths of. Default "screen". */
  respondTo?: RespondTo | undefined;
}

/** What a part puts on its element. `rest` holds the props that aren't about layout. */
export interface LayoutStyle<Rest> {
  className: string;
  style: CSSProperties;
  rest: Rest;
}

/** Whether a width counts. First "no", for a part inside another that goes by another container. */
const atWidth: Record<RespondTo, Record<Width, string>> = {
  screen: {
    sm: "[--glowyx-at-sm:initial] sm:[--glowyx-at-sm:var(--glowyx-none,)]",
    md: "[--glowyx-at-md:initial] md:[--glowyx-at-md:var(--glowyx-none,)]",
    lg: "[--glowyx-at-lg:initial] lg:[--glowyx-at-lg:var(--glowyx-none,)]",
    xl: "[--glowyx-at-xl:initial] xl:[--glowyx-at-xl:var(--glowyx-none,)]",
  },
  // The same widths as Tailwind's for the screen. Its names for containers mean other ones.
  container: {
    sm: "[--glowyx-at-sm:initial] @min-[40rem]:[--glowyx-at-sm:var(--glowyx-none,)]",
    md: "[--glowyx-at-md:initial] @min-[48rem]:[--glowyx-at-md:var(--glowyx-none,)]",
    lg: "[--glowyx-at-lg:initial] @min-[64rem]:[--glowyx-at-lg:var(--glowyx-none,)]",
    xl: "[--glowyx-at-xl:initial] @min-[80rem]:[--glowyx-at-xl:var(--glowyx-none,)]",
  },
};

export type Steps<T> = { [At in Step]?: T | undefined };

/** A prop's values by width, each as `read` makes it. What it makes undefined counts as not given. */
export function stepsOf<T, Made>(
  value: Responsive<T> | undefined,
  read: (value: T) => Made | undefined,
): Steps<Made> {
  const given = (typeof value === "object" && value !== null ? value : { base: value }) as Steps<T>;
  const made: Steps<Made> = {};
  for (const step of steps) {
    const each = given[step];
    const result = each === undefined || each === null ? undefined : read(each);
    if (result !== undefined) made[step] = result;
  }
  return made;
}

/** Whether a prop gave anything at any width. */
export const isGiven = (values: Steps<unknown>) => steps.some((step) => values[step] !== undefined);

/**
 * One value made of several props, at each width where one of them changes. `now` reads what a prop is
 * at that width: its own value, or that of the next smaller width.
 */
export function combine<Made>(
  parts: readonly Steps<unknown>[],
  make: (now: <T>(values: Steps<T>) => T | undefined) => Made,
): Steps<Made> {
  const made: Steps<Made> = {};
  steps.forEach((step, i) => {
    if (step !== "base" && !parts.some((values) => values[step] !== undefined)) return;
    const upTo = steps.slice(0, i + 1).reverse();
    made[step] = make((values) => {
      const from = upTo.find((each) => values[each] !== undefined);
      return from && values[from];
    });
  });
  return made;
}

/** A length in CSS. Undefined for a number that is none, and for text that would end the declaration. */
function length(value: Space, signed: boolean): string | undefined {
  const text = String(value).trim();
  // "4" is no length in CSS: it would take the whole declaration away. It is meant as 4.
  const number = text === "" ? Number.NaN : Number(text);
  if (Number.isNaN(number)) {
    return text === "" || text === "NaN" || /[;{}]/.test(text) ? undefined : text;
  }
  if (!Number.isFinite(number) || (number < 0 && !signed)) return;
  // Inside calc(), a bare 0 is no length.
  return number === 0 ? "0px" : `calc(var(--spacing, 0.25rem) * ${number})`;
}

export const spaceSteps = (value: Responsive<Space> | undefined, signed = false) =>
  stepsOf(value, (each) => length(each, signed));

/** Collects the classes and variables of one element. */
export function layoutWriter(respondTo: RespondTo = "screen") {
  const classes: string[] = [];
  const style: Record<`--glowyx-${string}`, string> = {};
  return {
    classes,
    style: style as CSSProperties,
    /**
     * Puts `values` into `--glowyx-<name>` and adds the class that reads it. `fallback` holds below the
     * first width given. Nothing is written, and the answer is false, when no value was given.
     */
    write(name: string, className: string, values: Steps<string>, fallback?: string): boolean {
      if (!isGiven(values)) return false;
      let result = values.base ?? fallback;
      for (const width of widths) {
        const value = values[width];
        if (value === undefined) continue;
        classes.push(atWidth[respondTo][width]);
        style[`--glowyx-${name}-${width}`] = `var(--glowyx-at-${width}) ${value}`;
        const next = result === undefined ? "" : `, ${result}`;
        result = `var(--glowyx-${name}-${width}${next})`;
      }
      style[`--glowyx-${name}`] = result as string;
      classes.push(className);
      return true;
    },
  };
}

/**
 * The gaps and the padding of a parent, as classes and variables. `defaults.gap` is what holds below the
 * first width given; without any gap in `props` it writes none, so the part has a class for it.
 */
export function layoutStyle<Props extends LayoutOwnProps>(
  props: Props,
  defaults: { gap?: Space } = {},
): LayoutStyle<Omit<Props, keyof LayoutOwnProps>> {
  const { gap, rowGap, columnGap, padding, paddingX, paddingY, respondTo, ...rest } = props;
  const { classes, style, write } = layoutWriter(respondTo);
  // A child can be placed without anybody writing "relative". It weighs nothing: "absolute" wins.
  classes.push("[:where(&:has(>[data-placed]))]:relative");
  const least = spaceSteps(defaults.gap).base;
  const between = write("gap", "gap-(--glowyx-gap)", spaceSteps(gap), least)
    ? "var(--glowyx-gap)"
    : least;
  write("row-gap", "gap-y-(--glowyx-row-gap)", spaceSteps(rowGap), between);
  write("column-gap", "gap-x-(--glowyx-column-gap)", spaceSteps(columnGap), between);
  const inside = write("padding", "p-(--glowyx-padding)", spaceSteps(padding))
    ? "var(--glowyx-padding)"
    : undefined;
  write("padding-x", "px-(--glowyx-padding-x)", spaceSteps(paddingX), inside);
  write("padding-y", "py-(--glowyx-padding-y)", spaceSteps(paddingY), inside);
  return { className: cn(classes), style, rest };
}

/**
 * The edges a placed child holds on to. Between two of them, it stands in the middle, as large
 * as its content. That weighs nothing: a button or an avatar keeps the size it has of its own.
 */
const places: Record<NonNullable<LayoutItemOwnProps["place"]>, string> = {
  "top-start": "top-(--glowyx-inset) start-(--glowyx-inset)",
  top: "inset-x-(--glowyx-inset) top-(--glowyx-inset) mx-auto [:where(&)]:w-fit",
  "top-end": "end-(--glowyx-inset) top-(--glowyx-inset)",
  start: "inset-y-(--glowyx-inset) start-(--glowyx-inset) my-auto [:where(&)]:h-fit",
  center: "inset-(--glowyx-inset) m-auto [:where(&)]:h-fit [:where(&)]:w-fit",
  end: "inset-y-(--glowyx-inset) end-(--glowyx-inset) my-auto [:where(&)]:h-fit",
  "bottom-start": "start-(--glowyx-inset) bottom-(--glowyx-inset)",
  bottom: "inset-x-(--glowyx-inset) bottom-(--glowyx-inset) mx-auto [:where(&)]:w-fit",
  "bottom-end": "end-(--glowyx-inset) bottom-(--glowyx-inset)",
};

const isCount = (value: number) => Number.isInteger(value) && value > 0;

// 1 in a row, 0 elsewhere; and 1 in a column, 0 elsewhere. An item sets both variables itself.
const inRow = "var(--glowyx-x, 0)";
const inColumn = "var(--glowyx-y, 0)";

/** Hug, fill or a length, as a width or a height. */
const sizeSteps = (value: Responsive<Size> | undefined) =>
  stepsOf(value, (each) => (each === "hug" || each === "fill" ? each : length(each, false)));

/**
 * A share of the parent, such as 50%, isn't fixed: two of them and a gap have to fit. Nor is a size that
 * comes from the content: a long text would run over instead of going on in a new line.
 */
const isFixed = (size: string | undefined) =>
  size !== undefined && !/^(hug|fill|auto|fit-content)$|%/.test(size);

/**
 * The sizes and the place of a child, as classes and variables. What "fill" means depends on the parent:
 * along its run a share of the free room, across it the whole breadth, and 100% where there is no Stack.
 */
export function layoutItemStyle<Props extends LayoutItemOwnProps>(
  props: Props,
): LayoutStyle<Omit<Props, keyof LayoutItemOwnProps> & { "data-placed"?: "" }> {
  const {
    width,
    height,
    minWidth,
    maxWidth,
    minHeight,
    maxHeight,
    grow = 1,
    alignSelf,
    justifySelf,
    columnSpan,
    rowSpan,
    columnStart,
    place,
    inset,
    respondTo,
    ...rest
  } = props;
  const { classes, style, write } = layoutWriter(respondTo);
  const wide = sizeSteps(width);
  const tall = sizeSteps(height);
  const some = (values: Steps<string>, test: (size: string | undefined) => boolean) =>
    steps.some((step) => test(values[step]));
  const isFill = (size: string | undefined) => size === "fill";
  const fillsWidth = some(wide, isFill);
  const fillsHeight = some(tall, isFill);

  let fillWidth = `calc(100% * (1 - ${inRow}))`;
  let fillHeight = "var(--glowyx-tall, calc(100% - 100% * var(--glowyx-in-stack, 0)))";
  if (place) {
    classes.push("absolute", places[place]);
    write("inset", "", { base: "0px", ...spaceSteps(inset, true) });
    fillWidth = "calc(100% - 2 * var(--glowyx-inset))";
    fillHeight = fillWidth;
  } else {
    if (fillsWidth || fillsHeight || some(wide, isFixed) || some(tall, isFixed)) {
      const share = Number.isFinite(grow) && grow >= 0 ? grow : 1;
      const flex = combine([wide, tall], (now) => {
        const [w, h] = [now(wide), now(tall)];
        // What fills along the run grows, and what is fixed along it doesn't shrink.
        const along = isFill(w) ? (isFill(h) ? "1" : inRow) : isFill(h) ? inColumn : "0";
        const shrink = isFixed(w) ? (isFixed(h) ? "0" : inColumn) : isFixed(h) ? inRow : "1";
        return `calc(${share} * ${along}) ${shrink} auto`;
      });
      write("flex", "flex-(--glowyx-flex)", flex);
      Object.assign(style, {
        "--glowyx-x": "var(--glowyx-in-row) 1",
        "--glowyx-y": "calc(var(--glowyx-in-stack, 0) - var(--glowyx-x, 0))",
      });
    }
    const self = stepsOf(alignSelf, (each) => each);
    if (fillsHeight) {
      // Only an automatic height stretches across a row. In a column, 0% shares the room out, and
      // where the column is as tall as its content, 0% is the content's height.
      Object.assign(style, {
        "--glowyx-tall": "var(--glowyx-in-row) auto",
        "--glowyx-stretch": "var(--glowyx-in-row) stretch",
      });
    }
    write(
      "align-self",
      "[align-self:var(--glowyx-align-self)]",
      fillsHeight
        ? combine([tall, self], (now) => {
            const own = now(self) ?? "auto";
            return isFill(now(tall)) ? `var(--glowyx-stretch, ${own})` : own;
          })
        : self,
      "auto",
    );
  }

  const css = (values: Steps<string>, fill: string) =>
    stepsOf(values, (size) => (size === "hug" ? "fit-content" : size === "fill" ? fill : size));
  write("width", "w-(--glowyx-width)", css(wide, fillWidth), "auto");
  write("height", "h-(--glowyx-height)", css(tall, fillHeight), "auto");
  // What fills may become smaller than its content, or a long word would widen the page.
  if (fillsWidth) classes.push("min-w-0");
  if (fillsHeight) classes.push("min-h-0");
  write(
    "min-width",
    "min-w-(--glowyx-min-width)",
    spaceSteps(minWidth),
    fillsWidth ? "0px" : "auto",
  );
  write(
    "min-height",
    "min-h-(--glowyx-min-height)",
    spaceSteps(minHeight),
    fillsHeight ? "0px" : "auto",
  );
  write("max-width", "max-w-(--glowyx-max-width)", spaceSteps(maxWidth), "none");
  write("max-height", "max-h-(--glowyx-max-height)", spaceSteps(maxHeight), "none");

  write(
    "justify-self",
    "[justify-self:var(--glowyx-justify-self)]",
    stepsOf(justifySelf, (each) => each),
    "auto",
  );
  const span = stepsOf(columnSpan, (each) => (each === "full" || isCount(each) ? each : undefined));
  const start = stepsOf(columnStart, (each) => (isCount(each) ? each : undefined));
  if (isGiven(span) || isGiven(start)) {
    const column = combine([span, start], (now) => {
      const [over, from] = [now(span), now(start)];
      if (over === "full") return "1 / -1";
      if (!over) return `${from ?? "auto"}`;
      // What the columns before its start leave of the Grid.
      const before = from ? from - 1 : 0;
      const room = `var(--glowyx-columns, ${over + before})${before ? ` - ${before}` : ""}`;
      return `${from ?? "auto"} / span min(${over}, ${room})`;
    });
    write("grid-column", "col-(--glowyx-grid-column)", column);
  }
  const rows = stepsOf(rowSpan, (each) => (isCount(each) ? `span ${each}` : undefined));
  write("grid-row", "row-(--glowyx-grid-row)", rows, "auto");

  return {
    className: cn(classes),
    style,
    rest: place ? { ...rest, "data-placed": "" } : rest,
  };
}
