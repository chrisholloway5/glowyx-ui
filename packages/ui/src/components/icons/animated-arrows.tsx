import { type ForwardRefExoticComponent, forwardRef, type RefAttributes } from "react";
import { drawOn, type IconMotion, type IconPart, nudge } from "../../lib/icon-parts.js";
import { AnimatedIcon, type AnimatedIconProps } from "./animated-icon.js";

/**
 * What every arrow takes: the props of AnimatedIcon without `parts`, which it brings, and without
 * `look`, since no arrow has a closed shape to tint. `mirror` turns it round in right-to-left text. It
 * is on by default for those that point along the text; `false` keeps one that means a real direction,
 * such as on a map.
 */
export type AnimatedArrowIconProps = Omit<AnimatedIconProps, "parts" | "look">;

type ArrowIcon = ForwardRefExoticComponent<AnimatedArrowIconProps & RefAttributes<SVGSVGElement>>;

/** Called as a pure function below, so that an app's bundler drops the icons nobody imports. */
function arrow(name: string, parts: readonly IconPart[], along = false): ArrowIcon {
  const icon = forwardRef<SVGSVGElement, AnimatedArrowIconProps>(
    ({ mirror = along, ...props }, ref) => (
      <AnimatedIcon ref={ref} mirror={mirror} {...props} parts={parts} />
    ),
  );
  icon.displayName = name;
  return icon;
}

/** Out and back, in ms. */
const ms = 500;

/**
 * An arrow of a shaft 14 units long, drawn from its tail at `x`, `y` and turned by `degrees`, and its
 * head. The head goes `far` units on. The shaft stretches with it at the same pace, so that they stay
 * joined and the tail stays where it is.
 */
function pointer(
  [x, y]: readonly [x: number, y: number],
  degrees: number,
  head: string,
  [dx, dy]: readonly [dx: number, dy: number],
): readonly IconPart[] {
  // In `transform` and not in `scale`: that one would stretch a slanted line across, and make it thick.
  const shaft = (scale: number) =>
    `translate(${x}px, ${y}px) rotate(${degrees}deg) scale(${scale}, 1)`;
  const long = Number((1 + Math.hypot(dx, dy) / 14).toFixed(4));
  const stretch: IconMotion = {
    duration: ms,
    // The times and the easing of `nudge`.
    keyframes: [
      { transform: shaft(1), easing: "ease-out" },
      { transform: shaft(long), offset: 0.4, easing: "ease-in-out" },
      { transform: shaft(1) },
    ],
  };
  return [
    {
      shape: "path",
      attrs: { d: "M0 0h14", transform: `translate(${x} ${y}) rotate(${degrees})` },
      motion: stretch,
    },
    { shape: "path", attrs: { d: head }, motion: nudge(dx, dy, ms) },
  ];
}

/** One line that goes out and back as a whole. */
const lean = (d: string, dx: number, dy: number): IconPart => ({
  shape: "path",
  attrs: { d },
  motion: nudge(dx, dy, ms),
});

/** Points on along the text, to the right. */
export const AnimatedArrowRightIcon = /* @__PURE__ */ arrow(
  "AnimatedArrowRightIcon",
  /* @__PURE__ */ pointer([5, 12], 0, "m13 6 6 6-6 6", [3, 0]),
  true,
);

/** Points back along the text, to the left. */
export const AnimatedArrowLeftIcon = /* @__PURE__ */ arrow(
  "AnimatedArrowLeftIcon",
  /* @__PURE__ */ pointer([19, 12], 180, "m11 6-6 6 6 6", [-3, 0]),
  true,
);

/** Points up. */
export const AnimatedArrowUpIcon = /* @__PURE__ */ arrow(
  "AnimatedArrowUpIcon",
  /* @__PURE__ */ pointer([12, 19], -90, "m6 11 6-6 6 6", [0, -3]),
);

/** Points down. */
export const AnimatedArrowDownIcon = /* @__PURE__ */ arrow(
  "AnimatedArrowDownIcon",
  /* @__PURE__ */ pointer([12, 5], 90, "m6 13 6 6 6-6", [0, 3]),
);

/** Points up and out, for a link that leads away. */
export const AnimatedArrowUpRightIcon = /* @__PURE__ */ arrow(
  "AnimatedArrowUpRightIcon",
  /* @__PURE__ */ pointer([7.05, 16.95], -45, "M8.45 7.05h8.5v8.5", [2.2, -2.2]),
  true,
);

/** An arrow that leaves its box, for a link that opens in a new tab. The box stands still. */
export const AnimatedExternalLinkIcon = /* @__PURE__ */ arrow(
  "AnimatedExternalLinkIcon",
  /* @__PURE__ */ [
    { shape: "path", attrs: { d: "M10 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-4" } },
    /* @__PURE__ */ lean("M14 4h6v6M20 4l-9 9", 2, -2),
  ],
  true,
);

/** The sign of the enter key. Its line draws itself, and then its head. */
export const AnimatedCornerDownLeftIcon = /* @__PURE__ */ arrow(
  "AnimatedCornerDownLeftIcon",
  /* @__PURE__ */ [
    {
      shape: "path",
      attrs: { d: "M20 4v6a4 4 0 0 1-4 4H4", pathLength: 100 },
      motion: /* @__PURE__ */ drawOn(320),
    },
    {
      shape: "path",
      attrs: { d: "m10 8-6 6 6 6", pathLength: 100 },
      motion: /* @__PURE__ */ drawOn(200, 280),
    },
  ],
  true,
);

/** Points on along the text, without a shaft. */
export const AnimatedChevronRightIcon = /* @__PURE__ */ arrow(
  "AnimatedChevronRightIcon",
  /* @__PURE__ */ [/* @__PURE__ */ lean("m9 6 6 6-6 6", 2, 0)],
  true,
);

/** Points down, without a shaft. */
export const AnimatedChevronDownIcon = /* @__PURE__ */ arrow(
  "AnimatedChevronDownIcon",
  /* @__PURE__ */ [/* @__PURE__ */ lean("m6 9 6 6 6-6", 0, 2)],
);

/** Two chevrons that part and close, for a list to choose from. */
export const AnimatedChevronsUpDownIcon = /* @__PURE__ */ arrow(
  "AnimatedChevronsUpDownIcon",
  /* @__PURE__ */ [
    /* @__PURE__ */ lean("m7 9 5-5 5 5", 0, -1.5),
    /* @__PURE__ */ lean("m7 15 5 5 5-5", 0, 1.5),
  ],
);

/** Two arrows that slide past each other, for things that change places. */
export const AnimatedArrowLeftRightIcon = /* @__PURE__ */ arrow(
  "AnimatedArrowLeftRightIcon",
  /* @__PURE__ */ [
    /* @__PURE__ */ lean("M4 8h16m-4-4 4 4-4 4", 2, 0),
    /* @__PURE__ */ lean("M20 16H4m4-4-4 4 4 4", -2, 0),
  ],
  true,
);

/** The same upright, for an order that turns round. */
export const AnimatedArrowUpDownIcon = /* @__PURE__ */ arrow(
  "AnimatedArrowUpDownIcon",
  /* @__PURE__ */ [
    /* @__PURE__ */ lean("M8 20V4M4 8l4-4 4 4", 0, -2),
    /* @__PURE__ */ lean("M16 4v16m-4-4 4 4 4-4", 0, 2),
  ],
);
