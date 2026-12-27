import { cn } from "cn";
import { CheckIcon, XIcon } from "lucide-react";
import { type CSSProperties, type ForwardedRef, forwardRef, type ReactNode } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { ScrollBox } from "./scroll-box.js";

type State = "done" | "current" | "upcoming" | "error";
type Line = "solid" | "dashed" | "none";

export interface TimelineLabels {
  done: string;
  current: string;
  upcoming: string;
  error: string;
}

const englishLabels: TimelineLabels = {
  done: "Done",
  current: "Current",
  upcoming: "To come",
  error: "Failed",
};

/*
 * No "use client": a server draws all of it but the box that scrolls. So there is no context either. A
 * part finds out how the list looks by selectors that go up one step at a time, as `[data-align]>*>&`
 * does: another timeline inside an entry has looks of its own.
 *
 * --glowyx-timeline-marker is the size of every marker in the list. The rest is worked out from it:
 * --glowyx-timeline-drop is how far a marker smaller than a line of text hangs below the line's top.
 */
const rootClasses = cn(
  "min-w-0 list-none text-foreground",
  "[--glowyx-timeline-drop:max(0px,(1lh-var(--glowyx-timeline-marker))/2)]",
);

const sizes = {
  sm: "text-[0.8125rem]/5",
  md: "text-sm/5",
  lg: "text-base/6",
};

const markerSizes = {
  small: {
    sm: "[--glowyx-timeline-marker:var(--glowyx-timeline-mark-size,0.625rem)]",
    md: "[--glowyx-timeline-marker:var(--glowyx-timeline-mark-size,0.75rem)]",
    lg: "[--glowyx-timeline-marker:var(--glowyx-timeline-mark-size,0.875rem)]",
  },
  icon: {
    sm: "[--glowyx-timeline-marker:var(--glowyx-timeline-mark-size,1.5rem)]",
    md: "[--glowyx-timeline-marker:var(--glowyx-timeline-mark-size,1.75rem)]",
    lg: "[--glowyx-timeline-marker:var(--glowyx-timeline-mark-size,2.25rem)]",
  },
};

const columns = {
  sm: "auto-cols-[minmax(8rem,1fr)]",
  md: "auto-cols-[minmax(10rem,1fr)]",
  lg: "auto-cols-[minmax(12rem,1fr)]",
};

const lines: Record<Line, string> = {
  solid: "[--glowyx-timeline-line:solid]",
  dashed: "[--glowyx-timeline-line:dashed]",
  none: "[--glowyx-timeline-line:none]",
};

export interface TimelineEntry {
  /** Names the entry among the others. */
  id: string;
  title: ReactNode;
  /** As people read it: `"24 December, 14:00"`. */
  time?: ReactNode | undefined;
  /** The same time for machines: `"2026-12-24T14:00"`. */
  dateTime?: string | undefined;
  description?: ReactNode | undefined;
  state?: State | undefined;
  /** Stands in the marker: an icon, a number or an Avatar. */
  icon?: ReactNode | undefined;
  /** Changes the line after it. */
  connector?: Line | undefined;
}

export interface TimelineOwnProps {
  /** The entries as data, in the order they should stand in. Or put `TimelineItem`s in it. */
  items?: readonly TimelineEntry[] | undefined;
  /** Side by side, it scrolls when there is no room for all. Default `"vertical"`. */
  orientation?: "vertical" | "horizontal" | undefined;
  /**
   * Where the line stands in a vertical one: at the start, at the end, or in the middle with the entries
   * on either side in turn, for which it needs 40rem of room. Default `"start"`.
   */
  align?: "start" | "end" | "alternate" | undefined;
  /** The size of the text and of the markers. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /**
   * A filled dot, a ring, or a disk with room for an icon. Default `"dot"`, and `"icon"` when one of the
   * `items` has an icon.
   */
  marker?: "dot" | "ring" | "icon" | undefined;
  /** The line between the markers. Default `"solid"`. */
  line?: Line | undefined;
  /** What it shows, such as `"Your order"`. Read to screen readers. A horizontal one is a `"Timeline"` without it. */
  label?: string | undefined;
  /** The words for the states of the `items`, read before their titles. */
  labels?: Partial<TimelineLabels> | undefined;
}

export type TimelineProps = TimelineOwnProps &
  Omit<PartProps<"ol">, keyof TimelineOwnProps | "aria-label">;

const isThere = (node: ReactNode) => node != null && typeof node !== "boolean" && node !== "";

/**
 * Events in order along a line. It is an `ol` with an `li` for each. `className` and `style` go on the
 * outside, which is the box that scrolls when it is horizontal; the other props go on the list.
 */
export const Timeline = forwardRef<HTMLOListElement, TimelineProps>(function Timeline(
  {
    items,
    orientation = "vertical",
    align = "start",
    size = "md",
    marker = items?.some(({ icon }) => isThere(icon)) ? "icon" : "dot",
    line = "solid",
    label,
    labels,
    className,
    style,
    children,
    ...props
  },
  ref,
) {
  const horizontal = orientation === "horizontal";
  const outside: { className?: string | undefined; style?: CSSProperties | undefined } = {
    className,
    style,
  };
  const list = usePart(
    "ol",
    "timeline",
    cn(
      rootClasses,
      sizes[size],
      markerSizes[marker === "icon" ? "icon" : "small"][size],
      lines[line],
      horizontal
        ? ["grid min-w-max grid-flow-col", columns[size]]
        : ["flex flex-col", align === "alternate" && "@container/timeline w-full"],
      !horizontal && className,
    ),
    {
      ...props,
      ...(!horizontal && { style: outside.style }),
      children: items
        ? items.map(({ id, title, time, dateTime, description, state, icon, connector }) => (
            <TimelineItem
              key={id}
              state={state}
              connector={connector}
              stateLabel={state && labels?.[state]}
            >
              <TimelineMarker>{icon}</TimelineMarker>
              <TimelineContent>
                <TimelineTitle>{title}</TimelineTitle>
                {isThere(time) && <TimelineTime dateTime={dateTime}>{time}</TimelineTime>}
                {isThere(description) && <TimelineDescription>{description}</TimelineDescription>}
              </TimelineContent>
            </TimelineItem>
          ))
        : children,
    },
    ref as ForwardedRef<HTMLElement>,
    {
      // Safari takes a list without the browser's own numbers for no list.
      role: "list",
      "aria-label": label,
      "data-orientation": orientation,
      "data-align": horizontal ? undefined : align,
      "data-size": size,
      "data-marker": marker,
    },
  );
  if (!horizontal) return list;
  return (
    <ScrollBox
      label={label ?? "Timeline"}
      reveal="[aria-current=step]"
      data-slot="timeline-box"
      // Room for the glow of the current marker, which the box would cut off.
      className={cn("snap-x snap-proximity scroll-px-1 p-1 pb-3", outside.className)}
      style={outside.style}
    >
      {list}
    </ScrollBox>
  );
});

export interface TimelineItemOwnProps {
  /** How far it is. An event without one is grey. */
  state?: State | undefined;
  /** What the state says to screen readers, before the title. Default `"Done"`, `"Current"`, `"To come"` or `"Failed"`. */
  stateLabel?: string | undefined;
  /** Changes the line after it. Default: the timeline's. */
  connector?: Line | undefined;
}

export type TimelineItemProps = TimelineItemOwnProps & PartProps<"li">;

const itemClasses = {
  base: "relative grid min-w-0 data-[state=upcoming]:text-muted-foreground",
  line: cn(
    "after:pointer-events-none after:absolute after:border-border last:after:hidden data-[state=done]:after:border-(color:--glowyx-timeline-done-fill,--theme(--color-primary))",
    "after:[border-style:var(--glowyx-timeline-line)] after:[print-color-adjust:exact]",
  ),
  vertical: cn(
    "[[data-orientation=vertical]>&]:gap-x-3 [[data-orientation=vertical]>&]:not-last:pb-(--glowyx-timeline-gap,--spacing(6))",
    // From this marker to the next one, which hangs as low as this one does.
    // Only the widths: Tailwind's border-s-2 would set the style of the line too.
    "[[data-orientation=vertical]>&]:after:[border-block-width:0] [[data-orientation=vertical]>&]:after:[border-inline-width:2px_0]",
    "[[data-orientation=vertical]>&]:after:top-[calc(var(--glowyx-timeline-drop)+var(--glowyx-timeline-marker)+0.25rem)]",
    "[[data-orientation=vertical]>&]:after:bottom-[calc(0.25rem-var(--glowyx-timeline-drop))]",
  ),
  // An alternating one has its line at the start too, until there is room on both sides.
  start: cn(
    "[:is([data-align=start],[data-align=alternate])>&]:grid-cols-[var(--glowyx-timeline-marker)_minmax(0,1fr)]",
    "[:is([data-align=start],[data-align=alternate])>&]:after:start-[calc(var(--glowyx-timeline-marker)/2-1px)]",
  ),
  end: cn(
    "[[data-align=end]>&]:grid-cols-[minmax(0,1fr)_var(--glowyx-timeline-marker)]",
    "[[data-align=end]>&]:after:end-[calc(var(--glowyx-timeline-marker)/2-1px)]",
  ),
  alternate: cn(
    "@min-[40rem]/timeline:[[data-align=alternate]>&]:grid-cols-[minmax(0,1fr)_var(--glowyx-timeline-marker)_minmax(0,1fr)]",
    "@min-[40rem]/timeline:[[data-align=alternate]>&]:gap-x-5",
    "@min-[40rem]/timeline:[[data-align=alternate]>&]:after:start-[calc(50%-1px)]",
  ),
  horizontal: cn(
    "[[data-orientation=horizontal]>&]:snap-start [[data-orientation=horizontal]>&]:grid-rows-[auto_1fr] [[data-orientation=horizontal]>&]:gap-y-2.5 [[data-orientation=horizontal]>&]:not-last:pe-(--glowyx-timeline-gap,--spacing(6))",
    "[[data-orientation=horizontal]>&]:after:[border-block-width:2px_0] [[data-orientation=horizontal]>&]:after:[border-inline-width:0]",
    "[[data-orientation=horizontal]>&]:after:top-[calc(var(--glowyx-timeline-marker)/2-1px)]",
    "[[data-orientation=horizontal]>&]:after:start-[calc(var(--glowyx-timeline-marker)+0.25rem)] [[data-orientation=horizontal]>&]:after:end-1",
  ),
};

/** One event: a `TimelineMarker` and a `TimelineContent`. */
export const TimelineItem = forwardRef<HTMLLIElement, TimelineItemProps>(function TimelineItem(
  { state, stateLabel, connector, children, ...props },
  ref,
) {
  const words = state && (stateLabel ?? englishLabels[state]);
  return usePart(
    "li",
    "timeline-item",
    cn(Object.values(itemClasses), connector && lines[connector]),
    {
      ...props,
      children: (
        <>
          {words && (
            <span data-slot="timeline-state" className="sr-only">
              {words}
            </span>
          )}
          {children}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    { "data-state": state, "aria-current": state === "current" ? "step" : undefined },
  );
});

export type TimelineMarkerProps = PartProps<"span">;

/** --…-edge is the marker's line, --…-fill what is in it and --…-ink the colour of an icon. */
const markerClasses = {
  base: cn(
    // Without a line height of its own: --…-drop counts in the lines of the text beside it.
    "relative flex size-(--glowyx-timeline-marker) shrink-0 items-center justify-center rounded-full border-2 border-(--glowyx-timeline-edge) bg-(--glowyx-timeline-fill) font-semibold text-(--glowyx-timeline-ink) text-[0.857em] tabular-nums [print-color-adjust:exact]",
    "[&_svg:not([class*='size-'])]:size-[55%]",
    // A person fills the marker, whatever size the Avatar has by itself.
    "has-[>[data-slot=avatar]]:border-0 [&>[data-slot=avatar]]:size-full [&>[data-slot=avatar]]:text-[0.75em]",
  ),
  states: cn(
    "[--glowyx-timeline-edge:var(--input)] [--glowyx-timeline-fill:var(--input)] [--glowyx-timeline-ink:var(--muted-foreground)]",
    "[[data-state=done]>&]:[--glowyx-timeline-edge:var(--glowyx-timeline-done-fill,var(--primary))] [[data-state=done]>&]:[--glowyx-timeline-fill:var(--glowyx-timeline-done-fill,var(--primary))] [[data-state=done]>&]:[--glowyx-timeline-ink:var(--primary-foreground)]",
    "[[data-state=current]>&]:[--glowyx-timeline-edge:var(--glowyx-timeline-done-fill,var(--primary))] [[data-state=current]>&]:[--glowyx-timeline-fill:transparent] [[data-state=current]>&]:[--glowyx-timeline-ink:var(--primary)]",
    "[[data-state=current]>&]:shadow-[0_0_0_0.1875rem_color-mix(in_oklab,var(--primary)_22%,transparent),0_0_1rem_color-mix(in_oklab,var(--primary)_calc(var(--glow-dark,0)*45%),transparent)]",
    "[[data-state=upcoming]>&]:[--glowyx-timeline-fill:transparent]",
    "[[data-state=error]>&]:[--glowyx-timeline-edge:var(--destructive)] [[data-state=error]>&]:[--glowyx-timeline-fill:var(--destructive)] [[data-state=error]>&]:[--glowyx-timeline-ink:var(--destructive-foreground)]",
    // Forced colours paint over every fill, and what is done must not look like what is to come.
    "forced-colors:[[data-state=done]>&]:bg-[CanvasText] forced-colors:[[data-state=done]>&]:text-[Canvas] forced-colors:[[data-state=done]>&]:forced-color-adjust-none",
    "forced-colors:[[data-state=current]>&]:border-[Highlight]",
  ),
  ring: cn(
    "[[data-marker=ring]>:not([data-state])>&]:[--glowyx-timeline-fill:transparent]",
    // Filled, it is a dot in a ring.
    "[[data-marker=ring]>[data-state=done]>&]:bg-clip-content [[data-marker=ring]>[data-state=done]>&]:p-0.5",
  ),
  icon: "[[data-marker=icon]>:not([data-state])>&]:[--glowyx-timeline-edge:var(--border)] [[data-marker=icon]>:not([data-state])>&]:[--glowyx-timeline-fill:var(--muted)]",
  place: cn(
    "[[data-orientation=vertical]>*>&]:mt-(--glowyx-timeline-drop) row-start-1",
    "[[data-align=end]>*>&]:col-start-2",
    "@min-[40rem]/timeline:[[data-align=alternate]>*>&]:col-start-2",
  ),
};

/**
 * The mark on the line. It draws itself by the item's state, or takes an icon, a number or an `Avatar`,
 * for which the timeline has `marker="icon"`.
 */
export const TimelineMarker = forwardRef<HTMLSpanElement, TimelineMarkerProps>(
  function TimelineMarker({ children, ...props }, ref) {
    return usePart(
      "span",
      "timeline-marker",
      cn(Object.values(markerClasses)),
      {
        ...props,
        children: isThere(children) ? (
          children
        ) : (
          <>
            <CheckIcon
              data-slot="timeline-check"
              aria-hidden="true"
              strokeWidth={3}
              className="hidden [[data-marker=icon]>[data-state=done]>*>&]:block"
            />
            <XIcon
              data-slot="timeline-cross"
              aria-hidden="true"
              strokeWidth={4}
              className="hidden size-[80%]! [[data-marker=icon]>*>*>&]:size-[55%]! [[data-state=error]>*>&]:block"
            />
            <span
              data-slot="timeline-dot"
              className="hidden size-2 rounded-full border-4 border-current [[data-marker=icon]>:not([data-state=done],[data-state=error])>*>&]:block"
            />
          </>
        ),
      },
      ref as ForwardedRef<HTMLElement>,
    );
  },
);

export type TimelineContentProps = PartProps<"div">;

/** What stands beside the marker. Everything else, such as a Collapsible or buttons, goes in it too. */
export const TimelineContent = forwardRef<HTMLDivElement, TimelineContentProps>(
  function TimelineContent(props, ref) {
    return usePart(
      "div",
      "timeline-content",
      cn(
        "wrap-anywhere flex min-w-0 flex-col items-start gap-0.5",
        // The first line stands in the middle of a marker that is higher than it.
        "[[data-orientation=vertical]>*>&]:pt-[max(0px,(var(--glowyx-timeline-marker)-1lh)/2)]",
        "[[data-align=end]>*>&]:col-start-1 [[data-align=end]>*>&]:row-start-1 [[data-align=end]>*>&]:items-end [[data-align=end]>*>&]:text-end",
        "@min-[40rem]/timeline:[[data-align=alternate]>*>&]:row-start-1",
        "@min-[40rem]/timeline:[[data-align=alternate]>:nth-child(odd)>&]:col-start-3",
        "@min-[40rem]/timeline:[[data-align=alternate]>:nth-child(even)>&]:col-start-1 @min-[40rem]/timeline:[[data-align=alternate]>:nth-child(even)>&]:items-end @min-[40rem]/timeline:[[data-align=alternate]>:nth-child(even)>&]:text-end",
      ),
      props,
      ref as ForwardedRef<HTMLElement>,
    );
  },
);

export type TimelineTitleProps = PartProps<"div">;

/** A `div` by default; pass `render={<h3 />}` (or any level) where the events are sections of the page. */
export const TimelineTitle = forwardRef<HTMLDivElement, TimelineTitleProps>(
  function TimelineTitle(props, ref) {
    return usePart(
      "div",
      "timeline-title",
      "min-w-0 max-w-full font-medium",
      props,
      ref as ForwardedRef<HTMLElement>,
    );
  },
);

export type TimelineTimeProps = PartProps<"time">;

/** When it was, as you write it. `dateTime` has the same time for machines. */
export const TimelineTime = forwardRef<HTMLElement, TimelineTimeProps>(
  function TimelineTime(props, ref) {
    return usePart(
      // A time element without dateTime has to hold a date that machines can read.
      (props.dateTime ? "time" : "span") as "time",
      "timeline-time",
      "text-[0.857em] text-muted-foreground tabular-nums",
      props,
      ref,
    );
  },
);

export type TimelineDescriptionProps = PartProps<"div">;

export const TimelineDescription = forwardRef<HTMLDivElement, TimelineDescriptionProps>(
  function TimelineDescription(props, ref) {
    return usePart(
      "div",
      "timeline-description",
      "min-w-0 max-w-full text-muted-foreground",
      props,
      ref as ForwardedRef<HTMLElement>,
    );
  },
);
