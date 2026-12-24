"use client";

import { cn } from "cn";
import { CheckIcon, LoaderCircleIcon, TriangleAlertIcon } from "lucide-react";
import {
  createContext,
  forwardRef,
  isValidElement,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useSteps } from "../../hooks/use-steps.js";

/** The words that a Stepper writes itself. */
export interface StepperLabels {
  /** Where a step stands. Default: "Step 2 of 5". */
  position: (step: number, count: number) => string;
  /** Said after the name of a step that is done. Default "completed". */
  completed: string;
  /** Said after the name of a step with an error. Default "needs attention". */
  error: string;
  /** Said after the name of a step with a warning. Default "has a warning". */
  warning: string;
  /** Said after the name of a step that is being checked. Default "loading". */
  loading: string;
  /** Stands under the name of a step that may be left out. Default "Optional". */
  optional: string;
}
const defaultLabels: StepperLabels = {
  position: (step, count) => `Step ${step} of ${count}`,
  completed: "completed",
  error: "needs attention",
  warning: "has a warning",
  loading: "loading",
  optional: "Optional",
};

export interface StepperOwnProps {
  /** The steps by name, in their order. */
  steps: readonly string[];
  /** The words for the steps, by their names. With them the Stepper draws the whole list itself. */
  titles?: Readonly<Record<string, ReactNode>> | undefined;
  /** The current step, when you hold it yourself. */
  value?: string | undefined;
  /** The step to begin with. Default: the first. */
  defaultValue?: string | undefined;
  /** Called with the step people go to, and with the one that takes over when the current one is gone. */
  onValueChange?: ((value: string) => void) | undefined;
  /** The steps that are done. Default: every step before the current one. */
  completed?: readonly string[] | undefined;
  /** Whether people may go forward only as far as the first step that isn't done. Default `false`. */
  linear?: boolean | undefined;
  /** Only shows how far it is: nothing can be pressed. Default `false`. */
  readOnly?: boolean | undefined;
  /** Takes all steps out of use, such as while the last one is sent. Default `false`. */
  disabled?: boolean | undefined;
  /** Beside each other or below each other. Default `"horizontal"`. */
  orientation?: "horizontal" | "vertical" | undefined;
  /**
   * What a horizontal one becomes in a box that has no room for all names: `"compact"` keeps the name
   * of the current step only, and at last nothing but that step; `"vertical"` puts the steps below each
   * other. Default `"compact"`.
   */
  narrow?: "compact" | "vertical" | undefined;
  /**
   * Circles with numbers, thin bars above the names, or only the current step with a ring that shows
   * how far it is. Default `"circle"`.
   */
  variant?: "circle" | "bar" | "compact" | undefined;
  /** Circles of 24, 32 or 40px. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** The name of the list for screen readers. Default `"Progress"`. */
  label?: string | undefined;
  /** The words it writes itself, for another language. */
  labels?: Partial<StepperLabels> | undefined;
}
export type StepperProps = StepperOwnProps & Omit<PartProps<"div">, "defaultValue">;

/** How it is laid out: always one way, or by the room there is. */
type Layout = "vertical" | "compact" | "row" | "row-or-vertical";

interface Context extends Pick<ReturnType<typeof useSteps>, "canGoTo" | "goTo"> {
  steps: readonly string[];
  value: string | undefined;
  isDone: (step: string) => boolean;
  readOnly: boolean;
  disabled: boolean;
  layout: Layout;
  bars: boolean;
  size: "sm" | "md" | "lg";
  label: string;
  words: StepperLabels;
  /** Whether what the steps ask for stands between them. */
  holdsContent: boolean;
  setHoldsContent: (holds: boolean) => void;
}
const StepperContext = createContext<Context | null>(null);

function useStepper(part: string): Context {
  const context = useContext(StepperContext);
  if (!context) throw new Error(`${part} goes inside a <Stepper>.`);
  return context;
}

interface Item {
  value: string;
  position: number;
  current: boolean;
  done: boolean;
  status: "error" | "loading" | "warning" | undefined;
  optional: boolean;
  disabled: boolean;
}
const ItemContext = createContext<Item | null>(null);

function useItem(part: string): Item {
  const item = useContext(ItemContext);
  if (!item) throw new Error(`${part} goes inside a <StepperItem>.`);
  return item;
}

/**
 * Shows the steps of a task: what is done, where people are and what comes. It fits itself to the box
 * it stands in, by container queries, so the server's HTML is right at every width.
 */
export const Stepper = forwardRef<HTMLElement, StepperProps>(function Stepper(
  {
    steps,
    titles,
    value,
    defaultValue,
    onValueChange,
    completed,
    linear,
    readOnly = false,
    disabled = false,
    orientation = "horizontal",
    narrow = "compact",
    variant = "circle",
    size = "md",
    label = "Progress",
    labels,
    children,
    ...props
  },
  ref,
) {
  const state = useSteps<string>({ steps, value, defaultValue, onValueChange, completed, linear });
  const [holdsContent, setHoldsContent] = useState(false);
  let layout: Layout = narrow === "vertical" ? "row-or-vertical" : "row";
  if (orientation === "vertical") layout = "vertical";
  if (variant === "compact") layout = "compact";

  const context: Context = {
    canGoTo: state.canGoTo,
    goTo: state.goTo,
    steps,
    value: state.value,
    // Also of the current step, when `completed` names it: the last one of a delivery, say.
    isDone: (step) => completed?.includes(step) ?? state.status(step) === "done",
    // The one step it shows is where people are already.
    readOnly: readOnly || variant === "compact",
    disabled,
    layout,
    bars: variant === "bar",
    size,
    label,
    words: { ...defaultLabels, ...labels },
    holdsContent,
    setHoldsContent,
  };

  return usePart(
    "div",
    "stepper",
    "w-full min-w-0",
    {
      ...props,
      children: (
        <StepperContext.Provider value={context}>
          {titles && (
            <StepperList>
              {steps.map((step) => (
                <StepperItem key={step} value={step}>
                  <StepperTrigger>
                    <StepperIndicator />
                    <StepperTitle>{titles[step] ?? step}</StepperTitle>
                  </StepperTrigger>
                </StepperItem>
              ))}
            </StepperList>
          )}
          {children}
        </StepperContext.Provider>
      ),
    },
    ref,
    { "data-variant": variant, "data-size": size, "data-orientation": orientation },
  );
});

/*
 * The widths at which a row changes depend on how many steps there are, and a class can't count. But an
 * `em` in a container query is the font size of the container. So the list's box gets one that grows with
 * the number of steps, and 5em is room for all names, 3.5em room for all circles and one name.
 */
const boxSize = { sm: 0.85, md: 1, lg: 1.15 };

const listSize = {
  sm: "[--glowyx-stepper-circle:1.5rem] text-xs",
  md: "[--glowyx-stepper-circle:2rem] text-sm",
  lg: "[--glowyx-stepper-circle:2.5rem] text-base",
};
const listLayout: Record<Layout, string> = {
  vertical: "flex flex-col",
  compact: "flex",
  row: "flex gap-2 @min-[5em]/stepper:items-start @min-[5em]/stepper:gap-0",
  "row-or-vertical": "flex flex-col @min-[5em]/stepper:flex-row @min-[5em]/stepper:items-start",
};

export type StepperListProps = PartProps<"ol">;

/** The list of steps. Without any step it draws nothing. */
export const StepperList = forwardRef<HTMLElement, StepperListProps>(
  function StepperList(props, ref) {
    const { steps, layout, bars, size, label, readOnly, holdsContent } =
      useStepper("A StepperList");
    const fits = layout === "row" || layout === "row-or-vertical";
    const list = usePart(
      "ol",
      "stepper-list",
      cn(
        "m-0 w-full min-w-0 list-none p-0",
        listSize[size],
        listLayout[layout],
        bars && layout === "vertical" && "gap-1",
        bars && layout === "row" && "@min-[5em]/stepper:gap-2",
        bars && layout === "row-or-vertical" && "gap-1 @min-[5em]/stepper:gap-2",
      ),
      props,
      ref,
      // Safari takes the role from a list without markers.
      { role: "list", "aria-label": readOnly ? label : undefined },
    );
    if (steps.length === 0) return null;
    return (
      <div
        data-slot="stepper-list-box"
        className={fits ? "@container/stepper w-full" : undefined}
        style={fits ? { fontSize: `${(steps.length + 2) * boxSize[size]}rem` } : undefined}
        // Forms are no navigation: with what the steps ask for inside, it is a named group.
        {...(!readOnly && { role: holdsContent ? "group" : "navigation", "aria-label": label })}
      >
        {list}
      </div>
    );
  },
);

export interface StepperItemOwnProps {
  /** Which of the `steps` it is. */
  value: string;
  /** What has come up in this step. It stays, wherever people are. */
  status?: "error" | "loading" | "warning" | undefined;
  /** Says under the name that the step may be left out. Default `false`. */
  optional?: boolean | undefined;
  /** Takes the step out of use. Default `false`. */
  disabled?: boolean | undefined;
}
export type StepperItemProps = StepperItemOwnProps & Omit<PartProps<"li">, "value">;

const itemLayout: Record<Layout, { circle: string; bar: string }> = {
  vertical: { circle: "pb-6 last:pb-0", bar: "" },
  compact: { circle: "hidden w-full data-current:block", bar: "hidden w-full data-current:block" },
  row: {
    circle:
      "hidden items-center gap-2 data-current:flex data-current:flex-auto @min-[3.5em]/stepper:flex @min-[3.5em]/stepper:flex-1 @min-[3.5em]/stepper:min-w-[calc(var(--glowyx-stepper-circle)+1rem)] @min-[3.5em]/stepper:data-current:min-w-0 @min-[3.5em]/stepper:last:min-w-0 @min-[3.5em]/stepper:last:flex-none @min-[5em]/stepper:min-w-0 @min-[3.5em]/stepper:last:data-current:flex-initial @min-[5em]/stepper:last:flex-1 @min-[5em]/stepper:last:data-current:flex-1 @min-[5em]/stepper:data-current:flex-1 @min-[5em]/stepper:justify-center",
    bar: "hidden data-current:block data-current:w-full @min-[3.5em]/stepper:block @min-[3.5em]/stepper:flex-1 @min-[3.5em]/stepper:data-current:flex-[4] @min-[5em]/stepper:data-current:flex-1",
  },
  "row-or-vertical": {
    circle:
      "pb-6 last:pb-0 @min-[5em]/stepper:flex @min-[5em]/stepper:flex-1 @min-[5em]/stepper:justify-center @min-[5em]/stepper:pb-0",
    bar: "@min-[5em]/stepper:flex-1",
  },
};

/** From one circle to the next. In a row with one name it takes the room that is left. */
const lineLayout: Record<Layout, string> = {
  vertical:
    "absolute start-[calc(var(--glowyx-stepper-circle)/2-1px)] top-[calc(var(--glowyx-stepper-circle)+0.375rem)] bottom-1.5 w-0.5",
  compact: "hidden",
  row: "hidden h-0.5 min-w-2 flex-1 @min-[3.5em]/stepper:block @min-[5em]/stepper:absolute @min-[5em]/stepper:start-[calc(50%+var(--glowyx-stepper-circle)/2+0.5rem)] @min-[5em]/stepper:top-[calc(var(--glowyx-stepper-circle)/2-1px)] @min-[5em]/stepper:w-[calc(100%-var(--glowyx-stepper-circle)-1rem)]",
  "row-or-vertical":
    "absolute start-[calc(var(--glowyx-stepper-circle)/2-1px)] top-[calc(var(--glowyx-stepper-circle)+0.375rem)] bottom-1.5 w-0.5 @min-[5em]/stepper:start-[calc(50%+var(--glowyx-stepper-circle)/2+0.5rem)] @min-[5em]/stepper:top-[calc(var(--glowyx-stepper-circle)/2-1px)] @min-[5em]/stepper:bottom-auto @min-[5em]/stepper:h-0.5 @min-[5em]/stepper:w-[calc(100%-var(--glowyx-stepper-circle)-1rem)]",
};
const lineFill: Record<Layout, { done: string; open: string }> = {
  vertical: { done: "origin-top", open: "origin-top [scale:1_0]" },
  compact: { done: "", open: "" },
  row: {
    done: "origin-left rtl:origin-right",
    open: "origin-left [scale:0_1] rtl:origin-right",
  },
  "row-or-vertical": {
    done: "origin-top @min-[5em]/stepper:origin-left @min-[5em]/stepper:rtl:origin-right",
    open: "origin-top [scale:1_0] @min-[5em]/stepper:origin-left @min-[5em]/stepper:[scale:0_1] @min-[5em]/stepper:rtl:origin-right",
  },
};

/** One step. It draws nothing when its `value` isn't among the `steps`. */
export const StepperItem = forwardRef<HTMLElement, StepperItemProps>(function StepperItem(
  { value, status, optional = false, disabled: disabledProp = false, children, ...props },
  ref,
) {
  const stepper = useStepper("A StepperItem");
  const { steps, layout, bars, readOnly } = stepper;
  const index = steps.indexOf(value);
  const current = stepper.value === value;
  const done = stepper.isDone(value);
  const disabled = disabledProp || stepper.disabled;
  const item = useMemo<Item>(
    () => ({ value, position: index + 1, current, done, status, optional, disabled }),
    [value, index, current, done, status, optional, disabled],
  );
  const part = usePart(
    "li",
    "stepper-item",
    cn("relative min-w-0", itemLayout[layout][bars ? "bar" : "circle"]),
    {
      ...props,
      children: (
        <ItemContext.Provider value={item}>
          {children}
          {!bars && index < steps.length - 1 && (
            <span
              aria-hidden="true"
              data-slot="stepper-line"
              className={cn(
                "overflow-hidden rounded-full bg-foreground/15 [print-color-adjust:exact] forced-colors:bg-[CanvasText]",
                lineLayout[layout],
              )}
            >
              <span
                data-slot="stepper-line-fill"
                className={cn(
                  "block size-full bg-primary transition-[scale] duration-300 ease-out motion-reduce:transition-none forced-colors:bg-[Highlight]",
                  lineFill[layout][done ? "done" : "open"],
                )}
              />
            </span>
          )}
        </ItemContext.Provider>
      ),
    },
    ref,
    {
      "aria-current": readOnly && current ? "step" : undefined,
      "data-current": current ? "" : undefined,
      "data-done": done ? "" : undefined,
      "data-status": status,
      "data-disabled": disabled ? "" : undefined,
    },
  );
  return index < 0 ? null : part;
});

const triggerLayout: Record<Layout, { circle: string; bar: string }> = {
  vertical: {
    circle: "grid w-fit grid-cols-[auto_minmax(0,1fr)] gap-x-3 text-start",
    bar: "grid w-full grid-cols-[auto_minmax(0,1fr)] gap-x-3 py-1 text-start",
  },
  compact: {
    circle: "grid w-fit grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 text-start",
    bar: "flex w-full flex-col gap-2 text-start",
  },
  row: {
    circle:
      "grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 text-start @min-[3.5em]/stepper:flex @min-[3.5em]/stepper:gap-2 @min-[5em]/stepper:flex-col @min-[5em]/stepper:px-1.5 @min-[5em]/stepper:text-center",
    // Where its name is hidden, the bar alone would be 4px to press.
    bar: "flex min-h-6 w-full flex-col gap-2 text-start",
  },
  "row-or-vertical": {
    circle:
      "grid w-fit grid-cols-[auto_minmax(0,1fr)] gap-x-3 text-start @min-[5em]/stepper:flex @min-[5em]/stepper:flex-col @min-[5em]/stepper:items-center @min-[5em]/stepper:gap-2 @min-[5em]/stepper:px-1.5 @min-[5em]/stepper:text-center",
    bar: "grid w-full grid-cols-[auto_minmax(0,1fr)] gap-x-3 py-1 text-start @min-[5em]/stepper:flex @min-[5em]/stepper:flex-col @min-[5em]/stepper:gap-2 @min-[5em]/stepper:py-0",
  },
};

/** Whether what `render` draws is a link: an `a`, or a router's link with a place to go to. */
const isLink = (render: unknown): render is ReactElement<object> =>
  isValidElement<object>(render) &&
  (render.type === "a" || "href" in render.props || "to" in render.props);

export type StepperTriggerProps = PartProps<"button">;

/**
 * What people press to go to the step. It is a button, or a link with `render`: then the address says
 * which step is the current one. In a Stepper that is `readOnly` it is a plain box.
 */
export const StepperTrigger = forwardRef<HTMLElement, StepperTriggerProps>(function StepperTrigger(
  { render, onClick, ...props },
  ref,
) {
  const { layout, bars, readOnly, canGoTo, goTo } = useStepper("A StepperTrigger");
  const { value, current, disabled } = useItem("A StepperTrigger");
  // It can be focused, so that people hear what is to come, but not pressed.
  const locked = !readOnly && !disabled && !canGoTo(value);
  const link = isLink(render);
  const off = locked || disabled;
  const tag = readOnly ? "div" : link ? "a" : "button";
  return usePart(
    tag as "button",
    "stepper-trigger",
    cn(
      "relative m-0 min-w-0 max-w-full rounded-md border-0 bg-transparent p-0 text-inherit no-underline [font:inherit]",
      triggerLayout[layout][bars ? "bar" : "circle"],
      !readOnly &&
        "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] focus-visible:ring-offset-background",
      !readOnly &&
        (off
          ? "cursor-(--glowyx-cursor-disabled,not-allowed)"
          : current
            ? "cursor-default"
            : "cursor-(--glowyx-cursor-action,pointer)"),
      !readOnly &&
        !off &&
        !current &&
        "hover:[&_[data-slot=stepper-title-text]]:underline hover:[&_[data-slot=stepper-title-text]]:underline-offset-4",
      disabled &&
        "opacity-50 forced-colors:text-[GrayText] forced-colors:opacity-100 forced-colors:[&_*]:text-[GrayText]",
    ),
    {
      ...props,
      // A link that leads nowhere for now has no address, and a router's link can't do without.
      render: readOnly || (link && off) ? undefined : render,
      onClick: (event: MouseEvent<HTMLButtonElement>) => {
        if (locked || (link && off)) {
          event.preventDefault();
          return;
        }
        onClick?.(event);
        if (!readOnly && !link && !event.defaultPrevented) goTo(value);
      },
    },
    ref,
    readOnly
      ? undefined
      : {
          "aria-current": current ? "step" : undefined,
          "aria-disabled": locked || (link && disabled) ? true : undefined,
          "data-locked": locked ? "" : undefined,
          ...(link ? off && { role: "link", tabIndex: 0 } : { type: "button", disabled }),
        },
  );
});

type Look = "error" | "warning" | "done" | "current" | "upcoming";

const circleLook: Record<Look, string> = {
  error:
    "[--glowyx-stepper-edge:--theme(--color-destructive)] bg-destructive text-destructive-foreground",
  // Yellow has 1.6:1 on white, so in light mode its edge is a darker amber.
  warning:
    "[--glowyx-stepper-edge:color-mix(in_oklab,--theme(--color-warning)_calc(65%_+_35%_*_var(--glow-dark,0)),--theme(--color-warning-foreground))] bg-warning text-warning-foreground",
  done: "[--glowyx-stepper-edge:--theme(--color-primary)] bg-primary text-primary-foreground forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]",
  current:
    "[--glowyx-stepper-edge:--theme(--color-primary)] bg-background text-primary forced-colors:text-[Highlight]",
  upcoming: "[--glowyx-stepper-edge:--theme(--color-input)] bg-background text-muted-foreground",
};
/** The soft ring of light round the current one. */
const halo: Record<Look, string> = {
  error: "shadow-[0_0_0_4px_color-mix(in_oklab,--theme(--color-destructive)_20%,transparent)]",
  warning: "shadow-[0_0_0_4px_color-mix(in_oklab,--theme(--color-warning)_35%,transparent)]",
  done: "shadow-[0_0_0_4px_color-mix(in_oklab,--theme(--color-primary)_20%,transparent)]",
  current: "shadow-[0_0_0_4px_color-mix(in_oklab,--theme(--color-primary)_20%,transparent)]",
  upcoming: "",
};
const circleLayout: Record<Layout, string> = {
  vertical: "size-(--glowyx-stepper-circle) border-(--glowyx-stepper-edge)",
  // The fill keeps clear of the ring round it, or an error would swallow how far one is.
  compact:
    "size-[calc(var(--glowyx-stepper-circle)*1.25)] border-transparent bg-clip-content p-[3px] shadow-none",
  row: "size-[calc(var(--glowyx-stepper-circle)*1.25)] border-transparent bg-clip-content p-[3px] @min-[3.5em]/stepper:bg-clip-border @min-[3.5em]/stepper:p-0 not-[@container_stepper_(width_>=_3.5em)]:shadow-none @min-[3.5em]/stepper:size-(--glowyx-stepper-circle) @min-[3.5em]/stepper:border-(--glowyx-stepper-edge)",
  "row-or-vertical": "size-(--glowyx-stepper-circle) border-(--glowyx-stepper-edge)",
};

const barLook: Record<Look, string> = {
  error: "bg-destructive forced-colors:bg-[Highlight]",
  warning:
    "bg-[color-mix(in_oklab,--theme(--color-warning)_calc(65%_+_35%_*_var(--glow-dark,0)),--theme(--color-warning-foreground))] forced-colors:bg-[Highlight]",
  done: "bg-primary forced-colors:bg-[Highlight]",
  current: "bg-primary forced-colors:bg-[Highlight]",
  upcoming: "bg-transparent",
};
const barLayout: Record<Layout, string> = {
  vertical: "h-full w-1",
  compact: "h-1 w-full",
  row: "h-1 w-full",
  "row-or-vertical": "h-full w-1 @min-[5em]/stepper:h-1 @min-[5em]/stepper:w-full",
};

const lookOf = ({ status, done, current }: Item): Look => {
  if (status === "error" || status === "warning") return status;
  return done ? "done" : current ? "current" : "upcoming";
};

/** The mark of a step that isn't told by its number. */
function markOf({ status, done }: Item): ReactNode {
  if (status === "loading")
    return (
      <LoaderCircleIcon
        data-slot="stepper-spinner"
        className="animate-spin motion-reduce:animate-none"
      />
    );
  if (status === "warning") return <TriangleAlertIcon />;
  if (status === "error") return "!";
  return done ? <CheckIcon strokeWidth={3} /> : null;
}

export type StepperIndicatorProps = PartProps<"span">;

/**
 * The circle with the number, a tick or a mark, or the bar. Children take the place of the number and
 * the tick, but not of a mark. A bar has room for neither.
 */
export const StepperIndicator = forwardRef<HTMLElement, StepperIndicatorProps>(
  function StepperIndicator({ children, ...props }, ref) {
    const { layout, bars, steps } = useStepper("A StepperIndicator");
    const item = useItem("A StepperIndicator");
    const { position, current, status } = item;
    const look = lookOf(item);
    const share = Math.round((position / steps.length) * 100);
    // Only where one step stands for all of them does it say how far that is.
    const alone = current && (layout === "compact" || layout === "row");
    return usePart(
      "span",
      "stepper-indicator",
      bars
        ? cn(
            "relative block shrink-0 overflow-hidden rounded-full bg-foreground/15 [print-color-adjust:exact] forced-colors:border forced-colors:border-[CanvasText]",
            barLayout[layout],
          )
        : cn(
            "relative flex shrink-0 items-center justify-center rounded-full border-2 font-semibold tabular-nums leading-none [print-color-adjust:exact]",
            "transition-[background-color,border-color,color,box-shadow] duration-150 motion-reduce:transition-none [&>svg:not([data-slot=stepper-ring])]:size-[55%]",
            circleLook[look],
            current && halo[look],
            circleLayout[layout],
          ),
      {
        ...props,
        children: bars ? (
          <span
            data-slot="stepper-bar-fill"
            className={cn(
              "block size-full rounded-full",
              barLook[look],
              alone && "w-(--glowyx-stepper-share)",
              alone && layout === "row" && "@min-[3.5em]/stepper:w-full",
            )}
          />
        ) : (
          <>
            {alone && (
              <svg
                aria-hidden="true"
                data-slot="stepper-ring"
                viewBox="0 0 40 40"
                fill="none"
                strokeWidth="3"
                className={cn(
                  "absolute -inset-0.5 -rotate-90",
                  layout === "row" && "@min-[3.5em]/stepper:hidden",
                )}
              >
                <circle
                  data-slot="stepper-ring-track"
                  cx="20"
                  cy="20"
                  r="18.5"
                  className="stroke-foreground/15"
                />
                <circle
                  data-slot="stepper-ring-fill"
                  cx="20"
                  cy="20"
                  r="18.5"
                  pathLength={100}
                  strokeDasharray={`${share} 100`}
                  className="stroke-(--glowyx-stepper-edge) transition-[stroke-dasharray] duration-300 motion-reduce:transition-none forced-colors:stroke-[Highlight]"
                />
              </svg>
            )}
            {(status && markOf(item)) || (children ?? markOf(item) ?? position)}
          </>
        ),
      },
      ref,
      {
        "aria-hidden": true,
        ...(bars && alone && { style: { "--glowyx-stepper-share": `${share}%` } }),
      },
    );
  },
);

const titleLayout: Record<Layout, { here: string; there: string }> = {
  vertical: { here: "", there: "" },
  compact: { here: "", there: "" },
  row: {
    here: "",
    // The names of the other steps are still read out where there is no room to show them.
    there: "@min-[3.5em]/stepper:sr-only @min-[5em]/stepper:not-sr-only",
  },
  "row-or-vertical": { here: "", there: "" },
};
const circleTitle: Record<Layout, string> = {
  vertical: "min-h-(--glowyx-stepper-circle)",
  compact: "",
  row: "",
  "row-or-vertical": "min-h-(--glowyx-stepper-circle) @min-[5em]/stepper:min-h-0",
};
/** "Step 2 of 5" is there for everyone where one step stands for all of them. */
const positionLayout: Record<Layout, string> = {
  vertical: "sr-only",
  compact: "block font-normal text-muted-foreground text-xs",
  row: "block font-normal text-muted-foreground text-xs @min-[3.5em]/stepper:sr-only",
  "row-or-vertical": "sr-only",
};
const extraLayout: Record<Layout, string> = {
  vertical: "",
  compact: "sr-only",
  row: "sr-only @min-[5em]/stepper:not-sr-only @min-[5em]/stepper:block",
  "row-or-vertical": "",
};

/** What makes a screen reader pause between two things that stand apart on the screen. */
const Pause = ({ children }: { children: string }) => (
  <span className="sr-only" data-slot="stepper-pause">
    {children}
  </span>
);

export type StepperTitleProps = PartProps<"span">;

/** The name of the step. Screen readers hear with it which step it is, and how it stands. */
export const StepperTitle = forwardRef<HTMLElement, StepperTitleProps>(function StepperTitle(
  { children, ...props },
  ref,
) {
  const { layout, bars, steps, words } = useStepper("A StepperTitle");
  const item = useItem("A StepperTitle");
  const { position, current, done, status, optional } = item;
  const mark = bars ? markOf(item) : null;
  // An error on a step that was done says more than that it was.
  const state = status ? words[status] : done ? words.completed : undefined;
  return usePart(
    "span",
    "stepper-title",
    cn(
      "flex min-w-0 max-w-full flex-col justify-center font-medium leading-snug [overflow-wrap:anywhere]",
      status === "error"
        ? "text-destructive"
        : done || current
          ? "text-foreground"
          : "text-muted-foreground",
      !bars && circleTitle[layout],
      titleLayout[layout][current ? "here" : "there"],
    ),
    {
      ...props,
      children: (
        <>
          <span data-slot="stepper-position" className={positionLayout[layout]}>
            {words.position(position, steps.length)}
            <Pause>,</Pause>
          </span>{" "}
          <span data-slot="stepper-title-text">
            {mark && (
              <span
                aria-hidden="true"
                data-slot="stepper-mark"
                className={cn(
                  "me-1.5 inline-flex font-bold align-[-0.125em] [&>svg]:size-[1em]",
                  status !== "error" && status !== "warning" && "text-primary",
                )}
              >
                {mark}
              </span>
            )}
            {children}
            {(state || optional) && <Pause>,</Pause>}
          </span>{" "}
          {state && (
            <span data-slot="stepper-state" className="sr-only">
              {state}
              {optional && ","}
            </span>
          )}{" "}
          {optional && (
            <span
              data-slot="stepper-optional"
              className={cn("font-normal text-muted-foreground text-xs", extraLayout[layout])}
            >
              {words.optional}
            </span>
          )}
        </>
      ),
    },
    ref,
  );
});

export type StepperDescriptionProps = PartProps<"span">;

const descriptionLayout: Record<Layout, { circle: string; bar: string }> = {
  vertical: { circle: "col-start-2", bar: "col-start-2" },
  compact: { circle: "hidden", bar: "hidden" },
  row: {
    circle: "hidden @min-[5em]/stepper:block",
    bar: "hidden @min-[5em]/stepper:block",
  },
  "row-or-vertical": { circle: "col-start-2", bar: "col-start-2" },
};

/** A few words more, under the name. They give way first where there is little room. */
export const StepperDescription = forwardRef<HTMLElement, StepperDescriptionProps>(
  function StepperDescription({ children, ...props }, ref) {
    const { layout, bars } = useStepper("A StepperDescription");
    useItem("A StepperDescription");
    return usePart(
      "span",
      "stepper-description",
      cn(
        "min-w-0 max-w-full text-muted-foreground leading-snug [overflow-wrap:anywhere]",
        // Under the name, not under the gap that stands between the circle and the name.
        "in-data-[size=lg]:text-sm in-data-[size=md]:text-[0.8125rem]",
        descriptionLayout[layout][bars ? "bar" : "circle"],
      ),
      {
        ...props,
        children: (
          <>
            <Pause>.</Pause> {children}
          </>
        ),
      },
      ref,
    );
  },
);

export interface StepperContentOwnProps {
  /** The step it belongs to. Inside a StepperItem it is that item's. */
  value?: string | undefined;
  /** Keeps it in the page, hidden, while people are at another step. Default `false`. */
  keepMounted?: boolean | undefined;
}
export type StepperContentProps = StepperContentOwnProps & PartProps<"div">;

/**
 * What a step asks for. Below the list of a horizontal Stepper, or inside the item of a vertical one,
 * where it stands between the lines.
 */
export const StepperContent = forwardRef<HTMLElement, StepperContentProps>(function StepperContent(
  { value: valueProp, keepMounted = false, ...props },
  ref,
) {
  const { value: at, bars, setHoldsContent } = useStepper("A StepperContent");
  const item = useContext(ItemContext);
  const value = valueProp ?? item?.value;
  if (value === undefined) {
    throw new Error("A StepperContent outside a <StepperItem> needs the `value` of its step.");
  }
  const inside = item !== null;
  useEffect(() => {
    if (inside) setHoldsContent(true);
  }, [inside, setHoldsContent]);

  const current = value === at;
  const part = usePart(
    "div",
    "stepper-content",
    inside
      ? bars
        ? "ps-4 pt-1 pb-3"
        : "ps-[calc(var(--glowyx-stepper-circle)+0.75rem)] pt-3"
      : "pt-6",
    props,
    ref,
    { hidden: !current, "data-current": current ? "" : undefined },
  );
  return current || keepMounted ? part : null;
});
