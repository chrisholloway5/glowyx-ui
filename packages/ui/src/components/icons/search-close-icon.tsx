import { cn } from "cn";
import { type ComponentPropsWithoutRef, forwardRef } from "react";
import { type StateIconOwnProps, stateIconProps } from "../../lib/state-icon.js";

export interface SearchCloseIconOwnProps extends StateIconOwnProps {
  /**
   * What the glass turns into: a cross to clear or to close, or an arrow back for a search that fills
   * a phone's screen. Default `"cross"`.
   */
  to?: "cross" | "back" | undefined;
}

export type SearchCloseIconProps = SearchCloseIconOwnProps &
  Omit<ComponentPropsWithoutRef<"svg">, "children">;

/**
 * The handle is a part of a longer line, cut out by a dash. It grows along that line into the first
 * stroke of the cross, or into the arrow's shaft, which also turns until it is level.
 */
const handles = {
  cross: {
    d: "M6 6 20.5 20.5",
    className:
      "[stroke-dasharray:calc(7.14px_+_var(--glowyx-icon-on)*9.83px)_60px] [stroke-dashoffset:calc((var(--glowyx-icon-on)_-_1)*13.36px)]",
  },
  back: {
    d: "M4 12h20.02",
    className:
      "origin-center [rotate:calc((1_-_var(--glowyx-icon-on))*45deg)] [stroke-dasharray:calc(7.14px_+_var(--glowyx-icon-on)*8.86px)_60px] [stroke-dashoffset:calc((var(--glowyx-icon-on)_-_1)*12.88px)]",
  },
};

/** Comes once the handle has almost arrived, and goes at once on the way back. */
const late =
  "transition-[stroke-dashoffset] duration-120 ease-out [transition-delay:calc(var(--glowyx-icon-on)*120ms)]";

/**
 * A magnifier whose handle grows into a cross or an arrow back while a search is open. It shows what a
 * press does now, so the button's name changes with it.
 */
export const SearchCloseIcon = forwardRef<SVGSVGElement, SearchCloseIconProps>(
  function SearchCloseIcon({ on, size, weight, label, to = "cross", className, ...props }, ref) {
    const handle = handles[to];
    return (
      // biome-ignore lint/a11y/noSvgWithoutTitle: stateIconProps hides it, or names it by its label.
      <svg
        ref={ref}
        {...stateIconProps("search-close-icon", { on, size, weight, label }, className, props)}
        {...props}
      >
        {/* It begins and ends where the handle does, so it runs into the handle and out of it again.
            A little more than its length, or its round end would stay as a dot. */}
        <path
          data-slot="search-close-icon-glass"
          d="M15.45 15.45A7 7 0 1 1 15.46 15.44"
          pathLength={100}
          className="transition-[stroke-dashoffset] duration-160 ease-out [stroke-dasharray:100px_200px] [stroke-dashoffset:calc(var(--glowyx-icon-on)*101px)] [transition-delay:calc((1_-_var(--glowyx-icon-on))*60ms)]"
        />
        <path
          data-slot="search-close-icon-handle"
          d={handle.d}
          className={cn(
            "[transition-property:rotate,stroke-dasharray,stroke-dashoffset] duration-200 ease-out",
            handle.className,
          )}
        />
        {to === "back" ? (
          // Only the head changes sides in right-to-left text: the shaft is the same from both, and a
          // magnifier has its handle on the right everywhere.
          <path
            data-slot="search-close-icon-head"
            d="m4 12 6-6M4 12l6 6"
            className={cn(
              "origin-center [stroke-dasharray:9px_40px] [stroke-dashoffset:calc((1_-_var(--glowyx-icon-on))*10px)] rtl:-scale-x-100",
              late,
            )}
          />
        ) : (
          <path
            data-slot="search-close-icon-stroke"
            d="M18 6 6 18"
            pathLength={100}
            className={cn(
              "[stroke-dasharray:100px_200px] [stroke-dashoffset:calc((1_-_var(--glowyx-icon-on))*101px)]",
              late,
            )}
          />
        )}
      </svg>
    );
  },
);
