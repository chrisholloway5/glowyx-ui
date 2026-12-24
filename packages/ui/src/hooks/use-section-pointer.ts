"use client";

import { type RefObject, useCallback, useEffect, useRef } from "react";
import { useAttach } from "./use-attach.js";

export interface SectionPointerHandlers {
  /** A mouse or pen is over the section, or the section has moved under it. Once a frame at most. */
  onMove?: ((x: number, y: number) => void) | undefined;
  /** Somebody pressed in the section, with a finger, a pen or the main button of a mouse. */
  onPress?: ((x: number, y: number) => void) | undefined;
  /** The mouse or pen has left the section or the window, a touch began, or `active` ended. */
  onLeave?: (() => void) | undefined;
}

interface Point {
  x: number;
  y: number;
}

/**
 * Tells a background where the pointer is in the section it lies behind. The background lets every
 * event through, so it is the section that is listened to: the Backdrop around it, or else its parent.
 *
 * Places are CSS pixels from the top left corner of `rootRef`'s box, as on a canvas, with any scale
 * taken out. What lies over the section through a portal, such as a dialog, doesn't count. While
 * `active` is false nothing is attached: pass `running && !reduced`. For decoration only, since a
 * keyboard has no match for it.
 */
export function useSectionPointer(
  rootRef: RefObject<HTMLElement | null>,
  handlers: SectionPointerHandlers,
  active: boolean,
): void {
  const latest = useRef(handlers);
  useEffect(() => {
    latest.current = handlers;
  });

  const attach = useCallback(
    (root: HTMLElement) => {
      const section = root.closest<HTMLElement>('[data-slot="backdrop"]') ?? root.parentElement;
      if (!active || !section) return undefined;

      /** The pointer's last place in the window, while it is over the section. */
      let point: Point | null = null;
      /** Whether onMove has been called since the last onLeave. */
      let inside = false;
      let presses: Point[] = [];
      let frame = 0;

      const leave = () => {
        if (!inside) return;
        inside = false;
        latest.current.onLeave?.();
      };
      const gone = () => {
        point = null;
        leave();
      };
      const tick = () => {
        frame = 0;
        const box = root.getBoundingClientRect();
        /** A place in the window as one in the box, or null outside it. */
        const placed = ({ x, y }: Point): Point | null => {
          if (x < box.left || x >= box.right || y < box.top || y >= box.bottom) return null;
          // offsetWidth knows no transform, the rectangle does.
          return {
            x: ((x - box.left) * root.offsetWidth) / box.width,
            y: ((y - box.top) * root.offsetHeight) / box.height,
          };
        };
        const at = point && placed(point);
        if (at) {
          inside = true;
          latest.current.onMove?.(at.x, at.y);
        } else {
          leave();
        }
        const pressed = presses;
        presses = [];
        for (const press of pressed) {
          const at = placed(press);
          if (at) latest.current.onPress?.(at.x, at.y);
        }
      };
      const wake = () => {
        frame ||= requestAnimationFrame(tick);
      };

      const move = (event: PointerEvent) => {
        if (event.pointerType === "touch") return;
        point = { x: event.clientX, y: event.clientY };
        wake();
      };
      const press = (event: PointerEvent) => {
        if (event.button !== 0) return;
        presses.push({ x: event.clientX, y: event.clientY });
        wake();
      };
      // Anywhere in the window: whoever takes to a finger has let go of the mouse.
      const touch = (event: PointerEvent) => {
        if (event.pointerType === "touch") gone();
      };
      const left = (event: PointerEvent) => {
        if (event.pointerType !== "touch") gone();
      };
      // The page moved under a pointer that is still: no event says where it is now.
      const shifted = () => {
        if (point) wake();
      };

      // On the way down, so that a control that keeps its events to itself is heard as well.
      const early = { capture: true, passive: true };
      section.addEventListener("pointermove", move, early);
      section.addEventListener("pointerdown", press, early);
      // It doesn't bubble: on the way down the section would hear it from everything inside.
      section.addEventListener("pointerenter", move, { passive: true });
      section.addEventListener("pointerleave", left, { passive: true });
      window.addEventListener("pointerdown", touch, early);
      window.addEventListener("scroll", shifted, early);
      window.addEventListener("resize", shifted, { passive: true });

      return () => {
        section.removeEventListener("pointermove", move, early);
        section.removeEventListener("pointerdown", press, early);
        section.removeEventListener("pointerenter", move);
        section.removeEventListener("pointerleave", left);
        window.removeEventListener("pointerdown", touch, early);
        window.removeEventListener("scroll", shifted, early);
        window.removeEventListener("resize", shifted);
        cancelAnimationFrame(frame);
        gone();
      };
    },
    [active],
  );
  useAttach(rootRef, attach);
}
