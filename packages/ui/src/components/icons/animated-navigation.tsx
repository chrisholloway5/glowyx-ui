import { forwardRef } from "react";
import { drawOn, type IconMotion, type IconPart, nudge, pop } from "../../lib/icon-parts.js";
import { AnimatedIcon, type AnimatedIconProps } from "./animated-icon.js";

/** What every icon here takes: all that AnimatedIcon does but the drawing, which each has itself. */
export type AnimatedNavigationIconProps = Omit<AnimatedIconProps, "parts" | "mirror">;

/**
 * Each call is marked as pure, so that an app carries only the icons it imports. A dozen of them stand
 * below each other in a sidebar and the pointer runs over all: none takes longer than half a second.
 */
function create(name: string, parts: () => readonly IconPart[], mirror = false) {
  const drawing = parts();
  const icon = forwardRef<SVGSVGElement, AnimatedNavigationIconProps>((props, ref) => (
    <AnimatedIcon ref={ref} {...props} parts={drawing} mirror={mirror} />
  ));
  icon.displayName = name;
  return icon;
}

const line = (d: string, motion?: IconMotion): IconPart => ({
  shape: "path",
  attrs: { d },
  motion,
});
/** A line that draws itself. */
const drawn = (d: string, ms: number, delay?: number): IconPart => ({
  shape: "path",
  attrs: { d, pathLength: 100 },
  motion: drawOn(ms, delay),
});
const closed = (d: string, motion?: IconMotion): IconPart => ({ ...line(d, motion), fill: true });
const solid = (d: string, motion?: IconMotion): IconPart => ({
  shape: "path",
  attrs: { d, fill: "currentColor", stroke: "none", fillRule: "evenodd" },
  motion,
});
/** Without a line, so that it is as large in every weight. */
const dot = (cx: number): IconPart => ({
  shape: "circle",
  attrs: { cx, cy: 12, r: 1, fill: "currentColor", stroke: "none" },
});
const ring: IconPart = { shape: "circle", attrs: { cx: 12, cy: 12, r: 9 }, fill: true };

export const AnimatedHomeIcon = /* @__PURE__ */ create("AnimatedHomeIcon", () => [
  closed(
    "M6.5 21a3 3 0 0 1-3-3v-7.35a2.5 2.5 0 0 1 .86-1.89l6-5.15a2.5 2.5 0 0 1 3.28 0l6 5.15a2.5 2.5 0 0 1 .86 1.89V18a3 3 0 0 1-3 3z",
  ),
  // Seen from the front, a door that opens gets narrower towards its hinges.
  closed("M9.5 21v-4.5a2.5 2.5 0 0 1 5 0V21", {
    duration: 500,
    origin: [9.5, 21],
    keyframes: [
      { scale: "1 1", easing: "ease-out" },
      { scale: "0.4 1", offset: 0.45, easing: "ease-in-out" },
      { scale: "1 1" },
    ],
  }),
]);

/** One tile of a dashboard, that takes the height of its neighbour for a moment. */
const tile = (
  x: number,
  width: number,
  y: number,
  height: number,
  to: [y: number, height: number],
): IconPart => {
  const pose = (y: number, height: number) => ({ y: `${y}px`, height: `${height}px` });
  return {
    shape: "rect",
    attrs: { x, y, width, height, rx: 2 },
    fill: true,
    motion: {
      duration: 500,
      easing: "ease-in-out",
      keyframes: [
        pose(y, height),
        { ...pose(...to), offset: 0.45 },
        { ...pose(...to), offset: 0.55 },
        pose(y, height),
      ],
    },
  };
};

export const AnimatedDashboardIcon = /* @__PURE__ */ create("AnimatedDashboardIcon", () => [
  tile(3, 8, 3, 9.5, [3, 4.5]),
  tile(3, 8, 16.5, 4.5, [11.5, 9.5]),
  tile(15, 6, 3, 4.5, [3, 9.5]),
  tile(15, 6, 11.5, 9.5, [16.5, 4.5]),
]);

export const AnimatedCompassIcon = /* @__PURE__ */ create("AnimatedCompassIcon", () => [
  ring,
  solid(
    "M15.96 7.08a.75.75 0 0 1 .96.96l-2.26 6.03a1 1 0 0 1-.59.59l-6.03 2.26a.75.75 0 0 1-.96-.96l2.26-6.03a1 1 0 0 1 .59-.59zM10.75 12a1.25 1.25 0 0 0 2.5 0 1.25 1.25 0 0 0-2.5 0z",
    {
      duration: 500,
      easing: "ease-in-out",
      origin: [12, 12],
      // North is at -45.
      keyframes: [0, -65, 12, -5, 0].map((angle) => ({ rotate: `${angle}deg` })),
    },
  ),
]);

export const AnimatedMapPinIcon = /* @__PURE__ */ create("AnimatedMapPinIcon", () => {
  const hop: IconMotion = {
    duration: 350,
    keyframes: [
      { translate: "0px 0px", easing: "ease-out" },
      { translate: "0px -1.75px", offset: 0.5, easing: "ease-in" },
      { translate: "0px 0px" },
    ],
  };
  return [
    closed(
      "M13.3 17.6a2 2 0 0 1-2.6 0C7.9 15.2 6 12.2 6 9a6 6 0 0 1 12 0c0 3.2-1.9 6.2-4.7 8.6z",
      hop,
    ),
    solid("M10.25 9a1.75 1.75 0 0 0 3.5 0 1.75 1.75 0 0 0-3.5 0z", hop),
    line("M18 16.1c1.9.5 3 1.2 3 1.95 0 1.6-4 2.95-9 2.95s-9-1.35-9-2.95c0-.75 1.1-1.45 3-1.95", {
      duration: 500,
      origin: [12, 18],
      keyframes: [
        { opacity: 1, scale: "1", offset: 0, easing: "ease-out" },
        { opacity: 0, scale: "1", offset: 0.3 },
        { opacity: 0, scale: "0.4", offset: 0.6 },
        { opacity: 1, scale: "0.4", offset: 0.6, easing: "ease-out" },
        { opacity: 1, scale: "1", offset: 1 },
      ],
    }),
  ] as const;
});

export const AnimatedGlobeIcon = /* @__PURE__ */ create(
  "AnimatedGlobeIcon",
  (): readonly IconPart[] => {
    /** A circle through both poles, seen from the side: as wide as the sine of how far it has turned. */
    const seen = (degrees: number) => {
      const half = Math.max(0.05, Math.abs(9 * Math.sin((degrees * Math.PI) / 180)));
      const px = (units: number) => `${Math.round(units * 100) / 100}px`;
      return { x: px(12 - half), width: px(2 * half), rx: px(half) };
    };
    return [
      ring,
      {
        shape: "rect",
        attrs: { x: 7.5, y: 3, width: 9, height: 18, rx: 4.5, ry: 9 },
        motion: {
          duration: 500,
          easing: "ease-in-out",
          // Half a turn, after which it looks as before.
          keyframes: [30, 50, 70, 90, 110, 130, 150, 165, 180, 195, 210].map(seen),
        },
      },
      line("M3 12h18"),
    ];
  },
);

export const AnimatedRouteIcon = /* @__PURE__ */ create(
  "AnimatedRouteIcon",
  (): readonly IconPart[] => [
    { shape: "circle", attrs: { cx: 5.25, cy: 18.75, r: 2.25 }, fill: true },
    drawn("M5.25 16.5V6a3 3 0 0 1 6 0v11.6a3.4 3.4 0 0 0 6.75 0V12", 350),
    closed(
      "M18.7 11.6a1.1 1.1 0 0 1-1.4 0C15.7 10.2 15 8.2 15 6a3 3 0 0 1 6 0c0 2.2-.7 4.2-2.3 5.6z",
      { ...pop(1.15, 200, [18, 12]), delay: 300 },
    ),
  ],
);

export const AnimatedLayersIcon = /* @__PURE__ */ create("AnimatedLayersIcon", () => [
  closed(
    "M11.25 3.2a1.6 1.6 0 0 1 1.5 0l7.4 3.8a1.3 1.3 0 0 1 0 2.3l-7.4 3.8a1.6 1.6 0 0 1-1.5 0L3.85 9.3a1.3 1.3 0 0 1 0-2.3z",
    nudge(0, -1.5, 500),
  ),
  line("M3.85 13.3l7.4 3.8a1.6 1.6 0 0 0 1.5 0l7.4-3.8"),
  line("M3.85 17.3l7.4 3.8a1.6 1.6 0 0 0 1.5 0l7.4-3.8", nudge(0, 1.5, 500)),
]);

export const AnimatedCalendarIcon = /* @__PURE__ */ create(
  "AnimatedCalendarIcon",
  (): readonly IconPart[] => [
    { shape: "rect", attrs: { x: 3, y: 4.5, width: 18, height: 16.5, rx: 4 }, fill: true },
    line("M8 2.75v3.5M16 2.75v3.5M7.5 10h9"),
    solid("M8 13h2.5a1 1 0 0 1 1 1v2.5a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V14a1 1 0 0 1 1-1z", {
      duration: 450,
      origin: [12, 10],
      keyframes: [
        { scale: "1 1", easing: "ease-in" },
        { scale: "1 0.05", offset: 0.5, easing: "ease-out" },
        { scale: "1 1" },
      ],
    }),
  ],
);

export const AnimatedFlagIcon = /* @__PURE__ */ create("AnimatedFlagIcon", () => [
  line("M4 3v18"),
  closed(
    "M4 5c2.6-1.2 5.3-1.2 8 0 2.2 1 4.3 1.25 6.4.7A2.1 2.1 0 0 1 21 7.7v5.2a2.5 2.5 0 0 1-1.7 2.4c-2.4.75-4.85.5-7.3-.6-2.7-1.2-5.4-1.2-8 0",
    {
      duration: 500,
      easing: "ease-in-out",
      origin: [4, 10],
      keyframes: [0, -7, 5, -2, 0].map((angle) => ({ transform: `skewY(${angle}deg)` })),
    },
  ),
]);

export const AnimatedLogInIcon = /* @__PURE__ */ create(
  "AnimatedLogInIcon",
  () => [
    closed(
      "M14 6.4a2 2 0 0 1 1.45-1.92l3.5-1A1.6 1.6 0 0 1 21 5.02v13.96a1.6 1.6 0 0 1-2.05 1.54l-3.5-1A2 2 0 0 1 14 17.6z",
    ),
    dot(17),
    line("M3 12h7.5M7 8.5l3.5 3.5L7 15.5", {
      duration: 500,
      keyframes: [
        { translate: "0px", opacity: 1, easing: "ease-in" },
        { translate: "4px", opacity: 0, offset: 0.5 },
        { translate: "-1.75px", opacity: 0, offset: 0.5, easing: "ease-out" },
        { translate: "0px", opacity: 1 },
      ],
    }),
  ],
  true,
);

export const AnimatedLogOutIcon = /* @__PURE__ */ create(
  "AnimatedLogOutIcon",
  () => [
    closed(
      "M10 6.4a2 2 0 0 0-1.45-1.92l-3.5-1A1.6 1.6 0 0 0 3 5.02v13.96a1.6 1.6 0 0 0 2.05 1.54l3.5-1A2 2 0 0 0 10 17.6z",
    ),
    dot(7),
    line("M13.5 12H21M17.5 8.5 21 12l-3.5 3.5", {
      duration: 500,
      keyframes: [
        { translate: "0px", opacity: 1, easing: "ease-in" },
        { translate: "1.75px", opacity: 0, offset: 0.4 },
        { translate: "-4px", opacity: 0, offset: 0.4, easing: "ease-out" },
        { translate: "0px", opacity: 1 },
      ],
    }),
  ],
  true,
);

export const AnimatedNewspaperIcon = /* @__PURE__ */ create(
  "AnimatedNewspaperIcon",
  () => [
    closed(
      "M5.5 3.5H14a2.5 2.5 0 0 1 2.5 2.5v14.5h-11A2.5 2.5 0 0 1 3 18V6a2.5 2.5 0 0 1 2.5-2.5z",
    ),
    line("M16.5 8.5h2A2.5 2.5 0 0 1 21 11v7a2.5 2.5 0 0 1-2.5 2.5h-2"),
    drawn("M7 8h5.5", 160),
    drawn("M7 12h5.5", 160, 160),
    drawn("M7 16h3", 120, 320),
  ],
  true,
);
