"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { Radio as BaseRadio } from "@base-ui/react/radio";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import { cn } from "cn";
import {
  createContext,
  forwardRef,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  useContext,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
} from "react";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { mergeClassName } from "../../lib/merge-class-name.js";

export interface SegmentedControlOwnProps {
  /**
   * `"track"` raises the chosen segment on a grey track, `"outline"` has bordered cells, `"line"`
   * only a line under the chosen one. Default `"track"`.
   */
  variant?: "track" | "outline" | "line" | undefined;
  /** The height of a row, as Button's: 32, 40 or 44px. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** Side by side or one below the other. Default `"horizontal"`. */
  orientation?: "horizontal" | "vertical" | undefined;
  /** Takes the width of what it stands in, shared equally. Default `false`. */
  fullWidth?: boolean | undefined;
}

type Look = Required<{
  [Prop in "variant" | "size" | "orientation"]: NonNullable<SegmentedControlOwnProps[Prop]>;
}>;

const LookContext = createContext<Look>({
  variant: "track",
  size: "md",
  orientation: "horizontal",
});

const slotOf = (part: string) => `[data-slot=segmented-control-${part}]`;

/**
 * Lets the highlight of `item` come from where the last one was. It is a part of its segment, so it
 * fits whatever the text and the font are, and only on its way does it have a place of its own.
 */
function slideFrom(start: DOMRect, item: Element) {
  const highlight = item.querySelector(slotOf("highlight"));
  if (!highlight?.animate) return;
  const outer = item.getBoundingClientRect();
  const end = highlight.getBoundingClientRect();
  const inset = (box: DOMRect) => ({
    left: `${box.left - outer.left - item.clientLeft}px`,
    right: `${outer.right - item.clientLeft - box.right}px`,
    top: `${box.top - outer.top - item.clientTop}px`,
    bottom: `${outer.bottom - item.clientTop - box.bottom}px`,
  });
  highlight.animate([inset(start), inset(end)], {
    duration: 200,
    easing: "cubic-bezier(0.2, 0, 0, 1)",
  });
}

export type SegmentedControlProps<Value = unknown> = BaseRadioGroup.Props<Value> &
  SegmentedControlOwnProps;

const Group = forwardRef<HTMLDivElement, SegmentedControlProps>(function SegmentedControl(
  {
    variant = "track",
    size = "md",
    orientation = "horizontal",
    fullWidth = false,
    className,
    value,
    defaultValue = null,
    onValueChange,
    ...props
  },
  forwardedRef,
) {
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(forwardedRef, () => root.current as HTMLDivElement, []);
  const { key, ref } = useFormReset(root);
  const [current, setCurrent] = useResetValue(key, value, defaultValue);
  const reducedMotion = useReducedMotion();
  // Where the highlight was when somebody chose another segment. Nothing else makes it slide: not
  // the first paint, a form's reset or a value that its owner sets.
  const start = useRef<{ from: DOMRect; to: unknown } | null>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: each time another segment is chosen
  useEffect(() => {
    const slide = start.current;
    start.current = null;
    const group = root.current;
    const item = group?.querySelector(`${slotOf("item")}[data-checked]`);
    if (!group || !item) return;
    // Its owner may have refused that one, and set another later.
    if (slide && slide.to === current && !reducedMotion) slideFrom(slide.from, item);
    // In a row that scrolls, the chosen one is in view. By hand, as scrollIntoView moves the page too.
    const view = group.getBoundingClientRect();
    const { left, right } = item.getBoundingClientRect();
    if (left < view.left) group.scrollLeft -= view.left - left;
    else if (right > view.right) group.scrollLeft += right - view.right;
    // eslint-disable-next-line -- what it depends on is chosen on purpose
  }, [current]);

  const look = useMemo(() => ({ variant, size, orientation }), [variant, size, orientation]);
  const vertical = orientation === "vertical";
  return (
    <LookContext.Provider value={look}>
      <BaseRadioGroup
        ref={ref}
        data-slot="segmented-control"
        className={mergeClassName(
          cn(
            // `isolate` keeps the highlight, which is below every text, above the track.
            "relative isolate grid max-w-full overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
            fullWidth ? "w-full" : "w-fit",
            // Not `auto-cols-fr`, which would squeeze a segment below its longest word.
            !vertical && "auto-cols-[1fr] grid-flow-col",
            // Up to four are as wide as the widest. More would take too much room that way.
            !vertical && !fullWidth && "has-[>:nth-of-type(5)]:auto-cols-auto",
            variant === "track" &&
              "border border-transparent bg-muted p-(--glowyx-segmented-control-pad,3px)",
            variant === "track" &&
              (vertical
                ? "rounded-(--glowyx-segmented-control-radius,--theme(--radius-xl))"
                : "rounded-(--glowyx-segmented-control-radius,var(--glowyx-radius-control,calc(var(--radius)*4)))"),
            variant !== "track" &&
              "rounded-(--glowyx-segmented-control-radius,--theme(--radius-md))",
            "data-invalid:border-destructive data-invalid:ring-(length:--glowyx-ring-width,3px) data-invalid:ring-destructive/25",
            "aria-invalid:border-destructive aria-invalid:ring-(length:--glowyx-ring-width,3px) aria-invalid:ring-destructive/25",
            // Forced colours paint over the red and draw no ring.
            "forced-colors:aria-invalid:outline-2 forced-colors:aria-invalid:outline-dashed",
          ),
          className,
        )}
        {...props}
        value={current}
        onValueChange={(next, details) => {
          onValueChange?.(next, details);
          if (details.isCanceled) return;
          const highlight = root.current?.querySelector(`[data-checked] > ${slotOf("highlight")}`);
          start.current = highlight ? { from: highlight.getBoundingClientRect(), to: next } : null;
          setCurrent(next);
        }}
      />
    </LookContext.Provider>
  );
});

/**
 * One choice out of a few that are all in view. A radio group underneath: name it with a FieldLabel
 * or an `aria-label`.
 */
// forwardRef loses the type of the value, so that onValueChange would not know what it is given.
export const SegmentedControl = Group as <Value>(
  props: SegmentedControlProps<Value> & RefAttributes<HTMLDivElement>,
) => ReactElement;

const itemClasses = {
  size: {
    sm: "gap-1.5 px-2.5 text-[0.8125rem]",
    md: "gap-1.5 px-3.5 text-sm",
    lg: "gap-2 px-4 text-base",
  },
  // The track adds 8px of its own. A finger gets 44px of the large one.
  height: {
    track: { sm: "min-h-6", md: "min-h-8", lg: "min-h-9 pointer-coarse:min-h-11" },
    outline: {
      sm: "min-h-(--glowyx-control-sm,--spacing(8))",
      md: "min-h-(--glowyx-control-md,--spacing(10))",
      lg: "min-h-(--glowyx-control-lg,--spacing(11))",
    },
    line: {
      sm: "min-h-(--glowyx-control-sm,--spacing(8))",
      md: "min-h-(--glowyx-control-md,--spacing(10))",
      lg: "min-h-(--glowyx-control-lg,--spacing(11))",
    },
  },
};

const highlightClasses = {
  track:
    "inset-0 rounded-[inherit] border border-input bg-[color-mix(in_oklab,var(--foreground)_calc(var(--glow-dark,0)*22%),var(--background))] shadow-foreground/6 shadow-xs",
  outline: "-inset-px rounded-[inherit] border border-primary bg-primary/8",
  line: "rounded-full bg-primary [print-color-adjust:exact]",
};

export type SegmentedControlItemProps = Omit<BaseRadio.Root.Props, "nativeButton">;

const contentsOnly = (props: { children?: ReactNode }) => <>{props.children}</>;

/** One segment. With nothing but an icon in it, it needs an `aria-label`. */
export const SegmentedControlItem = forwardRef<HTMLElement, SegmentedControlItemProps>(
  function SegmentedControlItem({ className, children, ...props }, ref) {
    const { variant, size, orientation } = useContext(LookContext);
    const vertical = orientation === "vertical";
    return (
      // In a Field, Base UI gives every radio the Field's own label and id. This one keeps them to
      // the group, and each segment is named by what is in it.
      <BaseField.Root render={contentsOnly}>
        <BaseRadio.Root
          ref={ref}
          data-slot="segmented-control-item"
          className={mergeClassName(
            cn(
              "relative inline-flex cursor-(--glowyx-cursor-action,pointer) select-none items-center py-0.5 font-medium text-muted-foreground leading-tight",
              vertical ? "justify-start" : "justify-center text-center",
              "focus-visible:outline-hidden transition-[color,box-shadow] duration-150 motion-reduce:transition-none",
              "hover:text-foreground data-checked:text-foreground",
              "focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring forced-colors:focus-visible:-outline-offset-2",
              itemClasses.size[size],
              itemClasses.height[variant][size],
              variant === "track" &&
                (vertical
                  ? "rounded-(--glowyx-segmented-control-radius,--theme(--radius-lg))"
                  : "rounded-(--glowyx-segmented-control-radius,var(--glowyx-radius-control,calc(var(--radius)*4)))"),
              // The row cuts off what sticks out, so the ring is inside.
              variant === "line" && "rounded-md focus-visible:ring-inset",
              variant === "outline" &&
                "border border-input focus-visible:ring-inset data-checked:z-10 [[aria-invalid=true]>&]:border-destructive",
              variant === "outline" &&
                (vertical
                  ? "not-first-of-type:-mt-px first-of-type:rounded-t-(--glowyx-segmented-control-radius,--theme(--radius-md)) last-of-type:rounded-b-(--glowyx-segmented-control-radius,--theme(--radius-md))"
                  : "not-first-of-type:-ms-px first-of-type:rounded-s-(--glowyx-segmented-control-radius,--theme(--radius-md)) last-of-type:rounded-e-(--glowyx-segmented-control-radius,--theme(--radius-md))"),
              "data-readonly:cursor-default data-disabled:cursor-(--glowyx-cursor-disabled,not-allowed) data-disabled:opacity-50",
              "not-forced-colors:data-disabled:not-data-checked:hover:text-muted-foreground",
              // Forced colours drop the fills and the ring, so the chosen one is drawn as a selection.
              "data-checked:forced-color-adjust-none forced-colors:data-checked:bg-[Highlight] forced-colors:data-checked:text-[HighlightText] forced-colors:data-checked:focus-visible:outline-[CanvasText]",
              "forced-colors:data-checked:**:border-current! forced-colors:data-checked:**:bg-transparent! forced-colors:data-checked:**:text-inherit!",
              "forced-colors:data-disabled:text-[GrayText] forced-colors:data-disabled:opacity-100",
              "forced-colors:data-checked:data-disabled:bg-[GrayText] forced-colors:data-checked:data-disabled:text-[Canvas]",
              "[&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0",
            ),
            className,
          )}
          {...props}
        >
          <span
            aria-hidden="true"
            data-slot="segmented-control-highlight"
            className={cn(
              "-z-10 pointer-events-none absolute hidden forced-colors:hidden! [[data-checked]>&]:block",
              highlightClasses[variant],
              variant === "line" &&
                (vertical ? "inset-y-1.5 start-0 w-0.5" : "inset-x-2 bottom-0 h-0.5"),
            )}
          />
          {children}
        </BaseRadio.Root>
      </BaseField.Root>
    );
  },
);
