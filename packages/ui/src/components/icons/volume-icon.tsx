"use client";

import { cn } from "cn";
import { type ComponentPropsWithoutRef, forwardRef, useState } from "react";
import { type StateIconOwnProps, stateIconProps } from "../../lib/state-icon.js";

export interface VolumeIconOwnProps extends Omit<StateIconOwnProps, "on"> {
  /** The volume, from 0 to 1. Default `1`. */
  level?: number | undefined;
  /** Shows a cross in place of the waves, whatever the level. Default `false`. */
  muted?: boolean | undefined;
  /** Two waves, or three rising bars. Default `"waves"`. */
  kind?: "waves" | "bars" | undefined;
}

export type VolumeIconProps = VolumeIconOwnProps &
  Omit<ComponentPropsWithoutRef<"svg">, "children">;

/** The marks beside the speaker, from the inside out, with the level above which each one shows. */
const marks = {
  // Parts of circles round the speaker's mouth, at 10.5,12.
  waves: [
    { above: 0, d: "M14.04 8.46a5 5 0 0 1 0 7.08" },
    { above: 0.5, d: "M16.69 5.81a8.75 8.75 0 0 1 0 12.38" },
  ],
  bars: [
    { above: 0, d: "M14.25 10v4" },
    { above: 1 / 3, d: "M17.5 7.75v8.5" },
    { above: 2 / 3, d: "M20.75 5.5v13" },
  ],
};

/** Hidden, a wave lies on the next one inside it and a bar is short, so that it seems to grow out of them. */
const hidden = {
  waves: "opacity-0 [scale:0.6]",
  bars: "opacity-0 [scale:1_0.3]",
};

/**
 * How many marks show. Near a border each stays as it was, or the icon would flicker while a slider
 * rests there. Not at 0: silence is exact.
 */
function count(level: number, kind: keyof typeof marks, before: number): number {
  return marks[kind].filter(({ above }, i) => {
    if (above === 0) return level > 0;
    return i < before ? level >= above - 0.01 : level > above + 0.01;
  }).length;
}

/** A speaker whose waves follow the volume. Muted, it has a cross: that isn't the same as a volume of 0. */
export const VolumeIcon = forwardRef<SVGSVGElement, VolumeIconProps>(function VolumeIcon(
  { level = 1, muted = false, kind = "waves", size, weight, label, className, ...props },
  ref,
) {
  // Nothing has shown before the first time, and the border itself counts then.
  const [before, setBefore] = useState(
    () => marks[kind].filter(({ above }) => level > above).length,
  );
  const shown = count(level, kind, before);
  if (shown !== before) setBefore(shown);

  return (
    // biome-ignore lint/a11y/noSvgWithoutTitle: stateIconProps hides it, or names it by its label.
    <svg
      ref={ref}
      {...stateIconProps("volume-icon", { on: false, size, weight, label }, className, props)}
      data-off={undefined}
      data-muted={muted ? "" : undefined}
      {...props}
    >
      <path
        data-slot="volume-icon-speaker"
        d="M4 9.75h2.75L11 6v12l-4.25-3.75H4z"
        fill="currentColor"
      />
      {marks[kind].map(({ d }, i) => (
        <path
          key={d}
          data-slot="volume-icon-mark"
          d={d}
          className={cn(
            "[transition-property:opacity,scale] duration-150 ease-out",
            kind === "waves" ? "origin-[10.5px_12px]" : "origin-center",
            (muted || i >= shown) && hidden[kind],
          )}
        />
      ))}
      <path
        data-slot="volume-icon-cross"
        d="m14.75 9.25 5.5 5.5M20.25 9.25l-5.5 5.5"
        className={cn(
          "origin-[17.5px_12px] [transition-property:opacity,scale] duration-150 ease-out",
          !muted && "opacity-0 [scale:0.4]",
        )}
      />
    </svg>
  );
});
