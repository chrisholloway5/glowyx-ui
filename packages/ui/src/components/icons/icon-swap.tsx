import { cn } from "cn";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  forwardRef,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
} from "react";
import { iconSizes } from "../../lib/state-icon.js";

export interface IconSwapOwnProps<Key extends string = string> {
  /** The icons by name. Their order counts for the movements that have a direction. */
  icons: Readonly<Record<Key, ReactNode>>;
  /** The name of the icon that shows. */
  value: Key;
  /**
   * How one gives way to the next. `"fade"`; `"scale"` with a change of size; `"turn"` with a quarter
   * turn as well; `"slide"` past each other; `"flip"` like the two sides of a card. Default `"scale"`.
   */
  effect?: "fade" | "scale" | "turn" | "slide" | "flip" | undefined;
  /** For `"slide"`: where the icons move when a later one comes. An earlier one comes the other way. Default `"up"`. */
  direction?: "up" | "down" | undefined;
  /** Seconds that a change takes. Default `0.18`. */
  duration?: number | undefined;
  /**
   * The box, which the icons fill: `sm` 16px, `md` 20px, `lg` 24px, or a number of px, all of which
   * grow with the text. Left out, the icons keep their sizes and the box is as large as the largest.
   */
  size?: keyof typeof iconSizes | number | undefined;
  /** What the icon that shows says, for one that stands alone. Without it, screen readers pass over it. */
  label?: string | undefined;
}

export type IconSwapProps<Key extends string = string> = IconSwapOwnProps<Key> &
  Omit<ComponentPropsWithoutRef<"span">, "children">;

/**
 * Where an icon waits: before the one that shows, or after it. The icons lie in a row in the order
 * they were given, so a way back is the way there turned round, and a change in mid-flight goes on
 * from where it is. That needs no memory of the last icon, and so no script.
 */
const waiting = {
  fade: { before: "", after: "" },
  scale: { before: "scale-60", after: "scale-60" },
  turn: { before: "scale-60 rotate-90", after: "scale-60 -rotate-90" },
  flip: { before: "[rotate:y_-180deg]", after: "[rotate:y_180deg]" },
  up: { before: "-translate-y-1/2", after: "translate-y-1/2" },
  down: { before: "translate-y-1/2", after: "-translate-y-1/2" },
};

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

const warned = new Set<string>();

/** In development, says once for each name that there is no such icon. */
function warnAbout(value: string, names: string[]) {
  try {
    if (warned.has(value) || process.env.NODE_ENV === "production") return;
  } catch {
    // Without a bundler there is no `process`, and nobody is developing.
    return;
  }
  warned.add(value);
  console.warn(
    `Glowyx UI: IconSwap has no icon named "${value}", so it shows none. It has: ${names.join(", ")}.`,
  );
}

/**
 * Changes one icon for another with a short movement. All of them stay in the page, one over the
 * other, so the box never changes its size and nothing around it moves.
 */
export const IconSwap = forwardRef<HTMLSpanElement, IconSwapProps>(function IconSwap(
  {
    icons,
    value,
    effect = "scale",
    direction = "up",
    duration = 0.18,
    size,
    label,
    className,
    style,
    ...props
  },
  ref,
) {
  const names = Object.keys(icons);
  const shown = names.indexOf(value);
  if (shown < 0) warnAbout(value, names);
  const away = waiting[effect === "slide" ? direction : effect];
  const side =
    size === undefined
      ? undefined
      : `${(typeof size === "number" ? size : iconSizes[size]) / 16}rem`;
  return (
    <span
      ref={ref}
      data-slot="icon-swap"
      {...(label || props["aria-label"] || props["aria-labelledby"]
        ? { role: "img", "aria-label": label || undefined }
        : { "aria-hidden": true })}
      className={cn(
        "inline-grid shrink-0 align-middle",
        // As important as it is because a Button sizes each svg without "size-" in its classes.
        size !== undefined && "[&_svg:not([class*='size-'])]:size-full!",
        effect === "flip" && "perspective-dramatic",
        className,
      )}
      style={
        {
          "--glowyx-icon-swap-duration": `${duration}s`,
          width: side,
          height: side,
          ...style,
        } as CSSProperties
      }
      {...props}
    >
      {names.map((name, index) => (
        <span
          key={name}
          data-slot="icon-swap-item"
          data-selected={index === shown ? "" : undefined}
          aria-hidden
          className={cn(
            "col-start-1 row-start-1 grid place-items-center transition-[opacity,visibility,scale,rotate,translate] duration-(--glowyx-icon-swap-duration) ease-out motion-reduce:transition-none",
            effect === "flip" && "backface-hidden",
            index !== shown && [
              "invisible opacity-0",
              index < shown ? away.before : away.after,
              // Two that fade at the same pace show through each other.
              effect === "fade" && "duration-[calc(var(--glowyx-icon-swap-duration)/2)]",
            ],
          )}
        >
          {icons[name]}
        </span>
      ))}
    </span>
  );
  // forwardRef drops the type parameter, which checks `value` against the names of the icons.
}) as <Key extends string>(
  props: IconSwapProps<Key> & RefAttributes<HTMLSpanElement>,
) => ReactElement;
