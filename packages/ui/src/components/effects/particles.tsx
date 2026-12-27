"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cn } from "cn";
import {
  type CSSProperties,
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAttach } from "../../hooks/use-attach.js";
import { useFrame } from "../../hooks/use-frame.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { pausedValue, useRunning, useSpeed } from "../../hooks/use-running.js";
import { multiplier } from "../../lib/effect-numbers.js";
import { cobalt, coral, pickColors, sun } from "../../lib/glow.js";
import {
  createField,
  FALLOFF,
  type Field,
  type FieldOptions,
  HALO,
  type Speck,
  STILL,
  shade,
  speck,
  stillHeat,
} from "../../lib/particle-field.js";

/**
 * How strong each ink is: grey, then the three colours. The server's specks have these classes, and
 * the canvas reads them from the inks. Behind `quiet` the theme's muted text keeps 4.5:1 next to
 * every letter, and without it the text colour keeps 3:1 on every pixel, in both modes.
 */
const strengths = [
  "glowyx opacity-26",
  "glowyx opacity-[calc(0.65_-_0.1_*_var(--glow-dark,0))]",
  "glowyx opacity-[calc(0.75_-_0.29_*_var(--glow-dark,0))]",
  "glowyx opacity-[calc(0.85_-_0.51_*_var(--glow-dark,0))]",
] as const;

/** The server's specks, sorted by the ink that is strongest in each. */
const stillSpecks: readonly Speck[][] = strengths.map(() => []);
for (let i = 0; i < STILL; i++) {
  const one = speck(i);
  const [first, second, third, grey] = shade(stillHeat(one.u, one.v));
  const weights = [grey, first, second, third];
  stillSpecks[weights.indexOf(Math.max(...weights))]?.push(one);
}

const percent = (share: number) => `${(share * 100).toFixed(1)}%`;

// A quarter is left behind the words: where two specks meet, some engines draw a pixel stronger than either.
const mask = "radial-gradient(32rem 15rem,#00000040 70%,#000)";
const falloff = FALLOFF.map(([at, opacity]) =>
  opacity === 0
    ? "transparent"
    : `color-mix(in oklab,var(--glowyx-particles-1) ${opacity * 100}%,transparent) ${at * 100}%`,
).join();

// The light is an element, so that a server can send it: CSS alone gives it its size and its theme.
// The inks have no transition: a page that fades all its colours would hand the canvas a half-changed one.
const styles = [
  "[data-glowyx-particles] svg,[data-glowyx-particles] canvas,[data-particles-room]{position:absolute;inset:0;width:100%;height:100%}",
  `[data-glowyx-particles][data-quiet] svg,[data-glowyx-particles][data-quiet] canvas{-webkit-mask-image:${mask};mask-image:${mask}}`,
  "[data-particles-room]{container-type:size}",
  "[data-particles-light]{--glowyx-particles-size:clamp(300px,65cqmax,850px);position:absolute;left:70%;top:34%;",
  "width:var(--glowyx-particles-size);height:var(--glowyx-particles-size);margin:calc(var(--glowyx-particles-size)*-.5);",
  `will-change:transform;background:radial-gradient(closest-side,${falloff})}`,
  "[data-particles-ink]{position:absolute;visibility:hidden;transition:none!important}",
].join("");

export interface ParticlesOwnProps {
  /** Three colours a speck glows, from just lit to nearly cold. Default: the theme's three glow colours. */
  colors?: readonly string[] | undefined;
  /**
   * How many specks: `0.5` is half as many. The number follows the size of the box and stops at
   * 500, which a box of 1440 × 800 pixels reaches at `1`. Default `1`.
   */
  density?: number | undefined;
  /** Fades the specks to a quarter behind text in the middle of the section. Default `true`. */
  quiet?: boolean | undefined;
  /** The light follows a mouse or pen over the parent element. Default `false`. */
  interactive?: boolean | undefined;
  /**
   * Speed multiplier: `2` is twice as fast, `0` or less holds the dust and the light where they are.
   * Default `1`.
   */
  speed?: number | undefined;
  /** Holds the dust and the light where they are. They go on from there. Default `false`. */
  paused?: boolean | undefined;
}

export type ParticlesProps = Omit<useRender.ComponentProps<"div">, "children"> & ParticlesOwnProps;

/**
 * Dust in a beam of light: specks glow as the light passes over them, then cool. Give the parent
 * `position: relative`, `isolation: isolate` and `overflow: hidden`.
 */
export const Particles = forwardRef<HTMLElement, ParticlesProps>(function Particles(
  {
    colors,
    density,
    quiet = true,
    interactive = false,
    speed,
    paused = false,
    render,
    className,
    style,
    ...props
  },
  forwardedRef,
) {
  const ref = useRef<HTMLElement>(null);
  const { rate, stopped } = useSpeed(speed, paused);
  // Not told of `stopped`: a field that stands still looks for a new theme as well.
  const onScreen = useRunning(ref);
  const still = useReducedMotion() || stopped;
  const [drawn, setDrawn] = useState(false);
  // React's own ids hold characters that some of its versions make unfit for url(#…).
  const id = `glowyx-particles-${useId().replace(/[^\w-]/g, "")}`;

  const options = useMemo<FieldOptions>(
    () => ({ density: multiplier(density), speed: rate, interactive, still }),
    [density, rate, interactive, still],
  );
  const field = useRef<Field | null>(null);
  const latest = useRef(options);
  useEffect(() => {
    latest.current = options;
    field.current?.set(options);
  }, [options]);

  const attach = useCallback((root: HTMLElement) => {
    const canvas = root.querySelector("canvas");
    const light = root.querySelector<HTMLElement>("[data-particles-light]");
    const inks = [...root.querySelectorAll<HTMLElement>("[data-particles-ink]")];
    if (!canvas || !light) return undefined;
    field.current = createField(root, canvas, light, inks, latest.current);
    if (field.current) setDrawn(true);
    return () => {
      field.current?.destroy();
      field.current = null;
    };
  }, []);
  useAttach(ref, attach);

  const lights = pickColors(colors, [cobalt, coral, sun]);
  const palette = lights.join();
  // biome-ignore lint/correctness/useExhaustiveDependencies: another palette is what there is to look at
  useEffect(() => {
    field.current?.look();
  }, [palette]);

  // Not every change of theme is an attribute: a new stylesheet or a media query is none.
  useEffect(() => {
    if (!onScreen) return;
    const look = () => field.current?.look();
    look();
    const timer = setInterval(look, 500);
    return () => clearInterval(timer);
  }, [onScreen]);

  useFrame((delta) => field.current?.advance(delta), onScreen && !still);

  const inks = ["var(--foreground, oklch(0.18 0.02 265))", ...lights];
  const own: Record<string, unknown> = {
    "aria-hidden": "true",
    "data-glowyx-particles": "",
    "data-quiet": quiet ? "" : undefined,
    "data-paused": pausedValue(stopped, onScreen),
    className: cn(
      "glowyx pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit]",
      "forced-colors:hidden print:hidden",
      className,
    ),
    style: { "--glowyx-particles-1": lights[0], ...style } as CSSProperties,
    children: (
      <>
        <div data-particles-room="">
          <div
            data-particles-light=""
            className="glowyx opacity-[calc(0.09_+_0.09_*_var(--glow-dark,0))]"
          />
        </div>
        {/* What a page shows until its script has drawn, and all it shows without one. */}
        {!drawn && (
          <svg aria-hidden="true">
            <defs>
              {lights.map((light, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: a light is its place in the list
                <radialGradient key={i} id={`${id}-${i + 1}`} style={{ color: light }}>
                  {FALLOFF.map(([at, opacity]) => (
                    <stop key={at} offset={at} stopColor="currentColor" stopOpacity={opacity} />
                  ))}
                </radialGradient>
              ))}
            </defs>
            {stillSpecks.map((specks, ink) => (
              <g key={strengths[ink]} className={strengths[ink]} style={{ fill: inks[ink] }}>
                {specks.map(({ u, v, r }) => {
                  const at = { cx: percent(u), cy: percent(v) };
                  if (ink === 0) return <circle key={u} {...at} r={r.toFixed(2)} />;
                  return [
                    <circle
                      key={`halo ${u}`}
                      {...at}
                      r={(r * 5).toFixed(2)}
                      fill={`url(#${id}-${ink})`}
                      opacity={HALO}
                    />,
                    <circle key={u} {...at} r={(r * 1.2).toFixed(2)} />,
                  ];
                })}
              </g>
            ))}
          </svg>
        )}
        <canvas />
        {/* A canvas can't read var(), so it asks these for the theme's colours and their strengths. */}
        {inks.map((color, ink) => (
          <i
            key={strengths[ink]}
            data-particles-ink=""
            className={strengths[ink]}
            style={{ color }}
          />
        ))}
        {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
        <style {...{ href: "glowyx-particles", precedence: "default" }}>{styles}</style>
      </>
    ),
  };

  return useRender({
    defaultTagName: "div",
    render,
    ref: [forwardedRef, ref],
    props: mergeProps<"div">(props, own),
  });
});
