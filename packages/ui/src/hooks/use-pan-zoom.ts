"use client";

import {
  type CSSProperties,
  type DragEvent,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
  type RefCallback,
  useEffect,
  useLayoutEffect,
  useState,
} from "react";
import { observeSize } from "../lib/observe-size.js";
import { useReducedMotion } from "./use-reduced-motion.js";

/** A layout effect does nothing on a server, and React 18 complains about it there. */
const useBrowserLayoutEffect = typeof document === "undefined" ? useEffect : useLayoutEffect;

/**
 * What the frame shows. `x` and `y` say which place of the content is in the frame's middle, as parts of
 * its width and height from the top left corner: `0.5` and `0.5` is its centre. So a view means the
 * same in a frame of any size, and can be stored.
 */
export interface PanZoomView {
  x: number;
  y: number;
  zoom: number;
}

interface Size {
  width: number;
  height: number;
}

interface Point {
  x: number;
  y: number;
}

export interface UsePanZoomOptions {
  /** The content's own size in px, such as a picture's. It gives the content its shape. */
  content: { width: number; height: number };
  /** The view, when you keep it yourself. */
  view?: PanZoomView | undefined;
  /** The first view. Default the whole content. */
  defaultView?: PanZoomView | undefined;
  /** Called with every new view, at most once a frame. */
  onViewChange?: ((view: PanZoomView) => void) | undefined;
  /** Called with the view that a drag, a pinch, a turn of the wheel, a key or a call ends with. */
  onViewCommitted?: ((view: PanZoomView) => void) | undefined;
  /** Default `1`. */
  minZoom?: number | undefined;
  /** Default `8`. */
  maxZoom?: number | undefined;
  /**
   * What a zoom of 1 is: the whole content fitted into the frame, or with this its own size in px, for
   * drawings with text and controls in them. Default `false`.
   */
  actualSize?: boolean | undefined;
  /**
   * How far it can be moved. `"cover"`: no empty room beside content that is larger than the frame, and
   * smaller content stays in the middle. `"contain"`: an edge goes no further than the frame's middle.
   * `"none"`: anywhere. Default `"cover"`.
   */
  bounds?: "cover" | "contain" | "none" | undefined;
  /**
   * When the wheel zooms: with Ctrl or Command held, which is also what a pinch on a trackpad sends,
   * always, or never. Default `"with-ctrl"`, so that a plain wheel scrolls the page.
   */
  wheel?: "with-ctrl" | "always" | "off" | undefined;
  /** Ignores the pointer, the wheel and the keys. The functions go on working. Default `false`. */
  disabled?: boolean | undefined;
}

export interface UsePanZoomReturn {
  view: PanZoomView;
  /** Whether it is being dragged by a mouse or one finger. */
  dragging: boolean;
  /** For the frame, together with `frameProps`. It needs a size of its own. */
  frameRef: RefCallback<HTMLElement>;
  frameProps: {
    style: CSSProperties;
    tabIndex: 0 | undefined;
    onPointerDown: (event: ReactPointerEvent<HTMLElement>) => void;
    onClickCapture: (event: MouseEvent<HTMLElement>) => void;
    onDragStart: (event: DragEvent<HTMLElement>) => void;
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
    onFocus: (event: FocusEvent<HTMLElement>) => void;
  };
  /** For the content, together with `contentProps`: one element, straight in the frame. */
  contentRef: RefCallback<HTMLElement | SVGElement>;
  contentProps: { style: CSSProperties };
  /** Multiplies the zoom. The place `at` of the content, by default the frame's middle, stays where it is. */
  zoomBy: (factor: number, at?: { x: number; y: number }) => void;
  zoomTo: (zoom: number, at?: { x: number; y: number }) => void;
  /** Moves the view by so many px: `panBy(100, 0)` shows more of what is on the right. */
  panBy: (x: number, y: number) => void;
  /** Shows the whole content. */
  fit: () => void;
  /** Fills the frame with it, to the edges. */
  fill: () => void;
  /** Shows a part of it as large as it fits. All four are parts of the content's size, from 0 to 1. */
  showArea: (area: { x: number; y: number; width: number; height: number }) => void;
}

const WHOLE: PanZoomView = { x: 0.5, y: 0.5, zoom: 1 };

/** A hand is never quite still: a press that moves less than this, in px, is a click. */
const STILL = 4;
/** How long a zoom by a key or a button takes, and how long after the last turn of a wheel it is over, in ms. */
const GLIDE = 200;
const REST = 150;
/** Two presses within this time, in ms, and this distance, in px, are a double one. */
const DOUBLE_TIME = 350;
const DOUBLE_REACH = 24;
const DOUBLE_ZOOM = 2.5;
const KEY_ZOOM = 1.5;
/** An arrow key moves by this part of the frame. */
const KEY_MOVE = 1 / 8;

/** How far from the frame's edge something stands that the focus brought into view, in px. */
const FOCUS_ROOM = 8;

/** Where a mouse marks text, or moves a control of its own. A finger marks nothing by moving. */
const EDITABLE = "input,textarea,select,[contenteditable]:not([contenteditable=false])";
const SLIDING = "input[type=range]";
/** Two quick presses on one of these are two presses. */
const PRESSABLE = `a[href],button,label,summary,[role=button],${EDITABLE}`;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const same = (a: PanZoomView, b: PanZoomView) => a.x === b.x && a.y === b.y && a.zoom === b.zoom;
const sameLimits = (a: Settings, b: Settings) =>
  a.content.width === b.content.width &&
  a.content.height === b.content.height &&
  a.minZoom === b.minZoom &&
  a.maxZoom === b.maxZoom &&
  a.actualSize === b.actualSize &&
  a.bounds === b.bounds;
const isSize = ({ width, height }: Size) => width > 0 && height > 0;

/** The content's size in the frame at a zoom of 1. */
function sizeAtOne(content: Size, room: Size, actualSize: boolean): Size {
  if (!isSize(content)) return room;
  if (actualSize) return content;
  const scale = Math.min(room.width / content.width, room.height / content.height);
  return { width: content.width * scale, height: content.height * scale };
}

/** Whether it is larger than the frame. Before the frame is measured, as far as that can be known. */
function isLarger(options: Settings, room: Size | null, zoom: number): boolean {
  const { content, actualSize } = options;
  if (!room) return actualSize || zoom > 1;
  const one = sizeAtOne(content, room, actualSize);
  return one.width * zoom > room.width + 0.5 || one.height * zoom > room.height + 0.5;
}

/** Whether a drag moves anything. One finger moves only what is enlarged: else it scrolls the page. */
function canDrag(options: Settings, room: Size | null, zoom: number, byFinger: boolean): boolean {
  const larger = isLarger(options, room, zoom);
  if (byFinger) return options.actualSize ? larger : zoom > 1;
  return larger || options.bounds !== "cover";
}

/**
 * First moved, then scaled, both round the middle. In this order a place that stays still between two
 * views also stays still on every step from one to the other.
 */
function transformOf({ x, y, zoom }: PanZoomView): string {
  const move = (at: number) => `${Number(((0.5 - at) * zoom * 100 - 50).toFixed(4))}%`;
  return `translate(${move(x)}, ${move(y)}) scale(${Number(zoom.toFixed(6))})`;
}

/** Zooms so that the place `at` of the content stays where it is. */
function zoomAround(from: PanZoomView, zoom: number, at: Point): PanZoomView {
  const keep = from.zoom / zoom;
  return { x: at.x - (at.x - from.x) * keep, y: at.y - (at.y - from.y) * keep, zoom };
}

interface Settings {
  content: Size;
  minZoom: number;
  maxZoom: number;
  actualSize: boolean;
  bounds: "cover" | "contain" | "none";
  wheel: "with-ctrl" | "always" | "off";
  controlled: boolean;
  disabled: boolean;
  /** Reduced motion: nothing glides. */
  still: boolean;
  onShow: (view: PanZoomView) => void;
  onRest: (view: PanZoomView) => void;
  onRoom: (room: Size) => void;
  onDrag: (dragging: boolean) => void;
}

/** What Safari sends for a pinch on a trackpad. */
interface SafariGesture extends UIEvent {
  scale: number;
  clientX: number;
  clientY: number;
}

/** The moving part, outside React: it holds the view between two renders and writes it to the page. */
function createMover(first: PanZoomView) {
  let settings: Settings;
  let view = first;
  let frame: HTMLElement | null = null;
  let content: HTMLElement | SVGElement | null = null;
  let room: Size | null = null;
  let detach: (() => void) | null = null;

  /** The view of the next frame, or the one a glide ends at: what comes next counts from there. */
  let goal: PanZoomView | null = null;
  let glide: { from: PanZoomView; to: PanZoomView; start: number | undefined } | null = null;
  let asked = 0;
  let resting: ReturnType<typeof setTimeout> | undefined;
  /** The view before the movement that goes on, and `null` at rest. */
  let before: PanZoomView | null = null;

  const pointers = new Map<number, Point>();
  let press: (Point & { byFinger: boolean; target: Element }) | null = null;
  let grip: { kind: "drag" | "pinch"; at: Point; apart: number; zoom: number } | null = null;
  let moved = false;
  /** Set after a drag, whose click must press nothing. */
  let swallow: ReturnType<typeof setTimeout> | undefined;
  let lastPress: (Point & { time: number }) | null = null;
  let safariZoom = 1;
  /** Set while the browser works off a press, which may give the focus to something. */
  let pressing: ReturnType<typeof setTimeout> | undefined;

  const write = () => {
    if (content) content.style.transform = transformOf(view);
  };
  const show = (next: PanZoomView) => {
    if (same(next, view)) return;
    view = next;
    // A view that somebody else keeps is only drawn once they say so.
    if (!settings.controlled) write();
    settings.onShow(next);
  };
  const begin = () => {
    if (before) return;
    before = view;
    // Not for good: what is on a layer of its own is stretched, and its letters stay blurred.
    if (content) content.style.willChange = "transform";
  };
  const rest = () => {
    // A hand that lets go while a button's glide goes on: it rests when that has arrived.
    if (glide) return;
    clearTimeout(resting);
    if (goal) show(goal);
    goal = null;
    keepWithin();
    if (content) content.style.willChange = "";
    const changed = before && !same(before, view);
    before = null;
    if (changed) settings.onRest(view);
  };

  const atOne = () => sizeAtOne(settings.content, room as Size, settings.actualSize);
  const measured = () => {
    if (!room && frame) {
      const now = { width: frame.clientWidth, height: frame.clientHeight };
      if (isSize(now)) room = now;
    }
    return room !== null;
  };
  /** The nearest view that the limits allow. */
  const allowed = (next: PanZoomView): PanZoomView => {
    const zoom = clamp(next.zoom, settings.minZoom, settings.maxZoom);
    const one = atOne();
    const along = (at: number, size: number, space: number) => {
      if (settings.bounds === "none") return at;
      if (settings.bounds === "contain") return clamp(at, 0, 1);
      const half = space / (2 * size * zoom);
      return half >= 0.5 ? 0.5 : clamp(at, half, 1 - half);
    };
    const { width, height } = room as Size;
    return { x: along(next.x, one.width, width), y: along(next.y, one.height, height), zoom };
  };
  /** Puts a view right that the frame, the content or the limits have left behind by changing. */
  const keepWithin = () => {
    if (room && !settings.controlled && !glide && !grip) show(allowed(goal ?? view));
  };
  /** Zooms to `zoom` within the limits, so that it doesn't move on when it can't grow any more. */
  const zoomed = (from: PanZoomView, zoom: number, at: Point) =>
    allowed(zoomAround(from, clamp(zoom, settings.minZoom, settings.maxZoom), at));

  /** How far a place in the window is from the frame's middle, in the frame's own px. */
  const fromMiddle = ({ x, y }: Point): Point => {
    const { offsetWidth } = frame as HTMLElement;
    const box = (frame as HTMLElement).getBoundingClientRect();
    const scale = offsetWidth > 0 ? box.width / offsetWidth : 1;
    return {
      x: (x - box.left - box.width / 2) / scale,
      y: (y - box.top - box.height / 2) / scale,
    };
  };
  /** The place of the content under a place in the window. */
  const placeUnder = (from: PanZoomView, point: Point): Point => {
    const off = fromMiddle(point);
    const one = atOne();
    return {
      x: from.x + off.x / (one.width * from.zoom),
      y: from.y + off.y / (one.height * from.zoom),
    };
  };

  const tick = (now: number) => {
    asked = 0;
    if (!glide) {
      if (goal) show(goal);
      goal = null;
      return;
    }
    glide.start ??= now;
    const { from, to, start } = glide;
    const part = Math.min(1, (now - start) / GLIDE);
    if (part === 1) {
      glide = null;
      goal = to;
      rest();
      return;
    }
    const eased = 1 - (1 - part) ** 3;
    const between = (a: number, b: number) => a + (b - a) * eased;
    const zoom = between(from.zoom, to.zoom);
    const along = (a: number, b: number) =>
      0.5 - between(from.zoom * (0.5 - a), to.zoom * (0.5 - b)) / zoom;
    asked = requestAnimationFrame(tick);
    show({ x: along(from.x, to.x), y: along(from.y, to.y), zoom });
  };
  const stop = () => {
    cancelAnimationFrame(asked);
    clearTimeout(resting);
    asked = 0;
    glide = null;
    goal = null;
  };
  /** Shows a view in the next frame, for what people move themselves. */
  const follow = (next: PanZoomView) => {
    begin();
    glide = null;
    goal = next;
    asked ||= requestAnimationFrame(tick);
  };
  /** Goes to a view, for keys, buttons and calls. */
  const go = (next: PanZoomView) => {
    const to = allowed(next);
    if (same(to, goal ?? view)) return;
    stop();
    begin();
    goal = to;
    if (settings.still) {
      rest();
      return;
    }
    glide = { from: view, to, start: undefined };
    asked = requestAnimationFrame(tick);
  };
  /** Runs a call from the outside, which may come before there is anything to move. */
  const call = (next: (from: PanZoomView) => PanZoomView) => {
    if (measured()) go(next(goal ?? view));
  };

  const actions = {
    zoomBy: (factor: number, at?: Point) =>
      call((from) => zoomed(from, from.zoom * factor, at ?? from)),
    zoomTo: (zoom: number, at?: Point) => call((from) => zoomed(from, zoom, at ?? from)),
    panBy: (x: number, y: number) =>
      call(({ zoom, ...from }) => {
        const one = atOne();
        return {
          x: from.x + x / (one.width * zoom),
          y: from.y + y / (one.height * zoom),
          zoom,
        };
      }),
    fit: () => actions.showArea({ x: 0, y: 0, width: 1, height: 1 }),
    fill: () =>
      call(() => {
        const one = atOne();
        const { width, height } = room as Size;
        return { x: 0.5, y: 0.5, zoom: Math.max(width / one.width, height / one.height) };
      }),
    showArea: (area: Point & Size) =>
      call((from) => {
        const one = atOne();
        const { width, height } = room as Size;
        const zoom = Math.min(
          width / (one.width * area.width),
          height / (one.height * area.height),
        );
        return {
          x: area.x + area.width / 2,
          y: area.y + area.height / 2,
          // A mere point has no size to fit.
          zoom: Number.isFinite(zoom) ? zoom : from.zoom,
        };
      }),
  };

  const onWheel = (event: WheelEvent) => {
    const held = event.ctrlKey || event.metaKey;
    if (settings.disabled || settings.wheel === "off") return;
    if (settings.wheel === "with-ctrl" && !held) return;
    // At the limits too, or the browser would zoom the page from there on.
    event.preventDefault();
    if (!measured() || event.deltaY === 0) return;
    const from = glide ? view : (goal ?? view);
    const lines = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 100 : 1;
    // A pinch sends many small steps, a wheel one of a hundred and more.
    const factor = Math.exp(-clamp(event.deltaY * lines, -25, 25) / 100);
    const at = placeUnder(from, { x: event.clientX, y: event.clientY });
    follow(zoomed(from, from.zoom * factor, at));
    clearTimeout(resting);
    resting = setTimeout(rest, REST);
  };
  const onSafariGesture = (event: Event) => {
    if (settings.disabled || settings.wheel === "off") return;
    event.preventDefault();
    // On a phone the same pinch comes as two pointers.
    if (pointers.size > 0 || !measured()) return;
    const { scale, clientX, clientY } = event as SafariGesture;
    if (event.type === "gesturestart") safariZoom = view.zoom;
    if (event.type === "gesturechange") {
      const at = placeUnder(view, { x: clientX, y: clientY });
      follow(zoomed(view, safariZoom * scale, at));
    }
    if (event.type === "gestureend") rest();
  };
  const onTouchMove = (event: TouchEvent) => {
    // Else the browser may take two fingers that move the same way for a scroll.
    if (!settings.disabled && event.touches.length > 1 && event.cancelable) event.preventDefault();
  };

  const mayDrag = () =>
    press !== null && canDrag(settings, room, view.zoom, press.byFinger) && !settings.disabled;
  /** Where the fingers are: the middle between them, and how far apart they are. */
  const hand = () => {
    const [a, b = a] = [...pointers.values()] as [Point, Point?];
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, apart: Math.hypot(a.x - b.x, a.y - b.y) };
  };
  const take = (kind: "drag" | "pinch") => {
    // The last movement may still wait for its frame, and the fingers stand where it leads.
    if (goal && !glide) show(goal);
    stop();
    begin();
    moved = true;
    const { apart, ...middle } = hand();
    grip = { kind, at: placeUnder(view, middle), apart: Math.max(1, apart), zoom: view.zoom };
    settings.onDrag(kind === "drag");
  };
  const pull = () => {
    if (!grip) return;
    const { apart, ...middle } = hand();
    const wanted = grip.kind === "drag" ? grip.zoom : (grip.zoom * apart) / grip.apart;
    const zoom = clamp(wanted, settings.minZoom, settings.maxZoom);
    const off = fromMiddle(middle);
    const one = atOne();
    follow(
      allowed({
        x: grip.at.x - off.x / (one.width * zoom),
        y: grip.at.y - off.y / (one.height * zoom),
        zoom,
      }),
    );
  };
  const onPointerMove = (event: PointerEvent) => {
    const pointer = pointers.get(event.pointerId);
    if (!pointer || !press) return;
    // The button was let go where nobody told us, such as over a frame of another page.
    if (event.pointerType === "mouse" && event.buttons === 0) {
      letGo(event);
      return;
    }
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    if (!grip) {
      if (Math.hypot(pointer.x - press.x, pointer.y - press.y) < STILL || !mayDrag()) return;
      take("drag");
      // Not before: a click goes to whoever holds the pointer, and never reached a link inside.
      frame?.setPointerCapture?.(event.pointerId);
    }
    pull();
  };
  const letGo = (event: PointerEvent) => {
    if (!pointers.delete(event.pointerId)) return;
    if (pointers.size > 0) {
      // One finger of two is lifted: the other goes on moving it.
      grip = null;
      if (mayDrag()) take("drag");
      return;
    }
    release();
    if (moved) {
      // The click of this press comes right after it, or never.
      swallow = setTimeout(() => {
        swallow = undefined;
      });
      return;
    }
    if (event.type !== "pointerup" || !press || press.target.closest(PRESSABLE)) return;
    const now = { x: event.clientX, y: event.clientY, time: event.timeStamp };
    const last = lastPress;
    lastPress = now;
    if (!last || now.time - last.time > DOUBLE_TIME) return;
    if (Math.hypot(now.x - last.x, now.y - last.y) > DOUBLE_REACH) return;
    lastPress = null;
    if (view.zoom <= 1) actions.zoomTo(DOUBLE_ZOOM, placeUnder(view, now));
    else if (settings.actualSize) actions.zoomTo(1, placeUnder(view, now));
    else actions.fit();
  };
  const onLostCapture = (event: PointerEvent) => {
    // A finger is held by what it touched until the frame takes it: that loss is none of ours.
    if (event.target === frame || event.target === frame?.ownerDocument) letGo(event);
  };
  const onSelectStart = (event: Event) => {
    // Nor does the second press of a double one mark the word under it.
    const isSecond = lastPress !== null && event.timeStamp - lastPress.time < DOUBLE_TIME;
    if ((mayDrag() || isSecond) && !press?.target.closest(EDITABLE)) event.preventDefault();
  };
  // On the page and not on the frame, which a quick hand leaves with its first move.
  const listen = (on: boolean) => {
    const page = frame?.ownerDocument;
    const change = on ? "addEventListener" : "removeEventListener";
    page?.[change]("pointermove", onPointerMove as EventListener);
    page?.[change]("pointerup", letGo as EventListener);
    page?.[change]("pointercancel", letGo as EventListener);
    page?.[change]("lostpointercapture", onLostCapture as EventListener);
    page?.[change]("selectstart", onSelectStart);
  };
  const release = () => {
    pointers.clear();
    listen(false);
    // A press that moved nothing leaves alone what goes on: a glide that its own button began.
    if (!moved) return;
    grip = null;
    settings.onDrag(false);
    rest();
  };

  const attach = (element: HTMLElement) => {
    detach?.();
    frame = element;
    const active = { passive: false };
    const gestures = ["gesturestart", "gesturechange", "gestureend"];
    // By hand: React listens to the wheel passively, and could not keep the page from zooming.
    element.addEventListener("wheel", onWheel, active);
    element.addEventListener("touchmove", onTouchMove, active);
    for (const name of gestures) element.addEventListener(name, onSafariGesture, active);
    const unobserve = observeSize(
      element,
      (size) => {
        // Hidden: it comes back as it was.
        if (!isSize(size)) return;
        room = { width: size.width, height: size.height };
        settings.onRoom(room);
        keepWithin();
      },
      { box: "content-box" },
    );
    detach = () => {
      // Before the hand is let go, so that nobody is told of a view any more.
      stop();
      room = null;
      before = null;
      release();
      if (content) content.style.willChange = "";
      unobserve();
      element.removeEventListener("wheel", onWheel);
      element.removeEventListener("touchmove", onTouchMove);
      for (const name of gestures) element.removeEventListener(name, onSafariGesture);
      frame = null;
      detach = null;
    };
  };

  let given: HTMLElement | null = null;
  return {
    actions,
    /** Takes what a render says. */
    update(next: Settings, shown: PanZoomView) {
      const isNew = settings !== undefined && !sameLimits(settings, next);
      settings = next;
      if (next.controlled) view = shown;
      if (next.disabled && grip) release();
      write();
      if (isNew) keepWithin();
    },
    frameRef(element: HTMLElement | null) {
      given = element;
      if (element) {
        if (element !== frame) attach(element);
        return;
      }
      // Only when it is really gone: joined with a ref of somebody else's in a new function, React
      // gives null and the same element at every render, also in the middle of a drag.
      queueMicrotask(() => {
        if (!given) detach?.();
      });
    },
    contentRef(element: HTMLElement | SVGElement | null) {
      content = element;
    },
    onPointerDown(event: ReactPointerEvent<HTMLElement>) {
      const target = event.target as Element;
      clearTimeout(pressing);
      pressing = setTimeout(() => {
        pressing = undefined;
      });
      if (settings.disabled || event.defaultPrevented || event.button !== 0) return;
      // React's events also come up from a popup that belongs to the content and stands elsewhere.
      if (!event.currentTarget.contains(target)) return;
      const byFinger = event.pointerType !== "mouse";
      if (target.closest(byFinger ? SLIDING : EDITABLE)) return;
      if (!measured()) return;
      // Left over from a finger whose end nobody told us about.
      if (event.isPrimary && pointers.size > 0) release();
      if (pointers.size > 1) return;
      const at = { x: event.clientX, y: event.clientY };
      pointers.set(event.pointerId, { ...at });
      if (pointers.size === 1) {
        moved = false;
        clearTimeout(swallow);
        swallow = undefined;
        press = { ...at, byFinger, target };
        listen(true);
      } else take("pinch");
    },
    onClickCapture(event: MouseEvent<HTMLElement>) {
      if (swallow === undefined) return;
      event.preventDefault();
      event.stopPropagation();
    },
    onDragStart(event: DragEvent<HTMLElement>) {
      // The browser's own way to drag a picture or a link away would end ours.
      if (mayDrag()) event.preventDefault();
    },
    onKeyDown(event: KeyboardEvent<HTMLElement>) {
      // Not from a control inside, and not the browser's own keys, such as Ctrl and plus.
      if (settings.disabled || event.target !== event.currentTarget) return;
      if (event.altKey || event.ctrlKey || event.metaKey || !measured()) return;
      const { width, height } = room as Size;
      const arrows: Record<string, Point> = {
        ArrowLeft: { x: -width, y: 0 },
        ArrowRight: { x: width, y: 0 },
        ArrowUp: { x: 0, y: -height },
        ArrowDown: { x: 0, y: height },
      };
      const arrow = arrows[event.key];
      if (arrow) {
        // Nothing to move: then the arrows scroll the page, as everywhere.
        if (!canDrag(settings, room, view.zoom, false)) return;
        actions.panBy(arrow.x * KEY_MOVE, arrow.y * KEY_MOVE);
      } else if (event.key === "+" || event.key === "=") actions.zoomBy(KEY_ZOOM);
      else if (event.key === "-" || event.key === "_") actions.zoomBy(1 / KEY_ZOOM);
      else if (event.key === "0") actions.fit();
      else return;
      event.preventDefault();
    },
    /** The frame never scrolls, so what Tab reaches out of view has to be moved into it. */
    onFocus({ target }: FocusEvent<HTMLElement>) {
      // Buttons that lie over the content, in the same frame, don't move with it.
      if (target === content || !content?.contains(target)) return;
      // What a press gave the focus to is where somebody was looking.
      if (pressing !== undefined || !target.matches(":focus-visible") || !measured()) return;
      const box = target.getBoundingClientRect();
      const start = placeUnder(view, { x: box.left, y: box.top });
      const end = placeUnder(view, { x: box.right, y: box.bottom });
      const from = goal ?? view;
      const one = atOne();
      const along = (at: number, first: number, last: number, size: number, space: number) => {
        const half = space / (2 * size * from.zoom);
        if (first >= at - half && last <= at + half) return at;
        const reach = half - FOCUS_ROOM / (size * from.zoom);
        // Of what is larger than the frame, the beginning.
        return Math.min(Math.max(at, last - reach), first + reach);
      };
      const { width, height } = room as Size;
      const to = {
        x: along(from.x, start.x, end.x, one.width, width),
        y: along(from.y, start.y, end.y, one.height, height),
        zoom: from.zoom,
      };
      if (same(to, from) && !glide) return;
      go(to);
      // The browser scrolls the page to where it was, which can be far from the frame: before this, or in Safari
      // up to some frames after it.
      const stay = () => frame?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
      requestAnimationFrame(stay);
      window.addEventListener("scroll", stay, true);
      setTimeout(() => {
        window.removeEventListener("scroll", stay, true);
        stay();
      }, GLIDE);
    },
  };
}

/**
 * Moves and enlarges what is in a frame: by mouse, finger, pinch, wheel and keys, and by the functions it
 * returns, for buttons. Zooming keeps the place under the pointer where it is, and a frame that changes
 * its size keeps its middle. The first view is right on a server too, before anything is measured.
 */
export function usePanZoom({
  content,
  view: given,
  defaultView,
  onViewChange,
  onViewCommitted,
  minZoom = 1,
  maxZoom = 8,
  actualSize = false,
  bounds = "cover",
  wheel = "with-ctrl",
  disabled = false,
}: UsePanZoomOptions): UsePanZoomReturn {
  const still = useReducedMotion();
  const [own, setOwn] = useState(given ?? defaultView ?? WHOLE);
  const [room, setRoom] = useState<Size | null>(null);
  const [dragging, setDragging] = useState(false);
  const view = given ?? own;
  const [mover] = useState(() => createMover(view));

  const settings: Settings = {
    content,
    minZoom,
    maxZoom,
    actualSize,
    bounds,
    wheel,
    disabled,
    still,
    controlled: given !== undefined,
    onShow(next) {
      // Also when somebody else keeps the view: the render that follows puts back what they refuse.
      setOwn(next);
      onViewChange?.(next);
    },
    onRest: (next) => onViewCommitted?.(next),
    onRoom: setRoom,
    onDrag: setDragging,
  };
  useBrowserLayoutEffect(() => mover.update(settings, view));

  const byFinger = !disabled && canDrag(settings, room, view.zoom, true);
  const byMouse = !disabled && canDrag(settings, room, view.zoom, false);
  const known = isSize(content);
  const size = (own: number, other: number, [along, across]: [string, string]) => {
    if (!known) return `100${along}`;
    return actualSize
      ? `${own}px`
      : `min(100${along}, ${Number(((100 * own) / other).toFixed(4))}${across})`;
  };

  return {
    view,
    dragging,
    frameRef: mover.frameRef,
    frameProps: {
      tabIndex: disabled ? undefined : 0,
      style: {
        position: "relative",
        // Not hidden: that would still scroll, when the focus goes to something out of view.
        overflow: "clip",
        // The content's size is counted from the frame's, without a script.
        containerType: "size",
        cursor: byMouse ? (dragging ? "grabbing" : "grab") : undefined,
        // A finger can always scroll past what isn't enlarged.
        touchAction: disabled ? undefined : byFinger ? "none" : "pan-y",
      },
      onPointerDown: mover.onPointerDown,
      onClickCapture: mover.onClickCapture,
      onDragStart: mover.onDragStart,
      onKeyDown: mover.onKeyDown,
      onFocus: mover.onFocus,
    },
    contentRef: mover.contentRef,
    contentProps: {
      style: {
        position: "absolute",
        left: "50%",
        top: "50%",
        width: size(content.width, content.height, ["cqw", "cqh"]),
        height: size(content.height, content.width, ["cqh", "cqw"]),
        maxWidth: "none",
        maxHeight: "none",
        transform: transformOf(view),
      },
    },
    ...mover.actions,
  };
}
