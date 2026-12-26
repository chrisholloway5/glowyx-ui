import { cn } from "cn";
import { type ComponentPropsWithoutRef, forwardRef, useId } from "react";
import { iconWeights, type StateIconOwnProps, stateIconProps } from "../../lib/state-icon.js";
import { drawnMark } from "../../lib/state-marks.js";

export interface PieProgressIconOwnProps extends Omit<StateIconOwnProps, "on"> {
  /**
   * How much is done, from 0 to 1. The disc isn't empty from the first bit on, and full only at 1, with
   * a tick in it. Default `0`.
   */
  value?: number | undefined;
  /**
   * Shows so many equal parts, from 2 to 8, such as the steps of a form, and counts only whole ones.
   * Left out, or any other number, the disc fills evenly.
   */
  steps?: number | undefined;
}

export type PieProgressIconProps = PieProgressIconOwnProps &
  Omit<ComponentPropsWithoutRef<"svg">, "children">;

/** How much of the disc is filled for a value that is more than nothing and less than all. */
function shareOf(value: number, steps: number | undefined): number {
  // At 16px less than this can't be seen, neither of the disc nor of what is missing of it.
  if (!steps) return Math.min(0.92, Math.max(0.06, value));
  // A little more than the value: 0.29 * 100 is 28.999999999999996.
  return Math.min(steps - 1, Math.max(1, Math.floor(value * steps + 1e-9))) / steps;
}

/** A disc that fills with what is done, and ends in a tick. All of it is CSS on the value. */
export const PieProgressIcon = forwardRef<SVGSVGElement, PieProgressIconProps>(
  function PieProgressIcon(
    { value: given, steps: asked, size, weight = "regular", label, className, ...props },
    ref,
  ) {
    const mask = `${useId()}-mask`;
    // Ten times 0.1 come to 0.9999999999999999, and are done all the same.
    const value = typeof given === "number" && given > 0 ? (given > 1 - 1e-9 ? 1 : given) : 0;
    const done = value === 1;
    const steps = [2, 3, 4, 5, 6, 7, 8].find((count) => count === asked);
    const share = value && !done ? shareOf(value, steps) : value;

    return (
      // biome-ignore lint/a11y/noSvgWithoutTitle: stateIconProps hides it, or names it by its label.
      <svg
        ref={ref}
        {...stateIconProps(
          "pie-progress-icon",
          { on: true, size, weight, label },
          className,
          props,
        )}
        data-on={undefined}
        data-done={done ? "" : undefined}
        {...props}
      >
        {/* What is seen of the disc. Holes and not lines in another colour are right on any surface. */}
        <mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
          {steps && (
            <path
              data-slot="pie-progress-icon-rest"
              d="M0 0h24v24H0z"
              fill="#fff"
              stroke="none"
              opacity="0.25"
            />
          )}
          {/* A line so wide that it reaches from the middle past the corners. Its length is 75.4 units.
              On a circle as small as the disc, browsers draw 80% of it for 75%. */}
          <circle
            data-slot="pie-progress-icon-filled"
            cx="12"
            cy="12"
            r="12"
            transform="rotate(-90 12 12)"
            stroke="#fff"
            strokeWidth="24"
            strokeLinecap="butt"
            strokeDasharray={`${Math.round(share * 7540) / 100} 100`}
            className="transition-[stroke-dasharray] duration-200 ease-out"
          />
          <g stroke="#000">
            {Array.from({ length: steps ?? 0 }, (_, index) => (
              <path
                // biome-ignore lint/suspicious/noArrayIndexKey: the cuts differ only by their place.
                key={index}
                data-slot="pie-progress-icon-cut"
                d="M12 12V0"
                transform={`rotate(${(index * 360) / (steps ?? 1)} 12 12)`}
                className={cn(
                  "transition-[stroke-width] duration-150",
                  done ? "[stroke-width:0px]" : "[stroke-width:1.25px]",
                )}
              />
            ))}
            <path
              data-slot="pie-progress-icon-tick"
              d="m8 12.25 2.75 2.75L16 9.5"
              pathLength={100}
              className={drawnMark(done)}
            />
          </g>
        </mask>
        <circle data-slot="pie-progress-icon-outline" cx="12" cy="12" r="9" />
        <g mask={`url(#${mask})`}>
          <circle
            data-slot="pie-progress-icon-disc"
            cx="12"
            cy="12"
            // 1.5 units of air to the line around it. All done, it grows into that line.
            r={7.5 - iconWeights[weight] / 2}
            fill="currentColor"
            stroke="none"
            className={cn(
              "origin-center transition-[scale] duration-150 ease-out",
              done && "delay-150 [scale:1.4]",
            )}
          />
        </g>
      </svg>
    );
  },
);
