"use client";

import { type RefObject, useCallback, useEffect, useRef } from "react";
import { useAttach } from "./use-attach.js";
import { useReducedMotion } from "./use-reduced-motion.js";

export interface PointerFrame {
  /** Where the light is, in px from the top left corner of the element's border box. */
  x: number;
  y: number;
  /** 0 at rest, 1 while followed. With `damping` below 1 it overshoots both ends a little. */
  presence: number;
  /** The element's box in the viewport. A new object each time it is measured. */
  box: { left: number; top: number; width: number; height: number };
}

/**
 * Elements that share one light. Each entry says how far a viewport point is from that element at
 * rest: 0 inside it, `Infinity` beyond its reach.
 */
export type PointerRivals = Map<Element, (x: number, y: number) => number>;

export interface PointerFollowOptions {
  /** How far outside the element following begins, in px. Default `0`. */
  reach?: number | undefined;
  /** Damping ratio of `presence`: 1 settles without overshoot, less springs past. Default `1`. */
  damping?: number | undefined;
  /** Use the pointer's position as it is, without a spring. Default `false`. */
  direct?: boolean | undefined;
  /**
   * Also follow the element inside that has visible keyboard focus. The one that is followed has to
   * be positioned, because places are counted from it. Default `false`.
   */
  focus?: boolean | undefined;
  /** Only the nearest of the elements that share this map follows. Keep it at module level. */
  rivals?: PointerRivals | undefined;
  /** Asked on every move that is near enough. `"hold"` ignores the move, `"release"` lets go. */
  answer?: ((event: PointerEvent) => "follow" | "hold" | "release") | undefined;
}

interface Spring {
  x: number;
  v: number;
}

/** One damped spring. Steps of at most 1/240 s, so it moves the same at 60 Hz and 144 Hz. */
function step(s: Spring, target: number, rate: number, damping: number, dt: number): void {
  const n = Math.max(1, Math.ceil(dt * 240));
  const h = dt / n;
  for (let i = 0; i < n; i++) {
    s.v += (rate * rate * (target - s.x) - 2 * damping * rate * s.v) * h;
    s.x += s.v * h;
  }
}

/**
 * Follows a mouse or pen over (or near) an element and calls `apply` once a frame until it has
 * settled. `apply` writes custom properties itself, so nothing renders while the pointer moves.
 * Attaches nothing under reduced motion; `data-following` marks the element while it does.
 */
export function usePointerFollow(
  ref: RefObject<HTMLElement | null>,
  apply: (frame: PointerFrame) => void,
  {
    reach = 0,
    damping = 1,
    direct = false,
    focus = false,
    rivals,
    answer,
  }: PointerFollowOptions = {},
): void {
  const reduced = useReducedMotion();
  const latest = useRef({ apply, answer });
  useEffect(() => {
    latest.current = { apply, answer };
  });

  const attach = useCallback(
    (el: HTMLElement) => {
      if (reduced) return undefined;

      // Its own ones: a portal may have drawn it into another window, or a shadow root may hold it.
      const page = el.ownerDocument;
      const view = page.defaultView ?? window;
      const root = () => el.getRootNode() as Document | ShadowRoot;

      const x: Spring = { x: 0, v: 0 };
      const y: Spring = { x: 0, v: 0 };
      const p: Spring = { x: 0, v: 0 };
      let tx = 0; // Where the light should be, and whether it should show.
      let ty = 0;
      let tp = 0;
      let cx = 0; // The pointer where it was last followed, in viewport pixels.
      let cy = 0;
      let source: "pointer" | "focus" = "pointer";
      let gliding = false;
      let box: PointerFrame["box"] | undefined;
      let readAt = 0;
      let placed = "";
      let dirty = true;
      let frame = 0;
      let last = 0;
      let unwatch = () => {};

      /** Where layout has put the element. Turning the element itself changes none of it. */
      const place = () => {
        const r = el.parentElement?.getBoundingClientRect();
        return `${r?.left},${r?.top},${el.offsetLeft},${el.offsetTop},${el.offsetWidth},${el.offsetHeight}`;
      };
      const measure = () => {
        const r = el.getBoundingClientRect();
        placed = place();
        readAt = performance.now();
        dirty = false;
        box = { left: r.left, top: r.top, width: r.width, height: r.height };
        return box;
      };
      /**
       * Whether the box has to be read again while it is followed: no event says that something above
       * it has grown. Of an element that the effect turns, only when layout has moved it, because its
       * edge may have leant away from under the pointer.
       */
      const moved = () => {
        readAt = performance.now();
        return getComputedStyle(el).transform === "none" || place() !== placed;
      };
      /** How far a viewport point is from the box at rest: 0 inside it, Infinity beyond its reach. */
      const gap = (px: number, py: number) => {
        if (!box?.width) return Infinity;
        const dx = Math.max(box.left - px, 0, px - box.left - box.width);
        const dy = Math.max(box.top - py, 0, py - box.top - box.height);
        return dx > reach || dy > reach ? Infinity : Math.hypot(dx, dy);
      };
      const distance = (px: number, py: number) => {
        // A rival may ask before this element has heard the same move itself.
        if (dirty || !box) measure();
        return gap(px, py);
      };
      const holds = (target: EventTarget | null | undefined) =>
        target instanceof view.Node && el.contains(target);
      /**
       * Another element that shares the light is nearer. In a tie it goes to the one the pointer is
       * really over, then to the last in the map: the one that has the light, or had it last.
       */
      const beaten = (px: number, py: number, own: number, over: EventTarget | undefined) => {
        let after = false;
        for (const [other, its] of rivals ?? []) {
          if (other === el) {
            after = true;
            continue;
          }
          const far = its(px, py);
          if (far < own) return true;
          if (far > own || far === Infinity) continue;
          const covers = over instanceof view.Node && other.contains(over);
          if (covers === holds(over) ? after : covers) return true;
        }
        return false;
      };
      const focused = (): HTMLElement | undefined => {
        const target = focus ? root().activeElement : null;
        return target instanceof view.HTMLElement &&
          el.contains(target) &&
          target.matches(":focus-visible")
          ? target
          : undefined;
      };
      /** Turns the pointer or the focused element into a target inside the box. */
      const locate = (from: PointerFrame["box"]) => {
        if (source === "pointer") {
          tx = cx - from.left;
          ty = cy - from.top;
          return;
        }
        const target = focused();
        if (!target) {
          // Taken off the page: not every browser sends a focusout for that.
          release();
          return;
        }
        // Offsets leave transforms out, so an effect that moves the target can't chase itself. They
        // leave scrolling out too.
        tx = target.offsetWidth / 2;
        ty = target.offsetHeight / 2;
        if (target === el) return;
        tx += el.clientLeft;
        ty += el.clientTop;
        let next: Element | null = target; // The next one whose offsets count.
        let lifted = false; // Out of the flow, so what scrolls below `next` doesn't move it.
        for (let n: HTMLElement | null = target; n && n !== el; n = n.parentElement) {
          if (n === next) {
            tx += n.offsetLeft;
            ty += n.offsetTop;
            next = n.offsetParent;
            lifted = /absolute|fixed/.test(getComputedStyle(n).position);
          }
          const parent: HTMLElement | null = n.parentElement;
          if (!parent || (lifted && parent !== next)) continue;
          tx -= parent.scrollLeft;
          ty -= parent.scrollTop;
        }
      };
      const tick = (now: number) => {
        const dt = last ? Math.min((now - last) / 1000, 0.05) : 1 / 60;
        last = now;
        let current = box;
        if (dirty || !current) {
          current = measure();
          // Scrolled out from under a still pointer: no pointermove will say so.
          const left = tp && source === "pointer" && gap(cx, cy) === Infinity;
          if (left && !holds(root().elementFromPoint?.(cx, cy))) drop();
          else locate(current);
        }
        if (gliding) {
          step(x, tx, 26, 1, dt);
          step(y, ty, 26, 1, dt);
        } else {
          x.x = tx;
          y.x = ty;
          x.v = y.v = 0;
        }
        step(p, tp, tp ? 20 : 16, damping, dt);
        const still =
          Math.abs(x.x - tx) < 0.1 &&
          Math.abs(y.x - ty) < 0.1 &&
          Math.abs(x.v) + Math.abs(y.v) < 2 &&
          Math.abs(p.x - tp) < 0.002 &&
          Math.abs(p.v) < 0.02;
        if (still) {
          x.x = tx;
          y.x = ty;
          p.x = tp;
          x.v = y.v = p.v = 0;
        }
        // Asked for first, so that an `apply` that unmounts the component cancels it.
        frame = still ? 0 : requestAnimationFrame(tick);
        latest.current.apply({ x: x.x, y: y.x, presence: p.x, box: current });
      };
      const wake = () => {
        if (frame) return;
        last = 0;
        frame = requestAnimationFrame(tick);
      };
      const aim = (from: PointerFrame["box"], glide: boolean) => {
        // Nothing showing yet: begin at the target, so the light never flies in from its last place.
        const fresh = tp === 0 && p.x < 0.05;
        locate(from);
        tp = 1;
        gliding = glide && !fresh;
        if (fresh) {
          x.x = tx;
          y.x = ty;
          x.v = y.v = 0;
        }
        wake();
      };
      const toFocus = () => {
        if (!focused()) return false;
        source = "focus";
        aim(measure(), true);
        watch();
        return true;
      };
      /** Unlike a pointer, the focus sends nothing when its element is moved or taken away. */
      const watch = () => {
        unwatch();
        const changes = new MutationObserver(stale);
        // Not `style`, which `apply` writes in every frame.
        const attributeFilter = ["class", "hidden"];
        changes.observe(el, {
          subtree: true,
          childList: true,
          characterData: true,
          attributeFilter,
        });
        const sizes = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(stale);
        sizes?.observe(el);
        unwatch = () => {
          changes.disconnect();
          sizes?.disconnect();
        };
      };
      const release = () => {
        unwatch();
        if (!tp) return;
        tp = 0;
        wake();
      };

      const move = (event: PointerEvent) => {
        if (event.pointerType === "touch") return;
        let current = box;
        const old = performance.now() - readAt > 250;
        const again = tp ? old && moved() : old || event.type === "pointerenter";
        if (dirty || !current || again) current = measure();
        const { clientX: px, clientY: py } = event;
        // The first of the path: outside a shadow root the target is its host.
        const over = event.composedPath()[0];
        const own = gap(px, py);
        // The box at rest decides, not the browser's hit test alone: an edge that tilts away from
        // under the pointer is not a leave.
        const here = own < Infinity || holds(over);
        const reply =
          here && !beaten(px, py, own, over)
            ? (latest.current.answer?.(event) ?? "follow")
            : "release";
        if (reply === "hold") return;
        if (reply === "release") {
          drop();
          return;
        }
        // Not on "hold": the next scroll comes back to this place.
        cx = px;
        cy = py;
        source = "pointer";
        unwatch();
        if (rivals) {
          rivals.delete(el);
          rivals.set(el, distance);
        }
        aim(current, !direct);
        // Adding the same listener again changes nothing.
        if (!reach) view.addEventListener("pointermove", move, { passive: true });
      };
      // No pointerenter comes for a pointer that was already inside, so a move there starts it too.
      const start = (event: PointerEvent) => {
        if (!tp || source === "focus") move(event);
      };
      /** The pointer is gone. The light goes out, or to what has the focus. */
      const drop = () => {
        if (!reach) view.removeEventListener("pointermove", move);
        if (source === "pointer" && !toFocus()) release();
      };
      const out = (event: PointerEvent) => {
        // No related target: the pointer left the window.
        if (!event.relatedTarget && event.pointerType !== "touch") drop();
      };
      // Wherever it goes. Where it shows again inside, focusin follows before the next frame does.
      const focusOut = () => {
        if (source === "focus") release();
      };
      const stale = () => {
        dirty = true;
        if (tp) wake();
      };

      rivals?.set(el, distance);
      if (reach) view.addEventListener("pointermove", move, { passive: true });
      else {
        el.addEventListener("pointerenter", move);
        el.addEventListener("pointermove", start, { passive: true });
      }
      page.addEventListener("pointerout", out);
      if (focus) {
        el.addEventListener("focusin", toFocus);
        el.addEventListener("focusout", focusOut);
      }
      view.addEventListener("scroll", stale, { passive: true, capture: true });
      view.addEventListener("resize", stale);
      el.setAttribute("data-following", "");
      if (focus) toFocus(); // Something inside may have had the focus before this ran.

      return () => {
        view.removeEventListener("pointermove", move);
        el.removeEventListener("pointerenter", move);
        el.removeEventListener("pointermove", start);
        page.removeEventListener("pointerout", out);
        el.removeEventListener("focusin", toFocus);
        el.removeEventListener("focusout", focusOut);
        view.removeEventListener("scroll", stale, { capture: true });
        view.removeEventListener("resize", stale);
        unwatch();
        rivals?.delete(el);
        cancelAnimationFrame(frame);
        if (box) latest.current.apply({ x: tx, y: ty, presence: 0, box });
        el.removeAttribute("data-following");
      };
    },
    [reach, damping, direct, focus, rivals, reduced],
  );
  useAttach(ref, attach);
}
