import { cn } from "cn";
import { forwardRef } from "react";
import { PictureFrame, type PictureFrameProps } from "../../lib/picture-frame.js";
import { figures } from "../../lib/portrait-figures.js";
import { seedOf } from "../../lib/seeded-random.js";

/**
 * Twelve drawn people without faces, for the pages that show many. No "use client": a server draws
 * them.
 */

export interface SamplePortraitOwnProps {
  /** Who it is: a number from 1 to 12, or a name, which always gives the same person. Default `1`. */
  seed?: number | string | undefined;
  /** How much is seen: `head` for an avatar, `bust` for a card, `half` for a tall picture. Default `bust`. */
  crop?: "head" | "bust" | "half" | undefined;
  /** The wall behind them, or `none`, which leaves the page's. Default `tone`. */
  ground?: "tone" | "none" | undefined;
  /** What a screen reader says. Default none, as the name nearly always stands beside it. */
  label?: string | undefined;
  /** Default: `day` in light mode and `dusk` in dark mode, without a script. */
  light?: "day" | "dusk" | undefined;
}

export type SamplePortraitProps = SamplePortraitOwnProps &
  Omit<PictureFrameProps, "draw" | "view" | "focus" | keyof SamplePortraitOwnProps>;

/** Squares, except the last: an avatar cuts them round, a card cuts off a little above and below. */
const views = { head: "196 100 408 408", bust: "60 16 680 680", half: "40 16 720 960" } as const;
const shapes = { head: "aspect-square", bust: "aspect-square", half: "aspect-3/4" } as const;

/** One of the twelve. A text always gives the same, and a number beyond the last begins again. */
function figureOf(seed: number | string) {
  const place = typeof seed === "string" ? seedOf(seed) : Number.isFinite(seed) ? seed - 1 : 0;
  const { length } = figures;
  return figures[((Math.trunc(place) % length) + length) % length] ?? figures[0];
}

/** A person who doesn't exist, in the place of a photograph. It fills its box as a photo would. */
export const SamplePortrait = forwardRef<SVGSVGElement, SamplePortraitProps>(
  function SamplePortrait(
    { seed = 1, crop = "bust", ground = "tone", label = "", className, ...props },
    ref,
  ) {
    const figure = figureOf(seed);
    return (
      <PictureFrame
        ref={ref}
        data-slot="sample-portrait"
        data-crop={crop}
        label={label}
        view={views[crop]}
        draw={(fills) => (
          <>
            {ground === "tone" && (
              <>
                <path fill={figure?.wall} d="M0 0h800v1000H0z" />
                <circle fill={fills.halo} opacity="0.55" cx="120" cy="80" r="620" />
              </>
            )}
            {figure?.draw(fills, crop === "head")}
          </>
        )}
        className={cn(shapes[crop], className)}
        {...props}
      />
    );
  },
);
