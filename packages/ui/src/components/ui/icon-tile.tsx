import { cn } from "cn";
import { type ForwardedRef, forwardRef } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { type Tone, toneSurfaces } from "../../lib/tone-styles.js";

export interface IconTileOwnProps {
  /**
   * How the shape is drawn: tinted, filled, a line around a card's surface, or a surface with light
   * rising from its lower edge. Default `"soft"`.
   */
  variant?: "soft" | "solid" | "outline" | "glow" | undefined;
  /** What it is about, which sets the colour. `"default"` is neutral. Default `"brand"`. */
  tone?: Tone | undefined;
  /**
   * `sm` 32px with an icon of 16, `md` 40 with 20, `lg` 48 with 24, `xl` 64 with 32. An icon with a
   * size class of its own keeps it. Default `"md"`.
   */
  size?: "sm" | "md" | "lg" | "xl" | undefined;
  /** The corners of a square follow `--radius`. Default `"square"`. */
  shape?: "square" | "circle" | undefined;
  /**
   * What the icon says, for a tile that stands alone. Without it screen readers pass over the tile,
   * because the words beside it say the same.
   */
  label?: string | undefined;
}

export type IconTileProps = PartProps<"span"> & IconTileOwnProps;

/**
 * The colour of each tone as a light, and as an icon on its own tint. Yellow has 1.6:1 on white, so
 * in light mode its icon is a dark amber and its tint is stronger. The others take a little of the text's
 * colour, so that letters keep 4.5:1 on the tint with every brand preset. `--glow-dark` is 0 in light
 * mode and 1 in dark.
 */
const toneClasses: Record<Tone, string> = {
  default:
    "[--glowyx-icon-tile-tone:--theme(--color-foreground)] [--glowyx-icon-tile-ink:--theme(--color-foreground)]",
  brand:
    "[--glowyx-icon-tile-tone:--theme(--color-primary)] [--glowyx-icon-tile-ink:color-mix(in_oklab,--theme(--color-primary)_85%,--theme(--color-foreground))]",
  info: "[--glowyx-icon-tile-tone:--theme(--color-info)] [--glowyx-icon-tile-ink:color-mix(in_oklab,--theme(--color-info)_85%,--theme(--color-foreground))]",
  success:
    "[--glowyx-icon-tile-tone:--theme(--color-success)] [--glowyx-icon-tile-ink:color-mix(in_oklab,--theme(--color-success)_85%,--theme(--color-foreground))]",
  warning:
    "[--glowyx-icon-tile-tone:--theme(--color-warning)] [--glowyx-icon-tile-ink:color-mix(in_oklab,--theme(--color-warning)_calc(50%_+_50%_*_var(--glow-dark,0)),--theme(--color-warning-foreground))] [--glowyx-icon-tile-tint:calc(24%_-_8%_*_var(--glow-dark,0))]",
  error:
    "[--glowyx-icon-tile-tone:--theme(--color-destructive)] [--glowyx-icon-tile-ink:color-mix(in_oklab,--theme(--color-destructive)_85%,--theme(--color-foreground))]",
};

/** Every one has a line, if only a clear one: it is what forced colours leave of the shape. */
const variantClasses = {
  soft: "border border-transparent bg-[color-mix(in_oklab,var(--glowyx-icon-tile-tone)_var(--glowyx-icon-tile-tint),transparent)] text-(--glowyx-icon-tile-ink) [print-color-adjust:exact]",
  solid: "",
  outline: "border border-border bg-card text-(--glowyx-icon-tile-ink) shadow-xs",
  glow: [
    "border border-[color-mix(in_oklab,var(--glowyx-icon-tile-tone)_30%,--theme(--color-border))] bg-card text-(--glowyx-icon-tile-ink)",
    "bg-[radial-gradient(100%_75%_at_50%_112%,color-mix(in_oklab,var(--glowyx-icon-tile-tone)_calc(38%_+_22%_*_var(--glow-dark,0)),transparent),transparent)] forced-colors:bg-none",
    // The edge that catches the light, which only a dark surface shows.
    "inset-shadow-[0_1px_0_color-mix(in_oklab,--theme(--color-foreground)_calc(16%_*_var(--glow-dark,0)),transparent)]",
  ].join(" "),
};

const sizeClasses = {
  sm: "size-(--glowyx-icon-tile-size,--spacing(8)) text-xs [&_svg:not([class*='size-'])]:size-[calc(var(--glowyx-icon-tile-size,--spacing(8))/2)]",
  md: "size-(--glowyx-icon-tile-size,--spacing(10)) text-sm [&_svg:not([class*='size-'])]:size-[calc(var(--glowyx-icon-tile-size,--spacing(10))/2)]",
  lg: "size-(--glowyx-icon-tile-size,--spacing(12)) text-base [&_svg:not([class*='size-'])]:size-[calc(var(--glowyx-icon-tile-size,--spacing(12))/2)]",
  xl: "size-(--glowyx-icon-tile-size,--spacing(16)) text-xl [&_svg:not([class*='size-'])]:size-[calc(var(--glowyx-icon-tile-size,--spacing(16))/2)]",
};

/** A full --radius would make a circle of the smallest. */
const cornerClasses = {
  sm: "rounded-(--glowyx-icon-tile-radius,calc(var(--radius)*0.5))",
  md: "rounded-(--glowyx-icon-tile-radius,calc(var(--radius)*0.625))",
  lg: "rounded-(--glowyx-icon-tile-radius,calc(var(--radius)*0.75))",
  xl: "rounded-(--glowyx-icon-tile-radius,--theme(--radius-lg))",
};

/** An icon, two letters or an emoji on a tinted shape that keeps its size beside any text. */
export const IconTile = forwardRef<HTMLElement, IconTileProps>(function IconTile(
  { variant = "soft", tone = "brand", size = "md", shape = "square", label, ...props },
  ref,
) {
  return usePart(
    "span",
    "icon-tile",
    cn(
      "inline-flex shrink-0 select-none items-center justify-center overflow-hidden whitespace-nowrap font-medium leading-none [&_svg]:shrink-0",
      // A press on it is a press on the button or the link it stands in.
      "[:is(a,button)_&]:pointer-events-none",
      "[--glowyx-icon-tile-tint:calc(12%_+_6%_*_var(--glow-dark,0))]",
      toneClasses[tone],
      variant === "solid" ? toneSurfaces.solid[tone] : variantClasses[variant],
      sizeClasses[size],
      shape === "circle" ? "rounded-full" : cornerClasses[size],
    ),
    props,
    ref as ForwardedRef<HTMLElement>,
    {
      "data-variant": variant,
      "data-tone": tone,
      "data-size": size,
      ...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true }),
    },
  );
});
