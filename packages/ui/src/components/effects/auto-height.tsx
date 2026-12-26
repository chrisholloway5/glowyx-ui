"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import type { UseRenderComponentProps } from "@base-ui/react/use-render";
import { cn } from "cn";
import { forwardRef, useCallback, useRef } from "react";
import { useAttach } from "../../hooks/use-attach.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useRender } from "../../hooks/use-render.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { safeSeconds } from "../../lib/effect-numbers.js";

export interface AutoHeightOwnProps {
  /** How long a move takes, in seconds. `0` for none. Default `0.25`. */
  duration?: number | undefined;
  /**
   * `"y"` follows the height; the width is that of the page around it. `"both"` is as wide as its
   * content, as in a toolbar, and follows the width too. Default `"y"`.
   */
  axis?: "y" | "both" | undefined;
  /**
   * Runs when the box has the size of its new content, also when it took it at once. Not for a panel
   * inside that opens at its own pace.
   */
  onSettled?: (() => void) | undefined;
}

export type AutoHeightProps = Omit<UseRenderComponentProps<"div">, "ref"> & AutoHeightOwnProps;

interface Size {
  width: number;
  height: number;
}

/** As CSS has it, before any transform, and in fractions of a pixel. Something hidden has no size. */
function sizeOf(element: HTMLElement): Size {
  const { width, height } = getComputedStyle(element);
  return { width: Number.parseFloat(width) || 0, height: Number.parseFloat(height) || 0 };
}

const near = (a: number, b: number) => Math.abs(a - b) < 0.5;

/** Whether a panel inside opens or closes by itself. The box then goes along with it, frame by frame. */
function growsByItself(content: HTMLElement): boolean {
  return content
    .getAnimations({ subtree: true })
    .some(
      ({ playState, effect }) =>
        playState === "running" &&
        effect instanceof KeyframeEffect &&
        effect
          .getKeyframes()
          .some((frame) =>
            ["height", "maxHeight", "gridTemplateRows"].some((name) => name in frame),
          ),
    );
}

/**
 * A box that grows and shrinks smoothly when what is in it changes. At rest its height is its
 * content's and nothing is cut off. To open and close something, take Collapsible.
 */
export const AutoHeight = forwardRef<HTMLElement, AutoHeightProps>(function AutoHeight(
  { duration = 0.25, axis = "y", onSettled, render, className, children, ...props },
  forwardedRef,
) {
  const ref = useRef<HTMLElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const time = useReducedMotion() ? 0 : safeSeconds(duration) * 1000;
  const both = axis === "both";
  const settled = useStableCallback(onSettled);

  const attach = useCallback(
    (box: HTMLElement) => {
      const content = inner.current;
      // Without these it is a plain box.
      if (!content || typeof box.animate !== "function" || typeof ResizeObserver !== "function")
        return;
      let rest = sizeOf(box);
      let room = 0;
      /** When a panel inside was last seen on its way. */
      let along = Number.NEGATIVE_INFINITY;
      let move: { animation: Animation; from: Size } | undefined;

      /** Lets the box have its content's size at once. */
      const release = () => {
        if (!move) return;
        move.animation.onfinish = null;
        move.animation.cancel();
        move = undefined;
        box.removeAttribute("data-moving");
        content.style.width = content.style.maxWidth = "";
      };

      const start = (from: Size, to: Size, at: CSSNumberish) => {
        box.setAttribute("data-moving", "");
        if (both) {
          // As wide as it will be, or its words would wrap anew in every frame.
          content.style.width = `${sizeOf(content).width}px`;
          content.style.maxWidth = "none";
        }
        const frame = ({ width, height }: Size) =>
          both ? { width: `${width}px`, height: `${height}px` } : { height: `${height}px` };
        const animation = box.animate([frame(from), frame(to)], {
          duration: time,
          easing: "cubic-bezier(0, 0, 0.2, 1)",
        });
        if (at) animation.currentTime = at;
        animation.onfinish = () => {
          release();
          settled();
        };
        move = { animation, from };
      };

      /** `changed` when the page put something else inside, and not only the room or a picture changed. */
      const look = (changed: boolean) => {
        const going = move;
        const at = going?.animation.currentTime ?? 0;
        const from = going ? sizeOf(box) : rest;
        const before = rest;
        const roomBefore = room;
        release();
        rest = sizeOf(box);
        room = both ? (box.parentElement?.clientWidth ?? 0) : rest.width;
        if (near(before.height, rest.height) && (!both || near(before.width, rest.width))) {
          // Still on its way to the same size.
          if (going) start(going.from, rest, at);
          return;
        }
        // Hidden before or now, or only the page around it is wider or narrower: no move, and no news
        // but the end of one that was on its way.
        if (!room || !roomBefore || (!changed && !near(room, roomBefore))) {
          if (going) settled();
          return;
        }
        if (!time || document.visibilityState === "hidden") settled();
        else if (growsByItself(content)) along = performance.now();
        // The last step of a panel comes when its own move is over.
        else if (changed || performance.now() - along > 100) start(from, rest, 0);
      };

      room = both ? (box.parentElement?.clientWidth ?? 0) : rest.width;
      // It hears of new content before the browser lays the page out, so what surrounds the box never
      // sees the size it is only on its way to. Pictures that load are for the other observer.
      const words = new MutationObserver(() => look(true));
      words.observe(content, { childList: true, characterData: true, subtree: true });
      const sizes = new ResizeObserver(() => look(false));
      sizes.observe(content);
      return () => {
        words.disconnect();
        sizes.disconnect();
        release();
      };
    },
    [both, time, settled],
  );
  useAttach(ref, attach);

  const own: Record<string, unknown> = {
    "data-glowyx-auto-height": "",
    className: cn(
      "glowyx",
      both
        ? "w-fit max-w-full data-moving:overflow-clip"
        : // Only the height moves, so rings and shadows at the sides stay whole.
          "data-moving:overflow-y-clip",
      className,
    ),
    children: (
      <div
        ref={inner}
        data-auto-height-content=""
        // A flow root, so that no margin of a child sticks out of the box.
        className={cn("glowyx flow-root", both && "w-max max-w-full")}
      >
        {children}
      </div>
    ),
  };

  return useRender({
    defaultTagName: "div",
    render,
    ref: [forwardedRef, ref],
    props: mergeProps<"div">(props, own),
  });
});
