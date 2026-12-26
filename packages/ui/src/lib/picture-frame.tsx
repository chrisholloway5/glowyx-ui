import { cn } from "cn";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  forwardRef,
  type ReactNode,
  useId,
} from "react";

/**
 * What every drawn picture of ours is made of: its colours by day and at dusk, its light, and the svg
 * that fills any box. No "use client": a server draws them.
 */

/** A shade, by its place in the picture: from the air to the nearest shapes, then what the light makes. */
type Shade =
  "sky" | "haze" | "far" | "mid" | "near" | "deep" | "pale" | "warm" | "sun" | "lit" | "skin";

/** Some of one colour in another. */
export const mix = (color: string, percent: number, into: string) =>
  `color-mix(in oklab, ${color} ${percent}%, ${into})`;

const brand = "var(--primary)";
const coral = "var(--glow-2, oklch(0.7 0.19 30))";
const amber = "var(--glow-3, oklch(0.87 0.16 95))";

/**
 * Each shade by day and at dusk. By day what is near is darker, at dusk too, but all of it is deep, and
 * `lit` turns from a cool pane into a warm light. White and black stand for paper and night: the page's
 * own background can't, as a picture may be asked to stay light in a dark page.
 */
const shades: Readonly<Record<Shade, readonly [day: string, dusk: string]>> = {
  sky: [mix(brand, 13, "white"), mix(brand, 29, "black")],
  haze: [mix(coral, 13, "white"), mix(coral, 34, mix(brand, 46, "black"))],
  far: [mix(brand, 25, "white"), mix(brand, 50, "black")],
  mid: [mix(brand, 43, "white"), mix(brand, 41, "black")],
  near: [mix(brand, 72, "white"), mix(brand, 32, "black")],
  deep: [mix(brand, 62, "black"), mix(brand, 21, "black")],
  pale: [mix(amber, 5, "white"), mix(brand, 63, "black")],
  warm: [mix(coral, 62, "white"), mix(coral, 66, mix(brand, 30, "black"))],
  sun: [mix(amber, 72, "white"), mix(amber, 90, "white")],
  lit: [mix(brand, 18, "white"), mix(amber, 88, coral)],
  skin: [mix(coral, 40, mix(amber, 22, "white")), mix(coral, 48, mix(brand, 34, "black"))],
};

const shade = (name: Shade) => `var(--glowyx-picture-${name})`;

const palette = Object.fromEntries(
  Object.entries(shades).map(([name, [day, dusk]]) => [
    `--glowyx-picture-${name}`,
    `color-mix(in oklab, ${day}, ${dusk} calc(var(--glowyx-picture-dusk) * 100%))`,
  ]),
);

/** The shades, as `fill` takes them. */
export const c = Object.fromEntries(
  Object.keys(shades).map((name) => [name, shade(name as Shade)]),
) as Readonly<Record<Shade, string>>;

/** Faint by day and strong at dusk: the light round a lamp. */
export const glowing: CSSProperties = { opacity: "calc(0.3 + 0.45 * var(--glowyx-picture-dusk))" };

/** The gradients of one picture, as `fill` takes them. */
export interface Fills {
  /** From the sky down to the haze. */
  sky: string;
  /** Light that ends in nothing, from the middle. */
  halo: string;
  /** Shadow that comes in from the side away from the light. */
  shadow: string;
  /** Light that falls and fades. */
  ray: string;
}

/** Panes in rows and columns. */
export const windows = (
  across: readonly number[],
  down: readonly number[],
  width = 34,
  height = 48,
) =>
  down.flatMap((y) =>
    across.map((x) => <rect key={`${x} ${y}`} x={x} y={y} width={width} height={height} />),
  );

const crops = {
  start: "xMinYMid slice",
  center: "xMidYMid slice",
  end: "xMaxYMid slice",
} as const;

const dusks = { day: 0, dusk: 1 } as const;

/** The label in lines of some 24 letters: SVG doesn't wrap text. */
function linesOf(text: string): string[] {
  const lines: string[] = [];
  for (const word of text.split(" ")) {
    const last = lines.at(-1);
    if (last !== undefined && last.length + word.length < 24)
      lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}

export interface PictureFrameOwnProps {
  /** What a screen reader says. `""` makes it decoration. */
  label?: string | undefined;
  /** Default: `day` in light mode and `dusk` in dark mode, without a script. */
  light?: "day" | "dusk" | undefined;
  /**
   * The part that stays when the box is narrower than the drawing. `start` keeps the quiet third, for
   * words, and `end` the subject. Default `center`.
   */
  focus?: "start" | "center" | "end" | undefined;
}

export type PictureFrameProps = PictureFrameOwnProps &
  Omit<ComponentPropsWithoutRef<"svg">, "children" | "viewBox" | "preserveAspectRatio"> & {
    label: string;
    /** The part of the drawing that is shown. Default: all of a scene, `0 0 1200 800`. */
    view?: string | undefined;
    draw: (fills: Fills) => ReactNode;
  };

/** The svg round a drawing: its box, its name, its gradients, and what a wireframe shows for it. */
export const PictureFrame = forwardRef<SVGSVGElement, PictureFrameProps>(function PictureFrame(
  { label: name, light, focus = "center", view = "0 0 1200 800", draw, className, style, ...props },
  ref,
) {
  // Fixed ids are why copied drawings lose their colours: the second takes the first one's gradients,
  // and none when that one is hidden. React's own ids hold signs that url() would need escaped.
  const id = `glowyx-picture-${useId().replace(/[^\w-]/g, "")}`;
  const fills = {
    sky: `url(#${id}-sky)`,
    halo: `url(#${id}-halo)`,
    shadow: `url(#${id}-shadow)`,
    ray: `url(#${id}-ray)`,
  };
  const lines = linesOf(name);

  return (
    // biome-ignore lint/a11y/noSvgWithoutTitle: named or hidden in the spread below; a title would show as a tooltip
    <svg
      ref={ref}
      data-slot="sample-picture"
      {...(name ? { role: "img", "aria-label": name } : { "aria-hidden": true })}
      {...props}
      className={cn("block aspect-3/2 h-full w-full forced-color-adjust-none", className)}
      style={
        {
          "--glowyx-picture-dusk": light ? dusks[light] : "var(--glow-dark, 0)",
          ...palette,
          ...style,
        } as CSSProperties
      }
    >
      {/* Mirrored in here and not on the root, whose own corners, borders and transforms are the caller's. */}
      <g
        data-slot="sample-picture-drawing"
        className="origin-center in-[.wireframe]:hidden rtl:[transform:scaleX(-1)]"
      >
        <svg
          aria-hidden="true"
          width="100%"
          height="100%"
          viewBox={view}
          preserveAspectRatio={crops[focus]}
        >
          <defs>
            <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={c.sky} />
              <stop offset="1" stopColor={c.haze} />
            </linearGradient>
            <radialGradient id={`${id}-halo`}>
              <stop offset="0" stopColor={c.sun} stopOpacity="0.8" />
              <stop offset="0.35" stopColor={c.sun} stopOpacity="0.32" />
              <stop offset="1" stopColor={c.sun} stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`${id}-shadow`} x1="0" y1="0" x2="1" y2="0.3">
              <stop offset="0.35" stopColor={c.deep} stopOpacity="0" />
              <stop offset="1" stopColor={c.deep} stopOpacity="0.3" />
            </linearGradient>
            <linearGradient id={`${id}-ray`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={c.pale} stopOpacity="0.75" />
              <stop offset="1" stopColor={c.pale} stopOpacity="0.15" />
            </linearGradient>
          </defs>
          {draw(fills)}
        </svg>
      </g>
      {/* What a wireframe shows for a picture. Out here its lines go from corner to corner of any box. */}
      <g data-slot="sample-picture-wireframe" className="not-in-[.wireframe]:hidden">
        <rect width="100%" height="100%" fill="var(--muted)" />
        <line x1="0" y1="0" x2="100%" y2="100%" stroke="var(--border)" strokeWidth="1.5" />
        {name && (
          <text
            y="50%"
            textAnchor="middle"
            fill="var(--muted-foreground)"
            stroke="var(--muted)"
            strokeWidth="8"
            strokeLinejoin="round"
            paintOrder="stroke"
            fontSize="0.875rem"
          >
            {lines.map((line, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: two lines can be the same, and none has a state
              <tspan key={i} x="50%" dy={i ? "1.4em" : `${0.35 - (lines.length - 1) * 0.7}em`}>
                {line}
              </tspan>
            ))}
          </text>
        )}
      </g>
    </svg>
  );
});
