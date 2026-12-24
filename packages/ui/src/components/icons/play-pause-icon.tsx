import { type ComponentPropsWithoutRef, forwardRef } from "react";
import { iconWeights, type StateIconOwnProps, stateIconProps } from "../../lib/state-icon.js";

export interface PlayPauseIconOwnProps extends StateIconOwnProps {
  /** What it turns into while something plays: two bars, or a square. Default `"pause"`. */
  to?: "pause" | "stop" | undefined;
  /** Filled shapes, or outlines as thick as `weight` says. Default `"solid"`. */
  look?: "solid" | "line" | undefined;
  /** Draws a circle around it. Default `false`, and `true` with a `progress`. */
  framed?: boolean | undefined;
  /**
   * How much has been played, from 0 to 1, drawn on the circle from the top. Numbers outside are cut
   * off, and `NaN`, which a film without a known length gives, draws an empty circle.
   */
  progress?: number | undefined;
}

export type PlayPauseIconProps = PlayPauseIconOwnProps &
  Omit<ComponentPropsWithoutRef<"svg">, "children">;

type Point = readonly [x: number, y: number];
/** Both sides of a box, measured from the middle of the icon, and half its height. */
type Box = readonly [left: number, right: number, half: number];

const round2 = (value: number) => Math.round(value * 100) / 100;

/**
 * Four points on a round corner. Straight lines join them, which nobody sees up to about 100px: with
 * three, the triangle's corners look cut off from 48px on.
 */
function round(x: number, y: number, radius: number, from: number, to: number): Point[] {
  return [0, 1, 2, 3].map((step) => {
    const angle = ((from + ((to - from) * step) / 3) * Math.PI) / 180;
    return [12 + x + radius * Math.cos(angle), 12 + y + radius * Math.sin(angle)];
  });
}

/** The corners of a box, clockwise from its upper left one. */
const corners = ([left, right, half]: Box, radius: number) =>
  [
    round(left + radius, radius - half, radius, 180, 270),
    round(right - radius, radius - half, radius, 270, 360),
    round(right - radius, half - radius, radius, 0, 90),
    round(left + radius, half - radius, radius, 90, 180),
  ] as const;

/** Four times the same point, where a drawing has no corner and the other one has. */
const cut = (x: number, y: number): Point[] => Array(4).fill([12 + x, 12 + y]);

/*
 * Each drawing is one line round both halves, with as many points as the others and in the same order,
 * so that CSS can turn one into another. From the first half it crosses a bridge without a width to
 * the second, goes round that and comes back. One line, and not two shapes side by side, because a
 * half-clear colour would show where they touch.
 *
 * `offset` moves the edge outwards, or inwards when it is negative: a line has both.
 */

/** `reach` is from the middle to the tip. The middle is the centre of mass, not of the box around it. */
function triangle(reach: number, radius: number, offset: number): Point[] {
  const r = Math.max(radius + offset, 0);
  const outer = reach + 2 * offset;
  // The middles of its round corners lie on a smaller triangle.
  const inner = outer - 2 * r;
  const high = inner * Math.sin(Math.PI / 3);
  const edge = outer * Math.tan(Math.PI / 6);
  return [
    ...round(-inner / 2, -high, r, 180, 300),
    ...cut(0, -edge),
    [12, 12],
    [12, 12],
    ...cut(0, -edge),
    ...round(inner, 0, r, -60, 0),
    ...round(inner, 0, r, 0, 60),
    ...cut(0, edge),
    [12, 12],
    [12, 12],
    ...cut(0, edge),
    ...round(-inner / 2, high, r, 60, 180),
  ];
}

/** Two bars, from `near` to `far` of the middle on both sides. */
function bars(near: number, far: number, height: number, radius: number, offset: number): Point[] {
  const r = Math.max(radius + offset, 0);
  // The inner edge of a bar that is all line has no width, and doesn't turn inside out.
  const inside = Math.min(near - offset, (near + far) / 2);
  const outside = Math.max(far + offset, (near + far) / 2);
  const first = corners([-outside, -inside, height + offset], r);
  const second = corners([inside, outside, height + offset], r);
  return [
    ...first[0],
    ...first[1],
    [12 - inside, 12],
    [12 + inside, 12],
    ...second.flat(),
    [12 + inside, 12],
    [12 - inside, 12],
    ...first[2],
    ...first[3],
  ];
}

/** A square, parted down the middle where nobody sees it. */
function square(half: number, radius: number, offset: number): Point[] {
  const side = half + offset;
  const box = corners([-side, side, side], Math.max(radius + offset, 0));
  return [
    ...box[0],
    ...cut(0, -side),
    [12, 12],
    [12, 12],
    ...cut(0, -side),
    ...box[1],
    ...box[2],
    ...cut(0, side),
    [12, 12],
    [12, 12],
    ...cut(0, side),
    ...box[3],
  ];
}

/** The measures of the triangle, the bars and the square, along the middle of their line. */
const measures = {
  solid: {
    alone: { play: [8.6, 0.25], pause: [3, 5.25, 7, 0], stop: [5.5, 0.5] },
    framed: { play: [4.4, 0], pause: [2.1, 3, 3.3, 0], stop: [2.5, 0] },
  },
  line: {
    alone: { play: [10, 1], pause: [2.5, 7, 8, 1], stop: [8, 1] },
    // In a circle there is no room for a bar with a line around it: each is one line.
    framed: { play: [5, 0.5], pause: [2.5, 2.5, 3, 0], stop: [3.5, 0.5] },
  },
} as const;

/** The clip-path of the drawing: the place of each point follows --glowyx-icon-on. */
function drawing(
  to: "pause" | "stop",
  look: "solid" | "line",
  framed: boolean,
  line: number,
): string {
  const { play, pause, stop } = measures[look][framed ? "framed" : "alone"];
  const off = (offset: number) => triangle(play[0], play[1], offset);
  const on = (offset: number) =>
    to === "stop"
      ? square(stop[0], stop[1], offset)
      : bars(pause[0], pause[1], pause[2], pause[3], offset);
  // An outline is the outer edge and then the inner one, which cuts a hole.
  const ring = (points: (offset: number) => Point[]): Point[] => {
    if (look === "solid") return points(1);
    return [points(line / 2), points(-line / 2)].flatMap((edge) => [...edge, ...edge.slice(0, 1)]);
  };
  const [from, there] = [ring(off), ring(on)];
  const place = (a = 0, b = a) => {
    const [start, way] = [round2(a), round2(b - a)];
    return way ? `calc(${start}px + var(--glowyx-icon-on)*${way}px)` : `${start}px`;
  };
  const points = from.map(
    ([x, y], index) => `${place(x, there[index]?.[0])} ${place(y, there[index]?.[1])}`,
  );
  return `polygon(evenodd,${points.join(",")})`;
}

/**
 * A play triangle that turns into two bars, or a stop square. It shows what a press will do: the
 * triangle while nothing plays. In a button with `aria-pressed` it needs no props.
 */
export const PlayPauseIcon = forwardRef<SVGSVGElement, PlayPauseIconProps>(function PlayPauseIcon(
  {
    on,
    size,
    weight = "regular",
    label,
    to = "pause",
    look = "solid",
    progress,
    framed = progress !== undefined,
    className,
    ...props
  },
  ref,
) {
  // NaN is neither: Math.max hands it on, and the comparison below then says no.
  const played = progress === undefined ? 0 : Math.min(Math.max(progress, 0), 1);
  return (
    // biome-ignore lint/a11y/noSvgWithoutTitle: stateIconProps hides it, or names it by its label.
    <svg
      ref={ref}
      {...stateIconProps("play-pause-icon", { on, size, weight, label }, className, props)}
      {...props}
    >
      {framed && (
        <circle
          data-slot="play-pause-icon-frame"
          cx="12"
          cy="12"
          r="10"
          strokeOpacity={progress === undefined ? undefined : 0.25}
        />
      )}
      {framed && played > 0 && (
        <circle
          data-slot="play-pause-icon-progress"
          cx="12"
          cy="12"
          r="10"
          transform="rotate(-90 12 12)"
          pathLength={100}
          strokeDasharray={`${round2(played * 100)} 200`}
        />
      )}
      <rect
        data-slot="play-pause-icon-shape"
        width="24"
        height="24"
        fill="currentColor"
        stroke="none"
        className="transition-[clip-path] duration-200 ease-out"
        style={{ clipPath: drawing(to, look, framed, iconWeights[weight]) }}
      />
    </svg>
  );
});
