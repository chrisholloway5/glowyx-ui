import { cn } from "cn";
import { type ComponentPropsWithoutRef, forwardRef } from "react";
import { type StateIconOwnProps, stateIconProps } from "../../lib/state-icon.js";

export interface MenuCloseIconOwnProps extends StateIconOwnProps {
  /**
   * What the lines turn into: a cross to close, an arrow to go back, or a chevron that points down.
   * Default `"cross"`.
   */
  to?: "cross" | "arrow" | "chevron" | undefined;
  /** How many lines the menu has. Default `3`. */
  lines?: 2 | 3 | undefined;
  /** `"start"` has a shorter last line, which stands at the start of the text. Default `"full"`. */
  align?: "full" | "start" | undefined;
}

export type MenuCloseIconProps = MenuCloseIconOwnProps &
  Omit<ComponentPropsWithoutRef<"svg">, "children">;

/**
 * The lines meet first and turn then, or they would cross as a tangle. On the way back they turn
 * first. Moving, growing and turning are properties of their own in CSS, so each has its own time.
 */
const moving =
  "ease-out [transition-property:rotate,translate,scale,stroke-dasharray] [transition-duration:120ms,80ms,80ms,80ms] [transition-delay:calc(var(--glowyx-icon-on)*80ms),calc((1_-_var(--glowyx-icon-on))*120ms),calc((1_-_var(--glowyx-icon-on))*120ms),calc((1_-_var(--glowyx-icon-on))*120ms)]";

/** The outer lines lie on the middle one and stand apart from it by the gap while the icon is off. */
const apart = {
  first: "[translate:0_calc((var(--glowyx-icon-on)_-_1)*var(--glowyx-menu-close-icon-gap))]",
  last: "[translate:0_calc((1_-_var(--glowyx-icon-on))*var(--glowyx-menu-close-icon-gap))]",
};

/** Where the outer lines go. An arm turns round one of its ends: the arrow's tip, or the chevron's outer end. */
const shapes = {
  cross: {
    first: ["origin-center [rotate:calc(var(--glowyx-icon-on)*45deg)]", apart.first],
    last: ["origin-center [rotate:calc(var(--glowyx-icon-on)*-45deg)]", apart.last],
  },
  arrow: {
    first: ["origin-[4px_12px] [rotate:calc(var(--glowyx-icon-on)*-45deg)]", apart.first],
    last: ["origin-[4px_12px] [rotate:calc(var(--glowyx-icon-on)*45deg)]", apart.last],
  },
  chevron: {
    first: [
      "origin-[20px_12px] [rotate:calc(var(--glowyx-icon-on)*-45deg)]",
      "[translate:calc(var(--glowyx-icon-on)*-2px)_calc((var(--glowyx-icon-on)_-_1)*var(--glowyx-menu-close-icon-gap)_-_var(--glowyx-icon-on)*3px)]",
    ],
    last: [
      "origin-[4px_12px] [rotate:calc(var(--glowyx-icon-on)*45deg)]",
      "[translate:calc(var(--glowyx-icon-on)*2px)_calc((1_-_var(--glowyx-icon-on))*var(--glowyx-menu-close-icon-gap)_-_var(--glowyx-icon-on)*3px)]",
    ],
  },
};

/**
 * How much of a line shows, of its 16 units: an arm has 8.5 and the short last line 10. By a dash and
 * not by a scale, which would squash the round ends.
 */
const lengths = {
  full: {
    whole: "",
    arm: "[stroke-dasharray:calc(16px_-_var(--glowyx-icon-on)*7.5px)_24px]",
  },
  start: {
    whole: "[stroke-dasharray:calc(10px_+_var(--glowyx-icon-on)*6px)_24px]",
    arm: "[stroke-dasharray:calc(10px_-_var(--glowyx-icon-on)*1.5px)_24px]",
  },
};

/** The middle line is the arrow's shaft. With two lines there is none until the arrow needs one. */
const middle = {
  goes: "origin-center [scale:calc(1_-_var(--glowyx-icon-on))_1]",
  grows: "origin-[4px_12px] [scale:var(--glowyx-icon-on)_1]",
  stays: "",
};

/**
 * Menu lines that turn into a cross, an arrow or a chevron. Inside the trigger of a Menu, a Drawer or
 * a Collapsible it needs no props: it follows the trigger's `aria-expanded`.
 */
export const MenuCloseIcon = forwardRef<SVGSVGElement, MenuCloseIconProps>(function MenuCloseIcon(
  { on, size, weight, label, to = "cross", lines = 3, align = "full", className, ...props },
  ref,
) {
  const own = { on, size, weight, label };
  const shape = shapes[to];
  const length = to === "cross" ? "whole" : "arm";
  const flips = to === "arrow" || align === "start";
  return (
    // biome-ignore lint/a11y/noSvgWithoutTitle: stateIconProps hides it, or names it by its label.
    <svg
      ref={ref}
      {...stateIconProps(
        "menu-close-icon",
        own,
        cn(
          lines === 2 ? "[--glowyx-menu-close-icon-gap:3px]" : "[--glowyx-menu-close-icon-gap:5px]",
          flips && "rtl:-scale-x-100",
          className,
        ),
        props,
      )}
      {...props}
    >
      <path
        data-slot="menu-close-icon-line"
        d={to === "chevron" ? "M20 12H4" : "M4 12h16"}
        className={cn(moving, shape.first, lengths.full[length])}
      />
      {(lines === 3 || to === "arrow") && (
        <path
          data-slot="menu-close-icon-line"
          d="M4 12h16"
          className={cn(
            moving,
            middle[to === "arrow" ? (lines === 2 ? "grows" : "stays") : "goes"],
          )}
        />
      )}
      <path
        data-slot="menu-close-icon-line"
        d="M4 12h16"
        className={cn(moving, shape.last, lengths[align][length])}
      />
    </svg>
  );
});
