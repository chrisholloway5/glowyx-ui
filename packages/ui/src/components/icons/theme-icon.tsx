import { cn } from "cn";
import { type ComponentPropsWithoutRef, forwardRef } from "react";
import { type StateIconOwnProps, stateIconProps } from "../../lib/state-icon.js";

export interface ThemeIconOwnProps extends Pick<StateIconOwnProps, "size" | "weight" | "label"> {
  /**
   * The theme to show. Left out, the icon follows the theme of the page around it, in CSS alone: it
   * is right in the first picture of a page that a server sent.
   */
  theme?: "light" | "dark" | "system" | undefined;
  /**
   * `"next"` shows what a press will bring: the moon in a light page and the sun in a dark one.
   * `system` looks the same either way. Default `"current"`.
   */
  shows?: "current" | "next" | undefined;
}

export type ThemeIconProps = ThemeIconOwnProps & Omit<ComponentPropsWithoutRef<"svg">, "children">;

/**
 * 0 for the sun and 1 for the moon, read from the theme's own --glow-dark. A theme made for shadcn/ui
 * has no such token, and there the class around the icon says it.
 */
const followTheme = {
  current: "[--glowyx-icon-on:var(--glow-dark,0)] [.dark_&]:[--glowyx-icon-on:var(--glow-dark,1)]",
  next: "[--glowyx-icon-on:calc(1_-_var(--glow-dark,0))] [.dark_&]:[--glowyx-icon-on:calc(1_-_var(--glow-dark,1))]",
};

const fades = "transition-[opacity,scale] duration-200 ease-out origin-center";

/**
 * Sun and moon are one circle, drawn at the moon's size and made smaller for the sun. Its line is made
 * thicker by as much, so that it keeps its width. No mask is needed, and so no id that an icon in a
 * hidden menu could take from the others.
 */
const disc =
  "origin-center transition-[scale,rotate,stroke-width] duration-300 ease-out [scale:calc(4/9_+_var(--glowyx-icon-on)*5/9)] [rotate:calc((1_-_var(--glowyx-icon-on))*-90deg)] [stroke-width:calc((2.25_-_var(--glowyx-icon-on)*1.25)*var(--glowyx-theme-icon-line))]";

const lines = {
  light: "[--glowyx-theme-icon-line:1.5px]",
  regular: "[--glowyx-theme-icon-line:2px]",
  bold: "[--glowyx-theme-icon-line:2.5px]",
};

/** A sun that turns into a moon with the theme. Without props it follows the page and needs no script. */
export const ThemeIcon = forwardRef<SVGSVGElement, ThemeIconProps>(function ThemeIcon(
  { theme, shows = "current", size, weight = "regular", label, className, ...props },
  ref,
) {
  const system = theme === "system";
  const moon = (theme === "dark") !== (shows === "next");
  const own = { on: theme && !system ? moon : false, size, weight, label };
  return (
    // biome-ignore lint/a11y/noSvgWithoutTitle: stateIconProps hides it, or names it by its label.
    <svg
      ref={ref}
      {...stateIconProps(
        "theme-icon",
        own,
        cn(lines[weight], theme === undefined && followTheme[shows], className),
        props,
      )}
      // Without a theme only CSS knows which of the two it is.
      data-on={theme && !system && moon ? "" : undefined}
      data-off={theme && !system && !moon ? "" : undefined}
      {...props}
    >
      <g data-slot="theme-icon-sky" className={cn(fades, system && "scale-50 opacity-0")}>
        <path
          data-slot="theme-icon-rays"
          d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"
          className={cn(
            fades,
            "duration-150 opacity-[calc(1_-_var(--glowyx-icon-on))] [scale:calc(1_-_var(--glowyx-icon-on)*0.5)]",
          )}
        />
        <g data-slot="theme-icon-disc" className={disc}>
          {/* The whole circle, from one tip of the crescent to the other and on through the dark side. */}
          <path
            data-slot="theme-icon-edge"
            d="M20.985 11.485A9 9 0 1 1 12.515 3.015 9 9 0 0 1 20.985 11.485Z"
            pathLength={100}
            className="transition-[stroke-dasharray] duration-300 ease-out [stroke-dasharray:calc(100px_-_var(--glowyx-icon-on)*23.17px)_calc(var(--glowyx-icon-on)*23.17px)]"
          />
          {/* The crescent's inner edge. Clear until it is drawn, or its round end would be a dot. */}
          <path
            data-slot="theme-icon-shade"
            d="M20.985 11.485A6 6 0 0 1 12.515 3.015"
            pathLength={100}
            className="opacity-(--glowyx-icon-on) transition-[stroke-dashoffset,opacity] duration-300 ease-out [stroke-dasharray:100px] [stroke-dashoffset:calc((1_-_var(--glowyx-icon-on))*100px)]"
          />
        </g>
      </g>
      {/* Only where a theme is named: the page around it is always light or dark. */}
      {theme && (
        <g data-slot="theme-icon-system" className={cn(fades, !system && "scale-75 opacity-0")}>
          <rect x="2" y="3" width="20" height="14" rx="2" />
          <path d="M8 21h8m-4-4v4" />
          <circle cx="12" cy="10" r="3" strokeWidth="1.5" />
          <path d="M12 7a3 3 0 0 1 0 6Z" fill="currentColor" stroke="none" />
        </g>
      )}
    </svg>
  );
});
