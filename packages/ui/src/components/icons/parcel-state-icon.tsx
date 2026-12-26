import { cn } from "cn";
import { type ComponentPropsWithoutRef, forwardRef } from "react";
import { iconWeights, type StateIconOwnProps, stateIconProps } from "../../lib/state-icon.js";
import { drawnMark, fadedMark, MarksOver } from "../../lib/state-marks.js";

export interface ParcelStateIconOwnProps extends Omit<StateIconOwnProps, "on"> {
  /**
   * Where the parcel is: `waiting` to be packed, `packed`, `moving` on its way, `at-door`, `delivered`,
   * `returned` on its way back, or held up by a `problem`. Default `"waiting"`.
   */
  state?:
    | "waiting"
    | "packed"
    | "moving"
    | "at-door"
    | "delivered"
    | "returned"
    | "problem"
    | undefined;
}

export type ParcelStateIconProps = ParcelStateIconOwnProps &
  Omit<ComponentPropsWithoutRef<"svg">, "children">;

/** Where the box stands. It makes room for its lids, for the lines of speed, the roof or the arrow. */
const places = {
  waiting: "[translate:0px_2.5px]",
  packed: "[translate:0px_0px]",
  moving: "[translate:2.5px_0px]",
  "at-door": "[translate:0px_6px]",
  delivered: "[translate:0px_0px]",
  returned: "[translate:-2.5px_6px]",
  problem: "[translate:0px_0px]",
};

/** The lines that belong to a state, in the order in which they are drawn. */
const lines = {
  moving: ["M8 9.75H1.75", "M8 14.25H4"],
  "at-door": ["M1.75 9.4 10.6 2.9a2.3 2.3 0 0 1 2.8 0l8.85 6.5"],
  returned: ["M21.5 17.5V9A3.5 3.5 0 0 0 18 5.5H2.5", "m5.5 2.5-3 3 3 3"],
};

/**
 * What is seen of the outline, which begins at the top left. The dash and its gap are 136 units in
 * both, so the side opens and closes without a second gap that wanders round.
 */
const outline = {
  whole: "[stroke-dasharray:60px_76px] [stroke-dashoffset:136px]",
  // Open where the parcel comes from.
  open: "[stroke-dasharray:36px_100px] [stroke-dashoffset:133px]",
};

/** A lid lies on the edge of the box when it is shut, where a half-clear colour would show both. */
const lid = {
  open: "[transition:rotate_200ms_ease-out,opacity_1ms]",
  shut: "opacity-0 [rotate:0deg] [transition:rotate_200ms_ease-out,opacity_1ms_200ms]",
};

const tape = {
  none: "opacity-0 [stroke-dashoffset:100px] [transition:opacity_100ms,stroke-dashoffset_0s_100ms]",
  // It runs down once the lids are shut.
  long: "[stroke-dashoffset:0px] [transition:translate_200ms_ease-out,opacity_1ms_200ms,stroke-dashoffset_150ms_ease-out_200ms]",
  short:
    "[stroke-dashoffset:28px] [transition:translate_200ms_ease-out,stroke-dashoffset_200ms_ease-out]",
};

/** One parcel from packing to the door, or back. All of it is CSS on the state. */
export const ParcelStateIcon = forwardRef<SVGSVGElement, ParcelStateIconProps>(
  function ParcelStateIcon(
    { state: asked = "waiting", size, weight = "regular", label, className, ...props },
    ref,
  ) {
    // From plain JavaScript a state can be any word, as from a carrier that knows one more.
    const state = Object.hasOwn(places, asked ?? "") ? asked : "waiting";
    const waiting = state === "waiting";
    const low = state === "at-door" || state === "returned";
    const problem = state === "problem";

    return (
      // biome-ignore lint/a11y/noSvgWithoutTitle: stateIconProps hides it, or names it by its label.
      <svg
        ref={ref}
        {...stateIconProps(
          "parcel-state-icon",
          { on: true, size, weight, label },
          className,
          props,
        )}
        data-on={undefined}
        data-state={state}
        {...props}
      >
        <MarksOver
          marks={(wider) => (
            <path
              data-slot="parcel-state-icon-mark"
              d="M13 17.5 16.25 20.75 22 14"
              pathLength={100}
              fill="none"
              strokeWidth={iconWeights[weight] + wider}
              className={drawnMark(state === "delivered")}
            />
          )}
        >
          <g data-slot="parcel-state-icon-drawing" className="origin-center rtl:-scale-x-100">
            <g
              data-slot="parcel-state-icon-parcel"
              className={cn(
                // It goes a little too far and comes back: a small give as it settles.
                "transition-[translate] duration-250 ease-[cubic-bezier(0.34,1.4,0.64,1)]",
                places[state],
              )}
            >
              <rect
                data-slot="parcel-state-icon-box"
                x="4"
                y="5.5"
                width="16"
                height="13"
                rx="1"
                className={cn(
                  "[transition-property:x,width,height,stroke-dasharray,stroke-dashoffset] duration-250 ease-out",
                  state === "moving" ? outline.open : outline.whole,
                  low && "[height:10px] [width:14px] [x:5px]",
                )}
              />
              <path
                data-slot="parcel-state-icon-lid"
                d="M4.5 5.5h3.8"
                className={cn(
                  "origin-[4.5px_5.5px]",
                  waiting ? ["[rotate:-135deg]", lid.open] : lid.shut,
                )}
              />
              <path
                data-slot="parcel-state-icon-lid"
                d="M19.5 5.5h-3.8"
                className={cn(
                  "origin-[19.5px_5.5px]",
                  waiting ? ["[rotate:135deg]", lid.open] : lid.shut,
                )}
              />
              {/* It comes off the edge to be the line of an exclamation mark. */}
              <path
                data-slot="parcel-state-icon-tape"
                d="M12 5.5V10"
                pathLength={100}
                className={cn(
                  "[stroke-dasharray:100px]",
                  waiting ? tape.none : low || problem ? tape.short : tape.long,
                  problem && "[translate:0_3.25px]",
                )}
              />
            </g>
            {Object.entries(lines).flatMap(([name, drawings]) =>
              drawings.map((d, index) => (
                <path
                  key={d}
                  data-slot="parcel-state-icon-mark"
                  d={d}
                  pathLength={100}
                  className={drawnMark(name === state, index === 1)}
                />
              )),
            )}
            <circle
              data-slot="parcel-state-icon-mark"
              cx="12"
              cy="15.5"
              r="1.25"
              fill="currentColor"
              stroke="none"
              className={fadedMark(problem)}
            />
          </g>
        </MarksOver>
      </svg>
    );
  },
);
