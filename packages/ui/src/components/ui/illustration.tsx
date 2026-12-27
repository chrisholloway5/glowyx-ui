import { cn } from "cn";
import { type ComponentPropsWithoutRef, forwardRef } from "react";

export interface IllustrationOwnProps {
  /** How wide it is: `sm` 96px, `md` 160px, `lg` 240px, and never wider than its parent. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** The colour of the accent and of the light behind the picture. Default `"primary"`. */
  tone?: "primary" | "neutral" | "warm" | undefined;
  /** What the picture shows, when it says more than the words beside it. Without it, screen readers pass over it. */
  label?: string | undefined;
  /** Moves the parts with `data-draw` and `data-pop` once, as the picture appears. Default `false`. */
  animated?: boolean | undefined;
}

export type IllustrationProps = IllustrationOwnProps & ComponentPropsWithoutRef<"svg">;

/*
 * `--theme()` reads the theme's colours: the variables behind them can hold bare HSL channels.
 * --glow-dark is 0 in light mode and 1 in dark, where a surface has to rise out of the page and the
 * light behind it can be stronger.
 */

const colors = [
  "[--glowyx-art-line:--theme(--color-muted-foreground)]",
  "[--glowyx-art-surface:color-mix(in_oklab,--theme(--color-foreground)_calc(8%_*_var(--glow-dark,0)),--theme(--color-card))]",
  "[--glowyx-art-soft:color-mix(in_oklab,var(--glowyx-art-accent)_calc(16%_+_8%_*_var(--glow-dark,0)),var(--glowyx-art-surface))]",
  // The page's own colours in forced colours, without a light: lines on plain surfaces.
  "forced-colors:[--glowyx-art-line:CanvasText] forced-colors:[--glowyx-art-surface:Canvas] forced-colors:[--glowyx-art-soft:Canvas] forced-colors:[--glowyx-art-accent:CanvasText] forced-colors:[--glowyx-art-glow:transparent]",
].join(" ");

const tones = {
  primary:
    "[--glowyx-art-accent:--theme(--color-primary)] [--glowyx-art-glow:color-mix(in_oklab,var(--glow-1,oklch(0.58_0.22_265))_calc(20%_+_16%_*_var(--glow-dark,0)),transparent)]",
  neutral:
    "[--glowyx-art-accent:color-mix(in_oklab,--theme(--color-foreground)_70%,--theme(--color-background))] [--glowyx-art-glow:color-mix(in_oklab,--theme(--color-foreground)_calc(8%_+_6%_*_var(--glow-dark,0)),transparent)]",
  // Coral alone has 2.6:1 on white, so in light mode some of the text colour deepens it. The light is
  // coral and sun together: sun alone turns green on the dark page.
  warm: "[--glowyx-art-accent:color-mix(in_oklab,var(--glow-2,oklch(0.7_0.19_30))_calc(82%_+_18%_*_var(--glow-dark,0)),--theme(--color-foreground))] [--glowyx-art-glow:color-mix(in_oklab,color-mix(in_oklab,var(--glow-2,oklch(0.7_0.19_30)),var(--glow-3,oklch(0.87_0.16_95)))_calc(26%_+_4%_*_var(--glow-dark,0)),transparent)]",
};

const sizes = {
  sm: "w-(--glowyx-illustration-width,--spacing(24)) [&_[data-detail]]:hidden",
  md: "w-(--glowyx-illustration-width,--spacing(40))",
  lg: "w-(--glowyx-illustration-width,--spacing(60))",
};

/**
 * 550 ms in all. The dash needs a line whose pathLength is 1; a line without one fades in. So does a
 * part with a transform attribute: growing around its own middle would move the point the transform
 * is counted from, and the part with it.
 */
const movement = [
  "@media (prefers-reduced-motion: no-preference){",
  "[data-slot=illustration][data-animated] :is([data-draw],[data-pop]){animation:glowyx-illustration-fade .4s ease-out backwards}",
  "[data-slot=illustration][data-animated] [data-draw][pathLength]{animation:glowyx-illustration-draw .4s ease-in-out backwards}",
  "[data-slot=illustration][data-animated] [data-pop]:not([transform]){transform-box:fill-box;transform-origin:center;",
  "animation:glowyx-illustration-pop .3s cubic-bezier(.3,1.4,.6,1) .25s backwards}}",
  "@keyframes glowyx-illustration-fade{from{opacity:0}}",
  "@keyframes glowyx-illustration-draw{from{stroke-dasharray:1 2;stroke-dashoffset:1.05}to{stroke-dasharray:1 2;stroke-dashoffset:0}}",
  "@keyframes glowyx-illustration-pop{from{opacity:0;scale:.7}}",
].join("");

/**
 * The frame for a picture beside a message. Its children are SVG shapes on a grid of 200 by 150 units:
 * lines of 2 units with round ends and no fill, until a shape says otherwise. They take their colours
 * from the variables --glowyx-art-line, -surface, -soft, -accent and -glow, so that one picture fits
 * every theme and both modes.
 *
 * Kept free of "use client": it works in a server component.
 */
export const Illustration = forwardRef<SVGSVGElement, IllustrationProps>(function Illustration(
  { size = "md", tone = "primary", label, animated = false, className, children, ...props },
  ref,
) {
  return (
    // biome-ignore lint/a11y/noSvgWithoutTitle: it is hidden, or has a name by its label.
    <svg
      ref={ref}
      data-slot="illustration"
      data-size={size}
      data-tone={tone}
      data-animated={animated ? "" : undefined}
      viewBox="0 0 200 150"
      fill="none"
      stroke="var(--glowyx-art-line)"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
      className={cn(
        "aspect-4/3 h-auto max-w-full",
        // The light is a background and no shape: a gradient in the picture would need an id.
        "bg-[radial-gradient(closest-side,var(--glowyx-art-glow),transparent)]",
        colors,
        tones[tone],
        sizes[size],
        className,
      )}
      {...props}
    >
      {children}
      {/* Without href and precedence: React hoists no style out of an svg. */}
      {animated && <style>{movement}</style>}
    </svg>
  );
});
