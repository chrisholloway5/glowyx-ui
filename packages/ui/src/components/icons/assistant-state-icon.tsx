import { cn } from "cn";
import { type ComponentPropsWithoutRef, forwardRef } from "react";
import { iconWeights, type StateIconOwnProps, stateIconProps } from "../../lib/state-icon.js";

type State = "idle" | "listening" | "thinking" | "speaking" | "waiting" | "error";

export interface AssistantStateIconOwnProps extends Omit<StateIconOwnProps, "on"> {
  /**
   * What the assistant is doing: it rests (`idle`), is `listening`, `thinking` or `speaking`, is
   * `waiting` for an answer, or met an `error`. Default `"idle"`.
   */
  state?: State | undefined;
  /**
   * How loud the voice is that it hears or speaks with, from 0 to 1. Left out, the icon moves by itself
   * while it listens or speaks, in a calm rhythm.
   */
  level?: number | undefined;
}

export type AssistantStateIconProps = AssistantStateIconOwnProps &
  Omit<ComponentPropsWithoutRef<"svg">, "children">;

/*
 * The icon is three lines: at the start, in the middle and at the end. Each has the same curves in every
 * state, so CSS can bend what it was into what it is.
 */

/**
 * A spark, from its middle. Without its width it is a bar, and without any size a dot. It has two
 * halves: a closed line that is smaller than it is thick has a hole in some browsers.
 */
const spark =
  "M-1 -8.75C-1 -10.08 1 -10.08 1 -8.75 1.75 -3.75 3.75 -1.75 8.75 -1 10.08 -1 10.08 1 8.75 1 3.75 1.75 1.75 3.75 1 8.75M1 8.75C1 10.08 -1 10.08 -1 8.75 -1.75 3.75 -3.75 1.75 -8.75 1 -10.08 1 -10.08 -1 -8.75 -1 -3.75 -1.75 -1.75 -3.75 -1 -8.75";
/** An arc round something at its start. Without its width it is a bar too. */
const arc = "M0 -1C1 -0.47 1 0.47 0 1";

/** Where the middle of a line is, how wide and high it is, and how much thicker than other lines. */
type Line = [x: number, y: number, width: number, height: number, thicker?: number];

/** A dot: a line too short to see, or browsers would leave it out where it is dashed. */
const dot = (x: number, y: number, thicker = 0): Line => [x, y, 0, 0.01, thicker];

/** The three lines of each state. Those at the sides rest under the tips of the spark. */
const drawings: Record<State, (level: number) => [start: Line, middle: Line, end: Line]> = {
  idle: () => [dot(3.25, 12), [12, 12, 1, 1], dot(20.75, 12)],
  listening: (level) => {
    const side = 1 + 4.5 * level;
    return [
      [6, 12, 0, side],
      [12, 12, 0, 0.25 + 0.65 * level],
      [18, 12, 0, side],
    ];
  },
  thinking: () => [dot(5, 12, 1.4), dot(12, 12, 1.4), dot(19, 12, 1.4)],
  speaking: (level) => {
    const far = 0.55 + 0.45 * level;
    return [
      [12 - 5.86 * far, 12, -3.86 * far, 6.5 * far],
      dot(12, 12, 1.4),
      [12 + 5.86 * far, 12, 3.86 * far, 6.5 * far],
    ];
  },
  waiting: () => [dot(2.75, 14.25), [9.75, 14.25, 0.8, 0.8], dot(19, 5, 3.5)],
  error: () => [dot(2.75, 14.25), [9.75, 14.25, 0.8, 0.8], [19.5, 6.6, 0, 4.1]],
};

const round = (value: number) => Number(value.toFixed(2));

const css = `
@keyframes glowyx-assistant-state-icon-listening{0%,to{scale:1 1}20%{scale:1 .5}45%{scale:1 1.25}70%{scale:1 .65}}
@keyframes glowyx-assistant-state-icon-thinking{0%,50%,to{scale:1}25%{scale:1.5}}
@keyframes glowyx-assistant-state-icon-speaking{0%,to{scale:1;stroke-opacity:1}20%{scale:1;stroke-opacity:0}21%{scale:.4;stroke-opacity:0}35%{stroke-opacity:1}70%{scale:1}}`;

const wave =
  "motion-safe:[animation:glowyx-assistant-state-icon-speaking_1.6s_ease-out_250ms_infinite]";

/** How the three lines go on moving once they are there: they begin and end as they are drawn. */
const loops: { [state in State]?: readonly [start: string, middle: string, end: string] } = {
  listening: [
    "motion-safe:[animation:glowyx-assistant-state-icon-listening_1.1s_ease-in-out_250ms_infinite]",
    "motion-safe:[animation:glowyx-assistant-state-icon-listening_1.4s_ease-in-out_250ms_infinite]",
    "motion-safe:[animation:glowyx-assistant-state-icon-listening_.9s_ease-in-out_250ms_infinite]",
  ],
  // From dot to dot, the way people read.
  thinking: [
    "origin-[5px_12px] [--glowyx-wait:250ms] rtl:[--glowyx-wait:550ms] motion-safe:[animation:glowyx-assistant-state-icon-thinking_1.2s_ease-in-out_var(--glowyx-wait)_infinite]",
    "motion-safe:[animation:glowyx-assistant-state-icon-thinking_1.2s_ease-in-out_400ms_infinite]",
    "origin-[19px_12px] [--glowyx-wait:550ms] rtl:[--glowyx-wait:250ms] motion-safe:[animation:glowyx-assistant-state-icon-thinking_1.2s_ease-in-out_var(--glowyx-wait)_infinite]",
  ],
  speaking: [wave, "", wave],
};

/** A spark that turns to bars, to dots and to waves, all of the same three lines. Its movement is CSS. */
export const AssistantStateIcon = forwardRef<SVGSVGElement, AssistantStateIconProps>(
  function AssistantStateIcon(
    { state: asked = "idle", level, size, weight = "regular", label, className, ...props },
    ref,
  ) {
    // From plain JavaScript a state can be any word, as from a server that knows one more.
    const state = Object.hasOwn(drawings, asked) ? asked : "idle";
    const heard = typeof level === "number" && !Number.isNaN(level);
    const lines = drawings[state](heard ? Math.min(1, Math.max(0, level)) : 0.5);
    const loop = heard && state !== "thinking" ? undefined : loops[state];

    return (
      <>
        {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it,
            but not out of an svg. */}
        {loop && (
          <style {...{ href: "glowyx-assistant-state-icon", precedence: "default" }}>{css}</style>
        )}
        {/* biome-ignore lint/a11y/noSvgWithoutTitle: stateIconProps hides it, or names it by its label. */}
        <svg
          ref={ref}
          {...stateIconProps(
            "assistant-state-icon",
            { on: true, size, weight, label },
            className,
            props,
          )}
          data-on={undefined}
          data-state={state}
          {...props}
        >
          {lines.map(([x, y, width, height, thicker = 0], index) => {
            const place = ["start", "middle", "end"][index];
            const middle = place === "middle";
            return (
              <path
                key={place}
                data-slot={`assistant-state-icon-${place}`}
                d={(middle ? spark : arc).replace(
                  /(-?[\d.]+) (-?[\d.]+)/g,
                  (_, dx, dy) => `${round(x + dx * width)} ${round(y + dy * height)}`,
                )}
                strokeWidth={iconWeights[weight] + thicker}
                className={cn(
                  "origin-center",
                  // They go only once they are under the tip of the spark.
                  !middle && !thicker && height === 0.01
                    ? "opacity-0 [transition:opacity_1ms_250ms,d_250ms_ease-out,stroke-width_250ms_ease-out,stroke-dasharray_250ms_ease-out]"
                    : "[transition-property:d,stroke-width,stroke-dasharray]",
                  middle && heard ? "duration-150" : "duration-250",
                  // The dot that calls for somebody goes a little too high at first.
                  thicker > 2 ? "ease-[cubic-bezier(0.3,1.6,0.6,1)]" : "ease-out",
                  // The dashes leave a dot at the end: with the line before it an exclamation mark.
                  place === "end" &&
                    (state === "error"
                      ? "[stroke-dasharray:4.5px_3.69px_0.01px_9px]"
                      : "[stroke-dasharray:4.5px_0px_20px_9px]"),
                  loop?.[index],
                )}
              />
            );
          })}
        </svg>
      </>
    );
  },
);
