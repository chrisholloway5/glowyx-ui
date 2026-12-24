"use client";

import { cn } from "cn";
import {
  type ComponentPropsWithoutRef,
  createContext,
  createElement,
  forwardRef,
  type ReactNode,
  useContext,
  useMemo,
  useRef,
} from "react";
import { type IconMotionOptions, useIconMotion } from "../../hooks/use-icon-motion.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import type { IconMotion, IconPart } from "../../lib/icon-parts.js";
import { iconSizes, iconWeights } from "../../lib/state-icon.js";

export type { IconMotion, IconPart };

interface IconLook {
  /**
   * `sm` 16px, `md` 20px, `lg` 24px, or a number of px, all of which grow with the text. Left out, a
   * Button or a Toggle around it sets the size, and elsewhere it is `md`.
   */
  size?: keyof typeof iconSizes | number | undefined;
  /** The width of the lines: `light` 1.5, `regular` 2, `bold` 2.5 units of 24. Default `"regular"`. */
  weight?: keyof typeof iconWeights | undefined;
  /**
   * `"duotone"` tints the closed shapes with 18% of the icon's colour. A drawing without any stays as
   * it is. Default `"line"`.
   */
  look?: "line" | "duotone" | undefined;
}

export interface AnimatedIconOwnProps extends IconLook, IconMotionOptions {
  /** The drawing, on a grid of 24 by 24, and how its parts move. Best a constant outside the component. */
  parts: readonly IconPart[];
  /** The icon's name, for one that stands alone. Without it, screen readers pass over the icon. */
  label?: string | undefined;
  /** Turns the drawing round in right-to-left text, for one that points along it. Default `false`. */
  mirror?: boolean | undefined;
}

export type AnimatedIconProps = AnimatedIconOwnProps &
  Omit<ComponentPropsWithoutRef<"svg">, "children">;

export interface AnimatedIconDefaultsProps
  extends IconLook,
    Pick<IconMotionOptions, "trigger" | "speed"> {
  children?: ReactNode | undefined;
}

type Defaults = Omit<AnimatedIconDefaultsProps, "children">;

const DefaultsContext = createContext<Defaults>({});

/**
 * Sets how all animated icons inside it look and when they play. A prop on an icon wins, and one of
 * these inside another changes only what it names.
 */
export function AnimatedIconDefaults({
  size,
  weight,
  look,
  trigger,
  speed,
  children,
}: AnimatedIconDefaultsProps) {
  const outer = useContext(DefaultsContext);
  const value = useMemo(
    () => ({
      size: size ?? outer.size,
      weight: weight ?? outer.weight,
      look: look ?? outer.look,
      trigger: trigger ?? outer.trigger,
      speed: speed ?? outer.speed,
    }),
    [outer, size, weight, look, trigger, speed],
  );
  return <DefaultsContext.Provider value={value}>{children}</DefaultsContext.Provider>;
}

/** One element of the drawing. `useIconMotion` finds it by its `data-part`. */
function drawPart({ shape, attrs, fill, motion }: IconPart, index: number, tinted: boolean) {
  const origin = motion?.origin && {
    transformOrigin: motion.origin.map((at) => `${at}px`).join(" "),
  };
  const drawing = { ...attrs, ...(fill && tinted && { fill: "currentColor", fillOpacity: 0.18 }) };
  // The origin would move what a `transform` of the part's own has turned, so that one stays inside.
  if (origin && attrs.transform !== undefined) {
    return (
      <g key={index} data-part={index} style={origin}>
        {createElement(shape, drawing)}
      </g>
    );
  }
  return createElement(shape, { key: index, "data-part": index, style: origin, ...drawing });
}

/**
 * An icon whose parts move when the button, the link or the menu item around it is hovered or gets the
 * keyboard's focus. The server draws it at rest, and the browser's own animations move it.
 */
export const AnimatedIcon = forwardRef<SVGSVGElement, AnimatedIconProps>(function AnimatedIcon(
  {
    parts,
    size,
    weight,
    look,
    trigger,
    repeat,
    rest,
    speed,
    playKey,
    actionsRef,
    label,
    mirror = false,
    className,
    ...props
  },
  forwardedRef,
) {
  const defaults = useContext(DefaultsContext);
  const icon = useRef<SVGSVGElement>(null);
  const ref = useMergedRefs(icon, forwardedRef);
  useIconMotion(icon, parts, {
    trigger: trigger ?? defaults.trigger,
    repeat,
    rest,
    speed: speed ?? defaults.speed,
    playKey,
    actionsRef,
  });

  const wanted = size ?? defaults.size ?? "md";
  // In rem, so that the icon grows with the reader's text, as an icon in a Button does.
  const side = `${(typeof wanted === "number" ? wanted : iconSizes[wanted]) / 16}rem`;
  const tinted = (look ?? defaults.look) === "duotone";
  return (
    // biome-ignore lint/a11y/noSvgWithoutTitle: hidden from screen readers unless it has a label.
    <svg
      ref={ref}
      data-slot="animated-icon"
      viewBox="0 0 24 24"
      width={side}
      height={side}
      fill="none"
      stroke="currentColor"
      strokeWidth={iconWeights[weight ?? defaults.weight ?? "regular"]}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...(label || props["aria-label"] || props["aria-labelledby"]
        ? { role: "img", "aria-label": label || undefined }
        : { "aria-hidden": true })}
      className={cn(
        "shrink-0",
        mirror && "rtl:-scale-x-100",
        // Not a utility. A Button gives its own size to each svg without "size-" in its classes, and a
        // size that was asked for on the icon itself has to win over that.
        size !== undefined && "glowyx-size-given",
        className,
      )}
      {...props}
    >
      {parts.map((part, index) => drawPart(part, index, tinted))}
    </svg>
  );
});
