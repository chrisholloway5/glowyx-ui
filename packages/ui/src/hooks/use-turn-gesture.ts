"use client";

import { type HTMLAttributes, type PointerEvent, useRef, useState } from "react";
import { usePointerDrag } from "./use-pointer-drag.js";

export interface TurnGesture {
  /** Where the pointer is, in degrees: 0 at the top, 90 at the right, below 360. */
  angle: number;
  /** How far it has turned since the press, in degrees: clockwise, and also beyond a full turn. */
  turned: number;
}

export interface TurnGestureEnd {
  turned: number;
  /**
   * Whether it was broken off: by Escape, by the browser, or because it was disabled or has gone. Put
   * back the value from before then.
   */
  canceled: boolean;
}

export interface UseTurnGestureOptions {
  /** Called when a press begins, before the first `onTurn`. */
  onStart?: (() => void) | undefined;
  /** Called where the press is and wherever it goes, but not close to the middle. */
  onTurn: (turn: TurnGesture) => void;
  /** Called once for every `onStart`. */
  onEnd?: ((end: TurnGestureEnd) => void) | undefined;
  /** Default `false`. */
  disabled?: boolean | undefined;
}

export interface UseTurnGestureReturn {
  /** For the element that is turned. Its middle is the axis. */
  turnProps: Pick<HTMLAttributes<HTMLElement>, "onPointerDown" | "onMouseDown" | "style">;
  /** Whether it is being turned. */
  turning: boolean;
}

/** So close to the middle, in px, a tremble would be half a turn. */
const CLOSE = 8;

/**
 * Follows a finger, pen or mouse round the middle of an element, for a knob, a dial or a wheel. It
 * counts on over the top, and beyond a full turn.
 *
 * It is only a pointer's half of a control: give the element `role="slider"`, a value and keys.
 */
export function useTurnGesture({
  onStart,
  onTurn,
  onEnd,
  disabled,
}: UseTurnGestureOptions): UseTurnGestureReturn {
  const [turning, setTurning] = useState(false);
  const press = useRef<{ element: Element; angle?: number; turned: number } | null>(null);

  const { onPointerDown, ...props } = usePointerDrag({
    disabled,
    touch: "claim",
    onStart: () => {
      setTurning(true);
      onStart?.();
    },
    onMove: ({ event }) => {
      const now = press.current;
      if (!now) return;
      // An element that turns keeps its middle.
      const box = now.element.getBoundingClientRect();
      const x = event.clientX - box.left - box.width / 2;
      const y = event.clientY - box.top - box.height / 2;
      if (Math.hypot(x, y) < CLOSE) return;
      const angle = ((Math.atan2(x, -y) * 180) / Math.PI + 360) % 360;
      // The shorter way round: from 359 to 1 it is 2.
      now.turned += ((angle - (now.angle ?? angle) + 540) % 360) - 180;
      now.angle = angle;
      onTurn({ angle, turned: now.turned });
    },
    onEnd: ({ canceled }) => {
      setTurning(false);
      onEnd?.({ turned: press.current?.turned ?? 0, canceled });
    },
  });

  return {
    turnProps: {
      ...props,
      ...(onPointerDown && {
        onPointerDown: (event: PointerEvent<HTMLElement>) => {
          // A second finger doesn't begin anew.
          if (!turning) press.current = { element: event.currentTarget, turned: 0 };
          onPointerDown(event);
        },
      }),
    },
    turning,
  };
}
