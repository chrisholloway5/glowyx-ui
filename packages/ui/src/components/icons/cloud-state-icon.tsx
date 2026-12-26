"use client";

import { cn } from "cn";
import { type ComponentPropsWithoutRef, forwardRef } from "react";
import { useSteadyPending } from "../../hooks/use-steady-pending.js";
import { iconWeights, type StateIconOwnProps, stateIconProps } from "../../lib/state-icon.js";
import { drawnMark, fadedMark, MarksOver } from "../../lib/state-marks.js";

export interface CloudStateIconOwnProps extends Omit<StateIconOwnProps, "on"> {
  /**
   * What became of the changes: `saved`, still `saving`, kept back while `offline`, in `conflict` with
   * another version, or not saved because of an `error`. Default `"saved"`.
   */
  state?: "saved" | "saving" | "offline" | "conflict" | "error" | undefined;
  /**
   * Lets the icon fade 2 seconds after everything is saved. It keeps its room, and is back with the
   * next state. Default `false`.
   */
  quiet?: boolean | undefined;
}

export type CloudStateIconProps = CloudStateIconOwnProps &
  Omit<ComponentPropsWithoutRef<"svg">, "children">;

const states = ["saved", "saving", "offline", "conflict", "error"];

/**
 * What is seen of the outline, which begins at the top and is 55.7 units long. Both patterns have that
 * length, so the two gaps open from the middle of the top and of the foot.
 */
const outline = {
  whole: "[stroke-dasharray:28.2px_0px_27.5px_0px] [stroke-dashoffset:55.7px]",
  parted: "[stroke-dasharray:21.4px_6.8px_20.7px_6.8px] [stroke-dashoffset:52.3px]",
};

/** A cloud and what became of the changes in it. Its movement is CSS on the state. */
export const CloudStateIcon = forwardRef<SVGSVGElement, CloudStateIconProps>(
  function CloudStateIcon(
    { state: asked = "saved", quiet = false, size, weight = "regular", label, className, ...props },
    ref,
  ) {
    // From plain JavaScript a state can be any word, as from a server that knows one more.
    const known = states.includes(asked) ? asked : "saved";
    // A fast save would flash by. What goes wrong is shown at once.
    const held = useSteadyPending(known === "saving", { delay: 0, minimum: 600 });
    const state = held && known === "saved" ? "saving" : known;
    const saving = state === "saving";
    const conflict = state === "conflict";

    return (
      // biome-ignore lint/a11y/noSvgWithoutTitle: stateIconProps hides it, or names it by its label.
      <svg
        ref={ref}
        {...stateIconProps(
          "cloud-state-icon",
          { on: true, size, weight, label },
          cn(quiet && state === "saved" && "opacity-0 [transition:opacity_300ms_2s]", className),
          props,
        )}
        data-on={undefined}
        data-state={state}
        {...props}
      >
        <MarksOver
          marks={(wider) => (
            <path
              data-slot="cloud-state-icon-slash"
              d="m3 3 18 18"
              pathLength={100}
              strokeWidth={iconWeights[weight] + (wider && wider + 1)}
              className={cn(
                // It starts a little after the end of its pattern, or its round end would show as a dot.
                "transition-[stroke-dashoffset] duration-180 ease-out [stroke-dasharray:100px_200px]",
                state === "offline" ? "[stroke-dashoffset:0px]" : "[stroke-dashoffset:101px]",
              )}
            />
          )}
        >
          <path
            data-slot="cloud-state-icon-cloud"
            d="M11.91 4.98a6.75 6.75 0 0 1 6.54 5.07 4.65 4.65 0 0 1-1.2 9.2H6.75a4.75 4.75 0 0 1-1.35-9.3 6.75 6.75 0 0 1 6.51-4.97"
            className={cn(
              "[transition-property:stroke-dasharray,stroke-dashoffset] duration-250 ease-out",
              conflict ? outline.parted : outline.whole,
            )}
          />
          <g
            data-slot="cloud-state-icon-turn"
            // Held and not taken away when it ends, so that it fades where it is.
            className={cn(
              "origin-[12px_13.5px] animate-spin motion-reduce:animate-none",
              !saving && "[animation-play-state:paused]",
            )}
          >
            <path
              data-slot="cloud-state-icon-arc"
              d="M12 10.25a3.25 3.25 0 1 1-3.25 3.25"
              className={cn("transition-opacity duration-150", !saving && "opacity-0")}
            />
          </g>
          <path
            data-slot="cloud-state-icon-tick"
            d="m8.5 13.5 2.5 2.5 4.5-5"
            pathLength={100}
            className={drawnMark(state === "saved")}
          />
          {["m9.75 11.25 4.5 4.5", "m14.25 11.25-4.5 4.5"].map((d, index) => (
            <path
              key={d}
              data-slot="cloud-state-icon-cross"
              d={d}
              pathLength={100}
              className={drawnMark(state === "error", index === 1)}
            />
          ))}
          <path
            data-slot="cloud-state-icon-alert"
            d="M12 7v6.5"
            pathLength={100}
            className={drawnMark(conflict)}
          />
          <circle
            data-slot="cloud-state-icon-alert"
            cx="12"
            cy="17.5"
            r="1.25"
            fill="currentColor"
            stroke="none"
            className={cn(fadedMark(conflict), conflict && "delay-350")}
          />
        </MarksOver>
      </svg>
    );
  },
);
