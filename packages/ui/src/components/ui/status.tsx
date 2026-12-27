import { cn } from "cn";
import { CircleMinusIcon, ClockIcon, type LucideIcon } from "lucide-react";
import { type ForwardedRef, forwardRef, type ReactNode } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { statusIcons } from "../../lib/status-styles.js";
import { type Tone, toneRing, toneSurfaces } from "../../lib/tone-styles.js";

interface StatusSharedProps {
  /**
   * What the state means. `progress` is for something under way. A word of your own that isn't one of
   * these is drawn as `"default"`, the grey one.
   */
  tone?: "default" | "info" | "success" | "warning" | "error" | "progress" | undefined;
  /** Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** A slow ring round the dot, for what is going on right now. Default `false`. */
  pulse?: boolean | undefined;
}

export interface StatusOwnProps extends StatusSharedProps {
  /**
   * A dot before the word, the tone's icon, whose shape differs from tone to tone, or a pill with a dot,
   * tinted or with a line round it. Default `"dot"`.
   */
  variant?: "dot" | "icon" | "soft" | "outline" | undefined;
  /** Stands in place of the dot or the tone's icon. Null shows none. */
  icon?: ReactNode | undefined;
  /** Has a screen reader read the state when it changes while somebody watches. Default `false`. */
  live?: boolean | undefined;
  /** The word. Required: a colour alone tells nothing to somebody who can't see it. */
  children: ReactNode;
}

export type StatusProps = StatusOwnProps & Omit<PartProps<"span">, "children">;

type StatusTone = NonNullable<StatusSharedProps["tone"]>;

const surfaceTones: Record<StatusTone, Tone> = {
  default: "default",
  info: "info",
  success: "success",
  warning: "warning",
  error: "error",
  progress: "brand",
};

/** Each has a shape of its own, for a print without colour and for eyes that see few. */
const icons: Record<StatusTone, LucideIcon> = {
  ...statusIcons,
  default: CircleMinusIcon,
  progress: ClockIcon,
};

/** The tone may be a word from a server that nobody here knows. */
const knownTone = (tone: StatusTone): StatusTone =>
  Object.hasOwn(surfaceTones, tone) ? tone : "default";

const dotClasses = {
  base: "relative inline-block shrink-0 rounded-full bg-(--glowyx-tone) transition-colors duration-150 [print-color-adjust:exact] motion-reduce:transition-none forced-colors:bg-[CanvasText]",
  size: { sm: "size-1.5", md: "size-2", lg: "size-2.5" },
  // The browser's compositor moves it, with nothing to paint again: a table may have hundreds.
  pulse:
    "after:absolute after:inset-0 after:animate-ping after:rounded-full after:bg-inherit after:opacity-[calc(0.55_+_0.2_*_var(--glow-dark,0))] after:[animation-duration:2.4s] motion-reduce:after:scale-200 motion-reduce:after:animate-none motion-reduce:after:opacity-30 forced-colors:motion-reduce:after:hidden",
};

const dotLook = (tone: StatusTone, size: "sm" | "md" | "lg", pulse: boolean) =>
  cn(
    toneRing[surfaceTones[tone]],
    dotClasses.base,
    dotClasses.size[size],
    pulse && dotClasses.pulse,
  );

const textSizes = {
  sm: "gap-1.5 text-xs/4",
  md: "gap-2 text-sm/5",
  lg: "gap-2 text-base/6",
};

/** 20, 24 and 28px high. */
const pillSizes = { sm: "gap-1.5 px-2", md: "gap-1.5 px-2.5", lg: "gap-2 px-3" };

const iconSizes = {
  sm: "[&>svg:not([class*='size-'])]:size-3.5",
  md: "[&>svg:not([class*='size-'])]:size-4",
  lg: "[&>svg:not([class*='size-'])]:size-5",
};

/** How something is: a dot or an icon with a word. For a count or a category take Badge. */
export const Status = forwardRef<HTMLSpanElement, StatusProps>(function Status(
  {
    tone: ownTone = "default",
    variant = "dot",
    size = "md",
    pulse = false,
    icon,
    live = false,
    children,
    ...props
  },
  ref,
) {
  const tone = knownTone(ownTone);
  const isPill = variant === "soft" || variant === "outline";
  const Icon = icons[tone];
  const mark =
    icon !== undefined ? (
      icon
    ) : variant === "icon" ? (
      <Icon />
    ) : (
      <span data-slot="status-dot" className={dotLook(tone, size, pulse)} />
    );

  return usePart(
    "span",
    "status",
    cn(
      "inline-flex max-w-full items-start text-start font-medium",
      textSizes[size],
      isPill && [
        toneSurfaces[variant][surfaceTones[tone]],
        pillSizes[size],
        // Two lines in a pill would have half circles at their sides. A square theme stays square.
        "rounded-(--glowyx-status-radius,min(calc(var(--radius)*4),0.875rem)) py-px transition-colors duration-150 [print-color-adjust:exact] motion-reduce:transition-none",
      ],
    ),
    {
      ...(live && { role: "status", "aria-atomic": true }),
      ...props,
      children: (
        <>
          {mark != null && mark !== false && (
            <span
              data-slot="status-mark"
              aria-hidden="true"
              className={cn(
                // As high as a line, so that it stands beside the first one of several.
                "flex h-[1lh] shrink-0 items-center text-(--glowyx-tone)",
                toneRing[surfaceTones[tone]],
                iconSizes[size],
              )}
            >
              {mark}
            </span>
          )}
          <span
            data-slot="status-label"
            // self-baseline: the line of the word is the status's, and not the edge of the dot.
            className="wrap-break-word min-w-0 self-baseline"
            suppressHydrationWarning={props.suppressHydrationWarning}
          >
            {children}
          </span>
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    { "data-tone": tone, "data-variant": variant, "data-size": size },
  );
});

export interface StatusDotOwnProps extends StatusSharedProps {
  /** What the dot says, such as `"Online"`: it is read in its place. */
  label: string;
}

export type StatusDotProps = StatusDotOwnProps & Omit<PartProps<"span">, "aria-label" | "children">;

/** The dot alone, for a place without room for the word, such as the corner of a picture. */
export const StatusDot = forwardRef<HTMLSpanElement, StatusDotProps>(function StatusDot(
  { tone: ownTone = "default", size = "md", pulse = false, label, ...props },
  ref,
) {
  const tone = knownTone(ownTone);
  return usePart(
    "span",
    "status-dot",
    dotLook(tone, size, pulse),
    props,
    ref as ForwardedRef<HTMLElement>,
    { role: "img", "aria-label": label, "data-tone": tone, "data-size": size },
  );
});
