import { cn } from "cn";
import { type CSSProperties, forwardRef, type ReactNode } from "react";
import { type LoaderOwnProps, loaderFill, useLoader } from "../../hooks/use-loader.js";
import type { PartProps } from "../../hooks/use-part.js";

export interface PulseLoaderOwnProps extends Omit<LoaderOwnProps, "size"> {
  /**
   * Rings that spread, a disc that swells and sinks, two points that circle, or a beam that goes
   * round. Default `"ripple"`.
   */
  variant?: "ripple" | "breathe" | "orbit" | "radar" | undefined;
  /** 24, 40 or 64px. A size class such as `size-24` makes room for a larger picture. Default `"lg"`. */
  size?: "md" | "lg" | "xl" | undefined;
  /** How many rings of `ripple` are on their way. Default `2`. */
  rings?: 1 | 2 | 3 | undefined;
  /**
   * An icon or a picture for the middle, half as wide as the loader. It never moves. Screen readers
   * pass over it: say what it shows in `label`.
   */
  children?: ReactNode | undefined;
}
export type PulseLoaderProps = PulseLoaderOwnProps & Omit<PartProps<"span">, "children">;

/** Light whose edges are a gradient: a blur costs the browser more, and reaches out of the box. */
const ringLight = "bg-[radial-gradient(closest-side,transparent_35%,currentColor_90%,transparent)]";
const discLight = "bg-[radial-gradient(closest-side,currentColor_70%,transparent)]";
const beamLight = "bg-[conic-gradient(transparent_55%,currentColor)]";
/** Keeps the beam off what stands in the middle. */
const hole = "[mask-image:radial-gradient(closest-side,transparent_56%,black_60%)]";

/** Forced colours take a gradient away. This one keeps it, in the colour of their text. */
const forced = "forced-colors:text-[CanvasText] forced-colors:forced-color-adjust-none";

/** Seconds from one ring's start to its end, so that no two follow each other within 0.8 seconds. */
const rounds = { 1: 1.6, 2: 2, 3: 2.4 };

const css = `
@keyframes glowyx-pulse-loader-ring{0%{transform:scale(var(--glowyx-pulse-loader-from));opacity:0}15%{opacity:.7}100%{transform:scale(1);opacity:0}}
@keyframes glowyx-pulse-loader-breathe{0%,100%{transform:scale(.65);opacity:.45}50%{transform:scale(1);opacity:.25}}
@keyframes glowyx-pulse-loader-turn{to{transform:rotate(1turn)}}`;

/** Rings of light round a point, an icon or a picture, while something is found or connected. */
export const PulseLoader = forwardRef<HTMLElement, PulseLoaderProps>(function PulseLoader(
  { variant = "ripple", rings = 2, size = "lg", children, ...props },
  ref,
) {
  const many = (Math.min(3, Math.max(1, Math.round(rings) || 2)) || 2) as 1 | 2 | 3;
  const filled = children !== undefined && children !== null && children !== false;
  const from = filled ? 0.5 : 0.25;
  const marked = { "data-variant": variant, ...props, size };
  return useLoader(
    "pulse-loader",
    "aspect-square text-primary",
    marked,
    ref,
    <>
      {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
      <style {...{ href: "glowyx-pulse-loader", precedence: "default" }}>{css}</style>
      {/* What turns has corners that reach out of the box. Cut off, they never make a page scroll. */}
      <span
        data-slot="pulse-loader-light"
        className="absolute inset-0 overflow-hidden rounded-full"
      >
        {variant === "ripple" &&
          Array.from({ length: many }, (_, index) => {
            const out = (index + 1) / many;
            return (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: a ring is its turn.
                key={index}
                data-slot="pulse-loader-ring"
                className={cn(
                  "absolute inset-0 rounded-full motion-safe:[animation:glowyx-pulse-loader-ring_2s_ease-out_infinite]",
                  ringLight,
                  forced,
                )}
                // Without movement the rings stand one round the other, the outer ones fainter.
                style={
                  {
                    "--glowyx-pulse-loader-from": from,
                    transform: `scale(${(from + (1 - from) * out).toFixed(2)})`,
                    opacity: Number((0.7 - 0.5 * (index / many)).toFixed(2)),
                    animationDuration: `${rounds[many]}s`,
                    animationDelay: `${(-rounds[many] * out).toFixed(2)}s`,
                  } as CSSProperties
                }
              />
            );
          })}
        {variant === "breathe" && (
          <span
            data-slot="pulse-loader-disc"
            className={cn(
              "absolute inset-0 rounded-full opacity-30 motion-safe:[animation:glowyx-pulse-loader-breathe_2.4s_ease-in-out_infinite]",
              discLight,
              forced,
            )}
          />
        )}
        {variant === "orbit" && (
          <>
            <span
              data-slot="pulse-loader-path"
              className="absolute inset-[8%] rounded-full border border-current opacity-25"
            />
            <span
              data-slot="pulse-loader-turn"
              className="absolute inset-0 flex flex-col items-center justify-between motion-safe:[animation:glowyx-pulse-loader-turn_2s_linear_infinite]"
            >
              <span
                data-slot="pulse-loader-point"
                className={cn("size-[16%] rounded-full", loaderFill)}
              />
              <span
                data-slot="pulse-loader-point"
                className={cn("size-[16%] rounded-full", loaderFill)}
              />
            </span>
          </>
        )}
        {variant === "radar" && (
          <>
            <span
              data-slot="pulse-loader-path"
              className="absolute inset-0 rounded-full border border-current opacity-40"
            />
            <span
              data-slot="pulse-loader-beam"
              className={cn(
                "absolute inset-0 rounded-full opacity-60 motion-safe:[animation:glowyx-pulse-loader-turn_2s_linear_infinite]",
                beamLight,
                forced,
                filled && hole,
              )}
            />
          </>
        )}
      </span>
      {filled ? (
        <span
          data-slot="pulse-loader-content"
          className="relative flex size-1/2 items-center justify-center [&>svg:not([class*='size-'])]:size-full"
        >
          {children}
        </span>
      ) : (
        variant !== "orbit" && (
          <span
            data-slot="pulse-loader-point"
            className={cn("relative size-1/4 rounded-full", loaderFill)}
          />
        )
      )}
    </>,
  );
});
