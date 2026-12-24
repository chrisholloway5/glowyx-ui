import { cn } from "cn";
import { type ComponentPropsWithoutRef, forwardRef } from "react";
import { type StateIconOwnProps, stateIconProps } from "../../lib/state-icon.js";

export interface PlusToggleIconOwnProps extends StateIconOwnProps {
  /**
   * What the plus turns into: a minus for something that opens, a cross for a button that adds and
   * then cancels, or a tick for something that was added. Default `"minus"`.
   */
  to?: "minus" | "cross" | "check" | undefined;
  /** A line around it, which stays as it is. Default `"none"`. */
  framed?: "none" | "circle" | "square" | undefined;
}

export type PlusToggleIconProps = PlusToggleIconOwnProps &
  Omit<ComponentPropsWithoutRef<"svg">, "children">;

/**
 * Both lines run from the middle to their ends, so that one dash shortens them at both ends alike. A
 * scale would squash the round ends. The variable is half the length of a line.
 */
const line =
  "origin-center transition-[rotate,translate,stroke-dasharray] duration-200 ease-out [stroke-dasharray:var(--glowyx-plus-toggle-icon-half)_24px]";

/**
 * The upright line first. For a minus, both turn a quarter and the one that ends upright shrinks into
 * the other: the eye sees one movement and no line that vanishes. For a tick, the upright line leans
 * over to become the long arm, and the other shortens to three sevenths as the short one.
 */
const shapes = {
  minus: [
    "[rotate:calc(var(--glowyx-icon-on)*90deg)]",
    "[rotate:calc(var(--glowyx-icon-on)*90deg)] [stroke-dasharray:calc((1_-_var(--glowyx-icon-on))*var(--glowyx-plus-toggle-icon-half))_24px]",
  ],
  cross: [
    "[rotate:calc(var(--glowyx-icon-on)*45deg)]",
    "[rotate:calc(var(--glowyx-icon-on)*45deg)]",
  ],
  check: [
    "[rotate:calc(var(--glowyx-icon-on)*45deg)] [translate:calc(var(--glowyx-icon-on)*var(--glowyx-plus-toggle-icon-half)*0.303)_0]",
    "[rotate:calc(var(--glowyx-icon-on)*45deg)] [translate:calc(var(--glowyx-icon-on)*var(--glowyx-plus-toggle-icon-half)*-0.707)_calc(var(--glowyx-icon-on)*var(--glowyx-plus-toggle-icon-half)*0.404)] [stroke-dasharray:calc((1_-_var(--glowyx-icon-on)*0.5714)*var(--glowyx-plus-toggle-icon-half))_24px]",
  ],
};

/**
 * A plus that turns into a minus, a cross or a tick. Inside the trigger of a Collapsible or an
 * Accordion, or in a Toggle, it needs no props: it follows the button's state.
 */
export const PlusToggleIcon = forwardRef<SVGSVGElement, PlusToggleIconProps>(
  function PlusToggleIcon(
    { on, size, weight, label, to = "minus", framed = "none", className, ...props },
    ref,
  ) {
    const [upright, level] = shapes[to];
    return (
      // biome-ignore lint/a11y/noSvgWithoutTitle: stateIconProps hides it, or names it by its label.
      <svg
        ref={ref}
        {...stateIconProps(
          "plus-toggle-icon",
          { on, size, weight, label },
          cn(
            framed === "none"
              ? "[--glowyx-plus-toggle-icon-half:7px]"
              : "[--glowyx-plus-toggle-icon-half:5px]",
            className,
          ),
          props,
        )}
        {...props}
      >
        {framed === "circle" && (
          <circle data-slot="plus-toggle-icon-frame" cx="12" cy="12" r="10" />
        )}
        {framed === "square" && (
          <rect data-slot="plus-toggle-icon-frame" x="3" y="3" width="18" height="18" rx="3" />
        )}
        <path
          data-slot="plus-toggle-icon-line"
          d="M12 12v7M12 12V5"
          className={cn(line, upright)}
        />
        <path data-slot="plus-toggle-icon-line" d="M12 12h7M12 12H5" className={cn(line, level)} />
      </svg>
    );
  },
);
