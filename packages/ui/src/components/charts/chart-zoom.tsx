"use client";

import { cn } from "cn";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  type ForwardedRef,
  forwardRef,
  type RefObject,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal, flushSync } from "react-dom";
import {
  type ChartActiveView,
  type ChartFrameView,
  useChartActive,
  useChartFrame,
} from "../../hooks/chart-context.js";
import { spanOfRows } from "../../hooks/use-chart-range.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { fillTemplate } from "../../lib/chart-summary.js";
import { round } from "../../lib/chart-utils.js";
import { isApple } from "../../lib/hotkey.js";
import { popupClasses } from "../../lib/popup-styles.js";
import { Button } from "../ui/button.js";

// Physical sides: border-l border-r. A plot runs from left to right on every page.

/** `useLayoutEffect`, but on a server, where React 18 warns about it. */
const useBrowserLayoutEffect = typeof document === "undefined" ? useEffect : useLayoutEffect;

/** The words of a zoom, for another language. */
export interface ChartZoomText {
  /** Names the group of buttons. Default "Zoom". */
  toolbar: string;
  /** Default "Zoom in". */
  zoomIn: string;
  /** Default "Zoom out". */
  zoomOut: string;
  /** Default "Reset zoom". */
  reset: string;
  /** Default "Move back", to the rows before. */
  back: string;
  /** Default "Move forward". */
  forward: string;
  /** Shows when somebody turns the wheel over the plot. Default "Hold {key} and scroll to zoom", with Ctrl or ⌘ as the key. */
  hint: string;
  /** Tells screen readers the keys, after the chart's summary. */
  keys: string;
}

const english: ChartZoomText = {
  toolbar: "Zoom",
  zoomIn: "Zoom in",
  zoomOut: "Zoom out",
  reset: "Reset zoom",
  back: "Move back",
  forward: "Move forward",
  hint: "Hold {key} and scroll to zoom",
  keys: "Plus and minus zoom, 0 shows everything, and Shift with an arrow key moves along.",
};

export interface ChartZoomProps {
  /**
   * When the wheel zooms: with Ctrl or Command held, which is also what a pinch on a trackpad sends; without them too while
   * the chart has the focus; or never. A plain wheel scrolls the page. Default "with-ctrl".
   */
  wheel?: "with-ctrl" | "focused" | "off" | undefined;
  /** What dragging with a mouse does: move along, or mark the stretch to zoom to. With Shift it does the other. Default "pan". */
  drag?: "pan" | "select" | undefined;
  /** The buttons at the upper end corner, or none, for a ChartZoomToolbar of your own. Default "corner". */
  toolbar?: "corner" | "none" | undefined;
  /** The words it writes, in another language. */
  text?: Partial<ChartZoomText> | undefined;
}

export interface ChartZoomToolbarOwnProps {
  /**
   * The element to stand in, or a ref to it, anywhere on the page: the header of a card, for one. The buttons still belong to
   * the chart around them. Default below the plot.
   */
  container?: Element | RefObject<Element | null> | null | undefined;
  /** The names of the buttons, in another language. */
  text?: Partial<ChartZoomText> | undefined;
}
export type ChartZoomToolbarProps = ChartZoomToolbarOwnProps & Omit<PartProps<"div">, "children">;

/** How much one press of a button or a key zooms, and how far it moves, as a share of what shows. */
const STEP = 2;
const KEY_MOVE = 0.25;
const BUTTON_MOVE = 0.5;
/** A hand is never quite still: a press that moves less, in pixels, is a click, and marks nothing. */
const STILL = 4;
/** How long the wheel has to rest before the hint shows, and how long that stays, in ms. */
const PAUSE = 300;
const HINT = 2000;

/** The shortest stretch: three rows. The chart's own range stops there too. */
const leastSpan = ({ order, indexScale }: ChartFrameView) =>
  spanOfRows(order.map((row) => indexScale.values[row] ?? null));

/** Whether there is more before and after what shows. */
function beyond({ order, extent }: ChartFrameView): [before: boolean, after: boolean] {
  const [first, last] = [order[0], order[order.length - 1]];
  if (first === undefined || last === undefined) return [false, false];
  return [extent(first).from < -0.01, extent(last).to > 100.01];
}

/**
 * The buttons of a zoom, wherever you want them: below the plot, or in any element of the page. ChartZoom has them in the
 * chart's corner already.
 */
export const ChartZoomToolbar = forwardRef<HTMLElement, ChartZoomToolbarProps>(
  function ChartZoomToolbar(
    { container, text: ownText, ...props },
    ref: ForwardedRef<HTMLElement>,
  ) {
    const frame = useChartFrame("ChartZoomToolbar");
    const { range, orientation, indexScale } = frame;
    const text = { ...english, ...ownText } as ChartZoomText;
    // A ref is only filled when the page is there.
    const [place, setPlace] = useState<Element | null>(null);
    useEffect(() => {
      // eslint-disable-next-line -- only an effect knows it
      setPlace(container && "current" in container ? container.current : (container ?? null));
    }, [container]);

    const [from, to] = indexScale.domain;
    const [before, after] = beyond(frame);
    const level = orientation === "horizontal";
    const active = useRef<ChartActiveView | null>(null);
    const button = (
      label: string,
      Icon: typeof ZoomIn,
      disabled: boolean,
      press: () => void,
      zooms = true,
    ) => (
      <Button
        key={label}
        variant="ghost"
        size="icon-xs"
        aria-label={label}
        // The one that has just done its last step keeps the focus.
        focusableWhenDisabled
        disabled={disabled}
        onClick={() => {
          // A key may press it while the mouse rests on the plot. The tooltip stays on that row.
          if (zooms) active.current?.cursor.hold();
          press();
        }}
        className="text-muted-foreground hover:text-foreground"
      >
        <Icon aria-hidden="true" />
      </Button>
    );
    const toolbar = usePart(
      "div",
      "chart-zoom-toolbar",
      "flex shrink-0 items-center justify-end gap-0.5 print:hidden",
      {
        ...props,
        children: (
          <>
            <Follow into={active} />
            {/* Only while there is somewhere to go. The three after them keep their places. */}
            {range.isFull ? null : (
              // Back is to the left on every page, as the plot is.
              <span data-slot="chart-zoom-moves" dir="ltr" className="flex gap-0.5">
                {button(
                  text.back,
                  level ? ChevronUp : ChevronLeft,
                  !before,
                  () => range.pan(-BUTTON_MOVE),
                  false,
                )}
                {button(
                  text.forward,
                  level ? ChevronDown : ChevronRight,
                  !after,
                  () => range.pan(BUTTON_MOVE),
                  false,
                )}
              </span>
            )}
            {button(text.zoomOut, ZoomOut, range.isFull, () => range.zoom(1 / STEP))}
            {button(text.zoomIn, ZoomIn, to - from <= leastSpan(frame) * (1 + 1e-9), () =>
              range.zoom(STEP),
            )}
            {button(text.reset, RotateCcw, range.isFull, range.reset)}
          </>
        ),
      },
      ref,
      { role: "group", "aria-label": text.toolbar },
    );
    if (container === undefined) return toolbar;
    return place ? createPortal(toolbar, place) : null;
  },
);

/** What the listeners know of the chart. They are put on once, and it changes with every step. */
interface Latest {
  frame: ChartFrameView;
  wheel: ChartZoomProps["wheel"];
  drag: ChartZoomProps["drag"];
}

interface Show {
  box(places: readonly [from: number, to: number] | null): void;
  hint(shown: boolean): void;
  /** Where the reader is. */
  active: { current: ChartActiveView | null };
}

/** What Safari sends for a pinch on a trackpad. */
interface SafariGesture extends UIEvent {
  scale: number;
  clientX: number;
  clientY: number;
}

interface Spot {
  clientX: number;
  clientY: number;
}

/** Listens for wheel, mouse, fingers and keys on a chart's plot, and returns what stops it. */
function listen(latest: { current: Latest }, show: Show): () => void {
  const { slot, orientation, plotRef, addPlotHandlers } = latest.current.frame;
  const plot = plotRef.current;
  if (!plot) return () => {};
  const level = orientation === "horizontal";

  const box = () => {
    const inner = plot.querySelector(`[data-slot="${slot}-plot"]`) ?? plot;
    const { left, top, width, height } = inner.getBoundingClientRect();
    return level ? { start: top, length: height || 1 } : { start: left, length: width || 1 };
  };
  /** Where a pointer is along the index axis, from 0 to 1. */
  const along = ({ clientX, clientY }: Spot) => {
    const { start, length } = box();
    return Math.min(1, Math.max(0, ((level ? clientY : clientX) - start) / length));
  };
  /** What shows of the axis, and the room that bars have beside their first and last row. */
  const view = () => {
    const { domain, invert } = latest.current.frame.indexScale;
    return { from: domain[0], to: domain[1], low: invert(0), high: invert(100) };
  };
  const isZoomed = () => !latest.current.frame.range.isFull;

  /**
   * Keeps the tooltip on its row while the rows move under a resting pointer: the cursor counts the rows in sight, and
   * would go on with the same number.
   */
  const hold = () => show.active.current?.cursor.hold();

  // Steps wait for the next frame, however many events come before it. They are then drawn at once, so that the next one
  // goes on from what is on the screen.
  let asked = 0;
  let step: (() => void) | null = null;
  const inFrame = (next: () => void) => {
    step = next;
    asked ||= requestAnimationFrame(() => {
      asked = 0;
      const now = step;
      step = null;
      if (now) flushSync(now);
    });
  };

  /** Zooms so that the value at `at` of the plot stays there. */
  const zoomAt = (factor: number, at: number) => {
    const { from, to } = view();
    // Only now, and not when the zoom was asked for: the pointer may have moved since.
    hold();
    latest.current.frame.range.zoom(factor, from + at * (to - from));
  };

  let timer: ReturnType<typeof setTimeout> | undefined;
  /** The pointer's last place, and whether it moved here by itself, and not the page under it. */
  let last: Spot | null = null;
  let came = false;
  let told = false;
  const noHint = () => {
    clearTimeout(timer);
    show.hint(false);
  };

  let turned = 1;
  let shifted = 0;
  const onWheel = (event: WheelEvent) => {
    const { wheel } = latest.current;
    if (wheel === "off") return;
    const lines = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 100 : 1;
    const root = plot.getRootNode() as Document | ShadowRoot;
    const held =
      event.ctrlKey ||
      event.metaKey ||
      (wheel === "focused" && !event.shiftKey && plot.contains(root.activeElement));
    // Shift turns a wheel sideways, which not every browser does by itself.
    const sideways = event.shiftKey
      ? event.deltaX || event.deltaY
      : Math.abs(event.deltaX) > Math.abs(event.deltaY)
        ? event.deltaX
        : 0;
    if (sideways && !event.ctrlKey && !event.metaKey) {
      // In full view a swipe stays the browser's own, which goes back a page with it.
      if (!isZoomed()) return;
      event.preventDefault();
      // Before the step, and not with it: a pointer that moves until then is on the row that comes to it. Drawn at once, or
      // React 18 may draw the step first.
      flushSync(hold);
      shifted += (sideways * lines) / box().length;
    } else if (held) {
      // At the limits too, or the browser would zoom the page from there on.
      event.preventDefault();
      noHint();
      // A pinch sends many small steps, a wheel one of a hundred and more.
      turned *= Math.exp(-Math.min(25, Math.max(-25, event.deltaY * lines)) / 100);
    } else {
      if (!came || told) return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        told = true;
        show.hint(true);
        timer = setTimeout(noHint, HINT);
      }, PAUSE);
      return;
    }
    const at = along(event);
    inFrame(() => {
      const { from, to, low, high } = view();
      if (turned !== 1) zoomAt(turned, at);
      if (shifted) latest.current.frame.range.pan((shifted * (high - low)) / (to - from || 1));
      turned = 1;
      shifted = 0;
    });
  };

  // A mouse or a pen. One finger is the page's and the cursor's.
  let press: {
    id: number;
    x: number;
    y: number;
    at: number;
    view: ReturnType<typeof view>;
    marks: boolean;
    moved: boolean;
  } | null = null;
  const letGo = () => {
    if (press?.moved) plot.style.cursor = cursorOf(latest.current);
    press = null;
    show.box(null);
    window.removeEventListener("keydown", onEscape, true);
  };
  const onEscape = (event: KeyboardEvent) => {
    if (event.key !== "Escape" || !press?.marks) return;
    // Only the box goes, and not the dialog around the chart.
    event.preventDefault();
    event.stopPropagation();
    letGo();
  };
  const onPointerDown = (event: PointerEvent) => {
    // Whoever takes hold of the plot has found another way.
    noHint();
    if (event.button !== 0 || event.pointerType === "touch") return;
    // A link in a tooltip that is held.
    if (event.target instanceof Element && event.target.closest("a,button")) return;
    press = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      at: along(event),
      view: view(),
      marks: (latest.current.drag === "select") !== event.shiftKey,
      moved: false,
    };
  };
  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType === "touch") {
      if (pinch) event.stopPropagation();
      return;
    }
    if (last && (last.clientX !== event.clientX || last.clientY !== event.clientY)) came = true;
    last = { clientX: event.clientX, clientY: event.clientY };
    if (!press || event.pointerId !== press.id) return;
    // Let go where nobody told us, such as over a frame of another page.
    if (event.buttons === 0) {
      letGo();
      return;
    }
    if (!press.moved) {
      if (Math.hypot(event.clientX - press.x, event.clientY - press.y) < STILL) return;
      if (!press.marks && !isZoomed()) return;
      press.moved = true;
      plot.setPointerCapture?.(press.id);
      if (press.marks) window.addEventListener("keydown", onEscape, true);
      else {
        flushSync(hold);
        plot.style.cursor = "grabbing";
      }
    }
    const { at, marks, view: start } = press;
    const now = along(event);
    if (marks) {
      show.box([Math.min(at, now), Math.max(at, now)]);
      return;
    }
    // The row that was taken hold of keeps the cursor, and comes along.
    event.stopPropagation();
    const by =
      ((level ? event.clientY : event.clientX) - (level ? press.y : press.x)) / box().length;
    inFrame(() => latest.current.frame.range.move(start.from - by * (start.high - start.low)));
  };
  const onPointerUp = (event: PointerEvent) => {
    if (!press || event.pointerId !== press.id) return;
    const { at, marks, moved } = press;
    letGo();
    if (!marks || !moved) return;
    const now = along(event);
    if (Math.abs(now - at) * box().length < STILL) return;
    const { from, low, high } = view();
    const valueAt = (place: number) => low + place * (high - low);
    const [first, last] = [valueAt(Math.min(at, now)), valueAt(Math.max(at, now))];
    const { range, visible, indexScale } = latest.current.frame;
    // Bars have room beside the first and the last. Those whose middle was marked are meant, whole.
    const rows =
      low < from
        ? visible.flatMap((row) => {
            const value = indexScale.values[row] ?? null;
            return value !== null && value >= first && value <= last ? [value] : [];
          })
        : [];
    hold();
    range.set([rows[0] ?? first, rows[rows.length - 1] ?? last]);
  };

  // Two fingers.
  let pinch: { value: number; apart: number; span: number } | null = null;
  const hand = ({ touches }: TouchEvent) => {
    const [a, b] = [touches[0], touches[1]] as [Touch, Touch];
    const middle = { clientX: (a.clientX + b.clientX) / 2, clientY: (a.clientY + b.clientY) / 2 };
    return {
      at: along(middle),
      apart: Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)),
    };
  };
  const onTouchStart = (event: TouchEvent) => {
    pinch = null;
    if (event.touches.length !== 2) return;
    // Else the browser would zoom the page with them.
    if (event.cancelable) event.preventDefault();
    const { at, apart } = hand(event);
    const { from, to } = view();
    pinch = { value: from + at * (to - from), apart, span: to - from };
    show.active.current?.hide();
  };
  const onTouchMove = (event: TouchEvent) => {
    if (!pinch || event.touches.length !== 2) return;
    if (event.cancelable) event.preventDefault();
    const { value, apart, span } = pinch;
    const now = hand(event);
    inFrame(() => {
      const { frame } = latest.current;
      const { from, to } = view();
      const next = Math.max(leastSpan(frame), (span * apart) / now.apart);
      zoomAt((to - from) / next, now.at);
      frame.range.move(value - now.at * next);
    });
  };
  const onTouchEnd = () => {
    pinch = null;
  };

  let scale = 1;
  const onGesture = (event: Event) => {
    // On a phone the same pinch comes as two touches.
    if (latest.current.wheel === "off" || pinch) return;
    event.preventDefault();
    const gesture = event as SafariGesture;
    if (event.type === "gesturestart") {
      scale = 1;
      return;
    }
    turned *= gesture.scale / scale;
    scale = gesture.scale;
    const at = along(gesture);
    inFrame(() => {
      zoomAt(turned, at);
      turned = 1;
    });
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const slider = event.target;
    // Ctrl with plus is the browser's own zoom.
    if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
    if (!(slider instanceof HTMLInputElement) || slider.type !== "range") return;
    // The slider is on the row of a mouse that rests over the plot, once its last move is drawn.
    if (/^[-+=_0]$/.test(event.key)) flushSync(hold);
    const { range, visible, marks, indexScale } = latest.current.frame;
    const place = Number(slider.value);
    const row = marks ? marks[place]?.row : visible[place];
    const at = row === undefined ? undefined : (indexScale.values[row] ?? undefined);
    const back = event.key === "ArrowLeft" || (level && event.key === "ArrowUp");
    const forward = event.key === "ArrowRight" || (level && event.key === "ArrowDown");
    if (event.key === "+" || event.key === "=") range.zoom(STEP, at);
    else if (event.key === "-" || event.key === "_") range.zoom(1 / STEP, at);
    else if (event.key === "0") range.reset();
    else if (event.shiftKey && isZoomed() && (back || forward)) {
      range.pan(back ? -KEY_MOVE : KEY_MOVE);
    } else return;
    event.preventDefault();
  };

  const remove = addPlotHandlers(
    {
      wheel: onWheel,
      pointerdown: onPointerDown,
      pointermove: onPointerMove,
      pointerup: onPointerUp,
      pointercancel: letGo,
      pointerleave: (event) => {
        // While capturing one also hears of the parts inside.
        if (event.target !== plot) return;
        last = null;
        came = false;
        told = false;
        noHint();
      },
      // Dragging would mark the texts of the axes.
      selectstart: (event) => press && event.preventDefault(),
      touchstart: onTouchStart,
      touchmove: onTouchMove,
      touchend: onTouchEnd,
      touchcancel: onTouchEnd,
      keydown: onKeyDown,
      ...({ gesturestart: onGesture, gesturechange: onGesture } as object),
    },
    { passive: false },
  );
  return () => {
    remove();
    cancelAnimationFrame(asked);
    noHint();
    letGo();
  };
}

const cursorOf = ({ frame, drag }: Latest) =>
  drag === "select" ? "crosshair" : frame.range.isFull ? "" : "grab";

/** Knows the row under the pointer for the listeners, so that a moving pointer doesn't draw the zoom. */
function Follow({ into }: { into: Show["active"] }) {
  const active = useChartActive("ChartZoom");
  useBrowserLayoutEffect(() => {
    // eslint-disable-next-line -- it is made to be changed, and nothing drawn depends on it
    into.current = active;
  });
  return null;
}

/**
 * Lets people look closer at a part of the chart it stands in: with the wheel, two fingers, the mouse, keys and buttons.
 * The part that shows is the chart's own `range`, which a brush and your buttons move too.
 */
export function ChartZoom({
  wheel = "with-ctrl",
  drag = "pan",
  toolbar = "corner",
  text: ownText,
}: ChartZoomProps) {
  const frame = useChartFrame("ChartZoom");
  const { orientation, plotRef, contribute, range } = frame;
  const text = { ...english, ...ownText } as ChartZoomText;
  const id = useId();
  const [box, setBox] = useState<readonly [from: number, to: number] | null>(null);
  const [hint, setHint] = useState(false);
  const active = useRef<ChartActiveView | null>(null) as Show["active"];
  const latest = useRef<Latest>({ frame, wheel, drag });
  useBrowserLayoutEffect(() => {
    latest.current = { frame, wheel, drag };
  });

  // biome-ignore lint/correctness/useExhaustiveDependencies: the listeners ask once which way the rows run
  useEffect(() => listen(latest, { box: setBox, hint: setHint, active }), [orientation]);

  const { isFull } = range;
  // biome-ignore lint/correctness/useExhaustiveDependencies: `latest` has both, and these two say when it changes
  useEffect(() => {
    const plot = plotRef.current;
    if (!plot) return;
    plot.style.cursor = cursorOf(latest.current);
    return () => {
      plot.style.cursor = "";
    };
  }, [plotRef, drag, isFull]);

  const { keys } = text;
  useEffect(() => {
    contribute(id, { summary: keys });
    return () => contribute(id, null);
  }, [contribute, id, keys]);

  const level = orientation === "horizontal";
  const [before, after] = beyond(frame);
  const edge =
    "absolute from-foreground/12 to-transparent forced-colors:border-[CanvasText] forced-colors:border-dashed print:hidden";
  return (
    <>
      <Follow into={active} />
      {toolbar === "corner" ? (
        <ChartZoomToolbar
          text={ownText}
          // Above the plot and not on it: the latest values are often the highest, and it would lie on them.
          className="[grid-area:above]"
        />
      ) : null}
      <div
        data-slot="chart-zoom"
        aria-hidden="true"
        className="pointer-events-none relative mt-2 min-h-0 [grid-area:plot]"
      >
        <div
          data-slot="chart-zoom-plot"
          className="absolute inset-x-0 top-0 bottom-(--chart-foot) overflow-hidden"
        >
          {before ? (
            <span
              data-slot="chart-zoom-edge"
              data-side={level ? "top" : "left"}
              className={cn(
                edge,
                level
                  ? "inset-x-0 h-3 bg-linear-to-b forced-colors:border-t"
                  : "inset-y-0 w-3 bg-linear-to-r forced-colors:border-l",
              )}
              style={{ left: 0, top: 0 }}
            />
          ) : null}
          {after ? (
            <span
              data-slot="chart-zoom-edge"
              data-side={level ? "bottom" : "right"}
              className={cn(
                edge,
                level
                  ? "inset-x-0 h-3 bg-linear-to-t forced-colors:border-b"
                  : "inset-y-0 w-3 bg-linear-to-l forced-colors:border-r",
              )}
              style={{ right: 0, bottom: 0 }}
            />
          ) : null}
          {box ? (
            <span
              data-slot="chart-zoom-box"
              className={cn(
                "absolute border-(color:--glowyx-chart-zoom-fill,--theme(--color-primary)) bg-(--glowyx-chart-zoom-fill,--theme(--color-primary))/10 forced-colors:border-[Highlight]",
                level ? "inset-x-0 border-y" : "inset-y-0 border-x",
              )}
              style={{
                [level ? "top" : "left"]: `${round(box[0] * 100)}%`,
                [level ? "height" : "width"]: `${round((box[1] - box[0]) * 100)}%`,
              }}
            />
          ) : null}
          {hint ? (
            <span
              data-slot="chart-zoom-hint"
              // At the foot: the tooltip of the row under the pointer stands at the top. In a low plot the two meet, and the
              // hint lies in front, since it goes by itself.
              className="absolute inset-0 z-10 flex items-end justify-center p-2 text-center"
            >
              <span
                data-slot="chart-zoom-hint-text"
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
      </div>
    </>
  );
}
