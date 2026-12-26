"use client";

import { cn } from "cn";
import {
  type CSSProperties,
  type FocusEvent,
  forwardRef,
  type KeyboardEvent,
  type ReactNode,
  useState,
} from "react";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";

/** What it says to a screen reader. `at` counts from 1. */
export interface PageDotsLabels {
  /** A button. Default: "Go to 3 of 6", and "Page 3" for one that shows a panel. */
  item: (at: number, count: number) => string;
  /** All of it, when nothing can be pressed. Default: "3 of 6". */
  position: (at: number, count: number) => string;
}

/** What useAutoAdvance gives as its `progress`: the time that a page has, as an animation. */
export interface PageDotsTimer {
  key: number;
  style: { animationDuration: string; animationPlayState: "running" | "paused" };
}

export interface PageDotsOwnProps {
  /** How many pages there are. With one or none, nothing is drawn. */
  count: number;
  /** The current page, counted from 0, when you hold it yourself. */
  value?: number | undefined;
  /** The page it begins with. Default 0. */
  defaultValue?: number | undefined;
  /** Called with the page that somebody chose, counted from 0. */
  onValueChange?: ((value: number) => void) | undefined;
  /**
   * "dots" are round, "pill" stretches the current one, "line" shares the width among thin segments,
   * and "numbers" says "3 / 6", which nobody can press. Default "dots".
   */
  variant?: "dots" | "pill" | "line" | "numbers" | undefined;
  /** How large the dots are. A finger always has 24px to hit. Default "md". */
  size?: "sm" | "md" | undefined;
  /** Default "horizontal". Numbers always stand in a row. */
  orientation?: "horizontal" | "vertical" | undefined;
  /** "on-image" is white with a dark edge, for any picture. Default "default". */
  tone?: "default" | "on-image" | undefined;
  /** How many are shown at once. With more pages the row moves along, and its outer dots are smaller. Default 7. */
  max?: number | undefined;
  /**
   * The id of the element that each one shows, when all of them are in the page. They are tabs then,
   * with arrow keys.
   */
  panelId?: ((index: number) => string) | undefined;
  /** Whether they are buttons. Default: true with `onValueChange`. */
  interactive?: boolean | undefined;
  /**
   * Fills the current one, for pages that move on by themselves: how far, from 0 to 1, or the
   * `progress` of useAutoAdvance.
   */
  progress?: number | PageDotsTimer | undefined;
  /** What the group of buttons is called. Default "Pages". */
  label?: string | undefined;
  /** The other words it says, for another language. */
  labels?: Partial<PageDotsLabels> | undefined;
}
export type PageDotsProps = PageDotsOwnProps &
  Omit<PartProps<"div">, keyof PageDotsOwnProps | "children">;

const styles =
  "@keyframes glowyx-page-dots-across{from{width:0}to{width:100%}}" +
  "@keyframes glowyx-page-dots-down{from{height:0}to{height:100%}}";

const between = (value: number, least: number, most: number) =>
  Math.min(most, Math.max(least, value || 0));

/*
 * How it works. Each place has the same share of the box. The track holds all of them and is moved
 * back by those that came before the window, and the mark of the current one lies in the track, moved
 * on by as many places as its number. So it glides, and nothing is laid out anew.
 */
const boxes = {
  horizontal: {
    dots: "w-[calc(var(--glowyx-page-dots-shown)*1.5rem+0.5rem)]",
    line: "w-full min-w-[calc(var(--glowyx-page-dots-shown)*1.5rem+0.5rem)]",
  },
  vertical: {
    dots: "h-[calc(var(--glowyx-page-dots-shown)*1.5rem+0.5rem)] w-8",
    line: "h-full min-h-[calc(var(--glowyx-page-dots-shown)*1.5rem+0.5rem)] w-8",
  },
};
const tracks = {
  horizontal:
    "h-6 w-full [translate:var(--glowyx-page-dots-shift)] rtl:[translate:calc(-1*var(--glowyx-page-dots-shift))]",
  vertical: "h-full w-6 flex-col [translate:0_var(--glowyx-page-dots-shift)]",
};
const share = "shrink-0 basis-[calc(100%/var(--glowyx-page-dots-shown))]";
const marks = {
  horizontal:
    "h-full w-[calc(100%/var(--glowyx-page-dots-shown))] [translate:var(--glowyx-page-dots-at)] rtl:[translate:calc(-1*var(--glowyx-page-dots-at))]",
  vertical:
    "h-[calc(100%/var(--glowyx-page-dots-shown))] w-full [translate:0_var(--glowyx-page-dots-at)]",
};
const glide = "transition-[translate] duration-200 ease-out motion-reduce:transition-none";

/** A place's own shape. */
const shapes = {
  dots: { sm: "size-1.5", md: "size-2" },
  horizontal: { sm: "h-0.5 w-[calc(100%-0.25rem)]", md: "h-1 w-[calc(100%-0.25rem)]" },
  vertical: { sm: "h-[calc(100%-0.25rem)] w-0.5", md: "h-[calc(100%-0.25rem)] w-1" },
};
/** The current one, which is always larger: colour alone doesn't tell it. */
const currentShapes = {
  dots: {
    horizontal: { sm: "size-2.5", md: "size-3" },
    vertical: { sm: "size-2.5", md: "size-3" },
  },
  pill: {
    horizontal: { sm: "h-1.5 w-4", md: "h-2 w-5" },
    vertical: { sm: "h-4 w-1.5", md: "h-5 w-2" },
  },
  line: {
    horizontal: { sm: "h-1 w-[calc(100%-0.25rem)]", md: "h-1.5 w-[calc(100%-0.25rem)]" },
    vertical: { sm: "h-[calc(100%-0.25rem)] w-1", md: "h-[calc(100%-0.25rem)] w-1.5" },
  },
};
/** How large a place is, by how many follow it in the window: 0 is outside of it. */
const scales = ["scale-0", "scale-50", "scale-75", ""];

const tones = {
  default: {
    idle: "bg-[color-mix(in_oklab,var(--muted-foreground)_75%,var(--background))]",
    fill: "bg-(--glowyx-page-dots-fill,--theme(--color-primary))",
    ring: "focus-visible:ring-ring",
  },
  "on-image": {
    idle: "bg-white/70 shadow-[0_0_0_1px_rgb(0_0_0/0.5)]",
    fill: "bg-white",
    ring: "focus-visible:ring-white focus-visible:inset-shadow-[0_0_0_2px_rgb(0_0_0/0.6)]",
  },
};

/** Small dots that say which of a few slides or steps one is on, and lead to the others. */
export const PageDots = forwardRef<HTMLElement, PageDotsProps>(function PageDots(
  {
    count: givenCount,
    value: ownValue,
    defaultValue = 0,
    onValueChange,
    variant = "dots",
    size = "md",
    orientation: way = "horizontal",
    tone = "default",
    max = 7,
    panelId,
    interactive = onValueChange !== undefined,
    progress,
    label = "Pages",
    labels,
    ...props
  },
  ref,
) {
  const [value, setValue] = useControllableState({
    value: ownValue,
    defaultValue,
    onValueChange,
  });
  /** The one that the keyboard is on, which the window goes to. */
  const [near, setNear] = useState<number | null>(null);
  const count = Math.floor(between(givenCount, 0, Number.MAX_SAFE_INTEGER));
  const current = Math.round(between(value, 0, count - 1));
  const isNumbers = variant === "numbers";
  const timer = typeof progress === "object" ? progress : undefined;
  const fraction = typeof progress === "number" ? progress : 1;
  const pressable = interactive && !isNumbers;
  const asTabs = pressable && panelId !== undefined;
  const orientation = isNumbers ? "horizontal" : way;

  /** Tabs are one stop, always the current one, so the arrow keys show a page and go to its tab. */
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const { key, currentTarget: root } = event;
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const tabs = [...root.querySelectorAll<HTMLElement>("[role=tab]")];
    const from = tabs.indexOf(event.target as HTMLElement);
    const forward = orientation === "vertical" ? "ArrowDown" : "ArrowRight";
    const back = orientation === "vertical" ? "ArrowUp" : "ArrowLeft";
    const turned = orientation === "horizontal" && getComputedStyle(root).direction === "rtl";
    const steps: Record<string, number> = {
      [turned ? back : forward]: from + 1,
      [turned ? forward : back]: from - 1,
      Home: 0,
      End: count - 1,
    };
    const to = steps[key];
    if (from < 0 || to === undefined) return;
    event.preventDefault();
    tabs[to]?.focus();
    if (tabs[to]) setValue(to);
  };

  const shown = Math.min(count, Math.max(3, Math.floor(max) || 0));
  const start = between((near ?? current) - Math.floor(shown / 2), 0, count - shown);
  /** 3 is the full size. It is smaller towards an end that has more behind it. */
  const sizeOf = (index: number) => {
    const before = start === 0 ? 3 : index - start + 1;
    const after = start + shown === count ? 3 : start + shown - index;
    return between(Math.min(before, after), 0, 3);
  };

  const itemLabel =
    labels?.item ??
    (asTabs ? (at: number) => `Page ${at}` : (at: number, of: number) => `Go to ${at} of ${of}`);
  const position = labels?.position ?? ((at: number, of: number) => `${at} of ${of}`);
  const { idle, fill, ring } = tones[tone];
  const shape = variant === "line" ? shapes[orientation][size] : shapes.dots[size];

  const place = (index: number) => {
    const scale = sizeOf(index);
    const dot = (
      <span
        key={index}
        data-slot="page-dots-dot"
        data-size={scale}
        className={cn(
          "block rounded-full transition-[scale] duration-200 motion-reduce:transition-none forced-colors:bg-[CanvasText]",
          shape,
          idle,
          scales[scale],
        )}
      />
    );
    const classes = cn("flex items-center justify-center", share);
    if (!pressable) {
      return (
        <span key={index} data-slot="page-dots-item" className={classes}>
          {dot}
        </span>
      );
    }
    const isCurrent = index === current;
    return (
      <button
        key={index}
        type="button"
        data-slot="page-dots-item"
        aria-label={itemLabel(index + 1, count)}
        {...(asTabs
          ? {
              role: "tab",
              tabIndex: isCurrent ? 0 : -1,
              "aria-selected": isCurrent,
              "aria-controls": panelId(index),
            }
          : isCurrent && { "aria-current": "true", "aria-disabled": true })}
        onClick={() => setValue(index)}
        // A press leaves the focus behind as well. The window mustn't move away under the pointer.
        onFocus={(event: FocusEvent<HTMLElement>) =>
          setNear(event.currentTarget.matches(":focus-visible") ? index : null)
        }
        onBlur={() => setNear(null)}
        className={cn(
          classes,
          "cursor-(--glowyx-cursor-action,pointer) rounded-full border-0 bg-transparent p-0 aria-disabled:cursor-default aria-selected:cursor-default focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px)",
          variant === "line" && "rounded-sm",
          ring,
        )}
      >
        {dot}
      </button>
    );
  };

  let children: ReactNode;
  if (isNumbers) {
    children = (
      <span data-slot="page-dots-numbers">
        {current + 1} / {count}
      </span>
    );
  } else {
    children = (
      <div
        data-slot="page-dots-track"
        style={{ "--glowyx-page-dots-shift": `${(-100 * start) / shown || 0}%` } as CSSProperties}
        className={cn("relative flex", tracks[orientation], glide)}
      >
        {Array.from({ length: count }, (_, index) => place(index))}
        <span
          aria-hidden="true"
          data-slot="page-dots-mark"
          style={
            {
              "--glowyx-page-dots-at": `${100 * current}%`,
              "--glowyx-page-dots-progress": timer ? "100%" : `${100 * between(fraction, 0, 1)}%`,
            } as CSSProperties
          }
          className={cn(
            "pointer-events-none absolute start-0 top-0 flex items-center justify-center",
            marks[orientation],
            glide,
          )}
        >
          <span
            data-slot="page-dots-current"
            className={cn(
              "flex overflow-clip rounded-full",
              orientation === "vertical" && "flex-col",
              currentShapes[variant][orientation][size],
              // Solid, or the dot below would be seen through it.
              tone === "on-image" ? "bg-[oklch(0.7_0_0)] shadow-[0_0_0_1px_rgb(0_0_0/0.5)]" : idle,
              "forced-colors:border forced-colors:border-[Highlight] forced-colors:bg-[Canvas]",
            )}
          >
            <span
              key={timer?.key}
              data-slot="page-dots-fill"
              style={timer?.style}
              className={cn(
                "block forced-colors:bg-[Highlight]",
                orientation === "vertical"
                  ? "h-(--glowyx-page-dots-progress) w-full"
                  : "h-full w-(--glowyx-page-dots-progress)",
                timer &&
                  (orientation === "vertical"
                    ? "animate-[glowyx-page-dots-down_linear_both] motion-reduce:animate-none"
                    : "animate-[glowyx-page-dots-across_linear_both] motion-reduce:animate-none"),
                fill,
              )}
            />
          </span>
        </span>
        {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
        {timer && <style {...{ href: "glowyx-page-dots", precedence: "default" }}>{styles}</style>}
      </div>
    );
  }

  const root = usePart(
    "div",
    "page-dots",
    cn(
      "box-border",
      isNumbers
        ? [
            "w-fit whitespace-nowrap font-medium tabular-nums",
            size === "sm" ? "text-xs" : "text-sm",
            tone === "on-image"
              ? "rounded-full bg-black/65 px-2.5 py-1 text-white forced-colors:border"
              : "text-muted-foreground",
          ]
        : [
            // The padding is room for the ring of what has the focus, which would be cut off.
            "p-1",
            boxes[orientation][variant === "line" ? "line" : "dots"],
            count > shown && "overflow-clip",
          ],
    ),
    { ...props, children },
    ref,
    {
      "data-variant": variant,
      "data-size": size,
      "data-orientation": orientation,
      "data-tone": tone,
      style: { "--glowyx-page-dots-shown": shown } as CSSProperties,
      ...(asTabs && { onKeyDown }),
      ...(pressable
        ? {
            role: asTabs ? "tablist" : "group",
            "aria-label": label,
            "aria-orientation": asTabs && orientation === "vertical" ? orientation : undefined,
          }
        : { role: "img", "aria-label": position(current + 1, count) }),
    },
  );
  return count > 1 ? root : null;
});
