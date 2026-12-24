"use client";

import { cn } from "cn";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useRef,
} from "react";
import { statusChip, statusClasses } from "../../lib/status-styles.js";
import {
  dismissToast,
  newToastId,
  showToast,
  ToastClockContext,
  type ToastOptions,
  type ToastProgressCell,
} from "../../lib/toast-store.js";

export type ToastProgressOptions = Omit<ToastOptions, "timeout" | "showTimer">;

export interface ToastProgressErrorOptions extends ToastOptions {
  /** Shows a button that runs this. Call `update(0)` in it, and the same toast goes on. */
  retry?: (() => void) | undefined;
  /** The words on that button. Default `"Try again"`. */
  retryLabel?: ReactNode | undefined;
}

export interface ToastProgressHandle {
  id: string;
  /**
   * How far it is, from 0 to 100, or `null` for a length nobody knows, with another line of detail if
   * you like. Call it as often as you want: the toast draws ten figures a second at most. After
   * `error()` it begins again. After `success()` it does nothing, since a figure may come late.
   */
  update(percent: number | null, description?: ReactNode): void;
  /** Ends it well, in the same toast. It is read out, and goes away as other toasts do. */
  success(title: ReactNode, options?: ToastOptions): void;
  /** Ends it badly, in the same toast. It is read out at once. */
  error(title: ReactNode | Error, options?: ToastProgressErrorOptions): void;
  dismiss(): void;
}

/**
 * One toast for one task, from its beginning to its end. It stays until the task has ended, also when
 * the Toaster goes and another comes. If somebody closes it, only the end is shown again.
 */
export function toastProgress(
  title: ReactNode,
  { progress = 0, id = newToastId(), ...options }: ToastProgressOptions = {},
): ToastProgressHandle {
  let cell: ToastProgressCell | undefined;
  let isDone = false;
  const begin = (percent: number | null, description: ToastOptions["description"]) => {
    showToast(title, { ...options, description, progress: percent, id }, "loading", {
      keep: true,
      onProgress: (made) => {
        cell = made;
      },
    });
  };
  const end = (
    status: "success" | "error",
    text: ReactNode | Error,
    how: ToastOptions | undefined,
  ) => {
    cell = undefined;
    showToast(text, { ...how, id }, status);
  };
  begin(progress, options.description);

  return {
    id,
    update(percent, description) {
      if (isDone) return;
      if (cell) cell.set({ value: percent, ...(description != null && { description }) });
      else begin(percent, description ?? options.description);
    },
    success(text, how) {
      isDone = true;
      end("success", text, how);
    },
    error: (text, { retry, retryLabel = "Try again", ...how } = {}) =>
      end("error", text, retry ? { action: { label: retryLabel, onClick: retry }, ...how } : how),
    dismiss: () => dismissToast(id),
  };
}

/** Lets an animation run beside the toast's own clock, which stops while somebody is with the toasts. */
function useClockAnimation(
  element: RefObject<Element | null>,
  frames: Keyframe[],
): { timeout: number } | null {
  const clock = useContext(ToastClockContext);
  const animation = useRef<Animation | undefined>(undefined);
  const { timeout, turn, running } = clock ?? {};

  // Not a CSS animation: one of those begins anew when a toast that the limit has hidden comes back.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the frames never change, and a turn starts it anew
  useEffect(() => {
    // Not every environment can animate (jsdom, for one).
    if (!timeout || !element.current?.animate) return;
    const started = element.current.animate(frames, { duration: timeout, fill: "both" });
    animation.current = started;
    return () => started.cancel();
    // eslint-disable-next-line -- the frames never change, and a turn starts it anew
  }, [timeout, turn]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new animation has to be told as well
  useEffect(() => {
    // The toast is on its way out by then, and play() would begin again.
    if (animation.current?.playState === "finished") return;
    if (running) animation.current?.play();
    else animation.current?.pause();
  }, [running, timeout, turn]);

  return clock;
}

export interface ToastTimerOwnProps {
  /**
   * A line along the lower edge of the toast, or a ring to give to `icon`, with what you put into it in
   * the middle. Default `"line"`.
   */
  shape?: "line" | "ring" | undefined;
}
export type ToastTimerProps = ToastTimerOwnProps & ComponentPropsWithoutRef<"span">;

const lineFrames: Keyframe[] = [{ transform: "scaleX(1)" }, { transform: "scaleX(0)" }];
// Along a circle that starts at the top and goes clockwise, this uncovers it from its end: the ring
// runs down against the clock.
const ringFrames: Keyframe[] = [{ strokeDashoffset: "0" }, { strokeDashoffset: "100" }];

/**
 * The time a toast has left, as a picture. It stops when the toast's own clock does. `showTimer` puts
 * one into a toast. It draws nothing outside a toast, in a toast that stays, or with reduced motion.
 */
export const ToastTimer = forwardRef<HTMLSpanElement, ToastTimerProps>(function ToastTimer(
  { shape = "line", className, children, ...props },
  ref,
) {
  const line = useRef<HTMLSpanElement>(null);
  const ring = useRef<SVGCircleElement>(null);
  const isRing = shape === "ring";
  const clock = useClockAnimation(isRing ? ring : line, isRing ? ringFrames : lineFrames);

  if (isRing) {
    return (
      <span
        ref={ref}
        data-slot="toast-timer"
        aria-hidden="true"
        className={cn(
          statusChip,
          statusClasses.default,
          "relative [&>svg:not([data-slot])]:size-3",
          className,
        )}
        {...props}
      >
        {clock && (
          <svg
            data-slot="toast-timer-ring"
            aria-hidden="true"
            viewBox="0 0 28 28"
            fill="none"
            strokeWidth="2"
            className="pointer-events-none absolute -inset-0.5 size-7! -rotate-90 motion-reduce:hidden print:hidden"
          >
            <circle
              ref={ring as RefObject<SVGCircleElement>}
              data-slot="toast-timer-mark"
              cx="14"
              cy="14"
              r="13"
              pathLength="100"
              strokeDasharray="100"
              className="stroke-primary forced-colors:stroke-[Highlight]"
            />
          </svg>
        )}
        {children}
      </span>
    );
  }
  if (!clock) return null;
  return (
    <span
      ref={ref}
      data-slot="toast-timer"
      aria-hidden="true"
      // As large as the toast, so that its round corners cut the ends of the line.
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit] text-input motion-reduce:hidden print:hidden",
        className,
      )}
      {...props}
    >
      <span
        ref={line as RefObject<HTMLSpanElement>}
        data-slot="toast-timer-mark"
        className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-current forced-colors:bg-[Highlight] rtl:origin-right"
      />
    </span>
  );
});
