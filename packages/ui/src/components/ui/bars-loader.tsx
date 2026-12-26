import { cn } from "cn";
import { forwardRef } from "react";
import { type LoaderOwnProps, loaderFill, useLoader } from "../../hooks/use-loader.js";
import type { PartProps } from "../../hooks/use-part.js";

export interface BarsLoaderOwnProps extends Omit<LoaderOwnProps, "size"> {
  /**
   * How the bars move: up from the ground, out from the middle, in strength alone, or unevenly like a
   * song that plays. Default `"wave"`.
   */
  variant?: "wave" | "center" | "fade" | "level" | undefined;
  /** 12, 16, 24 or 40px high. Default `"md"`. */
  size?: "xs" | "sm" | "md" | "lg" | undefined;
  /** How many bars there are, from 3 to 7. Default `4`. */
  count?: number | undefined;
  /** Lets the bars sink to a low rest, for a track that is paused. Default `false`. */
  paused?: boolean | undefined;
}
export type BarsLoaderProps = BarsLoaderOwnProps & Omit<PartProps<"span">, "children">;

/** Round ends would be squashed while a bar shrinks. A corner of 1px is too small to show it. */
const sizes = {
  xs: { row: "gap-px", bar: "w-0.5" },
  sm: { row: "gap-px", bar: "w-0.75" },
  md: { row: "gap-0.5", bar: "w-1 rounded-[1px] before:rounded-[1px]" },
  lg: { row: "gap-0.5", bar: "w-1.5 rounded-[1px] before:rounded-[1px]" },
};

const moves = {
  wave: "origin-bottom motion-safe:[animation:glowyx-bars-loader-rise_1s_ease-in-out_infinite]",
  center: "origin-center motion-safe:[animation:glowyx-bars-loader-rise_1s_ease-in-out_infinite]",
  fade: "origin-bottom motion-safe:[animation:glowyx-bars-loader-fade_1s_ease-in-out_infinite]",
  level: "origin-bottom motion-safe:[animation:glowyx-bars-loader-level_1s_ease-in-out_infinite]",
};

/** For each bar: how high it stands with reduced motion, and in `level` its round and where in it it begins. */
const bars = [
  { rest: 0.6, round: 1.1, at: 0.3 },
  { rest: 1, round: 1.4, at: 1.1 },
  { rest: 0.45, round: 0.9, at: 0.6 },
  { rest: 0.8, round: 1.3, at: 0.1 },
  { rest: 0.55, round: 1, at: 0.8 },
  { rest: 0.9, round: 1.5, at: 0.5 },
  { rest: 0.7, round: 1.2, at: 0.9 },
];

const css = `
@keyframes glowyx-bars-loader-rise{0%,100%{transform:scaleY(.35)}50%{transform:scaleY(1)}}
@keyframes glowyx-bars-loader-fade{0%,100%{opacity:.35}50%{opacity:1}}
@keyframes glowyx-bars-loader-level{0%,100%{transform:scaleY(.4)}20%{transform:scaleY(.85)}40%{transform:scaleY(.5)}65%{transform:scaleY(1)}85%{transform:scaleY(.6)}}`;

/** Upright bars that rise and fall while something loads or plays. They have the colour of the text. */
export const BarsLoader = forwardRef<HTMLElement, BarsLoaderProps>(function BarsLoader(
  { variant = "wave", count = 4, paused = false, size = "md", ...props },
  ref,
) {
  const { row, bar } = sizes[size];
  const many = Math.min(7, Math.max(3, Math.round(count) || 4));
  const marked = {
    "data-variant": variant,
    "data-paused": paused ? "" : undefined,
    ...props,
    size,
  };
  return useLoader(
    "bars-loader",
    "",
    marked,
    ref,
    <>
      {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
      <style {...{ href: "glowyx-bars-loader", precedence: "default" }}>{css}</style>
      <span data-slot="bars-loader-row" className={cn("flex h-full", row)}>
        {bars.slice(0, many).map(({ rest, round, at }, index) => (
          // The rest of a paused bar is a quarter that comes up behind the moving one. That one is held
          // where it is and shrinks below the quarter. So both ways are smooth: a bar whose animation
          // is taken away, or begins, jumps.
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: a bar is its place.
            key={index}
            data-slot="bars-loader-bar"
            className={cn(
              "relative before:absolute before:inset-x-0 before:h-1/4 before:bg-current before:transition-opacity before:duration-200 motion-reduce:before:transition-none forced-colors:before:bg-[CanvasText]",
              variant === "center" ? "before:top-3/8" : "before:bottom-0",
              !paused && "before:opacity-0",
              bar,
            )}
          >
            <span
              data-slot="bars-loader-fill"
              className={cn(
                // Its visibility goes last, so that colours one can see through don't lie on each other.
                "block size-full rounded-[inherit] [transition:scale_200ms_ease-out,visibility_200ms] motion-reduce:transition-none",
                loaderFill,
                moves[variant],
                paused && "invisible [animation-play-state:paused]! [scale:1_0.25]",
              )}
              style={{
                ...(variant === "fade" ? { opacity: rest } : { transform: `scaleY(${rest})` }),
                ...(variant === "level"
                  ? { animationDuration: `${round}s`, animationDelay: `-${at}s` }
                  : { animationDelay: `${((index - many) * 0.12).toFixed(2)}s` }),
              }}
            />
          </span>
        ))}
      </span>
    </>,
  );
});
