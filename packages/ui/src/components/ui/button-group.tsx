"use client";

import { cn } from "cn";
import {
  createContext,
  type ForwardedRef,
  forwardRef,
  type RefObject,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";

/** `useLayoutEffect`, but on a server, where React 18 warns about it. */
const useBrowserLayoutEffect = typeof document === "undefined" ? useEffect : useLayoutEffect;

type Orientation = "horizontal" | "vertical";

/*
 * The parts are known by their place and not by what they are: a child of the group, or of a wrapper
 * in it that draws no box (`className="contents"`). Base UI puts hidden inputs beside some controls,
 * and more beside the button of an open popup. Those take themselves out of the flow in their style
 * attribute, and `[style*='position:']` leaves them out of the count.
 *
 * A wrapper may say `display: contents` in its style attribute too, which is asked of its children:
 * `:has(>:nth-child(n of [style*=contents]>*))`. With a plain `[style*=contents]>*` in a stylesheet,
 * Chrome styles all that is in an element again whenever its style attribute changes, wherever it is:
 * the whole page as soon as a dialog holds the page still.
 *
 * `before` and `after` are 1 on a part with a neighbour on that side. It has square corners there,
 * and lies 1px over the neighbour before it, so that two borders are one line. They are variables
 * because those reach through a wrapper.
 *
 * A group that holds other groups joins nothing: each of them is a shape of its own.
 */
const joinedClasses = [
  "[&:not(:has([data-slot=button-group]))>:nth-child(n+2_of_:not([hidden],[type=hidden],[style*='position:']))]:[--glowyx-button-group-before:1]",
  "[&:not(:has([data-slot=button-group]))>:nth-last-child(n+2_of_:not([hidden],[type=hidden],[style*='position:']))]:[--glowyx-button-group-after:1]",
  "[&:not(:has([data-slot=button-group]))>:is(.contents,:where([data-slot=button-group]>*):has(>:nth-child(n_of_:where([style*=contents]>*))))>:nth-child(n+2_of_:not([hidden],[type=hidden],[style*='position:']))]:[--glowyx-button-group-before:1]",
  "[&:not(:has([data-slot=button-group]))>:is(.contents,:where([data-slot=button-group]>*):has(>:nth-child(n_of_:where([style*=contents]>*))))>:nth-last-child(n+2_of_:not([hidden],[type=hidden],[style*='position:']))]:[--glowyx-button-group-after:1]",
];

/** The gap around other groups. In :where(), so that the caller's gap wins. */
const aroundGroups = "[:where(&:has([data-slot=button-group]))]:gap-1.5";

/** What a part does with `before` and `after`. */
const partClasses: Record<Orientation, readonly string[]> = {
  horizontal: [
    "[&:not(:has([data-slot=button-group]))_:is([data-slot=button-group]>*,[data-slot=button-group]>:is(.contents,:where([data-slot=button-group]>*):has(>:nth-child(n_of_:where([style*=contents]>*))))>*)]:ms-[calc(var(--glowyx-button-group-before,0)*-1px)]",
    "[&:not(:has([data-slot=button-group]))_:is([data-slot=button-group]>*,[data-slot=button-group]>:is(.contents,:where([data-slot=button-group]>*):has(>:nth-child(n_of_:where([style*=contents]>*))))>*)]:rounded-s-[calc(var(--glowyx-button-group-corner)*(1-var(--glowyx-button-group-before,0)))]",
    "[&:not(:has([data-slot=button-group]))_:is([data-slot=button-group]>*,[data-slot=button-group]>:is(.contents,:where([data-slot=button-group]>*):has(>:nth-child(n_of_:where([style*=contents]>*))))>*)]:rounded-e-[calc(var(--glowyx-button-group-corner)*(1-var(--glowyx-button-group-after,0)))]",
  ],
  vertical: [
    "[&:not(:has([data-slot=button-group]))_:is([data-slot=button-group]>*,[data-slot=button-group]>:is(.contents,:where([data-slot=button-group]>*):has(>:nth-child(n_of_:where([style*=contents]>*))))>*)]:mt-[calc(var(--glowyx-button-group-before,0)*-1px)]",
    "[&:not(:has([data-slot=button-group]))_:is([data-slot=button-group]>*,[data-slot=button-group]>:is(.contents,:where([data-slot=button-group]>*):has(>:nth-child(n_of_:where([style*=contents]>*))))>*)]:rounded-t-[calc(var(--glowyx-button-group-corner)*(1-var(--glowyx-button-group-before,0)))]",
    "[&:not(:has([data-slot=button-group]))_:is([data-slot=button-group]>*,[data-slot=button-group]>:is(.contents,:where([data-slot=button-group]>*):has(>:nth-child(n_of_:where([style*=contents]>*))))>*)]:rounded-b-[calc(var(--glowyx-button-group-corner)*(1-var(--glowyx-button-group-after,0)))]",
  ],
};

const groupClasses = [
  // relative holds hidden inputs, which would otherwise escape a scrolling container.
  "relative isolate flex max-w-full",
  // Beside other things in a row it keeps its width, unless there is something to type in, which
  // gives way first. In :where(), so that the caller's shrink-* wins.
  "[:where(&:not(:has(input:not([type=hidden],[type=checkbox],[type=radio],[aria-hidden=true]),textarea)))]:shrink-0",
  // The ring of the part with the focus lies over its neighbours, and so does the edge of a wrong one.
  "[&_:is([data-slot=button-group]>*,[data-slot=button-group]>:is(.contents,:where([data-slot=button-group]>*):has(>:nth-child(n_of_:where([style*=contents]>*))))>*)]:focus-within:z-20",
  "[&_:is([data-slot=button-group]>*,[data-slot=button-group]>:is(.contents,:where([data-slot=button-group]>*):has(>:nth-child(n_of_:where([style*=contents]>*))))>*)]:aria-invalid:z-10",
  "[&_:is([data-slot=button-group]>*,[data-slot=button-group]>:is(.contents,:where([data-slot=button-group]>*):has(>:nth-child(n_of_:where([style*=contents]>*))))>*)]:data-invalid:z-10",
  "[&_:is([data-slot=button-group]>*,[data-slot=button-group]>:is(.contents,:where([data-slot=button-group]>*):has(>:nth-child(n_of_:where([style*=contents]>*))))>*)]:has-aria-invalid:z-10",
  // Pressed, or its menu is open. A filled button keeps its fill, which its text is made for.
  "[&_:is([data-slot=button-group]>*,[data-slot=button-group]>:is(.contents,:where([data-slot=button-group]>*):has(>:nth-child(n_of_:where([style*=contents]>*))))>*):is([data-variant=outline],[data-variant=ghost]):is([aria-expanded=true],[aria-pressed=true])]:bg-muted",
  // Beside a field, all corners are a field's.
  "has-[input:not([type=hidden],[type=checkbox],[type=radio],[aria-hidden=true]),textarea,select,[data-slot=select-trigger]]:[--glowyx-button-group-corner:calc(var(--radius)*0.875)]",
];

const orientationClasses: Record<Orientation, readonly string[]> = {
  horizontal: [
    // A Button's pill.
    "[--glowyx-button-group-corner:calc(var(--radius)*4)]",
    // What people type in takes the room that is left, unless the caller says `flex-none`, and a
    // select only what it needs.
    "[&_:is([data-slot=button-group]>*,[data-slot=button-group]>:is(.contents,:where([data-slot=button-group]>*):has(>:nth-child(n_of_:where([style*=contents]>*))))>*):is(input:not([type=hidden],[type=checkbox],[type=radio],[aria-hidden=true]),textarea,:has(input:not([type=hidden],[type=checkbox],[type=radio],[aria-hidden=true]),textarea)):not(.flex-none)]:flex-1",
    "[&_:is([data-slot=button-group]>*,[data-slot=button-group]>:is(.contents,:where([data-slot=button-group]>*):has(>:nth-child(n_of_:where([style*=contents]>*))))>*):is(input:not([type=hidden],[type=checkbox],[type=radio],[aria-hidden=true]),textarea,:has(input:not([type=hidden],[type=checkbox],[type=radio],[aria-hidden=true]),textarea)):not(.flex-none)]:min-w-32",
    "[&_:is([data-slot=button-group]>*,[data-slot=button-group]>:is(.contents,:where([data-slot=button-group]>*):has(>:nth-child(n_of_:where([style*=contents]>*))))>*):is([data-slot=select-trigger],select,:has(>select))]:w-auto",
  ],
  // Half a pill would be a quarter of a circle on each side.
  vertical: ["w-fit flex-col [--glowyx-button-group-corner:var(--radius)]"],
};

const collapseClasses = {
  wrap: "flex-wrap",
  // The padding gives a focus ring its room inside the edge that cuts, and the margin takes it back.
  scroll:
    "-m-1.5 max-w-[calc(100%+0.75rem)] overflow-x-auto p-1.5 [scrollbar-color:var(--input)_transparent] [scrollbar-width:thin]",
  none: "",
};

/** The parts that draw a box in the group's own line. */
function partsOf(element: Element): HTMLElement[] {
  return Array.from(element.children).flatMap((child) => {
    const { display, position } = getComputedStyle(child);
    if (display === "contents") return partsOf(child);
    const isPart = display !== "none" && position !== "absolute" && position !== "fixed";
    return isPart && child instanceof HTMLElement ? [child] : [];
  });
}

/** Whether the parts, side by side as one shape, are wider than the group may be. */
function isTooNarrow(group: HTMLElement): boolean {
  const { width } = group.getBoundingClientRect();
  // Not laid out, in a closed tab for one.
  if (width === 0) return false;
  // A dialog that opens is drawn smaller for a moment, and all that is measured in it.
  const scale = width / group.offsetWidth;
  const needed = partsOf(group).reduce((sum, part) => {
    const { flexGrow, minWidth, marginInlineEnd } = getComputedStyle(part);
    const least = Number(flexGrow) > 0 ? Number.parseFloat(minWidth) || 0 : 0;
    // Each lies 1px over the one before it. A margin at its end can only be the caller's: left out,
    // a group as wide as its parts would come apart and join again without an end.
    const beside = (Number.parseFloat(marginInlineEnd) || 0) - 1;
    return sum + (least > 0 ? least * scale : part.getBoundingClientRect().width) + beside * scale;
  }, scale);
  // A hair for what rounding leaves over.
  return needed > width + 0.1;
}

/**
 * Whether the parts have gone on to a second line. CSS can't tell, and the corners depend on it. The
 * group is asked and not the lines, because apart the parts need more room than joined: going by the
 * lines, it would change to and fro.
 */
function useWrapped(ref: RefObject<HTMLElement | null>, enabled: boolean): boolean {
  const [wrapped, setWrapped] = useState(false);
  // After every render, since any may bring other parts.
  useBrowserLayoutEffect(() => {
    const group = ref.current;
    if (!group || !enabled) return;
    const measure = () => setWrapped(isTooNarrow(group));
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    for (const element of [group, ...partsOf(group)]) observer.observe(element);
    return () => observer.disconnect();
  });
  return enabled && wrapped;
}

const ButtonGroupContext = createContext<{ orientation: Orientation; joined: boolean }>({
  orientation: "horizontal",
  joined: true,
});

export interface ButtonGroupOwnProps {
  /** Side by side, or one below the other. Default `"horizontal"`. */
  orientation?: Orientation | undefined;
  /**
   * Whether the parts are one shape with a line between them. `false` leaves a gap of 6px, and each
   * part its own corners: for ghost buttons, and around other groups. Default `true`.
   */
  attached?: boolean | undefined;
  /**
   * What a horizontal group does when its parts don't fit side by side. `"wrap"`: they come apart
   * and go on to the next line. `"scroll"`: they stay in one line, which scrolls. `"none"`: they
   * stay in one line and stick out. Default `"wrap"`.
   */
  collapse?: "wrap" | "scroll" | "none" | undefined;
}

export type ButtonGroupProps = PartProps<"div"> & ButtonGroupOwnProps;

/**
 * Buttons, and the fields that go with them, drawn as one shape. Name it with an `aria-label`. Each
 * button stays a stop for the Tab key.
 */
export const ButtonGroup = forwardRef<HTMLElement, ButtonGroupProps>(function ButtonGroup(
  { orientation = "horizontal", attached = true, collapse = "wrap", ...props },
  forwardedRef,
) {
  const group = useRef<HTMLElement | null>(null);
  const ref = useCallback(
    (element: HTMLElement | null) => {
      group.current = element;
      if (typeof forwardedRef === "function") forwardedRef(element);
      else if (forwardedRef) forwardedRef.current = element;
    },
    [forwardedRef],
  );
  const horizontal = orientation === "horizontal";
  const joined = !useWrapped(group, attached && horizontal && collapse === "wrap") && attached;
  const context = useMemo(() => ({ orientation, joined }), [orientation, joined]);
  return (
    <ButtonGroupContext.Provider value={context}>
      {usePart(
        "div",
        "button-group",
        cn(
          groupClasses,
          orientationClasses[orientation],
          horizontal && collapseClasses[collapse],
          joined ? [joinedClasses, partClasses[orientation], aroundGroups] : "gap-1.5",
        ),
        props,
        ref as ForwardedRef<HTMLElement>,
        { role: "group", "data-orientation": orientation },
      )}
    </ButtonGroupContext.Provider>
  );
});

export type ButtonGroupTextProps = PartProps<"div">;

/** A quiet word in the group, such as "Sort by". For a field's name, `render={<label htmlFor="…" />}`. */
export const ButtonGroupText = forwardRef<HTMLElement, ButtonGroupTextProps>(
  function ButtonGroupText(props, ref) {
    return usePart(
      "div",
      "button-group-text",
      "flex max-w-full shrink-0 items-center gap-2 rounded-(--glowyx-button-group-corner) border border-input bg-muted px-3.5 text-muted-foreground text-sm [&_svg:not([class*='size-'])]:size-4 [&_svg]:shrink-0",
      props,
      ref,
    );
  },
);

export type ButtonGroupSeparatorProps = PartProps<"div">;

const separatorClasses: Record<Orientation, string> = {
  horizontal: "w-px self-stretch",
  vertical: "h-px self-stretch",
};

/**
 * A line between two filled buttons, which have no border. It is there while they touch, and gone
 * while the group has gaps.
 */
export const ButtonGroupSeparator = forwardRef<HTMLElement, ButtonGroupSeparatorProps>(
  function ButtonGroupSeparator(props, ref) {
    const { orientation, joined } = useContext(ButtonGroupContext);
    const line = usePart(
      "div",
      "button-group-separator",
      cn(
        // It lies over the edges that meet under it, and under a focus ring.
        "z-1 shrink-0 bg-foreground/20 print:[print-color-adjust:exact]",
        "[[data-variant=default]+&]:bg-primary-foreground/25",
        "[[data-variant=destructive]+&]:bg-destructive-foreground/25",
        separatorClasses[orientation],
      ),
      props,
      ref,
      { "aria-hidden": true },
    );
    return joined ? line : null;
  },
);
