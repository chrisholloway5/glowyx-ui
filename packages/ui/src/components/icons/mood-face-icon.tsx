import { cn } from "cn";
import { type ComponentPropsWithoutRef, forwardRef, useId } from "react";
import { type StateIconOwnProps, stateIconProps } from "../../lib/state-icon.js";

export interface MoodFaceIconOwnProps extends Omit<StateIconOwnProps, "on"> {
  /**
   * How good the mood is, from `min`, the unhappiest face, to `max`, the happiest. Left out, or not a
   * number, the face is neutral.
   */
  value?: number | undefined;
  /** The value of the unhappiest face. It may be the larger one, where less is better. Default `0`. */
  min?: number | undefined;
  /** The value of the happiest face. Default `1`. */
  max?: number | undefined;
  /** `solid` fills the face and cuts its mouth and eyes out of it. Default `"line"`. */
  look?: "line" | "solid" | undefined;
  /** Closes the eyes for a moment every six seconds or so. For a face that stands alone. Default `false`. */
  blink?: boolean | undefined;
}

export type MoodFaceIconProps = MoodFaceIconOwnProps &
  Omit<ComponentPropsWithoutRef<"svg">, "children">;

/**
 * Three faces in numbers, which are mixed for every mood in between. Of the mouth: half its width, the
 * height of its ends, how far in it bends, and at what height. Of an eye: half its width, and the
 * heights of its outer end, of its bend and of its inner end.
 */
const unhappy = [3.4, 16.2, 1.6, 13.5, 1.2, 10.9, 10, 9.1];
const neutral = [3.25, 15, 2.2, 15, 0.25, 9.75, 9.75, 9.75];
const happy = [4, 13.7, 1.8, 17.1, 1.4, 10.4, 7.6, 10.4];

/** The mouth and the eyes as two paths, for a mood from 0 to 1. */
function drawFace(mood: number) {
  const end = mood < 0.5 ? unhappy : happy;
  const share = Math.abs(mood * 2 - 1);
  const [half = 0, ends, dent = 0, bend, eye = 0, outer, lid, inner] = neutral.map((from, index) =>
    Number((from + ((end[index] ?? from) - from) * share).toFixed(2)),
  );
  // From the middle of the face, so that both of its sides are the same.
  const at = (x: number) => Number((12 + x).toFixed(2));
  return {
    mouth: `M${at(-half)} ${ends}C${at(dent - half)} ${bend} ${at(half - dent)} ${bend} ${at(half)} ${ends}`,
    eyes: [-1, 1]
      .map(
        (side) =>
          `M${at(side * (3.1 + eye))} ${outer}Q${at(side * 3.1)} ${lid} ${at(side * (3.1 - eye))} ${inner}`,
      )
      .join(""),
  };
}

const css = "@keyframes glowyx-mood-face-icon-blink{0%,97%,to{scale:1 1}98.5%{scale:1 .1}}";

/** Older browsers can't move the line of a path. There the new face is simply there. */
const moves = "[transition:d_250ms_ease-out]";

/** A face whose mouth and eyes follow a value. All of its movement is CSS. */
export const MoodFaceIcon = forwardRef<SVGSVGElement, MoodFaceIconProps>(function MoodFaceIcon(
  {
    value,
    min = 0,
    max = 1,
    look = "line",
    blink = false,
    size,
    weight,
    label,
    className,
    ...props
  },
  ref,
) {
  const mask = `${useId()}-mask`;
  const mood = typeof value === "number" && max !== min ? (value - min) / (max - min) : Number.NaN;
  const { mouth, eyes } = drawFace(Number.isNaN(mood) ? 0.5 : Math.min(1, Math.max(0, mood)));
  const solid = look === "solid";

  const features = (
    <>
      <path data-slot="mood-face-icon-mouth" d={mouth} className={moves} />
      <path
        data-slot="mood-face-icon-eyes"
        d={eyes}
        className={cn(
          moves,
          blink &&
            "origin-[12px_10px] motion-safe:[animation:glowyx-mood-face-icon-blink_6.4s_infinite]",
        )}
      />
    </>
  );
  return (
    <>
      {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it, but
          not out of an svg. */}
      {blink && <style {...{ href: "glowyx-mood-face-icon", precedence: "default" }}>{css}</style>}
      {/* biome-ignore lint/a11y/noSvgWithoutTitle: stateIconProps hides it, or names it by its label. */}
      <svg
        ref={ref}
        {...stateIconProps("mood-face-icon", { on: true, size, weight, label }, className, props)}
        data-on={undefined}
        {...props}
      >
        {solid && (
          // Holes and not lines in another colour: they are right on any surface.
          <mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
            <path d="M0 0h24v24H0z" fill="#fff" stroke="none" />
            <g stroke="#000">{features}</g>
          </mask>
        )}
        <circle
          data-slot="mood-face-icon-head"
          cx="12"
          cy="12"
          r="9"
          fill={solid ? "currentColor" : undefined}
          mask={solid ? `url(#${mask})` : undefined}
        />
        {!solid && features}
      </svg>
    </>
  );
});
