import { cn } from "cn";
import { type ComponentPropsWithoutRef, forwardRef, type ReactNode } from "react";
import { type StateIconOwnProps, stateIconProps } from "../../lib/state-icon.js";

interface DotOwnProps {
  /** Puts a small point under the drawing while it is on, for people who can't see a colour. Default `true`. */
  showDot?: boolean | undefined;
}

export interface RepeatModeIconOwnProps extends Omit<StateIconOwnProps, "on">, DotOwnProps {
  /** What is played again: nothing, the whole list or this one song. Default `"off"`. */
  mode?: "off" | "all" | "one" | undefined;
}

export interface ShuffleToggleIconOwnProps extends StateIconOwnProps, DotOwnProps {}

type SvgProps = Omit<ComponentPropsWithoutRef<"svg">, "children">;

export type RepeatModeIconProps = RepeatModeIconOwnProps & SvgProps;
export type ShuffleToggleIconProps = ShuffleToggleIconOwnProps & SvgProps;

/** What both icons share: weaker lines while off, and the point. */
function Drawing({
  slot,
  showDot,
  children,
}: {
  slot: string;
  showDot: boolean;
  children: ReactNode;
}) {
  return (
    <>
      <g
        data-slot={`${slot}-lines`}
        // One group and not each line, or they would be darker where they lie on each other. Without
        // the point's room under them they stand in the middle.
        className={cn(
          "opacity-[calc(0.6_+_var(--glowyx-icon-on)*0.4)] transition-opacity duration-150 ease-out",
          !showDot && "[translate:0_1px]",
        )}
      >
        {children}
      </g>
      {showDot && (
        <circle
          data-slot={`${slot}-dot`}
          cx="12"
          cy="19.5"
          r="1.5"
          fill="currentColor"
          stroke="none"
          className="origin-[12px_19.5px] opacity-(--glowyx-icon-on) [scale:var(--glowyx-icon-on)] [transition-property:opacity,scale] duration-150 ease-out"
        />
      )}
    </>
  );
}

/** Two arrows that go round: weak while nothing is repeated, strong for the list, with a 1 for one song. */
export const RepeatModeIcon = forwardRef<SVGSVGElement, RepeatModeIconProps>(
  function RepeatModeIcon(
    { mode: asked, showDot = true, size, weight, label, className, ...props },
    ref,
  ) {
    // From plain JavaScript a mode can be any word.
    const mode = asked === "all" || asked === "one" ? asked : "off";
    return (
      // biome-ignore lint/a11y/noSvgWithoutTitle: stateIconProps hides it, or names it by its label.
      <svg
        ref={ref}
        {...stateIconProps(
          "repeat-mode-icon",
          { on: mode !== "off", size, weight, label },
          className,
          props,
        )}
        data-on={undefined}
        data-off={undefined}
        data-mode={mode}
        {...props}
      >
        <Drawing slot="repeat-mode-icon" showDot={showDot}>
          <path d="M3.5 9.5V9a3 3 0 0 1 3-3h14m-3-3 3 3-3 3M20.5 12.5v.5a3 3 0 0 1-3 3h-14m3-3-3 3 3 3" />
          <path
            data-slot="repeat-mode-icon-one"
            d="M10.75 9.75 12.25 9v4"
            className={cn(
              "origin-[12px_11px] [transition-property:opacity,scale] duration-150 ease-out",
              mode !== "one" && "opacity-0 [scale:0]",
            )}
          />
        </Drawing>
      </svg>
    );
  },
);

/**
 * The middle of a line. It turns round its start and grows, so that it reaches the end of the other
 * line. A turn alone would leave it too short, and skewing it would make it thinner.
 */
const crossing =
  "[transition-property:rotate,stroke-dasharray] duration-200 ease-out [stroke-dasharray:calc(10px_+_var(--glowyx-icon-on)*4.142px)_40px]";

/** Two level arrows that cross while a list is shuffled. In a Toggle it needs no props. */
export const ShuffleToggleIcon = forwardRef<SVGSVGElement, ShuffleToggleIconProps>(
  function ShuffleToggleIcon(
    { on, showDot = true, size, weight, label, className, ...props },
    ref,
  ) {
    return (
      // biome-ignore lint/a11y/noSvgWithoutTitle: stateIconProps hides it, or names it by its label.
      <svg
        ref={ref}
        {...stateIconProps("shuffle-toggle-icon", { on, size, weight, label }, className, props)}
        {...props}
      >
        <Drawing slot="shuffle-toggle-icon" showDot={showDot}>
          <path d="M3 6h2.5M15.5 6h5m-3-3 3 3-3 3M3 16h2.5M15.5 16h5m-3-3 3 3-3 3" />
          <path
            data-slot="shuffle-toggle-icon-crossing"
            d="M5.5 6h14.142"
            className={cn(
              "origin-[5.5px_6px] [rotate:calc(var(--glowyx-icon-on)*45deg)]",
              crossing,
            )}
          />
          <path
            data-slot="shuffle-toggle-icon-crossing"
            d="M5.5 16h14.142"
            className={cn(
              "origin-[5.5px_16px] [rotate:calc(var(--glowyx-icon-on)*-45deg)]",
              crossing,
            )}
          />
        </Drawing>
      </svg>
    );
  },
);
