import { cn } from "cn";
import { type ComponentPropsWithoutRef, forwardRef } from "react";
import { type StateIconOwnProps, stateIconProps } from "../../lib/state-icon.js";

export interface ChevronToggleIconOwnProps extends StateIconOwnProps {
  /**
   * How it goes from closed to open. `"flip"` bends it through a flat line from down to up, `"turn"`
   * turns it half round, and `"quarter"` turns it from the end of the text to down, for trees and
   * side lists. Default `"flip"`.
   */
  motion?: "flip" | "turn" | "quarter" | undefined;
  /**
   * Two chevrons that point apart while closed and at each other while open, for a list that grows
   * both ways. With `"quarter"` they point to the sides first, then up and down. Default `false`.
   */
  pair?: boolean | undefined;
}

export type ChevronToggleIconProps = ChevronToggleIconOwnProps &
  Omit<ComponentPropsWithoutRef<"svg">, "children">;

const moving = "transition-[rotate,translate] duration-200 ease-out";

/**
 * A chevron that bends: two lines from the point outwards, drawn flat. They turn round the point,
 * which moves up or down with them, so nothing is squashed on the way and the round ends close the
 * point at every angle.
 */
const bends = {
  down: {
    start: "[rotate:calc(45deg_-_var(--glowyx-icon-on)*90deg)]",
    end: "[rotate:calc(var(--glowyx-icon-on)*90deg_-_45deg)]",
  },
  up: {
    start: "[rotate:calc(var(--glowyx-icon-on)*90deg_-_45deg)]",
    end: "[rotate:calc(45deg_-_var(--glowyx-icon-on)*90deg)]",
  },
};

/** Where each chevron stands, which way it points while closed, and how it turns half round. */
const places = {
  single: {
    points: "down",
    flat: ["M12 12H3.515", "M12 12h8.485"],
    whole: "M6 9l6 6 6-6",
    middle: "origin-center",
    tip: "origin-center [translate:0_calc(3px_-_var(--glowyx-icon-on)*6px)]",
  },
  upper: {
    points: "up",
    flat: ["M12 6.5H4.929", "M12 6.5h7.071"],
    whole: "M7 9l5-5 5 5",
    middle: "origin-[12px_6.5px]",
    tip: "origin-[12px_6.5px] [translate:0_calc(var(--glowyx-icon-on)*5px_-_2.5px)]",
  },
  lower: {
    points: "down",
    flat: ["M12 17.5H4.929", "M12 17.5h7.071"],
    whole: "M7 15l5 5 5-5",
    middle: "origin-[12px_17.5px]",
    tip: "origin-[12px_17.5px] [translate:0_calc(2.5px_-_var(--glowyx-icon-on)*5px)]",
  },
} as const;

/**
 * A chevron that shows whether something is open. Inside the trigger of a Collapsible or a Menu it
 * needs no props: it follows the trigger's `aria-expanded`.
 */
export const ChevronToggleIcon = forwardRef<SVGSVGElement, ChevronToggleIconProps>(
  function ChevronToggleIcon(
    { on, size, weight, label, motion = "flip", pair = false, className, ...props },
    ref,
  ) {
    const chevrons = pair ? (["upper", "lower"] as const) : (["single"] as const);
    return (
      // biome-ignore lint/a11y/noSvgWithoutTitle: stateIconProps hides it, or names it by its label.
      <svg
        ref={ref}
        {...stateIconProps(
          "chevron-toggle-icon",
          { on, size, weight, label },
          // Closed, it points along the text, so it changes sides with it and turns the other way.
          cn(motion === "quarter" && "rtl:-scale-x-100", className),
          props,
        )}
        {...props}
      >
        {motion === "quarter" ? (
          <path
            data-slot="chevron-toggle-icon-line"
            d={chevrons.map((name) => places[name].whole).join("")}
            className={cn(
              moving,
              "origin-center [rotate:calc(var(--glowyx-icon-on)*90deg_-_90deg)]",
            )}
          />
        ) : (
          chevrons.map((name) => {
            const { points, flat, whole, middle, tip } = places[name];
            return motion === "turn" ? (
              <path
                key={name}
                data-slot="chevron-toggle-icon-line"
                d={whole}
                className={cn(moving, middle, "[rotate:calc(var(--glowyx-icon-on)*180deg)]")}
              />
            ) : (
              flat.map((d, index) => (
                <path
                  key={d}
                  data-slot="chevron-toggle-icon-line"
                  d={d}
                  className={cn(moving, tip, bends[points][index === 0 ? "start" : "end"])}
                />
              ))
            );
          })
        )}
      </svg>
    );
  },
);
