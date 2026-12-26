"use client";

import { cn } from "cn";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  type LucideIcon,
  Minus,
  Plus,
  Scan,
} from "lucide-react";
import { type MouseEvent, useEffect, useRef, useState } from "react";
import type { PanZoomView, UsePanZoomReturn } from "../../hooks/use-pan-zoom.js";
import { fillTemplate } from "../../lib/chart-summary.js";
import { isApple } from "../../lib/hotkey.js";
import { popupClasses } from "../../lib/popup-styles.js";
import { Button } from "../ui/button.js";

/** The words of the buttons, for another language. */
export interface ZoomControlsText {
  /** Names the group of buttons, with a place for {label}. Default "{label}, zoom". */
  group: string;
  /** Default "Zoom in". */
  zoomIn: string;
  /** Default "Zoom out". */
  zoomOut: string;
  /** Default "Show everything". */
  fit: string;
  /** Default "Move left", and so on: they show more of what lies that way. */
  left: string;
  right: string;
  up: string;
  down: string;
  /** Shows when somebody turns the wheel over the drawing. Default "Hold {key} and scroll to zoom", with Ctrl or ⌘ as the key. */
  hint: string;
}

const english: ZoomControlsText = {
  group: "{label}, zoom",
  zoomIn: "Zoom in",
  zoomOut: "Zoom out",
  fit: "Show everything",
  left: "Move left",
  right: "Move right",
  up: "Move up",
  down: "Move down",
  hint: "Hold {key} and scroll to zoom",
};

export interface ZoomControlsProps extends Pick<UsePanZoomReturn, "view" | "zoomBy" | "fit"> {
  /** The name of the drawing they belong to. */
  label: string;
  /** With it four arrows move the drawing while it is larger than its frame: whoever can't drag needs them. */
  panBy?: UsePanZoomReturn["panBy"] | undefined;
  /** The same as usePanZoom has. Default 1 and 8. */
  minZoom?: number | undefined;
  maxZoom?: number | undefined;
  /** Whether the view is the one that `fit` shows. Default the whole content at a zoom of 1. */
  isFit?: boolean | undefined;
  /** How much of the frame the content fills at a zoom of 1, as parts of its width and height. Default 1 and 1. */
  fills?: { x: number; y: number } | undefined;
  /** Whether a turn of the wheel without the key says which key zooms. Off where the wheel always zooms, or never. Default true. */
  hint?: boolean | undefined;
  /**
   * "over" the drawing. With "auto" they stand below it while the nearest `@container` is under 28rem wide, where they would
   * hide too much of it. Default "over".
   */
  placement?: "over" | "auto" | undefined;
  text?: Partial<ZoomControlsText> | undefined;
  className?: string | undefined;
}

/** How much one press zooms, and how far it moves, as a part of the frame. */
const STEP = 1.5;
const MOVE = 1 / 3;
/** Views that differ by less are the same: a glide ends with some float noise. */
const NEAR = 1e-3;
/** How long the wheel has to rest before the hint shows, and how long that stays, in ms. */
const PAUSE = 300;
const STAY = 2000;

const placements = {
  over: {
    root: "absolute inset-0",
    zoom: "absolute end-2 bottom-2 flex-col",
    moves: "absolute start-2 bottom-2",
  },
  auto: {
    root: "flex flex-wrap gap-1 pt-2 @md:absolute @md:inset-0 @md:p-0",
    zoom: "ms-auto p-0 @md:absolute @md:end-2 @md:bottom-2 @md:flex-col @md:p-0.5",
    moves: "p-0 @md:absolute @md:start-2 @md:bottom-2 @md:p-0.5",
  },
} as const;

const isWhole = ({ x, y, zoom }: PanZoomView) =>
  [x - 0.5, y - 0.5, zoom - 1].every((off) => Math.abs(off) < NEAR);

/** Listens on a frame for somebody who tries to zoom without the key, and says so once. Returns what stops it. */
function watchWheel(frame: Element, show: (shown: boolean) => void): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** Whether the pointer moved here by itself. One that the page brought here while it scrolls wants no zoom. */
  let came = false;
  let told = false;
  let last = "";
  const onMove = (event: Event) => {
    const { screenX, screenY } = event as PointerEvent;
    const at = `${screenX} ${screenY}`;
    // Browsers also send one when the page moves under a pointer that rests.
    came ||= last !== "" && at !== last;
    last = at;
  };
  const onLeave = () => {
    // Often it was the page that went on: the hint would come up in a drawing that nobody looks at any more.
    clearTimeout(timer);
    show(false);
    came = false;
    last = "";
  };
  const onWheel = (event: Event) => {
    const { ctrlKey, metaKey } = event as WheelEvent;
    clearTimeout(timer);
    show(false);
    if (ctrlKey || metaKey || !came || told) return;
    timer = setTimeout(() => {
      told = true;
      show(true);
      timer = setTimeout(() => show(false), STAY);
    }, PAUSE);
  };
  const passive = { passive: true };
  frame.addEventListener("pointermove", onMove, passive);
  frame.addEventListener("pointerleave", onLeave);
  frame.addEventListener("wheel", onWheel, passive);
  return () => {
    clearTimeout(timer);
    frame.removeEventListener("pointermove", onMove);
    frame.removeEventListener("pointerleave", onLeave);
    frame.removeEventListener("wheel", onWheel);
  };
}

/**
 * The buttons over a drawing that usePanZoom moves: closer, further away, and all of it, so that no gesture is the only
 * way. They stand in the lower end corner of the box around them, which is `relative`. Make that the box around the frame and not the
 * frame itself, or a press on a button is one on the drawing, too.
 */
export function ZoomControls({
  label,
  view,
  zoomBy,
  fit,
  panBy,
  minZoom = 1,
  maxZoom = 8,
  isFit = isWhole(view),
  fills = { x: 1, y: 1 },
  hint = true,
  placement = "over",
  text: ownText,
  className,
}: ZoomControlsProps) {
  const text = { ...english, ...ownText } as ZoomControlsText;
  const ref = useRef<HTMLDivElement>(null);
  const [hinted, setHinted] = useState(false);
  useEffect(() => {
    const around = ref.current?.parentElement;
    if (hint && around) return watchWheel(around, setHinted);
  }, [hint]);

  const button = (
    name: string,
    Icon: LucideIcon,
    disabled: boolean,
    press: (event: MouseEvent<HTMLElement>) => void,
  ) => (
    <Button
      key={name}
      variant="ghost"
      size="icon-sm"
      aria-label={name}
      // The one that has just done its last step keeps the focus.
      focusableWhenDisabled
      disabled={disabled}
      onClick={press}
      className="rounded-md"
    >
      <Icon aria-hidden="true" />
    </Button>
  );

  /** How much of the content shows to each side of the middle. */
  const half = { x: 0.5 / (view.zoom * fills.x), y: 0.5 / (view.zoom * fills.y) };
  const move = (name: string, Icon: LucideIcon, axis: "x" | "y", way: 1 | -1) => {
    const left = way < 0 ? view[axis] : 1 - view[axis];
    return button(name, Icon, half[axis] > 0.5 - NEAR || left < half[axis] + NEAR, (event) => {
      const around = event.currentTarget.closest('[data-slot="zoom-controls"]')?.parentElement;
      if (!around) return;
      if (axis === "x") panBy?.(way * around.clientWidth * MOVE, 0);
      else panBy?.(0, way * around.clientHeight * MOVE);
    });
  };
  const larger = half.x < 0.5 - NEAR || half.y < 0.5 - NEAR;
  const classes = placements[placement];
  const box =
    "pointer-events-auto flex rounded-lg border border-border bg-card p-0.5 text-card-foreground shadow-xs";

  return (
    // biome-ignore lint/a11y/useSemanticElements: they are buttons, and not the fields of a form
    <div
      ref={ref}
      role="group"
      aria-label={fillTemplate(text.group, { label })}
      data-slot="zoom-controls"
      className={cn("pointer-events-none z-2 print:hidden", classes.root, className)}
    >
      {panBy && larger ? (
        <span data-slot="zoom-controls-moves" className={cn(box, classes.moves)}>
          {/* Left is left on every page, as in the drawing. */}
          <span data-slot="zoom-controls-arrows" dir="ltr" className="flex">
            {move(text.left, ChevronLeft, "x", -1)}
            {move(text.up, ChevronUp, "y", -1)}
            {move(text.down, ChevronDown, "y", 1)}
            {move(text.right, ChevronRight, "x", 1)}
          </span>
        </span>
      ) : null}
      <span data-slot="zoom-controls-zoom" className={cn(box, classes.zoom)}>
        {button(text.zoomIn, Plus, view.zoom >= maxZoom - NEAR, () => zoomBy(STEP))}
        {button(text.zoomOut, Minus, view.zoom <= minZoom + NEAR, () => zoomBy(1 / STEP))}
        {button(text.fit, Scan, isFit, fit)}
      </span>
      {hinted ? (
        <span
          data-slot="zoom-controls-hint"
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-center p-2 text-center text-xs"
        >
          <span
            data-slot="zoom-controls-hint-text"
            dir="auto"
            className={cn(
              "wrap-anywhere rounded-md border border-border bg-popover px-2.5 py-1.5 font-medium text-popover-foreground",
              popupClasses.shadow,
            )}
          >
            {fillTemplate(text.hint, { key: isApple() ? "⌘" : "Ctrl" })}
          </span>
        </span>
      ) : null}
    </div>
  );
}
