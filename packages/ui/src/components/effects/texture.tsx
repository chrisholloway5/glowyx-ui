import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cn } from "cn";
import { type CSSProperties, forwardRef } from "react";
import { backgroundClasses } from "../../lib/background-frame.js";
import { fibreTile, fleckTile, grainSize, grainTile } from "../../lib/texture-tiles.js";

/** A tile of the grain, `wide` and `high` times its size. Pulled one way alone its dots become strokes. */
const grain = (wide = 1, high = wide) =>
  `var(--glowyx-texture-tile) 0 0/calc(var(--glowyx-texture-dot)*${grainSize * wide}) calc(var(--glowyx-texture-dot)*${grainSize * high})`;
/** A drawing in two sizes, one over the other. They meet again so far away that no pattern shows. */
const drawn = (first: number, second: number) =>
  [first, second]
    .map(
      (size, i) =>
        `var(--glowyx-texture-shapes) ${i * 37}px ${i * 19}px/calc(var(--glowyx-texture-scale)*${size}px)`,
    )
    .join();
const line = (at: number) => `calc(var(--glowyx-texture-scale)*${at}px)`;

interface Material {
  /** The tiles it is made of, once each: the sheet may name one of them several times. */
  tile?: string | undefined;
  shapes?: string | undefined;
  sheet: string;
}

const materials: Record<NonNullable<TextureOwnProps["variant"]>, Material> = {
  grain: { tile: grainTile, sheet: grain() },
  paper: { tile: grainTile, shapes: fibreTile, sheet: `${drawn(181, 131)},${grain()}` },
  // Threads along and threads across.
  linen: { tile: grainTile, sheet: `${grain(6, 1)},${grain(1, 6)}` },
  brushed: { tile: grainTile, sheet: grain(24, 1) },
  speckle: { shapes: fleckTile, sheet: drawn(113, 71) },
  scanlines: {
    sheet: `repeating-linear-gradient(#000 0 ${line(1)},#0000 0 ${line(2)},#fff 0 ${line(3)},#0000 0 ${line(4)})`,
  },
};

const styles = (variant: keyof typeof materials) => {
  const { tile, shapes, sheet } = materials[variant];
  return [
    `[data-glowyx-texture][data-variant=${variant}]{`,
    tile &&
      `--glowyx-texture-tile:${tile};--glowyx-texture-dot:calc(var(--glowyx-texture-scale)*1px);`,
    shapes && `--glowyx-texture-shapes:${shapes};`,
    `background:${sheet}}`,
    // One dot of the grain is one dot of the screen. On a sharp one it would look like sand otherwise.
    tile &&
      `@media (min-resolution:1.5dppx){[data-glowyx-texture][data-variant=${variant}]{--glowyx-texture-dot:calc(var(--glowyx-texture-scale)*.5px)}}`,
  ]
    .filter(Boolean)
    .join("");
};

// The strongest is 6% of lightness away from a white surface, and muted text on the page keeps 4.5:1 there.
const strengths = { subtle: "opacity-3", medium: "opacity-5", strong: "opacity-8" };

export interface TextureOwnProps {
  /**
   * The material: even grain, paper with long fibres, woven linen, metal brushed along its length, a few
   * larger flecks, or level hairlines every 4 px. Default `"grain"`.
   */
  variant?: "grain" | "paper" | "linen" | "brushed" | "speckle" | "scanlines" | undefined;
  /** How much of it one sees. An opacity of your own, such as `opacity-12`, wins. Default `"subtle"`. */
  strength?: "subtle" | "medium" | "strong" | undefined;
  /** `"coarse"` draws it twice as large. Default `"fine"`. */
  scale?: "fine" | "coarse" | undefined;
  /** Lays it over what its parent holds, for a picture that fills it, instead of behind that. Default `false`. */
  over?: boolean | undefined;
}

/** No children: it lies on a surface, and is hidden from screen readers. */
export type TextureProps = Omit<useRender.ComponentProps<"div">, "ref" | "children"> &
  TextureOwnProps;

/**
 * Fine grain, paper or weave over a surface, so that flat colour feels like a material. Put it first
 * inside its parent, which it fills: the parent needs `position: relative; isolation: isolate`, or
 * `className="relative isolate"` with Tailwind, and a background of its own.
 */
export const Texture = forwardRef<HTMLElement, TextureProps>(function Texture(
  {
    variant = "grain",
    strength = "subtle",
    scale = "fine",
    over = false,
    render,
    className,
    style,
    ...props
  },
  ref,
) {
  const own: Record<string, unknown> = {
    "aria-hidden": "true",
    "data-glowyx-texture": "",
    "data-variant": variant,
    className: cn(backgroundClasses, strengths[strength], over && "z-1", className),
    style: { "--glowyx-texture-scale": scale === "coarse" ? 2 : 1, ...style } as CSSProperties,
    children: (
      // Each material by itself, so that a page holds the tiles it shows and no others. Spread, because
      // @types/react 18 lacks href and precedence on style; React 19 hoists it.
      <style {...{ href: `glowyx-texture-${variant}`, precedence: "default" }}>
        {styles(variant)}
      </style>
    ),
  };

  return useRender({ defaultTagName: "div", render, ref, props: mergeProps<"div">(props, own) });
});
