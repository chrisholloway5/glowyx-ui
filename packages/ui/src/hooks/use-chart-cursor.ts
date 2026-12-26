"use client";

import {
  type ChangeEvent,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type RefObject,
  useCallback,
  useEffect,
  useInsertionEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { indexAt } from "../lib/chart-utils.js";

/** A pointer over the plot: pixels from the plot's top left corner, and the plot's size. */
export interface ChartPointer {
  x: number;
  y: number;
  width: number;
  height: number;
  /**
   * What is drawn under it, for shapes that only the browser can hit. It is right under a sliding finger
   * too, whose events all go to the element where it landed. Marks with `pointer-events-none` are passed over.
   */
  element(): Element | null;
}

/** The keys that `step` is asked about. "Control" is Cmd too. */
export type ChartCursorKey =
  | "ArrowLeft"
  | "ArrowRight"
  | "ArrowUp"
  | "ArrowDown"
  | "Home"
  | "End"
  | "PageUp"
  | "PageDown"
  | "Control+Home"
  | "Control+End"
  | "Backspace";

export interface UseChartCursorOptions {
  /** The marks in the order of the slider: their ids, or their labels where they have none. */
  items: readonly string[];
  plotRef: RefObject<Element | null>;
  /**
   * Which mark a pointer means: the nearest of points or bands spread evenly over the width, as in Line Chart
   * and Bar Chart, or your own answer. `null` where it means none; then nothing shows.
   */
  locate: "point" | "band" | ((pointer: ChartPointer) => number | null);
  /** What the slider says on a mark. */
  textAt: (index: number) => string;
  /**
   * Where the slider begins, and begins again when the reader's mark is gone: 0 for marks from large to small, or
   * the mark that is picked. Default the last, the latest of rows in time; also for `null` and -1.
   */
  start?: number | null | undefined;
  /**
   * Where a key goes from a mark, for charts that aren't one row of marks. `null` leaves the key to the
   * slider, which goes on or back by one, and by a tenth with the Page keys. For Backspace, which a slider has no use
   * for, answer `from` where the chart goes up a level with it, at the top too: nothing moves, and the key is kept from
   * the browser, for there are some that go back a page with it.
   */
  step?: ((from: number, key: ChartCursorKey) => number | null) | undefined;
  /**
   * A mark was picked: by a click, by Enter or Space on the slider, or by a second tap. The first tap only
   * shows the mark.
   */
  onPick?: ((index: number) => void) | undefined;
  /** Lets a click, a tap or Enter pin the tooltip until Escape, the same again, or a press elsewhere. Default `false`. */
  pinnable?: boolean | undefined;
  /**
   * Whether a pointer that rests stays on its mark while others come and go, for a chart that moves by itself. When the mark
   * goes, nothing shows until the pointer moves. Default `false`: it stays at its place among the marks.
   */
  holds?: boolean | undefined;
  /** The mark that other charts of a group are on. It shows here while this chart isn't being used itself. */
  followed?: number | null | undefined;
  /** The mark this chart is on by itself, for the others of its group. `null` when it is left or unmounts. */
  onActiveChange?: ((index: number | null) => void) | undefined;
  /**
   * Where the id of the reader's mark is kept, for a chart that takes its plot out of the page for a while. A plot that
   * comes back with the same ref goes on from there.
   */
  place?: { current: string | null } | undefined;
}

export interface ChartCursor {
  /** The mark the slider is on, shown or not. `null` until somebody was here. */
  index: number | null;
  /** The mark that shows: guide, dots and tooltip. */
  active: number | null;
  /** Whether `active` comes from this chart, and not from its group. */
  inUse: boolean;
  /** Whether a mouse or a finger is on `active`, and not the slider. */
  byPointer: boolean;
  /**
   * Whether the tooltip is pinned and may hold links. Give it `pointer-events-auto` then, and stop its clicks
   * (`stopPropagation`), or a press on it is one on the plot behind it.
   */
  pinned: boolean;
  /** Shows a mark, as a list beside the chart does. The focus stays where it is. The function never changes. */
  show: (index: number) => void;
  /** Hides it, and lets go of a pinned one. The function never changes. */
  hide: () => void;
  /**
   * Puts the reader on the mark with this id, also one that only comes with the next `items`: the first child of a branch
   * that opens, or the branch itself on the way back. Until then nothing moves, and a step by the reader calls it off.
   * In `step`, answer `null` after it, or `from` for Backspace. The function never changes.
   */
  goTo: (id: string) => void;
  /**
   * Keeps a pointer that rests on its mark while the marks move on, until it moves again: call it right before a zoom, for
   * one. Without it the pointer stays at its place among the marks. When the mark goes, nothing shows until the pointer
   * moves. It does nothing while no pointer is on a mark. The function never changes.
   */
  hold: () => void;
  /** Spread onto the element in `plotRef`. */
  plot: {
    onPointerDown: (event: PointerEvent<Element>) => void;
    onPointerMove: (event: PointerEvent<Element>) => void;
    onPointerLeave: (event: PointerEvent<Element>) => void;
    onPointerCancel: (event: PointerEvent<Element>) => void;
    onClick: (event: MouseEvent<Element>) => void;
  };
  /** Spread onto an `<input>` inside the plot, unseen but as large. Give it the chart's name. */
  input: {
    ref: RefObject<HTMLInputElement>;
    type: "range";
    /** The arrows go the way the plot is drawn, which doesn't mirror. */
    dir: "ltr";
    min: number;
    max: number;
    step: number;
    value: number;
    "aria-valuetext": string | undefined;
    onFocus: (event: FocusEvent<HTMLInputElement>) => void;
    onBlur: (event: FocusEvent<HTMLInputElement>) => void;
    onChange: (event: ChangeEvent<HTMLInputElement>) => void;
    onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
  };
}

/** What a pointer is on. */
interface Pointed {
  /** The number that its mark had when it came there. */
  at: number;
  /** The mark's id, if the pointer stays on it while other marks come. `null` if it stays at its place among them. */
  id: string | null;
}

/** `useLayoutEffect`, but on a server, where React 18 warns about it. */
const useBrowserLayoutEffect = typeof document === "undefined" ? useEffect : useLayoutEffect;

/** Keys that never bring a hidden tooltip back. */
const IGNORED_KEYS = ["Tab", "Shift", "Control", "Alt", "Meta", "Escape"];

const STEP_KEYS: readonly string[] = [
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "Home",
  "End",
  "PageUp",
  "PageDown",
  "Backspace",
] satisfies ChartCursorKey[];

/** What opens over a page and takes the focus. */
const LAYERS = "dialog, [role=dialog], [role=alertdialog], [role=menu]";

/** How far a mouse may move between press and release and still click, in pixels. Further is a drag. */
const CLICK_SLIP = 3;

function stepKey({ key, altKey, ctrlKey, metaKey }: KeyboardEvent): ChartCursorKey | null {
  if (altKey || !STEP_KEYS.includes(key)) return null;
  if (!ctrlKey && !metaKey) return key as ChartCursorKey;
  return key === "Home" || key === "End" ? `Control+${key}` : null;
}

/**
 * The number that the mark under a pointer has among `items`. Null when it is held and gone, or when nobody knows any more
 * which it was: of several with the same id only those that stand side by side are as good as one.
 */
function numberOf({ at, id }: Pointed, items: readonly string[]): number | null {
  if (id === null || items[at] === id) return at;
  const first = items.indexOf(id);
  const others = items.slice(first, items.lastIndexOf(id));
  return first >= 0 && others.every((item) => item === id) ? first : null;
}

/**
 * The nearest of `points` to a pointer, no further away than `reach` pixels: 24, unless given. The points
 * are in percent of the plot, as charts place them; `null` is a mark without a place.
 */
export function nearestPoint(
  { x, y, width, height }: Pick<ChartPointer, "x" | "y" | "width" | "height">,
  points: readonly ({ x: number; y: number } | null)[],
  reach = 24,
): number | null {
  let nearest: number | null = null;
  let least = reach * reach;
  for (let i = 0; i < points.length; i++) {
    const point = points[i];
    if (!point) continue;
    const dx = (point.x / 100) * width - x;
    const dy = (point.y / 100) * height - y;
    const distance = dx * dx + dy * dy;
    // Of several at the same distance the first, but one exactly at the reach still counts.
    if (distance < least || (nearest === null && distance === least)) {
      nearest = i;
      least = distance;
    }
  }
  return nearest;
}

/**
 * One tab stop that walks a chart's marks, whoever moves it: a mouse, a finger, the keyboard, a screen
 * reader on the slider, or another chart of the group.
 */
export function useChartCursor({
  items,
  plotRef,
  locate,
  textAt,
  start,
  step,
  onPick,
  pinnable = false,
  holds = false,
  followed = null,
  onActiveChange,
  place: givenPlace,
}: UseChartCursorOptions): ChartCursor {
  const count = items.length;
  // The array is often a new one with the same ids in it.
  const itemsKey = useMemo(() => [items.length, ...items].join("\u0000"), [items]);
  /** The mark the slider is on. It outlasts the focus, so a keyboard reader comes back to their place. */
  const [selected, setSelected] = useState<number | null>(() => {
    const at = givenPlace?.current ? items.indexOf(givenPlace.current) : -1;
    return at < 0 ? null : at;
  });
  /** The mark a pointer is on, until it leaves. It counts before the slider's. */
  const [pointed, setPointed] = useState<Pointed | null>(null);
  /** The same by the last event. React may not have drawn that yet. */
  const newest = useRef<Pointed | null>(null);
  const point = useCallback((next: Pointed | null) => {
    newest.current = next;
    setPointed(next);
  }, []);
  const [shown, setShown] = useState(false);
  const [touch, setTouch] = useState(false);
  const [pin, setPin] = useState(false);
  const mouseOver = useRef(false);
  const focused = useRef(false);
  /** The id of the mark the slider is on, to find it again among other marks. */
  const ownPlace = useRef<string | null>(null);
  const place = givenPlace ?? ownPlace;
  /** Whether that mark has just been found: `selected` is still its number among the marks from before. */
  const found = useRef(false);
  /** The id that `goTo` asked for and `items` don't hold yet. */
  const wanted = useRef<string | null>(null);
  /** What is drawn, for functions that never change. */
  const latest = useRef({ items, place });
  /** Whether it was the window that lost the focus. The page may have been scrolled since, and must stay there. */
  const windowLeft = useRef(false);
  /** Whether this visit to the chart has already kept an Escape. */
  const escaped = useRef(false);
  /** Whether the focus comes back from a pinned tooltip that Escape closed, and must not open it again. */
  const returning = useRef(false);
  /** Where a press began, and the mark that showed before it. */
  const press = useRef<{ x: number; y: number; touch: boolean; before: number | null } | null>(
    null,
  );
  const inputRef = useRef<HTMLInputElement>(null);

  const under = pointed && numberOf(pointed, items);
  const gone = pointed !== null && under === null && count > 0;
  // Marks can shrink under a selected one: the cursor stays on one that exists.
  const chosen = under ?? selected;
  const index = chosen === null || count === 0 ? null : Math.min(chosen, count - 1);
  const own = shown && !gone ? index : null;
  const showing = own !== null;
  const pinned = pinnable && pin && showing;
  // -1 isn't one either, which is what a search answers when it finds nothing.
  const isMark = (at: number | null | undefined): at is number =>
    typeof at === "number" && Number.isInteger(at) && at >= 0 && at < count;
  const others = isMark(followed) ? followed : null;
  const first = isMark(start) ? start : count - 1;

  const clamp = (at: number) => Math.min(count - 1, Math.max(0, Math.round(at)));

  // Not in a layout effect: those of the children run first, and may already ask for one of the new marks.
  useInsertionEffect(() => {
    latest.current = { items, place };
  });

  /** Puts the slider on a mark. Its id is noted at once, for React may draw the step together with other marks. */
  const select = useCallback((at: number) => {
    const { items: marks, place: noted } = latest.current;
    noted.current = marks[Math.min(at, marks.length - 1)] ?? noted.current;
    setSelected(at);
  }, []);

  // The server's slider works before React is there. Somebody who is on it by then keeps their mark, and sees it.
  useBrowserLayoutEffect(() => {
    const input = inputRef.current;
    if (!input || (input.getRootNode() as Document | ShadowRoot).activeElement !== input) return;
    focused.current = true;
    setSelected(Number(input.value));
    setShown(true);
  }, []);

  // Other marks: the reader's is the one with the same id. Without it, or with several, somebody who is on the
  // slider stays at the same place in the row, and everybody else begins at the start again. An empty spell
  // changes nothing. The ids come out of the key, which changes when one of them does.
  useBrowserLayoutEffect(() => {
    const ids = itemsKey.split("\u0000").slice(1);
    const next = wanted.current === null ? -1 : ids.indexOf(wanted.current);
    if (next >= 0) {
      wanted.current = null;
      found.current = true;
      select(next);
      // Among other marks a pointer that rests is on none until it moves.
      point(null);
      return;
    }
    if (place.current === null || itemsKey.startsWith("0")) return;
    const at = ids.indexOf(place.current);
    if (at >= 0 && ids.lastIndexOf(place.current) === at) {
      found.current = true;
      setSelected(at);
    } else if (!focused.current) {
      setSelected(null);
      setPin(false);
    } else {
      // On the one they see, or longer rows would later take them to where they were before these got shorter.
      setSelected((now) => (now === null ? null : Math.min(now, ids.length - 1)));
    }
  }, [itemsKey, select]);

  // After the effect above, which needs the id from before the marks changed. What it has found stays noted: the marks can
  // change once more before React has drawn its number, and the old number means another mark by now. So does the id of a
  // step that isn't drawn yet, which is why this waits for something new.
  // eslint-disable-next-line -- it is made to be changed, and nothing drawn depends on it
  useBrowserLayoutEffect(() => {
    const isNoted = found.current;
    found.current = false;
    if (count === 0 || isNoted) return;
    // eslint-disable-next-line -- it is made to be changed, and nothing drawn depends on it
    place.current = selected === null ? null : (items[Math.min(selected, count - 1)] ?? null);
  }, [selected, itemsKey, place]);

  const report = useRef(onActiveChange);
  const reported = useRef(false);
  useBrowserLayoutEffect(() => {
    report.current = onActiveChange;
  });
  // The key as well: the same index among other marks is another mark.
  useBrowserLayoutEffect(() => {
    if (own === null && !reported.current) return;
    reported.current = own !== null;
    report.current?.(own);
  }, [own, itemsKey]);
  useBrowserLayoutEffect(
    () => () => {
      if (reported.current) report.current?.(null);
      reported.current = false;
    },
    [],
  );

  // A pointer can show the tooltip while focus is anywhere, so Escape is heard on the window. That press only
  // hides the tooltip: stopped there while capturing, it never reaches a dialog around the chart, not even a
  // Radix one, which captures on the document, and prevented, it doesn't close a native one. A visit keeps one
  // press only: a drifting mouse brings the tooltip straight back, and the next press must still reach the dialog.
  useEffect(() => {
    if (!showing) return;
    const onEscape = (event: globalThis.KeyboardEvent) => {
      // An Escape that ends text composition belongs to the input method.
      if (event.key !== "Escape" || event.isComposing) return;
      const input = inputRef.current;
      const active = (input?.getRootNode() as Document | ShadowRoot | undefined)?.activeElement;
      // A link in the pinned tooltip goes away with it, and the focus would fall back to the page's start.
      if (pinned && active && active !== input && plotRef.current?.contains(active)) {
        returning.current = true;
        input?.focus({ preventScroll: true });
        returning.current = false;
      }
      setShown(false);
      setPin(false);
      if (escaped.current) return;
      escaped.current = true;
      event.preventDefault();
      event.stopPropagation();
    };
    window.addEventListener("keydown", onEscape, true);
    return () => window.removeEventListener("keydown", onEscape, true);
  }, [showing, pinned, plotRef]);

  const leave = useCallback(() => {
    point(null);
    setShown(false);
    setTouch(false);
    setPin(false);
  }, [point]);

  // A held mark that has gone is let go of for good, or it would come back when the pointer has long been elsewhere. A move
  // that React hasn't drawn yet is onto another mark, and stays.
  useBrowserLayoutEffect(() => {
    if (gone && newest.current === pointed) leave();
  }, [gone, pointed, leave]);

  // A tapped or pinned tooltip outlasts the pointer, until a press elsewhere, or until a dialog or menu that opens
  // over the chart takes the focus: left behind it, the tooltip would take its first Escape.
  const stays = (touch && shown) || pinned;
  useEffect(() => {
    if (!stays) return;
    const onElsewhere = ({ type, target }: Event) => {
      const plot = plotRef.current;
      if (target instanceof Node && plot?.contains(target)) return;
      if (type === "focusin") {
        // A popup that this tap closes gives the focus back to its button, so focus elsewhere counts only in a
        // layer without the chart. A tap inside a dialog focuses the dialog itself, which has the chart in it.
        const layer = target instanceof Element ? target.closest(LAYERS) : null;
        if (!layer || layer.contains(plot)) return;
      }
      leave();
    };
    document.addEventListener("pointerdown", onElsewhere);
    document.addEventListener("focusin", onElsewhere);
    return () => {
      document.removeEventListener("pointerdown", onElsewhere);
      document.removeEventListener("focusin", onElsewhere);
    };
  }, [stays, plotRef, leave]);

  const show = useCallback(
    (next: number) => {
      if (!Number.isInteger(next) || next < 0) return;
      wanted.current = null;
      select(next);
      point(null);
      setShown(true);
    },
    [select, point],
  );
  const hide = useCallback(() => {
    escaped.current = false;
    leave();
  }, [leave]);
  const goTo = useCallback(
    (id: string) => {
      const at = latest.current.items.indexOf(id);
      wanted.current = at < 0 ? id : null;
      if (at < 0) return;
      select(at);
      point(null);
    },
    [select, point],
  );
  const hold = useCallback(() => {
    const now = newest.current;
    if (!now || now.id !== null) return;
    const { items: marks } = latest.current;
    const at = Math.min(now.at, marks.length - 1);
    const id = marks[at];
    if (id !== undefined) point({ at, id });
  }, [point]);

  /** The mark under a pointer, `null` for none, and `undefined` while the plot has no size. */
  const markAt = ({ clientX, clientY, target }: PointerEvent | MouseEvent) => {
    const plot = plotRef.current;
    const rect = plot?.getBoundingClientRect();
    if (!plot || !rect || !(rect.width > 0) || count === 0) return undefined;
    const x = clientX - rect.left;
    if (typeof locate === "string") return indexAt(x / rect.width, count, locate);
    const at = locate({
      x,
      y: clientY - rect.top,
      width: rect.width,
      height: rect.height,
      element: () => {
        const root = plot.getRootNode() as Document | ShadowRoot;
        // jsdom has no elementFromPoint.
        if (root.elementFromPoint) return root.elementFromPoint(clientX, clientY);
        return target instanceof Element ? target : null;
      },
    });
    return isMark(at) ? at : null;
  };

  const pointAt = (at: number) => {
    const id = holds ? (items[at] as string) : null;
    const now = newest.current;
    // Most moves stay on their mark, and draw nothing.
    if (now?.at !== at || now.id !== id) point({ at, id });
  };

  const track = (event: PointerEvent) => {
    const at = markAt(event);
    if (at === undefined) return;
    const isTouch = event.pointerType === "touch";
    // A mouse that was elsewhere starts a visit. One already here does not.
    if (!isTouch && !mouseOver.current) escaped.current = false;
    mouseOver.current = !isTouch;
    if (pinned) return;
    if (at === null) {
      // With the focus here the tooltip goes back to the slider's own mark, as when the pointer leaves.
      point(null);
      setTouch(false);
      if (!focused.current) setShown(false);
      return;
    }
    setTouch(isTouch);
    pointAt(at);
    setShown(true);
  };

  const current = index ?? first;

  return {
    index,
    active: own ?? others,
    inUse: showing,
    byPointer: showing && pointed !== null,
    pinned,
    show,
    hide,
    goTo,
    hold,
    plot: {
      onPointerDown: (event) => {
        const isTouch = event.pointerType === "touch";
        press.current = { x: event.clientX, y: event.clientY, touch: isTouch, before: own };
        if (!isTouch) return;
        // A finger's visit starts where it lands, however far it slides.
        escaped.current = false;
        track(event);
      },
      onPointerMove: track,
      onPointerLeave: (event) => {
        if (event.pointerType === "touch") return;
        mouseOver.current = false;
        // With the focus here the tooltip goes back to the slider's own mark.
        if (focused.current) point(null);
        else if (!pinned) leave();
      },
      // The finger is scrolling the page after all, and no press elsewhere may follow to hide the tooltip.
      onPointerCancel: () => {
        mouseOver.current = false;
        press.current = null;
        if (!pinned) leave();
      },
      onClick: (event) => {
        const from = press.current;
        press.current = null;
        if ((!onPick && !pinnable) || event.defaultPrevented) return;
        // The browser itself tells a tap from a slide.
        const slip = from ? Math.hypot(event.clientX - from.x, event.clientY - from.y) : 0;
        if (!from?.touch && slip > CLICK_SLIP) return;
        const at = markAt(event);
        if (at === undefined) return;
        if (at === null) {
          if (pinned) leave();
          return;
        }
        // The keyboard goes on from the mark that was picked.
        select(at);
        if (pinnable) {
          const again = pinned && at === own;
          if (again) pointAt(at);
          else point(null);
          setPin(!again);
          setShown(true);
        }
        if (!from?.touch || from.before === at) onPick?.(at);
      },
    },
    input: {
      ref: inputRef as RefObject<HTMLInputElement>,
      type: "range",
      dir: "ltr",
      min: 0,
      max: Math.max(0, count - 1),
      step: 1,
      value: Math.max(0, current),
      "aria-valuetext": count === 0 ? undefined : textAt(current),
      onFocus: ({ currentTarget }) => {
        focused.current = true;
        if (returning.current || count === 0) return;
        // Firefox leaves a chart that is partly in view as it is. The input's scroll margin holds the x axis and the
        // ring. jsdom has no scrollIntoView.
        if (!windowLeft.current)
          currentTarget.scrollIntoView?.({ block: "nearest", inline: "nearest" });
        escaped.current = false;
        // A tooltip that shows gives the slider its mark, also one of the group. Otherwise it is where it was left, or
        // at the start.
        show(clamp(own ?? others ?? selected ?? first));
        if (!shown) setTouch(false);
      },
      onBlur: ({ currentTarget }) => {
        focused.current = false;
        const root = currentTarget.getRootNode() as Document | ShadowRoot;
        windowLeft.current = root.activeElement === currentTarget;
        // A tap on the plot takes the focus from the slider, and must not take its own tooltip with it. A pinned one
        // may be where the focus goes.
        if (!mouseOver.current && !touch && !pinned) setShown(false);
      },
      onChange: (event) => {
        if (count === 0) return;
        escaped.current = false;
        show(clamp(Number(event.target.value)));
      },
      onKeyDown: (event) => {
        // From here on the keyboard has the tooltip, so it goes when the focus does.
        setTouch(false);
        // Prevented: something else in the chart, such as its zoom, has used the key.
        if (count === 0 || event.defaultPrevented || IGNORED_KEYS.includes(event.key)) return;
        escaped.current = false;
        const picks = event.key === "Enter" || event.key === " ";
        if (picks && (onPick || pinnable)) {
          // Enter would send a form around the chart.
          event.preventDefault();
          if (event.repeat) return;
          show(current);
          if (pinnable) setPin(!pinned);
          onPick?.(current);
          return;
        }
        const key = step ? stepKey(event) : null;
        const to = key && step ? step(current, key) : null;
        if (to !== null && Number.isFinite(to)) {
          event.preventDefault();
          // The chart has gone up a level with it, or stays at the top. A step here would call off its `goTo`.
          if (key !== "Backspace" || to !== current) show(clamp(to));
          return;
        }
        if (key === "Backspace") return;
        if (event.key === "PageUp" || event.key === "PageDown") {
          event.preventDefault();
          const tenth = Math.max(1, Math.round(count / 10));
          show(clamp(event.key === "PageUp" ? current + tenth : current - tenth));
          return;
        }
        setShown(true);
      },
    },
  };
}
