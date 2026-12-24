import { cn } from "cn";
import { type ComponentPropsWithoutRef, forwardRef, useId } from "react";
import { type StateIconOwnProps, stateIconProps } from "../../lib/state-icon.js";
import { type Tone, toneRing } from "../../lib/tone-styles.js";

export interface TaskStatusIconOwnProps extends Omit<StateIconOwnProps, "on"> {
  /** How far the task is. Default `"idle"`. */
  state?: "idle" | "pending" | "success" | "warning" | "error" | "cancelled" | undefined;
  /**
   * How much of a pending task is done, from 0 to 1: the ring fills instead of turning. Left out, or
   * not a number, the ring turns.
   */
  value?: number | undefined;
  /** What a task that waits looks like: a ring, a dashed one, or nothing. Default `"ring"`. */
  idle?: "ring" | "dashed" | "none" | undefined;
  /** `solid` fills the circle of a task that has ended and cuts the mark out of it. Default `"line"`. */
  look?: "line" | "solid" | undefined;
  /** Uses the status colours. `false` keeps the colour of the text around it. Default `true`. */
  colored?: boolean | undefined;
}

export type TaskStatusIconProps = TaskStatusIconOwnProps &
  Omit<ComponentPropsWithoutRef<"svg">, "children">;

const tones = {
  idle: "default",
  pending: "brand",
  success: "success",
  warning: "warning",
  error: "error",
  cancelled: "default",
} as const satisfies Record<string, Tone>;

/** The lines of each mark, in the order in which they are drawn. */
const marks = {
  success: ["m8 12.25 2.75 2.75L16 9.5"],
  warning: ["M12 7.5v5", "M12 16.25h.01"],
  error: ["m9 9 6 6", "m15 9-6 6"],
  cancelled: ["M8.5 12h7"],
};

/**
 * A line draws itself once the ring is closed, the second one after the first. It leaves by a fade and
 * is taken back unseen. It is transparent before it is drawn, or its round end would show as a dot.
 */
const line = {
  hidden:
    "opacity-0 [stroke-dashoffset:100px] [transition:opacity_100ms,stroke-dashoffset_0s_100ms]",
  first:
    "[stroke-dashoffset:0px] [transition:opacity_1ms_200ms,stroke-dashoffset_200ms_ease-out_200ms]",
  second:
    "[stroke-dashoffset:0px] [transition:opacity_1ms_350ms,stroke-dashoffset_150ms_ease-out_350ms]",
};

/** How much of the ring is drawn, of 100. */
const lengths = {
  whole: "[stroke-dasharray:100px_100px]",
  dashed: "[stroke-dasharray:6px_6.5px]",
  // Three quarters where nothing may turn: a still quarter would pass for a task that is 25% done.
  turning: "[stroke-dasharray:25px_100px] motion-reduce:[stroke-dasharray:75px_100px]",
};

/**
 * One shake as the end of a transition over a hundredth of a unit, whose curve swings 2 units to each
 * side. An animation would also play for a row that has failed long before the page opens.
 */
const shake = {
  still: "[translate:0px]",
  shaken: "[translate:0.01px] [transition:translate_300ms_cubic-bezier(0.36,700,0.64,-700)_350ms]",
};

/**
 * One ring from waiting to working to done or failed. All of it is CSS on the state, so a server draws
 * the right one, nothing plays when the page opens, and a long list costs no script.
 */
export const TaskStatusIcon = forwardRef<SVGSVGElement, TaskStatusIconProps>(
  function TaskStatusIcon(
    {
      state: asked = "idle",
      value,
      idle = "ring",
      look = "line",
      colored = true,
      size,
      weight,
      label,
      className,
      ...props
    },
    ref,
  ) {
    const id = useId();
    // From plain JavaScript a state can be any word, as from a server that knows one more.
    const state = Object.hasOwn(tones, asked) ? asked : "idle";
    const pending = state === "pending";
    const ended = state !== "idle" && !pending;
    const done =
      pending && typeof value === "number" && Number.isFinite(value)
        ? Math.min(1, Math.max(0, value)) * 100
        : undefined;
    const length = pending ? "turning" : state === "idle" && idle === "dashed" ? "dashed" : "whole";
    const solid = look === "solid";

    const lines = Object.entries(marks).flatMap(([name, drawings]) =>
      drawings.map((d, i) => (
        <path
          key={d}
          data-slot="task-status-icon-mark"
          d={d}
          pathLength={100}
          className={cn(
            "[stroke-dasharray:100px]",
            name === state ? (i === 0 ? line.first : line.second) : line.hidden,
          )}
        />
      )),
    );

    return (
      // biome-ignore lint/a11y/noSvgWithoutTitle: stateIconProps hides it, or names it by its label.
      <svg
        ref={ref}
        {...stateIconProps(
          "task-status-icon",
          { on: ended, size, weight, label },
          cn(
            "overflow-visible transition-colors duration-150 motion-reduce:transition-none",
            // Forced colours leave an svg its colour, which their background may swallow.
            colored && ["text-(--glowyx-tone) forced-colors:text-inherit", toneRing[tones[state]]],
            className,
          ),
          props,
        )}
        data-on={undefined}
        data-off={undefined}
        data-state={state}
        {...props}
      >
        <g
          data-slot="task-status-icon-drawing"
          className={state === "error" ? shake.shaken : shake.still}
        >
          <circle
            data-slot="task-status-icon-track"
            cx="12"
            cy="12"
            r="9"
            className={cn("transition-opacity duration-150", pending ? "opacity-20" : "opacity-0")}
          />
          <g
            data-slot="task-status-icon-turn"
            // Held and not taken away when the task ends, so that the ring closes from where it is. A
            // known value begins at the top.
            className={cn(
              "origin-center",
              done === undefined && "animate-spin motion-reduce:animate-none",
              !pending && "[animation-play-state:paused]",
            )}
          >
            <circle
              data-slot="task-status-icon-arc"
              cx="12"
              cy="12"
              r="9"
              pathLength={100}
              transform="rotate(-90 12 12)"
              className={cn(
                "[transition:stroke-dasharray_250ms_ease-out,opacity_150ms]",
                lengths[length],
                // A line of no length would still show its round ends.
                (done === 0 || (state === "idle" && idle === "none")) && "opacity-0",
              )}
              style={done === undefined ? undefined : { strokeDasharray: `${done}px 100px` }}
            />
          </g>
          {solid ? (
            <>
              {/* A hole and not a line in another colour: it is right on any surface. */}
              <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
                <path d="M0 0h24v24H0z" fill="white" stroke="none" />
                <g stroke="black">{lines}</g>
              </mask>
              <g mask={`url(#${id})`}>
                <circle
                  data-slot="task-status-icon-disc"
                  cx="12"
                  cy="12"
                  r="9"
                  fill="currentColor"
                  className={cn(
                    "origin-center [transition-property:opacity,scale] duration-150 ease-out",
                    ended ? "delay-150" : "opacity-0 [scale:0.6]",
                  )}
                />
              </g>
            </>
          ) : (
            lines
          )}
        </g>
      </svg>
    );
  },
);
