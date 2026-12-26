import { cn } from "cn";
import { forwardRef } from "react";
import { type LoaderOwnProps, loaderFill, useLoader } from "../../hooks/use-loader.js";
import type { PartProps } from "../../hooks/use-part.js";

export interface DotsLoaderOwnProps extends Omit<LoaderOwnProps, "size"> {
  /** How the dots move, one after another. `slide` hands them on along the text. Default `"fade"`. */
  variant?: "fade" | "bounce" | "scale" | "slide" | undefined;
  /** Dots of 3, 4, 6 or 10px in a box 12, 16, 24 or 40px high. `inline` ignores it. Default `"md"`. */
  size?: "xs" | "sm" | "md" | "lg" | undefined;
  /** How many dots there are, from 3 to 5. Default `3`. */
  count?: 3 | 4 | 5 | undefined;
  /**
   * Sets the dots behind a word, on its baseline and as large as its full stops. The word says what
   * is going on, so it is `decorative` then unless you say otherwise. Default `false`.
   */
  inline?: boolean | undefined;
}
export type DotsLoaderProps = DotsLoaderOwnProps & Omit<PartProps<"span">, "children">;

/** A dot, the space between two of them, and the room above that a bouncing one needs. */
const sizes = {
  xs: { dot: "size-0.75", row: "gap-0.75", rise: "motion-safe:pt-0.75" },
  sm: { dot: "size-1", row: "gap-1", rise: "motion-safe:pt-1" },
  md: { dot: "size-1.5", row: "gap-1.5", rise: "motion-safe:pt-1.5" },
  lg: { dot: "size-2.5", row: "gap-2.5", rise: "motion-safe:pt-2.5" },
  inline: { dot: "size-[0.16em]", row: "gap-[0.16em]", rise: "motion-safe:pt-[0.16em]" },
};

const moves = {
  fade: "motion-safe:[animation:glowyx-dots-loader-fade_1.2s_ease-in-out_infinite]",
  bounce: "motion-safe:[animation:glowyx-dots-loader-bounce_1.2s_infinite]",
  scale: "motion-safe:[animation:glowyx-dots-loader-scale_1.2s_ease-in-out_infinite]",
};

/** In `slide` every dot moves on by one place at once. The last one shrinks away, and a new one grows. */
const slides = {
  on: "motion-safe:[animation:glowyx-dots-loader-slide_1.2s_ease-in-out_infinite]",
  out: "motion-safe:[animation:glowyx-dots-loader-out_1.2s_ease-in-out_infinite]",
  in: "absolute start-0 bottom-0 [transform:scale(0)] motion-safe:[animation:glowyx-dots-loader-in_1.2s_ease-in-out_infinite]",
};

const css = `
@keyframes glowyx-dots-loader-fade{0%,50%,100%{opacity:.25}25%{opacity:1}}
@keyframes glowyx-dots-loader-bounce{0%{transform:translateY(0);animation-timing-function:cubic-bezier(.2,.6,.35,1)}20%{transform:translateY(-100%);animation-timing-function:cubic-bezier(.65,0,.8,.4)}40%,100%{transform:translateY(0)}}
@keyframes glowyx-dots-loader-scale{0%,50%,100%{transform:scale(.5)}25%{transform:scale(1)}}
@keyframes glowyx-dots-loader-slide{0%{transform:translateX(0)}60%,100%{transform:translateX(calc(var(--glowyx-dots-loader-way)*200%))}}
@keyframes glowyx-dots-loader-out{0%{transform:scale(1)}60%,100%{transform:scale(0)}}
@keyframes glowyx-dots-loader-in{0%{transform:scale(0)}60%,100%{transform:scale(1)}}`;

/** Dots that move one after another while something is on its way. They have the colour of the text. */
export const DotsLoader = forwardRef<HTMLElement, DotsLoaderProps>(function DotsLoader(
  { variant = "fade", count = 3, inline = false, decorative = inline, size = "md", ...props },
  ref,
) {
  const { dot, row, rise } = sizes[inline ? "inline" : size];
  // From plain JavaScript a count can be anything.
  const last = Math.min(5, Math.max(3, Math.round(count) || 3)) - 1;
  const marked = { "data-variant": variant, ...props, size, decorative };
  return useLoader(
    "dots-loader",
    // An inline box, so that no line breaks between the word and its dots.
    inline
      ? "ms-[0.1em] inline h-auto whitespace-nowrap *:data-[slot=dots-loader-shapes]:inline"
      : "",
    marked,
    ref,
    <>
      {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
      <style {...{ href: "glowyx-dots-loader", precedence: "default" }}>{css}</style>
      {/* A word joiner: a browser may break the line before a box, but not before this. */}
      {inline && "\u2060"}
      <span
        data-slot="dots-loader-row"
        className={cn(
          "relative inline-flex items-end",
          row,
          variant === "bounce" && rise,
          variant === "slide" && "[--glowyx-dots-loader-way:1] rtl:[--glowyx-dots-loader-way:-1]",
        )}
      >
        {Array.from({ length: last + 1 }, (_, index) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: a dot is its place.
            key={index}
            data-slot="dots-loader-dot"
            className={cn(
              "rounded-full",
              dot,
              loaderFill,
              variant === "slide" ? slides[index < last ? "on" : "out"] : moves[variant],
            )}
            // Below zero, so that all are in the middle of it from the first moment.
            style={
              variant === "slide"
                ? undefined
                : { animationDelay: `${((index - last - 1) / 5).toFixed(1)}s` }
            }
          />
        ))}
        {variant === "slide" && (
          <span
            data-slot="dots-loader-dot"
            className={cn("rounded-full", dot, loaderFill, slides.in)}
          />
        )}
      </span>
    </>,
  );
});
