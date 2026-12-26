import { cn } from "cn";
import {
  Children,
  cloneElement,
  Fragment,
  forwardRef,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import {
  combine,
  isGiven,
  type LayoutItemOwnProps,
  type LayoutOwnProps,
  layoutItemStyle,
  layoutStyle,
  layoutWriter,
  type RespondTo,
  type Responsive,
  type Space,
  spaceSteps,
  stepsOf,
} from "../../lib/layout-props.js";
import { unwrapElement } from "../../lib/unwrap-element.js";

type Direction = "row" | "column";
type Align = "start" | "center" | "end" | "stretch" | "baseline";
type Justify = "start" | "center" | "end" | "between" | "around" | "evenly";

export interface StackOwnProps extends Omit<LayoutOwnProps, "columnGap">, LayoutItemOwnProps {
  /** Which way the children run. Default "column". */
  direction?: Responsive<Direction> | undefined;
  /** Shows the children the other way round. The order of reading and of the Tab key stays. */
  reverse?: boolean | undefined;
  /** Lets a row go on in a new line when it is full. Default false. */
  wrap?: Responsive<boolean> | undefined;
  /** The least room between the children. With `justify="between"`, free room comes on top. Default 4. */
  gap?: Responsive<Space> | undefined;
  /** Where the children stand across the run. Default "stretch". */
  align?: Responsive<Align> | undefined;
  /** Where the children stand along the run, and how the free room is spread. Default "start". */
  justify?: Responsive<Justify> | undefined;
  /** Drawn between the children: `true` for a thin line, or anything of your own. */
  divider?: ReactNode | undefined;
  /** How far each child lies over the one before it. Takes the place of `gap` and `divider`. */
  overlap?: Responsive<Space> | undefined;
  /** Which child lies on top of the others with `overlap`. Default "last". */
  onTop?: "first" | "last" | undefined;
  /** What the widths in the other props are widths of. Default "screen". */
  respondTo?: RespondTo | undefined;
}

export interface StackProps extends Omit<PartProps<"div">, keyof StackOwnProps>, StackOwnProps {}

const directions: Record<Direction, string> = { row: "flex-row", column: "flex-col" };
const reversed: Record<Direction, string> = {
  row: "flex-row-reverse",
  column: "flex-col-reverse",
};

const aligns: Record<Align, { className: string; css: string }> = {
  start: { className: "items-start", css: "flex-start" },
  center: { className: "items-center", css: "center" },
  end: { className: "items-end", css: "flex-end" },
  stretch: { className: "items-stretch", css: "stretch" },
  baseline: { className: "items-baseline", css: "baseline" },
};

const justifies: Record<Justify, { className: string; css: string }> = {
  start: { className: "justify-start", css: "flex-start" },
  center: { className: "justify-center", css: "center" },
  end: { className: "justify-end", css: "flex-end" },
  between: { className: "justify-between", css: "space-between" },
  around: { className: "justify-around", css: "space-around" },
  evenly: { className: "justify-evenly", css: "space-evenly" },
};

/**
 * Tells the children which way they run: see lib/layout-props.ts. On them and not on the Stack, which
 * may be a child itself.
 */
const runs: Record<
  RespondTo,
  Record<"base" | "sm" | "md" | "lg" | "xl", Record<Direction, string>>
> = {
  screen: {
    base: {
      row: "*:[--glowyx-in-row:var(--glowyx-none,)]",
      column: "*:[--glowyx-in-row:initial]",
    },
    sm: {
      row: "sm:*:[--glowyx-in-row:var(--glowyx-none,)]",
      column: "sm:*:[--glowyx-in-row:initial]",
    },
    md: {
      row: "md:*:[--glowyx-in-row:var(--glowyx-none,)]",
      column: "md:*:[--glowyx-in-row:initial]",
    },
    lg: {
      row: "lg:*:[--glowyx-in-row:var(--glowyx-none,)]",
      column: "lg:*:[--glowyx-in-row:initial]",
    },
    xl: {
      row: "xl:*:[--glowyx-in-row:var(--glowyx-none,)]",
      column: "xl:*:[--glowyx-in-row:initial]",
    },
  },
  container: {
    base: {
      row: "*:[--glowyx-in-row:var(--glowyx-none,)]",
      column: "*:[--glowyx-in-row:initial]",
    },
    sm: {
      row: "@min-[40rem]:*:[--glowyx-in-row:var(--glowyx-none,)]",
      column: "@min-[40rem]:*:[--glowyx-in-row:initial]",
    },
    md: {
      row: "@min-[48rem]:*:[--glowyx-in-row:var(--glowyx-none,)]",
      column: "@min-[48rem]:*:[--glowyx-in-row:initial]",
    },
    lg: {
      row: "@min-[64rem]:*:[--glowyx-in-row:var(--glowyx-none,)]",
      column: "@min-[64rem]:*:[--glowyx-in-row:initial]",
    },
    xl: {
      row: "@min-[80rem]:*:[--glowyx-in-row:var(--glowyx-none,)]",
      column: "@min-[80rem]:*:[--glowyx-in-row:initial]",
    },
  },
};

const stackClasses = cn(
  // The gap here is the default. A word longer than the line breaks: it would widen the page.
  "wrap-break-word flex gap-4 *:[--glowyx-in-stack:1]",
  // What the children were told isn't for what is inside them. It weighs nothing, so that a Stack
  // among the children can tell its own.
  "[:where(&)>*>*]:[--glowyx-in-row:initial] [:where(&)>*>*]:[--glowyx-in-stack:initial]",
  // A child may become smaller than its content, but a picture or a button isn't squeezed. An icon
  // would be: browsers hide what overflows an svg, and what does that has no smallest width.
  "[:where(&)>:where(:not(svg,img,video,canvas,button,input))]:min-w-0 [:where(&)>:where(svg[width]:not([width*='%']))]:shrink-0",
);

/**
 * Each child after the first lies over the one before it, on the side of that one. `:not(br)` matches
 * them all and weighs as much as one element: more than the reset in styles.css, less than any class.
 */
const overlaps = cn(
  "isolate gap-0 *:[--glowyx-x:var(--glowyx-in-row)_1]",
  // What has the focus comes to the front, or its ring would be hidden.
  "[:where(&)>:is(:focus-visible,:has(:focus-visible))]:z-1000",
);
const overlapSides = {
  forward:
    "[:where(&)>:where(:nth-child(n+2_of_:not([data-placed]))):not(br)]:ms-[calc(var(--glowyx-space)*-1*var(--glowyx-x,0))] [:where(&)>:where(:nth-child(n+2_of_:not([data-placed]))):not(br)]:mt-[calc(var(--glowyx-space)*(var(--glowyx-x,0)-1))]",
  backward:
    "[:where(&)>:where(:nth-child(n+2_of_:not([data-placed]))):not(br)]:me-[calc(var(--glowyx-space)*-1*var(--glowyx-x,0))] [:where(&)>:where(:nth-child(n+2_of_:not([data-placed]))):not(br)]:mb-[calc(var(--glowyx-space)*(var(--glowyx-x,0)-1))]",
};
/**
 * The first child of a wrapped line has no neighbour before it. So in a row that wraps the first child
 * moves as well, and padding at that side brings every line back.
 */
const overlapWraps = {
  forward:
    "[:where(&)>:where(:not([data-placed])):not(br)]:ms-[calc(var(--glowyx-space)*-1*var(--glowyx-x,0))]",
  backward:
    "[:where(&)>:where(:not([data-placed])):not(br)]:me-[calc(var(--glowyx-space)*-1*var(--glowyx-x,0))]",
};

/**
 * Lines between the children of a row that wraps. An element between two of them would end up at the end
 * of a line. So each child draws the line before it, in the middle of the gap, and where that is before
 * the start of the row, it is cut off.
 */
const wrappedLines = cn(
  "[clip-path:inset(-100vmax_-100vmax_-100vmax_calc(1px-var(--glowyx-space)/2))] rtl:[clip-path:inset(-100vmax_calc(1px-var(--glowyx-space)/2)_-100vmax_-100vmax)]",
  "*:[--glowyx-x:var(--glowyx-in-row)_1] [:where(&)>*]:relative",
  "[:where(&)>:where(:nth-child(n+2_of_:not([data-placed])))]:before:absolute [:where(&)>:where(:nth-child(n+2_of_:not([data-placed])))]:before:bg-border [:where(&)>:where(:nth-child(n+2_of_:not([data-placed])))]:before:[print-color-adjust:exact] forced-colors:[:where(&)>:where(:nth-child(n+2_of_:not([data-placed])))]:before:bg-[CanvasText]",
  "[:where(&)>:where(:nth-child(n+2_of_:not([data-placed])))]:before:start-[calc(var(--glowyx-space)/-2*var(--glowyx-x,0))] [:where(&)>:where(:nth-child(n+2_of_:not([data-placed])))]:before:top-[calc(var(--glowyx-space)/2*(var(--glowyx-x,0)-1))]",
  "[:where(&)>:where(:nth-child(n+2_of_:not([data-placed])))]:before:h-[calc(1px+(100%-1px)*var(--glowyx-x,0))] [:where(&)>:where(:nth-child(n+2_of_:not([data-placed])))]:before:w-[calc(100%-(100%-1px)*var(--glowyx-x,0))]",
);

type Child = Exclude<ReactNode, boolean | null | undefined>;

/** The children that are there, out of their fragments, each with a key. */
function flatten(children: ReactNode): Child[] {
  return Children.toArray(children).flatMap((child) => {
    if (child === "") return [];
    if (!isValidElement<{ children?: ReactNode }>(child) || child.type !== Fragment) return [child];
    // A key says where the child was, so that two fragments never share one.
    return flatten(child.props.children).map((inner) =>
      isValidElement(inner) ? cloneElement(inner, { key: `${child.key}${inner.key}` }) : inner,
    );
  });
}

const isPlaced = (child: ReactNode) =>
  isValidElement<LayoutItemOwnProps>(child) && child.props.place !== undefined;

/** An element that may stand among the children of `render`. */
function dividerTag(render: StackProps["render"]): "li" | "div" | "span" {
  const element = unwrapElement(render);
  const type = isValidElement(element) ? element.type : undefined;
  if (type === "ul" || type === "ol" || type === "menu") return "li";
  return type === "dl" ? "div" : "span";
}

/** Puts a divider between each two children. One out of the flow gets none. */
function divide(children: Child[], divider: ReactNode, Tag: "li" | "div" | "span"): ReactNode[] {
  let first = true;
  return children.flatMap((child, i) => {
    if (isPlaced(child)) return [child];
    if (first) {
      first = false;
      return [child];
    }
    const line = divider === true;
    return [
      <Tag
        // The key of the child after it: a divider goes when that child does.
        key={`divider-${isValidElement(child) ? child.key : i}`}
        aria-hidden
        data-slot="stack-divider"
        className={cn(
          // An li that takes no number, or a numbered list would count 1, 3, 5.
          "flex-none list-none [counter-increment:list-item_0]",
          line &&
            "basis-px self-stretch bg-border [print-color-adjust:exact] forced-colors:bg-[CanvasText]",
        )}
      >
        {line ? null : divider}
      </Tag>,
      child,
    ];
  });
}

/** Gives each child a place in the pile, the first on top. */
function pile(all: Child[]): ReactNode[] {
  return all.map((child, i) =>
    isValidElement<{ style?: object }>(child)
      ? cloneElement(child as ReactElement<{ style?: object }>, {
          style: { ...child.props.style, "--glowyx-z": all.length - i },
        })
      : child,
  );
}

/**
 * Lines up its children in a row or a column. It has no look of its own. As a child of another Stack or
 * a Grid it takes the props of `LayoutItem` itself.
 */
export const Stack = forwardRef<HTMLElement, StackProps>(function Stack(props, ref) {
  const item = layoutItemStyle(props);
  const {
    direction = "column",
    reverse = false,
    wrap = false,
    align,
    justify,
    divider,
    overlap,
    onTop = "last",
    gap,
    rowGap,
    children,
    ...others
  } = item.rest as Omit<StackProps, keyof LayoutItemOwnProps>;
  const { respondTo = "screen" } = props;
  const { classes, style, write } = layoutWriter(respondTo);

  // Below the first width given it is a column.
  const { base = "column", ...wider } = stepsOf<Direction, Direction>(direction, (each) => each);
  const direct = { base, ...wider };
  if (Object.keys(wider).length === 0) classes.push((reverse ? reversed : directions)[base]);
  else {
    const css = stepsOf<Direction, string>(direct, (each) => (reverse ? `${each}-reverse` : each));
    write("direction", "[flex-direction:var(--glowyx-direction)]", css);
  }
  for (const step of ["base", "sm", "md", "lg", "xl"] as const) {
    const run = direct[step];
    if (run) classes.push(runs[respondTo][step][run]);
  }

  const wraps = stepsOf<boolean, boolean>(wrap, (each) => each);
  const mayWrap = Object.values(wraps).includes(true);
  if (typeof wrap !== "object") classes.push(wrap ? "flex-wrap" : "");
  else {
    const css = stepsOf(wraps, (each) => (each ? "wrap" : "nowrap"));
    write("wrap", "[flex-wrap:var(--glowyx-wrap)]", css, "nowrap");
  }

  // The names may come from data, so one that isn't in the table counts as not given.
  if (typeof align !== "object") classes.push((align && aligns[align]?.className) ?? "");
  else {
    const css = stepsOf(align, (each) => aligns[each]?.css);
    write("align", "[align-items:var(--glowyx-align)]", css, "stretch");
  }

  // Reversed, a run begins at the other end. "start" is still where the text starts.
  const side = (each: Justify): Justify => {
    if (!reverse || (each !== "start" && each !== "end")) return each;
    return each === "start" ? "end" : "start";
  };
  if (typeof justify !== "object") {
    if (justify || reverse) classes.push(justifies[side(justify ?? "start")]?.className ?? "");
  } else {
    const css = stepsOf(justify, (each) => justifies[side(each)]?.css);
    write("justify", "[justify-content:var(--glowyx-justify)]", css, justifies[side("start")].css);
  }

  let space: Pick<LayoutOwnProps, "gap" | "rowGap"> = { gap, rowGap };
  // With keys as soon as one of the two props is there, also while it is off: a divider that comes and
  // goes, or a row that begins to wrap, would else take the children away and draw them anew.
  const keyed = divider === undefined && props.onTop === undefined ? undefined : flatten(children);
  let content: ReactNode = keyed ?? children;
  const over = spaceSteps(overlap);
  const usual = "calc(var(--spacing, 0.25rem) * 4)";
  if (isGiven(over)) {
    space = {};
    const way = reverse ? "backward" : "forward";
    classes.push(overlaps, overlapSides[way]);
    write("space", "", over, "0px");
    if (mayWrap) {
      const [lines, gaps] = [spaceSteps(rowGap), spaceSteps(gap)];
      const [inside, all] = [spaceSteps(others.paddingX), spaceSteps(others.padding)];
      const isRow = (now: <T>(values: { base?: T }) => T | undefined) => now(direct) === "row";
      classes.push(overlapWraps[way]);
      write(
        "row-gap",
        "gap-y-(--glowyx-row-gap)",
        combine([direct, lines, gaps], (now) =>
          isRow(now) ? (now(lines) ?? now(gaps) ?? usual) : "0px",
        ),
      );
      write(
        "lines",
        reverse ? "pe-(--glowyx-lines)" : "ps-(--glowyx-lines)",
        combine([direct, over, inside, all], (now) => {
          const padding = now(inside) ?? now(all) ?? "0px";
          return isRow(now) ? `calc(${padding} + ${now(over) ?? "0px"})` : padding;
        }),
      );
    }
    if (onTop === "first") {
      classes.push("[:where(&)>:not(br)]:z-(--glowyx-z)");
      content = pile(keyed ?? []);
    }
  } else if (divider === true && mayWrap && !reverse) {
    const [lines, gaps] = [spaceSteps(rowGap), spaceSteps(gap)];
    classes.push(wrappedLines);
    write(
      "space",
      "",
      combine([direct, lines, gaps], (now) => {
        const between = now(gaps) ?? usual;
        return now(direct) === "row" ? between : (now(lines) ?? between);
      }),
    );
  } else if (divider !== undefined && divider !== null && divider !== false && divider !== "") {
    content = divide(keyed ?? [], divider, dividerTag(others.render));
  }

  const box = layoutStyle({ ...others, ...space, respondTo }, { gap: 4 });
  return usePart(
    "div",
    "stack",
    // The overlap's padding stands behind the padding that it adds to.
    cn(stackClasses, box.className, classes, item.className),
    { ...box.rest, children: content },
    ref,
    { style: { ...box.style, ...style, ...item.style } },
  );
});
