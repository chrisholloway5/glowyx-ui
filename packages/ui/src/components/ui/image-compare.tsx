"use client";

import { cn } from "cn";
import { ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon, ChevronUpIcon } from "lucide-react";
import {
  createContext,
  type FocusEvent,
  type ForwardedRef,
  forwardRef,
  type KeyboardEvent,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import {
  type PointerDragEnd,
  type PointerDragPoint,
  usePointerDrag,
} from "../../hooks/use-pointer-drag.js";

type Mode = "slide" | "fade" | "side-by-side";
type Orientation = "horizontal" | "vertical";

export interface ImageCompareOwnProps {
  /** How much of the first picture shows, from 0 to 100. */
  value?: number | undefined;
  /** Default `50`. */
  defaultValue?: number | undefined;
  /** Called with a multiple of `step` while the line moves. */
  onValueChange?: ((value: number) => void) | undefined;
  /** Called once a drag, a press or a key has let go. */
  onValueCommitted?: ((value: number) => void) | undefined;
  /** Which way the line is dragged. Default `"horizontal"`. */
  orientation?: Orientation | undefined;
  /**
   * `"slide"`: a line to drag between the two. `"fade"`: one turns into the other. `"side-by-side"`:
   * both whole, beside each other, or below each other where there is no room. Default `"slide"`.
   */
  mode?: Mode | undefined;
  /** What stands on the first side. Default `"Before"`. */
  beforeLabel?: string | undefined;
  /** What stands on the second side. Default `"After"`. */
  afterLabel?: string | undefined;
  /** Default `true`. */
  showLabels?: boolean | undefined;
  /** The name of the control. Default `"Compare"`. */
  label?: string | undefined;
  /** What a screen reader says for a value. Default the first side's label and the figure: `"Before 60%"`. */
  valueLabel?: ((value: number) => string) | undefined;
  /** How far an arrow key goes. Default `1`. */
  step?: number | undefined;
  /** Default `false`. */
  disabled?: boolean | undefined;
  /** Sends the value with a form, under this name. */
  name?: string | undefined;
  /** The id of a form that isn't around it. */
  form?: string | undefined;
}

export type ImageCompareProps = ImageCompareOwnProps &
  Omit<PartProps<"div">, keyof ImageCompareOwnProps>;

interface Compare {
  mode: Mode;
  orientation: Orientation;
  beforeLabel: string;
  afterLabel: string;
  showLabels: boolean;
  /** Faded, whether the first picture is the one that is rather seen. */
  isBeforeUp: boolean;
}

const CompareContext = createContext<Compare>({
  mode: "slide",
  orientation: "horizontal",
  beforeLabel: "Before",
  afterLabel: "After",
  showLabels: true,
  isBeforeUp: true,
});

/** What takes a press for itself. */
const pressable =
  "a[href],button,input,select,textarea,label,summary,video[controls],[contenteditable],[role=button],[role=link],[role=tab],[role=switch],[role=checkbox]";
/** A hand is never quite still: a press that moves less than this, in px, is no drag. */
const STILL = 5;

interface Grip {
  from: number;
  x: number;
  y: number;
  /** Nothing moves until it is clear that this is a drag: it may become a scroll, or a press on a link. */
  waits: boolean;
  onLink: boolean;
  /** Upright, a finger on the picture scrolls the page. Only one on the handle drags. */
  tapOnly: boolean;
  /** Where the handle was taken and where the line was then. `null` for a press on a picture. */
  handle: { taken: number; line: number } | null;
}

/**
 * The value for a pointer that holds the handle. It is mostly taken beside its middle, and at an end
 * always beside the line. That distance is made up on the way: so nothing jumps, and either end can be
 * reached, also on a phone where no finger gets out of the picture.
 */
const carry = (to: number, { taken, line }: { taken: number; line: number }) => {
  if (to === taken) return line;
  return to > taken ? line + ((to - taken) * (100 - line)) / (100 - taken) : (line * to) / taken;
};

/**
 * Two pictures of the same thing, one over the other, with a line to drag between them. Put an
 * ImageCompareBefore and an ImageCompareAfter in it; the first gives it its size.
 */
export const ImageCompare = forwardRef<HTMLElement, ImageCompareProps>(function ImageCompare(
  {
    value: valueProp,
    defaultValue = 50,
    onValueChange,
    onValueCommitted,
    orientation = "horizontal",
    mode = "slide",
    beforeLabel = "Before",
    afterLabel = "After",
    showLabels = true,
    label = "Compare",
    valueLabel = (value) => `${beforeLabel} ${value}%`,
    step: stepProp = 1,
    disabled = false,
    name,
    form,
    children,
    ...props
  },
  forwardedRef,
) {
  const root = useRef<HTMLElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const merged = useMergedRefs<HTMLElement>(forwardedRef, root);
  const { key, ref } = useFormReset<HTMLElement>(merged);
  const [held, setHeld] = useResetValue(key, valueProp, defaultValue);

  const step = stepProp > 0 && stepProp <= 100 ? stepProp : 1;
  const between = (wanted: number) =>
    Math.min(100, Math.max(0, Number.isNaN(wanted) ? 50 : wanted));
  const round = (exact: number) =>
    Number(between(Math.round(between(exact) / step) * step).toFixed(4));
  const value = between(held);
  /** Between two steps, as the hand left it: a step is many pixels of a large picture. */
  const [exact, setExact] = useState(value);
  const at = round(exact) === value ? exact : value;

  const isUpright = mode === "slide" && orientation === "vertical";
  const isOff = () => disabled || !!input.current?.matches(":disabled");

  /** The value as of now, also between two renders. */
  const asked = useRef(value);
  useIsomorphicLayoutEffect(() => {
    asked.current = value;
  });
  const set = (next: number) => {
    const rounded = round(next);
    setExact(between(next));
    if (rounded === asked.current) return;
    asked.current = rounded;
    setHeld(rounded);
    onValueChange?.(rounded);
  };
  const commit = (from: number) => {
    if (asked.current !== from) onValueCommitted?.(asked.current);
  };

  const grip = useRef<Grip | null>(null);
  /** Where the pointer is, as a value. Faded, the first picture is at the start, and so is its label. */
  const valueAt = ({ x, y }: PointerDragPoint) =>
    mode === "fade" ? (1 - x) * 100 : (isUpright ? y : x) * 100;
  const focus = () =>
    // The ring is for whoever came by key. Older browsers don't know the word and decide themselves.
    input.current?.focus({ preventScroll: true, focusVisible: false } as FocusOptions);

  const drag = usePointerDrag({
    disabled: disabled || mode === "side-by-side",
    axis: isUpright ? "y" : "x",
    onStart(point) {
      const { event } = point;
      const target = event.target as Element | null;
      const isOnHandle = !!target?.closest("[data-slot=image-compare-handle]");
      const isTouch = event.pointerType === "touch";
      const link = isOnHandle ? null : target?.closest(pressable);
      const onLink = !!link && !!root.current?.contains(link);
      grip.current = {
        from: asked.current,
        x: event.clientX,
        y: event.clientY,
        waits: onLink || isTouch || isOnHandle,
        onLink,
        tapOnly: isUpright && isTouch && !isOnHandle,
        handle: isOnHandle ? { taken: valueAt(point), line: at } : null,
      };
      // A captured press belongs to the whole and would never reach the link.
      if (onLink) root.current?.releasePointerCapture?.(event.pointerId);
      else if (!isOff() && !isTouch) focus();
    },
    onMove(point) {
      const now = grip.current;
      if (!now || now.tapOnly || isOff()) return;
      const { event } = point;
      if (now.waits) {
        const [across, down] = [Math.abs(event.clientX - now.x), Math.abs(event.clientY - now.y)];
        if ((isUpright ? down : across) < STILL) return;
        now.waits = false;
        if (now.onLink) {
          root.current?.setPointerCapture?.(event.pointerId);
          swallowClick(root.current);
        }
        focus();
      }
      const to = valueAt(point);
      set(now.handle ? carry(to, now.handle) : to);
    },
    onEnd(end: PointerDragEnd) {
      const now = grip.current;
      grip.current = null;
      if (!now || isOff()) return;
      if (end.canceled) {
        if (!now.waits) set(now.from);
        return;
      }
      if (now.waits && !now.onLink && !now.handle) {
        focus();
        set(valueAt(end));
      }
      commit(now.from);
    },
  });

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const isRtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const page = Math.max(10, step);
    // Towards the end of the box: right, or left where people read from there, or down.
    const way = {
      ArrowRight: isRtl ? -step : step,
      ArrowLeft: isRtl ? step : -step,
      ArrowDown: isUpright ? step : -step,
      ArrowUp: isUpright ? -step : step,
      PageDown: isUpright ? page : -page,
      PageUp: isUpright ? -page : page,
      Home: -100,
      End: 100,
    }[event.key];
    if (way === undefined) return;
    event.preventDefault();
    const from = asked.current;
    set(from + (mode === "fade" ? -way : way));
    commit(from);
  };

  /** What takes the focus under the other side comes into view. */
  const onFocus = ({ target }: FocusEvent<HTMLElement>) => {
    const box = root.current?.getBoundingClientRect();
    const side = target.closest("[data-slot=image-compare-before],[data-slot=image-compare-after]");
    if (grip.current || !box || !side || mode === "side-by-side" || isOff()) return;
    const isBefore = side.matches("[data-slot=image-compare-before]");
    const from = asked.current;
    if (mode === "fade") {
      if (isBefore ? from < 50 : from >= 50) set(isBefore ? 100 : 0);
    } else {
      const own = target.getBoundingClientRect();
      const share = (place: number, start: number, size: number) =>
        size > 0 ? ((place - start) / size) * 100 : 50;
      const isRtl = getComputedStyle(side).direction === "rtl";
      const [near, far] = isUpright
        ? [share(own.top, box.top, box.height), share(own.bottom, box.top, box.height)]
        : isRtl
          ? [share(box.right, own.right, box.width), share(box.right, own.left, box.width)]
          : [share(own.left, box.left, box.width), share(own.right, box.left, box.width)];
      // With room for the ring around it.
      if (isBefore ? far > from : near < from) set(isBefore ? far + 2 : near - 2);
    }
    commit(from);
  };

  const isBeforeUp = value >= 50;
  const compare = useMemo(
    () => ({ mode, orientation, beforeLabel, afterLabel, showLabels, isBeforeUp }),
    [mode, orientation, beforeLabel, afterLabel, showLabels, isBeforeUp],
  );

  return usePart(
    "div",
    "image-compare",
    cn(
      "group/image-compare relative isolate w-full min-w-0 rounded-(--glowyx-image-compare-radius,--theme(--radius-xl))",
      mode === "side-by-side"
        ? "flex flex-wrap gap-2"
        : [
            // On paper nothing can be dragged, so both are printed whole.
            "print:flex print:flex-wrap print:gap-2",
            isUpright ? "cursor-ns-resize" : "cursor-ew-resize",
            "has-[[data-slot=image-compare-input]:disabled]:cursor-(--glowyx-cursor-disabled,not-allowed)",
          ],
    ),
    {
      ...props,
      children: (
        <CompareContext.Provider value={compare}>
          {/* Beside the sides and not in them: they would fade with the pictures. */}
          {mode === "fade" ? (
            <>
              <SideLabel side="before" />
              <SideLabel side="after" />
            </>
          ) : null}
          {children}
          {mode === "side-by-side" ? null : (
            <>
              {mode === "slide" ? <Line orientation={orientation} /> : <Rail />}
              <span
                data-slot="image-compare-handle"
                data-default=""
                className={cn(handleClasses, handlePlaces[mode === "fade" ? "fade" : orientation])}
              >
                <Knob orientation={isUpright ? "vertical" : "horizontal"} />
                <input
                  ref={input}
                  type="range"
                  data-slot="image-compare-input"
                  aria-label={label}
                  aria-valuetext={valueLabel(value)}
                  aria-orientation={isUpright ? "vertical" : undefined}
                  min={0}
                  max={100}
                  step={step}
                  value={value}
                  name={name}
                  form={form}
                  disabled={disabled}
                  // What a screen reader changes by itself.
                  onChange={(event) => {
                    const from = asked.current;
                    set(event.currentTarget.valueAsNumber);
                    commit(from);
                  }}
                  onKeyDown={onKeyDown}
                  className="pointer-events-none absolute inset-0 m-0 size-full appearance-none opacity-0"
                />
              </span>
            </>
          )}
        </CompareContext.Provider>
      ),
    },
    ref,
    {
      "data-mode": mode,
      "data-orientation": orientation,
      "data-disabled": disabled ? "" : undefined,
      onFocus,
      onPointerDown: drag.onPointerDown,
      onMouseDown: drag.onMouseDown,
      style: {
        ...drag.style,
        // Upright, a finger on the picture has to be able to scroll past it.
        ...(isUpright && !disabled && { touchAction: "auto" }),
        "--glowyx-image-compare-at": `${Number((mode === "fade" ? 100 - at : at).toFixed(3))}%`,
      },
    },
  );
});

/** The press that ended in a drag is no press on what it began on. */
function swallowClick(root: HTMLElement | null) {
  const view = root?.ownerDocument.defaultView;
  if (!root || !view) return;
  const stop = (event: Event) => {
    event.preventDefault();
    event.stopPropagation();
  };
  root.addEventListener("click", stop, { capture: true, once: true });
  // The click comes right after this, if one comes at all.
  view.addEventListener(
    "pointerup",
    () => setTimeout(() => root.removeEventListener("click", stop, true)),
    { capture: true, once: true },
  );
}

/** On a light and on a dark picture alike. */
const lineClasses =
  "absolute bg-white [box-shadow:0_0_0_0.5px_rgb(0_0_0/0.35),0_0_8px_rgb(0_0_0/0.35)] forced-colors:bg-[ButtonText]";

/** In a box of its own that cuts it off at the round corners. */
function Line({ orientation }: { orientation: Orientation }) {
  return (
    <span
      aria-hidden="true"
      data-slot="image-compare-lines"
      className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit] print:hidden"
    >
      <span
        data-slot="image-compare-line"
        className={cn(
          lineClasses,
          orientation === "vertical"
            ? "inset-x-0 top-[calc(var(--glowyx-image-compare-at)-1px)] h-0.5"
            : "inset-y-0 start-[calc(var(--glowyx-image-compare-at)-1px)] w-0.5",
        )}
      />
    </span>
  );
}

/** What the handle of a fade runs on. */
function Rail() {
  return (
    <span
      aria-hidden="true"
      data-slot="image-compare-line"
      className={cn(
        lineClasses,
        "pointer-events-none inset-x-4 bottom-[calc(2rem-1px)] h-0.5 rounded-full print:hidden",
      )}
    />
  );
}

/**
 * The middle of the handle is on the line, but for the last 24px at either end: there it stays whole
 * within the picture, with its ring, and makes no page wider.
 */
const handlePlaces = {
  horizontal:
    "start-[clamp(1.5rem,var(--glowyx-image-compare-at),calc(100%-1.5rem))] top-1/2 ltr:-translate-x-1/2 rtl:translate-x-1/2 -translate-y-1/2",
  vertical:
    "inset-x-0 top-[clamp(1.5rem,var(--glowyx-image-compare-at),calc(100%-1.5rem))] mx-auto -translate-y-1/2",
  fade: "start-[clamp(1.5rem,var(--glowyx-image-compare-at),calc(100%-1.5rem))] bottom-3 ltr:-translate-x-1/2 rtl:translate-x-1/2",
} as const;

const ringClasses =
  "rounded-full group-has-[[data-slot=image-compare-input]:focus-visible]/image-compare:outline-(length:--glowyx-ring-width,3px) group-has-[[data-slot=image-compare-input]:focus-visible]/image-compare:outline-ring group-has-[[data-slot=image-compare-input]:focus-visible]/image-compare:outline-solid group-has-[[data-slot=image-compare-input]:focus-visible]/image-compare:outline-offset-2";

const handleClasses =
  // Where there is an ImageCompareHandle, this one only holds the input.
  "absolute flex size-(--glowyx-image-compare-handle-size,--spacing(10)) items-center justify-center touch-none print:hidden group-has-[[data-slot=image-compare-handle]:not([data-default])]/image-compare:pointer-events-none";

function Knob({ orientation }: { orientation: Orientation }) {
  return (
    <span
      aria-hidden="true"
      data-slot="image-compare-knob"
      className={cn(
        ringClasses,
        "flex size-(--glowyx-image-compare-handle-size,--spacing(10)) items-center justify-center bg-white text-black/75 [&_svg]:size-4 [&_svg]:shrink-0 [box-shadow:0_0_0_1px_rgb(0_0_0/0.12),0_2px_10px_rgb(0_0_0/0.35)]",
        orientation === "vertical" && "flex-col",
        "group-has-[[data-slot=image-compare-handle]:not([data-default])]/image-compare:hidden",
        "group-has-[[data-slot=image-compare-input]:disabled]/image-compare:bg-neutral-200 group-has-[[data-slot=image-compare-input]:disabled]/image-compare:text-black/35",
        "forced-colors:border forced-colors:border-[ButtonText] forced-colors:bg-[ButtonFace] forced-colors:text-[ButtonText]",
        "forced-colors:group-has-[[data-slot=image-compare-input]:disabled]/image-compare:border-[GrayText] forced-colors:group-has-[[data-slot=image-compare-input]:disabled]/image-compare:text-[GrayText]",
      )}
    >
      {orientation === "vertical" ? (
        <>
          <ChevronUpIcon />
          <ChevronDownIcon />
        </>
      ) : (
        <span dir="ltr" data-slot="image-compare-arrows" className="flex">
          <ChevronLeftIcon />
          <ChevronRightIcon />
        </span>
      )}
    </span>
  );
}

const sideClasses = {
  // Whole, and beside the other one where there are 24rem for both.
  "side-by-side": "relative min-w-0 flex-[1_1_11.5rem] self-start",
  // The same on paper.
  over: "print:relative print:inset-auto print:h-auto print:min-w-0 print:flex-[1_1_11.5rem] print:self-start print:opacity-100 print:[clip-path:none]",
} as const;

const clips = {
  // Each side is cut, not only the upper one: what shines through would show, and could be pressed.
  before: {
    horizontal:
      "[clip-path:inset(0_calc(100%-var(--glowyx-image-compare-at))_0_0)] rtl:[clip-path:inset(0_0_0_calc(100%-var(--glowyx-image-compare-at)))]",
    vertical: "[clip-path:inset(0_0_calc(100%-var(--glowyx-image-compare-at))_0)]",
  },
  after: {
    horizontal:
      "[clip-path:inset(0_0_0_var(--glowyx-image-compare-at))] rtl:[clip-path:inset(0_var(--glowyx-image-compare-at)_0_0)]",
    vertical: "[clip-path:inset(var(--glowyx-image-compare-at)_0_0_0)]",
  },
} as const;

/**
 * As wide or as high as what is to be seen of its side. A label that has no room in it goes at once:
 * sideways it wraps behind the first, empty item, out of the box; upright its height comes to nothing.
 */
const labelBoxes = {
  before: {
    horizontal: "bottom-2 start-0 w-(--glowyx-image-compare-at) ps-2",
    vertical: "inset-x-0 top-0 h-(--glowyx-image-compare-at) px-2 pt-2",
  },
  after: {
    horizontal: "bottom-2 end-0 w-[calc(100%-var(--glowyx-image-compare-at))] justify-end pe-2",
    vertical:
      "inset-x-0 bottom-0 h-[calc(100%-var(--glowyx-image-compare-at))] flex-col justify-end px-2 pb-2",
  },
} as const;

function SideLabel({ side }: { side: "before" | "after" }) {
  const { mode, orientation, beforeLabel, afterLabel, showLabels } = useContext(CompareContext);
  const text = side === "before" ? beforeLabel : afterLabel;
  if (!showLabels || !text) return null;
  const slides = mode === "slide";
  return (
    <span
      data-slot="image-compare-label-box"
      className={cn(
        "pointer-events-none absolute z-1 flex",
        slides
          ? [
              labelBoxes[side][orientation],
              orientation === "horizontal" && "h-6 flex-wrap overflow-hidden",
              "print:inset-x-0 print:top-auto print:bottom-2 print:h-6 print:w-full print:justify-start print:px-2",
            ]
          : mode === "fade"
            ? ["inset-x-0 top-2 px-2", side === "after" && "justify-end"]
            : "inset-x-0 bottom-2 px-2",
      )}
    >
      {slides && orientation === "horizontal" ? (
        <span aria-hidden="true" data-slot="image-compare-strut" className="h-6 w-px" />
      ) : null}
      <span
        data-slot="image-compare-label"
        className={cn(
          "h-6 max-w-full truncate rounded-full bg-black/65 px-2.5 text-white text-xs leading-6 inset-ring inset-ring-white/20 forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]",
          slides &&
            orientation === "vertical" &&
            "max-h-[clamp(0px,calc((100%-1.5rem)*999),1.5rem)] shrink-0 self-start print:max-h-6",
        )}
      >
        {text}
      </span>
    </span>
  );
}

function useSide(
  side: "before" | "after",
  props: PartProps<"div">,
  ref: ForwardedRef<HTMLElement>,
) {
  const { mode, orientation, isBeforeUp } = useContext(CompareContext);
  const isAfter = side === "after";
  const isOver = mode !== "side-by-side";
  return usePart(
    "div",
    `image-compare-${side}`,
    cn(
      "overflow-hidden rounded-[inherit]",
      // The corners are the whole's, and so is the width: a picture that knows its own stops there.
      "[&>[data-slot=image]]:w-full [&>[data-slot=image]]:rounded-none",
      isOver
        ? [
            isAfter
              ? // Cut to the first one's box, whatever its own shape.
                "absolute inset-0 [&>[data-slot=image]]:h-full [&>img]:size-full [&>img]:object-cover"
              : "relative",
            sideClasses.over,
          ]
        : sideClasses["side-by-side"],
      mode === "slide" && clips[side][orientation],
      // Only the upper one fades: two that are half there would let the page shine through.
      mode === "fade" && isAfter && "opacity-(--glowyx-image-compare-at)",
      mode === "fade" && isAfter && isBeforeUp && "pointer-events-none",
    ),
    {
      ...props,
      children: (
        <>
          {mode === "fade" ? null : <SideLabel side={side} />}
          {props.children}
        </>
      ),
    },
    ref,
  );
}

export type ImageCompareBeforeProps = PartProps<"div">;

/** The first side: at the start, or at the top. It holds a picture or anything else, and sets the size. */
export const ImageCompareBefore = forwardRef<HTMLElement, ImageCompareBeforeProps>(
  function ImageCompareBefore(props, ref) {
    return useSide("before", props, ref);
  },
);

export type ImageCompareAfterProps = PartProps<"div">;

/** The second side. A picture of another shape is cut to the first one's box. */
export const ImageCompareAfter = forwardRef<HTMLElement, ImageCompareAfterProps>(
  function ImageCompareAfter(props, ref) {
    return useSide("after", props, ref);
  },
);

export type ImageCompareHandleProps = PartProps<"div">;

/**
 * A look of your own for the handle, in place of the round one. It is only a look: the control is
 * there with or without it.
 */
export const ImageCompareHandle = forwardRef<HTMLElement, ImageCompareHandleProps>(
  function ImageCompareHandle(props, ref) {
    const { mode, orientation } = useContext(CompareContext);
    return usePart(
      "div",
      "image-compare-handle",
      cn(
        "absolute z-1 w-fit touch-none print:hidden",
        ringClasses,
        handlePlaces[mode === "fade" ? "fade" : orientation],
        mode === "side-by-side" && "hidden",
      ),
      props,
      ref,
      { "aria-hidden": true },
    );
  },
);
